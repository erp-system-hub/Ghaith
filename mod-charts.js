/* =====================================================================
   mod-charts.js — رسوم تفاعلية لكل اللوحات، ولوحة الرئيسية
   • CH.html(مواصفة): أعمدة cols (متجاورة أو مكدّسة)، خطوط line، أشرطة أفقية bars، حلقة ring
   • المرور بالماوس أو اللمس يُظهر الأرقام، والضغط يفتح تفصيل الشهر، والأيقونة تعرض نفس الأرقام كجدول، والضغط على اسم السلسلة يخفيها
   • الألوان من --s1..--s5 (مضبوطة للفاتح والداكن ولضعف تمييز الألوان)، ونفس السلسلة تحتفظ بلونها دائمًا
   ===================================================================== */
(()=>{
const SP=new Map();let N=0;
const neg=(v,s)=>v<0?'\u2066'+s+'\u2069':s,nl=(v,d)=>neg(v,(+v||0).toLocaleString('en-US',{maximumFractionDigits:d})),nf=v=>nl(+v||0,2),sf=v=>{const a=Math.abs(v);return a>=1e6?nl(v/1e6,1)+' م':a>=1e3?nl(v/1e3,a<1e4?1:0)+' ألف':nf(Math.round(v*100)/100)};
const nice=m=>{if(!(m>0))return 1;const p=10**Math.floor(Math.log10(m)),x=m/p;return (x<=1?1:x<=2?2:x<=2.5?2.5:x<=5?5:10)*p};
const CH=window.CH={get:id=>SP.get(id)};
/* مواصفة: {t:'cols'|'line'|'bars'|'ring', x:[تسميات], s:[{n,c,v:[]}], u:'ج.م', stack, title, sub, more(i) ← صفوف تفصيل, go:'mod|view', h} */
CH.html=o=>{const id='c'+(++N);if(SP.size>60)[...SP.keys()].forEach(k=>{if(!document.querySelector(`[data-ch="${k}"]`)&&+k.slice(1)<N-20)SP.delete(k)});SP.set(id,{off:new Set(),...o});return `<div class="chx" data-ch="${id}"${o.h?` style="--chh:${o.h}px"`:''}></div>`};
const vis=o=>o.s.map((s,i)=>({...s,i})).filter(s=>!o.off.has(s.i));
const leg=o=>o.s.length>1&&o.t!=='ring'?`<div class="chl">${o.s.map((s,i)=>`<button type="button" class="${o.off.has(i)?'off':''}" data-cl="${i}" aria-pressed="${!o.off.has(i)}"><i style="background:var(${s.c})"${o.t==='line'?' class="ln"':''}></i>${esc(s.n)}</button>`).join('')}</div>`:'';
const tblOf=o=>o.t==='bars'||o.t==='ring'?tbl(['البند',o.u||'القيمة'],o.x.map((l,i)=>[esc(l),nf(o.s[0].v[i])])):tbl(['الشهر'].concat(o.s.map(s=>esc(s.n))),o.x.map((l,i)=>[esc(l)].concat(o.s.map(s=>s.v[i]==null?'—':nf(s.v[i])))));
const draw=e=>{const o=SP.get(e.dataset.ch);if(!o)return;const W=Math.floor(e.clientWidth);if(!W)return;e.dataset.w=W;
  if(o.tb){e.innerHTML=`<div class="cht">${tblOf(o)}</div>`;return}
  const has=o.s.some(s=>s.v.some(v=>v));if(!has){e.innerHTML='<div class="empty">لا أرقام في هذه الفترة</div>';return}
  if(o.t==='bars'){const m=Math.max(...o.s[0].v,1);e.innerHTML=`<div class="chb">${o.x.map((l,i)=>{const v=o.s[0].v[i],t=o.tot||0;return `<button type="button" data-ci="${i}"><span>${esc(l)}</span><b>${sf(v)}${o.pct&&t?` <small>${Math.round(v/t*100)}%</small>`:''}</b><i><em style="width:${Math.max(1.5,Math.abs(v)/m*100)}%;background:var(${o.s[0].c})"></em></i></button>`}).join('')}</div>`;return}
  if(o.t==='ring'){const T=o.s[0].v.reduce((a,b)=>a+Math.max(0,b),0)||1,R=62,C=2*Math.PI*R,g=2.5;let a=0;
    e.innerHTML=`<div class="chr"><svg viewBox="0 0 160 160" role="img" aria-label="${esc(o.title||'')}">${o.x.map((l,i)=>{const p=Math.max(0,o.s[0].v[i])/T*C,s=`<circle class="arc" data-ci="${i}" cx="80" cy="80" r="${R}" fill="none" stroke="var(--s${i%5+1})" stroke-width="22" stroke-dasharray="${Math.max(.1,p-g)} ${C}" stroke-dashoffset="${-a}" transform="rotate(-90 80 80)"/>`;a+=p;return s}).join('')}<text x="80" y="77" text-anchor="middle" class="rt">${sf(T)}</text><text x="80" y="97" text-anchor="middle" class="ru">${esc(o.u||'')}</text></svg><div class="chk2">${o.x.map((l,i)=>`<button type="button" data-ci="${i}"><i style="background:var(--s${i%5+1})"></i><span>${esc(l)}</span><b>${Math.round(o.s[0].v[i]/T*100)}%</b></button>`).join('')}</div></div>`;return}
  /* محور زمني: أقدم شهر على اليمين كاتجاه القراءة */
  const S=vis(o),H=o.h||230,n=o.x.length,all=S.flatMap(s=>s.v.map(v=>v||0)),st=o.stack&&o.t==='cols',hiv=Math.max(0,...(st?o.x.map((_,i)=>S.reduce((a,s)=>a+Math.max(0,s.v[i]||0),0)):all)),mnv=Math.min(0,...all),stp=nice(Math.max(1e-4,hiv-mnv)/4.2),mx=Math.max(Math.ceil(hiv/stp-1e-9)*stp,mnv<0?0:stp),mn=-Math.ceil(-mnv/stp-1e-9)*stp,tk=Math.round((mx-mn)/stp); // خطوات مريحة للقراءة: 1، 2، 2.5، 5
  const tL=Array.from({length:tk+1},(_,i)=>mn+(mx-mn)*i/tk),lw=Math.max(...tL.map(v=>sf(v).length))*6.6+10,L=6,Rr=lw,T=22,B=26,pw=W-L-Rr,ph=H-T-B,y=v=>T+ph-(v-mn)/(mx-mn)*ph,bw=pw/n,cx=i=>W-Rr-(i+.5)*bw,every=Math.ceil(n/Math.max(1,Math.floor(pw/46)));
  let g=tL.map(v=>`<line x1="${L}" x2="${W-Rr}" y1="${y(v)}" y2="${y(v)}" class="${Math.abs(v)<1e-9?'ax':'gr'}"/><text x="${W-Rr+8}" y="${y(v)+4}" class="tk" text-anchor="end" direction="rtl">${sf(v)}</text>`).join('');
  g+=o.x.map((l,i)=>(n-1-i)%every?'':`<text x="${cx(i)}" y="${H-7}" class="tk" text-anchor="middle">${esc(String(l).length>7&&bw<54?String(l).slice(0,6):l)}</text>`).join('');
  if(o.t==='cols'){const gw=Math.min(st?34:S.length*24,bw*.68),w=st?gw:(gw-(S.length-1)*2)/Math.max(1,S.length);
    o.x.forEach((_,i)=>{let up=0;S.forEach((s,k)=>{const v=s.v[i]||0;if(!v)return;const y0=st?y(up):y(0),y1=st?y(up+v):y(v),h=Math.max(1.5,Math.abs(y0-y1)-(st&&up?2:0)),x=cx(i)+gw/2-(st?gw:(k+1)*w+k*2),top=Math.min(y0-(st&&up?2:0),y1),last=!st||k===S.length-1||!S.slice(k+1).some(z=>z.v[i]),r=last?Math.min(4,w/2,h):0;if(st)up+=v;
      g+=`<path class="bar" data-i="${i}" style="fill:var(${s.c});transform-origin:0 ${y(0)}px;animation-delay:${i*18}ms" d="${v<0?`M${x},${top}h${w}v${h-r}q0,${r} ${-r},${r}h${-(w-2*r)}q${-r},0 ${-r},${-r}z`:`M${x},${top+h}v${-(h-r)}q0,${-r} ${r},${-r}h${w-2*r}q${r},0 ${r},${r}v${h-r}z`}"/>`})});
    if(S.length===1||st){const V=o.x.map((_,i)=>S.reduce((a,s)=>a+(s.v[i]||0),0)),bi=V.indexOf(Math.max(...V));[bi,n-1].filter((x,i,a)=>a.indexOf(x)===i&&V[x]).forEach(i=>{if(V[i]>0&&bw>30)g+=`<text x="${cx(i)}" y="${y(V[i])-6}" class="vl" text-anchor="middle" direction="rtl">${sf(V[i])}</text>`})}}
  else S.forEach(s=>{const P=s.v.map((v,i)=>v==null?null:[cx(i),y(v)]),seg=[];let c=[];P.forEach(p=>{if(p)c.push(p);else if(c.length){seg.push(c);c=[]}});if(c.length)seg.push(c);
    seg.forEach(q=>{const d=q.map((p,i)=>(i?'L':'M')+p[0]+','+p[1]).join('');if(S.length===1&&q.length>1)g+=`<path d="${d}L${q[q.length-1][0]},${y(mn)}L${q[0][0]},${y(mn)}z" style="fill:var(${s.c});opacity:.1"/>`;g+=`<path d="${d}" class="ln" style="stroke:var(${s.c})"/>`});
    P.forEach((p,i)=>{if(p&&(n<=12))g+=`<circle cx="${p[0]}" cy="${p[1]}" r="4" class="pt" style="fill:var(${s.c})"/>`});const lp=[...P].reverse().find(Boolean),li=lp?P.lastIndexOf(lp):-1;if(S.length===1&&lp)g+=`<text x="${lp[0]+(li===n-1?2:0)}" y="${lp[1]-10}" class="vl" text-anchor="middle" direction="rtl">${sf(s.v[li])}</text>`});
  g+=`<line class="cur" y1="${T-6}" y2="${T+ph}" x1="0" x2="0"/>`+o.x.map((l,i)=>`<rect class="hit" data-ci="${i}" x="${cx(i)-bw/2}" y="0" width="${bw}" height="${H}" tabindex="0" role="button" aria-label="${esc(l)}: ${S.map(s=>esc(s.n)+' '+nf(s.v[i])).join('، ')}"/>`).join('');
  e.innerHTML=leg(o)+`<svg class="chs" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="group" aria-label="${esc(o.title||'')}">${g}</svg>`};
CH.paint=root=>(root||document).querySelectorAll('.chx').forEach(e=>{if(e.dataset.w!=Math.floor(e.clientWidth)||!e.firstChild)draw(e)});
const ro=new ResizeObserver(R=>R.forEach(r=>{const e=r.target;if(!e.isConnected){ro.unobserve(e);return}if(e.dataset.w!=Math.floor(e.clientWidth))draw(e)}));
const seen=n=>{if(n.nodeType!==1)return;(n.matches('.chx')?[n]:n.querySelectorAll('.chx')).forEach(e=>{if(!e.dataset.on){e.dataset.on=1;draw(e);ro.observe(e)}})};
new MutationObserver(M=>M.forEach(m=>m.addedNodes.forEach(seen))).observe(document.body,{childList:true,subtree:true});

/* ---------- التلميح ---------- */
let tip=null,cur='';
const hide=()=>{if(tip){tip.hidden=true;cur='';document.querySelectorAll('.chs.on').forEach(s=>s.classList.remove('on'))}};
const show=(el,i,ev)=>{const e=el.closest('.chx'),o=SP.get(e.dataset.ch);if(!o)return;const k=e.dataset.ch+'|'+i;if(!tip){tip=document.createElement('div');tip.className='chp';tip.setAttribute('role','status');document.body.append(tip)}
  if(cur!==k){cur=k;const S=vis(o),rows=o.t==='bars'||o.t==='ring'?[[null,o.u||'القيمة',o.s[0].v[i]]]:S.map(s=>[s.c,s.n,s.v[i]]),T=o.stack&&S.length>1?S.reduce((a,s)=>a+(s.v[i]||0),0):null,df=o.diff&&S.length===2?(S[0].v[i]||0)-(S[1].v[i]||0):null;
    tip.innerHTML=`<b>${esc(o.full&&o.full[i]||o.x[i])}</b>${rows.map(r=>`<div>${r[0]?`<i style="background:var(${r[0]})"></i>`:''}<span>${esc(r[1])}</span><strong>${r[2]==null?'—':nf(r[2])}</strong></div>`).join('')}${T!==null?`<div class="tt"><span>الإجمالي</span><strong>${nf(T)}</strong></div>`:''}${df!==null?`<div class="tt"><span>${esc(o.diff)}</span><strong>${nf(df)}</strong></div>`:''}${o.more?`<small>${TCH()?'اضغط مرة أخرى للتفاصيل':'اضغط للتفاصيل'}</small>`:''}`;
    document.querySelectorAll('.chs.on').forEach(s=>s.classList.remove('on'));const sv=e.querySelector('.chs');if(sv){sv.classList.add('on');const h=sv.querySelector(`.hit[data-ci="${i}"]`),c=sv.querySelector('.cur'),x=+h.getAttribute('x')+ +h.getAttribute('width')/2;c.setAttribute('x1',x);c.setAttribute('x2',x);sv.querySelectorAll('.bar').forEach(b=>b.classList.toggle('dim',b.dataset.i!==String(i)))}}
  tip.hidden=false;const r=el.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight,cx=ev&&ev.clientX&&o.t!=='cols'&&o.t!=='line'?ev.clientX:r.left+r.width/2,top=(o.t==='cols'||o.t==='line'?e.querySelector('.chs').getBoundingClientRect().top:r.top)-h+(o.t==='cols'||o.t==='line'?14:-8);
  tip.style.left=Math.max(6,Math.min(innerWidth-w-6,cx-w/2))+'px';tip.style.top=(top<64?r.bottom+8>innerHeight-h?Math.max(6,innerHeight-h-8):Math.min(r.bottom+8,innerHeight-h-8):top)+'px'};
document.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const h=e.target.closest&&e.target.closest('.chx [data-ci]');if(h)show(h,+h.dataset.ci,e);else if(cur)hide()});
document.addEventListener('focusin',e=>{const h=e.target.closest&&e.target.closest('.chs .hit');if(h&&e.target.matches(':focus-visible'))show(h,+h.dataset.ci)});
addEventListener('scroll',hide,true);
document.addEventListener('click',e=>{const c=e.target.closest&&e.target.closest('[data-cl]');if(c){const x=c.closest('.chx'),o=SP.get(x.dataset.ch),i=+c.dataset.cl;if(o.off.has(i))o.off.delete(i);else if(o.off.size<o.s.length-1)o.off.add(i);hide();draw(x);return}
  const h=e.target.closest&&e.target.closest('.chx [data-ci]');if(!h){hide();return}const x=h.closest('.chx'),o=SP.get(x.dataset.ch),i=+h.dataset.ci,k=x.dataset.ch+'|'+i;if(TCH()&&cur!==k){show(h,i,e);return}
  if(o.more){hide();more(o,i)}else if(o.go){hide();A.jump(o.go)}else show(h,i,e)});
document.addEventListener('keydown',e=>{const h=e.target.closest&&e.target.closest('.chs .hit');if(h&&(e.key==='Enter'||e.key===' ')){e.preventDefault();const o=SP.get(h.closest('.chx').dataset.ch);if(o.more)more(o,+h.dataset.ci)}});
const more=(o,i)=>{const R=o.more(i)||[],S=o.s.filter((s,k)=>!o.off.has(k)),m=Math.max(1,...R.map(r=>Math.abs(r[1])));
  const d=sheet(esc((o.title||'')+' — '+(o.full&&o.full[i]||o.x[i])),`<div class="wa-kv">${S.map(s=>`<div><small>${esc(s.n)}</small><b>${nf(s.v[i])}</b></div>`).join('')}</div>${R.length?`<h4>${esc(o.by||'التفصيل')}</h4><div class="chb">${R.map(r=>`<div><span>${esc(r[0])}</span><b>${nf(r[1])}</b><i><em style="width:${Math.max(1.5,Math.abs(r[1])/m*100)}%;background:var(${o.s[0].c})"></em></i></div>`).join('')}</div>`:'<p class="mu">لا تفصيل لهذا الشهر.</p>'}`,{foot:o.go?'<button type="button" class="b" data-go>فتح الشاشة</button><button type="button" class="b o" data-shx>إغلاق</button>':''});
  const g=d.querySelector('[data-go]');if(g)g.onclick=()=>{d.close();A.jump(o.go)}};
A.chtb=(id)=>{const o=SP.get(id),e=document.querySelector(`[data-ch="${id}"]`);if(!o||!e)return;o.tb=!o.tb;hide();draw(e);const b=e.closest('.box')&&e.closest('.box').querySelector('[data-a=chtb]');if(b)b.setAttribute('aria-pressed',!!o.tb)};
/* بطاقة رسم بعنوان وزر جدول */
CH.box=(o,extra='')=>{const h=CH.html(o),id=/data-ch="(\w+)"/.exec(h)[1];return `<section class="box chc"><div class="chh"><div><h3>${esc(o.title)}</h3>${o.sub?`<small>${o.sub}</small>`:''}</div>${extra}<button type="button" class="pdd" data-a="chtb" data-i="${id}" aria-pressed="false" title="عرض كجدول" aria-label="عرض ${esc(o.title)} كجدول">${svg('list',16)}</button></div>${h}</section>`};
/* رسوم بقية اللوحات (المشتريات، المبيعات، الإنتاج، التكاليف…) تستخدم نفس المحرّك تلقائيًا */
window.colChart=L=>CH.html({t:'cols',x:L.map(x=>x[0]),s:[{n:'القيمة',c:'--s1',v:L.map(x=>+x[1]||0)}],h:210});

/* ================================ لوحة الرئيسية ================================ */
const P={m:6,off:[]},PK='gh_dash';try{Object.assign(P,JSON.parse(localStorage.getItem(PK)||'{}'))}catch(e){}
const saveP=()=>{try{localStorage.setItem(PK,JSON.stringify(P))}catch(e){}};
let ST=null,key='',busy=false,at=0;
const pull=()=>{const k=[D.user&&D.user.username,D.v,P.m].join('|');if(busy||(key===k)||!D.user||D.__core)return;if(ST&&ST.m===P.m&&key.split('|')[0]===D.user.username&&Date.now()-at<15000)return;busy=true;api('homeStats',{m:P.m}).then(j=>{ST=j;key=k;at=Date.now()}).catch(()=>{key=k}).finally(()=>{busy=false;const e=$('#hmc');if(e){const h=board();if(e.dataset.h!==h.k){e.innerHTML=h.h;e.dataset.h=h.k}const c=$('#hmk');if(c){const z=kpis();if(z)c.innerHTML=z}}})};
const mn=m=>{const [y,x]=m.split('-').map(Number);return new Date(y,x-1,1).toLocaleDateString('ar-EG',{month:'long'})},mf=m=>{const [y,x]=m.split('-').map(Number);return new Date(y,x-1,1).toLocaleDateString('ar-EG',{month:'long',year:'numeric'})},sum=a=>a.reduce((s,x)=>s+(x||0),0);
const dl=(now,was,inv)=>{if(!was)return '';const p=Math.round((now-was)/Math.abs(was)*100);return p?`<span class="dl ${(p>0)!==!!inv?'up':'dn'}">${p>0?'▲':'▼'} ${Math.abs(p)}%</span>`:''},vs=()=>'مقارنة بـ '+P.m+' أشهر سابقة';
const spark=(v,c)=>{const m=Math.max(...v,1),n=v.length;if(n<2||!v.some(Boolean))return '';return `<svg class="spk" viewBox="0 0 100 26" preserveAspectRatio="none" aria-hidden="true"><path d="${v.map((x,i)=>(i?'L':'M')+(100-i*100/(n-1))+','+(24-Math.max(0,x)/m*21)).join('')}" style="stroke:var(${c})"/></svg>`};
/* مؤشرات أعلى الصفحة: رقم + مقارنة + خط مصغّر */
const kpis=()=>{const J=ST;if(!J)return '';const K=[],s=D.acc&&D.acc.sum,add=(t,v,go,x='',sp='')=>K.push(`<div class="card" data-a="jump" data-i="${go}" role="button" tabindex="0"><small>${t}</small><h2>${v}</h2>${x||sp?`<div class="kx">${x}${sp}</div>`:''}</div>`);
  if(s&&canGo('acc','c_dash'))add('رصيد الخزائن والبنوك',kfmt(s.cash),'acc|c_dash');
  if(J.don){const t=J.don.s.cash.map((x,i)=>x+J.don.s.kind[i]);add('تبرعات '+P.m+' أشهر',kfmt(sum(t)),'don|d_don',dl(sum(t),J.don.p.cash+J.don.p.kind),spark(t,'--s1'))}
  if(J.acc)add('مصروفات '+P.m+' أشهر',kfmt(sum(J.acc.s.exp)),'acc|c_rep',dl(sum(J.acc.s.exp),J.acc.p.exp,1),spark(J.acc.s.exp,'--s2'));
  if(J.mfg)add('وجبات منتجة',kfmt(sum(J.mfg.s.q)),'mfg|m_mo',dl(sum(J.mfg.s.q),J.mfg.p.q),spark(J.mfg.s.q,'--s3'));
  if(J.ben)add('مساعدات مُقدَّمة',kfmt(sum(J.ben.s.n)),'ben|b_aid',dl(sum(J.ben.s.n),J.ben.p.n),spark(J.ben.s.n,'--s3'));
  if(J.inv)add('قيمة المخزون',kfmt(J.inv.v),'inv|i_stock');if(s&&canGo('acc','c_ap'))add('مستحق للموردين',kfmt(s.ap),'acc|c_ap');
  if(J.sal&&K.length<6)add('مبيعات '+P.m+' أشهر',kfmt(sum(J.sal.s.v)),'sal|s_inv',dl(sum(J.sal.s.v),J.sal.p.v),spark(J.sal.s.v,'--s1'));return K.length?K.slice(0,6).join(''):''};
/* الرسوم المتاحة حسب صلاحيات المستخدم؛ يخفي منها ما لا يريد من «تخصيص» */
const defs=()=>{const J=ST;if(!J)return [];const x=J.months.map(mn),full=J.months.map(mf),L=[],T=(a,b)=>`الإجمالي ${kfmt(a)} ${dl(a,b)}`,top=(id,t,R,u,c,go,sub)=>{if(R&&R.length)L.push([id,t,()=>CH.box({t:'bars',title:t,sub,x:R.map(r=>r[0]),s:[{n:u,c,v:R.map(r=>r[1])}],u,tot:sum(R.map(r=>r[1])),pct:1,go})])};
  if(J.acc)L.push(['acc','الإيرادات والمصروفات',()=>CH.box({t:'cols',title:'الإيرادات والمصروفات',sub:`الفائض ${kfmt(sum(J.acc.s.rev)-sum(J.acc.s.exp))} ج.م`,x,full,s:[{n:'الإيرادات',c:'--s1',v:J.acc.s.rev},{n:'المصروفات',c:'--s2',v:J.acc.s.exp}],diff:'الفائض',by:'المصروفات حسب الحساب',more:i=>J.acc.d[i],go:canGo('acc','c_rep')?'acc|c_rep':''})]);
  if(J.don)L.push(['don','التبرعات شهريًا',()=>CH.box({t:'cols',stack:1,title:'التبرعات شهريًا',sub:T(sum(J.don.s.cash)+sum(J.don.s.kind),J.don.p.cash+J.don.p.kind),x,full,s:[{n:'نقدي',c:'--s1',v:J.don.s.cash}].concat(sum(J.don.s.kind)?[{n:'عيني',c:'--s3',v:J.don.s.kind}]:[]),by:'حسب الحملة',more:i=>J.don.d[i],go:'don|d_don'})]);
  if(J.mfg){L.push(['mfg','الوجبات المنتجة',()=>CH.box({t:'cols',title:'الوجبات المنتجة',sub:T(sum(J.mfg.s.q),J.mfg.p.q),x,full,s:[{n:'وجبة',c:'--s3',v:J.mfg.s.q}],by:'حسب الوجبة',more:i=>J.mfg.d[i],go:'mfg|m_mo'})]);if(J.mfg.unit&&J.mfg.unit.some(Boolean))L.push(['unit','متوسط تكلفة الوجبة',()=>{const q=sum(J.mfg.s.q);return CH.box({t:'line',title:'متوسط تكلفة الوجبة الفعلية',sub:`المتوسط ${q?nf(Math.round(sum(J.mfg.s.v)/q*100)/100):0} ج.م`,x,full,s:[{n:'تكلفة الوجبة (ج.م)',c:'--s4',v:J.mfg.unit}],go:canGo('mfg','m_rep')?'mfg|m_rep':''})}])}
  if(J.don){top('camp','التبرعات حسب الحملة',J.don.camp,'ج.م','--s1','don|d_cmp');top('proj','التبرعات حسب المشروع',J.don.proj,'ج.م','--s1','don|d_rep');if(J.don.meth.length>1)L.push(['meth','التبرعات حسب طريقة الدفع',()=>{const R=J.don.meth.slice(0,4),o=sum(J.don.meth.slice(4).map(r=>r[1])),Z=o?R.concat([['أخرى',o]]):R;return CH.box({t:'ring',title:'التبرعات حسب طريقة الدفع',x:Z.map(r=>r[0]),s:[{n:'ج.م',c:'--s1',v:Z.map(r=>r[1])}],u:'ج.م',go:'don|d_rep'})}])}
  if(J.acc)top('exp','أكبر بنود المصروفات',J.acc.top,'ج.م','--s2','acc|c_rep');
  if(J.bud)L.push(['bud','استهلاك الموازنات السارية',()=>`<section class="box chc"><div class="chh"><div><h3>استهلاك الموازنات السارية</h3><small>المنصرف والمرتبط به من الموازنة، والعلامة = ما مضى من المدة</small></div></div><div class="chg">${J.bud.rows.map(r=>{const p=r.rev>0?Math.round(r.used/r.rev*100):0,c=p>100?'er':p>85||p>r.time+15?'wn':'ok';return `<button type="button" data-a="jump" data-i="bud|bg_dash"><span><b>${esc(r.name)}</b><small>${kfmt(r.used)} من ${kfmt(r.rev)}</small></span><strong class="${c}">${p}%</strong><i><em class="${c}" style="width:${Math.min(100,p)}%"></em><u style="inset-inline-start:${Math.min(100,Math.max(0,r.time))}%"></u></i></button>`}).join('')}</div></section>`]);
  if(J.proc){L.push(['po','أوامر التوريد شهريًا',()=>CH.box({t:'cols',title:'أوامر التوريد شهريًا',sub:T(sum(J.proc.s.po),J.proc.p.po),x,full,s:[{n:'ج.م',c:'--s2',v:J.proc.s.po}],by:'حسب المورد',more:i=>J.proc.d[i],go:'proc|p_po'})]);top('sup','أكبر الموردين',J.proc.sup,'ج.م','--s2','proc|p_rep')}
  if(J.inv)top('stk','قيمة المخزون حسب التصنيف',J.inv.cat,'ج.م','--s3','inv|i_stock','الإجمالي '+kfmt(J.inv.v)+' ج.م');
  if(J.ben){L.push(['aid','المساعدات المُقدَّمة شهريًا',()=>CH.box({t:'cols',title:'المساعدات المُقدَّمة شهريًا',sub:T(sum(J.ben.s.n),J.ben.p.n),x,full,s:[{n:'مساعدة',c:'--s3',v:J.ben.s.n}],by:'حسب البرنامج',more:i=>J.ben.d[i],go:'ben|b_aid'})]);top('bcat','المستفيدون حسب الفئة',J.ben.cat,'مستفيد','--s5','ben|b_ben')}
  if(J.sal)L.push(['sal','المبيعات شهريًا',()=>CH.box({t:'cols',title:'المبيعات شهريًا',sub:T(sum(J.sal.s.v),J.sal.p.v),x,full,s:[{n:'ج.م',c:'--s1',v:J.sal.s.v}],by:'حسب العميل',more:i=>J.sal.d[i],go:'sal|s_inv'})]);
  return L};
/* ما لا أرقام له بعد لا يأخذ مكانًا */
const live=()=>defs().filter(d=>{const J=ST,z={acc:()=>sum(J.acc.s.rev)||sum(J.acc.s.exp),don:()=>sum(J.don.s.cash)+sum(J.don.s.kind),mfg:()=>sum(J.mfg.s.q),po:()=>sum(J.proc.s.po),aid:()=>sum(J.ben.s.n),sal:()=>sum(J.sal.s.v)}[d[0]];return !z||z()});
let TL='',ALT='';
const board=()=>{if(!ST||ST.m!==P.m&&busy)return {k:'l',h:'<div class="hmg">'+TL+'<div class="sk" style="height:290px"></div><div class="sk" style="height:290px"></div></div>'};const L=live(),V=L.filter(d=>!P.off.includes(d[0]));
  return {k:JSON.stringify([ST,P,TL]),h:L.length?`<div class="hmt"><h2>المؤشرات</h2><div class="seg" role="group" aria-label="المدة">${[[3,'3 أشهر'],[6,'6 أشهر'],[12,'سنة']].map(x=>`<button type="button" class="${P.m===x[0]?'on':''}" data-a="hmM" data-i="${x[0]}">${x[1]}</button>`).join('')}</div><button type="button" class="b s o" data-a="hmC">${svg('gear',15)} تخصيص</button></div><div class="hmg">${TL}${V.length?V.map(d=>d[2]()).join(''):'<div class="box empty"><b>كل الرسوم مخفية</b>أظهرها من «تخصيص».</div>'}</div>`:`<div class="g2">${TL}${ALT}</div>`}};
A.hmM=m=>{P.m=+m;saveP();key='';ST=null;const e=$('#hmc');if(e){e.innerHTML=board().h;e.dataset.h=''}pull()};
A.hmC=()=>{const L=live(),d=sheet('الرسوم الظاهرة في الرئيسية',`<p class="mu">الاختيار لك وحدك على هذا الجهاز.</p><div class="pml">${L.map(x=>`<label class="pmi wf-pk"><input type="checkbox" value="${x[0]}"${P.off.includes(x[0])?'':' checked'}><span>${esc(x[1])}</span></label>`).join('')}</div>`,{foot:'<button type="button" class="b" data-shx>تم</button>',onClose:()=>{const e=$('#hmc');if(e)e.innerHTML=board().h}});
  d.addEventListener('change',e=>{const v=e.target.value;P.off=P.off.filter(k=>k!==v);if(!e.target.checked)P.off.push(v);saveP()})};
window.homeBoard=(todo,alt)=>{TL=todo;ALT=alt;pull();const b=board();return {kpi:kpis(),board:`<div id="hmc">${b.h}</div>`}};
})();
