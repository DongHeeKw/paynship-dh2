import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, join } from 'node:path';
import { safeEnvironment } from './model.mjs';

if (process.platform !== 'linux' || process.arch !== 'x64') throw new Error('This local harness setup currently supports Linux x64; use the Ubuntu GitHub workflow on other systems.');
const root = resolve('.tools/harness-bin'); mkdirSync(root, { recursive: true });
const env = safeEnvironment();
const archive = join(root, 'auth.tar.xz');
const checksum = '056ed85d91c2077746fbf639e19ffdd557460c561139dada217f9560606d6852';
if (!existsSync(archive)) {
  const response = await fetch('https://github.com/supabase/auth/releases/download/v2.199.0/auth-v2.199.0-amd64.tar.xz', { signal: AbortSignal.timeout(90000) });
  if (!response.ok) throw new Error('Could not download pinned Supabase Auth release');
  writeFileSync(archive, Buffer.from(await response.arrayBuffer()));
}
if (createHash('sha256').update(readFileSync(archive)).digest('hex') !== checksum) throw new Error('Auth archive checksum mismatch; refusing to execute');
mkdirSync(join(root, 'auth'), { recursive: true });
execFileSync('tar', ['-xJf', archive, '-C', join(root, 'auth'), 'auth', 'migrations'], { env });
if (!existsSync('/usr/lib/postgresql/16/bin/initdb') && !existsSync(join(root, 'pg/usr/lib/postgresql/16/bin/initdb'))) {
  const debs = join(root, 'debs'); mkdirSync(debs, { recursive: true });
  execFileSync('apt-get', ['download', 'postgresql-16', 'postgresql-client-16', 'libpq5'], { cwd: debs, env, stdio: 'inherit' });
  for (const name of readdirSync(debs).filter(name => name.endsWith('.deb'))) execFileSync('dpkg-deb', ['-x', join(debs, name), join(root, 'pg')], { env });
}
console.log('Ready: pinned Supabase Auth 2.199.0 and PostgreSQL 16. No system service or real account changed.');
