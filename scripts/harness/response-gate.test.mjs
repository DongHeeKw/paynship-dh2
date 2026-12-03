import test from 'node:test';
import assert from 'node:assert/strict';
import { createResponseGate } from './response-gate.mjs';

test('one response can be held until explicit release; later responses proceed', async () => {
  let expire; let cleared = false;
  const gate = createResponseGate({ schedule: callback => { expire = callback; return 1; }, cancel: () => { cleared = true; } });
  await gate.wait(); assert.equal(gate.status(), 'idle');
  gate.arm(); assert.equal(gate.status(), 'armed');
  let completed = false;
  const waiting = gate.wait().then(() => { completed = true; });
  await Promise.resolve(); assert.equal(completed, false); assert.equal(gate.status(), 'waiting');
  assert.throws(() => gate.arm(), /already/);
  await gate.wait(); // Only the armed response is held.
  const staleTimer = expire;
  gate.release(); await waiting;
  assert.equal(completed, true); assert.equal(cleared, true); assert.equal(gate.status(), 'idle');
  gate.arm(); const later = gate.wait();
  staleTimer(); assert.equal(gate.status(), 'waiting'); // A stale timer cannot affect a later operation.
  gate.release(); await later;
  gate.arm(); gate.release(); await gate.wait(); assert.equal(gate.status(), 'idle');
});

test('an unreleased fixture response fails within its bound and the gate can be reused', async () => {
  let expire; let bound;
  const gate = createResponseGate({ schedule: (callback, milliseconds) => { expire = callback; bound = milliseconds; return 1; }, cancel: () => {} });
  gate.arm(); const waiting = gate.wait();
  assert.equal(bound, 10000);
  expire(); await assert.rejects(waiting, error => error.status === 503);
  assert.equal(gate.status(), 'idle');
  gate.arm(); const next = gate.wait(); gate.release(); await next;
});
