import http from 'node:http';
import { realpathSync, createReadStream } from 'node:fs';
import { resolve, extname } from 'node:path';
import { locateReport } from './report-location.mjs';
const base = realpathSync(resolve('test-results/backend-harness'));
const mime = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.log': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };
const server = http.createServer((request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405).end(); return; }
  try {
    const location = locateReport(base, new URL(request.url, 'http://127.0.0.1').pathname);
    if (location.redirect) { response.writeHead(307, { Location: location.redirect, 'Cache-Control': 'no-store' }).end(); return; }
    const { file } = location;
    response.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' });
    if (request.method === 'HEAD') response.end(); else createReadStream(file).pipe(response);
  } catch { response.writeHead(404).end('Report file not found'); }
});
server.on('error', error => { console.error(error.message); process.exitCode = 1; });
server.listen(3115, '127.0.0.1', () => console.log('PayNShip evidence: http://127.0.0.1:3115 (Ctrl+C to stop)'));
