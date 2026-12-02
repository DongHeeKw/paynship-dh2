import { randomUUID } from 'node:crypto';
import { test, expect } from '@playwright/test';
import { config, DESTINATIONS, login, operator, responseJson, closeClients, db, profile, purchaseInput, review, historicalNow, signedWebhook } from './helpers';
test.afterAll(closeClients);

for (const place of DESTINATIONS.filter(x => x.country !== 'MX')) {
  test(`@journey ${place.name}: connected historical sample through signed delivery`, async () => {
    const customer = (await login(place.id)).api; const admin = await operator(); const outsider = (await login('outsider')).api;
    const tracking = `SAMPLE-${place.id.toUpperCase()}`; let row: any; let paidQuote: unknown;
    await test.step('Save fictional delivery profile through the authenticated API; verify encrypted storage', async () => {
      await responseJson(await customer.put('/api/delivery-profile', { data: profile(place) }), 200);
      const stored = await db.deliveryProfile.findUniqueOrThrow({ where: { userId: config.actors[place.id].id } });
      expect(stored.encryptedData.startsWith('v1.')).toBe(true);
      expect(stored.encryptedData).not.toContain('SYNTHETIC TEST ADDRESS');
    });
    await test.step('Concurrent duplicate submits produce one durable request; mismatched retry and foreign access fail', async () => {
      const input = purchaseInput();
      const submitted = await Promise.all([customer.post('/api/purchases', { data: input }), customer.post('/api/purchases', { data: input })]);
      const records = await Promise.all(submitted.map(result => responseJson(result, 201)));
      expect(records[0].request.id).toBe(records[1].request.id); row = records[0].request;
      const stored = await db.purchaseRequest.findUniqueOrThrow({ where: { id: row.id } });
      expect(stored.createdAt.toISOString(), 'Historical fixture timestamp must remain UTC across host timezones').toBe(config.historicalAt);
      expect(await db.purchaseRequest.count({ where: { userId: config.actors[place.id].id, idempotencyKey: input.idempotencyKey } })).toBe(1);
      expect(await db.purchaseEvent.count({ where: { requestId: row.id, status: 'REVIEW_REQUIRED' } })).toBe(1);
      expect((await customer.post('/api/purchases', { data: { ...input, quantity: 2 } })).status()).toBe(409);
      expect((await outsider.get(`/api/purchases/${row.id}`)).status()).toBe(404);
      expect((await outsider.post(`/api/purchases/${row.id}/checkout`, { data: { version: row.version } })).status()).toBe(404);
      expect((await customer.post('/api/purchases', { data: { ...input, idempotencyKey: randomUUID(), sourceUrl: 'http://127.0.0.1/private' } })).status()).toBe(400);
      expect((await customer.post(`/api/purchases/${row.id}/checkout`, { data: { version: row.version } })).status()).toBe(409);
    });
    await test.step('Operator supplies explicitly fictional evidence; stale evidence/version fail and exact costs reconcile', async () => {
      const evidence = review(historicalNow(), tracking);
      expect((await admin.patch(`/api/admin/purchases/${row.id}`, { data: { action: 'quote', version: row.version, review: { ...evidence, rulesValidUntil: '2026-10-17T12:00:00.000Z' } } })).status()).toBe(422);
      row = (await responseJson(await admin.patch(`/api/admin/purchases/${row.id}`, { data: { action: 'quote', version: row.version, review: evidence } }), 200)).request;
      expect(row.quote.serviceFeeCents).toBe(150); expect(row.quote.totalCents).toBe(1850); expect(row.status).toBe('QUOTED');
      expect((await admin.patch(`/api/admin/purchases/${row.id}`, { data: { action: 'quote', version: row.version - 1, review: evidence } })).status()).toBe(409);
      paidQuote = row.quote;
    });
    await test.step('Real checkout code talks to a local Shopify protocol simulator; signatures, amount and replay protection are enforced', async () => {
      const checkout = await responseJson(await customer.post(`/api/purchases/${row.id}/checkout`, { data: { version: row.version } }), 200);
      expect(checkout.checkoutUrl).toMatch(/^https:\/\/paynship-harness\.myshopify\.com\/invoice\//);
      const stored = await db.purchaseRequest.findUniqueOrThrow({ where: { id: row.id } });
      expect(stored.paidAt).toBeNull();
      const paid = await responseJson(await customer.post('/__provider/pay', { headers: { 'x-harness-key': config.controlKey }, data: { id: stored.paymentDraftId, paidAt: new Date(historicalNow()).toISOString() } }), 200);
      const event = { id: paid.order.id.split('/').at(-1), financial_status: 'paid', total_price_set: { presentment_money: { currency_code: 'USD', amount: '18.50' } },
        note_attributes: [{ name: 'purchase_request_id', value: row.id }, { name: 'purchase_quote_version', value: String(row.quote.quoteVersion) }] };
      expect((await signedWebhook(customer, 'payment', event, false)).status()).toBe(401);
      expect((await signedWebhook(customer, 'payment', { ...event, total_price_set: { presentment_money: { currency_code: 'USD', amount: '0.01' } } })).status()).toBe(409);
      await responseJson(await signedWebhook(customer, 'payment', event), 200);
      await responseJson(await signedWebhook(customer, 'payment', event), 200);
      expect(await db.purchaseEvent.count({ where: { requestId: row.id, status: 'PAID' } })).toBe(1);
      row = (await responseJson(await customer.get(`/api/purchases/${row.id}`), 200)).request;
      expect(row.status).toBe('PAID'); expect(row.paymentReceived).toBe(true); expect(row.quote).toEqual(paidQuote);
      expect((await customer.post(`/api/purchases/${row.id}/cancel`, { data: { version: row.version } })).status()).toBe(409);
    });
    await test.step('Record sample buying/intake/packing states; deny mismatched China tracking authorization', async () => {
      for (const status of ['PURCHASING', 'AT_WAREHOUSE', 'READY_TO_SHIP']) {
        row = (await responseJson(await admin.patch(`/api/admin/purchases/${row.id}`, { data: { action: 'status', version: row.version, status, message: 'SYNTHETIC_TEST_DATA status; no physical action.' } }), 200)).request;
      }
      if (place.country === 'CN') expect((await admin.patch(`/api/admin/purchases/${row.id}`, { data: { action: 'status', version: row.version, status: 'SHIPPED', carrier: 'Synthetic Carrier', trackingNumber: 'WRONG-TRACKING', message: 'SYNTHETIC_TEST_DATA invalid tracking test.' } })).status()).toBe(422);
      row = (await responseJson(await admin.patch(`/api/admin/purchases/${row.id}`, { data: { action: 'status', version: row.version, status: 'SHIPPED', carrier: 'Synthetic Carrier', trackingNumber: tracking, message: 'SYNTHETIC_TEST_DATA dispatch; no shipment.' } }), 200)).request;
    });
    await test.step('Signed sample carrier events must match shipment; duplicates and older events cannot corrupt delivered state', async () => {
      const when = new Date(historicalNow()).toISOString();
      const event = { eventId: `sample-${place.id}`, requestId: row.id, carrier: 'Synthetic Carrier', trackingNumber: tracking, status: 'IN_TRANSIT', occurredAt: when, sentAt: when };
      expect((await signedWebhook(customer, 'shipping', event, false)).status()).toBe(401);
      expect((await signedWebhook(customer, 'shipping', { ...event, trackingNumber: 'WRONG-TRACKING' })).status()).toBe(409);
      expect((await signedWebhook(customer, 'shipping', { ...event, sentAt: '2026-10-17T12:00:00.000Z' })).status()).toBe(400);
      await responseJson(await signedWebhook(customer, 'shipping', event), 200);
      const delivered = { ...event, eventId: `${event.eventId}-delivered`, status: 'DELIVERED' };
      await responseJson(await signedWebhook(customer, 'shipping', delivered), 200);
      const count = await db.purchaseEvent.count({ where: { requestId: row.id } });
      await responseJson(await signedWebhook(customer, 'shipping', delivered), 200);
      expect(await db.purchaseEvent.count({ where: { requestId: row.id } })).toBe(count);
      await responseJson(await signedWebhook(customer, 'shipping', { ...event, eventId: `${event.eventId}-older`, status: 'EXCEPTION', occurredAt: new Date(Date.parse(when) - 1000).toISOString() }), 200);
      row = (await responseJson(await customer.get(`/api/purchases/${row.id}`), 200)).request;
      expect(row.status).toBe('DELIVERED'); expect(row.quote).toEqual(paidQuote);
    });
    await test.step('Support remains owned and encrypted; no automated refund is claimed', async () => {
      const data = { subject: 'SYNTHETIC support check', message: 'SYNTHETIC_TEST_DATA: investigate this fictional parcel.' };
      expect((await outsider.post(`/api/purchases/${row.id}/support`, { data })).status()).toBe(404);
      await responseJson(await customer.post(`/api/purchases/${row.id}/support`, { data }), 201);
      const ticket = await db.purchaseSupportTicket.findFirstOrThrow({ where: { requestId: row.id } });
      expect(ticket.message.startsWith('v1.')).toBe(true); expect(ticket.message).not.toContain('SYNTHETIC_TEST_DATA');
    });
  });
}
