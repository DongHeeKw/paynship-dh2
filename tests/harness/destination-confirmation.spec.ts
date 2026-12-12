import { test, expect } from '@playwright/test';
import { config, DESTINATIONS, login, responseJson, closeClients, db, profile, purchaseInput } from './helpers';
test.afterAll(closeClients);

test('@current order country cannot silently change with the saved address; retries keep the original snapshot', async () => {
  const customer = (await login('country-confirmation')).api;
  const userId = config.actors['country-confirmation'].id;
  const japan = profile(DESTINATIONS.find(place => place.id === 'osaka')!);
  const unitedStates = profile(DESTINATIONS.find(place => place.id === 'texas')!);
  const input = { ...purchaseInput(), expectedDestination: 'JP' };

  await test.step('Customer reviews Japan; a later authenticated profile update changes the saved country', async () => {
    await responseJson(await customer.put('/api/delivery-profile', { data: japan }), 200);
    expect((await responseJson(await customer.get('/api/delivery-profile'), 200)).profile.country).toBe('JP');
    await responseJson(await customer.put('/api/delivery-profile', { data: unitedStates }), 200);
  });
  await test.step('Reject the stale order country without persisting a request or consuming a submission quota', async () => {
    const rejected = await responseJson(await customer.post('/api/purchases', { data: input }), 409);
    expect(rejected.error).toContain('delivery country changed');
    expect(await db.purchaseRequest.count({ where: { userId } })).toBe(0);
    const quotas = await db.$queryRaw<Array<{ count: number }>>`SELECT count FROM purchase_quotas WHERE key=${`submit:${userId}`}`;
    expect(quotas).toHaveLength(0);
  });
  await test.step('Confirm the new country and preserve the accepted snapshot across address changes and retries', async () => {
    const confirmed = { ...input, expectedDestination: 'US' };
    const created = (await responseJson(await customer.post('/api/purchases', { data: confirmed }), 201)).request;
    expect(created.destination).toBe('US');
    const before = await db.purchaseRequest.findUniqueOrThrow({ where: { id: created.id } });
    await responseJson(await customer.put('/api/delivery-profile', { data: japan }), 200);
    const replay = (await responseJson(await customer.post('/api/purchases', { data: confirmed }), 201)).request;
    expect(replay.id).toBe(created.id);
    expect(replay.destination).toBe('US');
    expect((await db.purchaseRequest.findUniqueOrThrow({ where: { id: created.id } })).encryptedDelivery).toBe(before.encryptedDelivery);
    expect(await db.purchaseRequest.count({ where: { userId } })).toBe(1);
    expect(await db.purchaseEvent.count({ where: { requestId: created.id } })).toBe(1);
    expect((await customer.post('/api/purchases', { data: input })).status()).toBe(409);
  });
});
