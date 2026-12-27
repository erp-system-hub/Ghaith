/* =====================================================================
   fx.js — الموج الهادئ: خلفية شاشة الدخول ورأس الصفحة الرئيسية
   • طبقات ماء ناعمة متدرجة من لون المؤسسة، بحركة بطيئة وتباين منخفض: لا نقاط ولا وميض ولا حركة مفاجئة تشد العين
   • مرسومة بالكود: لا صور ولا مكتبات (تعمل مع أضعف شبكة)، وتخفف دقتها تلقائيًا على الأجهزة البطيئة
   • تتوقف عند إخفاء الصفحة أو خروجها من مجال الرؤية، وتُعرض ثابتة لمن فعّل «تقليل الحركة» في جهازه
   • الحركة مرتبطة بالوقت لا ببداية الرسم، فإعادة رسم الشاشة (تحديث تلقائي) لا تُحدث قفزة في الموج
   ===================================================================== */
(()=>{
const RM=matchMedia('(prefers-reduced-motion:reduce)');
const rgb=(()=>{const c=document.createElement('canvas');c.width=c.height=1;const x=c.getContext('2d',{willReadFrequently:true});
  return s=>{x.clearRect(0,0,1,1);x.fillStyle='#fff';x.fillStyle=s;x.fillRect(0,0,1,1);const d=x.getImageData(0,0,1,1).data;return[d[0],d[1],d[2]]}})();
const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
const ca=(c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`;
const live=new Set();let hold=null; // المشهد الحالي في شاشة الدخول

/* الطبقات من الأبعد للأقرب:
   y موضع القمة (نسبة من الارتفاع)، a ارتفاع الموجة، k عدد الموجات بعرض 1000 بكسل، v سرعة الانسياب، l درجة الإضاءة، o الشفافية، p إزاحة البداية، g خيط ذهبي خفيف */
const SEA=[
  {y:.47,a:.052,k:1.02,v:.044,l:.62,o:.26,p:0},
  {y:.56,a:.062,k:.84,v:-.054,l:.50,o:.36,p:1.7,g:1},
  {y:.66,a:.068,k:.70,v:.064,l:.36,o:.48,p:3.1},
  {y:.77,a:.066,k:.58,v:-.074,l:.21,o:.62,p:4.4},
  {y:.89,a:.056,k:.47,v:.084,l:.08,o:.80,p:5.8}];
const BAR=[
  {y:.34,a:.13,k:1.0,v:.050,l:.52,o:.30,p:.6,g:1},
  {y:.58,a:.13,k:.78,v:-.062,l:.38,o:.42,p:2.2},
  {y:.80,a:.10,k:.60,v:.074,l:.20,o:.60,p:4.0}];

function Waves(cv,o={}){
  const x=cv.getContext('2d'),L=o.set||SEA;let W=0,H=0,dpr=1,cap=1.5,raf=0,last=0,slow=0,gap=1000/(o.fps||30),seen=true,C=[],sw=0,swT=0; // sw: ارتفاع هادئ مؤقت للموج عند الضغط على «دخول»
  const colors=()=>{const s=getComputedStyle(document.documentElement),p=rgb(s.getPropertyValue('--p').trim()||'#1b6b4a'),a=rgb(s.getPropertyValue('--a').trim()||'#d9a441'),
      deep=mix(p,[4,13,20],.70),mist=mix(p,[96,214,172],.40);
    C=L.map(w=>{const top=mix(deep,mist,w.l);return{top,low:mix(deep,[4,13,20],.25),edge:mix(top,[190,244,222],.60),gold:mix(a,[255,240,210],.18)}})};
  const size=()=>{const r=cv.getBoundingClientRect();if(!r.width||!r.height)return false;dpr=Math.min(devicePixelRatio||1,cap);W=r.width;H=r.height;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);colors();return true};
  // ثلاث موجات طويلة متداخلة بسرعات مختلفة: سطح يتغير شكله ببطء ولا يتكرر بصورة ملحوظة
  const wave=(w,px,t)=>{const u=px/1000*w.k*6.2832;return Math.sin(u+t*w.v*6.2832+w.p)*.62+Math.sin(u*.47-t*w.v*4.1+w.p*2.3)*.52+Math.sin(u*1.83+t*w.v*3.3+w.p*.7)*.14};
  const frame=now=>{const t=now/1000*.75+40;
    if(sw||swT){sw+=((now<swT?1:0)-sw)*.045;if(sw<.004&&now>=swT)sw=swT=0}
    x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);
    const st=Math.max(6,W/150),tall=Math.min(H,W*1.1); // على الشاشات الطولية لا تتضخم الموجة
    L.forEach((w,i)=>{const c=C[i],A=w.a*tall*(1+sw*.55),y0=(w.y-(H>W?.10:0))*H-sw*H*.012+Math.sin(t*.11+w.p)*A*.22;
      const p=new Path2D();for(let px=-st,n=0;px<=W+st;px+=st,n++){const y=y0-wave(w,px,t)*A;n?p.lineTo(px,y):p.moveTo(px,y)}
      const f=new Path2D(p);f.lineTo(W+2*st,H+2);f.lineTo(-st,H+2);f.closePath();
      const g=x.createLinearGradient(0,y0-A*1.3,0,Math.min(H,y0+H*.42));g.addColorStop(0,ca(c.top,w.o));g.addColorStop(1,ca(c.low,Math.min(1,w.o+.12)));x.fillStyle=g;x.fill(f);
      // حافة الموجة: لمعة رقيقة تتحرك ببطء وتتلاشى عند الأطراف
      const m=(Math.sin(t*.045+w.p*1.9)*.5+.5)*W,r=W*.42,e=x.createLinearGradient(m-r,0,m+r,0),al=(w.g?.38:.24)+sw*.12,ec=w.g?c.gold:c.edge;
      e.addColorStop(0,ca(ec,0));e.addColorStop(.5,ca(ec,al));e.addColorStop(1,ca(ec,0));x.strokeStyle=e;x.lineWidth=w.g?1.5:1.1;x.stroke(p)})};
  const loop=now=>{raf=0;if(!cv.isConnected){live.delete(self);return}if(document.hidden||!seen)return;
    if(now-last>=gap-2){const a=performance.now();frame(now);last=now;
      if(performance.now()-a>12){if(++slow>10&&cap>1){cap=1;slow=0;size()}else if(slow>10&&gap<60){gap=66;slow=0}}else slow=Math.max(0,slow-1)}
    raf=requestAnimationFrame(loop)};
  const wake=()=>{if(RM.matches||raf||!seen)return;raf=requestAnimationFrame(loop)};
  const self={cv,wake,colors(){colors();if(RM.matches)frame(0)},swell(ms){if(RM.matches)return;swT=performance.now()+(ms||2600);sw=sw||.001;wake()}};
  const ro=new ResizeObserver(()=>{if(!cv.isConnected){ro.disconnect();return}if(size())frame(RM.matches?0:performance.now())});ro.observe(cv);
  if(window.IntersectionObserver){const io=new IntersectionObserver(e=>{if(!cv.isConnected){io.disconnect();return}seen=e[e.length-1].isIntersecting;if(seen)wake()});io.observe(cv)}
  if(size())frame(RM.matches?0:performance.now());
  live.add(self);wake();return self}

document.addEventListener('visibilitychange',()=>{if(!document.hidden)live.forEach(s=>s.wake())});
window.FX={Waves,
  still(cv){const w=Waves(cv,{set:SEA,fps:12});return w},
  login(root){const cv=root.querySelector('canvas');if(cv)hold=Waves(cv,{set:SEA})},
  // أثناء التحقق من الحساب: يعلو الموج قليلًا ثم يهدأ
  ping(){if(hold&&hold.cv.isConnected)hold.swell()},
  // نجاح الدخول: تتلاشى الخلفية بهدوء ويظهر النظام
  leave(){const lx=document.querySelector('#v .lx');if(!lx||RM.matches||!hold)return;const sc=lx.querySelector('.lw');if(!sc)return;
    const o=document.createElement('div');o.className='lwo';o.append(sc);document.body.append(o);hold=null;requestAnimationFrame(()=>requestAnimationFrame(()=>o.classList.add('go')));setTimeout(()=>o.remove(),800)},
  hero(cv){return Waves(cv,{set:BAR,fps:24})},
  recolor(){live.forEach(s=>{if(s.cv.isConnected)s.colors();else live.delete(s)})}};
})();
