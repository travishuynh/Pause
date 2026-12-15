import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchArt, findApp, pick } from '../lib/store.js';

const art = 'https://is1-ssl.mzstatic.com/image/thumb/Purple/v4/aa/bb/AppIcon-0-0-1x_U007epad-85-220.png/512x512bb.jpg';
const reply = (results, ok = true) => { const f = async url => { f.url = String(url); return { ok, status: ok ? 200 : 403, json: async () => ({ results }) }; }; return f; };

test('picks the right app, or none', () => {
  const r = n => ({ trackName: n });
  assert.equal(pick('Instagram', [r('Repost for Instagram'), r('Instagram')]).trackName, 'Instagram');
  assert.equal(pick('TikTok', [r('TikTok Studio'), r('TikTok - Videos, Shop & LIVE')]).trackName, 'TikTok - Videos, Shop & LIVE');
  assert.equal(pick('Outlook', [r('Microsoft Outlook')]).trackName, 'Microsoft Outlook');
  assert.equal(pick('X', [r('Xbox'), r('Max: Stream')]), null);
});
test('looks up an icon and refuses other addresses', async () => {
  const a = await findApp('TikTok', 'ca', reply([{ trackName: 'TikTok', artworkUrl512: art, primaryGenreName: 'Entertainment' }]));
  assert.deepEqual(a, { icon: art.replace('512x512', '180x180'), cat: 'Social' });
  assert.equal((await findApp('Foo', 'ca', reply([{ trackName: 'Foo', artworkUrl512: 'https://evil.example/a.png' }]))).icon, '');
  const f = reply([{ trackName: 'Safari', artworkUrl512: art }]); await findApp('Safari', 'ca', f); assert.match(f.url, /lookup\?bundleId=com\.apple\.mobilesafari/);
  await assert.rejects(findApp('Foo', 'ca', reply([], false)));
});
test('passes icons through from Apple only', async () => {
  const small = art.replace('512x512', '180x180'), asked = [];
  const get = async u => { asked.push(u); const ok = u.includes('512x512'); return { ok, status: ok ? 200 : 404, headers: new Headers({ 'content-type': 'image/jpeg' }), arrayBuffer: async () => new Uint8Array([1, 2]).buffer }; };
  assert.deepEqual(await fetchArt(small, get), { type: 'image/jpeg', data: Buffer.from([1, 2]) }); assert.equal(asked.length, 2, 'tries the larger size next');
  assert.equal(await fetchArt('https://mzstatic.com.evil.example/a.png', get), null); assert.equal(await fetchArt('http://169.254.169.254/', get), null); assert.equal(asked.length, 2);
});
