// Dec 17, Yaniv ("how about this as the hero?", "cool animation"): particle drawings for the surgery home page, in
// Arrow's own colours and shapes. data-xp="wave": four braided strands (front office, visit, surgery, back office) drifting left
// to right under the headline; the strand section above the highlighted column lifts and brightens, and the columns take
// turns on the progress line. data-xp="loop": a cloud that gathers into a four-petal loop whose strands all pass
// through the middle, where "Your EMR" sits. With reduced motion both are drawn once, still, and nothing cycles.
(function(){
  var rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var COL=[[52,78,200],[40,132,214],[88,70,196],[24,150,180]];   // Arrow blue, sky, indigo, teal
  function gauss(){var u=1-Math.random(),v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
  function ease(t){t=Math.max(0,Math.min(1,t));return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;}

  function setup(cv,draw,opt){
    var ctx=cv.getContext('2d'),W=0,H=0,D=1,vis=!rm,raf=0,t0=performance.now();
    function size(){var r=cv.getBoundingClientRect();D=Math.min(2,window.devicePixelRatio||1);W=r.width;H=r.height;
      cv.width=Math.round(W*D);cv.height=Math.round(H*D);ctx.setTransform(D,0,0,D,0,0);if(opt.resize)opt.resize(W,H);if(!vis||rm)frame();}
    function frame(){raf=0;ctx.clearRect(0,0,W,H);draw(ctx,W,H,rm?20:(performance.now()-t0)/1000);if(vis&&!rm&&!document.hidden)raf=requestAnimationFrame(frame);}
    function go(){if(!raf&&vis&&!rm)raf=requestAnimationFrame(frame);}
    size();addEventListener('resize',function(){size();});
    if('ResizeObserver' in window)new ResizeObserver(function(){var r=cv.getBoundingClientRect();if(Math.abs(r.width-W)>1||Math.abs(r.height-H)>1)size();}).observe(cv);
    if('IntersectionObserver' in window)new IntersectionObserver(function(e){vis=e[0].isIntersecting&&!rm;if(opt.seen&&e[0].isIntersecting)opt.seen();go();},{rootMargin:'80px'}).observe(cv);
    else{vis=!rm;go();}
    document.addEventListener('visibilitychange',go);
    if(rm)frame();
    return {kick:go};
  }

  // ---------------------------------------------------------------- the hero wave
  // Dec 17, Yaniv: "when you scroll it goes through the left to right not on time basis" and "when i hover it should move
  // around that". While the hero is pinned, the first stretch of scroll (data-lead on the section) fills the progress line
  // column by column, and the wave's bright section follows. The pointer pushes the particles aside as it moves over them.
  var wv=document.querySelector('canvas[data-xp="wave"]');
  if(wv){
    var sec=wv.closest('[data-pt]'),cols=[].slice.call(document.querySelectorAll('[data-xc] li')),K=cols.length||4,
        fc=.5/K,tgt=.5/K,hov=-1,mx=-1e4,my=-1e4,pmx=-1e4,pmy=-1e4;
    var N=innerWidth<700?3600:10000,P=[];
    for(var i=0;i<N;i++)P.push({u:Math.random(),s:i%4,r:gauss(),j:gauss(),ph:Math.random()*6.28,z:Math.random(),dx:0,dy:0});
    function lead(){return sec&&sec.classList.contains('pt-pinned')?(+sec.dataset.lead||0)*innerHeight:0;}
    function prog(){var L=lead();if(!L)return -1;var top=sec.getBoundingClientRect().top+scrollY;return Math.max(0,Math.min(1,(scrollY-top+1)/L));}
    function paint(){
      var p=prog(),k;
      if(rm){cols.forEach(function(li){li.classList.add('on');li.style.setProperty('--f',1);});tgt=-1;return;}
      if(p<0){p=((performance.now()/5200)%K)/K;}            // not pinned (short screens): a slow cycle instead
      var x=p*K*.999;k=hov>=0?hov:Math.min(K-1,Math.floor(x));
      cols.forEach(function(li,j){li.classList.toggle('on',j===k);li.style.setProperty('--f',Math.max(0,Math.min(1,x-j+(j===0?0:0))).toFixed(3));});
      tgt=(k+.5)/K;
      if(hov<0&&p>0)tgt=Math.max(.5/K,Math.min(1-.5/K,p));     // the bright section slides with the scroll
    }
    addEventListener('scroll',function(){if(!rm)paint();},{passive:true});
    cols.forEach(function(li,j){li.addEventListener('pointerenter',function(){hov=j;paint();});li.addEventListener('pointerleave',function(){hov=-1;paint();});
      li.addEventListener('focusin',function(){hov=j;paint();});li.addEventListener('focusout',function(){hov=-1;paint();});});
    var box=wv.parentNode.parentNode;   // the hero copy: the pointer counts anywhere over the headline, wave and columns
    box.addEventListener('pointermove',function(e){var r=wv.getBoundingClientRect();mx=e.clientX-r.left;my=e.clientY-r.top;});
    box.addEventListener('pointerleave',function(){mx=my=-1e4;});
    paint();
    setup(wv,function(c,W,H,t){
      if(!rm&&prog()<0)paint();
      fc+=(tgt<0?0:tgt-fc)*.06;
      var mid=H*.5,amp=H*.26,th=H*.038,RR=Math.max(60,Math.min(H*.42,W*.12)),R2=RR*RR,live=mx>-1e3;
      for(var k=0;k<P.length;k++){var p=P[k];
        var u=(p.u+t*.006*(.6+p.z*.8))%1;
        var env=.45+.55*Math.sin(Math.PI*u);
        var f=rm?.55:Math.exp(-Math.pow(u-fc,2)/.012);
        var a=amp*env*(1+.42*f);
        var y=mid+a*Math.sin(6.283*(1.05*u)-t*.42+p.s*1.571)+.16*amp*Math.sin(6.283*2.3*u+t*.27+p.s)
              +p.r*th*(.5+.7*env)+p.j*.8;
        var x=u*W+Math.sin(p.ph+t*.8)*1.5;
        // the pointer: its reach and push scale with the wave's height (Dec 17, Yaniv: "proportional to the size of the animation"); nearby particles drift gently aside with a slight swirl, strongest at the centre, then ease back
        var ddx=0,ddy=0;
        if(live){var vx=x-mx,vy=y-my,d2=vx*vx+vy*vy;if(d2<R2){var d=Math.sqrt(d2)||1,q=1-d/RR,push=q*q*RR*.42;ddx=vx/d*push-vy/d*push*.35;ddy=vy/d*push+vx/d*push*.35;}}
        p.dx+=(ddx-p.dx)*.12;p.dy+=(ddy-p.dy)*.12;x+=p.dx;y+=p.dy;
        var edge=Math.min(1,u*9,(1-u)*9);
        var al=(.64+.36*f)*edge*(.65+.35*p.z),cl=COL[p.s];
        c.fillStyle='rgba('+cl[0]+','+cl[1]+','+cl[2]+','+al.toFixed(3)+')';
        var sz=1.3+1.1*f*p.z+.6*p.z;c.fillRect(x,y,sz,sz);}
    },{});
  }

  // ---------------------------------------------------------------- the loop around the EMR
  var lp=document.querySelector('canvas[data-xp="loop"]');
  if(lp){
    var M=innerWidth<700?3600:7000,Q=[],R0=0,cx=0,cy=0,fig=lp.parentNode;
    // the loop's radii: as wide as the box allows but never more than about twice as wide as tall, so the petals stay round
    function geo(W,H){var ry=H*.36,rx=Math.min(W*.4,ry*2.4);  // Dec 18: the figure spans the window, so the loop may run wider
    return [rx/.7071,ry/.7071];}
    // each label sits inside its own petal, so nothing can run off the edge on a narrow screen
    function place(W,H){var g=geo(W,H),k=.62*.7071,sp=[['.xr-f',-1,-1],['.xr-v',1,-1],['.xr-s',1,1],['.xr-b',-1,1]];
      sp.forEach(function(a){var el=fig.querySelector(a[0]);if(el){el.style.left=(W/2+a[1]*k*g[0])+'px';el.style.top=(H/2+a[2]*k*g[1])+'px';}});
      var ne=fig.querySelector('.xr-e');if(ne)ne.style.top=(H/2+Math.min(g[0],g[1])*.22*1.1+14)+'px';}
    var NQ=[],NM=innerWidth<700?1100:2200;for(var i3=0;i3<NM;i3++)NQ.push({a:Math.random()*Math.PI*2,r:Math.abs(gauss())*.55,v:.4+Math.random(),c:i3%4,z:Math.random()});
    for(var i2=0;i2<M;i2++)Q.push({a:Math.random()*Math.PI*2,r:gauss(),z:Math.random(),v:.6+Math.random()*.8});
    // Dec 17, Yaniv: "this should also be as I scroll". The figure's trip through the window drives it: it starts as four rings,
    // merges into the loop as the figure comes into view, then the petals light in the order the work happens
    // (Admin, Operations, Scribe, RCM) as you keep scrolling, and all four stay lit after that.
    var ORDER=[2,3,0,1],LAB=['.xr-f','.xr-v','.xr-s','.xr-b'].map(function(q){return fig.querySelector(q);}),glow=[0,0,0,0],cur=-2;
    function sp(){var r=fig.getBoundingClientRect(),ih=innerHeight;return Math.max(0,Math.min(1,(ih-r.top)/(ih+r.height)));}
    var pv=-1;function prog(){var t=sp();if(rm||pv<0)pv=t;return pv;}
    function lit(){var p=prog();if(p<.52)return -1;var i=Math.floor((p-.52)/.07);return i>3?4:i;}
    function mark(){var k=rm?4:lit();if(k===cur)return;cur=k;LAB.forEach(function(el,i){if(el)el.classList.toggle('on',k===i);});}
    addEventListener('scroll',function(){if(!rm){if(lpk)lpk.kick();}},{passive:true});
    var lpk=setup(lp,function(c,W,H,t){
      mark();
      // Dec 18, Yaniv: "what happened to smooth scroll?". The loop used to jump with each wheel step because it read the scroll
      // position raw; now it eases toward it every frame, so a mouse wheel and a trackpad both give a smooth merge.
      if(!rm){pv+=(sp()-pv)*.09;}
      var m=rm?1:ease(Math.max(0,Math.min(1,(pv-.26)/.22))),k4=cur;
      for(var j=0;j<4;j++){var want=rm||k4>=4?.35:(k4<0?0:(ORDER[k4]===j?1:-.25));glow[j]+=(want-glow[j])*.1;}
      // Dec 17, Yaniv ("gets cut off", "should be good for mac and iphone"): the loop is stretched to its box, wide on a Mac
      // and tall on an iPhone, with the four petal tips near the corners where the labels sit.
      cx=W/2;cy=H*.5;var g=geo(W,H),Rx=g[0],Ry=g[1];R0=Math.min(Rx,Ry);
      for(var k=0;k<Q.length;k++){var q=Q[k];
        var th=q.a+t*.05*q.v,c3=Math.cos(2*th),rr=(c3<0?-1:1)*Math.pow(Math.abs(c3),.5);  // a four-petal rose, petals widened: every strand crosses the middle
        var ang=th+Math.PI/4;                                   // petals point to the four corners
        var w=(.035+.05*Math.abs(c3))*R0*q.r*.55;
        var tx=cx+rr*Math.cos(ang)*Rx,ty=cy+rr*Math.sin(ang)*Ry;
        tx+=Math.cos(ang+Math.PI/2)*w;ty+=Math.sin(ang+Math.PI/2)*w;
        // Dec 17, Yaniv: "each of these is their own circle, then as you scroll they merge into that shape", then "more like
        // four ovals". Before the merge every dot sits on an oval around the label of the petal it is headed for (Admin,
        // Operations, Scribe, RCM), at the same bearing from the label as its spot on the petal, so each oval simply opens
        // out into its petal as you scroll.
        var pa=Math.atan2(ty-cy,tx-cx),petal=((Math.round((pa-Math.PI/4)/(Math.PI/2))%4)+4)%4,
            sgx=(petal===0||petal===3)?1:-1,sgy=(petal<2)?1:-1,ox=.62*.7071*Rx,oy=.62*.7071*Ry,pcx=cx+sgx*ox,pcy=cy+sgy*oy,
            ph=Math.atan2((ty-pcy)/oy,(tx-pcx)/ox),rad=1+.06*q.r;
        var sx=pcx+Math.cos(ph)*ox*.8*rad,sy=pcy+Math.sin(ph)*oy*.66*rad;
        var e=Math.max(0,Math.min(1,m*1.25-q.z*.25));e=ease(e);
        var x=sx+(tx-sx)*e,y=sy+(ty-sy)*e;
        var cl=COL[petal],gl=glow[petal];
        c.fillStyle='rgba('+cl[0]+','+cl[1]+','+cl[2]+','+Math.min(1,(.4+.5*q.z)*(.45+.55*e)*(1+.6*gl)).toFixed(3)+')';
        var sz=(1.2+1.1*q.z)*(1+.35*Math.max(0,gl));c.fillRect(x,y,sz,sz);}
      // Dec 18, Yaniv: "can we make it a nucleus instead of just dot in the middle?". The middle is a dense, softly glowing
      // cluster that gathers as the four ovals merge and slowly turns and breathes, so the petals read as flowing out of it.
      var nr=R0*.22*(.35+.65*m)*(1+(rm?0:.04*Math.sin(t*1.7))),gg=c.createRadialGradient(cx,cy,0,cx,cy,nr*1.9);
      gg.addColorStop(0,'rgba(52,78,200,'+(.34*m+.08).toFixed(3)+')');gg.addColorStop(.45,'rgba(40,132,214,'+(.14*m).toFixed(3)+')');gg.addColorStop(1,'rgba(40,132,214,0)');
      c.fillStyle=gg;c.beginPath();c.arc(cx,cy,nr*1.9,0,Math.PI*2);c.fill();
      for(var n=0;n<NQ.length;n++){var u=NQ[n],an=u.a+t*.25*u.v*(u.c%2?1:-1),rn=u.r*nr*(1+.08*Math.sin(t*1.3+u.a*3)),cn=COL[u.c];
        c.fillStyle='rgba('+cn[0]+','+cn[1]+','+cn[2]+','+((.35+.6*(1-Math.min(1,u.r)))*(.3+.7*m)).toFixed(3)+')';
        var zs=1+1.2*u.z;c.fillRect(cx+Math.cos(an)*rn*1.25,cy+Math.sin(an)*rn,zs,zs);}
    },{resize:place});
    mark();
  }
})();
