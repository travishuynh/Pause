// Made-up history so the app can be tried without a database.
import { newState, addDays, weekStart, roll, dateKey } from './core.js';

export function sampleState(now = Date.now(), tz = 'America/Toronto') {
  const s = newState(now, tz), today = dateKey(now, tz);
  s.created = addDays(weekStart(today), -28);
  s.last = today;
  Object.assign(s.settings, { onboarded: true, toured: true, installed: true });
  s.lists[0].url = 'https://foqos.app/profile/SAMPLE';
  const every = [0, 1, 2, 3, 4, 5, 6];
  s.intentions = [
    { id: 'i1', since: s.created, app: 'TikTok', kind: 'opens', opens: 10, minutes: 10, days: every, paused: false, link: 'tiktok://', reason: 'I want to finish my book this week.' },
    { id: 'i2', since: s.created, app: 'YouTube', kind: 'minutes', opens: 10, minutes: 60, days: every, paused: false, link: '' },
    { id: 'i3', since: s.created, app: 'Instagram', kind: 'minutes', opens: 10, minutes: 45, days: every, paused: false, link: '' },
  ];
  s.schedules = [
    { id: 's1', name: 'Bedtime', start: '22:00', end: '05:00', days: every, listId: 'social', beast: false, on: true, since: s.created },
    { id: 's2', name: 'Work', start: '09:30', end: '17:00', days: [1, 2, 3, 4, 5], listId: 'social', beast: false, on: false, since: s.created },
  ];
  s.rewards = [{ id: 'r1', name: 'Takeout on Friday', cost: 250 }, { id: 'r2', name: 'New book', cost: 400 }, { id: 'r3', name: 'Concert ticket', cost: 2500 }];
  s.redeemed = [{ id: 'x1', name: 'Takeout on Friday', cost: 250, at: now - 9 * 864e5 }];
  const plan = () => s.intentions.map(({ app, kind, opens, minutes }) => ({ app, kind, opens, minutes }));
  let seed = 7;
  const r = (a, b) => { seed = (seed * 16807) % 2147483647; return Math.round(a + (seed / 2147483647) * (b - a)); };
  for (let k = s.created, n = 0; k < today; k = addDays(k, 1), n++) {
    const left = (Date.parse(today) - Date.parse(k)) / 864e5, bad = left === 7 || left === 13 || left === 20 || left === 24, gone = left === 4, calm = n / 60;
    const opens = bad ? r(12, 15) : r(5, 9);
    s.days[k] = {
      apps: gone ? null : { TikTok: bad ? r(110, 150) : r(52, 92) - Math.round(calm * 20), YouTube: r(14, 52), Instagram: r(8, 34), Spotify: r(14, 40), WhatsApp: r(4, 16), Safari: r(6, 24), Messages: r(4, 14) },
      sites: {}, at: gone ? 0 : now - left * 864e5, opens: gone ? {} : { TikTok: opens }, backs: gone ? {} : { TikTok: r(0, 4) },
      plan: plan(), goal: 180, q: left % 3 ? {} : { review: true, tip: true, session: true },
      sx: gone ? 0 : Math.min(25, r(0, 2) * 5 + Math.floor(n / 7) * 5), bm: gone ? 0 : r(0, 4) * 30 * 6e4, sch: [],
    };
  }
  s.days[today] = {
    apps: { TikTok: 28, YouTube: 24, Spotify: 22, Instagram: 17, Safari: 15, WhatsApp: 11, Messages: 6 }, sites: { 'google.com': 6 },
    at: now - 8 * 6e4, opens: { TikTok: 3 }, backs: { TikTok: 1 }, plan: null, goal: null, q: { tip: true }, sx: 0, bm: 45 * 6e4, sch: [],
  };
  s.sync = { raw: 'TikTok (28m)\nYouTube (24m)\nSpotify (22m)\nInstagram (17m)\nSafari (15m)\nWhatsApp (11m)\nMessages (6m)\ngoogle.com (6m)', at: now - 8 * 6e4, unread: [], date: today, count: 7 };
  return roll(s, now);
}
