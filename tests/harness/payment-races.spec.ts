import { createHash } from 'node:crypto';
import { test, expect } from '@playwright/test';
import { login, responseJson, closeClients, db, historicalNow, signedWebhook } from './helpers';
import { quotedPayment, providerControl, syntheticPaidEvent } from './payment-fixtures';
test.afterAll(closeClients);

test('@journey a held checkout response cannot create a second draft or race into cancellation', async () => {
  const { customer, admin, row } = await quotedPayment('checkout-race');
  const outsider = (await login('outsider')).api;
  expect((await outsider.post(`/api/purchases/${row.id}/cancel`, { data: { version: row.version } })).status()).toBe(404);
  const before = await providerControl(customer, 'inspect');
  await providerControl(customer, 'hold-next');
  const first = customer.post(`/api/purchases/${row.id}/checkout`, { data: { version: row.version } });
  try {
    await test.step('Hold the first provider response after creation, then overlap checkout and cancellation', async () => {
      await expect.poll(async () => (await providerControl(customer, 'gate')).status).toBe('waiting');
      const pending = await db.purchaseRequest.findUniqueOrThrow({ where: { id: row.id } });
      expect(pending.status).toBe('PAYMENT_PENDING'); expect(pending.checkoutUrl).toBeNull();
      const [second, cancellation] = await Promise.all([
        customer.post(`/api/purchases/${row.id}/checkout`, { data: { version: row.version } }),
        customer.post(`/api/purchases/${row.id}/cancel`, { data: { version: pending.version } }),
      ]);
      expect(second.status()).toBe(409); expect(cancellation.status()).toBe(409);
      expect(await providerControl(customer, 'inspect')).toHaveLength(before.length + 1);
      expect(await db.purchaseEvent.count({ where: { requestId: row.id, status: 'PAYMENT_PENDING' } })).toBe(1);
      expect(await db.purchaseEvent.count({ where: { requestId: row.id, status: 'CANCELLED' } })).toBe(0);
    });
  } finally {
    try { await providerControl(customer, 'release'); }
    finally { await first.catch(() => undefined); } // Settle before client teardown; the response is asserted below.
  }
  const created = await responseJson(await first, 200);
  const resumed = await responseJson(await customer.post(`/api/purchases/${row.id}/checkout`, { data: { version: row.version } }), 200);
  expect(resumed.checkoutUrl).toBe(created.checkoutUrl);
  expect(await providerControl(customer, 'inspect')).toHaveLength(before.length + 1);
  await test.step('Concurrent identical paid callbacks produce one receipt and payment event; replay cannot restart fulfillment', async () => {
    const event = await syntheticPaidEvent(customer, row, new Date(historicalNow()).toISOString());
    const responses = await Promise.all([signedWebhook(customer, 'payment', event), signedWebhook(customer, 'payment', event)]);
    for (const response of responses) await responseJson(response, 200);
    const receipt = `shopify:${createHash('sha256').update(JSON.stringify(event)).digest('hex')}`;
    expect(await db.purchaseWebhookReceipt.count({ where: { id: receipt } })).toBe(1);
    expect(await db.purchaseEvent.count({ where: { requestId: row.id, status: 'PAID' } })).toBe(1);
    const paid = (await responseJson(await customer.get(`/api/purchases/${row.id}`), 200)).request;
    const purchasing = (await responseJson(await admin.patch(`/api/admin/purchases/${row.id}`, { data: { action: 'status', version: paid.version, status: 'PURCHASING', message: 'SYNTHETIC_TEST_DATA: state check only, no seller purchase.' } }), 200)).request;
    await responseJson(await signedWebhook(customer, 'payment', event), 200);
    const stored = await db.purchaseRequest.findUniqueOrThrow({ where: { id: row.id } });
    expect(stored.status).toBe('PURCHASING'); expect(stored.version).toBe(purchasing.version); expect(stored.quote).toEqual(row.quote);
  });
});

test('@journey cancellation before checkout remains idempotent and prevents provider creation', async () => {
  const { customer, row } = await quotedPayment('cancel-first');
  const before = await providerControl(customer, 'inspect');
  for (let attempt = 0; attempt < 2; attempt++) await responseJson(await customer.post(`/api/purchases/${row.id}/cancel`, { data: { version: row.version } }), 200);
  expect((await customer.post(`/api/purchases/${row.id}/checkout`, { data: { version: row.version } })).status()).toBe(409);
  expect(await providerControl(customer, 'inspect')).toEqual(before);
  const stored = await db.purchaseRequest.findUniqueOrThrow({ where: { id: row.id } });
  expect(stored.status).toBe('CANCELLED'); expect(stored.paidAt).toBeNull(); expect(stored.paymentDraftId).toBeNull();
  expect(await db.purchaseEvent.count({ where: { requestId: row.id, status: 'CANCELLED' } })).toBe(1);
});
