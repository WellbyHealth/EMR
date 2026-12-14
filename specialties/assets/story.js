// About page story. Fades each chapter and its illustration in once as they arrive. Reduced motion: nothing moves.
(function(){
  var root=document.querySelector('.st');if(!root||true)return; // chapters render in place, no fade on scroll
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  if(!('IntersectionObserver' in window))return;
  root.classList.add('st-js');
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{rootMargin:'0px 0px -15% 0px'});
  [].forEach.call(root.querySelectorAll('.st-ch'),function(c){io.observe(c);});
})();
