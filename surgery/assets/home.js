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
// Dec 19: the hero carousel (homeparts.carousel_hero). Starts on EMR, keeps the tabs in step with the card in the
// middle, moves on a tab or a tap on a side card, and takes the arrow keys. Nothing moves on its own.
(function(){var s=document.querySelector('[data-hcar]');if(!s)return;
  var row=s.querySelector('.hcar-row'),cards=[].slice.call(row.children),tabs=[].slice.call(s.querySelectorAll('.hcar-tab')),cur=-1;
  function left(i){var c=cards[i];return c.offsetLeft-(row.clientWidth-c.offsetWidth)/2;}
  function mark(i){if(i===cur)return;cur=i;cards.forEach(function(c,k){c.classList.toggle('on',k===i);c.setAttribute('aria-hidden',k===i?'false':'true');});
    tabs.forEach(function(t,k){if(k===i)t.setAttribute('aria-current','true');else t.removeAttribute('aria-current');});}
  function go(i,smooth){i=Math.max(0,Math.min(cards.length-1,i));
    row.scrollTo({left:left(i),behavior:smooth===false?'auto':(matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth')});mark(i);}
  function near(){var m=row.scrollLeft+row.clientWidth/2,b=0,d=1e9;
    cards.forEach(function(c,k){var x=Math.abs(c.offsetLeft+c.offsetWidth/2-m);if(x<d){d=x;b=k;}});return b;}
  var t;row.addEventListener('scroll',function(){clearTimeout(t);t=setTimeout(function(){mark(near());},60);},{passive:true});
  tabs.forEach(function(b,k){b.addEventListener('click',function(){go(k);});});
  cards.forEach(function(c,k){c.addEventListener('click',function(e){if(k!==cur){e.preventDefault();go(k);}});});
  row.addEventListener('keydown',function(e){if(e.key==='ArrowRight'){e.preventDefault();go(cur+1);}else if(e.key==='ArrowLeft'){e.preventDefault();go(cur-1);}});
  var st=+s.dataset.start||0;
  function start(){row.style.scrollBehavior='auto';row.scrollLeft=left(st);row.style.scrollBehavior='';cur=-1;mark(st);}
  start();addEventListener('load',start);
  var w=innerWidth;addEventListener('resize',function(){if(innerWidth!==w){w=innerWidth;go(cur,false);}});})();
