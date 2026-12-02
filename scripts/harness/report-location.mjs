import { readFileSync, realpathSync, statSync } from 'node:fs';
import { join, sep } from 'node:path';
const runId = /^\d{17}-[a-f0-9]{6}$/;

/** Resolve one immutable run; the landing URL re-reads latest on every visit. */
export function locateReport(directory, pathname) {
  const base = realpathSync(directory);
  if (pathname === '/') {
    const latest = JSON.parse(readFileSync(join(base, 'latest.json'), 'utf8'));
    if (!runId.test(latest.id) || realpathSync(latest.directory) !== join(base, latest.id)) throw new Error('Invalid latest report');
    return { redirect: `/${latest.id}/index.html` };
  }
  const parts = decodeURIComponent(pathname).split('/').slice(1);
  if (!runId.test(parts[0]) || parts.length < 2 || parts.some(part => !part || part === '.' || part === '..' || part.includes('\0') || part.includes('\\'))) throw new Error('Invalid report path');
  const root = realpathSync(join(base, parts[0]));
  if (root !== join(base, parts[0])) throw new Error('Report root must not redirect');
  const file = realpathSync(join(root, ...parts.slice(1)));
  if (!file.startsWith(root + sep) || !statSync(file).isFile()) throw new Error('Report file not found');
  return { file };
}
