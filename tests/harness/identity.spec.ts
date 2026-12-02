import { test, expect } from '@playwright/test';
import { config, login, operator, responseJson, closeClients } from './helpers';
import { jwt } from '../../scripts/harness/model.mjs';
test.afterAll(closeClients);

test('@identity guests, wrong passwords and unconfirmed accounts cannot access private records', async ({ request }) => {
  await test.step('Guest APIs reject access', async () => {
    expect((await request.get('/api/purchases')).status()).toBe(401);
    expect((await request.get('/api/delivery-profile')).status()).toBe(401);
  });
  for (const [name, password] of [['browser', 'not-the-password'], ['unconfirmed', config.password]]) {
    await test.step(`${name}: real Auth refuses the credentials`, async () => {
      const response = await request.post('/auth/v1/token?grant_type=password', { headers: { apikey: config.anonKey }, data: { email: config.actors[name].email, password } });
      expect(response.status()).toBe(400);
    });
  }
});

test('@identity browser sign-in and sign-out control access through the local Auth service', async ({ page }) => {
  await page.goto('/login?next=/purchase');
  await page.getByLabel('Email address').fill(config.actors.browser.email);
  await page.getByLabel('Password', { exact: true }).fill(config.password);
  await page.getByRole('button', { name: 'Sign in with email' }).click();
  await expect(page).toHaveURL(url => url.pathname === '/purchase');
  await expect(page.getByLabel('Product link', { exact: true })).toBeVisible();
  await responseJson(await page.request.get('/api/delivery-profile'), 200);
  await page.locator('.site-account summary').click();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Sign in', exact: true })).toBeVisible();
  expect((await page.request.get('/api/delivery-profile')).status()).toBe(401);
  await page.reload();
  expect((await page.request.get('/api/purchases')).status()).toBe(401);
});

test('@identity expired token fixture is rejected; real session refresh works and logout revokes refresh', async ({ request }) => {
  const customer = await login('session');
  const initial = (await customer.auth.auth.getSession()).data.session!;
  const claims = JSON.parse(Buffer.from(initial.access_token.split('.')[1], 'base64url').toString());
  // Explicit signed expiry fixture against real Auth; not a claim that a live session aged naturally.
  const expired = jwt({ ...claims, iat: Math.floor(Date.now() / 1000) - 3600, exp: Math.floor(Date.now() / 1000) - 60 }, config.jwtSecret);
  const expiredResponse = await request.get('/auth/v1/user', { headers: { apikey: config.anonKey, authorization: `Bearer ${expired}` } });
  const expiredError = await responseJson(expiredResponse, 403);
  expect(expiredError.error_code).toBe('bad_jwt'); expect(expiredError.msg).toContain('token is expired');
  const refreshed = await customer.auth.auth.refreshSession();
  expect(refreshed.error).toBeNull(); expect(refreshed.data.session?.user.id).toBe(config.actors.session.id);
  const refreshToken = refreshed.data.session!.refresh_token;
  expect((await customer.auth.auth.signOut()).error).toBeNull();
  const revoked = await request.post('/auth/v1/token?grant_type=refresh_token', { headers: { apikey: config.anonKey }, data: { refresh_token: refreshToken } });
  expect(revoked.status()).toBe(400);
  expect((await revoked.json()).error_code).toMatch(/refresh_token_not_found|refresh_token_already_used|session_not_found/);
  // Already-issued access JWTs are not represented as immediately revoked by this test.
});

test('@identity operator role and actual TOTP are both required; customer metadata grants nothing', async () => {
  const customer = await login('outsider');
  await customer.auth.auth.updateUser({ data: { role: 'super_admin', is_admin: true } });
  expect((await customer.api.get('/api/admin/purchases')).status()).toBe(403);
  const withoutMfa = await login('operator');
  expect((await withoutMfa.api.get('/api/admin/purchases')).status()).toBe(403);
  const withMfa = await operator();
  await responseJson(await withMfa.get('/api/admin/purchases'), 200);
  expect((await withoutMfa.api.get('/api/admin/purchases')).status()).toBe(403);
});
