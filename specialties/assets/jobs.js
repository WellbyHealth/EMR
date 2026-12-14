/* Specialty pages: "Three workflows" tabs (jobs.py). Click, or arrow keys / Home / End, swap the paragraph and the screen. */
(function(){document.querySelectorAll('[data-sj]').forEach(function(sec){
  var tabs=[].slice.call(sec.querySelectorAll('[role=tab]'));
  var acc=window.matchMedia('(max-width: 900px)');
  function pick(t,focus){var y=t.getBoundingClientRect().top;tabs.forEach(function(x){var on=x===t;x.setAttribute('aria-selected',on?'true':'false');x.tabIndex=on?0:-1;
    var p=document.getElementById(x.getAttribute('aria-controls'));if(p)p.hidden=!on;});
    /* In the phone accordion the rows above can shrink, so keep the tapped row where the finger was. */
    if(acc.matches){var d=t.getBoundingClientRect().top-y;if(d)window.scrollBy(0,d);}
    if(focus)t.focus({preventScroll:acc.matches});}
  tabs.forEach(function(t,i){t.addEventListener('click',function(){pick(t);});
    t.addEventListener('keydown',function(e){var n=null;
      if(e.key==='ArrowDown'||e.key==='ArrowRight')n=tabs[(i+1)%tabs.length];
      else if(e.key==='ArrowUp'||e.key==='ArrowLeft')n=tabs[(i-1+tabs.length)%tabs.length];
      else if(e.key==='Home')n=tabs[0];else if(e.key==='End')n=tabs[tabs.length-1];
      if(n){e.preventDefault();pick(n,true);}});});
});})();
