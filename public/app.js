import * as C from './core.js';
import { sampleState } from './sample.js';
import { mountPause } from './pause.js';

/* ---------- small helpers ---------- */

const $ = (q, r = document) => r.querySelector(q);
const e = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const now = () => Date.now();
const dur = m => { m = Math.round(m); const h = Math.floor(m / 60); return h ? `${h}h${m % 60 ? ` ${m % 60}min` : ''}` : `${m}min`; };
const big = m => { m = Math.round(m); const h = Math.floor(m / 60); return `${h ? `${h}<i>h</i>` : ''}${m % 60 || !h ? `${m % 60}<i>min</i>` : ''}`; };
const num = n => n.toLocaleString('en-CA');
const clock = t => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: S.settings.tz });
const hm = t => { const h = +t.slice(0, 2); return `${h % 12 || 12}:${t.slice(3)} ${h < 12 ? 'AM' : 'PM'}`; };
const date = (k, o = { month: 'short', day: 'numeric' }) => new Date(k + 'T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', ...o });
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const today = () => C.todayOf(S, now());
const D = ['S', 'M', 'T', 'W', 'T', 'F', 'S'], DN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const dayText = d => d.length === 7 ? 'Every day' : d.join() === '1,2,3,4,5' ? 'Weekdays' : d.join() === '0,6' ? 'Weekends' : d.map(x => DN[x].slice(0, 3)).join(', ');
const when = t => { const k = C.dateKey(t, S.settings.tz); return k === today() ? `Today at ${clock(t)}` : `${date(k)} at ${clock(t)}`; };

const P = {
  home: '<path d="M11 3.4a1.6 1.6 0 0 1 2 0l7.3 6c.4.3.7.9.7 1.4V19a2 2 0 0 1-2 2h-4v-5.2a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1V21H5a2 2 0 0 1-2-2v-8.2c0-.5.3-1.1.7-1.4z"/>',
  cal: '<path d="M7 2a1 1 0 0 1 1 1v1h8V3a1 1 0 1 1 2 0v1a3 3 0 0 1 3 3v1.5H3V7a3 3 0 0 1 3-3V3a1 1 0 0 1 1-1M3 10.5h18V18a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z"/>',
  glass: '<path d="M6 2h12a1 1 0 1 1 0 2h-.6v2.300c0 2-1 3.800-2.600 4.900L14 12l.8.8c1.600 1.100 2.600 2.900 2.600 4.900V20h.6a1 1 0 1 1 0 2H6a1 1 0 1 1 0-2h.6v-2.300c0-2 1-3.800 2.600-4.900L10 12l-.8-.8a6 6 0 0 1-2.600-4.900V4H6a1 1 0 0 1 0-2"/>',
  flame: '<path d="M12.700 1.800c.5 3.600 2.200 5 3.800 7 1.400 1.700 2.500 3.500 2.500 6a7 7 0 0 1-14 0c0-2.600 1.300-4.600 2.700-6 .3 1.200.9 2 1.800 2.500.1-3.700 1-7 3.200-9.500"/>',
  star: '<path d="M11 2.800a1.100 1.100 0 0 1 2 0l2.300 4.900 5.300.7a1.100 1.100 0 0 1 .6 1.900l-3.900 3.700 1 5.300a1.100 1.100 0 0 1-1.600 1.200L12 17.900l-4.700 2.600a1.100 1.100 0 0 1-1.600-1.200l1-5.300-3.900-3.700a1.100 1.100 0 0 1 .6-1.900l5.300-.7z"/>',
  shield: '<path d="M11.400 2.200a1.600 1.600 0 0 1 1.200 0l6.800 2.700c.6.200 1 .8 1 1.500v5c0 5-3.400 8.800-7.800 10.500-.4.200-.8.200-1.200 0C7 20.200 3.600 16.400 3.600 11.400v-5c0-.7.4-1.300 1-1.500z"/>',
  person: '<circle cx="12" cy="7.600" r="4.400"/><path d="M3.500 19.800c0-3.800 3.800-6.300 8.500-6.300s8.500 2.500 8.500 6.300c0 .9-.7 1.500-1.600 1.500H5.100c-.9 0-1.600-.6-1.600-1.500"/>',
  gift: '<path d="M8.300 2.500c1.700 0 2.900 1 3.700 2.500.8-1.500 2-2.500 3.700-2.500a2.700 2.700 0 0 1 2.400 4H20a1.500 1.500 0 0 1 1.500 1.500v2.500h-8.600V6.500h-1.800v4H2.500V8A1.500 1.500 0 0 1 4 6.500h1.900a2.700 2.700 0 0 1 2.400-4M3.700 12.200h7.400v9.300H6a2.300 2.300 0 0 1-2.300-2.300zM12.900 12.200h7.400v7a2.300 2.300 0 0 1-2.300 2.300h-5.100z"/>',
  hand: '<path d="M8 2h1.500A1.500 1.500 0 0 1 11 3.500v17A1.500 1.500 0 0 1 9.500 22H8a1.500 1.500 0 0 1-1.500-1.500v-17A1.500 1.500 0 0 1 8 2m6.500 0H16a1.500 1.500 0 0 1 1.500 1.500v17A1.500 1.500 0 0 1 16 22h-1.500a1.500 1.500 0 0 1-1.500-1.500v-17A1.500 1.500 0 0 1 14.500 2"/>',
  chev: '<path d="M9 5.500 15.500 12 9 18.500" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>',
  back: '<path d="M15 5.500 8.500 12l6.500 6.500" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>',
  ud: '<path d="m8 9 4-4 4 4M8 15l4 4 4-4" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>',
  check: '<path d="m5.500 12.500 4.300 4.500 8.700-10" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  x: '<path d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/>',
};
const ic = (n, s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
const CH = `<span class="chev">${ic('chev', 14)}</span>`;
const TILES = ['#3d3d42', '#8c3b2a', '#4a45b8', '#17705f', '#7d3293', '#1f5fae', '#8a5313', '#2d7038'];
const tile = (a, letter) => C.iconOf(S, a) && !letter && !broke.has(a) ? `<span class="tile pic"><img alt="" decoding="sync" data-app="${e(a)}" src="${e(C.iconOf(S, a))}"></span>`
  : `<span class="tile" aria-hidden="true" style="background:${TILES[[...a].reduce((n, c) => (n * 31 + c.codePointAt(0)) >>> 0, 5) % TILES.length]}">${e([...a][0]?.toUpperCase())}</span>`;
const broke = new Set(); // icons that didn't load show a letter instead
const meter = (v, max, cls = '') => `<div class="meter ${cls}"><i style="width:${Math.min(100, max ? v / max * 100 : 0)}%"></i></div>`;
const pick = (attrs, opts, v, cls = '', label = '') => `<span class="pick ${cls}"><select ${attrs} aria-label="${e(label)}">${(opts.some(o => String(o[0]) === String(v)) ? opts : [[v, v], ...opts]).map(([a, b]) => `<option value="${e(a)}"${String(a) === String(v) ? ' selected' : ''}>${e(b)}</option>`).join('')}</select>${ic('ud', 15)}</span>`.replace('<svg', '<svg class="ud"');
const mins = (list, v) => [...new Set([...list, +v])].sort((a, b) => a - b).map(m => [m, m < 60 ? `${m} min` : dur(m)]);
const daysRow = (sel, a) => `<div class="days">${D.map((l, i) => `<button data-a="${a}" data-v="${i}" class="${sel.includes(i) ? 'on' : ''}" aria-pressed="${sel.includes(i)}" aria-label="${DN[i]}">${l}</button>`).join('')}</div>`;
const COMMON = ['TikTok', 'YouTube', 'Instagram', 'Snapchat', 'X', 'Reddit', 'Facebook', 'Threads', 'Netflix', 'Twitch', 'Discord', 'Pinterest', 'Safari'];
const LINKS = { TikTok: 'tiktok://', YouTube: 'youtube://', Instagram: 'instagram://', Snapchat: 'snapchat://', X: 'twitter://', Reddit: 'reddit://', Facebook: 'fb://', Threads: 'barcelona://', Netflix: 'nflx://', Twitch: 'twitch://', Discord: 'discord://', Pinterest: 'pinterest://' };
const known = () => [...new Set([...COMMON, ...S.lists.flatMap(l => l.apps), ...Object.values(S.days).slice(-14).flatMap(d => Object.keys(d.apps || {}))])].sort((a, b) => a.localeCompare(b));
const GOALS = [60, 90, 120, 150, 180, 210, 240, 270, 300, 360, 420, 480];
const EACH = [1, 2, 3, 5, 10, 15, 20, 30, 45, 60]; // minutes for each open
const DAILY = [5, 10, 15, 20, 30, 45, 60, 75, 90, 120, 150, 180, 240];
const PRESETS = [{ name: 'Morning', start: '06:00', end: '08:30', days: [1, 2, 3, 4, 5] }, { name: 'Work', start: '09:30', end: '17:00', days: [1, 2, 3, 4, 5] }, { name: 'Dinner', start: '18:30', end: '19:30', days: [0, 1, 2, 3, 4, 5, 6] }, { name: 'Bedtime', start: '22:00', end: '05:00', days: [0, 1, 2, 3, 4, 5, 6] }];
const TIPS = [
  'Move the apps you open by habit off your first Home Screen. Having to look for them gives you a second to decide.',
  'Charge your phone outside the bedroom tonight. A cheap alarm clock covers the morning.',
  'Turn off badges for one app today. A red number is often the only reason you open it.',
  'Decide what you want from an app before you open it. Leave once you have it.',
  'Put your phone in another room while you eat.',
  'Turn on greyscale for an hour. Feeds are less interesting without colour.',
  'Pick one thing to do when you reach for your phone, such as filling a glass of water.',
  'Sign out of the app you use most. Signing in again is enough to stop some visits.',
  'Start a session before a task, not once you get distracted.',
  'Leave your phone face down, out of reach, during your next conversation.',
  'Unfollow five accounts you always scroll past.',
  'Keep a book or a magazine where you usually scroll.',
  'Check messages at set times today, such as noon and six.',
  'If you went over yesterday, look at when it happened. Schedule a session for that time.',
];

/* ---------- state ---------- */

let S, sample = !!window.PAUSE_SAMPLE, tab = 'home', mode = 'day', weekAt = 0, byCat = false, more = false, busy = 0, queue = Promise.resolve(), setup = null;
let filled = false, start = { list: null, minutes: 30, beast: false }, showSession = true, pausing = false, seenDay = '';
const root = $('#app');
document.body.insertAdjacentHTML('beforeend', '<dialog id="sheet" aria-labelledby="sheet-t"></dialog><dialog id="alert" aria-labelledby="alert-t"></dialog><dialog id="tour" aria-labelledby="tour-t"></dialog>');
const sheet = $('#sheet'), alertBox = $('#alert');

async function call(url, body) {
  const r = await fetch(url, { credentials: 'same-origin', cache: 'no-store', ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-pause': '1' }, body: JSON.stringify(body) }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'The app could not reach the server. Check your connection and try again.'), { status: r.status });
  return j;
}
// Shows the change straight away, then saves it. The server runs the same rules.
function act(a) {
  C.apply(S, a, now());
  render();
  if (sample) return Promise.resolve();
  busy++;
  return queue = queue.then(() => call('/api/state', a)).then(s => { if (!--busy) { S = s; render(true); } }, async err => {
    busy--;
    if (err.status === 401) return login();
    toast(err.status ? err.message : 'That change wasn\'t saved. Check your connection and try again.');
    if (!busy) try { S = await call('/api/state'); render(true); } catch {}
  });
}
async function boot() {
  if (sample) { S = C.newState(); beginSetup(); return render(); }
  try { S = await call('/api/state'); if (!S.settings.onboarded) beginSetup(); if (!showWaiting()) render(); findIcons(); if (installed() && !S.settings.installed) act({ type: 'flag', name: 'installed', value: true }); }
  catch (err) { if (err.status === 401) login(); else broken(err); }
}
function broken(err) {
  root.innerHTML = `<div class="setup"><div class="body"><h1>Your data didn't load</h1><p>${e(err.status ? err.message : 'Check your connection and try again.')}</p></div><button class="big" data-a="reload">Try again</button></div>`;
}
function login(msg = '') {
  S = null;
  if (sheet.open) sheet.close();
  root.innerHTML = `<form class="setup" id="login"><div class="body"><h1>Enter your private key</h1><p>It's the APP_KEY you added in Vercel. Safari and the Home Screen app each ask for it once.</p>
  <div class="list"><div class="row"><input class="in" id="key" type="password" autocomplete="current-password" placeholder="Private key" aria-label="Private key"></div></div><p class="note red" role="alert">${e(msg)}</p></div>
  <button class="big">Sign in</button><button type="button" class="link" data-a="try-sample">Look around with sample data</button></form>`;
}

/* ---------- views ---------- */

const item = (i, kind) => kind === 'opens' ? i.kind === 'opens' : true;
const status = { kept: 'Kept', missed: 'Missed', today: 'Today', missing: 'No data', none: 'Nothing set' };
const dot = { kept: ic('check', 17), missed: ic('x', 14), today: '', missing: '', none: '' };
const updated = at => at ? `Updated ${when(at).replace(/^T/, 't')}` : 'No data yet. Run your shortcut to send today\'s numbers.';
const color = i => !i.kept ? 'r' : i.kind === 'opens' && i.usedOpens === i.opens ? '' : 'g';

function intentionRows(items, linked = true) {
  return items.map(i => {
    const cur = S.intentions.find(x => x.app === i.app), id = cur?.id, over = i.usedMinutes > i.max;
    const line = i.kind === 'opens' && !over ? `<span class="${i.usedOpens > i.opens ? 'red' : ''}">${i.usedOpens} of ${i.opens} opens</span>` : `<span class="${over ? 'red' : ''}">${over ? `${dur(i.usedMinutes - i.max)} over` : `${dur(i.max - i.usedMinutes)} left`}</span>`;
    const share = i.kind === 'opens' ? Math.max(i.usedOpens / i.opens, i.usedMinutes / i.max) : i.usedMinutes / i.max;
    const inner = `${tile(i.app)}<span class="g"><span class="pair"><b>${e(i.app)}</b>${line}</span>${meter(share, 1, color(i))}<span class="sub">${dur(i.usedMinutes)} of ${dur(i.max)}${linked && i.kind === 'minutes' ? ', no pause screen' : ''}</span>${linked && cur?.next ? `<span class="sub">${cur.next.remove ? 'Ends tonight' : 'New limit starts tomorrow'}</span>` : ''}</span>`;
    return linked && id ? `<button class="row" data-a="intention" data-v="${e(id)}">${inner}${CH}</button>` : `<div class="row">${inner}</div>`;
  }).join('');
}

function home() {
  const t = today(), j = C.judge(S, t, now()), q = S.days[t].q, doneQ = ['review', 'tip', 'session'].filter(x => q[x]).length, list = S.lists.find(l => l.id === start.list) || S.lists[0];
  const due = C.due(S, now())[0], rec = C.record(S), n = C.streak(S, now()), off = S.intentions.filter(i => !j.items.some(x => x.app === i.app));
  const quest = (k, label, a) => `<button class="row" data-a="${a}"><span class="tick ${q[k] ? 'on' : ''}">${ic('check', 15)}</span><span class="g">${label}</span>${q[k] ? '<span class="sub">Done</span>' : ''}${CH}</button>`;
  return `<h1>Home</h1>
  ${sample ? `<div class="card" style="display:flex;align-items:center;flex-wrap:wrap;gap:.6rem"><p class="sub" style="flex:1 0 auto">${filled ? 'This is sample data.' : 'This is a preview.'}</p><button class="big soft small" data-a="${filled ? 'try-pause' : 'fill'}">${filled ? 'Try the pause screen' : 'Show sample data'}</button></div>` : ''}
  ${due ? `<div class="card"><div class="head teal">${ic('cal')}<span class="t">${e(due.name)}</span><span class="x">Until ${clock(due.endAt)}</span></div><p class="lead">${e(due.name)} is due. Start it to block ${e(listName(due.listId))}.</p><button class="big soft" data-a="start-due" data-v="${e(due.id)}">Start ${e(due.name)}</button></div>` : ''}
  <div class="card" data-tour="streak"><div class="two"><span class="orange">${ic('flame')}${n} day streak</span><button class="amber" data-a="rewards">${ic('star')}${num(C.xpBalance(S, now()))} XP</button></div>
  <div class="week">${[-6, -5, -4, -3, -2, -1, 0].map(i => { const k = C.addDays(t, i), st = C.judge(S, k, now()).status; return `<button class="${st}" data-a="day" data-v="${k}" aria-label="${date(k, { weekday: 'long', month: 'long', day: 'numeric' })}, ${status[st]}">${D[C.weekday(k)]}<span class="dot">${dot[st] || +k.slice(8)}</span></button>`; }).join('')}</div>
  ${j.broken ? '<p class="sub red" style="margin-top:.7rem">You went over an intention today, so ' + (n ? 'your streak ends tonight.' : 'it won\'t count toward a streak.') + '</p>' : ''}</div>
  <div class="card block" data-tour="block"><div class="head teal">${ic('shield')}<span class="t">Time blocked today</span><span class="x">${rec ? `Record ${dur(rec / 6e4)}` : 'No record yet'}</span></div>
  <div class="num xl" data-live="blocked">${big(j.blocked / 6e4)}</div>
  ${S.active ? `<button class="big" data-a="show-session">Show session</button>` : `<div class="opts">${pick('data-c="start-list"', S.lists.map(l => [l.id, l.name]), list.id, '', 'What to block')}${pick('data-c="start-min"', mins([15, 30, 45, 60, 90, 120, 180, 240], start.minutes), start.minutes, '', 'How long')}</div>
  <label class="beast"><div>Beast Mode<br><span class="sub">You can't end it early</span></div><input type="checkbox" class="sw" role="switch" data-c="start-beast"${start.beast ? ' checked' : ''}></label>
  <button class="big" data-a="block">Block now</button>`}</div>
  ${checklist()}
  <div data-tour="intentions"><div class="sec"><h2>App Intentions</h2><button class="link" data-a="intention" data-v="new">Add</button></div>
  ${S.intentions.length ? `<div class="list ic">${intentionRows(j.items)}${off.map(i => `<button class="row" data-a="intention" data-v="${e(i.id)}">${tile(i.app)}<span class="g"><b>${e(i.app)}</b></span><span class="sub">${i.paused ? 'Paused' : 'Off today'}</span>${CH}</button>`).join('')}</div><p class="note">${updated(j.at)}</p>` : `<button class="card" style="width:100%" data-a="intention" data-v="new"><b>Set your first intention</b><p class="sub" style="margin-top:.2rem">Choose an app and how much of it you want in a day. Keeping it builds your streak.</p></button>`}</div>
  <div class="sec"><h2>Daily Quests</h2><span class="sub">${doneQ} of 3 done</span></div>
  <div class="list" style="--in:3.2rem">${quest('review', 'Yesterday\'s review', 'review')}${quest('tip', 'Tip of the day', 'tip')}${quest('session', 'Finish one session', 'to-block')}</div>
  <p class="note">Finish all three for 10 XP.</p>
  <button class="card head amber" data-a="rewards">${ic('gift')}<span class="t">Rewards</span><span class="x">${S.rewards.length ? plural(S.rewards.length, 'reward') : 'Add one'}</span>${CH}</button>`;
}
const listName = id => (S.lists.find(l => l.id === id) || S.lists[0]).name;

function plans() {
  const dueIds = C.due(S, now()).map(d => d.id), left = PRESETS.filter(p => !S.schedules.some(s => s.name === p.name));
  return `<h1>Schedules</h1>
  ${S.schedules.length ? S.schedules.map(s => `<div class="card"><div style="display:flex;align-items:center;gap:.75rem"><button style="flex:1" data-a="schedule" data-v="${e(s.id)}"><b style="font-size:1.12rem">${e(s.name)}</b><p style="margin-top:.15rem">${hm(s.start)} to ${hm(s.end)}</p><p class="sub" style="margin-top:.15rem">${dayText(s.days)}, ${e(listName(s.listId))}${s.beast ? ', Beast Mode' : ''}</p></button><input type="checkbox" class="sw" role="switch" aria-label="${e(s.name)}" data-c="schedule-on" data-v="${e(s.id)}"${s.on ? ' checked' : ''}></div>${dueIds.includes(s.id) ? `<button class="big" style="margin-top:.9rem" data-a="start-due" data-v="${e(s.id)}">Start ${e(s.name)}</button>` : ''}</div>`).join('') : `<div class="card"><b>No scheduled sessions</b><p class="sub" style="margin-top:.2rem">Add one below, or make your own.</p></div>`}
  <button class="big soft" style="margin:.9rem 0 .7rem" data-a="schedule" data-v="new">New session</button>
  <p class="note">When a session is due, a start button appears here and on Home. Nothing is blocked until you start it.</p>
  ${left.length ? `<div class="sec"><h2>Suggestions</h2></div><div class="list">${left.map(p => `<div class="row"><span class="g"><b>${p.name}</b><span class="sub">${hm(p.start)} to ${hm(p.end)}, earns ${C.scheduleXp(p)} XP</span></span><button class="link" data-a="preset" data-v="${p.name}" aria-label="Add ${p.name}">Add</button></div>`).join('')}</div>` : ''}`;
}

const CAT_ICON = { Entertainment: '🍿', Games: '🎮', Creativity: '🎨', Education: '🎓', 'Health & Fitness': '🚲', 'Information & Reading': '📖', 'Shopping & Food': '🛍️', Travel: '🏝️', Utilities: '🧮' };
const CAT_ART = {
  Social: '<path fill="#5fb4ee" d="M20.500 11.500a6.500 5.500 0 0 1 1.300 8.200l.7 2.300-2.800-.9a7.500 5.800 0 0 1-9-3z"/><path fill="#dc4a78" d="M10.500 2.500c5 0 9 3.300 9 7.500s-4 7.500-9 7.500c-1 0-2-.1-2.900-.4L3.300 18.600l1-3.700C2.600 13.600 1.500 11.900 1.500 10c0-4.200 4-7.500 9-7.500"/><path fill="#fff" d="M10.500 13.700C8 12 6.700 10.600 6.700 9a2 2 0 0 1 3.800-1 2 2 0 0 1 3.800 1c0 1.600-1.300 3-3.800 4.700"/>',
  'Productivity & Finance': '<path fill="#62b8f0" d="M22.300 2.200 1.800 10.800l6 2.700z"/><path fill="#3a8fd0" d="m7.800 13.500 1 7.300 3.200-4.900z"/><path fill="#8fd0f8" d="M22.300 2.200 9.600 14.300l7 5.100z"/>',
  Other: '<g fill="var(--grey)"><circle cx="5" cy="12" r="2.100"/><circle cx="12" cy="12" r="2.100"/><circle cx="19" cy="12" r="2.100"/></g>',
};
const catTile = c => `<span class="tile cat" aria-hidden="true">${CAT_ICON[c] || `<svg width="20" height="20" viewBox="0 0 24 24">${CAT_ART[c] || CAT_ART.Other}</svg>`}</span>`;
const ranked = totals => Object.entries(totals).filter(r => r[1] > 0).sort((a, b) => b[1] - a[1]);
const limitFor = a => S.intentions.find(i => i.app === a);
function usedRows(rows, cats) {
  const top = rows[0]?.[1] || 1;
  return rows.map(([a, m]) => `<button class="row used" data-a="${cats ? 'cat' : 'app'}" data-v="${e(a)}">${cats ? catTile(a) : tile(a)}<span class="g"><span class="name">${e(a)}</span><span class="line"><i style="width:${(m / top * 69).toFixed(1)}%"></i><span>${dur(m)}</span></span></span>${!cats && limitFor(a) ? `<span class="lim" role="img" aria-label="Has a limit">${ic('glass', 17)}</span>` : ''}${CH}</button>`).join('');
}
function mostUsed(totals) {
  const cats = {};
  for (const [a, m] of Object.entries(totals)) { const c = C.catOf(S, a); cats[c] = C.val(cats, c) + m; }
  const rows = ranked(byCat ? cats : totals), show = more ? rows : rows.slice(0, 7);
  if (!rows.length) return '';
  return `<div class="sec"><h2>Most Used</h2><button class="link" data-a="by-cat">${byCat ? 'Show Apps' : 'Show Categories'}</button></div><div class="list ic">${usedRows(show, byCat)}${rows.length > show.length ? '<button class="row more" data-a="more"><span class="link">Show More</span></button>' : ''}</div>`;
}
// The numbers behind the list on screen: today, or the week being looked at.
const spanDays = () => mode === 'day' ? [today()] : [0, 1, 2, 3, 4, 5, 6].map(i => C.addDays(C.weekStart(today()), weekAt * 7 + i));
const spent = (a, ks) => ks.reduce((n, k) => n + C.val(S.days[k]?.apps, a), 0);
const spanName = () => mode === 'day' ? 'Today' : weekAt ? `${date(spanDays()[0])} to ${date(spanDays()[6])}` : 'This week';
function appSheet(a) {
  openSheet({
    title: a, short: true, body() {
      const i = limitFor(a);
      return `<div class="list">${[[spanName(), dur(spent(a, spanDays()))], ['Category', C.catOf(S, a)], ['Counts toward screen time', C.skipped(S).includes(a) ? 'No' : 'Yes'], ['Limit', i ? (i.kind === 'opens' ? `${plural(i.opens, 'open')}, ${dur(i.minutes)} each` : `${dur(i.minutes)} a day`) : 'None']].map(r => `<div class="row"><span class="g">${e(r[0])}</span><span class="v">${e(r[1])}</span></div>`).join('')}</div><button class="big soft" data-a="${i ? 'intention' : 'limit-app'}" data-v="${e(i ? i.id : a)}">${i ? 'Edit limit' : 'Add limit'}</button>`;
    },
  });
}
function catSheet(c) {
  openSheet({ title: c, body() {
    const ks = spanDays(), all = [...new Set(ks.flatMap(k => Object.keys(S.days[k]?.apps || {})))].filter(a => C.catOf(S, a) === c);
    return `<p class="note" style="margin-top:.4rem">${spanName()}. Pause sorts apps by their App Store category, so this can differ a little from Screen Time.</p><div class="list ic">${usedRows(ranked(Object.fromEntries(all.map(a => [a, spent(a, ks)]))))}</div>`;
  } });
}
function usage() {
  const t = today(), seg = `<div class="seg" role="tablist">${[['day', 'Day'], ['week', 'Week']].map(([k, l]) => `<button role="tab" aria-selected="${mode === k}" class="${mode === k ? 'on' : ''}" data-a="mode" data-v="${k}">${l}</button>`).join('')}</div>`;
  if (mode === 'day') {
    const d = S.days[t], tot = C.counted(S, d), goal = S.settings.goal, over = tot - goal, backs = Object.values(d.backs).reduce((a, b) => a + b, 0);
    return `<h1>Screen Time</h1>${seg}<div class="card"><button class="head indigo" data-a="goal">${ic('glass')}<span class="t">Today</span><span class="x">Goal ${dur(goal)}</span>${CH}</button>
    ${tot == null ? `<p class="lead">No data yet. Run your shortcut to send today's numbers.</p>` : `<div class="num xl" style="margin-top:1rem">${big(tot)}</div>${meter(tot, goal, `thick ${over > 0 ? 'r' : ''}`)}<p class="${over > 0 ? 'red' : ''}">${over > 0 ? `<b>${dur(over)} over your goal</b>` : over === 0 ? 'You\'ve reached your goal' : `${dur(-over)} left`}</p>`}</div><p class="note">${tot == null ? '' : updated(d.at)}${skipNote(d)}</p>
    ${tot == null ? '' : mostUsed(d.apps)}
    <div class="card"><div class="head teal">${ic('hand')}<span class="t">Pause screen</span></div><p class="lead" style="margin-bottom:0">${backs ? `You backed out ${plural(backs, 'time')} today.` : 'You haven\'t backed out today.'}</p></div>`;
  }
  const ws = C.addDays(C.weekStart(t), weekAt * 7), ks = [0, 1, 2, 3, 4, 5, 6].map(i => C.addDays(ws, i)), v = ks.map(k => C.counted(S, S.days[k])), past = v.filter((x, i) => x != null && ks[i] < t);
  const avg = past.length ? past.reduce((a, b) => a + b, 0) / past.length : 0, max = Math.max(60, avg, ...v.map(x => x || 0)) * 1.04, sums = {};
  for (const k of ks) for (const [a, m] of Object.entries(S.days[k]?.apps || {})) sums[a] = C.val(sums, a) + m;
  const back = ks.reduce((n, k) => n + Object.values(S.days[k]?.backs || {}).reduce((a, b) => a + b, 0), 0), name = weekAt === 0 ? 'This week' : `${date(ws)} to ${date(ks[6])}`;
  return `<h1>Screen Time</h1>${seg}<div class="nav"><button data-a="week" data-v="-1" aria-label="Previous week"${C.weekStart(Object.keys(S.days).sort()[0]) >= ws ? ' disabled' : ''}>${ic('back', 20)}</button><span>${name}</span><button data-a="week" data-v="1" aria-label="Next week"${weekAt === 0 ? ' disabled' : ''}>${ic('chev', 20)}</button></div>
  <div class="card"><div class="head indigo">${ic('glass')}<span class="t">Daily average</span></div><p class="lead">${past.length ? `You averaged ${dur(avg)} a day ${weekAt ? 'that' : 'this'} week${weekAt ? '' : ', not counting today'}.` : 'Your average appears after your first full day. Past days stay empty until you load them.'}</p><div class="rule"></div>${past.length ? `<div class="num">${big(avg)}</div>` : ''}
  <div class="chart">${v.map((x, i) => `<button class="${ks[i] === t ? 'now' : ''}" data-a="day" data-v="${ks[i]}"${ks[i] > t ? ' disabled' : ''} aria-label="${date(ks[i], { weekday: 'long' })}, ${x == null ? 'no data' : dur(x)}">${x == null ? '' : `<i style="height:${x / max * 100}%"></i>`}</button>`).join('')}${past.length ? `<div class="avg" style="bottom:${avg / max * 100}%"></div>` : ''}</div><div class="axis" aria-hidden="true">${ks.map(k => `<span>${D[C.weekday(k)]}</span>`).join('')}</div></div>
  ${Object.keys(sums).length ? mostUsed(sums) : '<p class="note">No data for this week.</p>'}
  <div class="card"><div class="head teal">${ic('hand')}<span class="t">Pause screen</span></div><p class="lead" style="margin-bottom:0">${back ? `You backed out ${plural(back, 'time')} ${weekAt ? 'that' : 'this'} week.` : `You didn't back out ${weekAt ? 'that' : 'this'} week.`}</p></div>`;
}

function sessionView() {
  const a = S.active, list = S.lists.find(l => l.id === a.listId);
  return `<section class="session" aria-label="Active session"><div><div><h1>${e(a.name)}</h1><p class="sub" style="font-size:1rem">Ends at ${clock(a.end)}</p></div>
  <div class="ring"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="90" stroke="var(--bar)" stroke-width="14"/><circle id="arc" cx="100" cy="100" r="90" stroke="var(--teal)" stroke-width="14" pathLength="1000" stroke-dasharray="1000"/></svg><div class="num" id="left" role="timer"></div></div>
  <div class="foot"><p class="sub" style="margin:0 1rem 1.2rem;font-size:.94rem">${list?.url ? `Foqos was opened to block ${e(list.name)}. Check there that it's on.` : 'This is only a timer. Add a Foqos link to this block list to block the apps.'}</p>
  <button class="big soft" data-a="hide-session">Back to app</button>${a.beast ? '<p class="sub" style="min-height:2.6rem;padding-top:.8rem">Beast Mode is on. It ends by itself.</p>' : '<button class="link red" data-a="end-session">End early</button>'}${sample ? '<button class="link" data-a="skip">Skip to the end (sample only)</button>' : ''}</div></div></section>`;
}
function tickSession() {
  const left = $('#left'), a = S?.active;
  if (!left || !a) return;
  const s = Math.max(0, Math.ceil((a.end - now()) / 1000)), p = n => String(n).padStart(2, '0');
  left.textContent = s >= 3600 ? `${Math.floor(s / 3600)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}` : `${p(Math.floor(s / 60))}:${p(s % 60)}`;
  $('#arc').style.strokeDashoffset = 1000 * (1 - Math.max(0, (a.end - now()) / (a.end - a.start)));
}

/* ---------- first run ---------- */

function beginSetup() {
  const on = S.intentions.filter(i => !i.paused).sort((a, b) => (a.kind === 'minutes') - (b.kind === 'minutes')), first = on.find(i => i.kind === 'opens');
  const full = Object.entries(S.days).filter(([k, d]) => k < today() && d.apps).slice(-7).map(([, d]) => C.counted(S, d)), avg = full.reduce((a, b) => a + b, 0) / full.length;
  setup = {
    at: 'welcome', apps: on.length ? on.map(i => i.app) : ['TikTok', 'YouTube', 'Instagram'], skip: {}, spend: full.length ? Math.max(30, Math.round(avg / 30) * 30) : 300, goal: S.settings.goal,
    time: '', start: '22:00', end: '05:00', days: [...EVERY], beast: false, sid: uid(),
    opens: first?.opens || 10, minutes: first?.minutes || 10, idays: [...(first?.days || EVERY)], reason: first?.reason || '', limits: { YouTube: 60, Instagram: 45, ...Object.fromEntries(on.filter(i => i.kind === 'minutes').map(i => [i.app, i.minutes])) }, again: S.created !== today() && !!S.intentions.length,
  };
}
const EVERY = [0, 1, 2, 3, 4, 5, 6];
const STEPS = { welcome: () => 1, time: () => 1, apps: () => 1, when: () => 1, session: u => u.time, intention: u => u.apps.length, limits: u => u.apps.length > 1, try: u => u.apps.length, day: () => 1 };
const path = () => Object.keys(STEPS).filter(k => STEPS[k](setup));
const dots = (n, on) => `<div class="p-dots">${Array.from({ length: n }, (_, i) => `<i class="${i < on ? 'on' : i === on ? 'now' : ''}"></i>`).join('')}</div>`;

const SCREENS = {
  welcome: () => `<div class="phone" aria-hidden="true"><span class="p-tile">T</span><b>This is open 4&nbsp;of&nbsp;10</b><p>You've spent 28 minutes on TikTok today.</p>${dots(10, 3)}<div class="fake">Not now</div></div>
    <h1>A pause before you scroll</h1><p>When you open an app you want to use less, Pause shows up first. You decide whether to go on.</p>`,
  time: u => {
    const back = u.spend - u.goal;
    return `<h1>How long are you on your phone?</h1><p>A guess is fine. Your real numbers replace it later.</p><div class="card say">I spend about ${pick('data-c="su-spend"', mins([60, 90, 120, 150, 180, 210, 240, 270, 300, 360, 420, 480, 600], u.spend), u.spend, 'tok', 'Time a day now')} a day and want to get to ${pick('data-c="su-goal"', mins(GOALS, u.goal), u.goal, 'tok', 'Daily goal')}.</div>
    <div class="card"><div class="head indigo">${ic('glass')}<span class="t">Time back</span></div>${back > 0 ? `<div class="num xl" style="margin:.9rem 0 .5rem">${Math.round(back * 365 / 1440)}<i>days a year</i></div><p class="sub">${dur(back)} a day adds up to that many full 24 hour days.</p>` : '<p class="lead" style="margin-bottom:0">Pick a goal below what you use now to see the time you\'d get back.</p>'}</div>`;
  },
  apps: u => `<h1>Which apps take too much of it?</h1><p>The first one you pick gets the pause screen. You can add it to others later.</p><div class="list ic">${[...new Set([...COMMON.slice(0, 12), ...u.apps])].map(a => `<button class="row" data-a="su-app" data-v="${e(a)}" aria-pressed="${u.apps.includes(a)}">${tile(a)}<span class="g">${e(a)}${u.apps[0] === a ? '<span class="sub">Gets the pause screen</span>' : ''}</span><span class="tick blue ${u.apps.includes(a) ? 'on' : ''}">${ic('check', 15)}</span></button>`).join('')}<div class="row"><input class="in" id="extra" placeholder="Another app" aria-label="Another app"><button class="link" data-a="su-extra">Add</button></div></div>`,
  when: u => `<h1>Block them on a schedule</h1><p>Pick when you most want them out of the way. You can fine-tune it next.</p><div class="list">${PRESETS.filter(p => p.name !== 'Dinner').map(p => `<button class="row" style="min-height:4.2rem" data-a="su-time" data-v="${p.name}" aria-pressed="${u.time === p.name}"><span class="g"><b>${{ Morning: 'In the morning', Work: 'At work', Bedtime: 'Before bed' }[p.name]}</b><span class="sub">${hm(p.start)} to ${hm(p.end)}</span></span><span class="tick blue ${u.time === p.name ? 'on' : ''}">${ic('check', 15)}</span></button>`).join('')}</div>`,
  session: u => `<h1>Here's your session</h1><p>When it's due, Home shows a start button. Foqos does the blocking once you start.</p><div class="list"><div class="row"><span class="g"><b>${u.time}</b></span>${u.apps.slice(0, 5).map(a => tile(a)).join('')}</div><div class="row"><span class="g">Starts</span><span class="pick"><input type="time" value="${u.start}" data-c="su-start" aria-label="Starts"></span></div><div class="row"><span class="g">Ends</span><span class="pick"><input type="time" value="${u.end}" data-c="su-end" aria-label="Ends"></span></div><label class="row"><span class="g">Beast Mode<span class="sub">You can't end it early</span></span><input type="checkbox" class="sw" role="switch" data-c="su-beast"${u.beast ? ' checked' : ''}></label></div><div class="card">${daysRow(u.days, 'su-day')}</div><p class="note">Finishing it earns ${C.scheduleXp(u)} XP.</p>`,
  intention: u => `<h1>Set your first intention</h1><p>Keeping it is what builds your streak.</p><div class="card say">I'll open ${e(u.apps[0])} no more than ${pick('data-c="su-opens"', Array.from({ length: 50 }, (_, i) => [i + 1, i + 1]), u.opens, 'tok', 'Opens a day')} times a day for ${pick('data-c="su-min"', mins([1, 2, 3, 5, 10, 15, 20, 30, 45, 60], u.minutes), u.minutes, 'tok', 'Minutes each time')} each time.</div><p class="note">That's up to ${dur(u.opens * u.minutes)} of ${e(u.apps[0])} a day.</p><div class="card">${daysRow(u.idays, 'su-iday')}</div><div class="list"><div class="row"><input class="in" data-c="su-reason" value="${e(u.reason)}" maxlength="120" placeholder="I want to finish my book this week" aria-label="Your reminder"></div></div><p class="note">Write a reminder to yourself. It shows every time you open ${e(u.apps[0])}. You can leave it empty.</p>`,
  limits: u => `<h1>And the others?</h1><p>These get a daily limit without a pause screen.</p><div class="list ic">${u.apps.slice(1).map(a => `<div class="row">${tile(a)}<span class="g">${e(a)}</span>${pick(`data-c="su-limit" data-v="${e(a)}"`, mins(DAILY, u.limits[a] || 45), u.limits[a] || 45, 'tok', `${a} a day`)}</div>`).join('')}</div>`,
  try: u => `<h1>Try it once</h1><p>This is a pretend Home Screen. Tap ${e(u.apps[0])} like you normally would.</p><div class="springboard">${['Maps', 'Photos', 'Notes', 'Mail', 'Clock', u.apps[0], 'Music', 'Weather'].map((a, i) => i === 5 ? `<button data-a="su-try">${tile(a)}<span>${e(a)}</span></button>` : `<div aria-hidden="true">${tile(a)}<span>${a}</span></div>`).join('')}</div>`,
  day: u => u.again ? `<div class="one">${ic('check', 96)}</div><h1 style="text-align:center">Your changes are saved</h1><p style="text-align:center">${S.intentions.some(i => i.next) ? 'Looser limits start tomorrow. Everything else starts now.' : 'They start now.'}</p>`
    : `<div class="one">${ic('flame', 96)}<div class="num">1</div></div><h1 style="text-align:center">Day 1 starts today</h1><p style="text-align:center">${S.intentions.length ? 'Keep your intentions until midnight and your streak begins.' : 'Add an intention on Home to start building a streak.'}</p><div class="card week" style="margin-top:0" aria-hidden="true">${EVERY.map(i => `<div class="${i ? 'none' : 'today'}">${D[C.weekday(C.addDays(today(), i))]}<span class="dot">${+C.addDays(today(), i).slice(8)}</span></div>`).join('')}</div>`,
};
function setupView() {
  const u = setup, p = path(), i = p.indexOf(u.at), end = u.at === 'day', blocked = (u.at === 'apps' && !u.apps.length) || (u.at === 'when' && !u.time);
  const label = { welcome: 'Get started', intention: 'Set intention', limits: 'Set limits', session: 'Add session', day: u.again ? 'Go to Home' : 'Show me around' }[u.at] || 'Continue';
  return `<div class="setup s-${u.at}"><nav>${i && !end ? `<button class="link" data-a="su-back" aria-label="Back">${ic('back', 22)}</button>` : '<span></span>'}${i ? `<div class="prog" role="progressbar" aria-label="Setup" aria-valuemin="0" aria-valuemax="${p.length - 1}" aria-valuenow="${i}"><i style="width:${i / (p.length - 1) * 100}%"></i></div>` : ''}${i && !end ? '<button class="link" data-a="su-skip">Skip</button>' : '<span></span>'}</nav><div class="body">${SCREENS[u.at](u)}</div>
  ${u.at === 'try' ? '' : `<button class="big" data-a="su-next"${blocked ? ' disabled' : ''}>${label}</button>`}${u.at === 'welcome' && sample ? '<button class="link" data-a="fill">Skip to sample data</button>' : ''}${end && !u.again ? '<button class="link" data-a="su-home">Go straight to Home</button>' : ''}</div>`;
}
function setupNext(skip) {
  const u = setup;
  u.skip[u.at] = skip;
  if (skip && u.at === 'apps') u.apps = [];
  if (skip && (u.at === 'when' || u.at === 'session')) u.time = '';
  if (u.at === 'day') return leaveSetup(!u.again);
  const all = Object.keys(STEPS);
  u.at = all.slice(all.indexOf(u.at) + 1).find(k => STEPS[k](u));
  if (u.at === 'day') saveSetup();
  render(); scrollTo(0, 0); $('h1', root)?.setAttribute('tabindex', '-1'); $('h1', root)?.focus({ preventScroll: true });
}
// Nothing is saved until the end, so going back never leaves half a setup behind.
function saveSetup() {
  const u = setup, idOf = a => S.intentions.find(x => x.app.toLowerCase() === a.toLowerCase())?.id || uid();
  if (!u.skip.time) act({ type: 'goal', value: u.goal });
  if (u.apps.length) act({ type: 'list.save', value: { ...S.lists[0], apps: u.apps } });
  if (u.time) act({ type: 'schedule.save', value: { id: S.schedules.find(s => s.name === u.time)?.id || u.sid, name: u.time, start: u.start, end: u.end, days: u.days, beast: u.beast, listId: S.lists[0].id } });
  u.apps.forEach((app, i) => {
    if (i ? u.skip.limits : u.skip.intention) return;
    act({ type: 'intention.save', value: { id: idOf(app), app, kind: i ? 'minutes' : 'opens', opens: u.opens, minutes: i ? u.limits[app] || 45 : u.minutes, days: i ? EVERY : u.idays, reason: i ? '' : u.reason, link: LINKS[app] || '' } });
  });
}
function leaveSetup(withTour) {
  setup = null; tab = 'home';
  act({ type: 'onboarded', value: true });
  scrollTo(0, 0);
  if (withTour) tour();
}
function practice() {
  const u = setup, m = Object.assign(document.createElement('main'), { id: 'pause' });
  pausing = true; document.body.append(m); root.inert = true;
  mountPause(m, {
    app: u.apps[0], practice: true, follow: false, choose: async () => {},
    load: async () => ({ app: u.apps[0], used: 0, limit: u.opens, each: u.minutes, minutes: 0, max: u.opens * u.minutes, reason: u.reason, streak: 0, wait: S.settings.wait, icon: C.val(S.icons, u.apps[0]) || '' }),
    leave() { m.remove(); root.inert = false; pausing = false; setupNext(false); },
  });
  m.querySelector('#p-no').focus({ preventScroll: true });
}

/* ---------- tour of Home ---------- */

const STOPS = [
  ['streak', 'Your streak', 'A day counts when you keep every intention until midnight. Tap any day to see how it went.'],
  ['block', 'Block apps now', 'Choose a list and a time, then start. Foqos blocks the apps while the timer runs.'],
  ['intentions', 'Your limits', 'These fill up through the day. Tap one to change it, or add another app.'],
  ['tabs', 'Everything else', 'Your schedules and full screen time are down here.'],
];
function tour() {
  const box = $('#tour');
  let i = 0;
  const done = () => { box.close(); box.innerHTML = ''; scrollTo(0, 0); if (!S.settings.toured) act({ type: 'flag', name: 'toured', value: true }); };
  const show = () => {
    const [key, title, text] = STOPS[i], el = $(`[data-tour=${key}]`);
    if (!el) return done();
    if (key !== 'tabs') scrollTo(0, Math.max(0, el.getBoundingClientRect().top + scrollY - 130));
    const b = el.getBoundingClientRect(), pad = key === 'tabs' ? 4 : 5;
    box.innerHTML = `<div class="hole" style="left:${b.left - pad}px;top:${b.top - pad}px;width:${b.width + pad * 2}px;height:${b.height + pad * 2}px;border-radius:${key === 'tabs' ? '2.4rem' : '1.8rem'}"></div>
    <div class="tip"><h2 id="tour-t">${title}</h2><p>${text}</p><div><button class="link" data-t="skip">${i < STOPS.length - 1 ? 'Skip tour' : ''}</button><button class="big small" data-t="next">${i < STOPS.length - 1 ? 'Next' : 'Done'}</button></div></div>`;
    const tip = $('.tip', box), h = tip.offsetHeight, under = b.bottom + 18, over = b.top - 18 - h;
    tip.style.top = `${under + h < innerHeight - 12 ? under : over > 12 ? over : Math.max(12, innerHeight - h - 16)}px`;
    $('[data-t=next]', box).focus({ preventScroll: true });
  };
  box.onclick = ev => { const x = ev.target.closest('[data-t]')?.dataset.t; if (x === 'skip') done(); if (x === 'next') { if (++i < STOPS.length) show(); else done(); } };
  box.oncancel = ev => { ev.preventDefault(); done(); };
  tab = 'home'; render(); box.showModal(); show();
}

/* ---------- finishing the setup ---------- */

const installed = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const todo = () => [
  ['Add Pause to your Home Screen', 'Opens like a normal app', !!S.settings.installed, 'guide-home'],
  ['Link Foqos', 'Does the actual blocking', S.lists.some(l => l.url), 'guide-foqos'],
  ['Connect Shortcuts', 'Sends your numbers and opens the pause screen', S.sync.at > 0, 'shortcuts'],
];
function checklist() {
  const items = todo(), n = items.filter(x => x[2]).length;
  if (S.settings.checklistHidden || n === items.length) return '';
  return `<div class="sec"><h2>Finish Setting Up</h2><button class="link" data-a="hide-todo">Hide</button></div><div class="list" style="--in:3.2rem">${items.map(x => `<button class="row" data-a="${x[3]}"><span class="tick ${x[2] ? 'on' : ''}">${ic('check', 15)}</span><span class="g">${x[0]}<span class="sub">${x[1]}</span></span>${x[2] ? '<span class="sub">Done</span>' : ''}${CH}</button>`).join('')}</div>`;
}
const guideHome = () => openSheet({ title: 'Add to Home Screen', body: () => `<div class="card">${steps(['Open Pause in Safari.', 'Tap Share, then Add to Home Screen.', 'Open it from your Home Screen and enter your private key once more.'])}</div><p class="note">This ticks itself off the first time you open Pause from your Home Screen.</p>` });
const guideFoqos = () => openSheet({ title: 'Link Foqos', body: () => `<div class="card">${steps(['Get Foqos from the App Store. It\'s free.', 'Let it use Screen Time when it asks.', `Make a profile that blocks ${e(S.lists[0].apps.slice(0, 3).join(', ') || 'the apps you picked')}.`, 'Copy that profile\'s link, then paste it into your block list here.'])}</div><button class="big" style="margin-top:.9rem" data-a="list" data-v="${e(S.lists[0].id)}">Open ${e(S.lists[0].name)}</button>` });

/* ---------- drawing ---------- */

const TABS = [['home', 'Home', 'home', home], ['plans', 'Schedules', 'cal', plans], ['usage', 'Screen Time', 'glass', usage]];
function keepFocus(box, html) {
  const f = document.activeElement, q = f && box.contains(f) && (f.dataset.a ? `[data-a="${f.dataset.a}"]` : f.dataset.c ? `[data-c="${f.dataset.c}"]` : f.id ? `#${f.id}` : ''), v = f?.dataset?.v;
  box.innerHTML = html;
  if (q) [...box.querySelectorAll(q)].find(x => x.dataset.v === v)?.focus({ preventScroll: true });
}
function render(fromServer) {
  if (!S || pausing) return;
  C.roll(S, now());
  seenDay = today();
  if (setup) return keepFocus(root, setupView());
  const T = TABS.find(x => x[0] === tab);
  keepFocus(root, `<div class="topbar" aria-hidden="true">${T[1]}</div>${tab === 'home' ? `<button class="profile glass" data-a="settings" aria-label="Settings">${ic('person', 23)}</button>` : ''}<main class="view">${T[3]()}</main>
  <nav class="tabs glass" aria-label="Main" data-tour="tabs">${TABS.map(x => `<button data-a="tab" data-v="${x[0]}" class="${x[0] === tab ? 'on' : ''}"${x[0] === tab ? ' aria-current="page"' : ''}>${ic(x[2], 24)}${x[1]}</button>`).join('')}</nav>${S.active && showSession ? sessionView() : ''}<p class="toast" role="status" id="toast"></p>`);
  onscroll(); tickSession();
  if (sheets.length && !(fromServer && sheet.contains(document.activeElement) && /INPUT|TEXTAREA/.test(document.activeElement.tagName))) drawSheet();
  if (S.finished) celebrate();
}
function celebrate() {
  if (alertBox.open) return;
  const f = S.finished, list = S.lists.find(l => l.id === f.listId), off = list?.url ? ' If Foqos is still on, turn it off there.' : '';
  if (sheet.open) closeAll();
  ask(f.complete ? `${f.name} finished` : `${f.name} ended early`, f.complete ? `You blocked ${dur(f.ms / 6e4)} and earned ${f.xp} XP.${off}` : `You blocked ${dur(f.ms / 6e4)}. Sessions that end early don't earn XP.${off}`, [['Done', 'go']]);
  act({ type: 'session.seen' });
}
let toastTimer;
function toast(m) {
  const host = sheet.open ? sheet : root;
  $('#toast')?.remove();
  host.insertAdjacentHTML('beforeend', '<p class="toast" role="status" id="toast"></p>');
  $('#toast').textContent = m;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { if ($('#toast')) $('#toast').textContent = ''; }, 4200);
}
function ask(title, text, buttons) {
  return new Promise(done => {
    alertBox.innerHTML = `<h2 id="alert-t">${e(title)}</h2><p>${e(text)}</p><div class="b">${buttons.map(([l, c], i) => `<button class="${c || ''}" value="${i}">${e(l)}</button>`).join('')}</div>`;
    alertBox.onclick = ev => { const b = ev.target.closest('button'); if (b) { alertBox.returnValue = b.value; alertBox.close(b.value); } };
    alertBox.onclose = () => done(alertBox.returnValue === '' ? -1 : +alertBox.returnValue);
    alertBox.returnValue = '';
    alertBox.showModal();
  });
}

/* ---------- sheets ---------- */

let sheets = [], draft = null;
const openSheet = s => { sheets.push(s); draft = s.draft ?? null; drawSheet(); if (!sheet.open) sheet.showModal(); $('.sb', sheet).scrollTop = 0; };
function drawSheet() {
  const s = sheets.at(-1), y = $('.sb', sheet)?.scrollTop || 0;
  if (!s) return;
  draft = s.draft ?? null;
  sheet.className = s.short ? 'short' : '';
  keepFocus(sheet, `<div class="sh"><div><button class="rb" data-a="close" aria-label="${sheets.length > 1 ? 'Back' : 'Close'}">${ic(sheets.length > 1 ? 'back' : 'x', 19)}</button><h2 id="sheet-t">${e(s.title)}</h2>${s.save ? `<button class="save" data-a="save">${s.label || 'Save'}</button>` : '<span></span>'}</div></div><div class="sb">${s.body()}</div>`);
  $('.sb', sheet).scrollTop = y;
}
function closeSheet() { sheets.pop(); if (sheets.length) drawSheet(); else if (sheet.open) sheet.close(); }
function closeAll() { sheets = []; if (sheet.open) sheet.close(); sheet.innerHTML = ''; }
sheet.addEventListener('cancel', ev => { ev.preventDefault(); closeSheet(); });
sheet.addEventListener('close', () => { sheets = []; sheet.innerHTML = ''; });
sheet.addEventListener('click', ev => { if (ev.target === sheet) closeAll(); });
let drag = null;
sheet.addEventListener('pointerdown', ev => { if (ev.target.closest('.sh') && !ev.target.closest('button')) { drag = ev.clientY; sheet.setPointerCapture(ev.pointerId); sheet.style.transition = 'none'; } });
sheet.addEventListener('pointermove', ev => { if (drag != null) sheet.style.transform = `translateY(${Math.max(0, ev.clientY - drag)}px)`; });
const drop = ev => { if (drag == null) return; const d = ev.clientY - drag; drag = null; sheet.style.transition = 'transform .25s'; sheet.style.transform = ''; if (d > 110) closeAll(); };
sheet.addEventListener('pointerup', drop); sheet.addEventListener('pointercancel', drop);

const field = (label, f, v, extra = '') => `<div class="row"><label for="f-${f}">${label}</label><input class="in" id="f-${f}" data-f="${f}" value="${e(v)}" ${extra}></div>`;
const appPick = v => `<span class="pick tok"><select data-c="d-app" aria-label="App">${v && !known().includes(v) ? `<option selected>${e(v)}</option>` : ''}${known().map(a => `<option${a === v ? ' selected' : ''}>${e(a)}</option>`).join('')}<option value="+">Another app</option></select>${ic('ud', 15)}</span>`.replace('<svg', '<svg class="ud"');

function editIntention(id, app) {
  const old = S.intentions.find(i => i.id === id), taken = S.intentions.map(i => i.app);
  const d = old ? { ...structuredClone(old), ...(old.next?.set || {}) } : { id: uid(), app: app || known().find(a => !taken.includes(a)) || '', kind: 'opens', opens: 10, minutes: 10, days: [0, 1, 2, 3, 4, 5, 6], paused: false, link: '' };
  if (!old) d.link = LINKS[d.app] || '';
  openSheet({
    title: old ? 'Edit intention' : 'New intention', draft: d,
    body() {
      const looser = old && old.since !== today() && C.looser(old, d), opens = d.kind === 'opens';
      return `<div class="seg">${[['opens', 'Opens and time'], ['minutes', 'Daily time']].map(([k, l]) => `<button data-a="d-kind" data-v="${k}" class="${d.kind === k ? 'on' : ''}" aria-pressed="${d.kind === k}">${l}</button>`).join('')}</div>
      <div class="card say">${opens ? "I'll open" : "I'll use"} ${old ? e(d.app) : d.other ? `<span class="pick tok"><input data-f="app" value="${e(d.app)}" placeholder="App name" aria-label="App name" style="padding:0;margin:0"></span>` : appPick(d.app)} ${opens ? `no more than ${pick('data-c="d-opens"', Array.from({ length: 50 }, (_, i) => [i + 1, i + 1]), d.opens, 'tok', 'Opens a day')} times a day for ${pick('data-c="d-min"', mins(EACH, d.minutes), d.minutes, 'tok', 'Minutes each time')} each time.` : `for no more than ${pick('data-c="d-min"', mins(DAILY, d.minutes), d.minutes, 'tok', 'Minutes a day')} a day.`}</div>
      ${opens ? `<div class="list"><label class="row"><span class="g">Count time too</span><input type="checkbox" class="sw" role="switch" data-c="d-timed"${d.untimed ? '' : ' checked'}></label></div>` : ''}
      <p class="note">${opens ? (d.untimed ? `Only taps count. Your streak breaks if you open ${e(d.app || 'it')} more than ${plural(d.opens, 'time')} in a day, however long you stay. Each open lasts ${dur(d.minutes)} before the next pause.` : `That's up to ${dur(d.opens * d.minutes)} a day. Opening ${e(d.app || 'it')} shows the pause screen. If your time adds up to more than ${dur(d.minutes)} per open, it counts as more opens.`) : 'Daily time works for any app. There\'s no pause screen and opens aren\'t counted.'}</p>
      ${looser ? `<p class="note" role="status" style="color:var(--red-ink);font-weight:600">This starts tomorrow, because it ${C.cap(d) > C.cap(old) ? `allows ${dur(C.cap(d))} a day and today's limit is ${dur(C.cap(old))}. To start now, keep it at ${dur(C.cap(old))} or less` : 'is looser than today\'s limit'}.</p>` : ''}
      <div class="card">${daysRow(d.days, 'd-day')}</div>
      ${opens ? `<h3>Your reminder</h3><div class="list"><div class="row"><textarea class="in" data-f="reason" maxlength="800" rows="4" placeholder="I want to finish my book this week" aria-label="Your reminder">${e(d.reason || '')}</textarea></div></div><p class="note">Shows on the pause screen every time. Put each reason on its own line and they show as a list.</p>` : ''}
      <div class="list"><label class="row"><span class="g">Active</span><input type="checkbox" class="sw" role="switch" data-c="d-active"${d.paused ? '' : ' checked'}></label>${opens ? field('App link', 'link', d.link, 'placeholder="tiktok://" autocapitalize="none" autocorrect="off" inputmode="url"') : ''}</div>
      ${opens ? '<p class="note">The app link is how "Open" on the pause screen gets you back to the app. You can leave it empty.</p>' : ''}
      ${old?.next ? `<div class="list"><div class="row"><span class="g">${old.next.remove ? 'Ends tonight' : 'New limit starts tomorrow'}</span><button class="link" data-a="undo-next" data-v="${e(old.id)}">Undo</button></div></div>` : ''}
      ${opens ? `<h3>Connect it</h3><div class="card"><p style="line-height:1.4">Opens are only counted once this app has its own automation in Shortcuts.</p><button class="link" data-a="automation" data-v="${e(d.app)}">Show the steps</button></div>` : ''}
      ${old ? `<button class="big" style="background:var(--card);color:var(--red-ink);margin-top:1.2rem" data-a="del-intention" data-v="${e(old.id)}">Delete intention</button>` : ''}`;
    },
    save() {
      d.app = C.appName(d.app);
      if (!d.app) return toast('Enter an app name.');
      if (!d.days.length) return toast('Pick at least one day.');
      if (S.intentions.some(i => i.id !== d.id && i.app.toLowerCase() === d.app.toLowerCase())) return toast(`${d.app} already has an intention.`);
      if (d.kind === 'opens' && d.link && !C.appLink(d.link)) return toast('That app link won\'t work. It should look like tiktok://');
      const later = old && old.since !== today() && C.looser(old, d);
      act({ type: 'intention.save', value: { ...d } }); closeSheet();
      if (later) toast('Looser limits start tomorrow.');
    },
  });
}
function editSchedule(id) {
  const old = S.schedules.find(s => s.id === id), d = old ? structuredClone(old) : { id: uid(), name: '', start: '20:00', end: '21:00', days: [0, 1, 2, 3, 4, 5, 6], listId: S.lists[0].id, beast: false, on: true };
  openSheet({
    title: old ? 'Edit session' : 'New session', draft: d,
    body: () => `<div class="list">${field('Name', 'name', d.name, 'placeholder="Study" maxlength="40"')}<div class="row"><span class="g">Starts</span><span class="pick"><input type="time" data-c="d-start" value="${d.start}" aria-label="Starts"></span></div><div class="row"><span class="g">Ends</span><span class="pick"><input type="time" data-c="d-end" value="${d.end}" aria-label="Ends"></span></div></div>
      ${d.end <= d.start ? '<p class="note">Ends the next day.</p>' : ''}<div class="card">${daysRow(d.days, 'd-day')}</div>
      <div class="list"><div class="row"><span class="g">Block</span>${pick('data-c="d-list"', S.lists.map(l => [l.id, l.name]), d.listId, '', 'Block list')}</div><label class="row"><span class="g">Beast Mode<span class="sub">You can't end it early</span></span><input type="checkbox" class="sw" role="switch" data-c="d-beast"${d.beast ? ' checked' : ''}></label></div>
      <p class="note">Finishing the whole session earns ${C.scheduleXp(d)} XP.</p>${old ? `<button class="big" style="background:var(--card);color:var(--red-ink)" data-a="del-schedule" data-v="${e(old.id)}">Delete session</button>` : ''}`,
    save() {
      if (!d.name.trim()) return toast('Give the session a name.');
      if (!d.days.length) return toast('Pick at least one day.');
      if (d.start === d.end) return toast('Pick a different end time.');
      act({ type: 'schedule.save', value: d }); closeSheet();
    },
  });
}
function editList(id) {
  const old = S.lists.find(l => l.id === id), d = old ? structuredClone(old) : { id: uid(), name: '', apps: [], url: '' };
  openSheet({
    title: old ? 'Edit block list' : 'New block list', draft: d,
    body: () => `<div class="list">${field('Name', 'name', d.name, 'placeholder="Social apps" maxlength="40"')}</div><h3>Foqos link</h3><div class="list">${field('Link', 'url', d.url, 'placeholder="https://foqos.app/profile/" autocapitalize="none" autocorrect="off" inputmode="url"')}</div><p class="note">In Foqos, make a profile that blocks these apps and paste its link. Starting a session opens it once.</p>
      <h3>Apps in this list</h3><div class="list ic">${[...new Set([...d.apps, ...known()])].map(a => `<button class="row" data-a="d-has" data-v="${e(a)}" aria-pressed="${d.apps.includes(a)}">${tile(a)}<span class="g">${e(a)}</span><span class="tick blue ${d.apps.includes(a) ? 'on' : ''}">${ic('check', 15)}</span></button>`).join('')}</div><p class="note">This is for your reference. The apps that get blocked are the ones chosen in Foqos.</p>
      ${old && S.lists.length > 1 ? `<button class="big" style="background:var(--card);color:var(--red-ink)" data-a="del-list" data-v="${e(old.id)}">Delete block list</button>` : ''}`,
    save() {
      if (!d.name.trim()) return toast('Give the list a name.');
      if (d.url.trim() && !C.foqosLink(d.url)) return toast('That isn\'t a Foqos profile link. It starts with https://foqos.app/profile/');
      act({ type: 'list.save', value: d }); closeSheet();
    },
  });
}
function relimitFoot(k) {
      const j = C.judge(S, k, now()), added = j.items.filter(i => !i.kept && S.intentions.some(x => x.app === i.app && x.since === k)), cur = j.items.filter(i => !i.kept && S.intentions.some(x => x.app === i.app && (x.kind !== i.kind || x.opens !== i.opens || x.minutes !== i.minutes || !!x.untimed !== !!i.untimed)));
      return (j.status === 'missed' && k >= C.addDays(today(), -7) && cur.length ? `<p class="note">${cur.map(i => `${e(i.app)} had ${i.kind === 'opens' ? `${plural(i.opens, 'open')}${i.untimed ? '' : ` of ${dur(i.minutes)}`}` : `a ${dur(i.max)} daily limit`} this day.`).join(' ')}</p><button class="big soft" data-a="relimit" data-v="${k}">Use today's limits for this day</button>` : '') + (j.status === 'missed' && k >= C.addDays(today(), -7) && added.length ? added.map(i => `<p class="note">You added the ${e(i.app)} limit this day, so time from before you set it may be counted.</p><button class="big soft" data-a="unlimit" data-v="${k}|${e(i.app)}">Don't count ${e(i.app)} this day</button>`).join('') : '');
}
function daySheet(k, title) {
  openSheet({
    title: title || date(k, { weekday: 'long', month: 'short', day: 'numeric' }), body() {
      const j = C.judge(S, k, now()), xp = C.dayXp(S, k, now());
      const lead = j.status === 'kept' ? 'You kept every intention.' : j.status === 'missed' ? `You went over on ${j.items.filter(i => !i.kept).map(i => i.app).join(' and ')}.` : j.status === 'today' ? (j.broken ? 'You went over an intention today.' : j.items.length ? 'You\'re on track so far.' : 'No intentions are set for today.') : j.status === 'missing' ? 'No data was saved for this day, so it doesn\'t change your streak.' : 'No intentions were set for this day.';
      return `<p class="lead" style="margin:.2rem .3rem 1rem;font-size:1.29rem">${e(lead)}</p>${j.items.length && j.status !== 'missing' ? `<div class="list ic">${intentionRows(j.items, false)}</div>` : ''}<div class="list">${[['Screen time', j.total == null ? 'No data' : dur(j.total)], ['Daily goal', j.goal ? dur(j.goal) : 'None'], ['Time blocked', dur(j.blocked / 6e4)], ['XP earned', num(xp)]].map(r => `<div class="row"><span class="g">${r[0]}</span><span class="v">${r[1]}</span></div>`).join('')}</div>${j.at ? `<p class="note">${updated(j.at)}</p>` : ''}` + relimitFoot(k);
    },
  });
}
function rewards() {
  openSheet({
    title: 'Rewards', body() {
      const bal = C.xpBalance(S, now());
      return `<div class="card"><div class="head amber">${ic('star')}<span class="t">Balance</span></div><div class="num" style="margin-top:.8rem">${num(bal)}<i>XP</i></div></div>
      ${S.rewards.length ? `<div class="list">${[...S.rewards].sort((a, b) => a.cost - b.cost).map(r => `<div class="row"><button class="g" data-a="reward" data-v="${e(r.id)}" style="min-height:2.6rem" aria-label="Edit ${e(r.name)}"><b>${e(r.name)}</b><span class="sub">${num(r.cost)} XP${bal < r.cost ? `, ${num(r.cost - bal)} to go` : ''}</span></button><button class="big soft small" data-a="redeem" data-v="${e(r.id)}"${bal < r.cost ? ' disabled' : ''}>Redeem</button></div>`).join('')}</div>` : '<p class="lead" style="margin:1rem .3rem">Add something worth saving up for. You decide what it costs.</p>'}
      <button class="big" style="margin-top:.9rem" data-a="reward" data-v="new">Add reward</button>
      ${S.redeemed.length ? `<h3>Redeemed</h3><div class="list">${[...S.redeemed].reverse().slice(0, 20).map(r => `<div class="row"><span class="g">${e(r.name)}<span class="sub">${date(C.dateKey(r.at, S.settings.tz))}</span></span><span class="v">${num(r.cost)} XP</span></div>`).join('')}</div>` : ''}
      <h3>How you earn XP</h3><div class="list">${[['Finish a session', '10 an hour, up to 25'], ['Finish in Beast Mode', '5 extra'], ['Keep an intention', '10 each day'], ['Meet your daily goal', '10'], ['Finish all 3 quests', '10'], ['Back out of the pause screen', '5, up to 3 a day']].map(r => `<div class="row"><span class="g">${r[0]}</span><span class="v">${r[1]}</span></div>`).join('')}</div>`;
    },
  });
}
function editReward(id) {
  const old = S.rewards.find(r => r.id === id), d = old ? { ...old } : { id: uid(), name: '', cost: 200 };
  openSheet({
    title: old ? 'Edit reward' : 'New reward', draft: d,
    body: () => `<div class="list">${field('Reward', 'name', d.name, 'placeholder="New book" maxlength="60"')}${field('Cost', 'cost', d.cost, 'type="number" inputmode="numeric" min="1"')}</div><p class="note">A day where you keep 3 intentions and meet your goal earns 40 XP.</p>${old ? `<button class="big" style="background:var(--card);color:var(--red-ink)" data-a="del-reward" data-v="${e(old.id)}">Delete reward</button>` : ''}`,
    save() { if (!d.name.trim()) return toast('Name the reward.'); if (!(+d.cost >= 1)) return toast('Enter a cost of at least 1 XP.'); act({ type: 'reward.save', value: d }); closeSheet(); },
  });
}
function tip() {
  const n = Math.floor(Date.parse(today()) / 864e5) % TIPS.length;
  openSheet({ title: 'Tip of the day', short: true, body: () => `<p class="lead" style="margin:.4rem .4rem 1.6rem;font-size:1.41rem">${TIPS[n]}</p><button class="big" data-a="close">Done</button>` });
  if (!S.days[today()].q.tip) act({ type: 'quest', quest: 'tip' });
}
const row = (l, v, a, arg = '') => `<button class="row" data-a="${a}" data-v="${e(arg)}"><span class="g">${e(l)}</span><span class="v">${e(v)}</span>${CH}</button>`;
function settings() {
  openSheet({
    title: 'Settings', body: () => `<div class="list"><div class="row"><span class="g">Daily goal${S.settings.goalNext ? `<span class="sub">${dur(S.settings.goalNext.value)} from tomorrow</span>` : ''}</span>${pick('data-c="goal"', mins(GOALS, S.settings.goalNext?.value || S.settings.goal), S.settings.goalNext?.value || S.settings.goal, '', 'Daily goal')}</div><div class="row"><span class="g">Wait on pause screen</span>${pick('data-c="wait"', [0, 3, 5, 10, 15, 30].map(n => [n, n ? `${n} sec` : 'None']), S.settings.wait, '', 'Wait')}</div></div>
    <p class="note">Raising your goal starts tomorrow. Lowering it starts now.</p>
    <h3>App intentions</h3><div class="list ic">${S.intentions.map(i => `<button class="row" data-a="intention" data-v="${e(i.id)}">${tile(i.app)}<span class="g">${e(i.app)}<span class="sub">${i.paused ? 'Paused' : i.kind === 'opens' ? `${plural(i.opens, 'open')}, ${dur(i.minutes)} each` : `${dur(i.minutes)} a day`}${i.next ? (i.next.remove ? ', ends tonight' : ', changes tomorrow') : ''}</span></span>${CH}</button>`).join('')}<button class="row" data-a="intention" data-v="new"><span class="link" style="justify-content:start">Add intention</span></button></div>
    <h3>Block lists</h3><div class="list">${S.lists.map(l => row(l.name, l.url ? 'Foqos linked' : 'No Foqos link', 'list', l.id)).join('')}<button class="row" data-a="list" data-v="new"><span class="link" style="justify-content:start">Add block list</span></button></div>
    <h3>Connections</h3><div class="list">${row('Shortcuts setup', '', 'shortcuts')}${row('Last sync', S.sync.at ? when(S.sync.at) : 'None yet', 'sync')}${row('Private key help', '', 'key-help')}</div>
    <h3>More</h3><div class="list">${row('Accountability partner', S.partner.name || 'None', 'partner')}${row('Doesn\'t count', C.skipped(S).join(', ') || 'None', 'not-counted')}${row('App icons', '', 'icons')}${row('Time zone', S.settings.tz.split('/').pop().replace(/_/g, ' '), 'tz')}${row('Run setup again', '', 'again')}${row('Show the tour', '', 'tour')}</div>${sample ? '<p class="note">This is sample data. Reloading the page resets it.</p>' : ''}`,
  });
}
function partner() {
  const y = C.addDays(today(), -1), j = C.judge(S, y, now()), miss = j.items.filter(i => !i.kept).map(i => `${i.app} (${dur(i.usedMinutes)}, limit ${dur(i.max)})`), d = { ...S.partner };
  d.msg = miss.length ? `I went over on ${miss.join(' and ')} yesterday. Check in with me today?` : j.status === 'kept' ? `I kept my screen time limits yesterday. ${plural(C.streak(S, now()), 'day')} in a row now.` : 'I\'m cutting down on screen time. Check in with me this week?';
  openSheet({
    title: 'Accountability partner', draft: d, body: () => `<div class="list">${field('Name', 'name', d.name, 'placeholder="Name" autocomplete="off"')}${field('Phone', 'phone', d.phone, 'type="tel" placeholder="Phone number" autocomplete="off"')}</div><h3>Your text</h3><div class="card"><textarea class="in" data-f="msg" aria-label="Your text">${e(d.msg)}</textarea></div><p class="note">Nothing is sent for you. This opens Messages with the text filled in, and you press send.</p>
    <a class="big" id="sms" href="${e(sms(d))}" target="_blank" rel="noopener">Open in Messages</a><button class="link" data-a="copy-msg">Copy text</button>`,
    save() { act({ type: 'partner', name: d.name, phone: d.phone }); closeSheet(); },
  });
}
const sms = d => `sms:${String(d.phone || '').replace(/[^\d+]/g, '')}&body=${encodeURIComponent(d.msg)}`;
const site = () => (sample ? 'https://your-app.vercel.app' : location.origin);
const steps = a => `<ol class="steps">${a.map(s => `<li><span>${s}</span></li>`).join('')}</ol>`;
function shortcuts() {
  openSheet({
    title: 'Shortcuts setup', body: () => `<p class="note" style="margin-top:.4rem">Your shortcuts need these details.</p><div class="list">${[['When an app opens', `${site()}/api/open`], ['Every night', `${site()}/api/sync`], ['Pause screen in a browser', `${site()}/pause?app=TikTok`], ['Header name', 'x-app-key'], ['Header value', 'Your APP_KEY from Vercel']].map(r => `<div class="row"><span class="g">${r[0]}<span class="sub code">${e(r[1])}</span></span></div>`).join('')}</div>
    <h3>What to send</h3><div class="card">${steps(['Method POST, request body JSON.', 'A text field named <b>app</b> with the app\'s name. The nightly one doesn\'t need it.', 'The nightly one also needs a text field named <b>activity</b> with the result of Get App &amp; Website Activity for today.', 'If the reply from /api/open is PAUSE, open Pause from your Home Screen. If it\'s GO, do nothing.', 'Last, after End If, run your nightly shortcut. Pause appears sooner when the numbers are sent after it opens.'])}</div>
    <h3>Apps that need an automation</h3><div class="list ic">${S.intentions.filter(i => i.kind === 'opens').map(i => `<button class="row" data-a="automation" data-v="${e(i.app)}">${tile(i.app)}<span class="g">${e(i.app)}</span>${CH}</button>`).join('') || '<div class="row"><span class="sub">None yet. Apps with an opens limit appear here.</span></div>'}</div>`,
  });
}
const automation = a => openSheet({ title: `Connect ${a || 'this app'}`, body: () => `<div class="card">${steps(['Open the Shortcuts app and go to Automation.', `Add a new automation, choose App, then pick ${e(a || 'the app')}.`, 'Choose Is Opened and Run Immediately.', `Set it to run your Pause shortcut with the text <b>${e(a || 'the app\'s name')}</b>.`])}</div><p class="note">You'll make the Pause shortcut itself once, in the Shortcuts step. After that, each new app only needs this.</p>` });
function lastSync() {
  openSheet({
    title: 'Last sync', body() {
      const y = S.sync;
      if (!y.at) return '<p class="lead" style="margin:1rem .3rem">No data yet. Run your shortcut to send today\'s numbers.</p>';
      return `<div class="list">${[['Received', when(y.at)], ['For', date(y.date)], ['Apps read', y.count]].map(r => `<div class="row"><span class="g">${r[0]}</span><span class="v">${e(r[1])}</span></div>`).join('')}</div>
      <h3>Lines that couldn't be read</h3>${y.unread.length ? `<div class="list">${y.unread.map(u => `<div class="row">${e(u)}</div>`).join('')}</div><p class="note">These weren't counted.</p>` : '<p class="note">None. Every line was read.</p>'}<h3>Exactly what arrived</h3><div class="card"><pre>${e(y.raw || 'Nothing')}</pre></div>`;
    },
  });
}
const keyHelp = () => openSheet({ title: 'Private key', body: () => `<div class="card" style="line-height:1.45"><p>Your key is the APP_KEY value in your Vercel project, under Settings, then Environment Variables. The app never shows it.</p></div><div class="card" style="line-height:1.45"><p>Safari and the Home Screen app keep separate logins. Sign in to both, because the pause screen opens in Safari.</p></div><div class="card" style="line-height:1.45"><p>To change it, set a new APP_KEY in Vercel and redeploy. Every browser is signed out, and your shortcuts need the new value too.</p></div>` });
// e.g. " Books (20min) isn't counted."
const skipNote = d => { const x = C.skipped(S).filter(a => C.val(d?.apps, a) > 0); return x.length ? ` ${x.map(a => `${e(a)} (${dur(d.apps[a])})`).join(' and ')} ${x.length > 1 ? 'aren\'t' : 'isn\'t'} counted.` : ''; };
const skipSheet = () => openSheet({ title: 'Doesn\'t count', body: () => {
  const on = C.skipped(S), seen = [...new Set([...on, 'Books', 'Kindle', 'FaceTime', 'Phone', 'InCallService', ...Object.values(S.days).slice(-14).flatMap(d => Object.keys(d.apps || {}))])].sort((a, b) => (on.includes(b) - on.includes(a)) || a.localeCompare(b));
  return `<p class="note" style="margin-top:.4rem">Time in these apps is left out of your screen time and daily goal, so you can see the time you'd rather cut. It still shows in Most Used.</p><div class="list ic">${seen.map(a => `<label class="row">${tile(a)}<span class="g">${e(a)}</span><input type="checkbox" class="sw" role="switch" aria-label="Don't count ${e(a)}" data-c="skip-app" value="${e(a)}"${on.includes(a) ? ' checked' : ''}></label>`).join('')}</div>`;
} });
const icons = () => openSheet({ title: 'App icons', body: () => `<p class="note" style="margin-top:.4rem">Icons come from the App Store. If one is missing or wrong, use your own picture.</p><div class="list ic">${[...new Set([...S.intentions.map(i => i.app), ...Object.keys(S.days[today()].apps || {}), ...Object.keys(S.icons)])].map(a => `<div class="row">${tile(a)}<span class="g">${e(a)}</span>${C.val(S.icons, a) ? `<button class="link red" data-a="icon-off" data-v="${e(a)}">Remove</button>` : `<label class="link" style="cursor:pointer">Choose<input type="file" accept="image/*" data-c="icon" data-v="${e(a)}" style="position:absolute;opacity:0;width:1px;height:1px"></label>`}</div>`).join('')}</div>` });
async function setIcon(app, file) {
  try {
    const url = URL.createObjectURL(file), img = new Image();
    await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url; });
    const c = Object.assign(document.createElement('canvas'), { width: 132, height: 132 }), n = Math.min(img.width, img.height);
    c.getContext('2d').drawImage(img, (img.width - n) / 2, (img.height - n) / 2, n, n, 0, 0, 132, 132);
    URL.revokeObjectURL(url);
    act({ type: 'icon', app, data: c.toDataURL('image/jpeg', .86) });
  } catch { toast('That picture couldn\'t be opened. Try a PNG or JPEG.'); }
}

/* ---------- starting a session ---------- */

// Runs inside the tap so iOS allows it, and only here.
function openFoqos(list) {
  if (!list?.url) return;
  if (sample) return toast('In the real app, Foqos opens now.');
  const a = Object.assign(document.createElement('a'), { href: list.url, target: '_blank', rel: 'noopener' });
  document.body.append(a); a.click(); a.remove();
}
async function begin(action, listId) {
  const list = S.lists.find(l => l.id === listId) || S.lists[0];
  if (!list.url) {
    const r = await ask('Nothing will be blocked yet', `${list.name} has no Foqos link, so this only runs a timer.`, [['Add link'], ['Start timer', 'go']]);
    if (r < 0) return;
    if (r === 0) return editList(list.id);
  }
  showSession = true;
  act({ ...action, id: uid() });
  openFoqos(list);
}
function tryPause() {
  const i = S.intentions.find(x => x.kind === 'opens' && !x.paused && x.days.includes(C.weekday(today())));
  if (!i) return toast('Add an intention with an opens limit first.');
  delete S.passes[i.app];
  C.open(S, i.app, '', now());
  pausing = true;
  const m = Object.assign(document.createElement('main'), { id: 'pause' });
  document.body.append(m); root.inert = true;
  mountPause(m, { app: i.app, follow: false, load: async () => C.pauseInfo(S, i.app, now()), choose: async c => { C.apply(S, { type: c, app: i.app }, now()); }, leave() { m.remove(); root.inert = false; pausing = false; render(); } });
  m.querySelector('#p-no').focus({ preventScroll: true });
}

// Shortcuts can open this app but not a page inside it. So when an app was opened
// in the last minute and is waiting for an answer, show the pause screen here.
let closePause = null;
function waitingApp() {
  const [app, at] = Object.entries(S.pending).sort((a, b) => b[1] - a[1])[0] || [];
  return app && Math.abs(now() - at) < 6e4 && S.intentions.some(i => i.app === app) ? app : null;
}
function showWaiting() {
  const app = !sample && !setup && waitingApp();
  if (!app) return false;
  closePause?.();
  closeAll(); if (alertBox.open) alertBox.close(); if ($('#tour').open) $('#tour').close();
  const info = C.pauseInfo(S, app, now()), m = Object.assign(document.createElement('main'), { id: 'pause' });
  document.body.append(m); root.inert = true; pausing = true;
  const stop = mountPause(m, { app, load: async fresh => (fresh ? call('/api/pause?app=' + encodeURIComponent(app)) : info), choose: choice => call('/api/pause', { app, choice }), leave: () => { closePause(); refresh(); } });
  closePause = () => { stop(); m.remove(); root.inert = false; pausing = false; closePause = null; };
  return true;
}
// Gets real icons for the apps on screen that don't have one yet.
let looking = false;
async function findIcons() {
  if (sample || setup || looking || !S) return;
  const used = Object.entries(S.days[today()]?.apps || {}).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  const week = Object.values(S.days).slice(-7).flatMap(d => Object.keys(d.apps || {}));
  const names = C.needInfo(S, [...S.intentions.map(i => i.app), ...used, ...week], now()).slice(0, 12);
  if (!names.length) return;
  looking = true;
  try { const found = await call('/api/icons', { names }); C.setInfo(S, found, now()); render(true); looking = false; if (Object.keys(found).length === names.length) findIcons(); } catch { /* letters stay until the next visit */ } finally { looking = false; }
}
let refreshing = false;
async function refresh() {
  if (sample || busy || refreshing) return render();
  refreshing = true;
  try { const s = await call('/api/state'); if (!busy) { S = s; if (!showWaiting()) { closePause?.(); render(true); findIcons(); } } }
  catch (err) { if (err.status === 401) { closePause?.(); login(); } }
  finally { refreshing = false; }
}

/* ---------- events ---------- */

const toggle = (arr, v) => { const i = arr.indexOf(v); if (i < 0) arr.push(v); else arr.splice(i, 1); return arr; };
const A = {
  tab(v) { tab = v; if (v === 'usage') weekAt = 0; render(); scrollTo(0, 0); }, mode(v) { mode = v; weekAt = 0; more = false; render(); }, 'by-cat'() { byCat = !byCat; more = false; render(); }, more() { more = true; render(); }, app: appSheet, cat: catSheet, unlimit: v => { const [k, a] = v.split('|'); act({ type: 'day.unlimit', day: k, app: a }); drawSheet(); toast(C.judge(S, k, now()).status === 'kept' ? 'Updated. That day counts as kept.' : 'Updated, but another limit still went over.'); }, 'not-counted': skipSheet, relimit: k => { act({ type: 'day.relimit', day: k }); drawSheet(); toast(C.judge(S, k, now()).status === 'kept' ? 'Updated. That day counts as kept.' : 'Updated, but you still went over that day.'); }, 'limit-app': a => editIntention(null, a), week(v) { weekAt = Math.min(0, weekAt + +v); render(); },
  day: v => daySheet(v), close: closeSheet, save: () => sheets.at(-1)?.save?.(), settings, rewards, reward: editReward, tip, partner, shortcuts, automation, sync: lastSync, 'key-help': keyHelp, icons, 'try-pause': tryPause, goal: settings,
  review() { daySheet(C.addDays(today(), -1), 'Yesterday\'s review'); if (!S.days[today()].q.review) act({ type: 'quest', quest: 'review' }); },
  'to-block'() { $('.block').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); $('.block .big').focus({ preventScroll: true }); },
  intention: editIntention, schedule: editSchedule, list: editList,
  preset(v) { const p = PRESETS.find(x => x.name === v); act({ type: 'schedule.save', value: { ...p, id: uid(), listId: S.lists[0].id } }); toast(`${v} added.`); },
  block: () => begin({ type: 'session.start', listId: start.list || S.lists[0].id, minutes: start.minutes, beast: start.beast }, start.list),
  'start-due'(v) { const s = S.schedules.find(x => x.id === v); if (s) begin({ type: 'session.start', scheduleId: v }, s.listId); },
  'show-session'() { showSession = true; render(); }, 'hide-session'() { showSession = false; render(); },
  async 'end-session'() { if (await ask('End this session?', 'You won\'t earn XP for it. You\'ll also need to turn off Foqos yourself.', [['End session', 'bad'], ['Keep going', 'go']]) === 0) act({ type: 'session.end' }); },
  skip() { const a = S.active, left = a.end - now(); a.start -= left; a.end -= left; render(); },
  'd-kind'(v) { if (draft.kind !== v) { const fit = (list, max) => list.filter(m => m <= max).at(-1) || list[0]; draft.minutes = v === 'opens' ? fit(EACH, draft.minutes / draft.opens) : fit(DAILY, draft.minutes * draft.opens); draft.kind = v; } drawSheet(); }, 'd-day'(v) { toggle(draft.days, +v).sort(); drawSheet(); }, 'd-has'(v) { toggle(draft.apps, v); drawSheet(); },
  'undo-next'(v) { act({ type: 'intention.undo', id: v }); closeSheet(); },
  async 'del-intention'(v) { const i = S.intentions.find(x => x.id === v), nowish = i.since === today() || i.paused; if (await ask(`Delete the ${i.app} intention?`, nowish ? 'It\'s removed right away.' : 'It still counts today and ends tonight.', [['Cancel'], ['Delete', 'bad']]) === 1) { closeSheet(); act({ type: 'intention.delete', id: v }); } },
  async 'del-schedule'(v) { if (await ask('Delete this session?', 'It won\'t appear in Schedules anymore.', [['Cancel'], ['Delete', 'bad']]) === 1) { closeSheet(); act({ type: 'schedule.delete', id: v }); } },
  async 'del-list'(v) { if (await ask('Delete this block list?', 'Sessions that use it switch to your first list.', [['Cancel'], ['Delete', 'bad']]) === 1) { closeSheet(); act({ type: 'list.delete', id: v }); } },
  'del-reward'(v) { closeSheet(); act({ type: 'reward.delete', id: v }); },
  async redeem(v) { const r = S.rewards.find(x => x.id === v); if (await ask(`Redeem ${r.name}?`, `This spends ${num(r.cost)} XP.`, [['Cancel'], ['Redeem', 'go']]) === 1) { act({ type: 'reward.redeem', id: v, key: uid() }); toast(`${r.name} redeemed.`); } },
  async 'copy-msg'() { try { await navigator.clipboard.writeText(draft.msg); toast('Copied.'); } catch { const t = $('[data-f=msg]', sheet); t.focus(); t.select(); toast('Copy the selected text.'); } },
  'icon-off': v => act({ type: 'icon', app: v }), again() { closeAll(); beginSetup(); render(); scrollTo(0, 0); },
  tz: () => openSheet({ title: 'Time zone', body: () => `<div class="list">${[...new Set([S.settings.tz, Intl.DateTimeFormat().resolvedOptions().timeZone, 'America/Toronto', 'America/Vancouver', 'America/Edmonton', 'America/Winnipeg', 'America/Halifax', 'America/New_York', 'America/Chicago', 'America/Los_Angeles', 'Europe/London', 'Europe/Paris', 'Asia/Ho_Chi_Minh', 'Asia/Singapore', 'Asia/Tokyo', 'Australia/Sydney'])].map(z => `<button class="row" data-a="set-tz" data-v="${e(z)}" aria-pressed="${z === S.settings.tz}"><span class="g">${e(z.split('/').pop().replace(/_/g, ' '))}</span>${z === S.settings.tz ? `<span style="color:var(--blue)">${ic('check')}</span>` : ''}</button>`).join('')}</div><p class="note">This decides when your day starts and ends.</p>` }),
  'set-tz'(v) { act({ type: 'tz', value: v }); },
  'su-app'(v) { toggle(setup.apps, v); render(); }, 'su-extra'() { const v = C.appName($('#extra').value); if (v && !setup.apps.includes(v)) setup.apps.push(v); $('#extra').value = ''; render(); },
  'su-time'(v) { const p = PRESETS.find(x => x.name === v); Object.assign(setup, setup.time === v ? { time: '' } : { time: v, start: p.start, end: p.end, days: [...p.days] }); render(); }, 'su-day'(v) { toggle(setup.days, +v).sort(); if (!setup.days.length) setup.days = [+v]; render(); },
  'su-next': () => setupNext(false), 'su-skip': () => setupNext(true), 'su-back'() { const p = path(); setup.at = p[p.indexOf(setup.at) - 1]; render(); scrollTo(0, 0); }, 'su-home': () => leaveSetup(false), 'su-try': practice,
  'su-iday'(v) { toggle(setup.idays, +v).sort(); if (!setup.idays.length) setup.idays = [+v]; render(); },
  fill() { S = sampleState(); filled = true; setup = null; tab = 'home'; render(); scrollTo(0, 0); }, tour() { closeAll(); tour(); }, 'guide-home': guideHome, 'guide-foqos': guideFoqos, 'hide-todo': () => act({ type: 'flag', name: 'checklistHidden', value: true }),
  reload: () => location.reload(), 'try-sample'() { sample = true; boot(); },
};
const F = {
  'start-list': v => { start.list = v; }, 'start-min': v => { start.minutes = +v; }, 'start-beast': (v, x) => { start.beast = x.checked; },
  'schedule-on': (v, x) => act({ type: 'schedule.save', value: { ...S.schedules.find(s => s.id === x.dataset.v), on: x.checked } }),
  goal: v => act({ type: 'goal', value: +v }), wait: v => act({ type: 'wait', value: +v }), icon: (v, x) => x.files[0] && setIcon(x.dataset.v, x.files[0]),
  'd-app'(v) { if (v === '+') { draft.other = true; draft.app = ''; draft.link = ''; } else { draft.app = v; draft.link = LINKS[v] || ''; } drawSheet(); if (v === '+') $('[data-f=app]', sheet).focus(); },
  'skip-app'(a, x) { const on = C.skipped(S).filter(y => y !== a); act({ type: 'skip', value: x.checked ? [...on, a] : on }); render(true); }, 'd-timed'(v, x) { draft.untimed = !x.checked; drawSheet(); }, 'd-opens'(v) { draft.opens = +v; drawSheet(); }, 'd-min'(v) { draft.minutes = +v; drawSheet(); }, 'd-active'(v, x) { draft.paused = !x.checked; drawSheet(); }, 'd-beast'(v, x) { draft.beast = x.checked; drawSheet(); },
  'd-start'(v) { if (v) draft.start = v; drawSheet(); }, 'd-end'(v) { if (v) draft.end = v; drawSheet(); }, 'd-list'(v) { draft.listId = v; },
  'su-start': v => { if (v && v !== setup.end) setup.start = v; render(); }, 'su-end': v => { if (v && v !== setup.start) setup.end = v; render(); }, 'su-reason': v => { setup.reason = v; }, 'su-beast': (v, x) => { setup.beast = x.checked; render(); }, 'su-opens': v => { setup.opens = +v; render(); }, 'su-min': v => { setup.minutes = +v; render(); }, 'su-goal': v => { setup.goal = +v; render(); }, 'su-spend': v => { setup.spend = +v; render(); }, 'su-limit': (v, x) => { setup.limits[x.dataset.v] = +v; },
};
document.addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a]?.(b.dataset.v); });
document.addEventListener('change', ev => { const x = ev.target; if (x.dataset.c) F[x.dataset.c]?.(x.value, x); });
document.addEventListener('input', ev => { const f = ev.target.dataset.f; if (f && draft) { draft[f] = ev.target.value; if ($('#sms')) $('#sms').href = sms(draft); } });
document.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.id === 'extra') A['su-extra'](); });
document.addEventListener('submit', async ev => {
  ev.preventDefault();
  if (ev.target.id !== 'login') return;
  try { await call('/api/login', { key: $('#key').value }); boot(); } catch (err) { login(err.message); $('#key').focus(); }
});
function onscroll() { root.classList.toggle('scrolled', scrollY > 56); }
addEventListener('scroll', onscroll, { passive: true });
document.addEventListener('error', ev => { const a = ev.target.dataset?.app; if (a) { broke.add(a); ev.target.parentNode.outerHTML = tile(a, true); } }, true);
setInterval(() => {
  if (!S || setup || pausing) return;
  if ((S.active && now() >= S.active.end) || today() !== seenDay) return render();
  tickSession();
  const b = $('[data-live=blocked]');
  if (b && S.active) b.innerHTML = big(C.blockedOn(S, today(), now()) / 6e4);
}, 1000);
const onReturn = () => { if (document.visibilityState === 'visible' && S && !setup && !(sample && pausing)) refresh(); };
document.addEventListener('visibilitychange', onReturn);
addEventListener('pageshow', ev => { if (ev.persisted) onReturn(); });
boot();
