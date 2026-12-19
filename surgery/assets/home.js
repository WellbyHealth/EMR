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
