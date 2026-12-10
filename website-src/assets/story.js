// About page story line. Builds one path through the chapter nodes (bending across the middle on desktop, straight down
// the left on phones), draws it in step with scroll, and rides an arrowhead on its tip. Reduced motion: drawn in full, still.
(function(){
  var root=document.querySelector('.st');if(!root)return;
  var NS='http://www.w3.org/2000/svg',svg=root.querySelector('.st-svg'),chs=[].slice.call(root.querySelectorAll('.st-ch'));
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  function mk(n,c){var e=document.createElementNS(NS,n);e.setAttribute('class',c);svg.appendChild(e);return e;}
  var track=mk('path','st-track'),ink=mk('path','st-ink'),head=mk('path','st-head');
  head.setAttribute('d','M0,-7 L12,0 L0,7 L3,0 Z');
  var len=0,pts=[],raf=0;
  root.classList.add('st-js');
  function centre(el){var r=el.getBoundingClientRect(),b=root.getBoundingClientRect();return {x:r.left-b.left+r.width/2,y:r.top-b.top+r.height/2};}
  function build(){
    var W=root.offsetWidth,H=root.offsetHeight,narrow=window.matchMedia?matchMedia('(max-width: 820px)').matches:W<=820;
    svg.setAttribute('viewBox','0 0 '+W+' '+H);
    pts=chs.map(function(c){return centre(c.querySelector('.st-node'));});
    var first=pts[0],d='M'+first.x+','+(narrow?first.y-40:0)+' L'+first.x+','+first.y;
    for(var i=1;i<pts.length;i++){var a=pts[i-1],b=pts[i],m=(b.y-a.y);
      if(narrow){d+=' L'+b.x+','+b.y;continue;}
      // a soft S: leave each node straight down, swing toward the side the next statement sits on, arrive straight down
      var sw=(i%2?1:-1)*Math.min(160,W*.12);
      d+=' C'+a.x+','+(a.y+m*.45)+' '+(a.x+sw)+','+(a.y+m*.35)+' '+((a.x+b.x)/2+sw)+','+(a.y+m*.5)
        +' S'+b.x+','+(b.y-m*.42)+' '+b.x+','+b.y;}
    track.setAttribute('d',d);ink.setAttribute('d',d);
    len=ink.getTotalLength();ink.style.strokeDasharray=len+' '+len;
    // where along the path each node sits, so a node lights the moment the line reaches it
    chs.forEach(function(c,i){c._at=at(pts[i].y);});
    tick();
  }
  function at(y){var lo=0,hi=len;for(var k=0;k<24;k++){var mid=(lo+hi)/2;if(ink.getPointAtLength(mid).y<y)lo=mid;else hi=mid;}return hi;}
  function tick(){raf=0;
    var drawn=len;
    if(!reduce){var r=root.getBoundingClientRect(),y=innerHeight*.62-r.top;drawn=Math.max(0,Math.min(len,at(y)));}
    ink.style.strokeDashoffset=String(len-drawn);
    chs.forEach(function(c){c.classList.toggle('on',drawn>=c._at-2);});
    var done=drawn>=len-2,p=ink.getPointAtLength(Math.max(0,drawn)),q=ink.getPointAtLength(Math.max(0,drawn-6));
    head.style.display=(drawn<4||done)?'none':'';
    head.setAttribute('transform','translate('+p.x+','+p.y+') rotate('+(Math.atan2(p.y-q.y,p.x-q.x)*180/Math.PI)+')');
  }
  function soon(){if(!raf)raf=requestAnimationFrame(tick);}
  build();
  addEventListener('resize',function(){requestAnimationFrame(build);});addEventListener('load',build);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(build);
  if(!reduce)addEventListener('scroll',soon,{passive:true});
})();
