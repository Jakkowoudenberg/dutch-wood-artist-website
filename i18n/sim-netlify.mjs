// Local simulation of Netlify: static dist + _headers CSP + edge function lang-redirect.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import handler from '../netlify/edge-functions/lang-redirect.ts';

const root = resolve('dist');
const country = process.env.SIM_COUNTRY || '';
const headersText = await readFile(resolve(root, '_headers'), 'utf8');
const globalHeaders = {};
let inGlobal = false;
for (const line of headersText.split('\n')) {
  if (/^\S/.test(line)) { inGlobal = line.trim() === '/*'; continue; }
  const m = line.match(/^\s+([^:]+):\s*(.*)$/);
  if (inGlobal && m) globalHeaders[m[1]] = m[2];
}
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png', '.xml': 'application/xml', '.txt': 'text/plain', '.json': 'application/json' };

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://' + req.headers.host);
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const request = new Request(url, { method: req.method, headers: req.headers });
  const cookies = Object.fromEntries((req.headers.cookie || '').split(/;\s*/).filter(Boolean).map(p => { const i = p.indexOf('='); return [p.slice(0, i), p.slice(i + 1)]; }));
  const context = { geo: country ? { country: { code: country } } : undefined, cookies: { get: n => cookies[n] } };
  const edge = await handler(request, context);
  for (const [k, v] of Object.entries(globalHeaders)) res.setHeader(k, v);
  if (edge) {
    res.statusCode = edge.status;
    edge.headers.forEach((v, k) => { if (k.toLowerCase() === 'set-cookie') res.setHeader('Set-Cookie', v); else res.setHeader(k, v); });
    res.end();
    return;
  }
  let path = decodeURIComponent(url.pathname);
  let file = resolve(root, '.' + path);
  try {
    const s = await stat(file);
    if (s.isDirectory()) file = resolve(file, 'index.html');
  } catch {
    try { await stat(file + '.html'); file = file + '.html'; }
    catch { try { await stat(file + '/index.html'); res.statusCode = 301; res.setHeader('Location', path + '/'); res.end(); return; } catch { res.statusCode = 404; res.end('not found'); return; } }
  }
  try {
    const body = await readFile(file);
    res.setHeader('Content-Type', types[extname(file)] || 'application/octet-stream');
    res.end(body);
  } catch { res.statusCode = 404; res.end('not found'); }
}).listen(Number(process.env.PORT || 4188), '127.0.0.1', () => console.log('sim on', process.env.PORT || 4188, 'country', country || '(none)'));
