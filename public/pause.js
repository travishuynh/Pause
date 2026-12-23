// The pause screen. Kept separate and tiny because it has to appear fast.
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const clock = t => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const spoken = m => (m < 60 ? plural(m, 'minute') : plural(Math.floor(m / 60), 'hour') + (m % 60 ? ` ${plural(m % 60, 'minute')}` : ''));

const FLAME = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.7 1.8c.5 3.600 2.200 5 3.800 7 1.400 1.700 2.500 3.500 2.500 6a7 7 0 0 1-14 0c0-2.600 1.300-4.600 2.700-6 .3 1.200.9 2 1.800 2.500.1-3.700 1-7 3.200-9.500"/></svg>';

// load() returns the numbers, choose('back' | 'continue') saves the choice, leave() closes the screen.
export function mountPause(root, { app, load, choose, leave, follow = true, practice = false }) {
  const started = Date.now();
  let info = null, busy = false, timer;
  root.className = 'pause';
  root.innerHTML = `<div class="p-top"><span class="p-tile" aria-hidden="true">${esc(app[0] || '?')}</span><h1 id="p-h">You opened ${esc(app)}</h1><p id="p-s" aria-live="polite">Getting today's numbers</p><div id="p-o"></div><div id="p-r"></div><p id="p-k"></p><p id="p-n"></p></div>
<div class="p-btns"><button class="p-main" id="p-no">Not now</button><button class="p-alt" id="p-go" disabled>Open ${esc(app)}</button></div>`;
  const $ = i => root.querySelector('#' + i);
  const stop = () => clearInterval(timer);

  function tick() {
    if (!info || busy) return;
    const go = $('p-go'), left = Math.ceil(info.wait - (Date.now() - started) / 1000);
    if (!go) return stop();
    go.disabled = left > 0;
    go.textContent = left > 0 ? `Open ${info.app} in ${left}` : `Open ${info.app}${info.each ? ` for ${info.each} min` : ''}`;
    if (left <= 0) stop();
  }
  function show() {
    const n = info.used + 1, out = n > info.limit, long = info.minutes != null && info.minutes > info.max;
    if (info.icon) root.querySelector('.p-tile').innerHTML = `<img alt="" src="${esc(info.icon)}">`;
    if (info.none) {
      $('p-h').textContent = `${info.app || 'This app'} has no opens limit today`;
      $('p-s').textContent = 'Add an intention in the app to get a pause here.';
      return tick();
    }
    $('p-h').textContent = out ? `You've used all ${info.limit} opens` : `This is open ${n} of ${info.limit}`;
    $('p-s').textContent = practice ? 'This is practice, so nothing is counted.' : info.minutes == null ? `No Screen Time numbers for ${info.app} yet today.` : `You've spent ${spoken(info.minutes)} on ${info.app} today.`;
    if (info.limit <= 20) {
      $('p-o').innerHTML = `<div class="p-dots" role="img" aria-label="${info.used} of ${info.limit} opens used">${Array.from({ length: info.limit }, (_, i) => `<i class="${i < info.used ? 'on' : i === info.used ? 'now' : ''}"></i>`).join('')}</div>`;
    }
    // One reason per line shows as a numbered list. Numbers you typed are left off, so they aren't doubled.
    const r = $('p-r'), rs = String(info.reason || '').split('\n').filter(Boolean);
    r.replaceChildren(); r.className = rs.length > 1 ? 'many' : '';
    if (rs.length > 1) { const ol = document.createElement('ol'); for (const x of rs) { const li = document.createElement('li'); li.textContent = x.replace(/^\s*(\d+[.)]|[-•*])\s*/, ''); ol.append(li); } r.append(ol); } else r.textContent = rs[0] || '';
    const days = info.streak;
    $('p-k').innerHTML = info.broken ? '' : `${FLAME}<span>${days ? `${days} day streak` : 'Your streak starts today'}</span>`;
    const s = info.session;
    $('p-n').textContent = s ? `You're in a session until ${clock(s.end)}.` : out || long ? `${long ? `That's over your ${info.max} minutes. ` : info.broken ? '' : 'Continuing breaks today\'s intention. '}${info.broken || long ? 'Today won\'t count toward your streak.' : days ? `It also ends your ${days} day streak.` : 'Today won\'t count toward your streak.'}` : '';
    if (info.last && !s) $('p-n').textContent = `You've spent ${spoken(info.last.minutes)} today, so that counts as ${plural(info.last.opens, 'open')}. ${$('p-n').textContent}`.trim();
    $('p-n').className = out || long ? 'over' : '';
    if (s?.beast) { $('p-go')?.remove(); stop(); } else tick();
  }
  function fail(err) {
    $('p-s').textContent = err?.status === 401 ? 'Sign in once in this browser to see your numbers here.' : 'Your numbers didn\'t load. Check your connection and try again.';
    const go = $('p-go');
    go.disabled = false;
    go.textContent = err?.status === 401 ? 'Sign in' : 'Try again';
    go.onclick = () => { if (err?.status === 401) location.href = '/'; else location.reload(); };
  }
  function end(title, text, button) {
    stop();
    root.innerHTML = `<div class="p-top"><h1 tabindex="-1">${esc(title)}</h1><p>${esc(text)}</p></div><div class="p-btns"><button class="p-main soft" id="p-x">${esc(button)}</button></div>`;
    root.querySelector('h1').focus({ preventScroll: true });
    $('p-x').onclick = leave;
  }
  $('p-no').onclick = () => {
    if (busy) return; busy = true;
    Promise.resolve(choose('back')).catch(() => {});
    end(`You skipped ${info?.app || app}`, practice ? 'Backing out doesn\'t use an open, and it earns 5 XP. When it\'s real, swipe up to go Home.' : 'It didn\'t use an open. Swipe up to go to your Home Screen.', practice ? 'Continue' : 'See today');
  };
  $('p-go').onclick = async () => {
    if (busy || $('p-go').disabled) return; busy = true;
    $('p-go').disabled = true;
    try { await choose('continue'); } catch (e) { busy = false; return fail(e); }
    if (practice) return end(`${info.app} would open now`, `You'd have ${info.each} minutes before the next pause, and it would use 1 of your ${info.limit} opens.`, 'Continue');
    end(`${info.app} is yours for ${info.each || 5} min`, info.link ? 'If it doesn\'t open by itself, switch back to it.' : `Switch back to ${info.app}.`, 'See today');
    if (info.link && follow) location.href = info.link;
  };
  timer = setInterval(tick, 200);
  // Shortcuts opens this screen first and sends fresh Screen Time numbers just after.
  const again = ms => setTimeout(() => { if (!busy && root.isConnected) Promise.resolve(load(true)).then(i => { if (!busy && root.isConnected && !i.none) { info = i; show(); } }).catch(() => {}); }, ms);
  Promise.resolve(load()).then(i => { info = i; show(); if (!practice && !i.none) [1500, 4000].forEach(again); }).catch(fail);
  return stop;
}
