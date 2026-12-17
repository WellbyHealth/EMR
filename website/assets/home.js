// Dec 17, Yaniv: the home page's pricing calculator (build.home_calc), Ona's layout on Arrow's pricing. Clinicians times
// the per-clinician price; locations only change the plan name (Independent is 1 to 5 clinicians at one location).
(function(){var c=document.querySelector('[data-hpc]');if(!c)return;
  var P=+c.dataset.price||0,st={n:0,loc:0},fmt=function(v){return '$'+v.toLocaleString('en-US');};
  ['n','loc'].forEach(function(k){st[k]=+c.querySelector('#hpc-'+k).textContent||1;});
  function put(){var n=st.n,l=st.loc,tot=n*P;
    ['n','loc'].forEach(function(k){var o=c.querySelector('#hpc-'+k);o.textContent=st[k];
      c.querySelectorAll('[data-k="'+k+'"]').forEach(function(b){var d=+b.dataset.d;b.disabled=d<0?st[k]<=+o.dataset.min:st[k]>=+o.dataset.max;});});
    c.querySelector('#hpc-line').textContent=n+' \u00d7 clinician'+(l>1?' \u00b7 '+l+' locations':'');
    c.querySelector('#hpc-sub').textContent=fmt(tot);c.querySelector('#hpc-tot').textContent=fmt(tot);
    c.querySelector('#hpc-plan').textContent=n<=5&&l<=1?'Independent':'Multi-site';
    var any=false;c.querySelectorAll('.hpc-sw').forEach(function(s){var on=s.getAttribute('aria-checked')==='true';any=any||on;
      c.querySelectorAll('[data-a-row="'+s.dataset.a+'"]').forEach(function(r){r.hidden=!on;});});
    c.querySelector('#hpc-plus').hidden=!any;}
  c.addEventListener('click',function(e){var b=e.target.closest('button');if(!b||!c.contains(b))return;
    if(b.dataset.k){var o=c.querySelector('#hpc-'+b.dataset.k);st[b.dataset.k]=Math.max(+o.dataset.min,Math.min(+o.dataset.max,st[b.dataset.k]+(+b.dataset.d)));put();}
    else if(b.classList.contains('hpc-sw')){b.setAttribute('aria-checked',b.getAttribute('aria-checked')==='true'?'false':'true');put();}});
  put();})();
// Dec 17: on touch screens a tap on a feature in the grid gives it the same lifted look as a hover
(function(){var g=document.querySelector('.hpg [data-pgrid]');if(!g)return;
  g.addEventListener('pointerdown',function(e){if(e.pointerType==='mouse')return;var c=e.target.closest('.pg-c');
    g.querySelectorAll('.pg-c.tap').forEach(function(x){if(x!==c)x.classList.remove('tap');});if(c)c.classList.add('tap');});})();
