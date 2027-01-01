// Book-a-demo booker (book.py markup): one small window with Arrow's open demo times. Every link to /demo opens it as a
// dialog; the /demo page shows the same window inline. The times start loading as soon as a pointer or focus reaches a
// "Book a demo" link, so they are there on open. /api/booking gives the open times; the visitor picks a day and time in
// their own time zone, adds name and email, and books, all in this window. Google sends the invite. If the times can't
// load, the window offers Try again, the request form and the team's email. It never sends anyone to Google's own
// appointment page, which ignores the closed dates in api/booking.js.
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
  // { enabled:false } or no answer within 6 s → the window offers the request form instead (unavailable()).
  let slotsP;
  const getSlots = () => slotsP || (slotsP = Promise.race([
    fetch('/api/booking', { headers: { accept: 'application/json' } }).then(r => r.ok ? r.json() : { enabled: false }),
    new Promise(r => setTimeout(() => r({ enabled: false, slow: true }), 6000)),
  ]).catch(() => ({ enabled: false })));
  const vtz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return undefined; } })();
  const fmt = (iso, o) => new Date(iso).toLocaleString('en-US', { timeZone: vtz, ...o });
  const dayKey = iso => fmt(iso, { year: 'numeric', month: '2-digit', day: '2-digit' });
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const track = (ev, p) => { if (window.arrowTrack) arrowTrack(ev, { page: location.pathname, ...p }); };
  // A booked demo is the one conversion ads optimise for: Google Ads ("Demo booked", the only primary goal), a dataLayer event
  // for Tag Manager, and Meta's standard Schedule event, which every Meta campaign optimises for. No personal details are sent.
  const booked = where => { try {
    (window.dataLayer = window.dataLayer || []).push({ event: 'demo_booked', lead_form: where });
    if (window.gtag) gtag('event', 'conversion', { send_to: 'AW-18636973277/KrJbCLDXns0dEN3J5rZF', value: 1.0, currency: 'USD' });
    if (window.arrowMeta) arrowMeta('track', 'Schedule', { content_name: 'demo_booked' }, { eventID: 'demo_booked-' + Date.now().toString(36) });
  } catch {} };
  const gcalLink = (s, e, meet) => 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('Arrow demo')
    + '&dates=' + [s, e].map(x => new Date(x).toISOString().replace(/[-:]|\.\d{3}/g, '')).join('/') + '&details=' + encodeURIComponent(meet ? 'Google Meet: ' + meet : 'Arrow demo');
  // details a visitor typed before (this browser only), so a second visit is one tap after the time
  const MEMO = 'arrow-demo-details', KEEP = ['name', 'email', 'practice', 'phone', 'current', 'source'];
  const recall = () => { try { return JSON.parse(localStorage.getItem(MEMO)) || {}; } catch { return {}; } };
  const remember = v => { try { localStorage.setItem(MEMO, JSON.stringify(Object.fromEntries(KEEP.map(k => [k, (v[k] || '').trim()])))); } catch {} };
  // the practice, guessed from a work email's domain (lakesidederm.com) to fill the practice field ahead
  const FREE = /^(gmail|googlemail|yahoo|ymail|hotmail|outlook|live|msn|icloud|me|mac|aol|proton|protonmail|pm|gmx|zoho|mail|comcast|verizon|att|sbcglobal|bellsouth|cox|charter)\./i;
  const domainOf = e => { const d = (e.split('@')[1] || '').trim().toLowerCase(); return d && !FREE.test(d) ? d : ''; };
  const SOURCES = ["Google search", "ChatGPT or another AI assistant", "A colleague or referral", "LinkedIn", "A conference or event", "A podcast or newsletter", "An ad", "Other"];
  const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // wires one booker (the dialog's or the /demo page's); returns what the dialog code needs
  const FORM = 'https://runonarrow.com/demo/request';
  function wire(el, where) {
    const load = el.querySelector('[data-bk-load]');
    const nat = el.querySelector('[data-bk-native]');
    const alt = el.querySelector('[data-bk-alt]');
    const pre = { spec: '', slot: '', email: '' };
    el.querySelectorAll('[data-bk-tz]').forEach(n => { n.textContent = tzLabel(); });
    // no open times to show (the API is down, slow or empty): say so, and give the visitor another way to reach us
    const unavailable = () => {
      load.hidden = true; nat.hidden = false;
      track('demo_calendar_failed', { form: where });
      nat.innerHTML = `<h3 class="bkn-h" tabindex="-1">We couldn\u2019t load our open times</h3>
<p class="bkn-none">You can send us a few times that suit you with our short form, and we\u2019ll confirm one by email within one business day. You can also write to <a href="mailto:team@runonarrow.com">team@runonarrow.com</a>.</p>
<p class="bkn-nacts"><a class="bkn-book" href="${FORM}">Request a demo</a><button type="button" class="bkn-backb" data-retry>Try again</button></p>`;
      alt.innerHTML = '';
    };

    // --- Arrow's picker: step 1 pick a time (month calendar + that day's times), step 2 a short details form ---
    const steps = el.querySelector('[data-bk-steps]'), stepl = el.querySelector('[data-bk-stepl]');
    let st = null; // { byDay: Map(dayKey → slots), keys, month: 'YYYY-MM', day, pick, f: saved form values, guests, more }
    const ymd = k => { const [m, d, y] = k.split('/'); return `${y}-${m}-${d}`; }; // dayKey is MM/DD/YYYY
    const stepUI = (n, title) => {
      steps.hidden = !n; if (n) { stepl.textContent = `Step ${n} of 2`; steps.dataset.step = n; }
      return `<h3 class="bkn-h" tabindex="-1">${esc(title)}</h3>`;
    };
    const focusH = () => { const h = nat.querySelector('.bkn-h, .bkn-done'); if (h) h.focus({ preventScroll: true }); nat.scrollTop = 0; };
    const foot = html => { alt.innerHTML = html; };
    // step 2 opens with the cursor in the first empty field (or on Book when everything is remembered)
    const focusForm = () => { nat.scrollTop = 0; const f = nat.querySelector('form'); if (!f) return;
      if (where !== 'book_dialog') { const r = el.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) el.scrollIntoView({ block: r.top < 0 || r.height > innerHeight ? 'start' : 'end', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
      const n = !f.name.value.trim() ? f.name : !EMAIL.test(f.email.value.trim()) ? f.email : !f.practice.value.trim() ? f.practice : !f.current.value.trim() ? f.current : alt.querySelector('.bkn-book');
      if (n) n.focus({ preventScroll: true }); };

    function native(d) {
      const byDay = new Map();
      d.slots.forEach(s => { const k = ymd(dayKey(s.start)); if (!byDay.has(k)) byDay.set(k, []); byDay.get(k).push(s); });
      const keys = [...byDay.keys()].sort();
      st = { byDay, keys, day: keys[0], month: keys[0].slice(0, 7), pick: null, f: st ? st.f : recall(), guests: st ? st.guests : false, more: st ? st.more : false };
      if (pre.slot) { const k = keys.find(k => byDay.get(k).some(s => s.start === pre.slot)); if (k) { st.day = k; st.month = k.slice(0, 7); st.pick = byDay.get(k).find(s => s.start === pre.slot); } }
      load.hidden = true; nat.hidden = false;
      track('demo_calendar_shown', { form: where, picker: 'arrow', slots: d.slots.length });
      st.pick ? details() : pickTime();
    }

    function monthGrid() {
      const [y, m] = st.month.split('-').map(Number);
      const first = new Date(Date.UTC(y, m - 1, 1)), days = new Date(Date.UTC(y, m, 0)).getUTCDate(), lead = first.getUTCDay();
      const today = ymd(dayKey(new Date().toISOString()));
      const months = [...new Set(st.keys.map(k => k.slice(0, 7)))];
      const mi = months.indexOf(st.month);
      let cells = '';
      for (let i = 0; i < lead; i++) cells += '<span></span>';
      for (let d = 1; d <= days; d++) {
        const k = `${st.month}-${String(d).padStart(2, '0')}`, open = st.byDay.has(k);
        const cls = ['bkn-d', open && 'open', k === st.day && 'sel', k === today && 'today'].filter(Boolean).join(' ');
        cells += open
          ? `<button type="button" class="${cls}" data-day="${k}" aria-pressed="${k === st.day}" aria-label="${esc(new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' }))}, ${st.byDay.get(k).length} open times">${d}</button>`
          : `<span class="${cls}" aria-hidden="true">${d}</span>`;
      }
      const label = first.toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', year: 'numeric' });
      return `<div class="bkn-cal"><div class="bkn-mh"><b aria-live="polite">${esc(label)}</b>
<button type="button" class="bkn-nav" data-month="-1" aria-label="Previous month"${mi > 0 ? '' : ' disabled'}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12 5l-5 5 5 5"/></svg></button>
<button type="button" class="bkn-nav" data-month="1" aria-label="Next month"${mi < months.length - 1 ? '' : ' disabled'}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 5l5 5-5 5"/></svg></button></div>
<div class="bkn-wk" aria-hidden="true"><span>Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span></div>
<div class="bkn-grid">${cells}</div></div>`;
    }
    function timesCol() {
      const list = st.byDay.get(st.day) || [];
      const [y, m, d] = st.day.split('-').map(Number);
      return `<div class="bkn-tcol"><div class="bkn-th"><b>${esc(new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' }))}</b><span>${list.length} time${list.length === 1 ? '' : 's'}</span></div>
<div class="bkn-times">${list.map(s => `<button type="button" class="bkn-time${st.pick && st.pick.start === s.start ? ' sel' : ''}" data-start="${esc(s.start)}">${esc(fmt(s.start, { hour: 'numeric', minute: '2-digit' }))}</button>`).join('')}</div></div>`;
    }
    function pickTime(msg) {
      nat.innerHTML = stepUI(1, 'Pick a time') + (msg ? `<p class="bkn-err" role="alert">${esc(msg)}</p>` : '')
        + `<div class="bkn-pick">${monthGrid()}${timesCol()}</div>`;
      foot(`<p class="bk-tzl">Times are in your time zone, ${esc(tzLabel())}.</p>`);
    }
    function details(msg) {
      const s = st.pick, v = k => esc(st.f[k] || (k === 'email' ? pre.email : '') || '');
      // name, work email, practice and today's systems are asked for; phone, source and notes sit behind Add details
      const more = st.more || ['phone', 'source', 'message'].some(k => st.f[k]);
      nat.innerHTML = stepUI(2, 'Tell us about your practice')
        + `<p class="bkn-when"><span>${esc(fmt(s.start, { weekday: 'long', month: 'long', day: 'numeric' }))} \u00b7 ${esc(fmt(s.start, { hour: 'numeric', minute: '2-digit' }))} \u2013 ${esc(fmt(s.end, { hour: 'numeric', minute: '2-digit' }))}</span><button type="button" class="bkn-chg" data-back>Change</button></p>
<form class="bkn-form" id="${el.id || where}-f" novalidate><input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
<div class="bkn-row"><label class="bkn-f"><span>Full name</span><input name="name" autocomplete="name" required enterkeyhint="next" value="${v('name')}"></label>
<label class="bkn-f"><span>Work email</span><input name="email" type="email" inputmode="email" autocomplete="email" spellcheck="false" required enterkeyhint="next" value="${v('email')}"></label></div>
<div class="bkn-row"><label class="bkn-f"><span>Practice or surgery center</span><input name="practice" autocomplete="organization" required enterkeyhint="next" placeholder="Midtown Orthopedics, or midtownortho.com" value="${v('practice')}"></label>
<label class="bkn-f"><span>Systems you use today</span><input name="current" required enterkeyhint="go" placeholder="Your EMR and ASC software, like ModMed or SIS" value="${v('current')}"></label></div>
<div class="bkn-guests"${st.guests ? '' : ' hidden'}><label class="bkn-f"><span>Guests <i>(their work emails, we\u2019ll invite them too)</i></span><textarea name="guests" rows="2" inputmode="email" spellcheck="false" placeholder="sam@practice.com, alex@practice.com">${v('guests')}</textarea></label></div>
<div class="bkn-more"${more ? '' : ' hidden'}>
<div class="bkn-row"><label class="bkn-f"><span>Phone <i>(optional)</i></span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" value="${v('phone')}"></label>
<label class="bkn-f"><span>How did you hear about us? <i>(optional)</i></span><select name="source">${['', ...SOURCES].map(o => `<option${o === (st.f.source || '') ? ' selected' : ''} value="${esc(o)}">${esc(o || 'Choose one')}</option>`).join('')}</select></label></div>
<label class="bkn-f"><span>Anything else we should know? <i>(optional)</i></span><input name="message" value="${v('message')}"></label></div>
<div class="bkn-opts"><button type="button" class="bkn-addg" data-guests${st.guests ? ' hidden' : ''}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 9.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2.5 16.5c.6-2.8 2.8-4.5 5.5-4.5s4.9 1.7 5.5 4.5M15.5 7v5M13 9.5h5"/></svg>Add guests</button>
<button type="button" class="bkn-addg" data-more${more ? ' hidden' : ''}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12"/></svg>Add details</button></div>
<p class="bkn-err" role="alert"${msg ? '' : ' hidden'}>${esc(msg || '')}</p></form>`;
      foot(`<p class="bkn-legal">By booking you agree to our <a href="/privacy">Privacy Policy</a>.</p><span class="bkn-acts"><button type="button" class="bkn-backb" data-back>Back</button><button type="submit" form="${el.id || where}-f" class="bkn-book">Book demo<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg></button></span>`);
    }
    function done(r, name, guests) {
      steps.hidden = true;
      nat.innerHTML = `<div class="bkn-done" tabindex="-1"><span class="bkn-ok">${CHECK}</span><h3>You\u2019re booked${name ? ', ' + esc(name.split(/\s+/)[0]) : ''}.</h3>
<p><b>${esc(fmt(r.start, { weekday: 'long', month: 'long', day: 'numeric' }))}</b> at ${esc(fmt(r.start, { hour: 'numeric', minute: '2-digit' }))}</p>
<p>The invite with the Google Meet link is on its way to your inbox${guests && guests.length ? `, and to ${guests.length === 1 ? esc(guests[0]) : guests.length + ' guests'}` : ''}.</p>
<a class="bkn-add" href="${esc(gcalLink(r.start, r.end, r.meet))}" target="_blank" rel="noopener">Add to Google Calendar</a>
<ol class="bkn-next"><li><b>Before the call</b> we look at your practice so the walkthrough uses your specialty and workflows.</li><li><b>On the call</b> you see Arrow run your day, and ask anything.</li><li><b>After</b>, if it fits, we plan your migration and go-live date together.</li></ol></div>`;
      foot('');
      focusH();
    }
    const save = () => { const f = nat.querySelector('form'); if (f) st.f = Object.fromEntries(new FormData(f).entries()); };
    nat.addEventListener('click', e => {
      if (e.target.closest('[data-retry]')) { nat.hidden = true; load.hidden = false; slotsP = null; started = false; loadCal(); return; }
      const mo = e.target.closest('[data-month]');
      if (mo) { const months = [...new Set(st.keys.map(k => k.slice(0, 7)))]; st.month = months[months.indexOf(st.month) + +mo.dataset.month] || st.month;
        st.day = st.keys.find(k => k.startsWith(st.month)) || st.day; pickTime(); nat.querySelector(`[data-month="${mo.dataset.month}"]`).focus(); return; }
      const d = e.target.closest('[data-day]');
      if (d) { st.day = d.dataset.day; pickTime(); const b = nat.querySelector('.bkn-time'); if (b) b.focus(); return; }
      const t = e.target.closest('[data-start]');
      if (t) { st.pick = st.byDay.get(st.day).find(s => s.start === t.dataset.start); track('demo_time_clicked', { form: where }); details(); focusForm(); return; }
      if (e.target.closest('[data-more]')) { st.more = true; nat.querySelector('.bkn-more').hidden = false; e.target.closest('[data-more]').hidden = true; nat.querySelector('input[name=phone]').focus(); track('demo_details_opened', { form: where }); return; }
      if (e.target.closest('[data-guests]')) { st.guests = true; nat.querySelector('.bkn-guests').hidden = false; e.target.closest('[data-guests]').hidden = true; nat.querySelector('textarea[name=guests]').focus(); track('demo_guests_opened', { form: where }); }
    });
    el.addEventListener('click', e => { if (e.target.closest('[data-back]') && st && st.pick) { save(); st.pick = null; pickTime(); focusH(); } });
    nat.addEventListener('focusout', e => {
      if (e.target.name !== 'email') return; const f = e.target.form, d = domainOf(e.target.value);
      if (f && d && !f.practice.value.trim()) { f.practice.value = d; f.practice.dataset.guess = d; }
    });
    // the practice guessed from the email is selected when the visitor taps into it, so typing the real name replaces it
    nat.addEventListener('focusin', e => {
      const i = e.target; if (i.name !== 'practice' || !i.dataset.guess || i.value !== i.dataset.guess) return;
      setTimeout(() => { try { i.setSelectionRange(0, i.value.length); } catch {} }, 0);
    });
    nat.addEventListener('submit', async e => {
      e.preventDefault();
      const f = e.target, btn = alt.querySelector('.bkn-book'), err = f.querySelector('.bkn-err');
      const v = Object.fromEntries(new FormData(f).entries());
      const say = (m, field) => { err.textContent = m; err.hidden = false; if (field) { f[field].setAttribute('aria-invalid', 'true'); f[field].focus(); } };
      f.querySelectorAll('[aria-invalid]').forEach(n => n.removeAttribute('aria-invalid'));
      if (!v.name.trim()) return say('Add your name.', 'name');
      if (!EMAIL.test(v.email.trim())) return say('Enter a valid email, like name@practice.com.', 'email');
      if (!v.practice.trim()) return say('Add your practice\u2019s name or website.', 'practice');
      if (!v.current.trim()) return say('Add the EMR and billing systems you use today.', 'current');
      const bad = (v.guests || '').split(/[\s,;]+/).filter(x => x && !EMAIL.test(x));
      if (bad.length) return say(`Check this guest email: ${bad[0]}`, 'guests');
      st.f = v; remember(v); btn.disabled = true; btn.firstChild.textContent = 'Booking\u2026'; err.hidden = true;
      const body = { ...(window.ARIYA_ATTR ? ARIYA_ATTR() : {}), ...v, specialty: pre.spec, start: st.pick.start, tz: vtz };
      let r = {};
      try { r = await (await fetch('/api/booking', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json(); } catch {}
      if (r.ok) {
        booked(where);
        // Dec 17: the booking also carries the ad that brought the visitor and which button they clicked, so the demo-booking
        // rate can be read by landing page, and the person's PostHog profile is tied to the email they booked with.
        const at = window.ARIYA_ATTR ? ARIYA_ATTR() : {};
        track('demo_booked', { form: where, cta: where === 'book_dialog' ? via : 'demo_page', guests: (r.guests || []).length, phone: !!v.phone, source: v.source || '',
          landing: at.landing || undefined, utm_source: at.utm_source || undefined, utm_medium: at.utm_medium || undefined, utm_campaign: at.utm_campaign || undefined,
          utm_content: at.utm_content || undefined, utm_term: at.utm_term || undefined, gclid: at.gclid ? true : undefined, fbclid: at.fbclid ? true : undefined });
        try { if (window.posthog && posthog.identify && v.email) posthog.identify(v.email.trim().toLowerCase(), { email: v.email.trim(), name: v.name || undefined, practice: v.practice || undefined, lead_utm_source: at.utm_source || undefined, lead_utm_campaign: at.utm_campaign || undefined, lead_utm_content: at.utm_content || undefined, lead_landing: at.landing || undefined }); } catch {}
        done(r, v.name.trim(), r.guests); return;
      }
      btn.disabled = false; btn.firstChild.textContent = 'Book demo';
      if (r.error === 'taken') {
        const gone = st.pick.start; slotsP = null; const d = await getSlots();
        if (d.slots) d.slots = d.slots.filter(x => x.start !== gone); // the edge may still list it for a minute
        if (d.enabled && d.slots && d.slots.length) { native(d); st.pick = null; pickTime('That time was just taken. Pick another one, your details are saved.'); focusH(); return; }
      }
      if (r.error === 'email') return say('Enter a valid email, like name@practice.com.', 'email');
      say('We couldn\u2019t book that just now. Try again in a moment.');
      foot(`<p class="bkn-legal">Still stuck? <a href="${FORM}">Request a time with our short form</a>.</p><span class="bkn-acts"><button type="button" class="bkn-backb" data-back>Back</button><button type="submit" form="${el.id || where}-f" class="bkn-book">Book demo<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg></button></span>`);
    });

    let started = false;
    const loadCal = () => {
      if (started) return; started = true;
      getSlots().then(d => (d && d.enabled && d.slots && d.slots.length ? native(d) : unavailable()));
    };
    function preset(params) {
      pre.spec = (params.get('specialty') || '').replace(/[^a-z-]/g, '');
      pre.email = (params.get('email') || '').slice(0, 120);
      const slot = params.get('slot') || '';
      if (slot && slot !== pre.slot) {
        pre.slot = slot;
        if (st) { const k = st.keys.find(k => st.byDay.get(k).some(s => s.start === slot)); if (k) { st.day = k; st.month = k.slice(0, 7); st.pick = st.byDay.get(k).find(s => s.start === slot); details(); focusForm(); } }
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
  // Which "Book a demo" was clicked, for the demo-booking rate by CTA (Dec 17): header, phone bar, hero, a booking row, close band.
  let via = 'link';
  const ctaOf = a => { const r = a.closest('[data-cta]'); return r ? r.dataset.cta : a.closest('.mcta') ? 'phone_bar' : a.closest('header') ? 'header'
    : a.closest('.sx-hero,.vx-hero,.rx-hero,.lp-hero') ? 'hero' : a.closest('.lp-close') ? 'close_band' : 'link'; };
  function open(params) {
    if (!tpl) return;
    if (!root) build();
    if (!root.hidden && root.classList.contains('in')) return;
    dlg.loadCal();
    dlg.preset(params || new URLSearchParams());
    if (window.arrowTrack) arrowTrack('demo_dialog_opened', { page: location.pathname, cta: via });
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

  // warm up: build the dialog and start loading the open times when a pointer or focus reaches a /demo link,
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
    via = ctaOf(a);
    if (page) {
      page.preset(u.searchParams);
      page.el.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
      page.el.querySelector('#bkp-title').focus({ preventScroll: true });
    } else open(u.searchParams);
  });
  window.ARROW_BOOK = { open, close };
  // fetch the open times as soon as the page is idle, so they are on screen the moment the window opens
  const idle = window.requestIdleCallback || (f => setTimeout(f, 1200));
  if (page || document.querySelector('a[href*="/demo"]')) idle(() => getSlots(), { timeout: 2500 });
  // arriving at any page with #book opens it too (handy for ads and emails)
  if (location.hash === '#book' && !page) open(new URLSearchParams(location.search));
})();
