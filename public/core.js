// All the rules live here. The server and the sample mode both use this file,
// so what you see in the preview is what the real app does.

export const DEFAULT_TZ = 'America/Toronto';

const BAD = new Set(['__proto__', 'constructor', 'prototype', 'toString', 'valueOf', 'hasOwnProperty']);
const own = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
export const val = (o, k) => (own(o, k) ? o[k] : 0);
const clamp = (n, lo, hi, or) => { n = Math.round(Number(n)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : or; };
// Like str, but keeps one line per reason, up to 10 lines.
const lines = (v, n) => String(v ?? '').replace(/\r/g, '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 10).join('\n').slice(0, n);
const str = (v, n = 60) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
export const appName = v => { const s = str(v); return BAD.has(s) ? '' : s; };
const same = (a, b) => a.toLowerCase() === b.toLowerCase();

/* ---------- dates ---------- */

const fmts = {};
function parts(ts, tz) {
  const f = fmts[tz] ??= new Intl.DateTimeFormat('en-CA', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const o = {};
  for (const p of f.formatToParts(ts)) o[p.type] = p.value;
  return o;
}
export const dateKey = (ts, tz) => { const p = parts(ts, tz); return `${p.year}-${p.month}-${p.day}`; };
const utc = k => Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10));
export const addDays = (k, n) => new Date(utc(k) + n * 864e5).toISOString().slice(0, 10);
export const weekday = k => new Date(utc(k)).getUTCDay();
export const weekStart = k => addDays(k, -weekday(k));
function offset(ts, tz) { const p = parts(ts, tz); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ts / 1000) * 1000; }
// A wall clock time on a given day, as a timestamp. Handles daylight saving.
export function at(k, hm, tz) {
  const guess = utc(k) + (+hm.slice(0, 2) * 60 + +hm.slice(3, 5)) * 6e4;
  const first = guess - offset(guess, tz);
  return guess - offset(first, tz);
}
const isDate = k => /^\d{4}-\d{2}-\d{2}$/.test(k) && addDays(k, 0) === k;
export const validTz = tz => { try { new Intl.DateTimeFormat('en', { timeZone: tz }); return true; } catch { return false; } };

/* ---------- reading the Screen Time text ---------- */

const H = '(\\d+)\\s*(?:hours?|hrs?|h)\\.?';
const M = '(\\d+)\\s*(?:minutes?|mins?|m)\\.?';
const S = '(\\d+)\\s*(?:seconds?|secs?|s)\\.?';
const DUR = `(?:${H}(?:[\\s,]*(?:and\\s+)?${M})?(?:[\\s,]*${S})?|${M}(?:[\\s,]*${S})?|${S}|(\\d{1,2}):(\\d{2})(?::(\\d{2}))?)`;
const ONLY = new RegExp(`^[\\s(\\[]*${DUR}[\\s)\\]]*$`, 'i');
const LINE = new RegExp(`^(.+?)(?:\\s*[:,(\\[\\u2013\\u2014-]+\\s*|\\s+)${DUR}[\\s)\\]]*$`, 'i');
function minutes(g) {
  const n = i => +(g[i] || 0);
  // 1:04 is read as h:mm, 1:04:30 as h:mm:ss
  const secs = (n(0) + n(6)) * 3600 + (n(1) + n(3) + n(7)) * 60 + n(2) + n(4) + n(5) + n(8);
  return Math.round(secs / 60);
}
const isSite = n => /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(n);
const SKIP = /^(total|screen time|total screen time)$/i;

export function readActivity(input) {
  let text = input;
  if (Array.isArray(text)) text = text.map(x => (typeof x === 'object' ? Object.values(x ?? {}).join(' ') : x)).join('\n');
  else if (text && typeof text === 'object') text = Object.entries(text).map(([k, v]) => `${k} ${v}`).join('\n');
  text = String(text ?? '').slice(0, 20000).replace(/[   ]/g, ' ').replace(/[​-‏⁦-⁩﻿]/g, '');
  const apps = {}, sites = {}, unread = [];
  const lines = text.replace(/\)\s*,\s*/g, ')\n').split(/\r?\n/).map(l => l.replace(/^\s*[•*]\s*/, '').trim()).filter(Boolean);
  let waiting = null;
  const add = (name, min) => {
    name = appName(name);
    if (!name || min > 1440) return false;
    if (SKIP.test(name)) return true;
    const box = isSite(name) ? sites : apps;
    box[name] = Math.max(val(box, name), min);
    return true;
  };
  for (const line of lines) {
    let m = line.match(ONLY);
    if (m) {
      if (!waiting || !add(waiting, minutes(m.slice(1)))) unread.push(waiting ? `${waiting} ${line}` : line);
      waiting = null;
      continue;
    }
    if (waiting) { unread.push(waiting); waiting = null; }
    m = line.match(LINE);
    if (m) { if (!add(m[1], minutes(m.slice(2)))) unread.push(line); } else waiting = line;
  }
  if (waiting) unread.push(waiting);
  return { apps, sites, unread: unread.slice(0, 40).map(u => u.slice(0, 120)), raw: text.slice(0, 6000) };
}

/* ---------- state ---------- */

export function newState(now = Date.now(), tz = DEFAULT_TZ) {
  const today = dateKey(now, tz);
  return {
    v: 1, created: today, last: today,
    settings: { tz, goal: 180, goalNext: null, wait: 5, onboarded: false },
    partner: { name: '', phone: '' },
    lists: [{ id: 'social', name: 'Social apps', apps: ['TikTok', 'YouTube', 'Instagram'], url: '' }],
    intentions: [], schedules: [], rewards: [], redeemed: [],
    active: null, finished: null, days: {}, passes: {}, pending: {}, icons: {}, info: {},
    sync: { raw: '', at: 0, unread: [], date: null, count: 0 },
  };
}

const blank = () => ({ apps: null, sites: {}, at: 0, opens: {}, backs: {}, plan: null, goal: null, q: {}, sx: 0, bm: 0, sch: [] });
const day = (s, k) => (own(s.days, k) ? s.days[k] : (s.days[k] = blank()));
export const todayOf = (s, now) => dateKey(now, s.settings.tz);

const planFor = (s, k) => s.intentions
  .filter(i => i.since <= k && !i.paused && i.days.includes(weekday(k)))
  .map(({ app, kind, opens, minutes, untimed }) => ({ app, kind, opens, minutes, ...(untimed && kind === 'opens' ? { untimed: true } : {}) }));

export const cap = i => (i.kind === 'opens' ? i.opens * i.minutes : i.minutes);
export const total = d => (!d || !d.apps ? null : d.t ?? Object.values(d.apps).reduce((a, b) => a + b, 0));
// Apps like Books don't count toward screen time or the daily goal. Starts with reading and calls.
// InCallService is the iPhone's own call screen, used for phone, FaceTime and many in-app calls.
const CALLS = ['FaceTime', 'Phone', 'InCallService'];
export const skipped = s => (Array.isArray(s.settings.skip) ? s.settings.skip : ['Books', ...CALLS]);
export const counted = (s, d) => { const t = total(d); return t == null ? null : Math.max(0, t - skipped(s).reduce((n, a) => n + val(d.apps, a), 0)); };

// Brings the state up to now: finishes sessions, closes past days, starts changes that were due.
export function roll(s, now) {
  if (s.active && now >= s.active.end) finish(s, s.active.end, true);
  const t = todayOf(s, now);
  while (s.last < t) {
    const d = day(s, s.last);
    d.plan ??= planFor(s, s.last);
    d.goal ??= s.settings.goal;
    s.last = addDays(s.last, 1);
    applyDue(s);
  }
  day(s, t);
  // Calls were added to the list later. Add them once to a list saved before that, so they can still be turned back on.
  if (Array.isArray(s.settings.skip) && s.settings.calls !== 2) { s.settings.skip = [...new Set([...s.settings.skip, ...CALLS])]; s.settings.calls = 2; }
  for (const i of s.intentions) if (i.next?.set && !looser(i, i.next.set)) { Object.assign(i, i.next.set); delete i.next; }
  for (const [a, p] of Object.entries(s.passes)) if (p.until <= now) delete s.passes[a];
  for (const [a, p] of Object.entries(s.pending)) if (p < now - 15 * 6e4) delete s.pending[a];
  // After 90 days keep the day's total and the apps with intentions, so loading stays fast.
  const old = addDays(t, -90);
  for (const [k, d] of Object.entries(s.days)) {
    if (k < old && d.apps && d.t == null) {
      d.t = total(d);
      const keep = {};
      for (const a of [...(d.plan || []).map(i => i.app), ...skipped(s)]) if (own(d.apps, a)) keep[a] = d.apps[a];
      d.apps = keep; d.sites = {};
    }
  }
  return s;
}

function applyDue(s) {
  const g = s.settings.goalNext;
  if (g && g.from <= s.last) { s.settings.goal = g.value; s.settings.goalNext = null; }
  s.intentions = s.intentions.filter(i => !(i.next && i.next.from <= s.last && i.next.remove));
  for (const i of s.intentions) if (i.next && i.next.from <= s.last) { Object.assign(i, i.next.set); delete i.next; }
}

/* ---------- judging a day ---------- */

// status: none (nothing set), today, kept, missed, missing (no data)
export function judge(s, k, now) {
  const t = todayOf(s, now), d = s.days[k];
  const plan = k === t ? planFor(s, k) : d?.plan || [];
  const items = plan.map(i => {
    const usedOpens = usedOf(i, d), usedMinutes = val(d?.apps, i.app), max = cap(i);
    return { ...i, usedOpens, usedMinutes, max, kept: i.kind === 'opens' && i.untimed ? usedOpens <= i.opens : usedMinutes <= max && (i.kind !== 'opens' || usedOpens <= i.opens) };
  });
  const broken = items.some(i => !i.kept);
  let status = 'none';
  if (k === t) status = 'today';
  else if (items.length) status = broken ? 'missed' : d?.apps ? 'kept' : 'missing';
  else if (k >= s.created && k < t && !d?.apps) status = 'missing';
  return { status, items, broken, total: counted(s, d), goal: k === t ? s.settings.goal : d?.goal ?? null, blocked: blockedOn(s, k, now), at: d?.at || 0 };
}

export function streak(s, now) {
  let n = 0;
  for (let k = addDays(todayOf(s, now), -1); k >= s.created; k = addDays(k, -1)) {
    const st = judge(s, k, now).status;
    if (st === 'missed') break;
    if (st === 'kept') n++;
  }
  return n;
}

/* ---------- time blocked ---------- */

function split(s, from, to) {
  const out = {};
  for (let k = dateKey(from, s.settings.tz); ; k = addDays(k, 1)) {
    const a = Math.max(from, at(k, '00:00', s.settings.tz)), b = Math.min(to, at(addDays(k, 1), '00:00', s.settings.tz));
    if (b > a) out[k] = b - a;
    if (b >= to) return out;
  }
}
// In milliseconds. Includes the session that's running.
export function blockedOn(s, k, now) {
  let ms = val(s.days[k], 'bm');
  if (s.active) ms += val(split(s, s.active.start, Math.max(s.active.start, Math.min(now, s.active.end))), k);
  return ms;
}
export const record = s => Math.max(0, ...Object.values(s.days).map(d => d.bm || 0));

export function sessionXp(ms, beast) {
  const base = Math.min(25, Math.max(5, Math.floor(ms / 36e5 * 10 / 5 + 1e-9) * 5));
  return base + (beast ? 5 : 0);
}
function finish(s, end, complete) {
  const a = s.active;
  for (const [k, ms] of Object.entries(split(s, a.start, end))) day(s, k).bm += ms;
  const xp = complete ? sessionXp(a.end - a.start, a.beast) : 0;
  if (complete) { const d = day(s, dateKey(end, s.settings.tz)); d.sx += xp; d.q.session = true; }
  s.finished = { name: a.name, ms: end - a.start, xp, complete, listId: a.listId };
  s.active = null;
}

// Scheduled sessions whose window is open right now and that haven't been started.
export function due(s, now) {
  if (s.active) return [];
  const t = todayOf(s, now), out = [];
  for (const sc of s.schedules.filter(x => x.on)) for (const k of [t, addDays(t, -1)]) {
    if (!sc.days.includes(weekday(k)) || k < sc.since) continue;
    const [start, end] = windowOf(s, sc, k);
    if (now >= start && now < end - 6e4 && !s.days[k]?.sch?.includes(sc.id)) out.push({ ...sc, key: k, startAt: start, endAt: end });
  }
  return out;
}
const windowOf = (s, sc, k) => [at(k, sc.start, s.settings.tz), at(sc.end <= sc.start ? addDays(k, 1) : k, sc.end, s.settings.tz)];
export function scheduleXp(sc, beast = sc.beast) {
  const m = x => +x.slice(0, 2) * 60 + +x.slice(3, 5);
  return sessionXp((((m(sc.end) - m(sc.start)) + 1440) % 1440 || 1440) * 6e4, beast);
}

/* ---------- XP ---------- */

export function dayXp(s, k, now) {
  const d = s.days[k];
  if (!d) return 0;
  const backs = Object.values(d.backs || {}).reduce((a, b) => a + b, 0);
  let x = (d.sx || 0) + Math.min(3, backs) * 5 + (d.q?.review && d.q?.tip && d.q?.session ? 10 : 0);
  if (k < todayOf(s, now) && d.apps) {
    x += judge(s, k, now).items.filter(i => i.kept).length * 10;
    if (d.goal && counted(s, d) <= d.goal) x += 10;
  }
  return x;
}
export function xpBalance(s, now) {
  return Object.keys(s.days).reduce((a, k) => a + dayXp(s, k, now), 0) - s.redeemed.reduce((a, r) => a + r.cost, 0);
}
export const weekXp = (s, ws, now) => [0, 1, 2, 3, 4, 5, 6].reduce((a, i) => a + dayXp(s, addDays(ws, i), now), 0);

/* ---------- icons and categories ---------- */

// The same groups Screen Time uses. Apple doesn't share which app goes where, so the
// App Store genre decides, and the first list covers apps where the two differ.
export const CATEGORIES = ['Social', 'Entertainment', 'Games', 'Creativity', 'Education', 'Health & Fitness', 'Information & Reading', 'Productivity & Finance', 'Shopping & Food', 'Travel', 'Utilities', 'Other'];
const KNOWN = {
  Social: 'tiktok,instagram,snapchat,facebook,threads,x,discord,messages,whatsapp,messenger,telegram,signal,pinterest,bereal,linkedin,phone,facetime,incallservice,wechat,bluesky',
  Entertainment: 'youtube,netflix,twitch,spotify,music,podcasts,tv,disney+,prime video,crave,youtube music,photo booth',
  Creativity: 'photos,camera,capcut',
  'Information & Reading': 'reddit,books,news,substack,medium,wikipedia',
  'Productivity & Finance': 'safari,mail,notes,calendar,reminders,files,gmail,claude,chatgpt,notion,chrome,shortcuts',
  Travel: 'maps,google maps,uber,transit', Utilities: 'clock,calculator,weather,find my', 'Health & Fitness': 'health,fitness', Other: 'settings,app store,pause',
};
const GENRES = {
  'Social Networking': 'Social', Entertainment: 'Entertainment', Music: 'Entertainment', Sports: 'Entertainment', Games: 'Games', 'Photo & Video': 'Creativity', 'Graphics & Design': 'Creativity', Education: 'Education', Kids: 'Education',
  'Health & Fitness': 'Health & Fitness', Medical: 'Health & Fitness', News: 'Information & Reading', Books: 'Information & Reading', Reference: 'Information & Reading', 'Magazines & Newspapers': 'Information & Reading',
  Productivity: 'Productivity & Finance', Business: 'Productivity & Finance', Finance: 'Productivity & Finance', Shopping: 'Shopping & Food', 'Food & Drink': 'Shopping & Food', Travel: 'Travel', Navigation: 'Travel', Utilities: 'Utilities', Weather: 'Utilities', 'Developer Tools': 'Utilities',
};
export const categoryOf = (app, genre) => Object.keys(KNOWN).find(c => KNOWN[c].split(',').includes(app.toLowerCase())) || (own(GENRES, genre) ? GENRES[genre] : 'Other');
export const iconOf = (s, app) => (own(s.icons, app) ? s.icons[app] : own(s.info, app) && s.info[app].icon ? '/api/icon?u=' + encodeURIComponent(s.info[app].icon) : '');
export const catOf = (s, app) => (own(s.info, app) ? s.info[app].cat : categoryOf(app));
// Apps that still need a lookup. Ones that weren't found get another try after a week.
export const needInfo = (s, apps, now) => [...new Set(apps)].filter(a => !own(s.info, a) || (!s.info[a].icon && now - s.info[a].at > 7 * 864e5));
export function setInfo(s, found, now) {
  s.info ??= {};
  for (const [name, x] of Object.entries(found)) if (appName(name) && (own(s.info, name) || Object.keys(s.info).length < 200)) s.info[name] = { icon: x.icon, cat: CATEGORIES.includes(x.cat) ? x.cat : 'Other', at: now };
}

/* ---------- pause screen ---------- */

const pausing = (s, app, now) => s.intentions.find(i => same(i.app, app) && i.kind === 'opens' && !i.paused && i.days.includes(weekday(todayOf(s, now))));

// Opens are counted two ways and the bigger one wins: the times you tapped through, and your
// total minutes split into opens. So 21 minutes on 10 minute opens counts as 3, however the time
// was spread. Short visits make up for long ones. One minute is free, because Screen Time rounds.
// Time alone never pushes you past your opens, so only tapping through breaks the day.
// With "count time" off, only taps count.
export const byTime = (i, d) => (i.kind === 'opens' && !i.untimed && d?.apps ? Math.min(i.opens, Math.ceil(Math.max(0, val(d.apps, i.app) - 1) / i.minutes)) : 0);
export const usedOf = (i, d) => Math.max(val(d?.opens, i.app), byTime(i, d));
// The old way added extra opens for each long visit. Take those back out, so they aren't counted twice.
function unmark(d) {
  for (const [app, m] of Object.entries(d?.marks || {})) if (m.extra > 0) { d.opens[app] = Math.max(0, val(d.opens, app) - m.extra); m.extra = 0; }
}
// Why an app is let through. No app names, so it's safe to put in a log.
export function whyGo(s, app, now) {
  const i = s.intentions.find(x => same(x.app, appName(app)));
  if (!i) return 'no limit for this app';
  if (i.paused) return 'limit is off';
  if (!i.days.includes(weekday(todayOf(s, now)))) return 'limit is not on today';
  if (i.kind !== 'opens') return 'daily time has no pause screen';
  return own(s.passes, i.app) ? 'already opened, time left' : 'unknown';
}
export function open(s, app, activity, now) {
  roll(s, now);
  unmark(s.days[todayOf(s, now)]);
  app = appName(app);
  if (activity != null && activity !== '') sync(s, activity, null, now);
  const i = pausing(s, app, now);
  if (!i) return 'GO';
  if (own(s.passes, i.app)) return 'GO';
  s.pending[i.app] = now;
  return 'PAUSE';
}
export function pauseInfo(s, app, now) {
  roll(s, now);
  unmark(s.days[todayOf(s, now)]);
  const i = pausing(s, appName(app), now);
  if (!i) return { app: appName(app), none: true, wait: s.settings.wait };
  const d = s.days[todayOf(s, now)], list = s.active && s.lists.find(l => l.id === s.active.listId);
  return {
    app: i.app, used: usedOf(i, d), limit: i.opens, each: i.minutes, last: byTime(i, d) > val(d.opens, i.app) ? { minutes: val(d.apps, i.app), opens: byTime(i, d) } : null, minutes: d.apps ? val(d.apps, i.app) : null, max: cap(i),
    at: d.at, wait: s.settings.wait, link: i.link || '', reason: i.reason || '', streak: streak(s, now), broken: judge(s, todayOf(s, now), now).broken, icon: iconOf(s, i.app),
    session: list?.apps.some(a => same(a, i.app)) ? { end: s.active.end, beast: s.active.beast } : null,
  };
}

export function sync(s, text, k, now) {
  const t = todayOf(s, now);
  k = !k || k === 'today' ? t : k === 'yesterday' ? addDays(t, -1) : String(k).slice(0, 10);
  if (!isDate(k) || k > t || k < addDays(t, -60)) return { error: 'Use a date from the last 60 days, written like 2026-12-15.' };
  const r = readActivity(text), n = Object.keys(r.apps).length;
  const isNew = !own(s.days, k), d = day(s, k);
  if (isNew && k < s.created) d.plan = [];
  if (n) {
    d.apps ??= {};
    for (let [name, min] of Object.entries(r.apps)) {
      name = s.intentions.find(i => same(i.app, name))?.app ?? name;
      d.apps[name] = Math.max(val(d.apps, name), min); // a late sync can never lower a day
    }
    d.at = Math.max(d.at, now);
  }
  for (const [name, min] of Object.entries(r.sites)) d.sites[name] = Math.max(val(d.sites, name), min);
  s.sync = { raw: r.raw, at: now, unread: r.unread, date: k, count: n };
  return { date: k, apps: n, unread: r.unread.length };
}

/* ---------- actions from the app ---------- */

const days = v => [...new Set((Array.isArray(v) ? v : []).map(Number).filter(n => n >= 0 && n <= 6))].sort();
const hm = (v, or) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : or);
const id = v => str(v, 40).replace(/[^\w-]/g, '') || 'x' + Math.random().toString(36).slice(2, 10);
const names = v => [...new Set((Array.isArray(v) ? v : []).map(appName).filter(Boolean))].slice(0, 40);
const put = (arr, o, max = 60) => { const i = arr.findIndex(x => x.id === o.id); if (i >= 0) arr[i] = o; else if (arr.length < max) arr.push(o); };
export const foqosLink = v => { const u = str(v, 200); return /^https:\/\/(www\.)?foqos\.app\/profile\/[\w-]+\/?$/i.test(u) ? u : ''; };
export const appLink = v => { const u = str(v, 200); return /^(?!javascript:|data:|vbscript:|file:|blob:)[a-z][a-z0-9+.-]*:\/\/\S*$/i.test(u) ? u : ''; };

// Any part that gets easier makes the whole change wait until tomorrow.
// Going from daily time to opens adds a pause screen, so it never has to wait. Turning off
// "count time too" doesn't either, since your taps are still capped.
export function looser(a, b) {
  return (cap(b) > cap(a) && !(a.kind !== 'opens' && b.kind === 'opens')) || (a.kind === 'opens' && b.kind !== 'opens') || a.days.some(d => !b.days.includes(d)) || (!a.paused && b.paused) || a.app !== b.app;
}

export function apply(s, a, now) {
  roll(s, now);
  const t = todayOf(s, now), tomorrow = addDays(t, 1), d = s.days[t];
  unmark(d);
  switch (a.type) {
    case 'refresh': break;
    case 'onboarded': s.settings.onboarded = !!a.value; break;
    case 'continue': {
      const i = pausing(s, appName(a.app), now);
      if (i && !own(s.passes, i.app)) {
        d.opens[i.app] = val(d.opens, i.app) + 1;
        (d.marks ??= {})[i.app] = { base: d.apps ? val(d.apps, i.app) : null, at: now, extra: 0 };
        s.passes[i.app] = { until: now + i.minutes * 6e4 };
        delete s.pending[i.app];
      }
      break;
    }
    case 'back': {
      const i = pausing(s, appName(a.app), now);
      if (i && own(s.pending, i.app)) { d.backs[i.app] = val(d.backs, i.app) + 1; delete s.pending[i.app]; }
      break;
    }
    case 'intention.save': {
      const x = a.value || {}, set = {
        app: appName(x.app), kind: x.kind === 'minutes' ? 'minutes' : 'opens',
        opens: clamp(x.opens, 1, 100, 10), minutes: clamp(x.minutes, 1, 1440, 10),
        days: days(x.days), paused: !!x.paused, link: appLink(x.link), reason: lines(x.reason, 800), untimed: x.kind !== 'minutes' && !!x.untimed,
      };
      if (!set.app || !set.days.length) break;
      if (s.intentions.some(i => i.id !== x.id && same(i.app, set.app))) break; // one per app
      const old = s.intentions.find(i => i.id === x.id);
      if (!old) { if (s.intentions.length < 40) s.intentions.push({ id: id(x.id), since: t, ...set }); }
      else if (old.since === t || !looser(old, set)) { Object.assign(old, set); delete old.next; }
      else { old.link = set.link; old.reason = set.reason; old.next = { from: tomorrow, set }; }
      break;
    }
    case 'intention.delete': {
      const i = s.intentions.find(x => x.id === a.id);
      if (!i) break;
      if (i.since === t || i.paused) s.intentions = s.intentions.filter(x => x !== i);
      else i.next = { from: tomorrow, remove: true };
      break;
    }
    case 'intention.undo': { const i = s.intentions.find(x => x.id === a.id); if (i) delete i.next; break; }
    case 'goal': {
      const v = clamp(a.value, 15, 1440, s.settings.goal);
      if (v > s.settings.goal && s.created !== t) s.settings.goalNext = { from: tomorrow, value: v };
      else { s.settings.goal = v; s.settings.goalNext = null; }
      break;
    }
    case 'flag': if (['toured', 'installed', 'checklistHidden'].includes(a.name)) s.settings[a.name] = !!a.value; break;
    // Judges a recent day by today's limits instead, for when a limit changed partway through.
    // It only swaps the limits. The minutes and opens you used stay as they were.
    case 'day.relimit': {
      const k = str(a.day, 10), d = s.days[k];
      if (!d?.plan || k >= t || k < addDays(t, -7)) break;
      d.plan = d.plan.map(p => { const i = s.intentions.find(x => x.app === p.app); return i ? { ...p, kind: i.kind, opens: i.opens, minutes: i.minutes, untimed: !!i.untimed } : p; });
      break;
    }
    // A limit added partway through a day can be left out of that day, since the time before it was set doesn't count.
    case 'day.unlimit': {
      const k = str(a.day, 10), d = s.days[k], i = s.intentions.find(x => same(x.app, appName(a.app)));
      if (!d?.plan || !i || i.since !== k || k >= t || k < addDays(t, -7)) break;
      d.plan = d.plan.filter(p => !same(p.app, i.app));
      break;
    }
    case 'skip': s.settings.skip = names(a.value).slice(0, 30); s.settings.calls = 2; break;
    case 'wait': s.settings.wait = clamp(a.value, 0, 60, 5); break;
    case 'tz': if (validTz(a.value)) { s.settings.tz = a.value; const n = todayOf(s, now); if (n < s.last) s.last = n; if (s.created > n) s.created = n; roll(s, now); } break;
    case 'partner': s.partner = { name: str(a.name, 40), phone: str(a.phone, 24).replace(/[^\d+]/g, '') }; break;
    case 'list.save': { const x = a.value || {}; if (str(x.name)) put(s.lists, { id: id(x.id), name: str(x.name, 40), apps: names(x.apps), url: foqosLink(x.url) }, 20); break; }
    case 'list.delete':
      if (s.lists.length > 1) {
        s.lists = s.lists.filter(l => l.id !== a.id);
        for (const sc of s.schedules) if (sc.listId === a.id) sc.listId = s.lists[0].id;
      }
      break;
    case 'schedule.save': {
      const x = a.value || {}, old = s.schedules.find(y => y.id === x.id);
      const v = { id: id(x.id), name: str(x.name, 40) || 'Session', start: hm(x.start, '09:00'), end: hm(x.end, '17:00'), days: days(x.days), listId: s.lists.some(l => l.id === x.listId) ? x.listId : s.lists[0].id, beast: !!x.beast, on: x.on !== false, since: old?.since || t };
      if (v.days.length && v.start !== v.end) put(s.schedules, v, 30);
      break;
    }
    case 'schedule.delete': s.schedules = s.schedules.filter(x => x.id !== a.id); break;
    case 'session.start': {
      if (s.active) break;
      const sc = a.scheduleId && due(s, now).find(x => x.id === a.scheduleId);
      if (a.scheduleId && !sc) break;
      const list = s.lists.find(l => l.id === (sc ? sc.listId : a.listId)) || s.lists[0];
      s.active = { id: id(a.id), name: sc ? sc.name : list.name, listId: list.id, start: now, end: sc ? sc.endAt : now + clamp(a.minutes, 5, 720, 30) * 6e4, beast: sc ? sc.beast : !!a.beast };
      s.finished = null;
      if (sc) day(s, sc.key).sch.push(sc.id);
      break;
    }
    case 'session.end': if (s.active && !s.active.beast) finish(s, now, false); break;
    case 'session.seen': s.finished = null; break;
    case 'quest': if (['review', 'tip'].includes(a.quest)) d.q[a.quest] = true; break;
    case 'reward.save': { const x = a.value || {}; if (str(x.name)) put(s.rewards, { id: id(x.id), name: str(x.name, 60), cost: clamp(x.cost, 1, 100000, 100) }); break; }
    case 'reward.delete': s.rewards = s.rewards.filter(r => r.id !== a.id); break;
    case 'reward.redeem': {
      const r = s.rewards.find(x => x.id === a.id);
      if (r && !s.redeemed.some(x => x.id === a.key) && xpBalance(s, now) >= r.cost) s.redeemed.push({ id: id(a.key), name: r.name, cost: r.cost, at: now });
      break;
    }
    case 'icon': {
      const n = appName(a.app);
      if (!n) break;
      if (!a.data) delete s.icons[n];
      else if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(a.data) && a.data.length < 40000 && Object.keys(s.icons).length < 40) s.icons[n] = a.data;
      break;
    }
    default: throw new Error('Unknown action');
  }
  return s;
}
