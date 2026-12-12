import test from 'node:test';
import assert from 'node:assert/strict';
import { installHistoricalClock } from './clock.mjs';

test('the isolated historical clock preserves native Date APIs used by Next and Auth', () => {
  const RealDate = Date; const anchor = '2026-10-18T12:00:00.000Z';
  const restore = installHistoricalClock(anchor);
  try {
    assert.ok(Math.abs(Date.now() - RealDate.parse(anchor)) < 1000);
    assert.equal(Date.parse(anchor), RealDate.parse(anchor));
    assert.equal(Date.UTC(2026, 9, 18, 12), RealDate.parse(anchor));
    assert.ok(Object.hasOwn(Date, 'parse')); assert.ok(Object.hasOwn(Date, 'UTC'));
    assert.equal(new Date(0).toISOString(), '1970-01-01T00:00:00.000Z');
    assert.equal(typeof Date(), 'string'); assert.ok(new Date() instanceof Date);
  } finally { restore(); }
  assert.equal(Date, RealDate);
});
