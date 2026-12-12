import { test, expect } from '@playwright/test';
import { config, DESTINATIONS, login, responseJson, closeClients, db, profile, purchaseInput } from './helpers';
test.afterAll(closeClients);

test('@current cookie-authenticated mutations reject forged/missing origins and oversized bodies without persistence', async ({ request }) => {
  const customer = await login('boundary');
  const address = profile(DESTINATIONS.find(x => x.id === 'texas')!);
  await responseJson(await customer.api.put('/api/delivery-profile', { data: address }), 200);
  const before = await db.deliveryProfile.findUniqueOrThrow({ where: { userId: config.actors.boundary.id } });
  for (const origin of ['https://attacker.example.invalid', 'null']) {
    const denied = await customer.api.put('/api/delivery-profile', { headers: { origin }, data: { ...address, address1: 'SYNTHETIC unauthorized change' } });
    expect((await responseJson(denied, 403)).error).toBe('Request origin is not allowed.');
  }
  const noOrigin = await request.post('/api/purchases', { headers: { cookie: customer.cookie }, data: purchaseInput() });
  expect((await responseJson(noOrigin, 403)).error).toBe('Request origin is not allowed.');
  const tooLarge = await customer.api.post('/api/purchases', { data: { ...purchaseInput(), options: 'x'.repeat(9000) } });
  expect((await responseJson(tooLarge, 413)).error).toBe('Request body is too large.');
  expect((await db.deliveryProfile.findUniqueOrThrow({ where: { userId: config.actors.boundary.id } })).encryptedData).toBe(before.encryptedData);
  expect(await db.purchaseRequest.count({ where: { userId: config.actors.boundary.id } })).toBe(0);
  expect((await customer.api.get('/api/delivery-profile')).headers()['cache-control']).toContain('no-store');
  expect((await customer.api.post('/api/chat', { data: { message: 'SYNTHETIC retired endpoint check' } })).status()).toBe(410);
});
