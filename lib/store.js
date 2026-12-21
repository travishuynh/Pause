// Finds an app's own icon and category with Apple's public App Store search.
// Only the icon's address is saved. The picture is fetched from Apple when it's needed.
import { categoryOf } from '../public/core.js';

// Apple's built-in apps are looked up by ID, because a search finds lookalikes first.
const APPLE = {
  safari: 'mobilesafari', messages: 'MobileSMS', phone: 'mobilephone', photos: 'mobileslideshow', camera: 'camera', clock: 'mobiletimer', calendar: 'mobilecal', notes: 'mobilenotes',
  reminders: 'reminders', music: 'Music', maps: 'Maps', mail: 'mobilemail', weather: 'weather', facetime: 'facetime', shortcuts: 'shortcuts', files: 'DocumentsApp', podcasts: 'podcasts',
  health: 'Health', fitness: 'Fitness', calculator: 'calculator', 'find my': 'findmy', books: 'iBooks', tv: 'tv', wallet: 'Passbook', home: 'Home', contacts: 'MobileAddressBook', 'voice memos': 'VoiceMemos', translate: 'Translate',
};
// Apple has no App Store page for these, so don't show someone else's icon.
const NONE = new Set(['settings', 'app store', 'pause', 'incallservice']);
const plain = s => String(s).toLowerCase().replace(/[‎‏]/g, '').replace(/\s+/g, ' ').trim();

export function pick(name, results) {
  const n = plain(name), short = t => plain(t).split(/\s*[:|–—]\s*|\s+-\s+/)[0];
  const has = t => ` ${plain(t).replace(/[^\p{L}\p{N}]+/gu, ' ')} `.includes(` ${n.replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `);
  return results.find(r => plain(r.trackName) === n) || results.find(r => short(r.trackName) === n) || results.slice(0, 3).find(r => has(r.trackName)) || null;
}
const isArt = u => /^https:\/\/[a-z0-9-]+\.mzstatic\.com\/[\w./%-]+$/i.test(u) && u.length < 400;
const art = r => { const u = String(r?.artworkUrl512 || r?.artworkUrl100 || ''); return isArt(u) ? u.replace(/\/\d+x\d+bb\.(jpg|png)$/i, '/180x180bb.$1') : ''; };

export async function findApp(name, country = 'us', get = fetch) {
  const n = plain(name);
  if (NONE.has(n)) return { icon: '', cat: categoryOf(name) };
  const id = Object.hasOwn(APPLE, n) && APPLE[n], q = new URLSearchParams(id ? { bundleId: `com.apple.${id}`, country } : { term: name, country, entity: 'software', limit: '10' });
  const r = await get(`https://itunes.apple.com/${id ? 'lookup' : 'search'}?${q}`, { signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error(`App Store replied ${r.status}`);
  const list = (await r.json()).results || [], hit = id ? list[0] : pick(name, list);
  return { icon: art(hit), cat: categoryOf(name, hit?.primaryGenreName) };
}

export async function fetchArt(u, get = fetch) {
  u = String(u || '');
  if (!isArt(u)) return null;
  for (const url of [u, u.replace('/180x180bb.', '/512x512bb.')]) {
    const r = await get(url, { redirect: 'error', signal: AbortSignal.timeout(6000) }).catch(err => ({ ok: false, status: err.message }));
    const type = r.ok ? String(r.headers.get('content-type')).split(';')[0] : '';
    if (/^image\/(jpeg|png|webp)$/.test(type)) { const data = Buffer.from(await r.arrayBuffer()); if (data.length < 1e6) return { type, data }; }
    if (process.env.VERCEL) console.log(`Icon picture failed: ${r.status} ${type}`);
  }
  return null;
}
