import { test, expect } from '@playwright/test';
import { config, DESTINATIONS, login, operator, responseJson, closeClients, db, profile, purchaseInput, review, historicalNow } from './helpers';
test.afterAll(closeClients);

test('@journey only an MFA super-admin can pause orders/payments; blocked attempts create no provider draft', async () => {
  const customer = (await login('operations')).api; const admin = await operator();
  const noMfa = (await login('superadmin')).api; const owner = (await login('superadmin', true)).api;
  const settingsUrl = '/api/admin-settings';
  const original = await responseJson(await owner.get(settingsUrl), 200);
  const settings = { maintenanceMode: original.maintenanceMode, shopifyEnabled: original.shopifyEnabled };
  const beforeAudit = await db.adminAuditLog.count({ where: { adminUserId: config.actors.superadmin.id, action: 'UPDATE_OPERATIONAL_SETTINGS' } });
  await responseJson(await customer.put('/api/delivery-profile', { data: profile(DESTINATIONS.find(x => x.id === 'texas')!) }), 200);
  let row = (await responseJson(await customer.post('/api/purchases', { data: purchaseInput() }), 201)).request;
  row = (await responseJson(await admin.patch(`/api/admin/purchases/${row.id}`, { data: { action: 'quote', version: row.version, review: review(historicalNow()) } }), 200)).request;
  const quote = row.quote;
  const drafts = async () => responseJson(await customer.post('/__provider/inspect', { headers: { 'x-harness-key': config.controlKey }, data: {} }), 200);
  const originalDrafts = await drafts();
  const count = () => db.purchaseRequest.count({ where: { userId: config.actors.operations.id } });
  await test.step('Customer, ordinary MFA operator and password-only super-admin cannot change operations', async () => {
    for (const actor of [customer, admin, noMfa]) expect((await actor.patch(settingsUrl, { data: { maintenanceMode: true } })).status()).toBe(403);
    expect((await owner.patch(settingsUrl, { data: { useMockCheckout: true } })).status()).toBe(400);
    expect(await db.adminAuditLog.count({ where: { adminUserId: config.actors.superadmin.id, action: 'UPDATE_OPERATIONAL_SETTINGS' } })).toBe(beforeAudit);
  });
  try {
    await test.step('Maintenance blocks creation and checkout while existing orders remain readable', async () => {
      await responseJson(await owner.patch(settingsUrl, { data: { maintenanceMode: true } }), 200);
      expect((await customer.post('/api/purchases', { data: purchaseInput() })).status()).toBe(503);
      expect((await customer.post(`/api/purchases/${row.id}/checkout`, { data: { version: row.version } })).status()).toBe(503);
      expect(await count()).toBe(1); expect(await drafts()).toEqual(originalDrafts);
      const saved = (await responseJson(await customer.get(`/api/purchases/${row.id}`), 200)).request;
      expect(saved.status).toBe('QUOTED'); expect(saved.quote).toEqual(quote); expect(saved.version).toBe(row.version);
    });
    await test.step('Disabling payment permits review intake but cannot open checkout', async () => {
      await responseJson(await owner.patch(settingsUrl, { data: { maintenanceMode: false, shopifyEnabled: false } }), 200);
      expect((await customer.post(`/api/purchases/${row.id}/checkout`, { data: { version: row.version } })).status()).toBe(503);
      const extra = (await responseJson(await customer.post('/api/purchases', { data: { ...purchaseInput(), sourceUrl: 'https://www.yes24.com/product/goods/89376512' } }), 201)).request;
      await responseJson(await customer.post(`/api/purchases/${extra.id}/cancel`, { data: { version: extra.version } }), 200);
      expect(await drafts()).toEqual(originalDrafts);
    });
  } finally { await responseJson(await owner.patch(settingsUrl, { data: settings }), 200); }
  await test.step('Restoring verified payment enables the original quote; all three setting changes are audited', async () => {
    await responseJson(await customer.post(`/api/purchases/${row.id}/checkout`, { data: { version: row.version } }), 200);
    expect(await drafts()).toHaveLength(originalDrafts.length + 1);
    const stored = await db.purchaseRequest.findUniqueOrThrow({ where: { id: row.id } });
    expect(stored.paidAt).toBeNull(); expect(stored.quote).toEqual(quote);
    expect(await db.adminAuditLog.count({ where: { adminUserId: config.actors.superadmin.id, action: 'UPDATE_OPERATIONAL_SETTINGS' } })).toBe(beforeAudit + 3);
  });
});
