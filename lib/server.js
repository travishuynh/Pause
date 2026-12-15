import { createHmac, timingSafeEqual, createHash } from 'node:crypto';
import { newState } from '../public/core.js';

const KEY = 'pause:state';

/* ---------- storage ---------- */

const memory = { value: null, rev: '0' }; // only used by scripts/dev.mjs and the tests
async function redis(cmd) {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw Object.assign(new Error('The database is not connected. Add Upstash Redis in Vercel, then redeploy.'), { status: 503 });
  const r = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw Object.assign(new Error('The database did not respond. Try again.'), { status: 503 });
  return j.result;
}
const dev = () => process.env.PAUSE_STORE === 'memory';
async function load() {
  const [value, rev] = dev() ? [memory.value, memory.rev] : await redis(['MGET', KEY, KEY + ':rev']);
  return { state: value ? JSON.parse(value) : newState(), rev: rev ?? '0', value };
}
// Saves only if nobody else saved since we loaded.
const CAS = "if (redis.call('GET',KEYS[2]) or '0')==ARGV[1] then redis.call('SET',KEYS[1],ARGV[2]) redis.call('SET',KEYS[2],ARGV[3]) return 1 else return 0 end";
async function save(state, rev) {
  const next = String(+rev + 1), json = JSON.stringify(state);
  if (dev()) { if (memory.rev !== rev) return false; memory.value = json; memory.rev = next; return true; }
  return (await redis(['EVAL', CAS, '2', KEY, KEY + ':rev', String(rev), json, next])) === 1;
}
// Runs fn on the latest state and saves it. Two things at once both get kept.
export async function update(fn) {
  for (let i = 0; i < 8; i++) {
    const { state, rev, value } = await load();
    const result = fn(state);
    if (value && JSON.stringify(state) === value) return { state, result }; // nothing changed, so skip the save
    if (await save(state, rev)) return { state, result };
    await new Promise(r => setTimeout(r, 15 * (i + 1) * Math.random() + 5));
  }
  throw Object.assign(new Error('Busy. Try again.'), { status: 503 });
}

/* ---------- the private key ---------- */

const hash = s => createHash('sha256').update(String(s)).digest();
const equal = (a, b) => timingSafeEqual(hash(a), hash(b));
function secret() {
  const k = (process.env.APP_KEY || '').trim();
  if (k.length < 24) throw Object.assign(new Error('Set APP_KEY in Vercel to at least 24 characters, then redeploy.'), { status: 503 });
  return k;
}
export const keyMatches = given => equal(String(given || '').trim(), secret());
const ticket = () => createHmac('sha256', secret()).update('pause-login-1').digest('hex');
export function setCookie(req, res) {
  const local = /^(localhost|127\.)/.test(req.headers.host || '');
  res.setHeader('Set-Cookie', `pause=${ticket()}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${local ? '' : '; Secure'}`);
}
function allowed(req) {
  const given = req.headers['x-app-key'];
  if (given) return keyMatches(given);
  const c = /(?:^|;\s*)pause=([a-f0-9]{64})/.exec(req.headers.cookie || '');
  if (!c || !equal(c[1], ticket())) return false;
  // A browser request that changes something must come from the app itself.
  return req.method === 'GET' || req.headers['x-pause'] === '1';
}

/* ---------- request helpers ---------- */

async function body(req) {
  let b;
  try { b = req.body; } catch { throw Object.assign(new Error('Send the request body as JSON.'), { status: 400 }); } // Vercel parses on access
  if (b === undefined) {
    const chunks = []; let size = 0;
    for await (const c of req) { size += c.length; if (size > 300000) throw Object.assign(new Error('Too much data.'), { status: 413 }); chunks.push(c); }
    b = Buffer.concat(chunks).toString('utf8');
  }
  if (Buffer.isBuffer(b)) b = b.toString('utf8');
  if (typeof b === 'string') { if (!b.trim()) return {}; try { b = JSON.parse(b); } catch { throw Object.assign(new Error('Send the request body as JSON.'), { status: 400 }); } }
  return b && typeof b === 'object' ? b : {};
}
export function send(res, status, value) {
  res.statusCode = status;
  res.setHeader('Cache-Control', 'no-store');
  if (typeof value === 'string') { res.setHeader('Content-Type', 'text/plain; charset=utf-8'); res.end(value); }
  else { res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(value)); }
}
export const handler = (methods, fn, { open = false } = {}) => async (req, res) => {
  const t0 = Date.now();
  try {
    if (!methods.includes(req.method)) return send(res, 405, { error: `Use ${methods.join(' or ')}.` });
    if (!open && !allowed(req)) return send(res, 401, { error: 'Wrong or missing key.' });
    const query = new URL(req.url, 'http://x').searchParams;
    await fn({ req, res, query, data: req.method === 'POST' ? await body(req) : {} });
  } catch (e) {
    if (!e.status) console.error(e);
    send(res, e.status || 500, { error: e.status ? e.message : 'The server hit a problem. Check the logs in Vercel.' });
  } finally {
    if (process.env.VERCEL) console.log(`${req.method} ${req.url.split('?')[0]} ${Date.now() - t0}ms in ${process.env.VERCEL_REGION}`);
  }
};
