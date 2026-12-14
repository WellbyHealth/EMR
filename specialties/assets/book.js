// Book-a-demo booker (book.py markup). One window: the visitor's details next to Arrow's Google Calendar booking page.
// Every link to /demo opens it as a dialog; the /demo page shows the same booker inline.
// The calendar sits behind a "Pick a time" cover until the required details are filled in. The details go to
// /api/lead (Lightfield, plus an email to team@ when mail is set up) as soon as the visitor moves into the calendar,
// or when they close the dialog or leave the page with the details filled in. Google sends the invite and Meet link.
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

  // wires one booker (the dialog's or the /demo page's); returns what the dialog code needs
  function wire(el, where) {
    const form = el.querySelector('.bk-form');
    const cal = el.querySelector('[data-bk-cal]');
    const gate = el.querySelector('[data-bk-gate]');
    const card = el.querySelector('.bk-card');
    let sent = '';
    el.querySelectorAll('[data-bk-tz]').forEach(n => { n.textContent = tzLabel(); });

    const req = () => [...form.querySelectorAll('[required]')];
    const label = i => i.labels[0].firstChild.textContent.trim().toLowerCase();
    const problem = i => {
      const v = i.value.trim();
      if (!v) return i.tagName === 'SELECT' ? 'Choose your specialty' : i.type === 'email' ? 'Enter your work email' : `Enter your ${label(i)}`;
      if (i.type === 'email' && !EMAIL.test(v)) return 'Enter a valid email, like name@practice.com';
      return '';
    };
    const ready = () => req().every(i => !problem(i));
    function fieldErr(input, text) {
      const p = document.getElementById(input.id + '-err');
      if (text) { input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', p.id); p.textContent = text; p.hidden = false; }
      else { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); p.hidden = true; }
    }
    const loadCal = () => { if (!cal.src) cal.src = cal.dataset.src; };
    function sync() {
      const ok = ready();
      card.classList.toggle('bk-ready', ok);
      gate.hidden = ok; gate.tabIndex = ok ? -1 : 0;
      if (ok && !card.dataset.shown) { card.dataset.shown = '1'; if (window.arrowTrack) arrowTrack('demo_calendar_shown', { page: location.pathname, form: where }); }
    }
    // the gate: pressing it shows what is missing
    gate.addEventListener('click', () => {
      let first = null;
      req().forEach(i => { const m = problem(i); fieldErr(i, m); if (m && !first) first = i; });
      if (first) first.focus(); else sync();
    });
    form.addEventListener('input', e => { const f = e.target; if (f.getAttribute('aria-invalid') === 'true' && !problem(f)) fieldErr(f, ''); sync(); });
    form.addEventListener('change', sync);
    form.addEventListener('focusout', e => { const f = e.target; if (f.required && f.value.trim() && problem(f)) fieldErr(f, problem(f)); });
    form.addEventListener('submit', e => { e.preventDefault(); if (ready()) { send(); cal.focus(); } else gate.click(); });

    function send() {
      if (!ready()) return;
      const fd = Object.fromEntries(new FormData(form).entries());
      const key = JSON.stringify(fd);
      if (key === sent) return;
      sent = key;
      const data = { type: 'demo', ...fd, name: `${fd.first || ''} ${fd.last || ''}`.trim(), schedule: 'google', ...(window.ARIYA_ATTR ? ARIYA_ATTR() : {}) };
      // keepalive lets this finish even when the visitor closes the tab right after booking
      fetch('/api/lead', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) })
        .then(r => { if (!r.ok) throw 0; }).catch(() => { sent = ''; });
      if (window.arrowLead) arrowLead(where, data);
    }
    // clicking into the calendar moves focus into Google's frame: that is when the details go in
    window.addEventListener('blur', () => { setTimeout(() => { if (document.activeElement === cal) send(); }, 0); });
    addEventListener('pagehide', send);

    function preset(params) {
      const spec = (params.get('specialty') || '').replace(/[^a-z-]/g, '');
      const sel = form.querySelector('[data-bk-spec]');
      if (spec && !sel.value) { const o = sel.querySelector(`option[value="${spec}"]`); if (o) o.selected = true; }
      sync();
    }
    sync();
    const api = { el, form, loadCal, send, preset };
    all.push(api);
    return api;
  }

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
    dlg.preset(params || new URLSearchParams());
    dlg.loadCal();
    if (window.arrowTrack) arrowTrack('demo_dialog_opened', { page: location.pathname });
    opener = document.activeElement;
    root.hidden = false;
    [...document.body.children].forEach(n => { if (n !== root && n.tagName !== 'SCRIPT' && n.tagName !== 'TEMPLATE') { n.dataset.bkInert = n.inert ? 'keep' : ''; n.inert = true; } });
    document.documentElement.classList.add('bk-lock');
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('in')));
    // keyboards and pointers start typing at once; touch lands on the title so the on-screen keyboard stays down
    const first = matchMedia('(pointer: fine)').matches ? root.querySelector('#bk-first') : root.querySelector('#bk-title');
    first.focus({ preventScroll: true });
  }
  function close() {
    if (!root || root.hidden) return;
    dlg.send();
    root.classList.remove('in');
    document.querySelectorAll('[data-bk-inert]').forEach(n => { if (n.dataset.bkInert !== 'keep') n.inert = false; delete n.dataset.bkInert; });
    document.documentElement.classList.remove('bk-lock');
    const finish = () => { root.hidden = true; };
    if (reduce.matches) finish(); else setTimeout(finish, 240);
    if (opener && opener.focus) opener.focus({ preventScroll: true });
  }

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
      page.el.querySelector('#bkp-first').focus({ preventScroll: true });
    } else open(u.searchParams);
  });
  window.ARROW_BOOK = { open, close };
  // arriving at any page with #book opens it too (handy for ads and emails)
  if (location.hash === '#book' && !page) open(new URLSearchParams(location.search));
})();
