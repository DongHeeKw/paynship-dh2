import { test, expect } from '@playwright/test';
import { config, DESTINATIONS, login, operator, responseJson, closeClients, db, profile, purchaseInput, review, historicalNow } from './helpers';
test.afterAll(closeClients);

test('@journey ambiguous payment response holds the order and reuses verified provider evidence without a second draft', async () => {
  const customer = (await login('payment-failure')).api; const admin = await operator();
  const control = (path: string) => customer.post(`/__provider/${path}`, { headers: { 'x-harness-key': config.controlKey }, data: {} });
  await responseJson(await customer.put('/api/delivery-profile', { data: profile(DESTINATIONS.find(x => x.id === 'texas')!) }), 200);
  let row = (await responseJson(await customer.post('/api/purchases', { data: purchaseInput() }), 201)).request;
  row = (await responseJson(await admin.patch(`/api/admin/purchases/${row.id}`, { data: { action: 'quote', version: row.version, review: review(historicalNow()) } }), 200)).request;
  const originalQuote = row.quote;
  const before = await responseJson(await control('inspect'), 200);
  await test.step('Provider creates a draft but returns HTTP 503; app holds the order and refuses blind retries', async () => {
    expect((await customer.post('/__provider/fail-next', { data: {} })).status()).toBe(403);
    await responseJson(await control('fail-next'), 200);
    expect((await customer.post(`/api/purchases/${row.id}/checkout`, { data: { version: row.version } })).status()).toBe(503);
    row = (await responseJson(await customer.get(`/api/purchases/${row.id}`), 200)).request;
    expect(row.status).toBe('ON_HOLD');
    expect((await customer.post(`/api/purchases/${row.id}/checkout`, { data: { version: row.version } })).status()).toBe(409);
    const stored = await db.purchaseRequest.findUniqueOrThrow({ where: { id: row.id } });
    expect(stored.paidAt).toBeNull(); expect(stored.paymentDraftId).toBeNull();
  });
  await test.step('MFA operator reconciles the exact unpaid draft; checkout reuses it and never declares payment', async () => {
    const drafts = await responseJson(await control('inspect'), 200);
    expect(drafts).toHaveLength(before.length + 1);
    const draft = drafts.find((item: any) => item.customAttributes.some((attribute: any) => attribute.key === 'purchase_request_id' && attribute.value === row.id));
    expect(draft).toBeTruthy();
    // A missing provider draft is unavailable evidence (503); a mismatched valid draft is a conflict (409).
    const missing = await admin.patch(`/api/admin/purchases/${row.id}`, { data: { action: 'reconcile_payment', version: row.version, draftId: 'gid://shopify/DraftOrder/999999' } });
    expect((await responseJson(missing, 503)).error).toContain('verifiable payment evidence');
    expect((await db.purchaseRequest.findUniqueOrThrow({ where: { id: row.id } })).status).toBe('ON_HOLD');
    row = (await responseJson(await admin.patch(`/api/admin/purchases/${row.id}`, { data: { action: 'reconcile_payment', version: row.version, draftId: draft.id } }), 200)).request;
    expect(row.status).toBe('PAYMENT_PENDING'); expect(row.paymentReceived).toBe(false); expect(row.quote).toEqual(originalQuote);
    const checkout = await responseJson(await customer.post(`/api/purchases/${row.id}/checkout`, { data: { version: row.version } }), 200);
    expect(checkout.checkoutUrl).toBe(draft.invoiceUrl);
    expect(await responseJson(await control('inspect'), 200)).toHaveLength(before.length + 1);
    expect(await db.purchaseEvent.count({ where: { requestId: row.id, status: 'PAID' } })).toBe(0);
    expect(await db.adminAuditLog.count({ where: { targetId: row.id, action: 'purchase_payment_reconciled' } })).toBe(1);
  });
});
