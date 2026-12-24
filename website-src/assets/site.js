// Lead attribution: where the visitor came from, sent with every form. Kept 90 days on this device so a visitor who
// clicks an ad and books later is still credited. A new ad or campaign link (UTMs or a click id) replaces the old one;
// a plain visit never overwrites it.
(() => {
  try {
    const q = new URLSearchParams(location.search), k = 'ariya_attr', DAY = 864e5;
    const keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid'];
    const tagged = keys.some(x => q.get(x));
    let old = null; try { old = JSON.parse(localStorage.getItem(k) || sessionStorage.getItem(k) || 'null'); } catch {}
    if (old && old.at && Date.now() - old.at > 90 * DAY) old = null;
    if (!old || tagged) {
      const a = { at: Date.now(), landing: location.pathname, referrer: document.referrer.slice(0, 200) };
      keys.forEach(x => { a[x] = (q.get(x) || '').slice(0, 200); });
      localStorage.setItem(k, JSON.stringify(a));
    }
  } catch {}
})();
window.ARIYA_ATTR = () => { let a = {}; try { a = JSON.parse(localStorage.getItem('ariya_attr') || '{}'); delete a.at; } catch {} let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch {} return { ...a, page: location.pathname, tz }; };
// Analytics (PostHog, loaded by /api/ph). arrowTrack queues events until PostHog is ready; arrowLead marks a form
// that went through, in PostHog and in Google Tag Manager's dataLayer (demo_requested, trial_signup_submitted), and ties the visitor's earlier visits to the email they gave. Only these fields are sent.
// arrowMeta queues Meta Pixel calls until the Pixel (also loaded by /api/ph, only when it is configured) is ready.
window.arrowMeta = (...a) => { try { if (window.fbq) fbq(...a); else if (window.__fbqq !== null) (window.__fbqq = window.__fbqq || []).push(a); } catch {} };
window.arrowTrack = (ev, props) => { try { const ph = window.posthog; if (ph && ph.capture) ph.capture(ev, props); else (window.__phq = window.__phq || []).push([ev, props]); } catch {} };
window.arrowLead = (form, d) => {
  try { if (d.email && window.posthog && posthog.identify) posthog.identify(d.email.trim().toLowerCase(), { email: d.email.trim(), name: d.name || undefined, practice: d.practice || undefined, lead_utm_source: d.utm_source || undefined, lead_utm_campaign: d.utm_campaign || undefined, lead_utm_content: d.utm_content || undefined, lead_click_id: d.gclid ? 'gclid' : d.fbclid ? 'fbclid' : undefined }); } catch {}
  const ev = d.type === 'trial' ? 'trial_signup_submitted' : 'demo_requested';
  // The same moment for Google: the Google Ads conversion (tag in gtag.py) and a dataLayer event for Tag Manager
  // (GTM-MXV5BMX2). No personal details. Google Ads counts one conversion per ad click, so repeats don't inflate it.
  try {
    (window.dataLayer = window.dataLayer || []).push({ event: ev, lead_form: form });
    // Google Ads (Dec 18, Yaniv: "my conversion event across all ads needs to be demo booked"): the demo conversion fires
    // only when a demo is actually booked (book.js), never for a demo request. A trial sign-up still reports to its own
    // action, kept as a secondary (observe-only) goal in Google Ads so bidding ignores it.
    if (window.gtag && d.type === 'trial') gtag('event', 'conversion', { send_to: 'AW-18636973277/k5CpCLPXns0dEN3J5rZF', value: 1.0, currency: 'USD' });
    // Meta: a demo request is a Lead, a trial sign-up is CompleteRegistration. No form fields are sent.
    arrowMeta('track', d.type === 'trial' ? 'CompleteRegistration' : 'Lead', { content_name: ev }, { eventID: ev + '-' + Date.now().toString(36) });
  } catch {}
  arrowTrack(ev, { form, specialty: d.specialty || undefined, providers: d.providers || undefined, current_software: d.current || undefined, callback: d.callback ? true : undefined, site: d.site || undefined, utm_source: d.utm_source || undefined, utm_medium: d.utm_medium || undefined, utm_campaign: d.utm_campaign || undefined, utm_content: d.utm_content || undefined, utm_term: d.utm_term || undefined, fbclid: d.fbclid || undefined, gclid: d.gclid || undefined, landing: d.landing || undefined });
};
// Play buttons: the product tour film, sample calls and walkthrough players.
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-pt-play],[data-hv-play],.cs-play,.ac-play,.player button,.hf-pp');
  if (!b) return;
  const kind = b.matches('[data-pt-play],[data-hv-play]') ? 'product_tour' : b.matches('.cs-play,.ac-play') ? 'sample_call' : b.matches('.hf-pp') ? 'hero_film' : 'walkthrough';
  const label = (b.getAttribute('data-lbl') || b.getAttribute('aria-label') || b.textContent || '').trim().slice(0, 120);
  if (/^(pause|resume)/i.test(label)) return;
  arrowTrack('media_played', { kind, label });
}, true);
const alertBox = (form, text) => { let p = form.querySelector('.form-err'); if (!p) { p = document.createElement('p'); p.className = 'form-err small'; p.setAttribute('role', 'alert'); p.style.color = 'var(--bad)'; form.append(p); } p.textContent = text; };
{
  // mega menus
  const hdr = document.querySelector('.hdr');
  const btns = [...document.querySelectorAll('[data-mega]')];
  const closeAll = () => btns.forEach(b => { b.dataset.hov = ''; b.setAttribute('aria-expanded', 'false'); document.getElementById(b.dataset.mega).classList.remove('open'); });
  // desktop: each small panel sits centred under its own button, kept inside the window
  const openOne = b => {
    const m = document.getElementById(b.dataset.mega);
    b.setAttribute('aria-expanded', 'true'); m.classList.add('open');
    if (m.classList.contains('nv') && matchMedia('(min-width:740px)').matches && hdr) {
      const r = b.getBoundingClientRect(), h = hdr.getBoundingClientRect(), w = m.offsetWidth;
      const x = Math.max(16, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 16));
      m.style.left = (x - h.left) + 'px';
    } else m.style.left = '';
  };
  btns.forEach(b => {
    b.addEventListener('click', e => {
      e.stopPropagation();
      // a hover already opened it: the click that follows keeps it open instead of toggling it shut
      if (b.dataset.hov === '1') { b.dataset.hov = ''; return; }
      const open = b.getAttribute('aria-expanded') === 'true';
      closeAll();
      if (!open) openOne(b);
    });
    if (matchMedia('(hover:hover) and (min-width:740px)').matches) {
      b.addEventListener('mouseenter', () => { closeAll(); b.dataset.hov = '1'; openOne(b); });
    }
  });
  document.querySelectorAll('.mega').forEach(m => m.addEventListener('click', e => e.stopPropagation()));
  // keep a menu open while someone is typing in its search box
  if (hdr) hdr.addEventListener('mouseleave', () => { if (matchMedia('(min-width:740px)').matches && !(document.activeElement && document.activeElement.closest('.mega input'))) closeAll(); });
  // Solutions search: typing hides the nine tiles and lists every specialty that matches; Enter opens the first
  document.querySelectorAll('[data-nvs]').forEach(p => {
    const i = p.querySelector('input'), nine = p.querySelector('.nv-9:not(.nv-r)'), r = p.querySelector('.nv-r'), none = p.querySelector('.nv-0');
    const all = [...r.querySelectorAll('a')];
    const run = () => {
      const q = i.value.trim().toLowerCase(), words = q.split(/\s+/).filter(Boolean);
      let n = 0;
      all.forEach(a => { const hit = words.length && n < 9 && words.every(w => a.dataset.q.includes(w)); a.hidden = !hit; a.classList.remove('on'); if (hit) n++; });
      const first = all.find(a => !a.hidden); if (first) first.classList.add('on');
      nine.hidden = !!q; r.hidden = !q || !n; none.hidden = !q || !!n;
    };
    i.addEventListener('input', run);
    i.addEventListener('keydown', e => { if (e.key === 'Enter') { const a = all.find(x => !x.hidden); if (a) { e.preventDefault(); location.href = a.href; } } });
  });
  document.addEventListener('click', closeAll);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeAll(); if (hdr && hdr.classList.contains('mopen')) { closeMenu(); burger.focus(); } } });
  const burger = document.querySelector('.burger');
  // on small screens each mega menu sits inline under its button; on desktop it floats from the header
  const mq = matchMedia('(max-width:739px)');
  const place = () => btns.forEach(b => { const m = document.getElementById(b.dataset.mega); if (mq.matches) b.after(m); else hdr.appendChild(m); });
  const closeMenu = () => { hdr.classList.remove('mopen'); document.body.classList.remove('menu-open'); if (burger) burger.setAttribute('aria-expanded', 'false'); closeAll(); };
  // phones: Log in and Book a demo sit at the end of the open menu, and a tap on the dimmed page closes it
  const nav = hdr && hdr.querySelector('.nav'), cta = hdr && hdr.querySelector('.hdr-cta');
  if (nav && cta) {
    const end = document.createElement('div'); end.className = 'nav-end';
    cta.querySelectorAll('a').forEach(a => end.appendChild(a.cloneNode(true)));
    nav.appendChild(end);
    hdr.addEventListener('click', e => { if (e.target === hdr && hdr.classList.contains('mopen')) closeMenu(); });
  }
  if (hdr) { place(); mq.addEventListener('change', () => { place(); closeMenu(); }); }
  if (burger) burger.addEventListener('click', e => {
    e.stopPropagation();
    const o = hdr.classList.toggle('mopen');
    burger.setAttribute('aria-expanded', o);
    document.body.classList.toggle('menu-open', o);
    if (!o) closeAll();
  });
  if (hdr) hdr.querySelectorAll('.nav a, .hdr-cta a').forEach(a => a.addEventListener('click', closeMenu));

  // walkthrough players
  document.querySelectorAll('.player').forEach(p => {
    const scenes = [...p.querySelectorAll('.scene')], cap = p.querySelector('.pcap'), bar = p.querySelector('.ptrack i'), btn = p.querySelector('.pbar button');
    let i = 0, t = 0, timer = null; const dur = 4200, step = 60;
    const show = k => { scenes.forEach((s, j) => s.classList.toggle('on', j === k)); cap.textContent = scenes[k].dataset.cap; };
    const tick = () => { t += step; bar.style.width = ((i + t / dur) / scenes.length * 100) + '%'; if (t >= dur) { t = 0; i = (i + 1) % scenes.length; show(i); } };
    const play = () => { timer = setInterval(tick, step); btn.classList.add('playing'); btn.setAttribute('aria-label', 'Pause walkthrough'); };
    const pause = () => { clearInterval(timer); timer = null; btn.classList.remove('playing'); btn.setAttribute('aria-label', 'Play walkthrough'); };
    btn.addEventListener('click', () => timer ? pause() : play());
    show(0);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce) {
      const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting && !timer && !p.dataset.stopped) play(); else if (!en.isIntersecting && timer) pause(); }), { threshold: .4 });
      io.observe(p);
      btn.addEventListener('click', () => { p.dataset.stopped = timer ? '' : '1'; });
    }
  });

  const tf = document.getElementById('trial-form');
  if (tf) tf.addEventListener('submit', async e => {
    e.preventDefault();
    const data = { type: 'trial', ...Object.fromEntries(new FormData(tf).entries()), ...ARIYA_ATTR() };
    const btn = tf.querySelector('[type=submit]'); btn.disabled = true;
    try { const r = await fetch('/api/lead', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) }); if (!r.ok) throw 0; }
    catch { btn.disabled = false; alertBox(tf, 'Something went wrong. Please check your email and try again.'); return; }
    arrowLead('trial_page', data);
    tf.hidden = true; const ok = document.getElementById('trial-ok'); ok.hidden = false; ok.querySelector('[data-who]').textContent = data.email || ''; ok.setAttribute('tabindex', '-1'); ok.focus();
  });
  // pricing estimator
  const est = document.getElementById('est');
  if (est) {
    const pv = document.getElementById('prov'), pl = document.getElementById('planpick'), out = document.getElementById('estout'), pvo = document.getElementById('provout');
    const calc = () => { const n = +pv.value, p = +pl.value; pvo.textContent = n + (n === 1 ? ' provider' : ' providers'); out.textContent = '$' + (n * p).toLocaleString() + '/mo'; };
    pv.addEventListener('input', calc); pl.addEventListener('change', calc); calc();
  }
}

// ROI calculator
(() => {
  const root = document.querySelector('.roi');
  if (!root) return;
  const $ = id => document.getElementById(id), num = id => Math.max(0, +$(id).value || 0);
  const money = n => (n < 0 ? '-$' : '$') + Math.round(Math.abs(n)).toLocaleString();
  const calc = () => {
    let tools = 0;
    root.querySelectorAll('.roi-tool').forEach(t => { if (t.querySelector('[data-cost]').checked) tools += +t.querySelector('input[type=number]').value || 0; });
    tools *= 12;
    const provH = num('r-prov') * num('r-chart') * 48 * Math.min(100, num('r-chartcut')) / 100;
    const staffH = num('r-staff') * num('r-rekey') * 48 * Math.min(100, num('r-rekeycut')) / 100;
    const prov = provH * num('r-provrate'), staff = staffH * num('r-staffrate');
    const ariya = num('r-prov') * +$('r-plan').value * 12;
    $('o-tools').textContent = money(tools); $('o-prov').textContent = money(prov); $('o-staff').textContent = money(staff);
    $('o-ariya').textContent = '-' + money(ariya); $('o-net').textContent = money(tools + prov + staff - ariya);
    $('o-hours').textContent = Math.round(provH + staffH).toLocaleString();
  };
  root.addEventListener('input', calc); root.addEventListener('change', calc); calc();
})();
{
  // use-case carousel: pill tabs that slide sideways and swap the panel below
  document.querySelectorAll('[data-uc]').forEach(root => {
    const tabs = [...root.querySelectorAll('.uc-tab')], strip = root.querySelector('.uc-tabs');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let timer = null, touched = false;
    const show = (i, focus) => {
      tabs.forEach((t, j) => {
        const on = i === j;
        t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
      const t = tabs[i];
      strip.scrollTo({ left: t.offsetLeft - (strip.clientWidth - t.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
      if (focus) t.focus({ preventScroll: true });
    };
    const stop = () => { touched = true; clearInterval(timer); };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => { stop(); show(i); });
      t.addEventListener('keydown', e => {
        const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (k) { e.preventDefault(); stop(); show((i + k + tabs.length) % tabs.length, true); }
        if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); stop(); show(e.key === 'Home' ? 0 : tabs.length - 1, true); }
      });
    });
    root.addEventListener('pointerenter', () => clearInterval(timer));
    root.addEventListener('pointerleave', () => { if (!touched && !reduce) start(); });
    root.addEventListener('focusin', stop);
    const cur = () => tabs.findIndex(t => t.getAttribute('aria-selected') === 'true');
    const start = () => { clearInterval(timer); timer = setInterval(() => { if (!document.hidden) show((cur() + 1) % tabs.length); }, 6000); };
    if (!reduce && 'IntersectionObserver' in window) {
      new IntersectionObserver(([en]) => { if (touched) return; en.isIntersecting ? start() : clearInterval(timer); }, { threshold: .35 }).observe(root);
    }
    requestAnimationFrame(() => show(Math.max(0, cur())));
  });
}
{
  // platform layers: click a layer (or scroll past it on desktop) to swap the product screen
  // product layers: click a row to show its screen; rows advance on their own while on screen until someone picks one
  document.querySelectorAll('[data-stack]').forEach(root => {
    const items = [...root.querySelectorAll('.stk-i')], shots = [...root.querySelectorAll('.stk-s')];
    const RMs = matchMedia('(prefers-reduced-motion: reduce)').matches, D = 7000;
    let cur = 0, t = null, auto = !RMs, vis = false;
    const pick = (i, run) => {
      items.forEach((it, k) => { const on = k === i; it.classList.toggle('on', on); it.classList.remove('run');
        it.querySelector('button').setAttribute('aria-expanded', on); it.querySelector('.stk-p').hidden = !on; });
      shots.forEach((s, k) => { s.classList.toggle('on', k === i); s.setAttribute('aria-hidden', k !== i); });
      cur = i; clearTimeout(t);
      if (run && auto && vis) { void items[i].offsetWidth; items[i].classList.add('run'); t = setTimeout(() => pick((cur + 1) % items.length, true), D); }
    };
    root.style.setProperty('--stk-d', D / 1000 + 's');
    items.forEach((it, i) => it.querySelector('button').addEventListener('click', () => { auto = false; pick(i, false); }));
    new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis) pick(cur, true); else { clearTimeout(t); items[cur].classList.remove('run'); } }, { threshold: .35 }).observe(root);
    // sticky scroll version (home): the page scroll picks the layer, no timer
    const sec = root.closest('.stk-scroll');
    if (sec && !RMs) {
      const wideS = matchMedia('(min-width:901px)');
      const onScroll = () => {
        if (!wideS.matches) return;
        auto = false;
        const r = sec.getBoundingClientRect(), span = r.height - innerHeight;
        const p = Math.min(.999, Math.max(0, -r.top / span));
        const i = Math.floor(p * items.length);
        if (i !== cur) pick(i, false);
      };
      addEventListener('scroll', onScroll, { passive: true }); onScroll();
      items.forEach((it, i) => it.querySelector('button').addEventListener('click', () => {
        if (!wideS.matches) return; const r = sec.getBoundingClientRect();
        scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * (i + .5) / items.length, behavior: 'smooth' }); }));
    }
  });
  document.querySelectorAll('[data-layers]').forEach(root => {
    const items = [...root.querySelectorAll('.lay-i')], screens = [...root.querySelectorAll('.lay-s')];
    let cur = 0;
    const show = i => {
      if (i === cur) return; cur = i;
      items.forEach((it, j) => { const on = i === j; it.classList.toggle('on', on); it.querySelector('button').setAttribute('aria-expanded', on); it.querySelector('.lay-p').hidden = !on; });
      screens.forEach((s, j) => { s.classList.toggle('on', i === j); s.setAttribute('aria-hidden', i !== j); });
    };
    const wide = matchMedia('(min-width:901px)');
    const stage = root.querySelector('.lay-r'), home = stage.parentNode;
    // on phones and iPads the product screen sits right under the open layer
    const place = () => { if (wide.matches) { if (stage.parentNode !== home) home.appendChild(stage); } else items[cur].appendChild(stage); };
    items.forEach((it, i) => it.querySelector('button').addEventListener('click', () => { show(i); place(); }));
    wide.addEventListener('change', place); place();
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => { if (!wide.matches) return; es.forEach(e => { if (e.isIntersecting) show(items.indexOf(e.target)); }); }, { rootMargin: '-48% 0px -48% 0px' });
      items.forEach(it => io.observe(it));
    }
  });
}

// Header turns white once the page scrolls; channel rail arrows.
(() => {
  const h = document.querySelector('.hdr');
  // white once the page moves (scrollY > 8, instant); dark while a [data-nav-dark] section, or the dark finale, spans the bar's bottom edge
  if (h) {
    const darks = [...document.querySelectorAll('[data-nav-dark]')]; let q = 0;
    const f = () => { q = 0; h.classList.toggle('scrolled', scrollY > 8);
      const nb = h.getBoundingClientRect().bottom - 1;
      h.classList.toggle('nav-dark', document.body.classList.contains('is-dark') || darks.some(d => { const r = d.getBoundingClientRect(); return r.top <= nb + 3 && nb < r.bottom; })); };
    f(); addEventListener('scroll', () => { if (!q) q = requestAnimationFrame(f); }, { passive: true });
  }
  document.querySelectorAll('[data-rail]').forEach(w => {
    const r = w.querySelector('.ch-rail'), step = () => Math.min(r.clientWidth * .8, 640);
    w.querySelector('.l')?.addEventListener('click', () => r.scrollBy({ left: -step(), behavior: 'smooth' }));
    w.querySelector('.r')?.addEventListener('click', () => r.scrollBy({ left: step(), behavior: 'smooth' }));
  });
})();

// The "D" chip on the hero button is a real shortcut: press D to book a demo.
addEventListener('keydown', e => {
  if (e.key !== 'd' && e.key !== 'D' || e.metaKey || e.ctrlKey || e.altKey) return;
  if (!document.querySelector('.kchip') || e.target.closest('input,textarea,select,[contenteditable]')) return;
  if (window.ARROW_BOOK) { e.preventDefault(); ARROW_BOOK.open(); } else location.href = '/demo';
});

// Hero demo video: respect reduced motion (show the poster frame instead of the loop).
(() => {
  const v = document.querySelector('.hd-vid');
  if (!v) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { v.removeAttribute('autoplay'); v.pause(); }
})();
{
  // role tabs on the home page: auto-advance while in view until someone picks a role
  document.querySelectorAll('[data-roles]').forEach(root => {
    const tabs = [...root.querySelectorAll('.rl-tab')];
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let cur = 0, timer = null, touched = false;
    tabs.forEach(t => { const b = document.createElement('i'); b.className = 'rl-prog'; b.setAttribute('aria-hidden', 'true'); t.appendChild(b); });
    const show = (i, focus) => { cur = i; tabs.forEach((t, j) => {
      const on = i === j; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      if (on && focus) t.focus();
    }); };
    const stop = () => { touched = true; clearInterval(timer); root.classList.remove('auto'); };
    const start = () => { if (touched || reduce) return; clearInterval(timer); root.classList.add('auto'); timer = setInterval(() => { if (!document.hidden) show((cur + 1) % tabs.length); }, 6000); };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => { stop(); show(i); });
      t.addEventListener('keydown', e => {
        const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (k) { e.preventDefault(); stop(); show((i + k + tabs.length) % tabs.length, true); }
      });
    });
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { e.isIntersecting ? start() : (clearInterval(timer), root.classList.remove('auto')); }, { threshold: .4 }).observe(root);
  });
  // sticky mobile call to action, shown once the hero is out of view
  const m = document.querySelector('.mcta'), h = document.querySelector('main section');
  if (m && h && 'IntersectionObserver' in window) new IntersectionObserver(([e]) => m.classList.toggle('on', !e.isIntersecting)).observe(h);
}
{
  // 15 tools collapse into one Arrow window: loops while in view until someone uses the toggle
  document.querySelectorAll('[data-collapse]').forEach(root => {
    const bs = [...root.querySelectorAll('.cl-b')];
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const set = one => { root.classList.toggle('one', one); bs.forEach(b => b.setAttribute('aria-pressed', String((b.dataset.s === '1') === one))); };
    let touched = false, t = null;
    const loop = () => { clearTimeout(t); if (touched) return;
      t = setTimeout(() => { set(true); t = setTimeout(() => { if (!touched) { set(false); loop(); } }, 6500); }, +(root.dataset.wait || 2200)); };
    const stop = () => { touched = true; clearTimeout(t); };
    bs.forEach(b => b.addEventListener('click', () => { stop(); set(b.dataset.s === '1'); }));
    root.querySelector('.cl-win').addEventListener('click', () => { stop(); set(!root.classList.contains('one')); });
    if (reduce) { set(true); return; }
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { if (e.isIntersecting) loop(); else clearTimeout(t); }, { threshold: .5 }).observe(root.querySelector('.cl-stage'));
  });
}
{
  // feature explorer: auto-advances while in view until someone picks a feature
  document.querySelectorAll('[data-explore]').forEach(root => {
    const items = [...root.querySelectorAll('.ex-i')], scr = [...root.querySelectorAll('.ex-s')];
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let cur = 0, timer = null, touched = false;
    const show = i => { cur = i; items.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j))); const sh = items[i].dataset.shot; scr.forEach(s => s.classList.toggle('on', s.dataset.shot === sh)); };
    const restart = () => { root.classList.remove('auto'); void root.offsetWidth; root.classList.add('auto'); };
    const start = () => { if (touched || reduce) return; clearInterval(timer); restart(); timer = setInterval(() => { if (!document.hidden) { show((cur + 1) % items.length); restart(); } }, 5000); };
    items.forEach((b, i) => b.addEventListener('click', () => { touched = true; clearInterval(timer); root.classList.remove('auto'); show(i); }));
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { e.isIntersecting ? start() : (clearInterval(timer), root.classList.remove('auto')); }, { threshold: .4 }).observe(root);
  });
}

// feature grid: hovering a feature or a tile lights up its group
document.querySelectorAll('[data-pgrid]').forEach(g => {
  g.addEventListener('pointerover', e => { const el = e.target.closest('[data-cat]'); if (el) g.dataset.hl = el.dataset.cat; });
  g.addEventListener('pointerleave', () => { delete g.dataset.hl; });
  g.addEventListener('focusin', e => { const el = e.target.closest('[data-cat]'); if (el) g.dataset.hl = el.dataset.cat; });
  g.addEventListener('focusout', () => { delete g.dataset.hl; });
});

// headlines split into words (kept static)
(() => {
  const els = document.querySelectorAll('[data-words]');
  els.forEach(e => e.classList.add('in')); // shown as-is: no blur-in on scroll
})();

// scroll sequence: one product scene turns into the next as the page scrolls
document.querySelectorAll('[data-seq]').forEach(root => {
  const mq = matchMedia('(max-width: 900px), (prefers-reduced-motion: reduce)');
  const scenes = [...root.querySelectorAll('.sq-s')], dots = [...root.querySelectorAll('.sq-dots i')], n = scenes.length;
  const tf = [ // how each scene's art arrives and leaves: [rotateX, rotateY, rotateZ, translateY px, scale]
    [0, 0, 0, 0, 1], [0, 0, 0, 0, 1], [24, -10, 4, 60, .92], [20, 12, -4, 60, .92]];
  let raf = 0, last = -1;
  const lerp = (a, b, t) => a + (b - a) * t;
  const frame = () => {
    raf = 0;
    if (mq.matches) { scenes.forEach(s => { s.style.opacity = ''; s.classList.add('on'); s.querySelector('.sq-t').classList.add('in'); }); return; }
    const r = root.getBoundingClientRect(), total = root.offsetHeight - innerHeight;
    const p = Math.min(Math.max(-r.top / total, 0), 1) * (n - 1 + .6);
    const cur = Math.min(n - 1, Math.round(p - .1));
    scenes.forEach((s, i) => {
      const d = p - i; // <0 coming, 0..1 here, >1 leaving
      let op = 1, k = 0;
      if (d < -.5) op = 0; else if (d < 0) { op = (d + .5) / .5; k = -d * 2; } else if (d > .6 && i < n - 1) { op = Math.max(0, 1 - (d - .6) / .35); k = -(d - .6) * 2; }
      s.style.opacity = op.toFixed(3);
      s.classList.toggle('on', op > .5);
      const a = s.querySelector('.sq-art'), t = tf[i] || tf[0], m = Math.min(Math.abs(k), 1), sign = k < 0 ? -1 : 1;
      const settle = d >= 0 && d <= .6 ? Math.max(0, 1 - d / .45) : 0; // tilted scenes flatten as they settle
      const rx = lerp(0, t[0], Math.max(m, settle)), ry = lerp(0, t[1], Math.max(m, settle)), rz = lerp(0, t[2], Math.max(m, settle));
      const ty = (k > 0 ? 80 : k < 0 ? -60 : 0) * m + lerp(0, t[3], settle), sc = lerp(1, k ? .9 : t[4], Math.max(m, settle));
      a.style.transform = `translateY(${ty.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
      if (op > .4) s.querySelector('.sq-t').classList.add('in'); else if (op < .05) s.querySelector('.sq-t').classList.remove('in');
      const card = s.querySelector('.sq-card'); if (card) { const cp = Math.min(Math.max(d + .3, 0), 1); card.style.setProperty('--cx', `${lerp(160, 30, cp).toFixed(0)}px`); card.style.setProperty('--cy', `${lerp(-80, 0, cp).toFixed(0)}px`); }
    });
    if (cur !== last) { dots.forEach((d, i) => d.classList.toggle('on', i === cur)); last = cur; }
  };
  const q = () => { if (!raf) raf = requestAnimationFrame(frame); };
  addEventListener('scroll', q, { passive: true }); addEventListener('resize', q); mq.addEventListener?.('change', q); frame();
});

// agents scene: result cards arrive one by one when it comes into view
document.querySelectorAll('[data-agents]').forEach(el => {
  if (!('IntersectionObserver' in window)) { el.classList.add('in'); return; }
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add('in'); io.disconnect(); } }, { threshold: .2 });
  io.observe(el);
});

// agents scene, staged like a real session: recording timer, drafting, then cards
// flip from "working" to ready and a person confirms two of them
document.querySelectorAll('[data-agents]').forEach(el => {
  const st = el.querySelector('.ag-st'); const cards = [...el.querySelectorAll('.ag-c')];
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !st) return;
  cards.forEach(c => c.classList.add('wk'));
  let started = false;
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting || started) return; started = true; io.disconnect();
    let t = 232; const tick = () => { st.innerHTML = `<i></i>Recording ${String(t / 60 | 0).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
    tick(); const iv = setInterval(() => { t++; tick(); if (t >= 248) { clearInterval(iv); st.textContent = 'Drafting note…';
      setTimeout(() => { st.textContent = 'Review note';
        cards.forEach((c, i) => setTimeout(() => c.classList.remove('wk'), 250 + i * 260));
        [[0, 'Accepted'], [3, 'Sent']].forEach(([i, lbl], k) => setTimeout(() => {
          const b = cards[i] && cards[i].querySelector('.go'); if (!b) return;
          b.classList.add('pr'); setTimeout(() => { b.classList.remove('pr'); b.classList.add('yes'); b.textContent = lbl + ' ✓'; cards[i].classList.add('done'); }, 180);
        }, 2600 + k * 1300));
      }, 1100); } }, 160);
  }, { threshold: .35 });
  io.observe(el);
});

// ===== v3 home =====
(() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // hero film: an opening beat, then five chapters on a timer; plays only while on screen and can be paused
  document.querySelectorAll('[data-hf]').forEach(hf => {
    const chs = [...hf.querySelectorAll('.hf-ch')], pp = hf.querySelector('.hf-pp');
    const DUR = [1900, 7500, 9500, 7000, 7000, 6500];
    let cur = 0, t = null, vis = false, paused = false;
    const show = i => {
      const prev = chs[cur]; prev.classList.add('out'); prev.classList.remove('on');
      setTimeout(() => prev.classList.remove('out'), 800);
      cur = i; setTimeout(() => chs[i].classList.add('on'), 250);
    };
    const next = () => { clearTimeout(t); if (!vis || paused) return; t = setTimeout(() => { show(cur === chs.length - 1 ? 1 : cur + 1); next(); }, DUR[cur]); };
    if (RM) { chs[0].classList.remove('on'); cur = 2; chs[2].classList.add('on'); if (pp) pp.hidden = true; return; }
    if (pp) pp.addEventListener('click', () => {
      paused = !paused; hf.classList.toggle('paused', paused);
      pp.setAttribute('aria-label', paused ? 'Play the product tour' : 'Pause the product tour');
      if (paused) clearTimeout(t); else next();
    });
    new IntersectionObserver(([e]) => { vis = e.isIntersecting; hf.classList.toggle('play', vis); if (vis) next(); else clearTimeout(t); }, { threshold: .25 }).observe(hf);
  });
  // old way: words light up in reading order as the lead scrolls through; the collage follows
  const scrub = document.querySelector('[data-scrub]');
  const lates = [...document.querySelectorAll('.lp-old .late')];
  const words = scrub ? [...scrub.querySelectorAll('span')] : [];
  // dark finale: from "Why Arrow" to the end
  const dark = document.querySelector('[data-dark]');
  const hero = document.querySelector('.lp-hero');
  const why = document.querySelector('.lp-why');
  const items = why ? [...why.querySelectorAll('.wy-l a')] : [], rows = why ? [...why.querySelectorAll('.wy-r')] : [];
  if (!scrub && !dark && !hero) return;
  let raf = 0;
  const tick = () => {
    raf = 0; const vh = innerHeight;
    if (scrub && !RM) {
      const r = scrub.getBoundingClientRect(), n = words.length;
      const p = Math.min(1, Math.max(0, (vh * .85 - r.top) / (r.height + vh * .35)));
      words.forEach((w, i) => w.style.setProperty('--o', Math.min(1, Math.max(.16, (p * (n + 2) - i) / 2))));
      const l = Math.min(1, Math.max(0, (p - .62) / .38));
      lates.forEach(e => e.style.setProperty('--late', p >= 1 ? 1 : l));
    }
    if (dark) document.body.classList.toggle('is-dark', dark.getBoundingClientRect().top < vh * .3);
    if (hero) document.body.classList.toggle('past-hero', hero.getBoundingClientRect().bottom < vh * .4);
    if (rows.length) {
      let a = 0; rows.forEach((r, i) => { if (r.getBoundingClientRect().top < vh * .45) a = i; });
      items.forEach((it, i) => it.classList.toggle('on', i === a));
      if (innerWidth <= 760) { const on = items[a]; if (on && on.dataset.sc !== '1') { items.forEach(x => x.dataset.sc = ''); on.dataset.sc = '1'; const sp = on.parentElement; if (sp) sp.scrollTo({ left: on.offsetLeft - (sp.clientWidth - on.offsetWidth) / 2 }); } }
    }
  };
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
  addEventListener('resize', () => { if (!raf) raf = requestAnimationFrame(tick); });
  tick();
})();
/* "and open by design": switches turn on one by one when the panel is in view */
(() => {
  const op = document.querySelector('[data-op]');
  if (!op) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) { op.classList.add('in'); return; }
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { op.classList.add('in'); io.disconnect(); } }, { threshold: .45 });
  io.observe(op);
})();
/* chart draw (study P4-A): once, when the chart's top reaches 70% of the viewport; clip-path wipe over 2.4s easeInOutCubic with a glowing pen head on the tip */
(() => {
  const vc = document.querySelector('[data-vc]');
  if (!vc) return;
  const data = vc.querySelector('.vc-data'), pen = vc.querySelector('.vc-pen'), svg = vc.querySelector('svg');
  const pts = vc.dataset.pts.split(' ').map(p => p.split(',').map(Number));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { vc.classList.add('in'); return; }
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const stops = [[43, 79, 176], [91, 123, 240], [169, 193, 255]];
  const col = f => { const s = f < .55 ? 0 : 1, a = stops[s], b = stops[s + 1], t = s ? (f - .55) / .45 : f / .55; return a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(','); };
  const yAt = x => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], t = (x - ax) / (bx - ax), e = t * t * (3 - 2 * t); return ay + (by - ay) * e; } return pts[pts.length - 1][1]; };
  const run = () => {
    const t0 = performance.now(), D = 2400;
    const step = now => {
      const p = Math.min(1, (now - t0) / D), e = ease(p), R = 97 - e * 101;
      data.style.clipPath = `inset(-160px ${R}% -40px -40px)`;
      const x = 1000 * (1 - R / 100), cx = Math.min(976, Math.max(24, x)), w = svg.clientWidth / 1000;
      pen.style.transform = `translate(${cx * w}px, ${yAt(cx) * w}px)`;
      pen.style.setProperty('--c', col((cx - 24) / 952));
      pen.style.opacity = p > .002 && p < .999 ? 1 : 0;
      if (p < 1) requestAnimationFrame(step); else vc.classList.add('in');
    };
    requestAnimationFrame(step);
  };
  const check = () => { if (vc.getBoundingClientRect().top < innerHeight * .7) { removeEventListener('scroll', check); run(); } };
  addEventListener('scroll', check, { passive: true }); check();
})();

// Why: live product visuals (study P4-B). Pill → S-curve beam (.55s) → card opens → working → done → rows rise.
(() => {
  const stages = [...document.querySelectorAll('[data-lv]')].filter(s => s.querySelector('.lv-p'));
  if (!stages.length) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg', EZ = 'cubic-bezier(.45,0,.55,1)';
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const mk = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p.appendChild(e); return e; };
  stages.forEach(st => {
    const svg = st.querySelector('.lv-svg'), pill = st.querySelector('.lv-p'), cards = [...st.querySelectorAll('.lv-c')];
    const bars = [...st.querySelectorAll('.lv-wv i')].map((el, i, a) => ({ el, env: .35 + .65 * Math.sin(Math.PI * (i + .5) / a.length), f: 5 + (i * 7 % 5), p: i * 1.7 }));
    let beams = [], timers = [], running = false, raf = 0, spark;
    const T = (f, ms) => timers.push(setTimeout(f, ms));
    const build = () => {
      const s = st.getBoundingClientRect(), p = pill.getBoundingClientRect(), vert = s.width < 560;
      svg.setAttribute('viewBox', `0 0 ${s.width} ${s.height}`); svg.textContent = '';
      beams = cards.map(c => {
        const r = c.getBoundingClientRect();
        let d;
        if (vert) { const x1 = p.left - s.left + 14, y1 = p.bottom - s.top, x2 = r.left - s.left, y2 = r.top - s.top + Math.min(26, r.height / 2); d = `M${x1},${y1} C${x1},${y2} ${x1},${y2} ${x2},${y2}`; }
        else { const x1 = p.right - s.left, y1 = p.top - s.top + p.height / 2, x2 = r.left - s.left, y2 = r.top - s.top + r.height / 2, m = (x1 + x2) / 2; d = `M${x1},${y1} C${m},${y1} ${m},${y2} ${x2},${y2}`; }
        const g = mk('path', { d, class: 'g' }, svg), b = mk('path', { d, class: 'b' }, svg), len = b.getTotalLength();
        [g, b].forEach(e => { e.style.strokeDasharray = len; e.style.strokeDashoffset = c.classList.contains('o') ? 0 : len; e.style.opacity = c.classList.contains('dn') ? .5 : 1; });
        return { g, b, len };
      });
      spark = mk('g', { class: 'sk' }, svg); mk('circle', { r: 10 }, spark); mk('circle', { r: 4 }, spark);
    };
    const setBeam = (bm, off, op, tr) => [bm.g, bm.b].forEach(e => { e.style.transition = tr ? `stroke-dashoffset .55s ${EZ}, opacity .8s` : 'none'; e.style.strokeDashoffset = off; e.style.opacity = op; });
    const fire = i => {
      const bm = beams[i], c = cards[i];
      setBeam(bm, bm.len, 1, false); bm.b.getBoundingClientRect(); setBeam(bm, 0, 1, true);
      pill.classList.add('pu'); T(() => pill.classList.remove('pu'), 140);
      spark.classList.add('on'); const t0 = performance.now();
      const mv = now => { const k = Math.min(1, (now - t0) / 550), pt = bm.b.getPointAtLength(bm.len * ease(k)); spark.setAttribute('transform', `translate(${pt.x},${pt.y})`); if (k < 1) requestAnimationFrame(mv); else T(() => spark.classList.remove('on'), 300); };
      requestAnimationFrame(mv);
      T(() => c.classList.add('o'), 500);
      T(() => { c.classList.add('dn'); setBeam(bm, 0, .5, true); }, 1250);
      T(() => c.classList.add('rw'), 1700);
    };
    const reset = () => { cards.forEach(c => c.classList.remove('o', 'dn', 'rw')); beams.forEach(bm => setBeam(bm, bm.len, 1, false)); };
    const final = () => { cards.forEach(c => c.classList.add('o', 'dn', 'rw')); beams.forEach(bm => setBeam(bm, 0, .5, false)); };
    const cycle = () => {
      reset(); let t = 350;
      cards.forEach((_, i) => { T(() => fire(i), t); t += 2300; });
      T(() => st.classList.add('fade'), t + 3600);
      T(() => { st.classList.remove('fade'); if (running) cycle(); }, t + 4050);
    };
    const wave = now => { const t = now / 1000; bars.forEach(b => { b.el.style.transform = `scaleY(${Math.max(.12, b.env * (.6 + .4 * Math.sin(t * b.f + b.p)))})`; }); if (running) raf = requestAnimationFrame(wave); };
    const start = () => { if (running) return; running = true; build(); cycle(); if (bars.length) raf = requestAnimationFrame(wave); };
    const stop = () => { running = false; timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(raf); st.classList.remove('fade'); reset(); };
    build();
    if (reduce) { final(); bars.forEach(b => { b.el.style.transform = `scaleY(${Math.max(.12, b.env * .8)})`; }); addEventListener('resize', () => { build(); }); return; }
    new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? start() : stop()), { threshold: .3 }).observe(st);
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(build, 150); });
  });
})();

// Pricing calculator card: clinician stepper, live total and line item.
(() => {
  const c = document.getElementById('calc');
  if (!c) return;
  const price = +c.dataset.price, fmt = v => '$' + v.toLocaleString('en-US');
  let k = 1;
  const calc = () => {
    c.querySelector('#pc-n').textContent = k;
    c.querySelector('#pc-tot').textContent = c.querySelector('#pc-sub').textContent = fmt(k * price);
    c.querySelector('#pc-line').textContent = `${fmt(price)} × ${k} clinician${k === 1 ? '' : 's'}`;
    const pl = c.querySelector('#pc-plan'); if (pl) pl.textContent = k <= 5 ? 'Independent' : 'Multi-site';
  };
  c.querySelectorAll('.pc-step button').forEach(b => b.addEventListener('click', () => { k = Math.min(50, Math.max(1, k + +b.dataset.d)); calc(); }));
  calc();
  // Tap-to-open info tip (works on touch, unlike hover tooltips). Escape closes it.
  const ib = c.querySelector('.pc-i'), tip = ib && document.getElementById(ib.getAttribute('aria-controls'));
  if (ib && tip) {
    const set = o => { ib.setAttribute('aria-expanded', o); tip.hidden = !o; };
    ib.addEventListener('click', () => set(tip.hidden));
    ib.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
  }
})();

// /demo?callback=1 (from "Prefer a call?" on the home page) ticks "Call me back instead"
(() => { const cb = document.getElementById('b-callback'); if (cb && new URLSearchParams(location.search).has('callback')) { cb.checked = true; cb.dispatchEvent(new Event('change', { bubbles: true })); } })();

// Home hero: the inset blue panel opens to full width as you scroll into the product windows
(() => {
  const p = document.querySelector('.hx-panel'); if (!p) return;
  const mq = matchMedia('(min-width: 761px) and (prefers-reduced-motion: no-preference)');
  let raf = 0;
  const set = () => {
    raf = 0; if (!mq.matches) return;
    const t = Math.min(1, Math.max(0, scrollY / Math.max(240, innerHeight * 0.45)));
    const e = 1 - Math.pow(1 - t, 3);
    const inset = Math.max(16, (innerWidth - 1520) / 2 + 16);
    p.style.setProperty('--hx-i', (inset * (1 - e)).toFixed(1) + 'px');
    p.style.setProperty('--hx-r', (28 * (1 - e)).toFixed(1) + 'px');
    p.style.setProperty('--hx-s', (0.94 + 0.06 * e).toFixed(4));
  };
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(set); }, { passive: true });
  addEventListener('resize', set); set();
})();
// manifesto: each beat's statement lights up word by word as it crosses the viewport, then its paragraph fades in
(() => {
  const beats = [...document.querySelectorAll('[data-mf]')];
  if (!beats.length) return;
  const RMf = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const all = () => beats.forEach(b => { b.querySelectorAll('.mf-s span').forEach(w => w.style.setProperty('--o', 1)); b.style.setProperty('--pp', 1); });
  if (RMf) return all();
  const parts = beats.map(b => [b, [...b.querySelectorAll('.mf-s span')]]);
  let raf = 0;
  const tick = () => {
    raf = 0; const vh = innerHeight;
    parts.forEach(([b, ws]) => {
      const s = b.querySelector('.mf-s').getBoundingClientRect(), n = ws.length;
      const p = Math.min(1, Math.max(0, (vh * .9 - s.top) / (vh * .5)));
      ws.forEach((w, i) => w.style.setProperty('--o', Math.min(1, Math.max(.14, (p * (n + 2) - i) / 2))));
      b.style.setProperty('--pp', p >= .95 ? 1 : 0);
    });
  };
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
  addEventListener('resize', () => { if (!raf) raf = requestAnimationFrame(tick); });
  tick();
})();

/* home hero zoom: scroll progress through .lz drives --p (window grows from tilted to full size), then cards arrive */
(function(){
  var lz = document.querySelector('[data-lz]'); if (!lz) return;
  var st = lz.querySelector('.lz-pin'), tag = lz.querySelector('.lz-tag'), cards = [].slice.call(lz.querySelectorAll('.lz-card'));
  var mq = matchMedia('(min-width: 901px) and (prefers-reduced-motion: no-preference)');
  var at = cards.map(function(c, i){ return .4 + i * .44 / Math.max(1, cards.length - 1); }), ticking = false, svg = lz.querySelector('.lz-lines'), stage = lz.querySelector('.lz-stage'), NS = 'http://www.w3.org/2000/svg';
  var links = cards.map(function(c){
    var g = document.createElementNS(NS, 'g'), l = document.createElementNS(NS, 'line'), d = document.createElementNS(NS, 'circle'), r = document.createElementNS(NS, 'circle');
    d.setAttribute('r', 4); r.setAttribute('r', 4); r.setAttribute('class', 'r'); g.appendChild(l); g.appendChild(r); g.appendChild(d); if (svg) svg.appendChild(g);
    return {c: c, g: g, l: l, d: d, r: r, to: (c.getAttribute('data-to') || '50,50').split(',').map(Number)};
  });
  function draw(){
    if (!svg) return; var W = stage.offsetWidth, H = stage.offsetHeight;
    links.forEach(function(k){
      var x = k.to[0] / 100 * W, y = k.to[1] / 100 * H, c = k.c, cx = c.offsetLeft, cy = c.offsetTop, cw = c.offsetWidth, ch = c.offsetHeight;
      var ex = x > cx + cw ? cx + cw : (x < cx ? cx : x), ey = Math.min(Math.max(y, cy + 14), cy + ch - 14);
      if (x >= cx && x <= cx + cw) ey = y > cy + ch ? cy + ch : cy;
      k.l.setAttribute('x1', ex); k.l.setAttribute('y1', ey); k.l.setAttribute('x2', x); k.l.setAttribute('y2', y);
      [k.d, k.r].forEach(function(e){ e.setAttribute('cx', x); e.setAttribute('cy', y); });
    });
  }
  function upd(){
    ticking = false;
    if (!mq.matches) { st.style.setProperty('--p', 1); st.style.setProperty('--ph', 1); cards.forEach(function(c){ c.classList.add('on'); }); links.forEach(function(k){ k.g.classList.add('on'); }); draw(); return; }
    var r = lz.getBoundingClientRect(), span = lz.offsetHeight - innerHeight;
    var t = Math.min(1, Math.max(0, (-r.top + innerHeight * .55) / (span + innerHeight * .55)));
    var p = Math.min(1, t / .45), e = 1 - Math.pow(1 - p, 3);
    st.style.setProperty('--p', e.toFixed(4)); st.style.setProperty('--th', (tag.offsetHeight + 40) + 'px');
    st.style.setProperty('--ph', Math.min(1, Math.max(0, (t - .3) / .2)).toFixed(3));
    cards.forEach(function(c, i){ c.classList.toggle('on', t >= at[i]); links[i].g.classList.toggle('on', t >= at[i]); });
    draw();
  }
  function req(){ if (!ticking) { ticking = true; requestAnimationFrame(upd); } }
  addEventListener('scroll', req, {passive: true}); addEventListener('resize', req); upd();
})();

/* everything moves into one system: chips fly into the ring once the stage is on screen */
(function(){
  var ig = document.querySelector('[data-ig]'); if (!ig) return;
  if (!('IntersectionObserver' in window)) { ig.classList.add('on'); return; }
  var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting) { ig.classList.add('on'); io.disconnect(); } }); }, {threshold: .35});
  io.observe(ig.querySelector('.ig-stage'));
})();

/* iPhone and iPad: put the page's sound on the media channel before a sample plays, so recorded voices are heard even
   with the ring/silent switch on silent (Safari 17+). Other browsers don't have navigator.audioSession and skip this. */
function arrowSound(){ try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) {} }

/* A recording that never starts (Dec 10: Safari sat at 0:00 on a sample call, loading forever) gets one fresh try that
   skips the browser's cache; if that doesn't start either, giveUp() lets the call carry on with captions only. The
   element already has the user's tap behind it, so Safari lets it play again from here. live() is false once the
   sample was paused, stopped or switched. */
function arrowWatch(a, from, live, giveUp){
  var tries = 0;
  (function check(){
    setTimeout(function(){
      if (!live() || a.currentTime > from + 0.05) return;
      if (tries++) { a.pause(); giveUp(); return; }
      var u = a.src.replace(/[?&]r=\d+/, '');
      a.src = u + (u.indexOf('?') < 0 ? '?' : '&') + 'r=' + Date.now(); a.load();
      if (from) a.addEventListener('loadedmetadata', function(){ try { a.currentTime = from; } catch (e) {} }, { once: true });
      var p = a.play(); if (p && p.catch) p.catch(function(){});
      check();
    }, 4000);
  })();
}

/* AI receptionist sample call console (calls.py). Pick a call on the left; the transcript plays in the middle, spoken by
   the browser's own voices when sound is on, and "What Anna did" ticks off on the right as the call reaches each step. */
[].forEach.call(document.querySelectorAll('[data-ac]'), function(root){
  var CALLS = JSON.parse(root.querySelector('.ac-data').textContent), ICONS = JSON.parse(root.querySelector('.ac-icons').textContent);
  var items = [].slice.call(root.querySelectorAll('.ac-it')), steps = [].slice.call(root.querySelectorAll('.ac-did li'));
  var q = function(s){ return root.querySelector(s); };
  var tx = q('.ac-tx'), playB = q('.ac-play'), sndB = q('.ac-snd'), pill = q('[data-pill]');
  // Sound starts on when there are recorded voices, even in a browser without its own speech voices.
  var synth = window.speechSynthesis, voices = [], sound = !!synth || CALLS.some(function(c){ return c.mix || c.lines.some(function(l){ return l[4]; }); });
  function loadVoices(){ if (synth) voices = synth.getVoices().filter(function(v){ return /^en[-_]US/i.test(v.lang); }); }
  loadVoices(); if (synth && 'addEventListener' in synth) synth.addEventListener('voiceschanged', loadVoices);
  function pick(prefs, avoid){
    for (var i = 0; i < prefs.length; i++) for (var j = 0; j < voices.length; j++) if (voices[j].name.indexOf(prefs[i]) > -1 && voices[j] !== avoid) return voices[j];
    for (var k = 0; k < voices.length; k++) if (voices[k] !== avoid) return voices[k];
    return null;
  }
  var st = { sel: 0, i: 0, sec: 0, state: 'ready', token: 0, timer: 0, tick: 0, cue: 0, pos: 0, reached: {} };
  function cls(){ root.classList.toggle('live', st.state === 'live' || st.state === 'paused'); root.classList.toggle('paused', st.state === 'paused'); }
  function label(){
    var t = { ready: 'Play call', live: 'Pause', paused: 'Resume', ended: 'Play again' }[st.state];
    playB.querySelector('span').textContent = t; playB.setAttribute('aria-label', t);
    pill.textContent = { ready: 'Ready', live: 'Live', paused: 'Paused', ended: 'Call ended' }[st.state];
    cls();
  }
  function initials(n){ return n.split(' ').slice(0, 2).map(function(w){ return w[0]; }).join(''); }
  function stopAudio(){ st.token++; clearTimeout(st.timer); clearInterval(st.cue); if (synth) synth.cancel(); if (st.audio) { if (st.audio.mix) st.pos = st.audio.currentTime; st.audio.pause(); st.audio = null; } root.classList.remove('talk', 'who-a', 'who-p'); }
  function load(i){
    stopAudio(); clearInterval(st.tick);
    var c = CALLS[i]; st.sel = i; st.i = 0; st.sec = 0; st.pos = 0; st.reached = {}; st.state = 'ready';
    items.forEach(function(b, k){ b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', String(k === i)); });
    q('[data-who]').textContent = c.who; q('.ac-av-l').textContent = initials(c.who);
    q('[data-st]').textContent = 'Incoming call, ' + c.time; q('[data-tm]').textContent = '0:00';
    var sbt = q('[data-sbt]'); if (sbt) sbt.textContent = c.time.split(' ')[0];
    tx.innerHTML = '<li class="ac-hint">Press play to hear Anna take this call.</li>';
    // Only the steps this call actually goes through are listed (Yaniv, Dec 8).
    var used = {}, lastUsed = -1; c.lines.forEach(function(l){ used[l[1]] = 1; if (l[1] > lastUsed) lastUsed = l[1]; });
    steps.forEach(function(li, k){ li.className = used[k] ? (k === lastUsed ? 'lst' : '') : 'off'; });
    root.classList.remove('booked', 'cap-on'); root.removeAttribute('data-cc');
    q('[data-oi]').innerHTML = ICONS[c.icon]; q('[data-ot]').textContent = c.toast; q('[data-od]').textContent = c.result;
    label();
  }
  function mark(s){
    st.reached[s] = 1;
    steps.forEach(function(li, k){ li.classList.toggle('act', k === s); li.classList.toggle('done', k < s && !!st.reached[k]); if (k < s && !st.reached[k]) li.classList.add('skp'); });
  }
  function finish(){
    stopAudio(); clearInterval(st.tick); st.state = 'ended';
    steps.forEach(function(li, k){ li.classList.remove('act'); if (st.reached[k]) li.classList.add('done'); else li.classList.add('skp'); });
    label();
  }
  function say(line, done){
    var tok = st.token, text = line[2], ms = Math.max(1800, text.length * 60);
    var end = function(){ if (tok !== st.token) return; clearTimeout(st.timer); root.classList.remove('talk'); st.timer = setTimeout(done, 380); };
    root.classList.toggle('who-a', line[0] === 'a'); root.classList.toggle('who-p', line[0] === 'p');
    if (line[4] && sound) { // a recorded voice for this line
      // A failed or interrupted play only falls back to the browser's voice if this line is still the one playing:
      // pausing it (another call picked, Pause, Start over) rejects play(), and that must not start it again.
      var a = new Audio(line[4]), fail = function(){ if (tok !== st.token) return; line[4] = ''; say(line, done); };
      st.audio = a; a.onended = end; a.onerror = fail;
      root.classList.add('talk'); a.play().catch(fail);
      var nx = CALLS[st.sel].lines[st.i]; if (nx && nx[4]) { var pre = new Audio(); pre.preload = 'auto'; pre.src = nx[4]; }
      st.timer = setTimeout(end, ms * 3 + 4000); return;
    }
    if (line[0] === 'f' || !sound || !synth || !voices.length) { if (line[0] !== 'f') root.classList.add('talk'); st.timer = setTimeout(end, line[0] === 'f' ? 1300 : ms); return; }
    var u = new SpeechSynthesisUtterance(text), va = pick(['Samantha', 'Ava', 'Allison', 'Google US English', 'Microsoft Aria', 'Microsoft Jenny', 'Zira']);
    u.voice = line[0] === 'a' ? va : pick(['Alex', 'Tom', 'Nathan', 'Aaron', 'Microsoft Guy', 'Microsoft Davis', 'David', 'Fred'], va);
    u.rate = line[0] === 'a' ? 1.04 : 1; u.onend = end; u.onerror = end;
    root.classList.add('talk'); synth.speak(u);
    st.timer = setTimeout(end, ms * 2.2 + 1500); // in case a browser never fires onend
  }
  function show(line){
    var li = document.createElement('li');
    var h = tx.querySelector('.ac-hint'); if (h) h.remove();
    li.className = line[0]; li.textContent = line[2]; tx.appendChild(li); while (tx.children.length > 6) tx.removeChild(tx.firstChild);
    // A call where Anna texts a link: the phone shows the page the caller opened, with the call as captions over it.
    if (line[5]) root.setAttribute('data-cc', line[5]);
    if (line[0] !== 'f' && q('[data-capt]')) { q('[data-capw]').textContent = line[0] === 'a' ? 'Anna' : CALLS[st.sel].who.split(' ')[0]; q('[data-capt]').textContent = line[2]; root.classList.add('cap-on'); }
    mark(line[1]); if (line[3]) root.classList.add('booked');
    root.classList.toggle('who-a', line[0] === 'a'); root.classList.toggle('who-p', line[0] === 'p');
  }
  function next(){
    var lines = CALLS[st.sel].lines;
    if (st.i >= lines.length) { finish(); return; }
    var line = lines[st.i]; show(line);
    st.i++; say(line, next);
  }
  // A recorded call is one file of the whole conversation (Dec 9): each line shows when the audio reaches its cue
  // (line[6], seconds), so the bubbles and steps keep pace with the voices. Sound off just mutes it, so the captions
  // keep the same timing. If the file can't play, the call carries on line by line from where it got to.
  function playMix(){
    var c = CALLS[st.sel], lines = c.lines, tok = st.token, a = new Audio(c.mix), at = st.pos;
    a.mix = true; a.muted = !sound; st.audio = a;
    var fail = function(){ if (tok !== st.token) return; clearInterval(st.cue); st.audio = null; c.mix = ''; st.pos = 0; root.classList.remove('talk'); next(); };
    var rest = function(){
      if (tok !== st.token) return;
      if (st.i >= lines.length) { finish(); return; }
      var l = lines[st.i]; show(l); st.i++; root.classList.remove('talk'); st.timer = setTimeout(rest, 1300);
    };
    a.onerror = fail;
    a.onended = function(){ if (tok !== st.token) return; clearInterval(st.cue); st.audio = null; st.pos = 0; root.classList.remove('talk', 'who-a', 'who-p'); st.timer = setTimeout(rest, 500); };
    if (at) a.addEventListener('loadedmetadata', function(){ try { a.currentTime = at; } catch (e) {} }, { once: true });
    root.classList.add('talk'); a.play().catch(fail); arrowWatch(a, at, function(){ return tok === st.token; }, fail);
    clearInterval(st.cue);
    st.cue = setInterval(function(){
      if (tok !== st.token) { clearInterval(st.cue); return; }
      var t = a.currentTime;
      while (st.i < lines.length && lines[st.i][0] !== 'f' && lines[st.i][6] != null && t >= lines[st.i][6] - 0.08) { show(lines[st.i]); st.i++; }
    }, 80);
  }
  function play(){
    if (st.state === 'live') { st.state = 'paused'; stopAudio(); label(); return; }
    if (st.state === 'ended') load(st.sel);
    var mixed = !!CALLS[st.sel].mix;
    if (st.state === 'paused' && !mixed) { st.i = Math.max(0, st.i - 1); if (tx.lastChild) tx.removeChild(tx.lastChild); }
    if (synth) synth.cancel();
    arrowSound(); document.dispatchEvent(new CustomEvent('arrow:play', { detail: root })); // only one sample plays at a time
    st.state = 'live'; label();
    clearInterval(st.tick); st.tick = setInterval(function(){ if (st.state === 'live') q('[data-tm]').textContent = Math.floor(++st.sec / 60) + ':' + ('0' + st.sec % 60).slice(-2); }, 1000);
    var nl = CALLS[st.sel].lines[st.i];
    if (mixed && nl && nl[0] !== 'f') playMix(); else next(); // after the recording ends, only the filed note is left
  }
  playB.addEventListener('click', play);
  q('.ac-rs').addEventListener('click', function(){ load(st.sel); play(); });
  items.forEach(function(b, k){ b.addEventListener('click', function(){ load(k); play(); }); });
  if (!synth && !CALLS.some(function(c){ return c.mix || c.lines.some(function(l){ return l[4]; }); })) { sndB.disabled = true; sndB.setAttribute('aria-pressed', 'false'); sndB.querySelector('span').textContent = 'Captions only'; }
  sndB.addEventListener('click', function(){
    sound = !sound; sndB.setAttribute('aria-pressed', String(sound)); sndB.querySelector('span').textContent = sound ? 'Sound on' : 'Sound off';
    if (st.audio && st.audio.mix) { st.audio.muted = !sound; return; } // a recorded call keeps playing, muted, so the captions keep time
    if (!sound) { if (synth) synth.cancel(); if (st.audio) st.audio.pause(); } // the line's own timer carries on with captions only
  });
  function hold(){ if (st.state === 'live') { st.state = 'paused'; stopAudio(); label(); } }
  if ('IntersectionObserver' in window) new IntersectionObserver(function(es){ es.forEach(function(e){ if (!e.isIntersecting) hold(); }); }).observe(root);
  document.addEventListener('visibilitychange', function(){ if (document.hidden) hold(); });
  document.addEventListener('arrow:play', function(e){ if (e.detail !== root) hold(); });
  load(0);
});


/* Sample calls on a sideways row of iPhones (calls.strip). Scrolling the page slides the row left while the panel stays
   pinned; with reduced motion it is a plain swipeable row with arrow buttons. Each phone plays its own recorded call
   (one mp3, with a cue per line), shows the line being said, and the steps on the left follow along. */
[].forEach.call(document.querySelectorAll('[data-cs]'), function(root){
  var CALLS = JSON.parse(root.querySelector('.cs-data').textContent);
  var cards = [].slice.call(root.querySelectorAll('.cs-c')), steps = [].slice.call(root.querySelectorAll('.cs-steps li'));
  var vp = root.querySelector('.cs-vp'), track = root.querySelector('.cs-track');
  var rm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var sound = true, st = { i: -1, a: null, token: 0, line: 0, timer: 0, tick: 0, focus: 0, reached: {} };
  function q(c, s){ return c.querySelector(s); }

  // Steps on the left: only the ones the focused call goes through; while it plays, the one it is on lights up.
  function showSteps(i){
    var used = (cards[i].getAttribute('data-steps') || '').split(' ');
    steps.forEach(function(li, k){
      li.classList.toggle('off', used.indexOf(String(k)) < 0);
      li.classList.toggle('act', st.i === i && st.step === k);
      li.classList.toggle('done', st.i === i && k < st.step && !!st.reached[k]);
    });
  }
  function setFocus(i){ if (i !== st.focus || st.i === i) { st.focus = i; showSteps(i); } }

  function caption(c, line){
    var cap = q(c, '.cs-cap');
    if (!line) { q(cap, 'b').textContent = ''; q(cap, 'span').textContent = ''; return; }
    q(cap, 'b').textContent = line[0] === 'a' ? 'Anna' : line[0] === 'p' ? CALLS[+c.getAttribute('data-i')].who.split(' ')[0] : 'Filed';
    q(cap, 'span').textContent = line[2];
    c.classList.toggle('p', line[0] === 'p'); c.classList.toggle('talk', line[0] !== 'f');
  }
  function show(k){
    var c = cards[st.i], line = CALLS[st.i].lines[k];
    caption(c, line); st.step = line[1]; st.reached[line[1]] = 1;
    if (line[3]) c.classList.add('got');
    showSteps(st.i);
  }
  function label(c, on){
    var b = q(c, '.cs-play'), l = b.getAttribute('data-lbl');
    b.setAttribute('aria-label', (on ? 'Pause call: ' : 'Play call: ') + l);
    q(c, '.cs-end').disabled = !on && !c.classList.contains('paused');
  }
  function halt(){ st.token++; clearInterval(st.tick); clearTimeout(st.timer); if (st.a) { st.a.pause(); } }
  function stop(reset){
    if (st.i < 0) return;
    var c = cards[st.i]; halt();
    c.classList.remove('on', 'talk');
    if (reset) { st.a = null; st.line = 0; c.classList.remove('paused', 'got', 'p'); caption(c, null); q(c, '.cs-tm').textContent = q(c, '.cs-tm').getAttribute('data-when'); }
    else c.classList.add('paused');
    label(c, false); root.classList.remove('live');
    if (reset) { var was = st.i; st.i = -1; st.step = -1; st.reached = {}; showSteps(was); }
  }
  function clock(c){
    var a = st.a, s = Math.floor(a ? a.currentTime : 0);
    q(c, '.cs-tm').textContent = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2);
  }
  function play(i){
    if (st.i === i && cards[i].classList.contains('on')) { stop(false); return; }
    if (st.i !== i) { stop(true); st.i = i; st.line = 0; st.reached = {}; st.step = -1; }
    arrowSound(); document.dispatchEvent(new CustomEvent('arrow:play', { detail: root })); // only one sample plays at a time
    var c = cards[i], call = CALLS[i], tok = ++st.token;
    c.classList.add('on'); c.classList.remove('paused'); root.classList.add('live'); label(c, true); setFocus(i);
    if (!st.a) { st.a = new Audio(call.mix); st.a.preload = 'auto'; }
    var a = st.a; a.muted = !sound;
    var lines = call.lines;
    // Lines without a recording (or a file that won't play) step along on a timer, captions only.
    function walk(){
      if (tok !== st.token) return;
      if (st.line >= lines.length) { done(); return; }
      show(st.line); var t = lines[st.line][2]; st.line++;
      st.timer = setTimeout(walk, lines[st.line - 1][0] === 'f' ? 1600 : Math.max(1800, t.length * 60));
    }
    function done(){ if (tok !== st.token) return; halt(); c.classList.remove('on', 'talk'); c.classList.add('paused'); root.classList.remove('live'); st.step = 99; showSteps(i); label(c, false); q(c, '.cs-end').disabled = false; st.a = null; st.line = 0; }
    function fail(){ if (tok !== st.token) return; clearInterval(st.tick); st.a = null; walk(); }
    if (!call.mix) { walk(); return; }
    a.onerror = fail;
    a.onended = function(){ if (tok !== st.token) return; clearInterval(st.tick); c.classList.remove('talk'); // then the filed note
      st.timer = setTimeout(function(){ while (st.line < lines.length) { show(st.line); st.line++; } st.timer = setTimeout(done, 1800); }, 400); };
    var from = a.currentTime;
    a.play().catch(fail); arrowWatch(a, from, function(){ return tok === st.token; }, fail);
    st.tick = setInterval(function(){
      if (tok !== st.token) return;
      var t = a.currentTime;
      while (st.line < lines.length && lines[st.line][0] !== 'f' && lines[st.line][4] != null && t >= lines[st.line][4] - 0.08) { show(st.line); st.line++; }
      clock(c);
    }, 100);
  }
  cards.forEach(function(c, i){
    var tm = q(c, '.cs-tm'); tm.setAttribute('data-when', tm.textContent);
    q(c, '.cs-play').addEventListener('click', function(){ play(i); });
    q(c, '.cs-end').addEventListener('click', function(){ if (st.i === i) stop(true); });
    q(c, '.cs-snd').addEventListener('click', function(){
      sound = !sound; if (st.a) st.a.muted = !sound;
      root.querySelectorAll('.cs-snd').forEach(function(b){ b.setAttribute('aria-pressed', String(sound)); });
    });
  });
  function hold(){ if (st.i > -1 && cards[st.i].classList.contains('on')) stop(false); }
  document.addEventListener('visibilitychange', function(){ if (document.hidden) hold(); });
  document.addEventListener('arrow:play', function(e){ if (e.detail !== root) hold(); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function(es){ es.forEach(function(e){ if (!e.isIntersecting) hold(); }); }).observe(root);

  // Home page (data-one): one iPhone, with a segmented switcher for the calls. No pinning, no sideways row.
  if (root.hasAttribute('data-one')) {
    var seg = root.querySelector('.cs-seg'), tabs = [].slice.call(seg.querySelectorAll('[role=tab]'));
    function pick(i, focus){
      if (st.i > -1 && st.i !== i) stop(true);
      tabs.forEach(function(t, k){ var on = k === i; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });
      var n = cards.length;
      cards.forEach(function(c, k){
        var on = k === i, d = (k - i + n) % n;
        c.classList.toggle('sel', on); if (on) c.removeAttribute('inert'); else c.setAttribute('inert', '');
        // Dec 11: a calm stack. 0 in front, 1 behind on the right (next call), -1 behind on the left (previous), 2 tucked away.
        c.setAttribute('data-pos', d === 0 ? 0 : d === 1 ? 1 : d === n - 1 ? -1 : 2);
      });
      seg.style.setProperty('--k', i);
      if (focus) tabs[i].focus();
    }
    tabs.forEach(function(t, i){
      t.addEventListener('click', function(){ pick(i); });
      t.addEventListener('keydown', function(e){
        var n = tabs.length, k = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i + n - 1) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
        if (k > -1) { e.preventDefault(); pick(k, true); }
      });
    });
    // The phones behind are inert, so a tap on one lands on the stage: bring that call to the front.
    var vp = root.querySelector('.cs-vp');
    vp.addEventListener('click', function(e){
      if (e.target.closest('.cs-seg, .cs-c.sel')) return;
      cards.forEach(function(c, k){
        var p = c.getAttribute('data-pos'); if (p !== '1' && p !== '-1') return;
        var r = c.querySelector('.cs-ph').getBoundingClientRect();
        if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) pick(k);
      });
    });
    seg.style.setProperty('--n', tabs.length); seg.style.setProperty('--k', 0);
    return;
  }

  // Pinned, scroll-driven row: the section is as tall as the row is wide, so each pixel scrolled slides it one pixel.
  var max = 0, pinned = false, raf = 0;
  function hdr(){ var h = document.querySelector('.hdr'); return h ? h.getBoundingClientRect().height : 72; }
  function measure(){
    pinned = !rm.matches && window.innerHeight >= 700 && window.innerWidth >= 740; // phones and short screens get the swipeable row
    root.classList.toggle('pin', pinned);
    if (!pinned) { root.style.height = ''; track.style.transform = ''; return; }
    root.style.setProperty('--hdr', hdr() + 'px');
    max = Math.max(0, track.scrollWidth - vp.clientWidth);
    root.style.height = (root.querySelector('.cs-pin').offsetHeight + max + 88) + 'px';
    update();
  }
  function centerCard(){
    var mid = vp.getBoundingClientRect(), cx = mid.left + mid.width / 2, best = 0, bd = 1e9;
    cards.forEach(function(c, i){ var r = c.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - cx); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  function update(){
    raf = 0;
    if (pinned) {
      var top = root.getBoundingClientRect().top - parseFloat(getComputedStyle(root).paddingTop) - hdr() + 12;
      var x = Math.min(max, Math.max(0, -top));
      track.style.transform = 'translate3d(' + (-x) + 'px,0,0)';
    }
    if (st.i < 0 || !cards[st.i].classList.contains('on')) setFocus(centerCard());
    navState();
  }
  function onScroll(){ if (!raf) raf = requestAnimationFrame(update); }
  window.addEventListener('scroll', onScroll, { passive: true });
  vp.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', measure);
  if (rm.addEventListener) rm.addEventListener('change', measure);

  // Keyboard: tabbing to a phone that is off to the side scrolls the page (or the row) so it is in view.
  function goTo(i){
    var c = cards[i]; if (!c) return;
    var want = c.offsetLeft - (vp.clientWidth - c.offsetWidth) / 2;
    if (pinned) {
      var base = window.scrollY + root.getBoundingClientRect().top - hdr() + parseFloat(getComputedStyle(root).paddingTop) - 12;
      window.scrollTo({ top: base + Math.min(max, Math.max(0, want)), behavior: rm.matches ? 'auto' : 'smooth' });
    } else vp.scrollTo({ left: c.offsetLeft - parseFloat(getComputedStyle(track).paddingLeft), behavior: rm.matches ? 'auto' : 'smooth' });
  }
  track.addEventListener('focusin', function(e){
    var c = e.target.closest('.cs-c'); if (!c) return;
    if (pinned) vp.scrollLeft = 0; // focus can nudge the clipped row; the transform does the moving
    var r = c.getBoundingClientRect(), v = vp.getBoundingClientRect();
    if (r.left < v.left || r.right > v.right) goTo(+c.getAttribute('data-i'));
  });
  var prev = root.querySelector('.cs-prev'), next = root.querySelector('.cs-next');
  function first(){ var v = vp.getBoundingClientRect().left + 30; for (var i = 0; i < cards.length; i++) if (cards[i].getBoundingClientRect().left >= v) return i; return cards.length - 1; }
  function navState(){ if (pinned) return; prev.disabled = vp.scrollLeft < 4; next.disabled = vp.scrollLeft > vp.scrollWidth - vp.clientWidth - 4; }
  prev.addEventListener('click', function(){ goTo(Math.max(0, first() - 1)); });
  next.addEventListener('click', function(){ goTo(Math.min(cards.length - 1, first() + 1)); });
  measure(); showSteps(0);
  window.addEventListener('load', measure);
});

/* Ambient scribe demo (dictate.py), on the AI EHR page. A scripted visit plays with captions (and the browser's voices
   when sound is on), and the SOAP note on the right fills in as each point is said. */
(function(){
  var root = document.querySelector('[data-sd]'); if (!root) return;
  var LINES = JSON.parse(root.querySelector('.sd-data').textContent);
  var q = function(s){ return root.querySelector(s); };
  var tx = q('.sd-tx'), playB = q('.ac-play'), sndB = q('.ac-snd'), pill = q('[data-pill]'), ns = q('[data-ns]');
  var secs = [].slice.call(root.querySelectorAll('.sd-s'));
  var synth = window.speechSynthesis, sound = !!synth || LINES.some(function(l){ return l[3]; }), voices = [];
  function loadVoices(){ if (synth) voices = synth.getVoices().filter(function(v){ return /^en[-_]US/i.test(v.lang); }); }
  loadVoices(); if (synth && 'addEventListener' in synth) synth.addEventListener('voiceschanged', loadVoices);
  function pick(prefs, avoid){
    for (var i = 0; i < prefs.length; i++) for (var j = 0; j < voices.length; j++) if (voices[j].name.indexOf(prefs[i]) > -1 && voices[j] !== avoid) return voices[j];
    for (var k = 0; k < voices.length; k++) if (voices[k] !== avoid) return voices[k];
    return null;
  }
  var st = { i: 0, sec: 0, state: 'ready', token: 0, timer: 0, tick: 0, audio: null };
  function label(){
    var t = { ready: 'Play visit', live: 'Pause', paused: 'Resume', ended: 'Play again' }[st.state];
    playB.querySelector('span').textContent = t; playB.setAttribute('aria-label', t);
    pill.textContent = { ready: 'Ready', live: 'Listening', paused: 'Paused', ended: 'Visit ended' }[st.state];
    root.classList.toggle('live', st.state === 'live' || st.state === 'paused'); root.classList.toggle('paused', st.state === 'paused');
  }
  function stopAudio(){ st.token++; clearTimeout(st.timer); if (synth) synth.cancel(); if (st.audio) { st.audio.pause(); st.audio = null; } root.classList.remove('talk', 'who-a', 'who-p'); }
  function reset(){
    stopAudio(); clearInterval(st.tick); st.i = 0; st.sec = 0; st.state = 'ready';
    tx.innerHTML = ''; LINES.slice(-5).forEach(function(l){ var li = document.createElement('li'); li.className = l[0] === 'd' ? 'a' : 'p'; li.textContent = l[1]; tx.appendChild(li); });
    // the note at rest shows the finished draft (as the page is built); play clears it and writes it again
    secs.forEach(function(s){ s.classList.remove('on'); s.querySelector('ul').innerHTML = ''; });
    LINES.forEach(function(l){ l[2].forEach(function(x){ var li = document.createElement('li'); li.textContent = x[1]; secs[x[0]].querySelector('ul').appendChild(li); }); });
    root.classList.add('signed'); ns.textContent = 'Draft ready'; q('[data-tm]').textContent = '0:00';
    label();
  }
  function clearNote(){
    tx.innerHTML = '';
    secs.forEach(function(s){ s.querySelector('ul').innerHTML = '<li class="sd-sk"></li><li class="sd-sk s2"></li>'; });
    root.classList.remove('signed'); ns.textContent = 'Listening';
  }
  function write(n){
    var tok = st.token;
    n.forEach(function(x, k){
      setTimeout(function(){
        if (tok !== st.token) return;
        var s = secs[x[0]], ul = s.querySelector('ul');
        [].slice.call(ul.querySelectorAll('.sd-sk')).forEach(function(e){ e.remove(); });
        secs.forEach(function(o){ o.classList.toggle('on', o === s); });
        var li = document.createElement('li'); li.textContent = x[1]; ul.appendChild(li);
      }, 500 + k * 650);
    });
  }
  function finish(){
    stopAudio(); clearInterval(st.tick); st.state = 'ended';
    secs.forEach(function(o){ o.classList.remove('on'); });
    root.classList.add('signed'); ns.textContent = 'Draft ready';
    label();
  }
  function say(line, done){
    var tok = st.token, text = line[1], ms = Math.max(1800, text.length * 60);
    var end = function(){ if (tok !== st.token) return; clearTimeout(st.timer); root.classList.remove('talk'); st.timer = setTimeout(done, 420); };
    root.classList.toggle('who-a', line[0] === 'd'); root.classList.toggle('who-p', line[0] === 'p');
    root.classList.add('talk');
    if (line[3] && sound) {
      var a = new Audio(line[3]), fail = function(){ if (tok !== st.token) return; line[3] = ''; say(line, done); };
      st.audio = a; a.onended = end; a.onerror = fail;
      a.play().catch(fail);
      st.timer = setTimeout(end, ms * 3 + 4000); return;
    }
    if (!sound || !synth || !voices.length) { st.timer = setTimeout(end, ms); return; }
    var u = new SpeechSynthesisUtterance(text), vd = pick(['Samantha', 'Ava', 'Allison', 'Google US English', 'Microsoft Aria', 'Microsoft Jenny', 'Zira']);
    u.voice = line[0] === 'd' ? vd : pick(['Alex', 'Tom', 'Nathan', 'Aaron', 'Microsoft Guy', 'Microsoft Davis', 'David', 'Fred'], vd);
    u.onend = end; u.onerror = end; synth.speak(u);
    st.timer = setTimeout(end, ms * 2.2 + 1500);
  }
  function next(){
    if (st.i >= LINES.length) { finish(); return; }
    var line = LINES[st.i], li = document.createElement('li');
    var h = tx.querySelector('.ac-hint'); if (h) h.remove();
    li.className = line[0] === 'd' ? 'a' : 'p'; li.textContent = line[1]; tx.appendChild(li); while (tx.children.length > 6) tx.removeChild(tx.firstChild);
    if (line[2].length) { ns.textContent = 'Drafting'; write(line[2]); }
    st.i++; say(line, next);
  }
  function play(){
    if (st.state === 'live') { st.state = 'paused'; stopAudio(); label(); return; }
    if (st.state === 'ended') reset();
    if (st.state === 'ready') clearNote();
    if (st.state === 'paused') { st.i = Math.max(0, st.i - 1); if (tx.lastChild) tx.removeChild(tx.lastChild); var redo = LINES[st.i][2]; redo.forEach(function(x){ var ul = secs[x[0]].querySelector('ul'); [].slice.call(ul.children).forEach(function(e){ if (e.textContent === x[1]) e.remove(); }); }); }
    if (synth) synth.cancel();
    arrowSound(); document.dispatchEvent(new CustomEvent('arrow:play', { detail: root })); // only one sample plays at a time
    st.state = 'live'; label();
    clearInterval(st.tick); st.tick = setInterval(function(){ if (st.state === 'live') q('[data-tm]').textContent = Math.floor(++st.sec / 60) + ':' + ('0' + st.sec % 60).slice(-2); }, 1000);
    next();
  }
  playB.addEventListener('click', play);
  q('.ac-rs').addEventListener('click', function(){ reset(); play(); });
  if (!synth && !LINES.some(function(l){ return l[3]; })) { sndB.disabled = true; sndB.setAttribute('aria-pressed', 'false'); sndB.querySelector('span').textContent = 'Captions only'; }
  sndB.addEventListener('click', function(){
    sound = !sound; sndB.setAttribute('aria-pressed', String(sound)); sndB.querySelector('span').textContent = sound ? 'Sound on' : 'Sound off';
    if (!sound) { if (synth) synth.cancel(); if (st.audio) st.audio.pause(); }
  });
  function hold(){ if (st.state === 'live') { st.state = 'paused'; stopAudio(); label(); } }
  if ('IntersectionObserver' in window) new IntersectionObserver(function(es){ es.forEach(function(e){ if (!e.isIntersecting) hold(); }); }).observe(root);
  document.addEventListener('visibilitychange', function(){ if (document.hidden) hold(); });
  document.addEventListener('arrow:play', function(e){ if (e.detail !== root) hold(); });
  reset();
})();

// The whole platform: the segmented control shows one part of the day, or all of it.
[].forEach.call(document.querySelectorAll('[data-fp]'), function(root){
  var segs = root.querySelectorAll('.fp-seg'), groups = root.querySelectorAll('.fp-g'), cols = root.querySelector('.fp-cols');
  [].forEach.call(segs, function(b){
    b.addEventListener('click', function(){
      var g = b.getAttribute('data-g');
      [].forEach.call(segs, function(s){ var on = s === b; s.classList.toggle('on', on); s.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      [].forEach.call(groups, function(el){ el.hidden = g !== 'all' && el.getAttribute('data-g') !== g; });
      cols.classList.toggle('one', g !== 'all');
    });
  });
});
{
  // old way vs Arrow: the picture pins while you scroll through the section, and --p (0..1) drives the collapse in CSS.
  // Nothing to tap or drag. Reduced motion gets a plain crossfade from the same --p.
  document.querySelectorAll('[data-sc]').forEach(root => {
    const track = root.querySelector('.sc-track'), newv = root.querySelector('.cmp-new');
    root.classList.add('on');
    let raf = 0, last = -1;
    const tick = () => { raf = 0; const r = track.getBoundingClientRect(), span = r.height - innerHeight;
      const p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 1;
      if (Math.abs(p - last) < .001) return; last = p;
      root.style.setProperty('--p', p.toFixed(3)); newv.setAttribute('aria-hidden', String(p < .5)); };
    const req = () => { if (!raf) raf = requestAnimationFrame(tick); };
    addEventListener('scroll', req, { passive: true }); addEventListener('resize', req); tick();
  });
}

// Home "With Arrow" demo (demo_scenes.py). Wide screens: the stage is pinned and scrolling steps through the scenes;
// the tabs jump to a scene. Narrow screens: each scene plays as it scrolls into view. Reduced motion: everything shows at once.
{
  const ds = document.querySelector('[data-ds]');
  if (ds && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    ds.classList.add('js');
    const scenes = [...ds.querySelectorAll('.ds-s')], tabs = [...ds.querySelectorAll('.ds-tabs button')], track = ds.querySelector('.ds-track');
    const wide = matchMedia('(min-width: 901px)');
    let cur = -1, raf = 0, io = null;
    const show = i => {
      if (i === cur) return; cur = i;
      scenes.forEach((s, k) => { s.classList.toggle('on', k === i); s.toggleAttribute('inert', k !== i); });
      tabs.forEach((t, k) => t.setAttribute('aria-current', String(k === i)));
    };
    const tick = () => {
      raf = 0; if (!wide.matches) return;
      const r = track.getBoundingClientRect(), span = r.height - innerHeight;
      const p = Math.min(.999, Math.max(0, -r.top / span));
      show(Math.floor(p * scenes.length));
    };
    const req = () => { if (!raf) raf = requestAnimationFrame(tick); };
    tabs.forEach((t, k) => t.addEventListener('click', () => {
      const span = track.offsetHeight - innerHeight, top = track.getBoundingClientRect().top + scrollY;
      scrollTo({ top: top + span * (k + .5) / scenes.length, behavior: 'smooth' });
    }));
    const mode = () => {
      if (io) { io.disconnect(); io = null; }
      cur = -1;
      if (wide.matches) { tick(); return; }
      scenes.forEach(s => { s.classList.remove('on'); s.removeAttribute('inert'); });
      io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }), { threshold: .25 });
      scenes.forEach(s => io.observe(s));
    };
    addEventListener('scroll', req, { passive: true }); addEventListener('resize', req);
    wide.addEventListener('change', mode); mode();
  }
}

/* home feature tiles: each tile plays its small UI moment once it is on screen */
(function(){
  var ft = document.querySelector('[data-ft]'); if (!ft || !ft.querySelector('.ft-run')) return; // home tiles also use data-ft
  var cs = [].slice.call(ft.querySelectorAll('.ft-c'));
  if (!('IntersectionObserver' in window)) { cs.forEach(function(c){ c.classList.add('on'); }); return; }
  var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }); }, {threshold: .35});
  cs.forEach(function(c){ io.observe(c); });
})();

// Hero view tabs: switch the app window (and the phone) between the platform's real screens.
(function(){var t=document.querySelector('[data-hz]');if(!t)return;
  var tabs=[].slice.call(t.querySelectorAll('[role=tab]')),cap=document.querySelector('.hz-cap');
  function pick(b,focus){tabs.forEach(function(x){var on=x===b,k=x.id.slice(4);x.setAttribute('aria-selected',on);x.tabIndex=on?0:-1;
      document.getElementById('hzp-'+k).hidden=!on;document.querySelectorAll('.hz-pm[data-for="'+k+'"]').forEach(function(m){m.hidden=!on;});});
    if(cap)cap.textContent=b.dataset.cap;if(focus)b.focus();
    if(b.scrollIntoView&&t.scrollWidth>t.clientWidth)b.scrollIntoView({block:'nearest',inline:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}
  tabs.forEach(function(b,i){b.addEventListener('click',function(){pick(b);});
    b.addEventListener('keydown',function(e){var j=(e.key==='ArrowRight'||e.key==='ArrowDown')?i+1:(e.key==='ArrowLeft'||e.key==='ArrowUp')?i-1:e.key==='Home'?0:e.key==='End'?tabs.length-1:null;
      if(j===null)return;e.preventDefault();pick(tabs[(j+tabs.length)%tabs.length],true);});});
  // Warm the other views as the switcher comes near, so switching is instant without loading every screen up front
  // (on a phone that was about 1 MB before the visitor had scrolled anywhere near it).
  function warm(){document.querySelectorAll('.hz-p img,.hz-pm img').forEach(function(i){i.loading='eager';});}
  if('IntersectionObserver' in window){var wio=new IntersectionObserver(function(es){if(es[0].isIntersecting){wio.disconnect();warm();}},{rootMargin:'1200px 0px'});wio.observe(t);}
  else window.addEventListener('load',function(){setTimeout(warm,1200);});})();

// Emily's visit (Dec 9, horizontal, scroll-driven): the section pins and page scroll walks the seven steps; Emily's
// record fills in up to the current step. Tapping a step, the arrows or the arrow keys scroll the page to that step.
// The section's height is set here: the pinned block plus one step length (half a screen) per step. If the block is
// taller than the screen it pins with its bottom on the screen's bottom, so the rail and stage stay in view.
// Reduced motion: no pin; the steps change only on tap, swipe or keys.
(function(){var w=document.querySelector('.vh-w');if(!w)return;
  var de=document.documentElement;de.classList.add('vhj');
  var sec=w.closest('.vh'),pin=sec.querySelector('.vh-pin'),rail=w.querySelector('.vh-rail'),
      tabs=[].slice.call(rail.querySelectorAll('[role=tab]')),ps=[].slice.call(w.querySelectorAll('.vh-p')),
      rows=[].slice.call(w.querySelectorAll('.vj-rl li')),more=w.querySelector('.vj-more'),earl=w.querySelector('.vj-earl'),sts=[].slice.call(w.querySelectorAll('.vj-sx span')),
      pv=w.querySelector('.vh-pv'),nx=w.querySelector('.vh-nx'),n=tabs.length,cur=-1,
      still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches,S=0,top=0,raf=0;
  function set(k,focus){k=Math.max(0,Math.min(n-1,k));if(k===cur)return;cur=k;
    tabs.forEach(function(t,i){var on=i===k;t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1;t.classList.toggle('past',i<k);});
    ps.forEach(function(p,i){p.classList.toggle('on',i===k);});
    rows.forEach(function(r){var i=+r.getAttribute('data-s');r.classList.toggle('in',i<=k);r.classList.toggle('new',i===k);});
    sts.forEach(function(s,i){s.classList.toggle('cur',i===k);});
    var ins=rows.filter(function(r){return +r.getAttribute('data-s')<=k;}),cut=Math.max(0,ins.length-6);
    rows.forEach(function(r){r.classList.toggle('old',ins.indexOf(r)>-1&&ins.indexOf(r)<cut);});
    if(earl){earl.hidden=!cut;earl.querySelector('span').textContent=cut+' earlier, all done';}
    if(more){var m=rows.length-ins.length;more.hidden=!m;more.textContent=m?m+' more to come':'';}
    if(pinned&&S)layout();
    w.style.setProperty('--k',k);pv.disabled=k===0;nx.disabled=k===n-1;
    var li=tabs[k].parentNode;if(rail.scrollWidth>rail.clientWidth+2){
      var x=li.offsetLeft-rail.offsetLeft-(rail.clientWidth-li.offsetWidth)/2;rail.scrollTo({left:Math.max(0,x),behavior:still?'auto':'smooth'});}
    if(focus)tabs[k].focus({preventScroll:true});}
  // Dec 10 (second pass), Yaniv: "should also scroll through and move automatically like before". Page scroll walks
  // the steps again (the section pins), and the timer keeps playing them while you're not scrolling. Scroll moves the
  // steps relative to where the timer left them (off), so a scroll never snaps back to an earlier step.
  var pinned=!still,off=0,ls=0,IDLE=1400;

  function navH(){var h=document.querySelector('header');if(!h)return 0;var p=getComputedStyle(h).position;return p==='sticky'||p==='fixed'?h.offsetHeight:0;}
  // Dec 9 (night), Yaniv: the pinned block sits centred in the space under the header, not stuck to the top with the
  // empty space all below it. Taller than the screen, it pins with its bottom on the screen's bottom, as before.
  // Dec 17: a little taller than the screen (a phone), it keeps the heading in view and lets up to 60px of the bottom
  // padding and card run off instead, so the title no longer tucks under the menu bar. Much taller, bottom-aligned.
  function pinTop(h){var nh=navH(),room=innerHeight-nh-h;if(room>=0)return nh+Math.round(room/2);
    var pt=parseFloat(getComputedStyle(pin).paddingTop)||0,keep=nh-pt;return innerHeight-(keep+h)>=-60?Math.round(keep):innerHeight-h;}
  function layout(){if(!pinned)return;S=Math.round(innerHeight*.5);var h=pin.offsetHeight;
    top=pinTop(h);pin.style.setProperty('--vht',top+'px');sec.style.height=(h+(n-1)*S+Math.round(S*.6))+'px';}
  function tick(){raf=0;var d=top-sec.getBoundingClientRect().top,raw=d/S,
      ss=Math.max(0,Math.min(n-1,Math.floor(raw+.35))),k=ss+off;
    if(k>n-1){off=n-1-ss;k=n-1;}else if(k<0){off=-ss;k=0;}
    set(k);w.style.setProperty('--kf',Math.max(0,Math.min(n-1,raw+off)).toFixed(3));
    var t=pinTop(pin.offsetHeight);if(t!==top){top=t;pin.style.setProperty('--vht',top+'px');}}
  function req(){ls=performance.now();if(!raf)raf=requestAnimationFrame(tick);}
  function go(k,focus){stop();k=Math.max(0,Math.min(n-1,k));
    if(!pinned)return set(k,focus);
    off=0;var y=scrollY+sec.getBoundingClientRect().top-top+k*S+2;set(k,focus);scrollTo({top:y,behavior:'smooth'});}
  tabs.forEach(function(t,i){t.addEventListener('click',function(){go(i);});});
  pv.addEventListener('click',function(){go(cur-1);});nx.addEventListener('click',function(){go(cur+1);});
  rail.addEventListener('keydown',function(e){var k={ArrowRight:cur+1,ArrowLeft:cur-1,Home:0,End:n-1}[e.key];
    if(k===undefined)return;e.preventDefault();go(k,true);});
  if(!pinned){var st=w.querySelector('.vh-st'),x0=null,y0=0;
    st.addEventListener('touchstart',function(e){x0=e.touches[0].clientX;y0=e.touches[0].clientY;},{passive:true});
    st.addEventListener('touchend',function(e){if(x0===null)return;var dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;x0=null;
      if(Math.abs(dx)>44&&Math.abs(dx)>Math.abs(dy)*1.5)set(cur+(dx<0?1:-1));},{passive:true});}
  // Dec 10 (Yaniv: "the animation of the patient should also scroll with time"): while at least half the section is on
  // screen the steps advance every few seconds and the bar fills with the time. It holds on the last step, then starts
  // over. Hovering holds it; tapping a step, the arrows or Pause stops it (Play resumes). Reduced motion: no autoplay.
  var pl=w.querySelector('.vh-pl'),STEP=4200,playing=false,vis=false,hover=false,p0=0,t0=0,af=0;
  function bar(p){w.style.setProperty('--kf',(cur<n-1?cur+Math.min(p,1):n-1).toFixed(3));}
  function adv(k){off+=k-cur;set(k);}
  function frame(now){af=0;if(!playing||!vis||hover){t0=0;return;}
    // scrolling takes over: the timer waits until the page has been still for a moment, then carries on
    if(pinned&&now-ls<IDLE){t0=0;p0=0;af=requestAnimationFrame(frame);return;}
    if(!t0)t0=now-p0*STEP;var p=(now-t0)/STEP;
    if(cur<n-1&&p>=1){adv(cur+1);t0=now;p=0;}else if(cur>=n-1&&p>=2.2){adv(0);t0=now;p=0;}
    p0=p;bar(p);af=requestAnimationFrame(frame);}
  function kick(){if(!af&&playing&&vis&&!hover)af=requestAnimationFrame(frame);}
  function ui(){if(!pl)return;pl.setAttribute('aria-label',playing?'Pause':'Play');pl.classList.toggle('paused',!playing);}
  function stop(){if(!playing)return;playing=false;p0=0;t0=0;if(!pinned)bar(0);ui();}
  if(!still&&pl&&'IntersectionObserver' in window){de.classList.add('vha');pl.hidden=false;playing=true;ui();
    pl.addEventListener('click',function(){playing=!playing;p0=0;t0=0;bar(0);ui();kick();});
    new IntersectionObserver(function(es){vis=es[0].isIntersecting;if(vis)kick();else off=0;},{threshold:.5}).observe(w);
    w.addEventListener('mouseenter',function(){hover=true;});w.addEventListener('mouseleave',function(){hover=false;kick();});
    rail.addEventListener('keydown',function(){stop();});}
  set(0);
  if(pinned){de.classList.add('vhp');layout();tick();
    addEventListener('scroll',req,{passive:true});
    addEventListener('resize',function(){layout();req();});addEventListener('load',function(){layout();req();});}})();

// Old way vs Arrow slider (Dec 8): the slider sets --p, which drives the same collapse the scroller used.
// Plays once from the old way to Arrow when it comes into view, and stops as soon as someone touches it.
(function(){document.querySelectorAll('[data-sl]').forEach(function(root){
  var r=root.querySelector('.sl-ctl input'),nw=root.querySelector('.cmp-new');if(!r)return;
  var rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches,anim=0,touched=false,cur=0;
  function set(v){cur=v;root.style.setProperty('--p',(v/100).toFixed(3));r.value=Math.round(v);r.style.setProperty('--v',v+'%');
    var side=v<50?'0':'1';root.setAttribute('data-side',side);r.setAttribute('aria-valuetext',side==='0'?'The old way':'With Arrow');if(nw)nw.setAttribute('aria-hidden',String(side==='0'));}
  function go(to,ms){cancelAnimationFrame(anim);if(rm){set(to);return;}var from=cur,t0=performance.now();ms=ms||1100;
    (function step(t){var k=Math.min(1,(t-t0)/ms),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;set(from+(to-from)*e);if(k<1)anim=requestAnimationFrame(step);})(t0);}
  set(0);
  r.addEventListener('input',function(){touched=true;cancelAnimationFrame(anim);set(+r.value);});
  root.querySelectorAll('[data-to]').forEach(function(b){b.addEventListener('click',function(){touched=true;go(+b.getAttribute('data-to'));});});
  if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){if(es[0].isIntersecting){io.disconnect();
    setTimeout(function(){if(!touched)go(100,2600);},700);}},{threshold:.6});io.observe(root.querySelector('.cmp-stage'));}
});})();

// Hero: as you scroll, the app window rises and grows until it fills the stage (Dec 8). Skipped with reduced motion.
(function(){var hz=document.querySelector('.hz'),st=hz&&hz.querySelector('.hz-stage');if(!st)return;
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  document.documentElement.classList.add('hzj');var raf=0,last=-1;
  function tick(){raf=0;var mx=Math.min(1.2,Math.max(1,(innerWidth-48)/((st.offsetWidth||1)*1.1)));hz.style.setProperty('--hmax',mx.toFixed(3));hz.style.setProperty('--hgrow',Math.ceil((mx-1)*st.offsetHeight)+'px');var top=st.offsetTop,span=Math.max(240,top-90),p=Math.min(1,Math.max(0,scrollY/span));
    if(Math.abs(p-last)<.002)return;last=p;hz.style.setProperty('--hp',p.toFixed(3));}
  function req(){if(!raf)raf=requestAnimationFrame(tick);}
  addEventListener('scroll',req,{passive:true});addEventListener('resize',req);tick();})();

/* /platform feature tour (ftour.py): while pinned, scroll position picks the feature and fills its progress bar;
   clicking a feature scrolls to it. In the stacked layout (narrow or short screens) nothing here runs. */
(function(){
  var ft = document.querySelector('[data-ft]'); if (!ft || !ft.querySelector('.ft-run')) return; // home tiles also use data-ft
  var run = ft.querySelector('.ft-run'), pin = ft.querySelector('.ft-pin');
  var its = [].slice.call(ft.querySelectorAll('.ft-it')), ps = [].slice.call(ft.querySelectorAll('.ft-p')), n = its.length, cur = 0, ticking = false;
  var mq = matchMedia('(min-width:1024px) and (min-height:620px)');
  function set(i, f){
    if (i !== cur) { its[cur].classList.remove('on'); its[cur].removeAttribute('aria-current'); its[cur].style.removeProperty('--p'); ps[cur].classList.remove('on');
      its[i].classList.add('on'); its[i].setAttribute('aria-current', 'true'); ps[i].classList.add('on'); cur = i; }
    its[i].style.setProperty('--p', f.toFixed(3));
  }
  function span(){ return run.offsetHeight - pin.offsetHeight; }
  function upd(){ ticking = false; if (!mq.matches) return;
    var r = run.getBoundingClientRect(), top = parseFloat(getComputedStyle(pin).top) || 0, s = span();
    var p = Math.min(Math.max((top - r.top) / s, 0), .9999) * n, i = Math.floor(p);
    set(i, p - i);
  }
  function req(){ if (!ticking) { ticking = true; requestAnimationFrame(upd); } }
  addEventListener('scroll', req, {passive: true}); addEventListener('resize', req); upd();
  its.forEach(function(b, i){ b.addEventListener('click', function(){
    if (!mq.matches) return;
    var top = parseFloat(getComputedStyle(pin).top) || 0, y = run.getBoundingClientRect().top + scrollY - top + span() * (i + .02) / n;
    scrollTo({top: y, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  }); });
})();


// Old way vs Arrow wipe (Dec 8): drag anywhere on the picture, or arrow-key the hidden range, to move the divider.
// When it first comes into view the divider sweeps from the old way to the middle once; reduced motion skips that.
(function(){document.querySelectorAll('[data-vs]').forEach(function(root){
  var st=root.querySelector('.vs-stage'),r=root.querySelector('.vs-in'),nw=root.querySelector('.vs-new');if(!st||!r)return;
  var rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches,anim=0,touched=false,cur=50,drag=null;
  function txt(v){return v>85?'Mostly the old way':v<15?'Mostly Arrow':'Half the old way, half Arrow';}
  function set(v){cur=Math.max(0,Math.min(100,v));root.style.setProperty('--vx',cur.toFixed(2));r.value=Math.round(cur);r.setAttribute('aria-valuetext',txt(cur));}
  function go(to,ms){cancelAnimationFrame(anim);if(rm){set(to);return;}var from=cur,t0=performance.now();
    (function step(t){var k=Math.min(1,(t-t0)/ms),e=1-Math.pow(1-k,3);set(from+(to-from)*e);if(k<1)anim=requestAnimationFrame(step);})(t0);}
  function at(e){var b=st.getBoundingClientRect();return (e.clientX-b.left)/b.width*100;}
  st.addEventListener('pointerdown',function(e){if(e.button>0)return;touched=true;cancelAnimationFrame(anim);drag={x:e.clientX,y:e.clientY,on:e.pointerType==='mouse'};
    if(drag.on){st.setPointerCapture(e.pointerId);root.classList.add('drag');set(at(e));}});
  st.addEventListener('pointermove',function(e){if(!drag)return;
    if(!drag.on){if(Math.abs(e.clientX-drag.x)>6&&Math.abs(e.clientX-drag.x)>Math.abs(e.clientY-drag.y)){drag.on=true;st.setPointerCapture(e.pointerId);root.classList.add('drag');}else return;}
    set(at(e));});
  function end(e){if(drag&&!drag.on&&e.type==='pointerup')go(at(e),300);drag=null;root.classList.remove('drag');}
  st.addEventListener('pointerup',end);st.addEventListener('pointercancel',end);
  r.addEventListener('input',function(){touched=true;cancelAnimationFrame(anim);set(+r.value);});
  set(50);
  if(!rm&&'IntersectionObserver' in window){set(96);var io=new IntersectionObserver(function(es){if(es[0].isIntersecting){io.disconnect();
    setTimeout(function(){if(!touched)go(50,1800);},500);}},{threshold:.55});io.observe(st);}
});})();

// Home module tour (Dec 9, Yaniv: no zoom, show all the modules, a vertical list on the left as you scroll).
// Tapping a module shows its screen. On wide screens (.hmj) the list and screen stay pinned and the scroll steps down the
// list. Measurements are guarded so an early or odd window size (Safari's preloaded or restored tabs) can't leave it
// broken, and any error drops back to the plain tap-to-switch layout.
(function(){var st=document.querySelector('[data-hm]');if(!st)return;
  var hm=st.querySelector('.hm'),btns=[].slice.call(st.querySelectorAll('.hm-i')),scs=[].slice.call(st.querySelectorAll('.hm-s')),phs=[].slice.call(st.querySelectorAll('.hm-m')),
    hdr=document.querySelector('.hdr'),root=document.documentElement,
    n=btns.length,cur=-2,on=false,raf=0,step=0,warm={},live=false,picked=false,
    // The film (Dec 11): the product tour plays in the window first. zs is the scroll spent zooming into it (wide screens).
    film=st.querySelector('[data-hv]'),vid=film&&film.querySelector('video'),playBtn=film&&film.querySelector('[data-hv-play]'),win=st.querySelector('.hm-win'),
    zs=0,zt=null,zl=-1,loud=false,filmVis=!!film,seen=false,rm=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
  function vplay(){if(!vid)return;var p=vid.play();if(p&&p.catch)p.catch(function(){});}
  // The film stays still on its poster until someone presses Play; it only ever plays with sound.
  function vsync(){if(!vid||loud)return;vid.pause();}
  function setFilm(v){v=!!film&&(v||loud);if(v===filmVis)return;filmVis=v;film.classList.toggle('on',v);st.classList.toggle('hm-film',v);if(v)show(-1);else{if(cur<0)show(0);if(!on)setLive(true);}vsync();}
  // The portrait hands off to the iPhone once the tour starts (wide screens; CSS only shows the portrait above 1100px).
  function setLive(v){if(v===live)return;live=v;hm.classList.toggle('hm-live',v);}
  function warmUp(i){if(i<0||i>=n||warm[i])return;warm[i]=1;var im=scs[i].querySelector('img');if(im&&im.loading==='lazy')im.loading='eager';var pm=phs[i]&&phs[i].querySelector('img');if(pm&&pm.loading==='lazy')pm.loading='eager';}
  function show(i){if(i===cur)return;cur=i;
    btns.forEach(function(b,j){var o=j===i;b.classList.toggle('on',o);b.setAttribute('aria-pressed',o?'true':'false');});
    scs.concat(phs).forEach(function(el){el.classList.toggle('on',+el.dataset.i===i);});warmUp(Math.max(0,i));warmUp(i+1);}
  function ok(x){return typeof x==='number'&&isFinite(x);}
  // z: the page's CSS zoom (html is zoomed on very wide screens), so layout px and on-screen px can be told apart.
  function zoom(){var r=hm.getBoundingClientRect().width,w=hm.offsetWidth;return w>0&&ok(r)&&r>0?r/w:1;}
  function hdrH(){return hdr?hdr.getBoundingClientRect().height:72;}
  function off(){on=false;zs=0;root.classList.remove('hmj');['--hh','--step','--hdr','--fill','--ww','--wh','--lift','--zsp','--za','--zx','--zy','--zk'].forEach(function(k){st.style.removeProperty(k);});}
  function measure(){try{
    var wide=innerWidth>900&&innerHeight>500&&innerWidth>innerHeight*1.15&&!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
    if(!wide){off();return;}
    var z=zoom(),hd=(hdr?hdr.offsetHeight:72),fill=Math.floor(innerHeight/z-hd);
    var win=st.querySelector('.hm-win'),scr=st.querySelector('.hm-scr'),bar=win&&scr?win.offsetHeight-scr.offsetHeight:32;
    var ww=Math.floor((fill-64-bar)*2400/1517);step=Math.round(fill*.42);
    if(!ok(fill)||fill<=200||!ok(step)||step<=0||!ok(ww)){off();return;}
    st.style.setProperty('--hdr',hd+'px');st.style.setProperty('--fill',fill+'px');st.style.setProperty('--ww',ww+'px');
    st.style.setProperty('--step',step+'px');st.style.setProperty('--hh',fill+'px');
    if(!on){on=true;root.classList.add('hmj');}
    if(win&&win.offsetHeight>0)st.style.setProperty('--wh',win.offsetHeight+'px');
    // How far the tour's first row sits below the top of the pinned box; the stage moves up by that much.
    var side=st.querySelector('.hm-side'),top=Infinity;[win,side].forEach(function(el){if(el&&el.offsetHeight>0)top=Math.min(top,el.getBoundingClientRect().top);});
    var lift=(top-hm.getBoundingClientRect().top)/z;st.style.setProperty('--lift',(ok(lift)&&lift>0?Math.round(lift):0)+'px');
    // The zoom into the film: measured with the window at rest, it scales about its centre until it fills the screen
    // (all of the video stays in view) and moves to the middle of the pinned box.
    if(film){zs=Math.round(fill*1.5);st.style.setProperty('--zsp',zs+'px');st.style.setProperty('--za',0);
      // Dec 11, Yaniv: "the motions are kind of bouncing around". The zoom now lands straight in the tour's own layout:
      // targets are measured for both layouts (portrait beside the window, and the tour's wider window), and the layout
      // swaps while the film fills the screen, so nothing grows or shrinks again after the zoom settles.
      var was=live;hm.classList.add('hm-nt');
      zt=[false,true].map(function(L){hm.classList.toggle('hm-live',L);
        var wr=win.getBoundingClientRect(),hr=hm.getBoundingClientRect(),k=Math.min(innerWidth/wr.width,(fill-24)*z/wr.height);
        return {k:k,w:wr.width,x:Math.round((hr.left+hr.width/2-(wr.left+wr.width/2))/z),y:Math.round((hr.top+hr.height/2-(wr.top+wr.height/2))/z)};});
      // Same size on screen at full zoom in both layouts, so the swap can't be seen.
      var fw=Math.min(zt[0].k*zt[0].w,zt[1].k*zt[1].w);zt.forEach(function(t){t.k=fw/t.w;});
      hm.classList.toggle('hm-live',was);void hm.offsetWidth;hm.classList.remove('hm-nt');zl=-1;
      if(!zt.every(function(t){return ok(t.k)&&t.k>1&&ok(t.x)&&ok(t.y);}))zs=0;}
    tick();}catch(e){off();}}
  // Apply one layout's zoom target; swapped while the window covers the screen, so without transitions.
  function zset(L,still){if(L===zl)return;zl=L;if(still)hm.classList.add('hm-nt');setLive(!!L);var t=zt[L];
    st.style.setProperty('--zk',t.k.toFixed(4));st.style.setProperty('--zx',t.x+'px');st.style.setProperty('--zy',t.y+'px');
    if(still){void hm.offsetWidth;requestAnimationFrame(function(){hm.classList.remove('hm-nt');});}}
  function tick(){raf=0;if(!on)return;try{var z=zoom(),d=(hdrH()-st.getBoundingClientRect().top)/z;
    if(d<-step*.5)picked=false;
    // Film phase: up over the first 35% of the zoom span, full screen to 65%, back down by the end.
    var f=zs?Math.max(0,Math.min(1,d/zs)):1,a=f<.35?f/.35:(f<.65?1:(1-f)/.35);a=Math.max(0,Math.min(1,a));a=.5-.5*Math.cos(Math.PI*a);
    var za=picked&&!loud?0:a;st.style.setProperty('--za',za.toFixed(4));
    if(zs)zset(picked||f>=.5?1:0,za>.98);
    setFilm(loud||(!picked&&d<zs));
    if(!filmVis){var i=Math.floor((d-zs)/step+.35);if(!ok(i))i=0;show(Math.max(0,Math.min(n-1,i)));}
    if(!zs)setLive(!filmVis&&(picked||d-zs>step*.15));}catch(e){off();}}
  btns.forEach(function(b,j){b.addEventListener('click',function(){
    if(loud){loud=false;vid.pause();quiet();}
    if(on){var z=zoom(),y=scrollY+st.getBoundingClientRect().top-hdrH()+(zs+j*step+2)*z;
      scrollTo({top:y,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}
    picked=true;setFilm(false);setLive(true);show(j);});});
  function quiet(){if(!vid)return;vid.pause();try{vid.currentTime=0;}catch(e){}vid.controls=false;vid.muted=true;vid.loop=true;film.classList.remove('hm-loud');}
  if(film){
    if('IntersectionObserver' in window)new IntersectionObserver(function(es){seen=es[0].isIntersecting;vsync();},{threshold:.2}).observe(win);else{seen=true;vsync();}
    playBtn.addEventListener('click',function(){
      try{if(typeof arrowSound==='function')arrowSound();}catch(e){}
      document.dispatchEvent(new CustomEvent('arrow:play',{detail:film}));  // only one recording plays at a time
      loud=true;film.classList.add('hm-loud');setFilm(true);vid.muted=false;vid.loop=false;vid.controls=true;vid.currentTime=0;vplay();
      // Pinned: bring the film to full screen while it plays.
      if(on&&zs){var z=zoom(),d=(hdrH()-st.getBoundingClientRect().top)/z;if(d<zs*.35||d>zs*.65)scrollTo({top:scrollY+(zs*.5-d)*z,behavior:rm.matches?'auto':'smooth'});}});
    document.addEventListener('arrow:play',function(e){if(e.detail!==film&&loud)vid.pause();});
    // When the film ends, the window hands over to the modules, starting with Charts, ready to click through.
    vid.addEventListener('ended',function(){if(!loud)return;loud=false;quiet();picked=true;setFilm(false);setLive(true);show(0);
      if(on){var z=zoom(),y=scrollY+st.getBoundingClientRect().top-hdrH()+(zs+2)*z;scrollTo({top:y,behavior:rm.matches?'auto':'smooth'});}});
    if(rm.addEventListener)rm.addEventListener('change',function(){measure();vsync();});
  }
  addEventListener('scroll',function(){if(!raf)raf=requestAnimationFrame(tick);},{passive:true});
  addEventListener('resize',function(){requestAnimationFrame(measure);});
  addEventListener('load',measure);addEventListener('pageshow',measure);
  document.addEventListener('visibilitychange',function(){if(!document.hidden)measure();});
  // Not pinned (reduced motion, or a short or narrow window): the hand-off happens once the tour is mostly in view.
  if('IntersectionObserver' in window){var lio=new IntersectionObserver(function(es){if(!on&&es[0].isIntersecting)setTimeout(function(){if(!on&&!filmVis)setLive(true);},700);},{threshold:.6});lio.observe(hm);}
  if(film){filmVis=false;setFilm(true);}else show(0);measure();})();

/* Tap to Pay on iPhone (tap.py): the four screens play in turn while the section is on screen; the steps jump to one.
   With reduced motion nothing plays by itself and the screens switch without animation. */
[].forEach.call(document.querySelectorAll('[data-tp]'), function(root){
  var scr = root.querySelector('.tp-scr'), btns = root.querySelectorAll('[data-go]');
  var HOLD = [2800, 3400, 1600, 3800], cur = +scr.dataset.on, timer = null, touched = false;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function show(i){ cur = i; scr.dataset.on = i; [].forEach.call(btns, function(b, j){ b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); }); }
  function tick(){ timer = setTimeout(function(){ show((cur + 1) % 4); tick(); }, HOLD[cur]); }
  function stop(){ clearTimeout(timer); timer = null; }
  [].forEach.call(btns, function(b){ b.addEventListener('click', function(){ touched = true; stop(); show(+b.dataset.go); }); });
  if (reduce || !('IntersectionObserver' in window)) return;
  show(0);
  new IntersectionObserver(function(es){ var e = es[0]; if (touched) return; if (e.isIntersecting && !timer) tick(); else if (!e.isIntersecting) stop(); }, { threshold: .4 }).observe(root);
});

/* Home "From a dozen vendors to one system" (lp.oldway): Today / With Arrow. Each tile gets the offset to the stage's
   centre so it can fold into the Arrow icon. Scrolling it into view plays it once, unless motion is reduced or the
   visitor already chose. */
(function(){var root=document.querySelector('[data-vd]');if(!root)return;
  var stage=root.querySelector('.vd-stage'),tiles=[].slice.call(root.querySelectorAll('.vd-t')),btns=[].slice.call(root.querySelectorAll('[data-go]')),
    touched=false,reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  function place(){var cx=stage.offsetWidth/2,cy=stage.offsetHeight/2;
    tiles.forEach(function(t){var x=t.offsetLeft+t.offsetWidth/2,y=t.offsetTop+t.offsetHeight/2;
      t.style.setProperty('--dx',Math.round(cx-x)+'px');t.style.setProperty('--dy',Math.round(cy-y)+'px');});}
  function set(on){root.setAttribute('data-on',on?'1':'0');btns.forEach(function(b){b.setAttribute('aria-pressed',(+b.dataset.go===on)?'true':'false');});}
  btns.forEach(function(b){b.addEventListener('click',function(){touched=true;set(+b.dataset.go);});});
  place();addEventListener('resize',function(){requestAnimationFrame(place);});addEventListener('load',place);
  if(reduce||!('IntersectionObserver' in window))return;
  var io=new IntersectionObserver(function(es){if(es[0].isIntersecting){io.disconnect();
    setTimeout(function(){if(!touched)set(1);},900);}},{threshold:.6});io.observe(stage);})();

// Inside Arrow (the whole platform under the vendors panel): the five groups rise in once. Not with reduced motion.
(function(){var g=document.querySelector('.vd-gs');if(!g||!('IntersectionObserver' in window))return;
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  g.classList.add('rise');var io=new IntersectionObserver(function(es){if(es[0].isIntersecting){io.disconnect();g.classList.add('in');}},{threshold:.15});io.observe(g);})();

/* Languages Anna speaks (langs.py): tap a language to hear Anna's greeting in it; it steps through them on its own while
   in view, until the visitor taps one or hovers. Not with reduced motion. The full list filters as you type. */
(function(){var root=document.querySelector('[data-lg]');if(!root)return;
  var tpl=[].slice.call(root.querySelectorAll('template[data-l]')),btns=[].slice.call(root.querySelectorAll('.lg-b')),
    say=root.querySelector('.lg-say'),tn=root.querySelector('.lg-tn'),cur=0,timer=null,touched=false,hover=false,
    reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  function put(i){var t=tpl[i],q=document.createElement('span');q.className='lg-q';q.lang=t.dataset.l;if(t.dataset.r==='1')q.dir='rtl';
    q.textContent=t.content?t.content.textContent:t.textContent;say.innerHTML='';say.appendChild(q);tn.textContent=t.dataset.n;}
  function show(i){if(i===cur)return;cur=i;btns.forEach(function(b,j){b.setAttribute('aria-pressed',j===i?'true':'false');});
    if(reduce){put(i);return;}say.classList.add('out');setTimeout(function(){put(i);requestAnimationFrame(function(){say.classList.remove('out');});},200);}
  function tick(){timer=setTimeout(function(){if(!hover)show((cur+1)%tpl.length);tick();},3400);}
  function stop(){clearTimeout(timer);timer=null;}
  btns.forEach(function(b){b.addEventListener('click',function(){touched=true;stop();show(+b.dataset.i);});});
  root.addEventListener('pointerenter',function(){hover=true;});root.addEventListener('pointerleave',function(){hover=false;});
  if(!reduce&&'IntersectionObserver' in window){
    say.setAttribute('aria-live','off');  // don't read every automatic step aloud; a tap turns announcements back on
    btns.forEach(function(b){b.addEventListener('click',function(){say.setAttribute('aria-live','polite');});});
    new IntersectionObserver(function(es){if(touched)return;if(es[0].isIntersecting&&!timer)tick();else if(!es[0].isIntersecting)stop();},{threshold:.5}).observe(root);}
  var all=document.querySelector('.lg-all');if(!all)return;
  var inp=all.querySelector('input'),lis=[].slice.call(all.querySelectorAll('.lg-list li')),none=all.querySelector('.lg-none');
  function norm(s){return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');}
  inp.addEventListener('input',function(){var v=norm(inp.value.trim()),n=0;
    lis.forEach(function(li){var ok=!v||norm(li.textContent).indexOf(v)>-1;li.hidden=!ok;if(ok)n++;});none.hidden=n>0;});
})();


// Home platform tour (homeparts.platform_hero, Dec 14). Wide screens with motion allowed: the section pins under the
// header; the first stretch of scroll blurs the headline away while the window rises and grows to fill the screen, the
// next holds it on the film's poster with the Play button, and the rest steps through every screen of the four sections.
// Anywhere else nothing moves on its own: the film shows first and the sections switch on tap.
(function(){var sec=document.querySelector('[data-pt]');if(!sec)return;
  // Dec 14 (later): the four sections are a sidebar left of the window (every feature listed under EMR, RCM, CRM and
  // Ops & Finance). Pinned, the window zooms from under the headline to its spot right of the sidebar, which fades in.
  var copy=sec.querySelector('.pt-copy'),side=sec.querySelector('.pt-side'),
    cs=[].slice.call(sec.querySelectorAll('.pt-c')),
    scs=[].slice.call(sec.querySelectorAll('.pt-s')),phs=[].slice.call(sec.querySelectorAll('.pt-m')),
    film=sec.querySelector('[data-pt-film]'),vid=film&&film.querySelector('video'),play=film&&film.querySelector('[data-pt-play]'),
    hdr=document.querySelector('.hdr'),rm=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false},
    pin=sec.querySelector('.pt-pin'),cap=sec.querySelector('.pt-cap'),
    n=scs.length,cur=-2,on=false,mob=false,raf=0,H=0,Z=0,T0=0,S=0,D0=0,X=0,loud=false,warm={},
    // Dec 18, Yaniv ("get rid of the videos for now", "don't give me all overwhelming screens"): the film is optional.
    // Without one the window opens on the first screen, the menu slides in straight after the zoom, and the screens step
    // from there. A short exit at the end of the pin (--x) eases the window down and the menu out before the page moves on.
    F=film?-1:0,
    // Dec 18 (later), Yaniv: "The left side is awkward I just want it to be one page you scroll through". With data-pt-solo
    // the window stays centred the whole way (no side menu): it zooms in, then steps through the screens with a caption under it.
    SOLO=sec.hasAttribute('data-pt-solo');
  function ok(x){return typeof x==='number'&&isFinite(x);}
  function hdrH(){return hdr?hdr.getBoundingClientRect().height:64;}
  // Dec 17: html gets zoom:1.15 from 1920px up, so a CSS px is no longer a viewport px (and 100vh is zoomed too). Do the layout maths in the
  // units getBoundingClientRect and scrollY use, and divide by U when writing lengths into CSS, or the window drifts
  // off the centre line of the headline and buttons.
  var U=1,VW=0,VH=0,prb=null;
  function units(){if(!prb){prb=document.createElement('div');prb.setAttribute('aria-hidden','true');prb.style.cssText='position:fixed;left:0;top:0;width:100px;height:100vh;visibility:hidden;pointer-events:none';document.body.appendChild(prb);}
    var b=prb.getBoundingClientRect();U=b.width/100||1;VH=b.height/U||innerHeight;VW=document.documentElement.getBoundingClientRect().width||innerWidth;}
  function px(v){return (v/U).toFixed(2)+'px';}
  function warmUp(i){if(i<0||i>=n||warm[i])return;warm[i]=1;[scs[i],sec.querySelector('.pt-m[data-i="'+i+'"]')].forEach(function(el){var im=el&&el.querySelector('img');if(im&&im.loading==='lazy')im.loading='eager';});}
  // i = -1 shows the film; 0..n-1 a screen
  function show(i){if(i===cur)return;cur=i;
    if(film)film.classList.toggle('on',i<0);scs.forEach(function(el,j){el.classList.toggle('on',j===i);});
    if(i<0){cue(true);}else phs.forEach(function(el){el.classList.toggle('on',el.dataset.i!=null&&+el.dataset.i===i);});
    cs.forEach(function(c,j){c.setAttribute('aria-pressed',j===i?'true':'false');});
    if(cap&&i>=0&&cs[i]){var g=cs[i].closest('.pt-g');cap.firstChild.textContent=(g?g.querySelector('.pt-gh').textContent+' \u00b7 ':'')+cs[i].querySelector('b').textContent;cap.lastChild.textContent=cs[i].querySelector('span').textContent;}
    if(i>=0&&loud)quiet();warmUp(Math.max(0,i));warmUp(i+1);}
  // the iPhone follows the film: data-cues lists "second:screen" pairs, the last one reached is shown
  var cues=(sec.dataset.cues||'').split(',').map(function(c){var p=c.split(':');return {t:+p[0],f:p[1]};}).filter(function(c){return ok(c.t)&&c.f;}),cf='';
  function cue(force){if(cur>=0||!cues.length||!vid)return;var t=vid.currentTime||0,f=cues[0].f;
    for(var k=0;k<cues.length;k++){if(cues[k].t<=t+.05)f=cues[k].f;}
    if(f===cf&&!force)return;cf=f;phs.forEach(function(el){el.classList.toggle('on',el.dataset.f===f);});
    var nx=sec.querySelector('.pt-mf.on'),im=nx&&nx.querySelector('img');if(im&&im.loading==='lazy')im.loading='eager';
    cues.forEach(function(c){var el=sec.querySelector('.pt-mf[data-f="'+c.f+'"] img');if(el&&el.loading==='lazy'&&c.t<=t+12)el.loading='eager';});}
  // Dec 17, Yaniv ("takes some time to load the video"): start buffering as soon as someone heads for the play
  // button (pointer over the window, focus or a touch), so the first frames are in by the time they click.
  function warmFilm(){if(vid.preload!=='auto'){vid.preload='auto';try{vid.load();}catch(e){}}}
  if(film){['pointerenter','touchstart','focusin'].forEach(function(t){film.addEventListener(t,warmFilm,{passive:true,once:true});});
  vid.addEventListener('timeupdate',function(){cue(false);});vid.addEventListener('seeked',function(){cue(false);});}
  // Dec 15, Yaniv: "the iphone should also be live with the video". Phones get the same pinned film, big and centred,
  // with the screens stepping by under it (a caption names each one). The feature list moves just below the section
  // so it reads as a normal list after the tour.
  function outSide(o){if(o){if(side.parentNode!==sec.parentNode){sec.parentNode.insertBefore(side,sec.nextSibling);side.classList.add('pt-out');}}
    else if(side.parentNode!==pin){pin.appendChild(side);side.classList.remove('pt-out');}}
  function off(){on=false;mob=false;outSide(false);copy.style.visibility='';sec.classList.remove('pt-pinned','pt-live','pt-son','pt-mob','pt-solo');['--pt-h','--pt-top','--pt-ph','--pt-cy','--fx','--fy','--fw','--fh','--sx','--sw','--sy','--p','--q','--s','--tx','--ty','--x'].forEach(function(k){sec.style.removeProperty(k);});}
  // Dec 15, Yaniv: "I want the video demo still centered like Ona when you scroll down and watch the video, then if you
  // keep scrolling you get the menu on the left and the photo on the right". Two resting places for the window: big and
  // centred for the film (C), then smaller and right of the feature menu for the screens (R). The scroll drives both
  // moves: --p zooms from under the headline to C, --q slides from C to R while the menu fades in.
  var G={};
  function lerp(a,b,t){return a+(b-a)*t;}
  function ease(t){t=Math.max(0,Math.min(1,t));return .5-.5*Math.cos(Math.PI*t);}
  function measure(){try{
    var hd=hdrH(),wide=innerWidth>900&&innerHeight>560&&!rm.matches,ph=!wide&&innerHeight>=560&&!rm.matches;
    if(!wide&&!ph){off();if(cur<-1)show(F);return;}
    units();H=Math.floor(VH-hd);mob=ph;outSide(mob||SOLO);
    sec.classList.add('pt-pinned');sec.classList.toggle('pt-mob',mob);sec.classList.toggle('pt-solo',SOLO&&!mob);on=true;
    sec.style.setProperty('--pt-top',px(hd));sec.style.setProperty('--pt-ph',px(H));
    var topR=mob?16:28,botR=mob?110:60,mar=mob?12:Math.max(32,VW*.04),sw=Math.round(Math.max(220,Math.min(290,VW*.2))),gap=40,bar=30,ar=3024/1912,
      oh=mob?.03:.13,ohC=mob?.03:.04,room=H-topR-botR,ks0=mob?1:.88;  // phones keep room under the window for the caption  // the iPhone hangs past the window's right edge by about 3% of its width
    // C: centred, as big as fits
    var fwC=Math.min((VW-2*mar)/(1+ohC),ks0*(room-bar)*ar,ks0*1400*U),fhC=fwC/ar+bar,fxC=Math.round((VW-fwC)/2),fyC=Math.round(topR+(room-fhC)/2);
    // R: right of the menu, the pair centred on the screen
    var fw=Math.min((VW-2*mar-sw-gap)/(1+oh),ks0*(room-bar)*ar,ks0*1400*U),fh=fw/ar+bar,x0=Math.round((VW-(sw+gap+fw*(1+oh)))/2),fx=x0+sw+gap,fy=Math.round(topR+(room-fh)/2);
    sec.style.setProperty('--fw',px(fwC));sec.style.setProperty('--fx',px(fxC));sec.style.setProperty('--fy',px(fyC));sec.style.setProperty('--fh',px(mob||SOLO?fhC:fh));
    sec.style.setProperty('--sx',px(x0));sec.style.setProperty('--sw',px(sw));sec.style.setProperty('--sy',px(fy));
    var ks=fw/fwC;G={ks:ks,txs:fx-fxC-fwC*(1-ks)/2,tys:fy-fyC};
    // the start: under the headline, a little narrower (like a page you are about to open)
    var cy=Math.max(24,Math.round(H*.07));sec.style.setProperty('--pt-cy',px(cy));
    var cb=cy+copy.getBoundingClientRect().height,w0=Math.min(fwC*.9,VW-2*mar);G.k0=w0/fwC;G.dy0=Math.max(0,cb+40-fyC);
    // the scroll story: zoom (Z), watch, slide to the menu (Q0 to Q1), then one step (S) per screen from T0
    Z=Math.round(H*.9);T0=Math.round(H*1.95);S=Math.round(H*.5);G.q0=Math.round(H*1.45);G.q1=Math.round(H*1.85);X=0;
    if(!film){G.q0=Math.round(H*.95);G.q1=Math.round(H*1.4);T0=G.q1;S=Math.round(H*.7);X=Math.round(H*.45);}
    if(SOLO&&!mob&&!film){T0=Z;S=Math.round(H*.35);X=0;}  // one screen: zoom in, hold a moment, then the page scrolls on
    // the header sits over the top of the page, so the section is already pinned at the very top: count from there
    D0=Math.max(0,hdrH()-(sec.getBoundingClientRect().top+scrollY));
    sec.style.setProperty('--pt-h',px(H+D0+T0+n*S+X+Math.round(H*.1)));
    tick();}catch(e){off();}}
  function dist(){return hdrH()-sec.getBoundingClientRect().top-D0;}
  function tick(){raf=0;if(!on)return;try{var d=dist();
    var f=ease(d/Z),q=(loud||mob||SOLO)?0:ease((d-G.q0)/(G.q1-G.q0));
    var xe=X?ease((d-T0-n*S)/X):0,qg=q*(1-xe);  // on the way out the window glides back to the centre as the menu fades
    var sc=lerp(lerp(G.k0,1,f),G.ks,qg),tx=qg*G.txs,ty=lerp(G.dy0*(1-f),G.tys,qg);
    sec.style.setProperty('--p',f.toFixed(4));sec.style.setProperty('--q',q.toFixed(4));
    sec.style.setProperty('--s',sc.toFixed(4));if(X)sec.style.setProperty('--x',xe.toFixed(4));sec.style.setProperty('--tx',px(tx));sec.style.setProperty('--ty',px(ty));
    copy.style.visibility=f>.62?'hidden':'';
    sec.classList.toggle('pt-son',q>.02);
    sec.classList.toggle('pt-live',d>=T0-H*.12&&!loud);
    if(loud&&d>G.q0){quiet();}
    if(loud||d<T0)show(F);else{var i=Math.floor((d-T0)/S);show(ok(i)?Math.max(0,Math.min(n-1,i)):0);}
    }catch(e){off();}}
  function go(j){
    if(on){var y=scrollY+sec.getBoundingClientRect().top-hdrH()+D0+T0+j*S+2;scrollTo({top:y,behavior:rm.matches?'auto':'smooth'});}
    else show(j);}
  cs.forEach(function(c,j){c.addEventListener('click',function(){go(j);});});
  function quiet(){loud=false;vid.pause();vid.controls=false;vid.muted=true;film.classList.remove('loud');sec.classList.remove('pt-playing');}
  if(play)play.addEventListener('click',function(){
    try{if(typeof arrowSound==='function')arrowSound();}catch(e){}
    document.dispatchEvent(new CustomEvent('arrow:play',{detail:film}));  // only one recording plays at a time
    loud=true;film.classList.add('loud');sec.classList.add('pt-playing');cur=-2;show(-1);vid.muted=false;vid.controls=true;try{vid.currentTime=0;}catch(e){}
    var p=vid.play();if(p&&p.catch)p.catch(function(){});
    if(on){var d=dist(),t=Math.round((Z+G.q0)/2);if(Math.abs(d-t)>H*.3)scrollTo({top:scrollY+(t-d),behavior:rm.matches?'auto':'smooth'});}
    sec.classList.remove('pt-live');});
  document.addEventListener('arrow:play',function(e){if(e.detail!==film&&loud)quiet();});
  // when the film ends, the window turns to the first screen (EMR, Charts)
  if(vid)vid.addEventListener('ended',function(){if(!loud)return;quiet();try{vid.currentTime=0;}catch(e){}go(0);if(on)tick();});
  addEventListener('scroll',function(){if(!raf)raf=requestAnimationFrame(tick);},{passive:true});
  addEventListener('resize',function(){requestAnimationFrame(measure);});
  addEventListener('load',measure);addEventListener('pageshow',measure);
  if(rm.addEventListener)rm.addEventListener('change',measure);
  show(F);measure();})();

/* Dec 20: the white bar above the header (build.abar). Close hides it for good on this browser. While it is on
   screen, --abar holds how much of it shows, so the desktop menus open just under the header. */
(() => {
  const bar = document.getElementById('abar'); if (!bar) return;
  const root = document.documentElement;
  const set = () => { const h = bar.isConnected ? Math.max(0, Math.round(bar.getBoundingClientRect().bottom)) : 0; root.style.setProperty('--abar', h + 'px'); };
  bar.querySelector('.abar-x').addEventListener('click', () => { try { localStorage.setItem('arrow_abar', 'closed'); } catch {} bar.remove(); set(); });
  set(); addEventListener('scroll', set, { passive: true }); addEventListener('resize', set);
})();

/* Phones: a long list of rows shows its first four, or six feature names, with a button that opens the rest. */
(function(){
  if (!window.matchMedia('(max-width:739px)').matches) return;
  function trim(box, items, keep){
    if (items.length < keep + 2) return;
    items.slice(keep).forEach(function(n){ n.classList.add('trim-x'); });
    box.classList.add('trim');
    var b = document.createElement('button'); b.type = 'button'; b.className = 'trim-b'; b.textContent = 'Show all ' + items.length;
    b.addEventListener('click', function(){ box.classList.remove('trim'); items[keep].tabIndex = -1; items[keep].focus({ preventScroll: true }); b.remove(); });
    box.after(b);
  }
  document.querySelectorAll('main .sx-grid:not(.pgrid)').forEach(function(g){ trim(g, [].slice.call(g.querySelectorAll(':scope > div.sx-g')), 4); });
  document.querySelectorAll('main .pw-grid').forEach(function(g){ trim(g, [].slice.call(g.children), 4); });
  document.querySelectorAll('main .ex-i').forEach(function(i){
    var l = i.closest('ul,ol'); if (l.dataset.trim) return; l.dataset.trim = '1';
    trim(l, [].slice.call(l.children), 6);
  });
})();

/* Dec 22: the clock on the scribe picture ticks while it is on screen (devices.live_bars). */
(function(){
  var c=document.querySelectorAll('[data-lv]');if(!c.length||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var t0=Date.now();setInterval(function(){if(document.hidden)return;var s=84+Math.floor((Date.now()-t0)/1000)%516,x=Math.floor(s/60)+':'+('0'+s%60).slice(-2);
    c.forEach(function(e){e.textContent=x;});},1000);
})();
