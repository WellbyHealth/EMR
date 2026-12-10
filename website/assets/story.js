// About page story. Fades each chapter in once as it arrives and keeps the sticky chapter index on the chapter being read.
// Reduced motion: no fade, the index still follows.
(function(){
  var root=document.querySelector('.st');if(!root)return;
  var chs=[].slice.call(root.querySelectorAll('.st-ch')),links=[].slice.call(root.querySelectorAll('.st-idx a'));
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!('IntersectionObserver' in window))return;
  if(!reduce){root.classList.add('st-js');
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{rootMargin:'0px 0px -12% 0px'});
    chs.forEach(function(c){io.observe(c);});}
  function mark(){var line=innerHeight*.4,cur=0;
    chs.forEach(function(c,i){if(c.getBoundingClientRect().top<=line)cur=i;});
    links.forEach(function(a,i){a.classList.toggle('on',i===cur);if(i===cur)a.setAttribute('aria-current','step');else a.removeAttribute('aria-current');});}
  var raf=0;addEventListener('scroll',function(){if(!raf)raf=requestAnimationFrame(function(){raf=0;mark();});},{passive:true});
  addEventListener('resize',mark);mark();
})();
