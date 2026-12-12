import { createHmac } from 'node:crypto';
import { LAUNCH_DESTINATIONS } from '../../lib/purchases/countries.ts';

export const STAGES = [
  { id: 'database', title: 'Database & permissions', level: 'Real PostgreSQL', owner: 'Data & security', description: 'Disposable schema, migration, RLS smoke and restricted application role.' },
  { id: 'authentication', title: 'Login & operator MFA', level: 'Local Supabase Auth', owner: 'Identity specialist', description: 'Password authentication, verified accounts, TOTP and ownership through real HTTP routes.' },
  { id: 'current-gates', title: 'Today’s release gates', level: 'Current application rules', owner: 'Trade & release', description: 'Expired rules and unsupported destinations must block payment.' },
  { id: 'journey', title: 'Purchase → payment → delivery', level: 'Historical synthetic rehearsal', owner: 'Payments & fulfillment', description: 'Real app and database; synthetic Shopify/carrier contracts, fictional customs evidence and October 18 test clock.' },
  { id: 'payment-expiry', title: 'Late payment & recovery', level: 'Historical expiry rehearsal', owner: 'Payments & trade', description: 'Advance the isolated app clock beyond the sample quote deadline. Late payment stays held until evidence is reviewed; paid amounts remain unchanged.' },
  { id: 'cleanup', title: 'Cleanup & isolation', level: 'Local process and data cleanup', owner: 'Verification lead', description: 'Stop this run’s services and remove its disposable database and private runtime config.' },
];
export const DESTINATIONS = [
  { id: 'beijing', name: 'Beijing', country: 'CN', region: 'Beijing', postalCode: '100000' },
  { id: 'texas', name: 'Texas (Austin sample)', country: 'US', region: 'TX', postalCode: '78701' },
  { id: 'mexico-city', name: 'Mexico City', country: 'MX', region: 'Ciudad de Mexico', postalCode: '06000' },
  { id: 'new-york', name: 'New York City', country: 'US', region: 'NY', postalCode: '10001' },
  { id: 'fukuoka', name: 'Fukuoka', country: 'JP', region: 'Fukuoka', postalCode: '810-0001' },
  { id: 'osaka', name: 'Osaka', country: 'JP', region: 'Osaka', postalCode: '530-0001' },
];
export const LIVE_GAPS = [
  ['Identity', 'Hosted email delivery, recovery and enabled social providers have not been certified by this local run.'],
  ['Payments', 'Shopify sandbox checkout, settlement, reconciliation and refunds need provider evidence. The rehearsal uses a local protocol simulator.'],
  ['Trade', 'Current SKU, recipient/importer, customs, country and carrier evidence must be approved for each real order.'],
  ['HOME_HUB', 'Physical receipt, inspection, packing measurements, consent and dispatch need an operational trial.'],
  ['Consolidation', 'The plan compiler is advisory; intake, consent persistence and carrier booking are not implemented.'],
  ['Delivery', 'A contracted carrier adapter and a real tracked test shipment are unverified. Signed sample events prove only the receiver contract.'],
  ['Operations', 'Production Redis/WAF, recovery, load, monitoring and incident response need deployment-specific evidence.'],
];

export function assessReadiness({ stages = [], policyDueAt, now = Date.now() }) {
  const checked = STAGES.map(stage => ({ ...stage, ...(stages.find(result => result.id === stage.id) ?? { status: 'not_run' }) }));
  const policyExpired = !!policyDueAt && (!Number.isFinite(Date.parse(policyDueAt)) || Date.parse(policyDueAt) <= now);
  return {
    stages: checked, policyDueAt, policyExpired,
    testStatus: checked.some(x => x.status === 'failed') ? 'failed' : checked.every(x => x.status === 'passed') ? 'passed' : 'incomplete',
    // This harness has no authority to certify live providers, legal rules or physical operations.
    liveSalesAllowed: false, liveGaps: LIVE_GAPS,
    destinations: DESTINATIONS.map(place => ({ ...place, intake: LAUNCH_DESTINATIONS.includes(place.country) ? 'review_only' : 'unsupported', liveStatus: 'blocked',
      reason: !LAUNCH_DESTINATIONS.includes(place.country) ? 'Outside current launch intake; no route implemented for this country.' : policyExpired ? 'Internal policy review overdue; provider and route evidence missing.' : 'Provider and per-SKU route evidence missing.' })),
  };
}

export function safeEnvironment(source = process.env) {
  return { PATH: source.PATH || '/usr/bin:/bin', LANG: 'C.UTF-8', NEXT_TELEMETRY_DISABLED: '1' };
}
export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}
export function jwt(payload, secret) {
  const head = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${head}.${body}.${createHmac('sha256', secret).update(`${head}.${body}`).digest('base64url')}`;
}
export function totp(secret, now = Date.now(), digits = 6) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const bits = [...secret.toUpperCase().replace(/=+$/, '')].map(char => {
    const value = alphabet.indexOf(char); if (value < 0) throw new Error('Invalid test TOTP secret');
    return value.toString(2).padStart(5, '0');
  }).join('');
  const key = Buffer.from((bits.match(/.{8}/g) ?? []).map(byte => parseInt(byte, 2)));
  const counter = Buffer.alloc(8); counter.writeBigUInt64BE(BigInt(Math.floor(now / 30000)));
  const hash = createHmac('sha1', key).update(counter).digest(); const offset = hash.at(-1) & 15;
  return String((hash.readUInt32BE(offset) & 0x7fffffff) % 10 ** digits).padStart(digits, '0');
}
