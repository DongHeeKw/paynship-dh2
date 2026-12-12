import { spawn, execFileSync } from 'node:child_process';
import { randomBytes, createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, openSync, closeSync, symlinkSync, rmSync, copyFileSync } from 'node:fs';
import { resolve, join, dirname } from 'node:path';
import net from 'node:net';
import { copyPreviewSources } from '../preview/preview-isolation.mjs';
import { safeEnvironment, jwt, DESTINATIONS } from './model.mjs';
import { startGateway } from './gateway.mjs';
import { writeReport } from './report.mjs';
import { verifiedTestCount } from './evidence.mjs';

const root = resolve('.');
const startedAt = new Date().toISOString();
const id = startedAt.replace(/[^0-9]/g, '') + '-' + randomBytes(3).toString('hex');
const output = join(root, 'test-results/backend-harness', id);
mkdirSync(output, { recursive: true }); mkdirSync(join(root, '.tools'), { recursive: true });
const runDir = mkdtempSync(join(root, '.tools/backend-run-'));
const snapshot = join(runDir, 'app'); mkdirSync(snapshot);
const configPath = join(runDir, 'runtime.json');
const stages = [];
const git = args => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const sourcePaths = git(['ls-files', '-z', '--cached', '--others', '--exclude-standard']).split('\0').filter(path => path && !/^\.env(?:$|\.)/.test(path.split('/').at(-1)));
const fingerprint = createHash('sha256');
for (const path of [...new Set(sourcePaths)].sort()) if (existsSync(join(root, path))) fingerprint.update(path).update('\0').update(readFileSync(join(root, path)));
const sourceHash = fingerprint.digest('hex');
const dueMatch = readFileSync(join(root, 'lib/customs/sources.ts'), 'utf8').match(/POLICY_REVIEW_DUE_AT = '([^']+)'/);
if (!dueMatch) throw new Error('Cannot identify current policy deadline; report must not guess');
const run = { id, startedAt, mode: process.env.CI ? 'GitHub Actions' : 'local', commit: git(['rev-parse', 'HEAD']), dirty: Boolean(git(['status', '--porcelain'])), sourceHash, policyDueAt: dueMatch[1], stages };
const baseEnv = safeEnvironment();
const binRoot = join(root, '.tools/harness-bin');
const pgBin = existsSync('/usr/lib/postgresql/16/bin/initdb') ? '/usr/lib/postgresql/16/bin' : join(binRoot, 'pg/usr/lib/postgresql/16/bin');
const pgEnv = { ...baseEnv, LD_LIBRARY_PATH: join(binRoot, 'pg/usr/lib/x86_64-linux-gnu') };
const authBin = join(binRoot, 'auth/auth');
let postgresStarted = false; let gatewayStop; let app;
const children = new Set();
let currentLog;
function logFile(name) { return join(output, name); }
function command(binary, args, options = {}) {
  return new Promise((resolvePromise, reject) => {
    const fd = openSync(currentLog ?? logFile('setup.log'), 'a');
    const child = spawn(binary, args, { cwd: snapshot, env: baseEnv, stdio: ['ignore', fd, fd], ...options });
    children.add(child); child.on('error', reject);
    child.on('exit', code => { children.delete(child); closeSync(fd); code === 0 ? resolvePromise() : reject(new Error(`${binary.split('/').at(-1)} exited ${code}; inspect the stage log`)); });
  });
}
function daemon(binary, args, env, cwd, log) {
  const fd = openSync(logFile(log), 'a');
  const child = spawn(binary, args, { cwd, env, detached: true, stdio: ['ignore', fd, fd] });
  children.add(child); closeSync(fd); child.on('error', () => {}); child.on('exit', () => children.delete(child));
  return child;
}
async function stop(child) {
  if (!child || child.exitCode !== null || !child.pid) return;
  try { process.kill(-child.pid, 'SIGTERM'); } catch { child.kill('SIGTERM'); }
  await Promise.race([new Promise(resolvePromise => child.once('exit', resolvePromise)), new Promise(resolvePromise => setTimeout(resolvePromise, 5000))]);
  if (child.exitCode === null) { try { process.kill(-child.pid, 'SIGKILL'); } catch { child.kill('SIGKILL'); } }
}
async function freePort() {
  const server = net.createServer(); await new Promise(resolvePromise => server.listen(0, '127.0.0.1', resolvePromise));
  const port = server.address().port; await new Promise(resolvePromise => server.close(resolvePromise)); return port;
}
async function ready(url, limit = 90000) {
  const deadline = Date.now() + limit;
  while (Date.now() < deadline) {
    try { const response = await fetch(url, { signal: AbortSignal.timeout(4000) }); if (response.ok) { await response.text(); return; } } catch {}
    await new Promise(resolvePromise => setTimeout(resolvePromise, 300));
  }
  throw new Error(`Local service did not become ready: ${new URL(url).pathname}`);
}
function report() {
  writeReport(output, run);
  writeFileSync(join(root, 'test-results/backend-harness/latest.json'), JSON.stringify({ id, directory: output }));
}
async function stage(stageId, action) {
  const entry = { id: stageId, status: 'running', log: `${stageId}.log` }; stages.push(entry); currentLog = logFile(entry.log); writeFileSync(currentLog, '');
  const start = Date.now(); report(); console.log(`Running ${stageId}…`);
  try { await action(entry); entry.status = 'passed'; console.log(`PASS ${stageId}`); }
  catch (error) { entry.status = 'failed'; entry.detail = error.message; throw error; }
  finally { entry.durationMs = Date.now() - start; report(); }
}
const ports = new Set();
while (ports.size < 4) ports.add(await freePort());
const [pgPort, authPort, appPort, gatewayPort] = ports;
const secret = () => randomBytes(32).toString('hex');
const config = { gateway: `http://127.0.0.1:${gatewayPort}`, gatewayPort, authPort, appPort, pgPort, controlKey: secret(),
  jwtSecret: secret(), password: secret(), dbPassword: secret(), appPassword: secret(), paymentSecret: secret(), shippingSecret: secret(), piiKey: secret(),
  historicalAt: '2026-10-18T12:00:00.000Z', actors: {}, output };
const tokenTime = Math.floor(Date.now() / 1000);
config.anonKey = jwt({ role: 'anon', iss: 'supabase', iat: tokenTime, exp: tokenTime + 7200 }, config.jwtSecret);
config.serviceKey = jwt({ role: 'service_role', iss: 'supabase', iat: tokenTime, exp: tokenTime + 7200 }, config.jwtSecret);
const dbUrl = `postgresql://postgres:${config.dbPassword}@127.0.0.1:${pgPort}/paynship_ci`;
const schemaEnv = { ...pgEnv, DATABASE_URL: dbUrl, DIRECT_URL: dbUrl };
const pgData = join(runDir, 'pgdata');
const sql = value => `'${String(value).replaceAll("'", "''")}'`;
function psql(args, database = 'paynship_ci') { return command(join(pgBin, 'psql'), ['-X', '-v', 'ON_ERROR_STOP=1', '-h', '127.0.0.1', '-p', String(pgPort), '-U', 'postgres', '-d', database, ...args], { env: { ...pgEnv, PGPASSWORD: config.dbPassword } }); }
async function authAdmin(path, payload) {
  const response = await fetch(`${config.gateway}/auth/v1/admin/${path}`, { method: 'POST', headers: { authorization: `Bearer ${config.serviceKey}`, apikey: config.anonKey, 'content-type': 'application/json' }, body: JSON.stringify(payload) });
  if (!response.ok) throw new Error(`Local Auth setup rejected (${response.status})`);
  return response.json();
}
async function launchApp(historical) {
  if (historical) { config.historicalWallStart = Date.now(); writeFileSync(configPath, JSON.stringify({ ...JSON.parse(readFileSync(configPath, 'utf8')), historicalAt: config.historicalAt, historicalWallStart: config.historicalWallStart }), { mode: 0o600 }); }
  const env = { ...baseEnv, NODE_ENV: 'development', NEXT_PUBLIC_APP_URL: config.gateway, NEXT_PUBLIC_SUPABASE_URL: config.gateway,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: config.anonKey, DATABASE_URL: `postgresql://paynship_app:${config.appPassword}@127.0.0.1:${pgPort}/paynship_ci`,
    DIRECT_URL: '', PII_ENCRYPTION_KEY: config.piiKey, ADMIN_OPERATORS: config.actors.operator.email, ADMIN_SUPER_ADMINS: config.actors.superadmin.email,
    SHOPIFY_STORE_DOMAIN: 'paynship-harness.myshopify.com', SHOPIFY_ADMIN_ACCESS_TOKEN: 'synthetic-never-real', SHOPIFY_WEBHOOK_SECRET: config.paymentSecret,
    SHIPPING_WEBHOOK_SECRET: config.shippingSecret, PAYNSHIP_HARNESS_CONFIG: configPath, PAYNSHIP_HARNESS_CLOCK: historical ? 'historical' : 'current',
    NODE_OPTIONS: `--import=${join(snapshot, 'scripts/harness/network.mjs')}` };
  app = daemon(process.execPath, [join(root, 'node_modules/next/dist/bin/next'), 'dev', '--hostname', '127.0.0.1', '--port', String(appPort)], env, snapshot, historical ? `app-${config.historicalAt.slice(0, 10)}.log` : 'app-current.log');
  await ready(`${config.gateway}/api/health`);
  for (const path of ['/login', '/purchase']) await ready(config.gateway + path);
}
async function playwright(name, grep) {
  const phaseOutput = join(output, name); mkdirSync(phaseOutput, { recursive: true });
  const entry = stages.at(-1); entry.report = `${name}/html/index.html`;
  await command(process.execPath, [join(root, 'node_modules/@playwright/test/cli.js'), 'test', '--config', join(snapshot, 'scripts/harness/playwright.config.ts'), '--grep', grep], {
    cwd: snapshot, env: { ...baseEnv, PAYNSHIP_HARNESS_CONFIG: configPath, HARNESS_OUTPUT: phaseOutput, HARNESS_PHASE: name },
  });
  entry.testCount = verifiedTestCount(JSON.parse(readFileSync(join(phaseOutput, 'results.json'), 'utf8')));
}
async function cleanup() {
  for (const child of [...children]) await stop(child);
  gatewayStop?.();
  if (postgresStarted) {
    execFileSync(join(pgBin, 'pg_ctl'), ['-D', pgData, '-m', 'fast', '-w', 'stop'], { env: pgEnv, stdio: 'ignore' });
  }
  if (runDir.startsWith(join(root, '.tools/backend-run-'))) rmSync(runDir, { recursive: true, force: true });
}
let cancelled = false;
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, async () => { cancelled = true; const running = stages.find(x => x.status === 'running'); if (running) running.status = 'failed'; report(); await cleanup(); process.exit(130); });
try {
  await stage('database', async entry => {
    if (!existsSync(join(pgBin, 'initdb')) || !existsSync(authBin)) throw new Error('Run npm run verify:setup first (Linux x64). No external database is accepted.');
    copyPreviewSources(root, snapshot, sourcePaths); symlinkSync(join(root, 'node_modules'), join(snapshot, 'node_modules'), 'dir');
    const passwordFile = join(runDir, 'pg-password'); writeFileSync(passwordFile, config.dbPassword, { mode: 0o600 });
    await command(join(pgBin, 'initdb'), ['-D', pgData, '-U', 'postgres', '--auth-local=trust', '--auth-host=scram-sha-256', `--pwfile=${passwordFile}`, '--locale=C.UTF-8'], { env: pgEnv });
    const socketDir = join(runDir, 'socket'); mkdirSync(socketDir);
    await command(join(pgBin, 'pg_ctl'), ['-D', pgData, '-l', logFile('postgres.log'), '-o', `-h 127.0.0.1 -p ${pgPort} -k ${socketDir} -c timezone=UTC`, '-w', 'start'], { env: pgEnv }); postgresStarted = true;
    await psql(['-c', 'CREATE DATABASE paynship_ci'], 'postgres'); await psql(['-c', 'CREATE DATABASE paynship_auth'], 'postgres');
    await psql(['-c', 'CREATE SCHEMA auth; ALTER DATABASE paynship_auth SET search_path TO auth, public'], 'paynship_auth');
    await psql(['-c', 'CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN;']);
    await command(process.execPath, [join(snapshot, 'scripts/ci/make-pre-purchase-schema.mjs'), join(runDir, 'legacy.prisma')], { env: schemaEnv });
    const baseline = execFileSync(join(root, 'node_modules/.bin/prisma'), ['migrate', 'diff', '--from-empty', '--to-schema-datamodel', join(runDir, 'legacy.prisma'), '--script'], { cwd: snapshot, env: schemaEnv, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
    const baselinePath = join(runDir, 'baseline.sql'); writeFileSync(baselinePath, baseline);
    await psql(['--single-transaction', '-f', baselinePath]);
    await psql(['-f', join(snapshot, 'prisma/sql/2026-10-11-purchase-flow.sql')]);
    await psql(['-f', join(snapshot, 'deploy/linux/runtime-role.sql')]);
    await psql(['-c', `ALTER ROLE paynship_app PASSWORD ${sql(config.appPassword)}; UPDATE admin_settings SET maintenance_mode=false, shopify_enabled=true, use_mock_checkout=false;`]);
    await command(join(pgBin, 'psql'), ['-X', '-v', 'ON_ERROR_STOP=1', '-h', '127.0.0.1', '-p', String(pgPort), '-U', 'postgres', '-d', 'paynship_ci', '-f', join(snapshot, 'scripts/security/db-smoke.sql')], { env: { ...pgEnv, PGPASSWORD: config.dbPassword, PGOPTIONS: '-c paynship.ephemeral_ci=true' } });
    entry.detail = 'Real PostgreSQL 16 initialized in a private temporary directory. Existing migration and DB/RLS smoke passed; app uses NOSUPERUSER/NOBYPASSRLS role.';
  });
  await stage('authentication', async entry => {
    gatewayStop = await startGateway(config);
    const authEnv = { ...pgEnv, API_EXTERNAL_URL: `${config.gateway}/auth/v1`, GOTRUE_API_HOST: '127.0.0.1', GOTRUE_API_PORT: String(authPort),
      GOTRUE_DB_DRIVER: 'postgres', GOTRUE_DB_DATABASE_URL: `postgresql://postgres:${config.dbPassword}@127.0.0.1:${pgPort}/paynship_auth`,
      GOTRUE_DB_NAMESPACE: 'auth', GOTRUE_SITE_URL: config.gateway, GOTRUE_URI_ALLOW_LIST: `${config.gateway}/**`, GOTRUE_JWT_SECRET: config.jwtSecret,
      GOTRUE_JWT_ADMIN_ROLES: 'service_role', GOTRUE_JWT_AUD: 'authenticated', GOTRUE_JWT_DEFAULT_GROUP_NAME: 'authenticated',
      GOTRUE_EXTERNAL_EMAIL_ENABLED: 'true', GOTRUE_MAILER_AUTOCONFIRM: 'false', GOTRUE_MFA_TOTP_ENROLL_ENABLED: 'true', GOTRUE_MFA_TOTP_VERIFY_ENABLED: 'true',
      GOTRUE_RATE_LIMIT_TOKEN_REFRESH: '500', GOTRUE_RATE_LIMIT_VERIFY: '500', GOTRUE_RATE_LIMIT_EMAIL_SENT: '100', GOTRUE_DISABLE_SIGNUP: 'true', LOG_LEVEL: 'warn' };
    await command(authBin, ['migrate'], { env: authEnv, cwd: join(binRoot, 'auth') });
    daemon(authBin, ['serve'], authEnv, join(binRoot, 'auth'), 'auth.log');
    await ready(`${config.gateway}/auth/v1/health`);
    for (const name of ['operator', 'superadmin', 'outsider', 'unconfirmed', 'browser', 'session', 'boundary', 'country-confirmation', 'operations', 'current', 'payment-failure', 'checkout-race', 'cancel-first', 'late-payment', ...DESTINATIONS.map(x => x.id)]) {
      const email = `${name}@example.invalid`;
      const user = await authAdmin('users', { email, password: config.password, email_confirm: name !== 'unconfirmed' });
      config.actors[name] = { id: user.id, email };
    }
    await psql(['-c', `INSERT INTO users (id,email,is_admin) VALUES ${['operator', 'superadmin'].map(name => `(${sql(config.actors[name].id)},${sql(config.actors[name].email)},true)`).join(',')};`]);
    writeFileSync(configPath, JSON.stringify(config), { mode: 0o600 });
    await launchApp(false); await playwright('authentication', '@identity');
    entry.detail = 'Official local Supabase Auth verifies password sessions and operator TOTP. App routes check the real user, DB role and AAL2. Email delivery/social OAuth remain unverified.';
  });
  await stage('current-gates', async entry => {
    await playwright('current-gates', '@current');
    entry.detail = 'Current wall-clock checks: expired policy refuses payable quotes; Mexico intake is rejected. Passing means the protection worked, not that sales are ready.';
  });
  await stage('journey', async entry => {
    await stop(app);
    // Fixture timestamp only in this disposable DB. Production policy/source dates are never edited.
    await psql(['-c', `CREATE FUNCTION harness_fixture_time() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN NEW.created_at := ${sql(config.historicalAt)}::timestamp; RETURN NEW; END $$;
      CREATE TRIGGER harness_fixture_time BEFORE INSERT ON purchase_requests FOR EACH ROW EXECUTE FUNCTION harness_fixture_time();`]);
    await launchApp(true); await playwright('journey', '@journey');
    entry.detail = 'Connected HTTP journey on a real DB at October 18 test time. Local synthetic payment/carrier responses; fictional customs evidence. No live charge or physical shipment.';
  });
  await stage('payment-expiry', async entry => {
    await stop(app);
    config.historicalAt = '2026-10-20T12:00:00.000Z';
    await launchApp(true); await playwright('payment-expiry', '@expiry');
    entry.detail = 'Only the isolated app clock advanced to October 20. The original DB quote/expiry and provider draft were retained. Signed synthetic late payment must stay held; review cannot change paid amounts. Host/Auth clocks and production policy dates are unchanged.';
  });
} catch (error) { console.error(error.message); process.exitCode = 1; }
finally { if (!cancelled) {
  try { await stage('cleanup', async entry => { await cleanup(); entry.detail = 'Stopped this run’s local services and removed its private runtime directory and database.'; }); }
  catch (error) { console.error('Cleanup failed:', error.message); process.exitCode = 1; }
  report(); console.log(`Evidence report: ${join(output, 'index.html')}`);
} }
