import { readFileSync, writeFileSync } from 'node:fs';
import { createHmac, randomUUID } from 'node:crypto';
import { createServerClient } from '@supabase/ssr';
import { request, expect, type APIRequestContext, type APIResponse } from '@playwright/test';
import { PrismaClient } from '@prisma/client';
import { totp, DESTINATIONS } from '../../scripts/harness/model.mjs';
export { DESTINATIONS };
export const configPath = process.env.PAYNSHIP_HARNESS_CONFIG!;
export const config = JSON.parse(readFileSync(configPath, 'utf8'));
export const db = new PrismaClient({ datasources: { db: { url: `postgresql://paynship_app:${config.appPassword}@127.0.0.1:${config.pgPort}/paynship_ci` } } });
const clients: APIRequestContext[] = [];
let operatorApi: APIRequestContext | undefined;

export async function login(name: string, mfa = false) {
  const actor = config.actors[name]; const cookies = new Map<string, string>();
  const auth = createServerClient(config.gateway, config.anonKey, { cookies: {
    getAll: () => [...cookies].map(([key, value]) => ({ name: key, value })),
    setAll: values => { for (const item of values) cookies.set(item.name, item.value); },
  } });
  const result = await auth.auth.signInWithPassword({ email: actor.email, password: config.password });
  expect(result.error, 'Local Auth should verify this fictional account').toBeNull();
  if (mfa) {
    const stored = JSON.parse(readFileSync(configPath, 'utf8'));
    let factor = stored.mfaFactors?.[name];
    if (!factor) {
      const enrollment = await auth.auth.mfa.enroll({ factorType: 'totp', friendlyName: `Disposable harness ${name}` });
      expect(enrollment.error).toBeNull();
      factor = { id: enrollment.data!.id, secret: enrollment.data!.totp.secret };
      writeFileSync(configPath, JSON.stringify({ ...stored, mfaFactors: { ...stored.mfaFactors, [name]: factor } }), { mode: 0o600 });
    }
    const challenge = await auth.auth.mfa.challenge({ factorId: factor.id }); expect(challenge.error).toBeNull();
    const verification = await auth.auth.mfa.verify({ factorId: factor.id, challengeId: challenge.data!.id, code: totp(factor.secret) });
    expect(verification.error, 'Actual local Auth must verify TOTP; no forged AAL claim').toBeNull();
  }
  const cookie = [...cookies].map(([name, value]) => `${name}=${value}`).join('; ');
  const api = await request.newContext({ baseURL: config.gateway, extraHTTPHeaders: { origin: config.gateway, cookie } }); clients.push(api);
  return { api, auth, cookie };
}
export async function operator() { return operatorApi ??= (await login('operator', true)).api; }
export async function closeClients() { await Promise.all(clients.splice(0).map(client => client.dispose())); operatorApi = undefined; await db.$disconnect(); }
export async function responseJson(response: APIResponse, status: number) {
  expect(response.status(), await response.text()).toBe(status); return response.json();
}
export function profile(place: typeof DESTINATIONS[number]) {
  return { fullName: 'Fictional Harness Customer', phone: '+12025550123', country: place.country,
    address1: 'SYNTHETIC TEST ADDRESS - DO NOT SHIP', address2: '', city: place.id === 'texas' ? 'Austin' : place.name,
    region: place.region, postalCode: place.postalCode, customsId: '', customsIdType: 'NONE', customsAuthorization: 'BROKER' };
}
export function purchaseInput() { return { sourceUrl: 'https://www.yes24.com/product/goods/89376511', category: 'other', quantity: 1, options: 'SYNTHETIC_TEST_DATA: one fictional notebook', idempotencyKey: randomUUID() }; }
export function historicalNow() { return Date.parse(config.historicalAt) + Date.now() - config.historicalWallStart; }
export function review(now: number, tracking = 'SAMPLE-TRACKING') {
  return { verifiedCategory: 'other', productName: 'SYNTHETIC_TEST_DATA notebook', productUnitPriceKrw: 10000, domesticShippingKrw: 1000,
    exchangeRateKrwPerUsd: 1000, serviceFeeCents: 150, internationalShippingCents: 500, insuranceCents: 0,
    verifiedImportCharges: { dutyCents: 30, taxCents: 50, clearanceCents: 20 }, customsValueBasis: 'CIF', dutyBasisPoints: 0, taxBasisPoints: 0,
    taxIncludesDuty: false, additionalTaxBaseCents: 0, hsCode: '482010', origin: 'KR', material: 'Fictional paper fixture', weightKg: 0.2,
    dimensions: { l: 20, w: 15, h: 2 }, rulesReference: 'https://fixture.example.invalid/synthetic-rules', evidenceReference: 'https://fixture.example.invalid/notebook',
    rulesVerifiedAt: new Date(now - 60000).toISOString(), rulesValidUntil: new Date(now + 86400000).toISOString(),
    customsNotes: 'SYNTHETIC_TEST_DATA only. These numbers, HS and origin are not legal or product evidence.',
    recipientEvidence: { method: 'BROKER_REVIEW', reference: 'https://fixture.example.invalid/recipient', verifiedAt: new Date(now - 60000).toISOString(),
      validUntil: new Date(now + 86400000).toISOString(), notes: 'SYNTHETIC_TEST_DATA only, no broker approval.', shipmentReference: tracking } };
}
export async function signedWebhook(api: APIRequestContext, type: 'payment' | 'shipping', payload: unknown, valid = true) {
  const raw = JSON.stringify(payload);
  const signature = createHmac('sha256', valid ? (type === 'payment' ? config.paymentSecret : config.shippingSecret) : 'incorrect-fixture-secret').update(raw).digest('base64');
  const headers: Record<string, string> = type === 'payment' ? { 'x-shopify-shop-domain': 'paynship-harness.myshopify.com', 'x-shopify-topic': 'orders/paid', 'x-shopify-hmac-sha256': signature }
    : { 'x-paynship-signature': signature };
  return api.post(`/api/webhooks/${type === 'payment' ? 'purchases' : 'shipping'}`, { data: raw, headers: { ...headers, 'content-type': 'application/json' } });
}
