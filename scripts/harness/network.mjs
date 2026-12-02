// Loaded only into the disposable source snapshot, never into the shipped app.
import { readFileSync } from 'node:fs';
import { installHistoricalClock } from './clock.mjs';
if (!process.env.PAYNSHIP_HARNESS_CONFIG || !process.cwd().includes('/.tools/backend-run-')) throw new Error('Harness network guard requires an isolated source snapshot');
const config = JSON.parse(readFileSync(process.env.PAYNSHIP_HARNESS_CONFIG, 'utf8'));
const originalFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url);
  if (url.hostname === 'paynship-harness.myshopify.com' && /^\/admin\/api\/\d{4}-\d{2}\/graphql\.json$/.test(url.pathname)) {
    return originalFetch(`${config.gateway}/__provider/graphql`, { ...init, headers: { ...Object.fromEntries(new Headers(init?.headers)), 'x-harness-key': config.controlKey } });
  }
  if (url.origin !== config.gateway) throw new Error('Harness blocked external fetch');
  return originalFetch(input, init);
};
if (process.env.PAYNSHIP_HARNESS_CLOCK === 'historical') installHistoricalClock(config.historicalAt);
