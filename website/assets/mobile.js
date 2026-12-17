/* Mobile pass (Dec 10). iPhone and iPad behaviour that sits on top of site.js; see mobile.css for the why. */
(function(){
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  function still(){ return reduce && reduce.matches; }

  // Reduce Motion: every scripted smooth scroll on the site jumps instead.
  [[window,'scrollTo'],[window,'scrollBy'],[Element.prototype,'scrollTo'],[Element.prototype,'scrollBy'],[Element.prototype,'scrollIntoView']].forEach(function(p){
    var o = p[0], k = p[1], f = o[k]; if (typeof f !== 'function') return;
    o[k] = function(a){ if (still() && a && typeof a === 'object' && a.behavior === 'smooth') { var b = {}; for (var x in a) b[x] = a[x]; b.behavior = 'auto'; return f.call(this, b); } return f.apply(this, arguments); };
  });

  var phone = matchMedia('(max-width: 600px), (max-height: 500px) and (max-width: 920px)');
  var hdr = document.querySelector('.hdr');
  function hdrH(){ return hdr ? Math.round(hdr.getBoundingClientRect().height) : 64; }

  // Ask Anna tucks away while scrolling down on phones and comes back on the way up or at the end of the page.
  var lastY = scrollY, acc = 0;
  addEventListener('scroll', function(){
    var fab = document.querySelector('.chat-fab'); if (!fab) return;
    var y = scrollY, d = y - lastY; lastY = y;
    if (!phone.matches) { fab.classList.remove('mob-tuck'); return; }
    acc = (d > 0) === (acc > 0) ? acc + d : d;
    var end = y + innerHeight >= document.documentElement.scrollHeight - 80;
    if (y < 200 || end || acc < -24) fab.classList.remove('mob-tuck');
    else if (acc > 24) fab.classList.add('mob-tuck');
  }, { passive: true });

  // Typing on a phone: Ask Anna steps aside while a text field has focus, so it never covers the field or the
  // Book a demo form above the keyboard. Back as soon as focus leaves the field.
  function field(t){ return t && t.matches && t.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=submit]):not([type=button]),select,textarea'); }
  document.addEventListener('focusin', function(e){ if (phone.matches && field(e.target)) document.body.classList.add('mob-typing'); });
  document.addEventListener('focusout', function(e){ if (field(e.target)) document.body.classList.remove('mob-typing'); });

  // Home hero tour: pin the Mac window and iPhone under the header and show the module that scrolls up to them.
  (function(){
    var hm = document.querySelector('.hq .hm'); if (!hm) return;
    var dev = hm.querySelector('.hm-dev'), btns = [].slice.call(hm.querySelectorAll('.hm-i')), cur = -1, raf = 0;
    if (!dev || !btns.length) return;
    function pinned(){ return hm.classList.contains('hm-pin'); }
    function measure(){
      var narrow = innerWidth <= 900 && !document.documentElement.classList.contains('hmj');
      hm.style.setProperty('--mob-hdr', hdrH() + 'px');
      hm.classList.remove('hm-pin');
      // pin only when the pair leaves at least 55% of the screen for the list (iPhone and iPad in portrait)
      if (narrow && dev.offsetHeight + hdrH() < innerHeight * .45) hm.classList.add('hm-pin');
      tick();
    }
    // The pick moves through the list in step with the scroll: the first module when the list starts under the pinned
    // pair, the last one when the end of the list reaches the bottom of the screen. The picked row is always on screen.
    var side = hm.querySelector('.hm-side');
    function tick(){ raf = 0; if (!pinned() || !side) return;
      var top = dev.getBoundingClientRect().bottom, r = side.getBoundingClientRect();
      if (r.top > innerHeight || r.bottom < top) return;
      var span = r.height - (innerHeight - top) + 40;
      var p = span > 0 ? (top + 20 - r.top) / span : 1;
      // The film (Dec 11) keeps the window until the list starts moving, and never gives way while it plays with sound.
      var film = hm.querySelector('.hm-v');
      if (film && (film.classList.contains('hm-loud') || (film.classList.contains('on') && p <= .02))) return;
      var pick = Math.max(0, Math.min(btns.length - 1, Math.round(Math.max(0, Math.min(1, p)) * (btns.length - 1))));
      if (pick !== cur) { cur = pick; if (!btns[pick].classList.contains('on')) btns[pick].click(); }
    }
    // A tap picks that module; the scroll-driven pick takes over again once the list moves on.
    btns.forEach(function(b, i){ b.addEventListener('click', function(e){ if (e.isTrusted) cur = i; }); });
    addEventListener('scroll', function(){ if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
    addEventListener('resize', function(){ requestAnimationFrame(measure); });
    addEventListener('load', measure); addEventListener('pageshow', measure);
    measure();
  })();

  // ROI calculator: keep the yearly savings in view while editing on phones.
  (function(){
    var roi = document.querySelector('.roi'), net = document.getElementById('o-net'), card = document.querySelector('.roi-card');
    if (!roi || !net || !card || !('IntersectionObserver' in window)) return;
    var bar = document.createElement('div'); bar.className = 'roi-mbar'; bar.setAttribute('aria-hidden', 'true');
    bar.innerHTML = '<div><small>Estimated yearly savings</small><b></b></div><a href="#" tabindex="-1">See breakdown</a>';
    document.body.appendChild(bar);
    var val = bar.querySelector('b');
    function sync(){ val.textContent = net.textContent; }
    roi.addEventListener('input', function(){ setTimeout(sync, 0); }); roi.addEventListener('change', function(){ setTimeout(sync, 0); }); sync();
    bar.querySelector('a').addEventListener('click', function(e){ e.preventDefault(); card.scrollIntoView({ block: 'start', behavior: still() ? 'auto' : 'smooth' }); });
    var cardIn = true, formIn = false;
    function set(){ var on = !cardIn && formIn; bar.classList.toggle('on', on); document.body.classList.toggle('roi-mbar-on', on); }
    new IntersectionObserver(function(es){ cardIn = es[0].isIntersecting; set(); }).observe(card);
    var form = roi.querySelector('.roi-in') || roi;
    new IntersectionObserver(function(es){ formIn = es[0].isIntersecting; set(); }).observe(form);
  })();
})();
