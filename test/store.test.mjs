import test from 'node:test';
import assert from 'node:assert/strict';
import { findApp, pick } from '../lib/store.js';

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
