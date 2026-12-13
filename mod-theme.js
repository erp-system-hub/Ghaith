/* الواجهة الجديدة: الشكل العام، شاشة الدخول، ولوحة الرئيسية */
(()=>{
const st=document.createElement('style');st.textContent=`
:root{--sd:color-mix(in srgb,var(--p) 38%,#000);--sw:244px}
header{background:var(--c);color:var(--t);border-bottom:1px solid var(--l);box-shadow:none}
#hb .b.h{background:var(--c);color:var(--t);border:1px solid var(--l);min-height:38px}
#hb [data-a=cmd]{min-width:240px;justify-content:flex-start}#hb [data-a=cmd]::after{content:'بحث سريع عن أي شاشة';color:var(--m);font-weight:400}
#hb .pv .av{background:var(--p);color:#fff}
#side{background:var(--sd);border:0;padding:14px 10px}
#side .mi,#side .mi .ic{color:#cfe0d7}#side .mi{border-radius:12px;min-height:44px}
#side .mi:hover,#side #nav button:hover{background:#ffffff14}
#side .mi.on,#side .mi.hm.on{background:color-mix(in srgb,var(--a) 22%,transparent);color:color-mix(in srgb,var(--a) 55%,#fff)}
#side .mi.on .ic,#side .mi.hm.on .ic{color:inherit}
#side #nav{border-color:#ffffff26}#side #nav button{color:#cfe0d7}#side #nav .nvg{color:#8fb0a0}
#side #nav button.on{background:var(--a);color:#132a1f}
.card,.box,.kc{border:1px solid var(--l);border-radius:18px;box-shadow:0 8px 24px #0c2a1e0d}
.card{padding:16px 18px}.card h2{font-size:28px;font-weight:800}.box{padding:18px}
.b{border-radius:10px;padding:7px 14px}input,select,textarea{border-radius:10px;padding:8px 10px}
th{font-size:12px;color:var(--m)}td{padding:10px 8px}
.lx{display:grid;grid-template-columns:1fr 1.2fr;gap:16px;min-height:calc(100vh - 34px)}
.lf{display:flex;align-items:center;justify-content:center}
.lx .lg{width:100%;max-width:400px;margin:0;border:0;box-shadow:none;background:none}
.lx .lg h2{font-size:34px;color:var(--t)}.lx .lg input{height:52px;border-radius:14px}.lx .pwe{top:9px}
.lx #lb{height:54px;border-radius:14px;font-size:17px;margin-top:8px}
.la{border-radius:28px;background:var(--sd) center/cover;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:32px;text-align:center}
.la p{font-size:30px;font-weight:800;margin:0}.la.pic{justify-content:flex-end}
.la{position:relative;overflow:hidden}.la>*{position:relative}
.la>.lai{position:absolute;inset:0;background:center/cover;opacity:0;transition:opacity .5s ease}.la>.lai.in{opacity:1}
.la.ld{background:linear-gradient(100deg,var(--l) 35%,var(--s) 50%,var(--l) 65%) 0 0/250% 100%;animation:lash 1.6s linear infinite}
@keyframes lash{to{background-position:-250% 0}}
@media(prefers-reduced-motion:reduce){.la.ld{animation:none}.la>.lai{transition:none}}
.gg{display:grid;grid-template-columns:2fr 1fr;gap:16px}
.gch{display:flex;gap:14px;height:200px}.gch>div{flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:4px;font-size:12px;color:var(--m)}
.gch i{width:100%;max-width:56px;border-radius:8px 8px 0 0;background:color-mix(in srgb,var(--p) 35%,var(--c))}.gch>div:last-child i{background:var(--p)}
.gdn{width:150px;height:150px;border-radius:50%;margin:0 auto 12px;mask:radial-gradient(circle,#0000 52%,#000 53%);-webkit-mask:radial-gradient(circle,#0000 52%,#000 53%)}
@media(max-width:800px){.lx,.gg{grid-template-columns:1fr}.la{display:none}}
@media(max-width:640px){#hb [data-a=cmd]{min-width:0}#hb [data-a=cmd]::after{content:none}}`;
document.head.appendChild(st);

const DROP=`<svg viewBox="0 0 600 400" width="100%" style="max-width:480px" aria-hidden="true">${[[36,1],[86,.7],[146,.48],[214,.3],[292,.16]].map(([r,o])=>`<ellipse cx="300" cy="300" rx="${r}" ry="${r*.3}" fill="none" stroke-width="1.5" opacity="${o}" style="stroke:var(--a)"/>`).join('')}<path d="M300 30v80" stroke-width="2" opacity=".5" style="stroke:var(--a)"/><path d="M300 124c30 42 46 66 46 87a46 46 0 0 1-92 0c0-21 16-45 46-87z" style="fill:var(--a)"/></svg>`;
/* لوحة صورة الدخول: لا تُرسم الرسمة الافتراضية إلا إذا أكّد الخادم (أو النسخة المحفوظة في المتصفح) أنه لا توجد صورة مخصّصة.
   قبل معرفة الإعدادات (أول زيارة) تظهر لوحة محايدة، والصورة المخصّصة تُحمَّل أولًا ثم تظهر بتلاشٍ ناعم فلا تُرى لوحة فارغة ولا قفزة */
const split=()=>{const v=$('#v'),box=v.querySelector('.box.lg');if(!box||box.closest('.lx'))return;
  const c=S(),kn=typeof BR==='undefined'||BR.ok,pic=kn&&c.loginImg,w=document.createElement('div');w.className='lx';
  w.innerHTML=`<div class="lf"></div><div class="la${kn?'':' ld'}">${pic?'<div class="lai"></div>':kn?DROP:''}<p>${kn?esc(c.tag||''):''}</p></div>`;
  const art=w.lastChild;
  if(box.querySelector('#lu')){box.querySelector('h2').textContent='أهلًا بعودتك';box.querySelector('p').textContent=kn?'سجّل الدخول إلى '+c.org:'سجّل الدخول'}
  v.appendChild(w);w.firstChild.appendChild(box);
  if(pic){art.classList.add('pic');const ai=art.firstChild,u=c.loginImg,t0=performance.now(),
    // الصورة التي تجهز خلال لحظات (محفوظة/مضمّنة) تظهر فورًا، والبطيئة (رابط خارجي) تظهر بتلاشٍ ناعم
    show=()=>{if(!ai.isConnected)return;ai.style.backgroundImage=`linear-gradient(#0000 45%,#000b),url(${JSON.stringify(u)})`;if(performance.now()-t0<150)ai.style.transition='none';ai.classList.add('in')};
    // على الشاشات الصغيرة اللوحة مخفية: لا نحمّل الصورة مسبقًا (كان المتصفح لا يجلبها أصلًا)
    if(getComputedStyle(art).display==='none')show();else{const im=new Image();im.onload=im.onerror=show;im.src=u}}};
['loginView','fgView'].forEach(n=>{const o=window[n];window[n]=function(){o.apply(this,arguments);split()}});

/* لوحة الرئيسية من البيانات الفعلية المتاحة للمستخدم */
const f=n=>Math.round(n).toLocaleString('en-US');
const dash=()=>{const t=new Date(),M=[5,4,3,2,1,0].map(i=>{const d=new Date(t.getFullYear(),t.getMonth()-i,1);return [d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'),d.toLocaleDateString('ar-EG',{month:'long'})]});
  const dn=D.don&&D.don.donations,ok=(dn||[]).filter(x=>!['مسودة','مرفوض','ملغي'].includes(x.st)),inM=ok.filter(x=>M.some(m=>String(x.date).startsWith(m[0])));
  const v=M.map(m=>ok.filter(x=>String(x.date).startsWith(m[0])).reduce((s,x)=>s+(+x.amount||0),0)),mx=Math.max(1,...v);
  const k=[];if(dn)k.push(['تبرعات الشهر',f(v[5])],['تبرعات بانتظار الاعتماد',dn.filter(x=>x.st==='مسودة').length]);
  if(D.ap)k.push(['بانتظار اعتمادك',D.ap.n||0]);if(D.pr)k.push(['طلبات شراء جديدة',D.pr.filter(p=>p.st==='جديد').length]);
  if(D.ben&&D.ben.list)k.push(['المستفيدون',f(D.ben.list.length)]);
  const g={};inM.forEach(x=>g[x.kind||'أخرى']=(g[x.kind||'أخرى']||0)+(+x.amount||0));
  const E=Object.entries(g),tot=E.reduce((s,e)=>s+e[1],0),C=['var(--p)','var(--a)','#3d7ea6','#b4532f','#7a5ea8'];let o=0;
  return `<div class="cards">${k.map(c=>`<div class="card"><small>${c[0]}</small><h2>${c[1]}</h2></div>`).join('')}</div>`+
   (dn?`<div class="gg"><div class="box"><h3>التبرعات خلال ٦ أشهر</h3><div class="gch">${M.map((m,i)=>`<div><b>${v[i]?f(v[i]):''}</b><i style="height:${v[i]/mx*140}px"></i>${m[1]}</div>`).join('')}</div></div>
   <div class="box"><h3>توزيع التبرعات حسب النوع</h3>${tot?`<div class="gdn" style="background:conic-gradient(${E.map((e,i)=>`${C[i%5]} ${o}% ${o+=e[1]/tot*100}%`).join()})"></div>`+E.map((e,i)=>`<div><b style="color:${C[i%5]}">●</b> ${esc(e[0])} — ${Math.round(e[1]/tot*100)}%</div>`).join(''):'<p class="mu">لا توجد تبرعات معتمدة في هذه الفترة.</p>'}</div></div>`:'')};
{const o=window.render;window.render=function(){o.apply(this,arguments);if(window.UX&&UX.home&&D.user&&API_URL&&!D.__core)$('#v').insertAdjacentHTML('afterbegin',dash())}}

/* ضغط صورة واجهة الدخول لتناسب خلية التخزين */
window.lgi=fl=>{if(!fl)return;const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{let k=Math.min(1,1200/Math.max(im.width,im.height)),q=.8;
  for(let n=0;n<14;n++){const c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);const x=c.getContext('2d');x.fillStyle='#0c2a1e';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);
    let u=c.toDataURL('image/webp',q);if(!u.startsWith('data:image/webp'))u=c.toDataURL('image/jpeg',q);
    if(u.length<=44000){$('#sf [name=loginImg]').value=u;toast('تم تجهيز الصورة، اضغط حفظ الإعدادات');return}k*=.85;q=Math.max(.5,q-.04)}
  toast('تعذّر ضغط الصورة، استخدم رابطًا',1)};im.src=r.result};r.readAsDataURL(fl)};
})();
