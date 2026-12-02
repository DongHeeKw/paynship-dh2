import { test, expect } from '@playwright/test';
import { config, DESTINATIONS, login, operator, responseJson, closeClients, profile, purchaseInput, review } from './helpers';
test.afterAll(closeClients);

test('@current current policy expiry blocks a payable quote for each requested supported country', async () => {
  const customer = (await login('current')).api;
  const admin = await operator();
  for (const place of DESTINATIONS.filter(x => x.country !== 'MX')) {
    await test.step(`${place.name}: intake can be reviewed, payment remains blocked`, async () => {
      await responseJson(await customer.put('/api/delivery-profile', { data: profile(place) }), 200);
      const created = (await responseJson(await customer.post('/api/purchases', { data: purchaseInput() }), 201)).request;
      const quote = await admin.patch(`/api/admin/purchases/${created.id}`, { data: { action: 'quote', version: created.version, review: review(Date.now()) } });
      const error = await responseJson(quote, 422);
      expect(error.error).toMatch(/policy needs a source refresh|Refresh customs/);
      expect((await customer.post(`/api/purchases/${created.id}/checkout`, { data: { version: created.version } })).status()).toBe(409);
      await responseJson(await customer.post(`/api/purchases/${created.id}/cancel`, { data: { version: created.version } }), 200);
    });
  }
});

test('@current Mexico City cannot be accepted by silently extending launch scope', async () => {
  const customer = (await login('mexico-city')).api;
  const response = await customer.put('/api/delivery-profile', { data: profile(DESTINATIONS.find(x => x.country === 'MX')!) });
  expect(response.status()).toBe(422);
  const body = await response.json(); expect(body.error).toContain('New requests are limited');
});
