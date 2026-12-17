/* Arrow for Surgery /tour: plays the demo's scenes, and the film's whole timeline with ?film (surgery-src/tour.py). */
(function () {
  var T = window.TOUR, root = document.documentElement;
  var film = /[?&]film\b/.test(location.search);
  var tv = document.querySelector('[data-tv]');
  if (!tv) return;
  var reduce = !film && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (film) root.classList.add('film');
  var cur = tv.querySelector('.tv-cur'), cap = tv.querySelector('.tv-cap');
  var S = [].map.call(tv.querySelectorAll('.ts'), function (el) {
    var g = el.dataset.gates ? el.dataset.gates.split(',').map(Number) : [];
    var items = [].slice.call(el.querySelectorAll('[data-t],[data-on],[data-bar],[data-out]'));
    items.forEach(function (x) { if (x.dataset.fx === 'type') x._txt = x.textContent; });
    return { el: el, k: el.dataset.s, start: +el.dataset.start, dur: +el.dataset.dur, gates: g, items: items,
      btns: g.map(function (_, i) { return el.querySelector('[data-gate-btn="' + i + '"]'); }) };
  });
  function cl(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ease(x) { x = cl(x); return x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }

  function draw(sc, t) {
    sc.items.forEach(function (el) {
      var d = el.dataset;
      if (d.t != null) {
        var t0 = +d.t, p = ease((t - t0) / .45), o = p;
        if (d.fx === 'type') {
          var n = Math.max(0, Math.round((t - t0) * (+d.cps || 38)));
          var s = el._txt.slice(0, n);
          if (el.textContent !== s) el.textContent = s;
          o = t >= t0 ? 1 : 0;
        } else if (d.fx === 'count') {
          var v = Math.round(+d.n * ease((t - t0) / 1.2));
          el.textContent = t >= t0 ? v : '';
          o = t >= t0 ? 1 : 0;
        } else if (!reduce) {
          el.style.transform = p < 1 && p > 0 ? 'translateY(' + ((1 - p) * 10).toFixed(1) + 'px)' : '';
        }
        if (d.out != null) o = Math.min(o, 1 - ease((t - +d.out) / .3));
        el.style.opacity = o.toFixed(3);
      } else if (d.out != null) {
        el.style.opacity = (1 - ease((t - +d.out) / .3)).toFixed(3);
      }
      if (d.on != null) el.classList.toggle('is-on', t >= +d.on);
      if (d.bar) { var ab = d.bar.split(',').map(Number); el.style.width = (100 * ease((t - ab[0]) / (ab[1] - ab[0]))).toFixed(1) + '%'; }
    });
  }

  // ------------------------------------------------------------ film: window.__seek(t) draws the frame at film time t
  if (film) {
    var lastPos = null;
    window.__dur = T.end;
    window.__seek = function (g) {
      S.forEach(function (sc, i) {
        var next = S[i + 1], vis = g >= sc.start && (!next || g < next.start + .5);
        sc.el.style.opacity = vis ? (i === 0 ? 1 : ease((g - sc.start) / .5)).toFixed(3) : 0;
        sc.el.style.zIndex = i;
        sc.el.style.visibility = vis ? 'visible' : 'hidden';
        if (vis) draw(sc, g - sc.start);
      });
      // the cursor moves to each gate's button and presses it
      var show = 0, x = 0, y = 0, ck = 0;
      S.forEach(function (sc) {
        sc.gates.forEach(function (gt, i) {
          var at = sc.start + gt, b = sc.btns[i];
          if (!b || g < at - 1.4 || g > at + .7) return;
          var r = b.getBoundingClientRect(), tr = tv.getBoundingClientRect();
          var bx = r.left - tr.left + r.width * .55, by = r.top - tr.top + r.height * .6;
          var p = ease((g - (at - 1.3)) / 1.05);
          x = bx + (1 - p) * 140; y = by + (1 - p) * 110;
          show = Math.min(ease((g - (at - 1.4)) / .25), 1 - ease((g - (at + .45)) / .25));
          ck = g >= at && g < at + .45 ? (g - at) / .45 : 0;
        });
      });
      cur.style.opacity = show.toFixed(3);
      cur.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
      cur.style.setProperty('--ck', ck ? (.4 + ck * 1.2).toFixed(2) : 0);
      cur.style.setProperty('--co', ck ? (1 - ck).toFixed(2) : 0);
      var c = null;
      T.caps.forEach(function (k) { if (g >= k[0] - .1 && g < k[1] + .25) c = k; });
      if (c) { if (cap.textContent !== c[2]) cap.textContent = c[2]; cap.style.opacity = Math.min(ease((g - c[0] + .1) / .2), 1 - ease((g - c[1] - .05) / .2)).toFixed(3); }
      else cap.style.opacity = 0;
    };
    window.__seek(0);
    return;
  }

  // ------------------------------------------------------------ demo
  var steps = T.steps, idx = 0, t = 0, last = 0, playing = false, sc = null, clicked = [], audio = null, visible = false;
  var side = document.querySelector('.tr-side');
  var stepBtns = [].slice.call(side.querySelectorAll('[data-go]'));
  var kick = side.querySelector('.tr-k'), h3 = side.querySelector('.tr-txt h3'), para = side.querySelector('.tr-p'), hint = side.querySelector('.tr-hint');
  var prev = side.querySelector('[data-prev]'), next = side.querySelector('[data-next]'), replay = side.querySelector('[data-replay]');
  var callAt = null;

  function stop() { if (audio) { audio.pause(); audio = null; } }
  function show(i) {
    stop();
    idx = Math.max(0, Math.min(steps.length - 1, i));
    var st = steps[idx];
    sc = S.filter(function (s) { return s.k === st.k; })[0];
    S.forEach(function (s) { s.el.classList.toggle('cur', s === sc); s.btns.forEach(function (b) { if (b) b.classList.remove('wait'); }); });
    t = 0; clicked = sc.gates.map(function () { return false; });
    callAt = sc.k === 'call' ? T.callAt - sc.start : null;
    kick.textContent = (idx + 1) + ' of ' + steps.length + ' \u00b7 ' + st.kick;
    h3.textContent = st.title; para.textContent = st.text; hint.textContent = '';
    stepBtns.forEach(function (b, j) { if (j === idx) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    prev.disabled = idx === 0; next.disabled = idx === steps.length - 1; next.classList.remove('ready');
    draw(sc, 0);
    playing = true; last = performance.now();
  }
  function gateIdx() { for (var i = 0; i < sc.gates.length; i++) if (!clicked[i] && t >= sc.gates[i] - .001) return i; return -1; }
  function tick(now) {
    var dt = Math.min(.1, (now - last) / 1000); last = now;
    if (playing && visible && sc) {
      var g = -1;
      for (var i = 0; i < sc.gates.length; i++) if (!clicked[i]) { g = i; break; }
      var speed = callAt != null && t >= callAt ? 1 : 1.5;
      var nt = t + dt * speed;
      if (g >= 0 && nt >= sc.gates[g]) {
        nt = sc.gates[g];
        var b = sc.btns[g];
        if (b && !b.classList.contains('wait')) { b.classList.add('wait'); hint.textContent = 'Press \u201c' + b.textContent.trim() + '\u201d to continue.'; }
      }
      if (audio && !audio.paused && callAt != null) nt = Math.max(nt, callAt + audio.currentTime);
      t = Math.min(nt, sc.dur);
      draw(sc, t);
      if (t >= sc.dur - .01) { playing = false; if (idx < steps.length - 1) { next.classList.add('ready'); hint.textContent = ''; } }
    }
    requestAnimationFrame(tick);
  }
  tv.addEventListener('click', function (e) {
    var b = e.target.closest('[data-gate-btn]');
    if (!b || !sc) return;
    var i = +b.dataset.gateBtn;
    if (clicked[i] || sc.btns[i] !== b) return;
    e.preventDefault();
    for (var j = 0; j <= i; j++) clicked[j] = true;
    t = Math.max(t, sc.gates[i]);
    b.classList.remove('wait'); hint.textContent = '';
    if (sc.k === 'call') {
      audio = new Audio('/audio/tour/call.mp3?v=' + (T.v || 1));
      audio.play().catch(function () { audio = null; });
    }
    playing = true;
  });
  stepBtns.forEach(function (b, j) { b.addEventListener('click', function () { show(j); }); });
  prev.addEventListener('click', function () { show(idx - 1); });
  next.addEventListener('click', function () { show(idx + 1); });
  replay.addEventListener('click', function () { show(idx); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (!visible) stop(); }, { threshold: .3 }).observe(tv);
  else visible = true;
  var pf = document.querySelector('[data-play-film]');
  if (pf) pf.addEventListener('click', function () { var v = document.querySelector('#film video'); if (v) setTimeout(function () { v.play().catch(function () {}); }, 400); });
  show(0);
  requestAnimationFrame(tick);
})();
