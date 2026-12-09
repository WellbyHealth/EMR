/* Specialty pages: "Three workflows" tabs (jobs.py). Click, or arrow keys / Home / End, swap the paragraph and the screen. */
(function(){document.querySelectorAll('[data-sj]').forEach(function(sec){
  var tabs=[].slice.call(sec.querySelectorAll('[role=tab]'));
  function pick(t,focus){tabs.forEach(function(x){var on=x===t;x.setAttribute('aria-selected',on?'true':'false');x.tabIndex=on?0:-1;
    var p=document.getElementById(x.getAttribute('aria-controls'));if(p)p.hidden=!on;});if(focus)t.focus();}
  tabs.forEach(function(t,i){t.addEventListener('click',function(){pick(t);});
    t.addEventListener('keydown',function(e){var n=null;
      if(e.key==='ArrowDown'||e.key==='ArrowRight')n=tabs[(i+1)%tabs.length];
      else if(e.key==='ArrowUp'||e.key==='ArrowLeft')n=tabs[(i-1+tabs.length)%tabs.length];
      else if(e.key==='Home')n=tabs[0];else if(e.key==='End')n=tabs[tabs.length-1];
      if(n){e.preventDefault();pick(n,true);}});});
});})();
