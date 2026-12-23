/* =====================================================================
   fx.js — سطح الماء: مشهد «غيث» في شاشة الدخول ورأس الصفحة الرئيسية
   • شبكة نقاط بمنظور ثلاثي الأبعاد، تسقط عليها قطرات فتنتشر دوائرها. مرسومة بالكود: لا صور ولا مكتبات (يعمل مع أضعف شبكة)
   • يقلّل كثافته تلقائيًا على الأجهزة البطيئة، ويتوقف عند إخفاء الصفحة، ويُعرض ثابتًا لمن فعّل «تقليل الحركة» في جهازه
   ===================================================================== */
(()=>{
const RM=matchMedia('(prefers-reduced-motion:reduce)');
const rgb=(()=>{const c=document.createElement('canvas');c.width=c.height=1;const x=c.getContext('2d',{willReadFrequently:true});
  return s=>{x.clearRect(0,0,1,1);x.fillStyle='#fff';x.fillStyle=s;x.fillRect(0,0,1,1);const d=x.getImageData(0,0,1,1).data;return[d[0],d[1],d[2]]}})();
const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
const live=new Set();let hold=null; // المشهد الحالي في شاشة الدخول
function Rain(cv,o={}){
  const x=cv.getContext('2d');let W=0,H=0,dpr=1,P=[],raf=0,last=0,dens=o.dens||1,slow=0,next=0,t0=performance.now(),until=o.run?t0+o.run:Infinity;const drops=[],B=7;let pal=[];
  const C={hz:o.hz||.34,cam:o.cam||1};
  const colors=()=>{const s=getComputedStyle(document.documentElement),p=rgb(s.getPropertyValue('--p').trim()||'#1b6b4a'),a=rgb(s.getPropertyValue('--a').trim()||'#d9a441'),w=mix(p,[190,255,232],.62);
    pal=[];for(let i=0;i<B;i++){const t=i/(B-1),c=t<.55?mix(mix(p,w,.35),w,t/.55):mix(w,mix(a,[255,240,205],.25),(t-.55)/.45);pal.push(`rgba(${c[0]},${c[1]},${c[2]},${(.2+.8*Math.pow(t,.95)).toFixed(2)})`)}};
  const size=()=>{const r=cv.getBoundingClientRect();if(!r.width||!r.height)return false;dpr=Math.min(devicePixelRatio||1,1.75);W=r.width;H=r.height;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);grid();colors();return true};
  const grid=()=>{P=[];const hy=H*C.hz,f=H*.95*C.cam,rows=Math.round((o.rows||40)*dens),zn=1.02*C.cam,zf=9.5;
    for(let k=0;k<rows;k++){const u=k/(rows-1),z=zn*Math.pow(zf/zn,Math.pow(1-u,1.0)),s=f/z,half=W/2/s+.3,st=(.013+.0205*z)/dens;
      for(let q=-Math.ceil(half/st);q<=half/st;q++){const wx=(q+(k%2?.5:0))*st;P.push(wx,z,W/2+wx*s,hy+(H-hy)*zn/z,s,Math.max(1,Math.min(3.4,s*.0042)))}}};
  const world=(sx,sy)=>{const hy=H*C.hz,f=H*.95*C.cam,z=Math.max(1.1,Math.min(8,1.02*C.cam*(H-hy)/Math.max(8,sy-hy)));return[(sx-W/2)*z/f,z]};
  const drop=(wx,wz,amp,fall)=>{if(drops.length>11)drops.shift();drops.push({x:wx,z:wz,a:amp||1,t:performance.now()+(fall===0?0:620)})};
  const rnd=()=>{const z=2+Math.random()*3.4;drop((Math.random()-.5)*z*W/H*.95,z,.75+Math.random()*.5)};
  const frame=now=>{
    x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);
    const L=drops.filter(d=>now-d.t<6400).map(d=>({d,g:(now-d.t)/1000}));const Q=Array.from({length:B},()=>[]),n=P.length,tm=(now-t0)/1000;
    for(let i=0;i<n;i+=6){const wx=P[i],z=P[i+1];let h=.012*Math.sin(wx*2.1+tm*.7+z*1.3)+.009*Math.sin(z*3.1-tm*.9);
      for(const r of L){if(r.g<0)continue;const dx=wx-r.d.x,dz=z-r.d.z,D=Math.sqrt(dx*dx+dz*dz),q=D-r.g*.78,w=.26+.04*r.g;if(q>w||q<-1.35)continue;
        h+=r.d.a*.125*Math.exp(-r.g*.34)*Math.cos(q*23)*Math.exp(-(q*q)/(w*(q<0?1.3:.12)))}
      const v=Math.min(1,Math.max(0,.2+Math.abs(h)*8+h*9)),fade=Math.min(1,(10.2-z)/5),b=Math.min(B-1,Math.max(0,Math.round(v*fade*(B-1))));Q[b].push(P[i+2],P[i+3]-h*P[i+4]*.5,P[i+5]*(1+v*.7))}
    for(let b=0;b<B;b++){x.fillStyle=pal[b];const q=Q[b];for(let i=0;i<q.length;i+=3){const s=q[i+2];x.fillRect(q[i]-s/2,q[i+1]-s/2,s,s)}}
    // القطرة أثناء سقوطها: خيط ضوء رفيع ينتهي عند نقطة الارتطام
    for(const r of L){if(r.g>=0||o.flat)continue;const z=r.d.z,s=H*.95*C.cam/z,sx=W/2+r.d.x*s,sy=H*C.hz+(H-H*C.hz)*1.02*C.cam/z,p=1+r.g/.62,y=sy*p*p,len=26+60*p;const g=x.createLinearGradient(0,y-len,0,y);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(1,pal[B-1]);x.fillStyle=g;x.fillRect(sx-.8,y-len,1.6,len)}
  };
  const loop=now=>{raf=0;if(!cv.isConnected){live.delete(self);return}if(document.hidden||now>until)return;
    if(now-last>=(o.fps?1000/o.fps:30)){const a=performance.now();if(now>next){if(!o.quiet)rnd();next=now+(o.every||1500)*(.6+Math.random()*.9)}frame(now);last=now;
      if(performance.now()-a>15){if(++slow>8&&dens>.5){dens*=.72;slow=0;grid()}}else slow=Math.max(0,slow-1)}
    raf=requestAnimationFrame(loop)};
  const wake=ms=>{if(RM.matches)return;if(ms)until=Math.max(until===Infinity?Infinity:until,performance.now()+ms);if(!raf)raf=requestAnimationFrame(loop)};
  const still=()=>{const n=performance.now();drops.length=0;[[-1.1,2.5,1.1,1.5],[1.3,3.4,1,2.1],[.1,1.8,.8,.9],[-2.6,4.6,1,1.2]].forEach(d=>drops.push({x:d[0],z:d[1],a:d[2],t:n-d[3]*1000}));frame(n)};
  const self={cv,wake,colors,drop:(sx,sy,a)=>{const w=world(sx,sy);drop(w[0],w[1],a||1.3,0);wake(5000)},stop(){until=0}};
  const ro=new ResizeObserver(()=>{if(cv.isConnected&&size()){if(RM.matches)still();else frame(performance.now())}else if(!cv.isConnected)ro.disconnect()});ro.observe(cv);
  if(size()){if(RM.matches)still();else{for(let i=0;i<4;i++){const z=[2.15,2.9,3.8,5][i];drop([.35,-.9,1.7,-.4][i]*Math.min(1,W/H/1.4)-(o.quiet?0:.25),z,[1.5,1,1,1][i],0);drops[drops.length-1].t-=[500,1300,2100,900][i]}wake()}}
  live.add(self);return self}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)live.forEach(s=>s.wake())});
window.FX={Rain,
  login(root){const cv=root.querySelector('canvas');if(!cv)return;const s=Rain(cv,{hz:innerWidth<800?.2:.36,rows:innerWidth<800?44:54,every:950});hold=s;let lm=0;
    root.addEventListener('pointermove',e=>{const n=performance.now();if(n-lm<420||e.pointerType==='touch'||e.target.closest('.lg'))return;const r=cv.getBoundingClientRect();if(e.clientY-r.top<r.height*.4)return;lm=n;s.drop(e.clientX-r.left,e.clientY-r.top,.5)});
    root.addEventListener('pointerdown',e=>{if(e.target.closest('.lg'))return;const r=cv.getBoundingClientRect();s.drop(e.clientX-r.left,e.clientY-r.top,1.4)})},
  ping(el){if(!hold||!hold.cv.isConnected||!el)return;const a=el.getBoundingClientRect(),r=hold.cv.getBoundingClientRect();hold.drop(a.left+a.width/2-r.left,Math.max(r.height*.55,a.bottom-r.top),1.8)},
  // نجاح الدخول: يبقى المشهد لحظة فوق النظام ثم تنفتح منه دائرة تتسع من مكان زر الدخول
  leave(){const lx=document.querySelector('#v .lx');if(!lx||RM.matches||!hold)return;const sc=lx.querySelector('.lw');if(!sc)return;const b=lx.querySelector('#lb'),r=b?b.getBoundingClientRect():{left:innerWidth/2,top:innerHeight/2,width:0,height:0};
    const o=document.createElement('div');o.className='lwo';o.style.setProperty('--x',(r.left+r.width/2)+'px');o.style.setProperty('--y',(r.top+r.height/2)+'px');o.append(sc);document.body.append(o);hold=null;requestAnimationFrame(()=>o.classList.add('go'));setTimeout(()=>o.remove(),1000)},
  hero(cv){return Rain(cv,{hz:-.12,cam:1,rows:26,every:1300,run:5200,fps:34})},
  recolor(){live.forEach(s=>s.cv.isConnected&&s.colors())}};
})();
