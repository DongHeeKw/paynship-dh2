import test from 'node:test';
import assert from 'node:assert/strict';
import { verifiedTestCount } from './evidence.mjs';

test('missing, empty, skipped, flaky or failing browser evidence cannot become PASS', () => {
  for (const result of [{}, { stats: { expected: 0 } }, { stats: { expected: 2, unexpected: 0, skipped: 1, flaky: 0 } },
    { stats: { expected: 2, unexpected: 1, skipped: 0, flaky: 0 } }, { stats: { expected: 2, unexpected: 0, skipped: 0, flaky: 1 } }]) {
    assert.throws(() => verifiedTestCount(result), /complete passing/);
  }
  assert.equal(verifiedTestCount({ stats: { expected: 3, unexpected: 0, skipped: 0, flaky: 0 } }), 3);
});

test('runner errors invalidate otherwise passing scenario counts', () => {
  const stats = { expected: 3, unexpected: 0, skipped: 0, flaky: 0 };
  assert.throws(() => verifiedTestCount({ stats, errors: [{ message: 'global teardown failed' }] }), /complete passing/);
  assert.equal(verifiedTestCount({ stats, errors: [] }), 3);
});
