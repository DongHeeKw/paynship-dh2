import http from 'node:http';
import net from 'node:net';
import { simulatedShopify } from './provider.mjs';
import { createResponseGate } from './response-gate.mjs';

export async function startGateway(config) {
  const provider = simulatedShopify();
  const responseGate = createResponseGate();
  const server = http.createServer(async (request, response) => {
    const path = new URL(request.url, config.gateway).pathname;
    if (path.startsWith('/__provider/')) {
      if (request.headers['x-harness-key'] !== config.controlKey) { response.writeHead(403).end(); return; }
      try {
        const chunks = []; let size = 0;
        for await (const chunk of request) { size += chunk.length; if (size > 65536) throw new Error('Body too large'); chunks.push(chunk); }
        const payload = JSON.parse(Buffer.concat(chunks).toString());
        let data;
        if (path === '/__provider/pay') data = provider.pay(payload.id, payload.paidAt);
        else if (path === '/__provider/fail-next') { provider.failNextCreationResponse(); data = { armed: true }; }
        else if (path === '/__provider/inspect') data = provider.inspect();
        else if (path === '/__provider/hold-next') { responseGate.arm(); data = { armed: true }; }
        else if (path === '/__provider/release') { responseGate.release(); data = { released: true }; }
        else if (path === '/__provider/gate') data = { status: responseGate.status() };
        else if (path === '/__provider/graphql') {
          data = provider(payload);
          if (payload.query?.includes('mutation PurchasePayment')) await responseGate.wait();
        }
        else throw new Error('Unknown fixture control');
        response.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(data));
      } catch (error) { response.writeHead(error.status === 503 ? 503 : 400).end(JSON.stringify({ error: 'Synthetic provider failure' })); }
      return;
    }
    const auth = path.startsWith('/auth/v1/');
    const upstream = http.request({ hostname: '127.0.0.1', port: auth ? config.authPort : config.appPort,
      method: request.method, path: auth ? request.url.replace('/auth/v1', '') : request.url, headers: request.headers }, result => {
      response.writeHead(result.statusCode, result.headers); result.pipe(response);
    });
    upstream.on('error', () => { if (!response.headersSent) response.writeHead(502); response.end('Local test service starting'); });
    request.pipe(upstream);
  });
  server.on('upgrade', (request, socket, head) => {
    const upstream = net.connect(config.appPort, '127.0.0.1', () => {
      upstream.write(`${request.method} ${request.url} HTTP/1.1\r\n${Object.entries(request.headers).map(([key, value]) => `${key}: ${value}`).join('\r\n')}\r\n\r\n`);
      upstream.write(head); socket.pipe(upstream); upstream.pipe(socket);
    });
    upstream.on('error', () => socket.destroy()); socket.on('error', () => upstream.destroy());
    socket.on('close', () => upstream.destroy());
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(config.gatewayPort, '127.0.0.1', resolve); });
  return () => { responseGate.release(); server.closeAllConnections(); server.close(); };
}
