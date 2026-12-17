// Book-a-demo booker (book.py markup): one small window with Arrow's Google Calendar booking page, live from the
// first moment. Every link to /demo opens it as a dialog; the /demo page shows the same window inline. The calendar
// starts loading as soon as a pointer or focus reaches a "Book a demo" link, so the open times are there on open.
// The visitor clicks a time; Google's short form takes name and email and sends the invite and Meet link.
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
    const cal = el.querySelector('[data-bk-cal]');
    const load = el.querySelector('[data-bk-load]');
    el.querySelectorAll('[data-bk-tz]').forEach(n => { n.textContent = tzLabel(); });
    cal.addEventListener('load', () => {
      if (!cal.src) return;
      load.hidden = true; cal.classList.add('on');
      if (!cal.dataset.shown) { cal.dataset.shown = '1'; if (window.arrowTrack) arrowTrack('demo_calendar_shown', { page: location.pathname, form: where }); }
    });
    // clicking into the calendar moves focus into Google's frame: count it as the visitor engaging with the times
    window.addEventListener('blur', () => { setTimeout(() => {
      if (document.activeElement === cal && !cal.dataset.used) { cal.dataset.used = '1'; if (window.arrowTrack) arrowTrack('demo_calendar_used', { page: location.pathname, form: where }); }
    }, 0); });
    const loadCal = () => { if (!cal.src) cal.src = cal.dataset.src; };
    const api = { el, loadCal, preset() {} };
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
    dlg.preset(params || new URLSearchParams());
    dlg.loadCal();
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
    if (page || !tpl || (root && dlg.el.querySelector('[data-bk-cal]').src)) return;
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
