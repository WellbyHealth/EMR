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
  /* Dec 20 (later), Yaniv: "it should also work with scroll". The scroll position now picks the layer.
     pin: on screens tall enough to hold the whole section, it pins under the menu and the three layers take turns
     as you scroll through it. stack: elsewhere every layer stays open in the list and the app image sticks under
     the menu while the layers scroll past it. Clicking or tapping a layer scrolls to it. */
  var s=document.querySelector('[data-lys]'); if(!s) return;
  var items=[].slice.call(s.querySelectorAll('.ly-i')), shots=[].slice.call(s.querySelectorAll('.ly-s')), r=s.querySelector('.ly-r'), n=items.length, cur=-1, mode='', raf=0, lt=0;
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  function navH(){var nv=document.querySelector('.nav');if(!nv)return 0;var b=nv.getBoundingClientRect();return b.top<=1&&b.bottom>0?Math.round(b.bottom):0;}
  function show(i){
    if(i===cur)return; cur=i;
    items.forEach(function(li,k){var on=k===i,b=li.querySelector('.ly-b'),d=li.querySelector('.ly-d');li.classList.toggle('on',on);
      if(mode!=='pin'){b.setAttribute('aria-expanded','true');d.hidden=false;}else{b.setAttribute('aria-expanded',on?'true':'false');d.hidden=!on;}});
    shots.forEach(function(el,k){el.classList.toggle('on',k===i);if(k===i)el.removeAttribute('aria-hidden');else el.setAttribute('aria-hidden','true');});
  }
  function setMode(){
    var top=navH()||64; s.style.setProperty('--ly-top',top+'px');
    var m=innerWidth<=900?'list':(innerHeight>=640?'pin':'stack');
    if(m!==mode){mode=m;s.setAttribute('data-mode',m);var c=cur<0?0:cur;cur=-1;show(c);}
  }
  function run(){return s.offsetHeight-innerHeight;}
  function update(){
    raf=0; if(mode==='list')return; var nh=navH();if(nh&&nh!==lt){lt=nh;s.style.setProperty('--ly-top',nh+'px');} var rc=s.getBoundingClientRect();
    if(mode==='pin'){var p=Math.min(1,Math.max(0,-rc.top/Math.max(1,run())));var f=p*n,i=Math.min(n-1,Math.floor(f));
      s.style.setProperty('--ly-p',Math.min(1,f-i).toFixed(3));show(i);return;}
    var line=r.getBoundingClientRect().bottom+(innerHeight-r.getBoundingClientRect().bottom)*.35, i=0;
    items.forEach(function(li,k){if(li.getBoundingClientRect().top<=line)i=k;});show(i);
  }
  function onScroll(){if(!raf)raf=requestAnimationFrame(update);}
  function go(k){
    if(mode==='list')return; var y;
    if(mode==='pin'){y=scrollY+s.getBoundingClientRect().top+(k+.5)/n*run();}
    else{y=scrollY+items[k].getBoundingClientRect().top-r.getBoundingClientRect().bottom-8;if(k===0)y=Math.min(y,scrollY+s.getBoundingClientRect().top);}
    scrollTo({top:Math.max(0,y),behavior:reduce?'auto':'smooth'});show(k);
  }
  items.forEach(function(li,k){li.querySelector('.ly-b').addEventListener('click',function(){go(k);});});
  setMode();update();
  addEventListener('scroll',onScroll,{passive:true});
  addEventListener('resize',function(){setMode();onScroll();});
})();

/* Dec 20: feature tabs (home2.tabs). Click or tap a feature; arrow keys move between them, as tabs do. */
(function(){
  var s=document.querySelector('[data-ftb]'); if(!s) return;
  var ts=[].slice.call(s.querySelectorAll('.ftb-t')), ps=[].slice.call(s.querySelectorAll('.ftb-p'));
  function pick(i,focus){ts.forEach(function(t,k){var on=k===i;t.classList.toggle('on',on);t.setAttribute('aria-selected',on?'true':'false');t.tabIndex=on?0:-1;ps[k].hidden=!on;});
    if(focus)ts[i].focus();
    if(window.matchMedia('(max-width:900px)').matches)ts[i].scrollIntoView({block:'nearest',inline:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}
  /* The list keeps room for its longest description, so the photo beside it stays the same size on every feature. */
  function room(){var l=s.querySelector('.ftb-l'),cur=ts.findIndex(function(t){return t.classList.contains('on');}),h=0;
    l.style.removeProperty('--ftb-lh');if(!matchMedia('(min-width:901px)').matches)return;
    l.style.alignSelf='start';ts.forEach(function(_,i){ts.forEach(function(t,k){t.classList.toggle('on',k===i);});h=Math.max(h,l.offsetHeight);});
    ts.forEach(function(t,k){t.classList.toggle('on',k===cur);});l.style.alignSelf='';l.style.setProperty('--ftb-lh',h+'px');}
  room();addEventListener('resize',room);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(room);
  ts.forEach(function(t,k){t.addEventListener('click',function(){pick(k);});
    t.addEventListener('keydown',function(e){var d={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(e.key==='Home')d=-k;if(e.key==='End')d=ts.length-1-k;
      if(d===undefined)return;e.preventDefault();pick((k+d+ts.length)%ts.length,true);});});
})();
