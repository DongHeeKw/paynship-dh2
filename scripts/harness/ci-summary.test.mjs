import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { safeEnvironment } from './model.mjs';

test('CI summary requires successful jobs and one passing report; it never certifies live sales', () => {
  const root = mkdtempSync(join(tmpdir(), 'paynship-summary-test-'));
  const jobs = { verify: { result: 'success' }, backend: { result: 'success' }, browser: { result: 'success' } };
  const run = value => {
    const child = spawnSync(process.execPath, [fileURLToPath(new URL('./ci-summary.mjs', import.meta.url))], {
      cwd: root, env: { ...safeEnvironment(), HARNESS_CI_JOBS: JSON.stringify(value) }, encoding: 'utf8', timeout: 10000,
    });
    assert.ifError(child.error);
    const summary = JSON.parse(readFileSync(join(root, 'test-results/ci-evidence/summary.json'), 'utf8'));
    assert.equal(summary.liveSalesAllowed, false);
    return child.status;
  };
  try {
    assert.equal(run(jobs), 1, 'Success jobs without the backend artifact must fail');
    const evidence = join(root, 'downloaded-evidence/run'); mkdirSync(evidence, { recursive: true });
    const report = status => writeFileSync(join(evidence, 'readiness.json'), JSON.stringify({ testStatus: status, policyDueAt: 'synthetic', sourceHash: 'fixture' }));
    report('failed'); assert.equal(run(jobs), 1);
    report('passed'); assert.equal(run(jobs), 0);
    assert.equal(run({ ...jobs, browser: { result: 'skipped' } }), 1);
    assert.equal(run({ ...jobs, verify: { result: 'cancelled' } }), 1);
    const duplicate = join(root, 'downloaded-evidence/duplicate'); mkdirSync(duplicate);
    writeFileSync(join(duplicate, 'readiness.json'), JSON.stringify({ testStatus: 'passed' }));
    assert.equal(run(jobs), 1, 'Two reports are ambiguous');
  } finally { rmSync(root, { recursive: true, force: true }); }
});
