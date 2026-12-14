// Book-a-demo dialog. Every link to /demo opens it (the /demo page stays as the no-JavaScript fallback).
// One step: details plus a time, posted to /api/lead like the /demo page form.
(() => {
  const tpl = document.getElementById('bk-tpl');
  if (!tpl) return;
  const TIMES = ['9:00 am', '9:30 am', '10:30 am', '11:00 am', '1:00 pm', '2:30 pm', '3:00 pm', '4:00 pm', '4:30 pm'];
  const NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let root, form, opener, done = false, pickDay = '', pickTime = '';

  const tzLabel = () => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      const city = (tz.split('/').pop() || '').replace(/_/g, ' ');
      const abbr = new Date().toLocaleTimeString('en-US', { timeZoneName: 'short' }).split(' ').pop();
      return city ? `${city} time (${abbr})` : `Your local time (${abbr})`;
    } catch { return 'Your local time'; }
  };
  const longDay = d => d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  function build() {
    root = tpl.content.firstElementChild.cloneNode(true);
    document.body.append(root);
    form = root.querySelector('.bk-form');
    root.querySelectorAll('[data-bk-tz]').forEach(n => { n.textContent = tzLabel(); });
    // the next eight weekdays, starting tomorrow
    const days = root.querySelector('[data-bk-days]'), slots = root.querySelector('[data-bk-slots]');
    const out = []; const d0 = new Date();
    for (let k = 1; out.length < 8; k++) { const d = new Date(d0); d.setDate(d0.getDate() + k); if (d.getDay() % 6) out.push(d); }
    pickDay = longDay(out[0]);
    days.innerHTML = out.map((d, k) => `<button type="button" class="bk-day" aria-pressed="${k === 0}" data-d="${longDay(d)}" aria-label="${longDay(d)}">${NAMES[d.getDay()]}<b>${d.getDate()}</b></button>`).join('');
    slots.innerHTML = TIMES.map(t => `<button type="button" class="bk-slot" aria-pressed="false">${t}</button>`).join('');
    days.addEventListener('click', e => { const b = e.target.closest('.bk-day'); if (!b) return; days.querySelectorAll('.bk-day').forEach(x => x.setAttribute('aria-pressed', x === b)); pickDay = b.dataset.d; });
    slots.addEventListener('click', e => { const b = e.target.closest('.bk-slot'); if (!b) return; slots.querySelectorAll('.bk-slot').forEach(x => x.setAttribute('aria-pressed', x === b)); pickTime = b.textContent; timeErr(''); });
    const cb = root.querySelector('[data-bk-callback]'), fs = root.querySelector('[data-bk-when-fs]');
    cb.addEventListener('change', () => { fs.classList.toggle('off', cb.checked); fs.disabled = cb.checked; if (cb.checked) timeErr(''); });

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
  function timeErr(text) { const p = root.querySelector('[data-bk-timeerr]'); p.textContent = text; p.hidden = !text; }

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
    form.reset(); done = false; pickTime = '';
    root.querySelectorAll('.bk-slot').forEach(x => x.setAttribute('aria-pressed', 'false'));
    root.querySelector('[data-bk-when-fs]').classList.remove('off'); root.querySelector('[data-bk-when-fs]').disabled = false;
    root.querySelector('[data-bk-pane="1"]').hidden = false; root.querySelector('[data-bk-pane="2"]').hidden = true;
    root.querySelector('[data-bk-legal]').hidden = false; root.querySelector('[data-bk-go]').hidden = false; root.querySelector('[data-bk-donebtn]').hidden = true;
    const go = root.querySelector('[data-bk-go]'); go.disabled = false; root.querySelector('[data-bk-golabel]').textContent = 'Book my demo';
    root.querySelector('[data-bk-senderr]').hidden = true; timeErr('');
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
    if (!callback && !pickTime) { timeErr('Pick a time, or choose "Call me instead".'); if (!firstBad) firstBad = root.querySelector('.bk-slot'); }
    if (firstBad) { firstBad.focus(); return; }
    const data = { type: 'demo', ...Object.fromEntries(new FormData(form).entries()), day: callback ? '' : pickDay, time: callback ? '' : pickTime, ...(window.ARIYA_ATTR ? ARIYA_ATTR() : {}) };
    const go = root.querySelector('[data-bk-go]'), label = root.querySelector('[data-bk-golabel]');
    go.disabled = true; label.textContent = 'Sending…';
    try { const r = await fetch('/api/lead', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) }); if (!r.ok) throw 0; }
    catch { go.disabled = false; label.textContent = 'Book my demo'; send.textContent = 'That didn’t go through. Try again, or email hello@runonarrow.com.'; send.hidden = false; return; }
    done = true;
    if (window.arrowLead) arrowLead('book_dialog', { ...data, callback });
    root.querySelector('[data-bk-pane="1"]').hidden = true;
    const ok = root.querySelector('[data-bk-pane="2"]'); ok.hidden = false;
    ok.querySelector('[data-bk-who]').textContent = data.email;
    ok.querySelector('[data-bk-when]').textContent = callback ? 'a time to call you' : `${pickDay} at ${pickTime}`;
    root.querySelector('[data-bk-legal]').hidden = true; go.hidden = true;
    root.querySelector('[data-bk-donebtn]').hidden = false;
    ok.querySelector('.bk-h').focus();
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
