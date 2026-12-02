{
  // mega menus
  const hdr = document.querySelector('.hdr');
  const btns = [...document.querySelectorAll('[data-mega]')];
  const closeAll = () => btns.forEach(b => { b.setAttribute('aria-expanded', 'false'); document.getElementById(b.dataset.mega).classList.remove('open'); });
  btns.forEach(b => {
    b.addEventListener('click', e => {
      e.stopPropagation();
      const open = b.getAttribute('aria-expanded') === 'true';
      closeAll();
      if (!open) { b.setAttribute('aria-expanded', 'true'); document.getElementById(b.dataset.mega).classList.add('open'); }
    });
    if (matchMedia('(hover:hover) and (min-width:921px)').matches) {
      b.addEventListener('mouseenter', () => { closeAll(); b.setAttribute('aria-expanded', 'true'); document.getElementById(b.dataset.mega).classList.add('open'); });
    }
  });
  document.querySelectorAll('.mega').forEach(m => m.addEventListener('click', e => e.stopPropagation()));
  if (hdr) hdr.addEventListener('mouseleave', () => { if (matchMedia('(min-width:921px)').matches) closeAll(); });
  document.addEventListener('click', closeAll);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAll(); });
  const burger = document.querySelector('.burger');
  // on small screens each mega menu sits inline under its button; on desktop it floats from the header
  const mq = matchMedia('(max-width:920px)');
  const place = () => btns.forEach(b => { const m = document.getElementById(b.dataset.mega); if (mq.matches) b.after(m); else hdr.appendChild(m); });
  const closeMenu = () => { hdr.classList.remove('mopen'); document.body.classList.remove('menu-open'); if (burger) burger.setAttribute('aria-expanded', 'false'); closeAll(); };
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

  // demo booking
  const bf = document.getElementById('book-form');
  if (bf) {
    const days = document.getElementById('days'), slots = document.getElementById('slots');
    const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const d0 = new Date(); let out = [];
    for (let k = 1; out.length < 8; k++) { const d = new Date(d0); d.setDate(d0.getDate() + k); if (d.getDay() % 6) out.push(d); }
    days.innerHTML = out.map((d, k) => `<button type="button" class="day" aria-pressed="${k === 0}" data-d="${d.toDateString()}">${names[d.getDay()]}<b>${d.getDate()}</b></button>`).join('');
    const times = ['9:00 am', '9:30 am', '10:30 am', '11:00 am', '1:00 pm', '2:30 pm', '3:00 pm', '4:00 pm', '4:30 pm'];
    let pickDay = out[0].toDateString(), pickTime = '';
    const drawSlots = () => { slots.innerHTML = times.map(t => `<button type="button" class="slot" aria-pressed="${t === pickTime}">${t}</button>`).join(''); };
    drawSlots();
    days.addEventListener('click', e => { const b = e.target.closest('.day'); if (!b) return; days.querySelectorAll('.day').forEach(x => x.setAttribute('aria-pressed', x === b)); pickDay = b.dataset.d; });
    slots.addEventListener('click', e => { const b = e.target.closest('.slot'); if (!b) return; pickTime = b.textContent; drawSlots(); });
    bf.addEventListener('submit', e => {
      e.preventDefault();
      const msg = document.getElementById('book-msg');
      if (!pickTime) { msg.hidden = false; msg.textContent = 'Pick a time for your walkthrough.'; return; }
      const fd = new FormData(bf); const data = Object.fromEntries(fd.entries()); data.day = pickDay; data.time = pickTime;
      fetch('/api/lead', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'demo', ...data }) }).catch(() => {});
      bf.hidden = true;
      const ok = document.getElementById('book-ok'); ok.hidden = false;
      ok.querySelector('[data-when]').textContent = `${pickDay} at ${pickTime}`;
      ok.querySelector('[data-who]').textContent = data.email || '';
    });
  }
  // trial
  const tf = document.getElementById('trial-form');
  if (tf) tf.addEventListener('submit', e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(tf).entries());
    fetch('/api/lead', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'trial', ...data }) }).catch(() => {});
    tf.hidden = true; const ok = document.getElementById('trial-ok'); ok.hidden = false; ok.querySelector('[data-who]').textContent = data.email || '';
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
