import test from 'node:test';
import assert from 'node:assert/strict';
import { assessReadiness, safeEnvironment, escapeHtml, totp } from './model.mjs';

test('passing rehearsals cannot approve any real destination or an expired policy', () => {
  const report = assessReadiness({ stages: [{ id: 'journey', status: 'passed' }], policyDueAt: '2026-11-11T00:00:00Z', now: Date.parse('2026-11-30T00:00:00Z') });
  assert.equal(report.liveSalesAllowed, false);
  assert.equal(report.policyExpired, true);
  assert.deepEqual(report.destinations.map(x => x.id), ['beijing', 'texas', 'mexico-city', 'new-york', 'fukuoka', 'osaka']);
  assert.equal(report.destinations.find(x => x.id === 'mexico-city').intake, 'unsupported');
  assert.ok(report.destinations.every(x => x.liveStatus === 'blocked'));
});

test('absent stage results remain not run; failed steps never become a passing run', () => {
  const report = assessReadiness({ stages: [{ id: 'database', status: 'failed' }], policyDueAt: null, now: 0 });
  assert.equal(report.stages.find(x => x.id === 'authentication').status, 'not_run');
  assert.equal(report.testStatus, 'failed');
  assert.equal(report.liveSalesAllowed, false);
});

test('payment expiry verification is required even when the original stages passed', () => {
  const stages = ['database', 'authentication', 'current-gates', 'journey', 'cleanup'].map(id => ({ id, status: 'passed' }));
  assert.equal(assessReadiness({ stages }).testStatus, 'incomplete');
  assert.equal(assessReadiness({ stages: [...stages, { id: 'payment-expiry', status: 'passed' }] }).testStatus, 'passed');
});

test('child processes receive no inherited production secrets or injected loaders', () => {
  const env = safeEnvironment({ PATH: '/usr/bin', DATABASE_URL: 'production', NODE_OPTIONS: '--import evil', SHOPIFY_ADMIN_ACCESS_TOKEN: 'real', HOME: '/private', PII_ENCRYPTION_KEY: 'real' });
  assert.deepEqual(env, { PATH: '/usr/bin', LANG: 'C.UTF-8', NEXT_TELEMETRY_DISABLED: '1' });
});

test('report escapes untrusted evidence labels', () => {
  assert.equal(escapeHtml('<script>"&\''), '&lt;script&gt;&quot;&amp;&#39;');
});

test('TOTP matches the independent RFC 6238 SHA1 vector', () => {
  assert.equal(totp('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', 59000, 8), '94287082');
});
