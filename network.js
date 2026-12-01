/* Decorative neural network background. Mouse input remains in this browser. */
(()=> {
  const canvas=document.createElement('canvas');
  canvas.id='neural-network';canvas.setAttribute('aria-hidden','true');document.body.prepend(canvas);
  const ctx=canvas.getContext('2d',{alpha:true});if(!ctx){canvas.remove();return}
  const motion=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover:hover) and (pointer:fine)');
  let w=0,h=0,dpr=1,nodes=[],frame=0,last=0,t=0,visible=!document.hidden,px=0,py=0,mouse=false,energy=0,bursts=[];
  const rand=(a,b)=>a+Math.random()*(b-a);
  function fit(){
    w=innerWidth;h=innerHeight;dpr=Math.min(devicePixelRatio||1,1.5);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
    const count=Math.min(fine.matches?85:36,Math.max(20,Math.round(w*h/17000)));
    nodes=Array.from({length:count},(_,i)=>({x:rand(0,w),y:rand(0,h),vx:rand(-.21,.21),vy:rand(-.19,.19),r:rand(1,2.2),phase:rand(0,Math.PI*2),purple:i%4===0}));
    px=w/2;py=h/2;mouse=false;energy=0;bursts=[];draw(0);start();
  }
  function line(a,b,alpha,purple=false){
    ctx.strokeStyle=purple?'rgba(180,124,231,'+alpha+')':'rgba(70,226,210,'+alpha+')';
    ctx.lineWidth=.75;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  }
  function draw(dt){
    ctx.clearRect(0,0,w,h);t+=dt;const moving=!motion.matches;
    energy+=(Number(mouse&&moving)-energy)*.12;
    const reach=fine.matches?145:110,reach2=reach*reach;
    if(energy>.005){
      const halo=ctx.createRadialGradient(px,py,0,px,py,230);halo.addColorStop(0,'rgba(46,226,206,'+(.12*energy)+')');halo.addColorStop(.45,'rgba(131,75,205,'+(.045*energy)+')');halo.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=halo;ctx.fillRect(Math.max(0,px-230),Math.max(0,py-230),460,460);
    }
    for(const n of nodes){
      if(moving&&dt){n.x+=n.vx*dt;n.y+=n.vy*dt;if(n.x<-10)n.x=w+10;if(n.x>w+10)n.x=-10;if(n.y<-10)n.y=h+10;if(n.y>h+10)n.y=-10;
        if(energy>.01){const dx=px-n.x,dy=py-n.y,d=Math.hypot(dx,dy);if(d>26&&d<190){const f=(1-d/190)*.54*energy*dt;n.x+=dx/d*f;n.y+=dy/d*f}}
      }
    }
    for(let i=0;i<nodes.length;i++){
      const a=nodes[i];const md=Math.hypot(a.x-px,a.y-py);const boost=energy*Math.max(0,1-md/210);
      for(let j=i+1;j<nodes.length;j++){const b=nodes[j],dx=a.x-b.x,dy=a.y-b.y,d2=dx*dx+dy*dy;if(d2>=reach2)continue;const d=Math.sqrt(d2),opacity=(1-d/reach)*(.25+boost*.42);line(a,b,opacity,a.purple&&b.purple);
        if(moving&&(i+j)%7===0&&d>34){const p=((t*.008+(i+j)*.137)%1+1)%1;ctx.fillStyle='rgba(114,253,235,'+Math.min(.85,opacity*2.6)+')';ctx.beginPath();ctx.arc(a.x+(b.x-a.x)*p,a.y+(b.y-a.y)*p,1.5,0,Math.PI*2);ctx.fill()}
      }
      if(boost>.025)line(a,{x:px,y:py},boost*.63,a.purple);
      const pulse=moving?.72+.28*Math.sin(t*.045+a.phase):.82;ctx.fillStyle=a.purple?'rgba(196,151,250,'+Math.min(1,.46*pulse+boost*.6)+')':'rgba(100,244,224,'+Math.min(1,.55*pulse+boost*.7)+')';ctx.beginPath();ctx.arc(a.x,a.y,a.r+boost*1.7,0,Math.PI*2);ctx.fill();
    }
    if(moving){bursts=bursts.filter(b=>b.age<48);for(const b of bursts){b.age+=dt;ctx.strokeStyle='rgba(95,245,225,'+Math.max(0,.48*(1-b.age/48))+')';ctx.lineWidth=1;ctx.beginPath();ctx.arc(b.x,b.y,8+b.age*3.1,0,Math.PI*2);ctx.stroke()}}
  }
  function loop(now){frame=0;if(!visible||motion.matches)return;const dt=last?Math.min((now-last)/16.667,2):1;last=now;draw(dt);frame=requestAnimationFrame(loop)}
  function stop(){if(frame)cancelAnimationFrame(frame);frame=0;last=0}
  function start(){if(visible&&!motion.matches&&!frame){last=0;frame=requestAnimationFrame(loop)}}
  window.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||!fine.matches||motion.matches)return;px=e.clientX;py=e.clientY;mouse=true},{passive:true});
  window.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0&&!motion.matches&&fine.matches){bursts.push({x:e.clientX,y:e.clientY,age:0});if(bursts.length>6)bursts.shift()}},{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>mouse=false);
  window.addEventListener('blur',()=>mouse=false);
  document.addEventListener('visibilitychange',()=>{visible=!document.hidden;mouse=false;if(visible)start();else stop()});
  let resizeFrame=0;window.addEventListener('resize',()=>{if(!resizeFrame)resizeFrame=requestAnimationFrame(()=>{resizeFrame=0;fit()})},{passive:true});
  motion.addEventListener('change',()=>{stop();mouse=false;energy=0;bursts=[];draw(0);start()});fine.addEventListener('change',fit);
  fit();
})();
