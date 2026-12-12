import { test, expect } from '@playwright/test';
import { config, login, operator, responseJson, closeClients, db, historicalNow, review, signedWebhook } from './helpers';
import { quotedPayment, providerControl, syntheticPaidEvent } from './payment-fixtures';
test.afterAll(closeClients);

test('@journey prepare one real stored quote and synthetic unpaid draft for expiry verification', async () => {
  const { customer, row } = await quotedPayment('late-payment');
  await responseJson(await customer.post(`/api/purchases/${row.id}/checkout`, { data: { version: row.version } }), 200);
  const stored = await db.purchaseRequest.findUniqueOrThrow({ where: { id: row.id } });
  expect(stored.paidAt).toBeNull(); expect(stored.paymentDraftId).toBeTruthy();
  expect(stored.quoteExpiresAt!.getTime()).toBeGreaterThan(historicalNow());
  expect(stored.quoteExpiresAt!.getTime()).toBeLessThan(Date.parse('2026-10-20T12:00:00.000Z'));
});

test('@expiry late confirmed payment stays held until fresh review preserves the paid amounts', async () => {
  const customer = (await login('late-payment')).api; const admin = await operator();
  const where = { userId: config.actors['late-payment'].id };
  expect(await db.purchaseRequest.count({ where })).toBe(1);
  const original = await db.purchaseRequest.findFirstOrThrow({ where });
  expect(original.quoteExpiresAt!.getTime()).toBeLessThan(historicalNow());
  let row = (await responseJson(await customer.get(`/api/purchases/${original.id}`), 200)).request;
  const drafts = await providerControl(customer, 'inspect');
  await test.step('Expired checkout cannot create or reopen a payment draft', async () => {
    expect((await customer.post(`/api/purchases/${row.id}/checkout`, { data: { version: row.version } })).status()).toBe(409);
    expect(await providerControl(customer, 'inspect')).toEqual(drafts);
  });
  await test.step('A matching signed late-payment event records money once and preserves ON_HOLD', async () => {
    const event = await syntheticPaidEvent(customer, row, new Date(historicalNow()).toISOString());
    await responseJson(await signedWebhook(customer, 'payment', event), 200);
    await responseJson(await signedWebhook(customer, 'payment', event), 200);
    row = (await responseJson(await customer.get(`/api/purchases/${row.id}`), 200)).request;
    expect(row.status).toBe('ON_HOLD'); expect(row.paymentReceived).toBe(true); expect(row.quote).toEqual(original.quote);
    const stored = await db.purchaseRequest.findUniqueOrThrow({ where: { id: row.id } });
    expect(stored.paidAt!.getTime()).toBeGreaterThan(original.quoteExpiresAt!.getTime());
    expect(stored.quoteExpiresAt).toEqual(original.quoteExpiresAt);
    expect(await db.purchaseEvent.count({ where: { requestId: row.id, status: 'ON_HOLD' } })).toBe(1);
    expect(await db.purchaseEvent.count({ where: { requestId: row.id, status: 'PAID' } })).toBe(0);
    expect((await customer.post(`/api/purchases/${row.id}/cancel`, { data: { version: row.version } })).status()).toBe(409);
  });
  await test.step('Generic resume and changed paid amounts are refused; fresh same-amount review allows recovery', async () => {
    expect((await admin.patch(`/api/admin/purchases/${row.id}`, { data: { action: 'resume', version: row.version, reason: 'SYNTHETIC_TEST_DATA: test forbidden shortcut.' } })).status()).toBe(409);
    const refreshed = review(historicalNow());
    const changed = await admin.patch(`/api/admin/purchases/${row.id}`, { data: { action: 'revalidate', version: row.version, review: { ...refreshed, productUnitPriceKrw: 20000 } } });
    expect((await responseJson(changed, 409)).error).toContain('Paid amounts are immutable');
    expect((await db.purchaseRequest.findUniqueOrThrow({ where: { id: row.id } })).status).toBe('ON_HOLD');
    row = (await responseJson(await admin.patch(`/api/admin/purchases/${row.id}`, { data: { action: 'revalidate', version: row.version, review: refreshed } }), 200)).request;
    expect(row.status).toBe('PAID'); expect(row.quote).toEqual(original.quote);
    row = (await responseJson(await admin.patch(`/api/admin/purchases/${row.id}`, { data: { action: 'status', version: row.version, status: 'PURCHASING', message: 'SYNTHETIC_TEST_DATA: review state only; no purchase.' } }), 200)).request;
    expect(row.status).toBe('PURCHASING'); expect(row.quote).toEqual(original.quote);
    expect(await providerControl(customer, 'inspect')).toHaveLength(drafts.length);
  });
});
