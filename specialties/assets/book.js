// Book-a-demo dialog. Every link to /demo opens it (the /demo page stays as the no-JavaScript fallback).
// Step 1: details, posted to /api/lead like the /demo page form (Lightfield + an email to team@).
// Step 2: Arrow's Google Calendar booking page, embedded, to pick a time; Google sends the invite and Meet link.
// "Call me instead" skips step 2 and ends on a confirmation.
(() => {
  const tpl = document.getElementById('bk-tpl');
  if (!tpl) return;
  const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let root, form, opener, done = false;

  const tzLabel = () => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      const city = (tz.split('/').pop() || '').replace(/_/g, ' ');
      const abbr = new Date().toLocaleTimeString('en-US', { timeZoneName: 'short' }).split(' ').pop();
      return city ? `${city} time (${abbr})` : `Your local time (${abbr})`;
    } catch { return 'Your local time'; }
  };

  function build() {
    root = tpl.content.firstElementChild.cloneNode(true);
    document.body.append(root);
    form = root.querySelector('.bk-form');
    root.querySelectorAll('[data-bk-tz]').forEach(n => { n.textContent = tzLabel(); });
    const cb = root.querySelector('[data-bk-callback]');
    cb.addEventListener('change', () => { root.querySelector('[data-bk-golabel]').textContent = goLabel(); });

    root.addEventListener('click', e => { if (e.target.closest('[data-bk-close]')) close(); });
    root.addEventListener('keydown', onKey);
    form.addEventListener('input', e => { const f = e.target; if (f.getAttribute('aria-invalid') === 'true') fieldErr(f, ''); });
    form.addEventListener('submit', onSubmit);
  }

  function fieldErr(input, text) {
    const p = document.getElementById(input.id + '-err');
    if (text) { input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', p.id); p.textContent = text; p.hidden = false; }
    else { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); p.hidden = true; }
  }
  const goLabel = () => root.querySelector('[data-bk-callback]').checked ? 'Request a call' : 'Next: pick a time';
  const pane = n => root.querySelectorAll('[data-bk-pane]').forEach(p => { p.hidden = p.dataset.bkPane !== String(n); });

  const focusables = () => [...root.querySelectorAll('a[href],button,input,select,textarea,[tabindex]:not([tabindex="-1"])')]
    .filter(n => !n.disabled && n.tabIndex >= 0 && !n.classList.contains('hp') && n.offsetParent !== null);
  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    const f = focusables(); if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || !root.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function reset() {
    form.reset(); done = false;
    pane(1); root.querySelector('.bk-card').classList.remove('bk-wide');
    root.querySelector('[data-bk-legal]').hidden = false; root.querySelector('[data-bk-go]').hidden = false; root.querySelector('[data-bk-donebtn]').hidden = true;
    const go = root.querySelector('[data-bk-go]'); go.disabled = false; root.querySelector('[data-bk-golabel]').textContent = goLabel();
    root.querySelector('[data-bk-senderr]').hidden = true;
    form.querySelectorAll('[aria-invalid]').forEach(i => fieldErr(i, ''));
  }

  function open(params) {
    if (!root) build();
    if (!root.hidden && root.classList.contains('in')) return;
    if (done) reset();
    params = params || new URLSearchParams();
    if (window.arrowTrack) arrowTrack('demo_dialog_opened', { page: location.pathname });
    const spec = (params.get('specialty') || '').replace(/[^a-z-]/g, '');
    if (spec) { const o = root.querySelector(`#bk-spec option[value="${spec}"]`); if (o) o.selected = true; }
    if (params.has('callback')) { const cb = root.querySelector('[data-bk-callback]'); cb.checked = true; cb.dispatchEvent(new Event('change')); }
    opener = document.activeElement;
    root.hidden = false;
    [...document.body.children].forEach(n => { if (n !== root && n.tagName !== 'SCRIPT' && n.tagName !== 'TEMPLATE') { n.dataset.bkInert = n.inert ? 'keep' : ''; n.inert = true; } });
    document.documentElement.classList.add('bk-lock');
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('in')));
    // keyboards and pointers start typing at once; touch lands on the title so the on-screen keyboard stays down
    const first = matchMedia('(pointer: fine)').matches ? root.querySelector('#bk-name') : root.querySelector('#bk-title');
    first.focus({ preventScroll: true });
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

  async function onSubmit(e) {
    e.preventDefault();
    const send = root.querySelector('[data-bk-senderr]'); send.hidden = true;
    let firstBad = null;
    form.querySelectorAll('[required]').forEach(i => {
      const v = i.value.trim();
      const msg = !v ? (i.type === 'email' ? 'Enter your work email' : `Enter your ${i.labels[0].firstChild.textContent.toLowerCase()}`)
        : i.type === 'email' && !EMAIL.test(v) ? 'Enter a valid email, like name@practice.com' : '';
      fieldErr(i, msg); if (msg && !firstBad) firstBad = i;
    });
    const callback = root.querySelector('[data-bk-callback]').checked;
    if (firstBad) { firstBad.focus(); return; }
    const data = { type: 'demo', ...Object.fromEntries(new FormData(form).entries()), schedule: callback ? '' : 'google', ...(window.ARIYA_ATTR ? ARIYA_ATTR() : {}) };
    const go = root.querySelector('[data-bk-go]'), label = root.querySelector('[data-bk-golabel]');
    go.disabled = true; label.textContent = 'Sending…';
    try { const r = await fetch('/api/lead', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) }); if (!r.ok) throw 0; }
    catch { go.disabled = false; label.textContent = goLabel(); send.textContent = 'That didn’t go through. Try again, or email team@runonarrow.com.'; send.hidden = false; return; }
    done = true;
    if (window.arrowLead) arrowLead('book_dialog', { ...data, callback });
    root.querySelector('[data-bk-legal]').hidden = true; go.hidden = true;
    root.querySelector('[data-bk-donebtn]').hidden = false;
    let next;
    if (callback) {
      pane(3); next = root.querySelector('[data-bk-pane="3"]');
      next.querySelector('[data-bk-who]').textContent = data.email;
    } else {
      // the calendar loads only now, so visitors who never get this far don't load Google's page
      const cal = root.querySelector('[data-bk-cal]'); if (!cal.src) cal.src = cal.dataset.src;
      pane(2); root.querySelector('.bk-card').classList.add('bk-wide'); next = root.querySelector('[data-bk-pane="2"]');
      if (window.arrowTrack) arrowTrack('demo_calendar_shown', { page: location.pathname });
    }
    next.querySelector('.bk-h').focus();
  }

  // every "Book a demo" link on the site: plain clicks open the dialog; new-tab clicks still go to /demo
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href]'); if (!a || a.target === '_blank' || (root && root.contains(a))) return;
    let u; try { u = new URL(a.href, location.href); } catch { return; }
    if (u.origin !== location.origin || u.pathname.replace(/\/$/, '') !== '/demo') return;
    e.preventDefault();
    open(u.searchParams);
  });
  window.ARROW_BOOK = { open, close };
  // arriving at any page with #book opens it too (handy for ads and emails)
  if (location.hash === '#book') open(new URLSearchParams(location.search));
})();
