// Dec 17, Yaniv ("how about this as the hero?", "cool animation"): particle drawings for the surgery home page, in
// Arrow's own colours and shapes. data-xp="wave": three braided strands (front office, visit, back office) drifting left
// to right under the headline; the strand section above the highlighted column lifts and brightens, and the columns take
// turns on the progress line. data-xp="loop": a cloud that gathers into a three-petal loop whose strands all pass
// through the middle, where "Your EMR" sits. With reduced motion both are drawn once, still, and nothing cycles.
(function(){
  var rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var COL=[[52,78,200],[40,132,214],[88,70,196]];   // Arrow blue, sky, indigo
  function gauss(){var u=1-Math.random(),v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
  function ease(t){t=Math.max(0,Math.min(1,t));return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;}

  function setup(cv,draw,opt){
    var ctx=cv.getContext('2d'),W=0,H=0,D=1,vis=!rm,raf=0,t0=performance.now();
    function size(){var r=cv.getBoundingClientRect();D=Math.min(2,window.devicePixelRatio||1);W=r.width;H=r.height;
      cv.width=Math.round(W*D);cv.height=Math.round(H*D);ctx.setTransform(D,0,0,D,0,0);if(opt.resize)opt.resize(W,H);if(!vis||rm)frame();}
    function frame(){raf=0;ctx.clearRect(0,0,W,H);draw(ctx,W,H,rm?20:(performance.now()-t0)/1000);if(vis&&!rm&&!document.hidden)raf=requestAnimationFrame(frame);}
    function go(){if(!raf&&vis&&!rm)raf=requestAnimationFrame(frame);}
    size();addEventListener('resize',function(){size();});
    if('IntersectionObserver' in window)new IntersectionObserver(function(e){vis=e[0].isIntersecting&&!rm;if(opt.seen&&e[0].isIntersecting)opt.seen();go();},{rootMargin:'80px'}).observe(cv);
    else{vis=!rm;go();}
    document.addEventListener('visibilitychange',go);
    if(rm)frame();
    return {kick:go};
  }

  // ---------------------------------------------------------------- the hero wave
  var wv=document.querySelector('canvas[data-xp="wave"]');
  if(wv){
    var cols=[].slice.call(document.querySelectorAll('[data-xc] li')),focus=0,fc=1/6,hold=false,timer=0,DUR=5200;
    var N=innerWidth<700?3600:8000,P=[];
    for(var i=0;i<N;i++)P.push({u:Math.random(),s:i%3,r:gauss(),j:gauss(),ph:Math.random()*6.28,z:Math.random()});
    function pick(k,user){focus=k;cols.forEach(function(li,j){li.classList.toggle('on',j===k);});
      if(timer)clearTimeout(timer);if(!rm&&!hold)timer=setTimeout(function(){pick((focus+1)%cols.length);},DUR);}
    if(cols.length){
      if(rm){cols.forEach(function(li){li.classList.add('on');});}
      else{pick(0);
        cols.forEach(function(li,j){li.addEventListener('pointerenter',function(){hold=true;pick(j);});
          li.addEventListener('pointerleave',function(){hold=false;pick(j);});
          li.addEventListener('focusin',function(){hold=true;pick(j);});li.addEventListener('focusout',function(){hold=false;pick(j);});});}
    }
    setup(wv,function(c,W,H,t){
      var tgt=rm?-1:(focus+.5)/3;fc+=(tgt-fc)*.04;
      var mid=H*.5,amp=H*.26,th=H*.038;
      for(var k=0;k<P.length;k++){var p=P[k];
        var u=(p.u+t*.006*(.6+p.z*.8))%1;
        var env=.45+.55*Math.sin(Math.PI*u);
        var f=rm?.55:Math.exp(-Math.pow(u-fc,2)/.018);
        var a=amp*env*(1+.42*f);
        var y=mid+a*Math.sin(6.283*(1.05*u)-t*.42+p.s*2.094)+.16*amp*Math.sin(6.283*2.3*u+t*.27+p.s)
              +p.r*th*(.5+.7*env)+p.j*.8;
        var x=u*W+Math.sin(p.ph+t*.8)*1.5;
        var edge=Math.min(1,u*9,(1-u)*9);
        var al=(.5+.45*f)*edge*(.65+.35*p.z),cl=COL[p.s];
        c.fillStyle='rgba('+cl[0]+','+cl[1]+','+cl[2]+','+al.toFixed(3)+')';
        var sz=1.3+1.1*f*p.z+.6*p.z;c.fillRect(x,y,sz,sz);}
    },{});
  }

  // ---------------------------------------------------------------- the loop around the EMR
  var lp=document.querySelector('canvas[data-xp="loop"]');
  if(lp){
    var M=innerWidth<700?3600:7000,Q=[],start=-1,R0=0,cx=0,cy=0;
    for(var i2=0;i2<M;i2++)Q.push({a:Math.random()*Math.PI,r:gauss(),cx:gauss(),cy:gauss(),z:Math.random(),v:.6+Math.random()*.8});
    setup(lp,function(c,W,H,t){
      var m=rm?1:(start<0?0:ease((performance.now()-start)/2600));
      cx=W/2;cy=H*.5;R0=Math.min(W,H)*.46;
      for(var k=0;k<Q.length;k++){var q=Q[k];
        var th=q.a+t*.05*q.v,c3=Math.cos(3*th),rr=R0*(c3<0?-1:1)*Math.pow(Math.abs(c3),.55);  // a three-petal rose, petals widened: every strand crosses the middle
        var ang=th-Math.PI/2;                                   // petals point up, lower right and lower left
        var w=(.03+.05*Math.abs(c3))*R0*q.r*.55;
        var nx=Math.cos(ang+Math.PI/2),ny=Math.sin(ang+Math.PI/2);
        var tx=cx+rr*Math.cos(ang)+nx*w,ty=cy+rr*Math.sin(ang)+ny*w;
        var sx=cx+q.cx*R0*.55+Math.sin(t*.5+q.z*6)*6,sy=cy+q.cy*R0*.38+Math.cos(t*.4+q.z*6)*6;
        var e=Math.max(0,Math.min(1,m*1.25-q.z*.25));e=ease(e);
        var x=sx+(tx-sx)*e,y=sy+(ty-sy)*e;
        var petal=((Math.round(th/(Math.PI/3))%3)+3)%3,cl=COL[petal];
        c.fillStyle='rgba('+cl[0]+','+cl[1]+','+cl[2]+','+((.4+.5*q.z)*(.45+.55*e)).toFixed(3)+')';
        var sz=1.2+1.1*q.z;c.fillRect(x,y,sz,sz);}
    },{seen:function(){if(start<0)start=performance.now();}});
  }
})();
