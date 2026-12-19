import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

process.env.PAUSE_STORE = 'memory';
process.env.APP_KEY = 'a-long-private-key-for-tests';
const apis = Object.fromEntries(await Promise.all(['open', 'sync', 'state', 'pause', 'login', 'icons', 'icon'].map(async n => [n, (await import(`../api/${n}.js`)).default])));
const srv = http.createServer((q, r) => apis[new URL(q.url, 'http://x').pathname.slice(5)](q, r)).listen(0);
const base = `http://127.0.0.1:${srv.address().port}/api/`, key = { 'x-app-key': process.env.APP_KEY };
const post = (p, b, h = key) => fetch(base + p, { method: 'POST', headers: { 'Content-Type': 'application/json', ...h }, body: typeof b === 'string' ? b : JSON.stringify(b) });
test.after(() => srv.close());

test('wrong and missing keys are refused everywhere', async () => {
  for (const p of ['open', 'sync', 'state', 'pause']) for (const h of [{}, { 'x-app-key': 'nope' }, { cookie: 'pause=' + '0'.repeat(64), 'x-pause': '1' }]) assert.equal((await post(p, { app: 'TikTok' }, h)).status, 401);
  assert.equal((await post('login', { key: 'nope' }, {})).status, 401);
});
test('login cookie is HttpOnly and needs the app header for changes', async () => {
  const r = await post('login', { key: process.env.APP_KEY }, {}), c = r.headers.get('set-cookie');
  assert.match(c, /HttpOnly/); assert.match(c, /SameSite=Lax/); assert.ok(!c.includes(process.env.APP_KEY));
  const cookie = c.split(';')[0];
  assert.equal((await fetch(base + 'state', { headers: { cookie } })).status, 200);
  assert.equal((await post('state', { type: 'refresh' }, { cookie })).status, 401);
  assert.equal((await post('state', { type: 'refresh' }, { cookie, 'x-pause': '1' })).status, 200);
});
test('open replies with exactly PAUSE or GO, and the choice is saved', async () => {
  await post('state', { type: 'intention.save', value: { id: 'a', app: 'TikTok', kind: 'opens', opens: 10, minutes: 10, days: [0, 1, 2, 3, 4, 5, 6] } });
  const r = await post('open', { app: 'TikTok', activity: 'TikTok (37m)\nhuh' });
  assert.equal(await r.text(), 'PAUSE'); assert.match(r.headers.get('content-type'), /text\/plain/);
  const info = await (await fetch(base + 'pause?app=TikTok', { headers: key })).json();
  assert.equal(info.minutes, 37); assert.equal(info.used, 4, '37 minutes counts as 4 opens');
  assert.equal((await (await post('pause', { app: 'TikTok', choice: 'continue' })).json()).used, 4);
  assert.equal(await (await post('open', { app: 'TikTok', activity: '' })).text(), 'GO');
  assert.equal(await (await post('open', { app: 'Maps' })).text(), 'GO');
  const s = await (await fetch(base + 'state', { headers: key })).json();
  assert.deepEqual(s.sync.unread.length <= 1, true);
});
test('two changes at the same moment are both kept', async () => {
  await Promise.all(Array.from({ length: 6 }, (_, i) => post('state', { type: 'reward.save', value: { id: 'r' + i, name: 'R' + i, cost: 10 } })));
  const s = await (await fetch(base + 'state', { headers: key })).json();
  assert.equal(s.rewards.length, 6);
});
test('bad input gets a clear answer', async () => {
  assert.equal((await post('open', {})).status, 400); assert.equal((await post('state', '{oops')).status, 400); assert.equal((await post('sync', { activity: 'A 1m', date: '2020-01-01' })).status, 400);
  assert.equal((await fetch(base + 'open', { headers: key })).status, 405);
  const j = await (await post('sync', { activity: 'TikTok 41m' })).json(); assert.equal(j.apps, 1);
});
test('icons need a sign-in too', async () => {
  assert.equal((await fetch(base + 'icon?u=x')).status, 401); assert.equal((await fetch(base + 'icon?u=x', { headers: key })).status, 404);
});
