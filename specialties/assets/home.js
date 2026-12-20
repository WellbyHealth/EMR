// Dec 17, Yaniv: the home page's pricing calculator (build.home_calc), Ona's layout on Arrow's pricing: the number of
// clinicians times the per-clinician price.
(function(){var c=document.querySelector('[data-hpc]');if(!c)return;
  var P=+c.dataset.price||0,o=c.querySelector('#hpc-n'),n=+o.textContent||1,fmt=function(v){return '$'+v.toLocaleString('en-US');};
  function put(){o.textContent=n;
    c.querySelectorAll('[data-k="n"]').forEach(function(b){b.disabled=+b.dataset.d<0?n<=+o.dataset.min:n>=+o.dataset.max;});
    c.querySelector('#hpc-line').textContent=n+' \u00d7 clinician';
    c.querySelector('#hpc-sub').textContent=fmt(n*P);c.querySelector('#hpc-tot').textContent=fmt(n*P);}
  c.addEventListener('click',function(e){var b=e.target.closest('[data-k="n"]');if(!b)return;
    n=Math.max(+o.dataset.min,Math.min(+o.dataset.max,n+(+b.dataset.d)));put();});
  put();})();
// Dec 17: on touch screens a tap on a feature in the grid gives it the same lifted look as a hover
(function(){var g=document.querySelector('.hpg [data-pgrid]');if(!g)return;
  g.addEventListener('pointerdown',function(e){if(e.pointerType==='mouse')return;var c=e.target.closest('.pg-c');
    g.querySelectorAll('.pg-c.tap').forEach(function(x){if(x!==c)x.classList.remove('tap');});if(c)c.classList.add('tap');});})();

/* Dec 19 (later), Yaniv: while the page scrolls through the navy hero, the header is solid navy (Rogo keeps its green);
   it turns white only once the hero has gone under it. */
(function(){var hb=document.querySelector('.hb'),hdr=document.querySelector('.hdr');if(!hb||!hdr)return;
  var t=0;function f(){t=0;var b=hb.getBoundingClientRect().bottom;document.body.classList.toggle('over-hero',b>hdr.offsetHeight)}
  addEventListener('scroll',function(){if(!t)t=requestAnimationFrame(f)},{passive:true});addEventListener('resize',f);f()})();

/* Dec 20: the three layers (home2.layers). Tap a layer to open it; otherwise the next one opens every few seconds while the
   section is on screen. Auto-advance stops for good once someone picks a layer, and never runs with reduced motion. */
(function(){
  var s=document.querySelector('[data-lys]'); if(!s) return;
  var items=[].slice.call(s.querySelectorAll('.ly-i')), shots=[].slice.call(s.querySelectorAll('.ly-s')), cur=0, timer=null, T=7000, seen=false, stopped=false;
  function show(i){
    cur=i;
    items.forEach(function(li,k){var on=k===i,b=li.querySelector('.ly-b'),d=li.querySelector('.ly-d');li.classList.toggle('on',on);b.setAttribute('aria-expanded',on?'true':'false');d.hidden=!on;
      if(on){li.style.animation='none';void li.offsetWidth;li.style.animation='';}});
    shots.forEach(function(el,k){el.classList.toggle('on',k===i);if(k===i)el.removeAttribute('aria-hidden');else el.setAttribute('aria-hidden','true');});
  }
  function stop(){stopped=true;s.removeAttribute('data-auto');clearInterval(timer);timer=null;}
  function tick(){show((cur+1)%items.length);}
  function run(){if(stopped||timer||!seen)return;s.setAttribute('data-auto','');s.style.setProperty('--ly-t',T+'ms');show(cur);timer=setInterval(tick,T);}
  function pause(){clearInterval(timer);timer=null;s.removeAttribute('data-auto');}
  items.forEach(function(li,k){li.querySelector('.ly-b').addEventListener('click',function(){stop();show(k);});});
  s.addEventListener('focusin',function(e){if(e.target.closest('.ly-b'))stop();});
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduce||!('IntersectionObserver' in window))return;
  new IntersectionObserver(function(es){es.forEach(function(e){seen=e.isIntersecting;if(seen)run();else pause();});},{threshold:.35}).observe(s);
})();
