import { readFileSync, writeFileSync, mkdirSync, appendFileSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { escapeHtml as h } from './model.mjs';

const jobs = JSON.parse(process.env.HARNESS_CI_JOBS ?? '{}');
const output = resolve('test-results/ci-evidence'); mkdirSync(output, { recursive: true });
const root = resolve('downloaded-evidence');
function findReports(directory) {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true }).flatMap(item => item.isDirectory() ? findReports(join(directory, item.name)) : item.name === 'readiness.json' ? [join(directory, item.name)] : []);
}
const files = findReports(root);
const reports = files.map(path => ({ path, data: JSON.parse(readFileSync(path, 'utf8')) }));
const rows = ['verify', 'backend', 'browser'].map(id => ({ id, status: jobs[id]?.result ?? 'not_run' }));
const status = rows.every(job => job.status === 'success') && reports.length === 1 && reports[0].data.testStatus === 'passed' ? 'PASSED' : 'INCOMPLETE OR FAILED';
const markdown = `# PayNShip evidence\n\nTest pipeline: **${status}**. Live sales: **NOT CERTIFIED**.\n\n| Job | Actual result |\n|---|---|\n${rows.map(job => `| ${job.id} | ${job.status} |`).join('\n')}\n\nDownload the **backend-readiness** artifact and open its dated folder's **index.html** for login/MFA, database, today’s safety gates and historical sample journeys. The **consolidation-browser-evidence** artifact covers customer screens and the advisory compiler.\n\n${reports.length === 1 ? `Backend test result: **${reports[0].data.testStatus}**. Internal customs review deadline: **${reports[0].data.policyDueAt}**. Source fingerprint: \`${reports[0].data.sourceHash}\`.` : 'Backend report missing or ambiguous: no pass is inferred.'}\n\nPayment/carrier contracts are simulated; live provider configuration, per-SKU customs eligibility, physical dispatch and refunds remain unverified. Mexico is outside current intake. An expected rejection is a passing safety assertion, not permission to sell.\n`;
writeFileSync(join(output, 'summary.md'), markdown);
writeFileSync(join(output, 'summary.json'), JSON.stringify({ status, liveSalesAllowed: false, jobs: rows, backendReportCount: reports.length }, null, 2));
writeFileSync(join(output, 'index.html'), `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>PayNShip CI evidence</title><style>body{max-width:900px;margin:40px auto;padding:20px;font:18px/1.6 system-ui;background:#fffaf2;color:#1c3048}pre{white-space:pre-wrap;overflow-wrap:anywhere}strong{color:#9d3225}</style><h1>PayNShip CI evidence</h1><strong>Live sales are not certified.</strong><pre>${h(markdown)}</pre>`);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown);
if (status !== 'PASSED') process.exitCode = 1;
