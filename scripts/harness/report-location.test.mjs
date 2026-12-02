import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { locateReport } from './report-location.mjs';

test('latest follows new attempts while old run links remain stable and private paths stay inaccessible', () => {
  const temporary = mkdtempSync(join(tmpdir(), 'paynship-report-'));
  const base = join(temporary, 'reports'); mkdirSync(base);
  const ids = ['20261202000000000-aaaaaa', '20261202000000001-bbbbbb'];
  for (const id of ids) { mkdirSync(join(base, id)); writeFileSync(join(base, id, 'index.html'), id); }
  const latest = id => writeFileSync(join(base, 'latest.json'), JSON.stringify({ id, directory: join(base, id) }));
  try {
    latest(ids[0]); assert.equal(locateReport(base, '/').redirect, `/${ids[0]}/index.html`);
    latest(ids[1]); assert.equal(locateReport(base, '/').redirect, `/${ids[1]}/index.html`);
    assert.equal(locateReport(base, `/${ids[0]}/index.html`).file, join(base, ids[0], 'index.html'));
    assert.throws(() => locateReport(base, '/latest.json'));
    writeFileSync(join(temporary, 'private.txt'), 'private');
    symlinkSync(join(temporary, 'private.txt'), join(base, ids[1], 'escape.txt'));
    for (const path of [`/${ids[1]}/escape.txt`, `/${ids[1]}/%2e%2e/latest.json`, '/%00', '/../../private.txt']) assert.throws(() => locateReport(base, path));
    writeFileSync(join(base, 'latest.json'), JSON.stringify({ id: ids[0], directory: temporary }));
    assert.throws(() => locateReport(base, '/'));
  } finally { rmSync(temporary, { recursive: true, force: true }); }
});
