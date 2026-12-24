import test from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../public/core.js';
import { sampleState } from '../public/sample.js';

const TZ = 'America/Toronto';
const T = (k, hm) => c.at(k, hm, TZ);
const ALL = [0, 1, 2, 3, 4, 5, 6];
const tik = { id: 'a', app: 'TikTok', kind: 'opens', opens: 2, minutes: 10, days: ALL };
const start = (k = '2026-12-13', hm = '09:00') => { const now = T(k, hm), s = c.newState(now, TZ); c.roll(s, now); return s; };

test('reads every expected text format', () => {
  const r = c.readActivity('TikTok (37m)\nSpotify 34min\nYouTube (1h 4m)\nClaude\n20min\nX: 1 hr, 5 min\n1Password 45s\nCall of Duty 2 12m\nMaps (2 h)\nClock 0:12:40\ngoogle.com (1h 1m)\nBooking.com (3m)\nTotal 9h');
  assert.deepEqual(r.apps, { TikTok: 37, Spotify: 34, YouTube: 64, Claude: 20, X: 65, '1Password': 1, 'Call of Duty 2': 12, Maps: 120, Clock: 13, 'Booking.com': 3 });
  assert.deepEqual(r.sites, { 'google.com': 61 });
  assert.deepEqual(r.unread, []);
});
test('lists unreadable lines and takes arrays and one-line lists', () => {
  assert.deepEqual(c.readActivity('TikTok (37m)\nmystery\nSpotify 5m\n12min\n__proto__ 4m').unread, ['mystery', '12min', '__proto__ 4m']);
  assert.deepEqual(c.readActivity(['TikTok (37m)', 'Maps 2m']).apps, { TikTok: 37, Maps: 2 });
  assert.deepEqual(c.readActivity('TikTok (37m), Maps (2m)').apps, { TikTok: 37, Maps: 2 });
  assert.deepEqual(c.readActivity('').apps, {});
});
test('day follows Toronto, including daylight saving', () => {
  assert.equal(c.dateKey(Date.UTC(2026, 11, 16, 4, 59), TZ), '2026-12-15');
  assert.equal(c.dateKey(Date.UTC(2026, 11, 16, 5, 0), TZ), '2026-12-16');
  assert.equal(T('2026-03-09', '00:00') - T('2026-03-08', '00:00'), 23 * 36e5);
  assert.equal(T('2026-11-02', '00:00') - T('2026-11-01', '00:00'), 25 * 36e5);
});
test('pause, pass and expiry', () => {
  const s = start(), now = T('2026-12-13', '10:00');
  c.apply(s, { type: 'intention.save', value: tik }, now);
  assert.equal(c.open(s, 'tiktok', 'TikTok 5m', now), 'PAUSE');
  assert.equal(c.open(s, 'Maps', '', now), 'GO');
  c.apply(s, { type: 'continue', app: 'TikTok' }, now);
  c.apply(s, { type: 'continue', app: 'TikTok' }, now + 1000);
  assert.equal(s.days['2026-12-13'].opens.TikTok, 1, 'double tap counts once');
  assert.equal(c.open(s, 'TikTok', '', now + 9 * 6e4), 'GO');
  assert.equal(c.open(s, 'TikTok', '', now + 10 * 6e4), 'PAUSE');
});
test('backing out uses no open and pays 5 XP, three times at most', () => {
  const s = start(); let now = T('2026-12-13', '10:00');
  c.apply(s, { type: 'intention.save', value: tik }, now);
  c.apply(s, { type: 'back', app: 'TikTok' }, now);
  assert.equal(c.dayXp(s, '2026-12-13', now), 0, 'no XP without a pause first');
  for (let i = 0; i < 5; i++) { now += 1000; c.open(s, 'TikTok', '', now); c.apply(s, { type: 'back', app: 'TikTok' }, now); }
  assert.equal(c.dayXp(s, '2026-12-13', now), 15);
  assert.equal(c.val(s.days['2026-12-13'].opens, 'TikTok'), 0);
});
test('streak: kept, missing days skipped, missed resets, today pending', () => {
  const s = start('2026-12-01');
  c.apply(s, { type: 'intention.save', value: tik }, T('2026-12-01', '09:00'));
  const put = (k, m) => { c.roll(s, T(k, '23:55')); c.sync(s, `TikTok ${m}m`, null, T(k, '23:55')); };
  put('2026-12-01', 20); put('2026-12-02', 5);
  assert.equal(c.streak(s, T('2026-12-02', '23:56')), 1);
  put('2026-12-04', 9); c.roll(s, T('2026-12-05', '08:00'));
  assert.equal(c.judge(s, '2026-12-03', T('2026-12-05', '08:00')).status, 'missing');
  assert.equal(c.streak(s, T('2026-12-05', '08:00')), 3);
  put('2026-12-05', 21); c.roll(s, T('2026-12-06', '08:00'));
  assert.equal(c.streak(s, T('2026-12-06', '08:00')), 0);
});
test('daily goal pays XP but never touches the streak', () => {
  const s = start('2026-12-01');
  c.apply(s, { type: 'intention.save', value: tik }, T('2026-12-01', '09:00'));
  c.sync(s, 'TikTok 5m\nMaps 400m', null, T('2026-12-01', '23:00'));
  const n = T('2026-12-02', '08:00'); c.roll(s, n);
  assert.equal(c.streak(s, n), 1); assert.equal(c.dayXp(s, '2026-12-01', n), 10);
  c.sync(s, 'TikTok 5m\nMaps 20m', null, n); const n2 = T('2026-12-03', '08:00'); c.roll(s, n2);
  assert.equal(c.dayXp(s, '2026-12-02', n2), 20);
});
test('late, repeated and past syncs', () => {
  const s = start('2026-12-10'), n = T('2026-12-12', '09:00'); c.roll(s, n);
  c.sync(s, 'TikTok 30m', null, n); c.sync(s, 'TikTok 12m', null, n + 1); c.sync(s, 'TikTok 30m', null, n + 2);
  assert.equal(s.days['2026-12-12'].apps.TikTok, 30);
  c.sync(s, 'TikTok 80m', 'yesterday', n); assert.equal(s.days['2026-12-11'].apps.TikTok, 80);
  assert.equal(s.days['2026-12-12'].apps.TikTok, 30);
  assert.ok(c.sync(s, 'TikTok 1m', '2026-12-13', n).error); assert.ok(c.sync(s, 'TikTok 1m', '2026-13-40', n).error);
  c.sync(s, 'TikTok 1m', '2026-12-05', n);
  assert.equal(c.dayXp(s, '2026-12-05', n), 0, 'days before you started pay nothing');
});
test('looser limits wait until tomorrow, stricter ones start now, the past is kept', () => {
  const s = start('2026-12-01'); c.apply(s, { type: 'intention.save', value: tik }, T('2026-12-01', '09:00'));
  const n = T('2026-12-02', '09:00');
  c.apply(s, { type: 'intention.save', value: { ...tik, opens: 20 } }, n); assert.equal(s.intentions[0].opens, 2);
  c.apply(s, { type: 'goal', value: 300 }, n); assert.equal(s.settings.goal, 180);
  c.roll(s, T('2026-12-03', '00:01')); assert.equal(s.intentions[0].opens, 20); assert.equal(s.settings.goal, 300);
  assert.equal(s.days['2026-12-02'].plan[0].opens, 2); assert.equal(s.days['2026-12-02'].goal, 180);
  c.apply(s, { type: 'intention.save', value: { ...tik, opens: 1 } }, T('2026-12-03', '09:00')); assert.equal(s.intentions[0].opens, 1);
  c.apply(s, { type: 'intention.delete', id: 'a' }, T('2026-12-03', '09:00')); assert.equal(s.intentions.length, 1);
  c.roll(s, T('2026-12-04', '09:00')); assert.equal(s.intentions.length, 0); assert.equal(s.days['2026-12-03'].plan.length, 1);
});
test('sessions: XP, midnight split, ending early, Beast Mode', () => {
  for (const [h, xp] of [[0.5, 5], [1, 10], [2.5, 25], [7, 25]]) assert.equal(c.sessionXp(h * 36e5), xp);
  assert.equal(c.sessionXp(36e5, true), 15);
  const s = start('2026-12-14'), n = T('2026-12-14', '23:00');
  c.apply(s, { type: 'session.start', minutes: 120 }, n);
  assert.equal(c.blockedOn(s, '2026-12-14', n + 30 * 6e4), 30 * 6e4);
  c.roll(s, T('2026-12-15', '08:00'));
  assert.equal(s.days['2026-12-14'].bm, 36e5); assert.equal(s.days['2026-12-15'].bm, 36e5); assert.equal(s.days['2026-12-15'].sx, 20);
  const m = T('2026-12-15', '09:00');
  c.apply(s, { type: 'session.start', minutes: 60 }, m); c.apply(s, { type: 'session.end' }, m + 10 * 6e4);
  assert.equal(s.days['2026-12-15'].sx, 20); assert.equal(s.active, null);
  c.apply(s, { type: 'session.start', minutes: 60, beast: true }, m + 2e6); c.apply(s, { type: 'session.end' }, m + 3e6); assert.ok(s.active);
});
test('scheduled session across midnight is due once', () => {
  const s = start('2026-12-14'); c.apply(s, { type: 'schedule.save', value: { id: 'z', name: 'Bedtime', start: '22:00', end: '05:00', days: [1] } }, T('2026-12-14', '09:00'));
  assert.equal(c.due(s, T('2026-12-14', '21:59')).length, 0);
  const n = T('2026-12-15', '01:00'); assert.equal(c.due(s, n).length, 1);
  c.apply(s, { type: 'session.start', scheduleId: 'z' }, n); assert.equal(s.active.end, T('2026-12-15', '05:00'));
  c.roll(s, T('2026-12-15', '05:00')); assert.equal(c.due(s, T('2026-12-15', '05:01')).length, 0);
  assert.equal(c.due(s, T('2026-12-15', '23:00')).length, 0);
});
test('redeeming a reward spends XP once and never overspends', () => {
  const s = start('2026-11-01'); const week = (k, x) => { c.roll(s, T(k, '10:00')); s.days[k].sx = x; };
  week('2026-11-02', 50);
  week('2026-11-09', 80);
  week('2026-11-16', 10);
  week('2026-11-23', 100); const n = T('2026-11-23', '11:00');
  c.apply(s, { type: 'reward.save', value: { id: 'r', name: 'Book', cost: 200 } }, n);
  const a = { type: 'reward.redeem', id: 'r', key: 'k1' }; c.apply(s, a, n); c.apply(s, a, n);
  assert.equal(c.xpBalance(s, n), 40); assert.equal(c.weekXp(s, '2026-11-22', n), 100);
  c.apply(s, { ...a, key: 'k2' }, n); assert.equal(s.redeemed.length, 1, 'cannot overspend');
});
test('a year of use stays small and the sample loads', () => {
  const s = sampleState(T('2026-01-10', '10:00'), TZ); let n = T('2026-01-10', '10:00');
  for (let i = 0; i < 365; i++) { n += 864e5; c.roll(s, n); c.sync(s, Array.from({ length: 25 }, (_, j) => `Application ${j} x (${j}m)`).join('\n'), null, n); }
  assert.ok(JSON.stringify(s).length < 300000, String(JSON.stringify(s).length));
  const p = sampleState(); assert.ok(c.streak(p, Date.now()) > 0); assert.ok(c.xpBalance(p, Date.now()) > 0);
});
test('unsafe links are dropped', () => {
  assert.equal(c.appLink('javascript://x%0aalert(1)'), ''); assert.equal(c.appLink('tiktok://'), 'tiktok://');
  assert.equal(c.foqosLink('https://evil.com/profile/1'), ''); assert.ok(c.foqosLink('https://foqos.app/profile/AB-12'));
});
test('pause screen gets the reminder and streak, and a reminder change is instant', () => {
  const s = start('2026-12-01'); const i = { ...tik, reason: 'Finish  <b>my</b> edit' };
  c.apply(s, { type: 'intention.save', value: i }, T('2026-12-01', '09:00')); c.sync(s, 'TikTok 5m', null, T('2026-12-01', '23:00'));
  const n = T('2026-12-02', '09:00'); let p = c.pauseInfo(s, 'TikTok', n);
  assert.equal(p.reason, 'Finish <b>my</b> edit'); assert.equal(p.streak, 1); assert.equal(p.broken, false);
  c.apply(s, { type: 'intention.save', value: { ...i, opens: 9, reason: 'Sleep' } }, n); p = c.pauseInfo(s, 'TikTok', n);
  assert.equal(p.reason, 'Sleep'); assert.equal(p.limit, 2);
  c.sync(s, 'TikTok 25m', null, n); assert.equal(c.pauseInfo(s, 'TikTok', n).broken, true);
});

test('icons and categories', () => {
  const s = start('2026-12-15'), n = T('2026-12-15', '10:00');
  assert.equal(c.catOf(s, 'TikTok'), 'Social'); assert.equal(c.catOf(s, 'Something new'), 'Other'); assert.equal(c.categoryOf('Something new', 'Finance'), 'Productivity & Finance');
  delete s.info; // data saved before icons existed
  assert.deepEqual(c.needInfo(s, ['TikTok', 'TikTok', 'Maps'], n), ['TikTok', 'Maps']); assert.equal(c.iconOf(s, 'TikTok'), '');
  c.setInfo(s, { TikTok: { icon: 'https://is1-ssl.mzstatic.com/a.jpg', cat: 'Social' }, Maps: { icon: '', cat: 'nope' } }, n);
  assert.equal(c.catOf(s, 'Maps'), 'Other'); assert.deepEqual(c.needInfo(s, ['TikTok', 'Maps'], n), []); assert.deepEqual(c.needInfo(s, ['TikTok', 'Maps'], n + 8 * 864e5), ['Maps']);
  s.icons.TikTok = 'data:image/png;base64,AA=='; assert.match(c.iconOf(s, 'TikTok'), /^data:/, 'your own picture wins');
});

test('opens count your taps or your total time, whichever is more', () => {
  const s = start(), k = '2026-12-13'; let now = T(k, '10:00');
  c.apply(s, { type: 'intention.save', value: { ...tik, opens: 4, minutes: 10 } }, now);
  const go = () => { c.open(s, 'TikTok', '', now); c.apply(s, { type: 'continue', app: 'TikTok' }, now); }, used = () => c.pauseInfo(s, 'TikTok', now).used;
  const later = total => { now += 30 * 6e4; c.sync(s, `TikTok (${total}m)`, null, now); };
  go(); later(3); go(); later(4); assert.equal(used(), 2, 'two short visits still use two opens');
  go(); later(21); assert.equal(used(), 3, '21 minutes over 3 taps is 3'); assert.equal(c.pauseInfo(s, 'TikTok', now).last, null);
  later(31); assert.equal(used(), 3, 'one minute over is free'); later(32); assert.equal(used(), 4); assert.deepEqual(c.pauseInfo(s, 'TikTok', now).last, { minutes: 32, opens: 4 });
  later(40); assert.equal(used(), 4, 'time never goes past the limit'); assert.equal(c.judge(s, k, now).broken, false);
  go(); assert.equal(c.judge(s, k, now).broken, false, 'tap 4 is still within 4'); now += 20 * 6e4; go(); assert.equal(c.judge(s, k, now).broken, true);
  // Extra opens added the old way are taken back out.
  const z = start(); let y = T(k, '10:00'); c.apply(z, { type: 'intention.save', value: { ...tik, opens: 4, minutes: 10 } }, y); c.sync(z, 'TikTok (21m)', null, y);
  Object.assign(z.days[k], { opens: { TikTok: 4 }, marks: { TikTok: { base: 4, at: 1, extra: 1 } } });
  assert.equal(c.pauseInfo(z, 'TikTok', y).used, 3);
});
test('the same daily total in smaller pieces starts right away', () => {
  const a = { ...tik, opens: 3, minutes: 15 }; assert.equal(c.looser(a, { ...a, opens: 9, minutes: 5 }), false); assert.equal(c.looser(a, { ...a, opens: 10, minutes: 5 }), true);
});

test('says why an app is let through', () => {
  const s = start('2026-12-15'), n = T('2026-12-16', '10:00'); assert.equal(c.whyGo(s, 'TikTok', n), 'no limit for this app');
  c.apply(s, { type: 'intention.save', value: { ...tik, kind: 'minutes', minutes: 45 } }, T('2026-12-15', '10:00')); assert.match(c.whyGo(s, 'TikTok', n), /^daily time has/);
  c.apply(s, { type: 'intention.save', value: { ...tik, opens: 9, minutes: 10 } }, n); assert.equal(c.open(s, 'TikTok', '', n), 'PAUSE', 'starts today'); assert.equal(s.intentions[0].next, undefined);
  // One saved under the old rule starts as soon as anything loads.
  Object.assign(s.intentions[0], { kind: 'minutes', minutes: 45, next: { from: '2026-12-17', set: { ...tik, opens: 9, minutes: 10 } } }); assert.equal(c.open(s, 'TikTok', '', n), 'PAUSE'); assert.equal(s.intentions[0].next, undefined);
  // Opens to more opens still waits.
  c.apply(s, { type: 'intention.save', value: { ...tik, opens: 20, minutes: 10 } }, n); assert.equal(s.intentions[0].next.from, '2026-12-17'); assert.equal(s.intentions[0].opens, 9);
  c.apply(s, { type: 'intention.save', value: { ...tik, opens: 9, minutes: 5 } }, n); assert.equal(c.open(s, 'TikTok', '', n), 'PAUSE');
});
test('app.js loads without syntax errors', async () => {
  const { execFileSync } = await import('node:child_process');
  for (const f of ['app.js', 'pause.js', 'sample.js']) execFileSync(process.execPath, ['--check', new URL(`../public/${f}`, import.meta.url).pathname]);
});

test('a recent day can be judged by the current limits', () => {
  const s = start('2026-12-10'); let n = T('2026-12-16', '10:00');
  c.apply(s, { type: 'intention.save', value: { ...tik, kind: 'minutes', minutes: 30 } }, T('2026-12-10', '10:00'));
  c.roll(s, n); c.sync(s, 'TikTok (40m)', null, n); n = T('2026-12-17', '10:00'); c.roll(s, n);
  assert.equal(c.judge(s, '2026-12-16', n).status, 'missed');
  c.apply(s, { type: 'intention.save', value: { ...tik, opens: 9, minutes: 5 } }, n); c.apply(s, { type: 'day.relimit', day: '2026-12-16' }, n);
  assert.equal(c.judge(s, '2026-12-16', n).status, 'kept'); assert.equal(s.days['2026-12-16'].apps.TikTok, 40, 'minutes unchanged');
  c.apply(s, { type: 'day.relimit', day: '2026-12-01' }, n); c.apply(s, { type: 'day.relimit', day: '2026-12-17' }, n);
});

test('apps that do not count are left out of totals and the goal', () => {
  const s = start('2026-12-15'), n = T('2026-12-16', '10:00'); c.roll(s, n); c.sync(s, 'TikTok (30m)\nBooks (40m)', null, n);
  const d = s.days['2026-12-16']; assert.equal(c.total(d), 70); assert.equal(c.counted(s, d), 30, 'Books by default');
  c.apply(s, { type: 'skip', value: [] }, n); assert.equal(c.counted(s, d), 70); c.apply(s, { type: 'skip', value: ['TikTok', 'Books'] }, n); assert.equal(c.counted(s, d), 0);
});

test('calls do not count, and can be counted again', () => {
  const s = start('2026-12-15'), n = T('2026-12-16', '10:00'); c.roll(s, n); c.sync(s, 'FaceTime (50m)\nPhone (10m)\nInCallService (2h 31m)\nTikTok (5m)', null, n);
  assert.equal(c.counted(s, s.days['2026-12-16']), 5);
  s.settings.skip = ['Books', 'FaceTime', 'Phone']; s.settings.calls = true; c.roll(s, n); assert.deepEqual(s.settings.skip, ['Books', 'FaceTime', 'Phone', 'InCallService'], 'added once to an older list');
  c.apply(s, { type: 'skip', value: ['Books'] }, n); c.roll(s, n); assert.deepEqual(s.settings.skip, ['Books'], 'stays off once turned off');
});

test('an opens limit can count taps only', () => {
  const s = start('2026-12-10'), k = '2026-12-16'; let n = T(k, '10:00');
  c.apply(s, { type: 'intention.save', value: { ...tik, app: 'X', opens: 3, minutes: 5, untimed: true } }, T('2026-12-10', '10:00'));
  c.roll(s, n); c.sync(s, 'X (90m)', null, n);
  assert.equal(c.pauseInfo(s, 'X', n).used, 0, 'time does not use opens'); assert.equal(c.judge(s, k, n).broken, false, '90 minutes is fine');
  for (let j = 0; j < 4; j++) { c.open(s, 'X', '', n); c.apply(s, { type: 'continue', app: 'X' }, n); n += 10 * 6e4; }
  assert.equal(c.judge(s, k, n).broken, true, 'the 4th tap breaks it');
  const z = start('2026-12-10'); c.apply(z, { type: 'intention.save', value: { ...tik, opens: 3, minutes: 5 } }, T('2026-12-10', '10:00'));
  c.apply(z, { type: 'intention.save', value: { ...tik, opens: 3, minutes: 5, untimed: true } }, T(k, '10:00')); assert.equal(z.intentions[0].next, undefined, 'turning off time starts now'); assert.equal(z.intentions[0].untimed, true);
});

test('a reminder keeps one reason per line', () => {
  const s = start('2026-12-15'), n = T('2026-12-16', '10:00');
  c.apply(s, { type: 'intention.save', value: { ...tik, reason: '1. One  thing\r\n\n2. Another\t thing\n' + 'x'.repeat(900) } }, n);
  const r = s.intentions[0].reason; assert.equal(r.split('\n').slice(0, 2).join('|'), '1. One thing|2. Another thing'); assert.ok(r.length <= 800);
});

test('a limit added partway through a day can be left out of that day', () => {
  const s = start('2026-12-10'), k = '2026-12-22'; let n = T(k, '15:00'); c.roll(s, n); c.sync(s, 'X (133m)', null, n);
  c.apply(s, { type: 'intention.save', value: { ...tik, app: 'X', kind: 'minutes', minutes: 45 } }, n);
  n = T('2026-12-24', '10:00'); c.roll(s, n); assert.equal(c.judge(s, k, n).status, 'missed');
  c.apply(s, { type: 'day.unlimit', day: k, app: 'X' }, n); assert.notEqual(c.judge(s, k, n).status, 'missed'); assert.equal(s.days[k].apps.X, 133);
});
