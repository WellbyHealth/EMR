// Book-a-demo booker (book.py markup): one small window with Arrow's Google Calendar booking page, live from the
// first moment. Every link to /demo opens it as a dialog; the /demo page shows the same window inline. The calendar
// starts loading as soon as a pointer or focus reaches a "Book a demo" link, so the open times are there on open.
// When /api/booking is switched on (Google service account set in Vercel), Arrow's own picker replaces Google's page:
// days, open times in the visitor's time zone, then name and email and Book, all in this window. Otherwise the visitor
// clicks a time on Google's page and Google's short form takes name and email. Either way Google sends the invite.
(() => {
  const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const all = [];

  const tzLabel = () => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      const city = (tz.split('/').pop() || '').replace(/_/g, ' ');
      const abbr = new Date().toLocaleTimeString('en-US', { timeZoneName: 'short' }).split(' ').pop();
      return city ? `${city} time (${abbr})` : `Your local time (${abbr})`;
    } catch { return 'Your local time'; }
  };

  // Open times from /api/booking (Arrow's own picker, Google Calendar behind it). Fetched once per page, early.
  // { enabled:false } or no answer within 4 s → Google's booking page in the frame, as before.
  let slotsP;
  const getSlots = () => slotsP || (slotsP = Promise.race([
    fetch('/api/booking', { headers: { accept: 'application/json' } }).then(r => r.ok ? r.json() : { enabled: false }),
    new Promise(r => setTimeout(() => r({ enabled: false, slow: true }), 4000)),
  ]).catch(() => ({ enabled: false })));
  const vtz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return undefined; } })();
  const fmt = (iso, o) => new Date(iso).toLocaleString('en-US', { timeZone: vtz, ...o });
  const dayKey = iso => fmt(iso, { year: 'numeric', month: '2-digit', day: '2-digit' });
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const track = (ev, p) => { if (window.arrowTrack) arrowTrack(ev, { page: location.pathname, ...p }); };
  const gcalLink = (s, e, meet) => 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('Arrow demo')
    + '&dates=' + [s, e].map(x => new Date(x).toISOString().replace(/[-:]|\.\d{3}/g, '')).join('/') + '&details=' + encodeURIComponent(meet ? 'Google Meet: ' + meet : 'Arrow demo');
  const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // wires one booker (the dialog's or the /demo page's); returns what the dialog code needs
  function wire(el, where) {
    const cal = el.querySelector('[data-bk-cal]');
    const load = el.querySelector('[data-bk-load]');
    const nat = el.querySelector('[data-bk-native]');
    const alt = el.querySelector('[data-bk-alt]');
    const pre = { spec: '', slot: '', email: '' };
    let state = null; // { slots, days, day, pick }
    el.querySelectorAll('[data-bk-tz]').forEach(n => { n.textContent = tzLabel(); });
    cal.addEventListener('load', () => {
      if (!cal.src) return;
      load.hidden = true; cal.classList.add('on');
      if (!cal.dataset.shown) { cal.dataset.shown = '1'; track('demo_calendar_shown', { form: where, picker: 'google' }); }
    });
    // clicking into Google's frame moves focus into it: count it as the visitor engaging with the times
    window.addEventListener('blur', () => { setTimeout(() => {
      if (document.activeElement === cal && !cal.dataset.used) { cal.dataset.used = '1'; track('demo_calendar_used', { form: where }); }
    }, 0); });
    const google = () => { if (!cal.src) cal.src = cal.dataset.src; };

    // --- Arrow's picker ---
    function native(d) {
      const days = [];
      d.slots.forEach(s => { const k = dayKey(s.start); let g = days.find(x => x.k === k); if (!g) days.push(g = { k, slots: [] }); g.slots.push(s); });
      state = { days, day: 0, pick: null };
      if (pre.slot) { const i = days.findIndex(g => g.slots.some(s => s.start === pre.slot)); if (i >= 0) { state.day = i; state.pick = days[i].slots.find(s => s.start === pre.slot); } }
      load.hidden = true; cal.remove(); nat.hidden = false;
      alt.innerHTML = `Times are in your time zone, ${esc(tzLabel())}.`;
      track('demo_calendar_shown', { form: where, picker: 'arrow', slots: d.slots.length });
      state.pick ? form() : times();
    }
    function times(focusDay) {
      const g = state.days[state.day];
      nat.innerHTML = `<div class="bkn-days" role="tablist" aria-label="Days with open times">${state.days.map((x, i) => {
        const s = x.slots[0].start;
        return `<button type="button" role="tab" class="bkn-day" aria-selected="${i === state.day}" data-day="${i}"><span>${esc(fmt(s, { weekday: 'short' }))}</span><b>${esc(fmt(s, { day: 'numeric' }))}</b><span>${esc(fmt(s, { month: 'short' }))}</span></button>`;
      }).join('')}</div>
<h3 class="bkn-h">${esc(fmt(g.slots[0].start, { weekday: 'long', month: 'long', day: 'numeric' }))}</h3>
<div class="bkn-times">${g.slots.map(s => `<button type="button" class="bkn-time" data-start="${esc(s.start)}">${esc(fmt(s.start, { hour: 'numeric', minute: '2-digit' }))}</button>`).join('')}</div>`;
      if (focusDay) nat.querySelector(`[data-day="${state.day}"]`).focus();
    }
    function form(msg) {
      const s = state.pick;
      nat.innerHTML = `<button type="button" class="bkn-back" data-back>\u2039 All times</button>
<div class="bkn-when"><b>${esc(fmt(s.start, { weekday: 'long', month: 'long', day: 'numeric' }))}</b><span>${esc(fmt(s.start, { hour: 'numeric', minute: '2-digit' }))} \u2013 ${esc(fmt(s.end, { hour: 'numeric', minute: '2-digit' }))} \u00b7 Google Meet</span></div>
<form class="bkn-form" novalidate><input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
<label class="bkn-f"><span>Name</span><input name="name" autocomplete="name" required></label>
<label class="bkn-f"><span>Work email</span><input name="email" type="email" inputmode="email" autocomplete="email" spellcheck="false" required value="${esc(pre.email)}"></label>
<label class="bkn-f"><span>Practice <i>(optional)</i></span><input name="practice" autocomplete="organization"></label>
<p class="bkn-err" role="alert"${msg ? '' : ' hidden'}>${esc(msg || '')}</p>
<button type="submit" class="bkn-book">Book demo</button>
<p class="bkn-legal">By booking you agree to our <a href="/privacy">Privacy Policy</a>.</p></form>`;
      nat.querySelector('input[name=name]').focus({ preventScroll: true });
    }
    function done(r, name) {
      nat.innerHTML = `<div class="bkn-done" tabindex="-1"><span class="bkn-ok">${CHECK}</span><h3>You\u2019re booked${name ? ', ' + esc(name.split(/\s+/)[0]) : ''}.</h3>
<p><b>${esc(fmt(r.start, { weekday: 'long', month: 'long', day: 'numeric' }))}</b>, ${esc(fmt(r.start, { hour: 'numeric', minute: '2-digit' }))}</p>
<p>The invite with the Google Meet link is on its way to your inbox.</p>
<a class="bkn-add" href="${esc(gcalLink(r.start, r.end, r.meet))}" target="_blank" rel="noopener">Add to Google Calendar</a></div>`;
      nat.querySelector('.bkn-done').focus();
    }
    nat.addEventListener('click', e => {
      const d = e.target.closest('[data-day]'); if (d) { state.day = +d.dataset.day; times(true); return; }
      const t = e.target.closest('[data-start]');
      if (t) { state.pick = state.days[state.day].slots.find(s => s.start === t.dataset.start); track('demo_time_clicked', { form: where }); form(); return; }
      if (e.target.closest('[data-back]')) { state.pick = null; times(); }
    });
    nat.addEventListener('keydown', e => { // arrow keys move between days, as tabs do
      const d = e.target.closest('[data-day]'); if (!d || !/^Arrow(Left|Right)$/.test(e.key)) return;
      e.preventDefault(); state.day = Math.max(0, Math.min(state.days.length - 1, state.day + (e.key === 'ArrowRight' ? 1 : -1))); times(true);
    });
    nat.addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target, btn = f.querySelector('.bkn-book'), err = f.querySelector('.bkn-err');
      const v = Object.fromEntries(new FormData(f).entries());
      const say = m => { err.textContent = m; err.hidden = false; };
      if (!v.name.trim()) { say('Add your name.'); f.name.focus(); return; }
      if (!EMAIL.test(v.email.trim())) { say('Enter a valid email, like name@practice.com.'); f.email.focus(); return; }
      btn.disabled = true; btn.textContent = 'Booking\u2026'; err.hidden = true;
      const body = { ...(window.ARIYA_ATTR ? ARIYA_ATTR() : {}), ...v, specialty: pre.spec, start: state.pick.start, tz: vtz };
      let r = {};
      try { r = await (await fetch('/api/booking', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json(); } catch {}
      if (r.ok) { track('demo_booked', { form: where }); if (window.arrowLead) arrowLead(where, { type: 'demo', ...body }); done(r, v.name.trim()); return; }
      btn.disabled = false; btn.textContent = 'Book demo';
      if (r.error === 'taken') {
        slotsP = null; const d = await getSlots();
        if (d.enabled) { const keep = { name: v.name, email: v.email, practice: v.practice }; native(d); state.pick = null; times();
          nat.insertAdjacentHTML('afterbegin', '<p class="bkn-err" role="alert">That time was just taken. Pick another one.</p>'); pre.email = keep.email; return; }
      }
      say(r.error === 'email' ? 'Enter a valid email, like name@practice.com.' : 'We couldn\u2019t book that just now. Try again, or use Google\u2019s booking page below.');
      alt.innerHTML = `Trouble booking? <a href="${esc(cal.dataset.src.replace('?gv=true', ''))}" target="_blank" rel="noopener">Use Google\u2019s booking page</a>.`;
    });

    let started = false;
    const loadCal = () => {
      if (started) return; started = true;
      getSlots().then(d => (d && d.enabled && d.slots && d.slots.length ? native(d) : google()));
    };
    function preset(params) {
      pre.spec = (params.get('specialty') || '').replace(/[^a-z-]/g, '');
      pre.email = (params.get('email') || '').slice(0, 120);
      const slot = params.get('slot') || '';
      if (slot && slot !== pre.slot) {
        pre.slot = slot;
        if (state) { const i = state.days.findIndex(g => g.slots.some(s => s.start === slot)); if (i >= 0) { state.day = i; state.pick = state.days[i].slots.find(s => s.start === slot); form(); } }
      }
    }
    const api = { el, loadCal, preset };
    all.push(api);
    return api;
  }

  // the next few open times, shown as buttons next to "Book a demo" ([data-bk-next]); one click opens the window on that time
  const dayWord = iso => { const k = dayKey(iso), t = dayKey(new Date().toISOString()), m = dayKey(new Date(Date.now() + 864e5).toISOString());
    return k === t ? 'Today' : k === m ? 'Tomorrow' : fmt(iso, { weekday: 'short' }); };
  const nexts = document.querySelectorAll('[data-bk-next]');
  if (nexts.length) getSlots().then(d => {
    if (!d.enabled || !d.slots || !d.slots.length) return;
    const pick = d.slots.slice(0, 3);
    nexts.forEach(n => {
      n.innerHTML = `<span class="bk-next-l">Next open times</span>` + pick.map(s =>
        `<a class="bk-next-t" href="/demo?slot=${encodeURIComponent(s.start)}">${esc(dayWord(s.start))} ${esc(fmt(s.start, { hour: 'numeric', minute: '2-digit' }))}</a>`).join('');
      n.hidden = false;
    });
  });

  // the /demo page: the booker is right there, so links to /demo just bring it into view
  const inline = document.querySelector('[data-bk-inline]');
  let page;
  if (inline) {
    page = wire(inline, 'demo_page');
    page.preset(new URLSearchParams(location.search));
    page.loadCal();
  }

  // the dialog
  const tpl = document.getElementById('bk-tpl');
  let root, dlg, opener;
  function build() {
    root = tpl.content.firstElementChild.cloneNode(true);
    root.hidden = true;
    document.body.append(root);
    dlg = wire(root, 'book_dialog');
    root.addEventListener('click', e => { if (e.target.closest('[data-bk-close]')) close(); });
    root.addEventListener('keydown', onKey);
  }
  const focusables = () => [...root.querySelectorAll('a[href],button,input,select,textarea,iframe,[tabindex]:not([tabindex="-1"])')]
    .filter(n => !n.disabled && n.tabIndex >= 0 && !n.classList.contains('hp') && n.offsetParent !== null);
  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    const f = focusables(); if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || !root.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  function open(params) {
    if (!tpl) return;
    if (!root) build();
    if (!root.hidden && root.classList.contains('in')) return;
    dlg.loadCal();
    dlg.preset(params || new URLSearchParams());
    if (window.arrowTrack) arrowTrack('demo_dialog_opened', { page: location.pathname });
    opener = document.activeElement;
    root.hidden = false;
    [...document.body.children].forEach(n => { if (n !== root && n.tagName !== 'SCRIPT' && n.tagName !== 'TEMPLATE') { n.dataset.bkInert = n.inert ? 'keep' : ''; n.inert = true; } });
    document.documentElement.classList.add('bk-lock');
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('in')));
    // focus lands on the title: the open times are the first thing to look at, and no keyboard pops up on phones
    root.querySelector('#bk-title').focus({ preventScroll: true });
  }
  function close() {
    if (!root || root.hidden) return;
    root.classList.remove('in');
    document.querySelectorAll('[data-bk-inert]').forEach(n => { if (n.dataset.bkInert !== 'keep') n.inert = false; delete n.dataset.bkInert; });
    document.documentElement.classList.remove('bk-lock');
    const finish = () => { root.hidden = true; };
    if (reduce.matches) finish(); else setTimeout(finish, 240);
    if (opener && opener.focus) opener.focus({ preventScroll: true });
  }

  // warm up: build the dialog and start loading Google's page when a pointer or focus reaches a /demo link,
  // so the open times are already there when the dialog opens
  const isDemo = a => { try { const u = new URL(a.href, location.href); return u.origin === location.origin && u.pathname.replace(/\/$/, '') === '/demo'; } catch { return false; } };
  const warm = e => {
    if (page || !tpl) return;
    const a = e.target.closest && e.target.closest('a[href]'); if (!a || !isDemo(a)) return;
    if (!root) build();
    dlg.loadCal();
  };
  document.addEventListener('pointerover', warm, { passive: true });
  document.addEventListener('focusin', warm);
  document.addEventListener('touchstart', warm, { passive: true });

  // every "Book a demo" link on the site: plain clicks open the dialog (or, on /demo, go to the booker); new-tab clicks still go to /demo
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href]'); if (!a || a.target === '_blank' || all.some(b => b.el.contains(a))) return;
    let u; try { u = new URL(a.href, location.href); } catch { return; }
    if (u.origin !== location.origin || u.pathname.replace(/\/$/, '') !== '/demo') return;
    e.preventDefault();
    if (page) {
      page.preset(u.searchParams);
      page.el.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
      page.el.querySelector('#bkp-title').focus({ preventScroll: true });
    } else open(u.searchParams);
  });
  window.ARROW_BOOK = { open, close };
  // arriving at any page with #book opens it too (handy for ads and emails)
  if (location.hash === '#book' && !page) open(new URLSearchParams(location.search));
})();
