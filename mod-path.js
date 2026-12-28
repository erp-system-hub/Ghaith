/* =====================================================================
   mod-path.js — شريط المسار التفاعلي أعلى كل شاشة، والشاشات المفتوحة، وزر الرجوع
   • المسار ثابت أعلى المحتوى ولا يضيع بالنزول أو بإعادة رسم الشاشة
   • كل جزء: الضغط على اسمه ينقلك إليه، والسهم بجانبه يفتح ما في مستواه (كل المديولات / كل شاشات المديول)
   • الشاشات التي فتحتها تبقى في الشريط: تنتقل بينها بضغطة وتغلقها بعلامة ×
   • رجوع وتقدّم، وزر الرجوع في الهاتف والمتصفح يرجع خطوة داخل السيستم بدل الخروج منه، ويسأل إن كانت هناك بيانات لم تُحفظ
   ===================================================================== */
(()=>{
const shell=$('#shell'),v=$('#v'),col=document.createElement('div'),bar=document.createElement('div');col.id='col';bar.id='pth';bar.hidden=true;bar.setAttribute('role','navigation');bar.setAttribute('aria-label','المسار والشاشات المفتوحة');
v.before(col);col.append(bar,v);
const CH='<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5L6 8l3.5-3.5"/></svg>',
 AR=r=>`<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${r?'M7 4l5 5-5 5':'M11 4L6 9l5 5'}"/></svg>`,
 X='<svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M2 2l6 6M8 2L2 8"/></svg>';
const navs=m=>{try{return (MODS[m]?MODS[m].nav():[]).filter(n=>tl(n[0])!=='x')}catch(e){return []}};
const tname=(m,w)=>(navs(m).find(n=>n[0]===w)||[])[1]||'';

/* ---------- أجزاء المسار: تُستخدم فوق الشاشة وفوق النموذج ---------- */
const seg=(p,last)=>{const [k,m]=p[0].split('|'),ic=k==='home'?svg('home',17):k==='mod'?svg(m,17):'',dd=k==='mod'||k==='tab';
  return `<span class="pgx${last?' cur':''}" data-k="${k}">`+(last?`<b class="bcl"${dd?` data-pd="${esc(p[0])}"`:''} aria-current="page">${ic}<span>${esc(p[1])}</span></b>`:`<a href="#" class="bcl" data-bc="${esc(p[0])}" title="الانتقال إلى ${esc(p[1])}">${ic}<span>${esc(p[1])}</span></a>`)+(dd?`<button type="button" class="pdd" data-pd="${esc(p[0])}" aria-haspopup="true" aria-label="${k==='mod'?'كل المديولات':'كل شاشات '+esc(UX.title(m))}" title="${k==='mod'?'كل المديولات':'كل شاشات '+esc(UX.title(m))}">${CH}</button>`:'')+'</span>'};
const pathHtml=(P,tail)=>P.map((p,i)=>seg(p,!tail&&i===P.length-1)).join('<i class="psp" aria-hidden="true"></i>')+(tail?`<i class="psp" aria-hidden="true"></i><span class="pgx cur" data-k="doc"><b class="bcl" aria-current="page"><span>${esc(tail)}</span></b></span>`:'');
window.pathHtml=pathHtml;

/* ---------- الشاشات المفتوحة ---------- */
const KEY=()=>'gh_open_'+((D.user||{}).username||''),MAX=10;
let OPEN=[],who='';
const loadOpen=()=>{const u=(D.user||{}).username||'';if(u===who)return;who=u;OPEN=[];if(u)try{const a=JSON.parse(sessionStorage.getItem(KEY())||'[]');if(Array.isArray(a))OPEN=a.filter(x=>typeof x==='string'&&x.includes('|'))}catch(e){}};
const saveOpen=()=>{try{sessionStorage.setItem(KEY(),JSON.stringify(OPEN))}catch(e){}};
const alive=()=>OPEN.filter(x=>{const [m,w]=x.split('|');return avMods().includes(m)&&tname(m,w)});
const cur=()=>UX.home?'':mod+'|'+view;
const goKey=k=>{const [m,w]=k.split('|');if(k===cur()&&!dlg.open)return;pgThen(()=>bcGo('tab',m,w).catch(fail),k)};
// إغلاق شاشة ينهي ما كان محفوظًا فيها (الاختيارات والنموذج المفتوح)، فتُفتح بعدها من جديد
const closeKey=async k=>{if(k!==cur()&&KEEP.dirty(k)&&!await ask('إغلاق «'+tname(...k.split('|'))+'»؟\nفيها بيانات لم تُحفظ بعد وستفقدها.',{ok:'إغلاق بدون حفظ',no:'إبقاؤها مفتوحة',bad:true}))return;
  if(k!==cur()){OPEN=OPEN.filter(x=>x!==k);saveOpen();KEEP.drop(k);paint(true);return}
  pgThen(()=>{const L=alive(),i=L.indexOf(k),n=L.filter(x=>x!==k)[Math.min(i,L.length-2)];OPEN=OPEN.filter(x=>x!==k);saveOpen();if(n)goKey(n);else A.home();KEEP.drop(k)})};
const tabsOn=()=>String((window.LKO||S()).uiTabs)!=='false';

/* ---------- الرسم ---------- */
let last='';
const paint=force=>{const on=!!(D.user&&API_URL&&!UX.home&&!(D.user.mustChange)&&MODS[mod]&&!$('#v .lx'));
  bar.hidden=!on;document.body.classList.toggle('pth-on',on);if(!on){last='';return}
  loadOpen();const c=cur();if(c&&tname(mod,view)&&!OPEN.includes(c)){OPEN.push(c);while(OPEN.length>MAX)OPEN.shift();saveOpen()}
  const P=bcParts(),T=alive(),key=JSON.stringify([P,T,c,NAVI.i,NAVI.n,tabsOn(),TCH()]);if(!force&&key===last)return;last=key;
  const H=`<div class="pnv"><button type="button" class="pnb" data-pn="-1"${NAVI.i>0?'':' disabled'} title="رجوع" aria-label="رجوع للشاشة السابقة">${AR(1)}</button><button type="button" class="pnb pnf" data-pn="1"${NAVI.i<NAVI.n?'':' disabled'} title="تقدّم" aria-label="تقدّم">${AR(0)}</button></div><div class="ptr">${pathHtml(P)}</div>`
   +(tabsOn()&&T.length>1?`<div class="ptb" role="tablist" aria-label="الشاشات المفتوحة">${T.map(x=>{const [m,w]=x.split('|');return `<span class="ptg${x===c?' on':''}" data-m="${m}"><button type="button" role="tab" aria-selected="${x===c}" data-pt="${x}" title="${esc(UX.title(m)+' › '+tname(m,w))}">${svg(m,15)}<span>${esc(tname(m,w)==='لوحة التحكم'?UX.title(m):tname(m,w))}</span></button><button type="button" class="ptx" data-px="${x}" aria-label="إغلاق ${esc(tname(m,w))}">${X}</button></span>`}).join('')}</div>`:'')
   +(T.length>1?`<button type="button" class="pno" data-po="1" title="الشاشات المفتوحة">${svg('list',16)}<em>${T.length}</em></button>`:'');
  const sc=bar.querySelector('.ptb'),x0=sc?sc.scrollLeft:0;bar.innerHTML=H;ltrNum(bar);
  const t=bar.querySelector('.ptb'),o=t&&t.querySelector('.on');if(t){t.scrollLeft=x0;if(o){const a=o.getBoundingClientRect(),b=t.getBoundingClientRect();if(a.left<b.left||a.right>b.right)t.scrollLeft+=a.left<b.left?a.left-b.left-8:a.right-b.right+8}}
  const p=bar.querySelector('.ptr');if(p)p.scrollLeft=-p.scrollWidth};

/* ---------- قوائم المسار ---------- */
const menuFor=(b,key)=>{const [k,m]=key.split('|');
  if(k==='mod'){popMenu(b,avMods().map(x=>({t:UX.title(x),ic:x,on:x===mod&&!UX.home,n:UX.pending(x)||'',fn:()=>pgThen(()=>bcGo('mod',x,'').catch(fail),x===mod?'':x+'|')})),{title:'المديولات',findOver:20});return}
  const it=[];let g='';navs(m).forEach(n=>{const s=n[2]||'';if(s&&s!==g)it.push({sep:s});g=s;it.push({t:n[1],on:m===mod&&n[0]===view,fn:()=>pgThen(()=>bcGo('tab',m,n[0]).catch(fail),m+'|'+n[0])})});
  popMenu(b,it,{title:'شاشات '+UX.title(m),findOver:12})};
const openMenu=b=>{const T=alive();popMenu(b,T.slice().reverse().map(x=>{const [m,w]=x.split('|');return {t:tname(m,w),s:UX.title(m),ic:m,on:x===cur(),fn:()=>goKey(x)}}).concat([{sep:'إدارة'},{t:'إغلاق كل الشاشات الأخرى',ic:'x',fn:async()=>{const X=alive().filter(x=>x!==cur());if(X.some(x=>KEEP.dirty(x))&&!await ask('إغلاق كل الشاشات الأخرى؟\nفي بعضها بيانات لم تُحفظ بعد وستفقدها.',{ok:'إغلاق بدون حفظ',no:'إبقاؤها مفتوحة',bad:true}))return;X.forEach(x=>KEEP.drop(x));OPEN=[cur()].filter(Boolean);saveOpen();paint(true)}}]),{title:'الشاشات المفتوحة',findOver:20})};
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-pd],[data-pt],[data-px],[data-pn],[data-po]');if(!t)return;const s=t.dataset;
  if(s.pd!==undefined)menuFor(t,s.pd);else if(s.pt)goKey(s.pt);else if(s.px)closeKey(s.px);else if(s.po)openMenu(t);else if(s.pn){if(s.pn==='-1')history.back();else history.forward()}});
bar.addEventListener('auxclick',e=>{const t=e.target.closest('[data-pt]');if(t&&e.button===1){e.preventDefault();closeKey(t.dataset.pt)}});
bar.addEventListener('wheel',e=>{const t=e.target.closest('.ptb');if(t&&t.scrollWidth>t.clientWidth&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){t.scrollLeft-=e.deltaY;e.preventDefault()}},{passive:false});

/* ---------- الرجوع: كل شاشة تفتحها خطوة في سجل المتصفح ---------- */
const NAVI={i:0,n:0,k:null,busy:false};
const base=()=>location.pathname+location.search;
const rec=()=>{if(!D.user||NAVI.busy||D.__core&&NAVI.k===null&&!view)return;const k=UX.home?'home':mod+'|'+view;if(k===NAVI.k)return;
  if(NAVI.k===null){try{history.replaceState({gh:-1},'',base());history.pushState({gh:0,k},'',base())}catch(e){}NAVI.i=NAVI.n=0}
  else{NAVI.i++;NAVI.n=NAVI.i;try{history.pushState({gh:NAVI.i,k},'',base())}catch(e){}}
  NAVI.k=k};
/* ما فوق الشاشة الآن: لوحة أو سؤال أو نموذج أو قائمة. الرجوع يغلقه أولًا */
const topOver=()=>{const m=[...document.querySelectorAll('dialog')].filter(d=>{try{return d.matches(':modal')}catch(e){return false}}).pop();
  if(m)return()=>{if(m.id==='ldr'||m.id==='m'&&force)return;if(m.dispatchEvent(new Event('cancel',{cancelable:true})))m.close()};
  if(document.querySelector('.pm0'))return()=>popClose();
  if(dlg.open)return()=>{if(!force&&!$('#mc').hidden)closePg()};
  if(innerWidth<900&&!document.body.classList.contains('sb-off'))return()=>A.sbt();
  const s=!UX.home&&bcSub(view);if(s)return()=>{Promise.resolve(s.out()).then(r=>{if(r!==false)A.go(view)}).catch(fail)};
  return null};
addEventListener('popstate',e=>{const st=e.state;if(!D.user||!st||typeof st.gh!=='number')return;
  const here=()=>{try{history.pushState({gh:NAVI.i,k:NAVI.k},'',base())}catch(x){}NAVI.n=NAVI.i};
  const over=st.gh<NAVI.i||st.gh===-1?topOver():null;
  if(over){here();over();paint(true);return}
  if(st.gh===-1){ // أول خطوة: ضغطة ثانية خلال ثانيتين تخرج من السيستم
    if(NAVI.k!=='home'&&NAVI.i===0&&!UX.home){here();A.home();return}
    toast('اضغط رجوع مرة أخرى للخروج من السيستم');let done=0;const stay=()=>{if(done)return;done=1;removeEventListener('pointerdown',stay,true);if(D.user&&(history.state||{}).gh===-1)here()};setTimeout(stay,2300);addEventListener('pointerdown',stay,true);return}
  const go=()=>{NAVI.busy=true;try{const [m,w]=String(st.k||'home').split('|');if(st.k==='home'||!avMods().includes(m)||!tname(m,w))A.home();else{UX.home=false;UX.fold=false;if(m!==mod)LASTV[mod]=view;mod=m;view=w;LASTV[m]=w;render()}window.scrollTo(0,0)}finally{NAVI.busy=false}NAVI.i=st.gh;NAVI.k=st.k;NAVI.n=Math.max(NAVI.n,NAVI.i);paint(true)};
  if(dlg.open){here();pgThen(go,String(st.k||'home'))}else go()});

{const o=window.render;window.render=function(){const r=o.apply(this,arguments);try{if(!D.user){NAVI.k=null;NAVI.i=NAVI.n=0;who='';OPEN=[]}else rec();paint()}catch(e){console.error(e)}return r}}
/* مسار النموذج الطويل على الهاتف: يظهر آخره (اسم النموذج) */
new MutationObserver(()=>{const d=$('#mt'),b=d&&(d.closest('.dh')||d);if(b)requestAnimationFrame(()=>{b.scrollLeft=-b.scrollWidth})}).observe($('#mt'),{childList:true});
/* الصفحات الداخلية (بطاقة وجبة، مجموعة إعدادات…) تغيّر المسار دون إعادة رسم كاملة */
let q=0;new MutationObserver(()=>{if(!q)q=requestAnimationFrame(()=>{q=0;if(D.user)paint()})}).observe(v,{childList:true});
/* ارتفاع الشريط: ترتكز عليه رؤوس الجداول الثابتة */
new ResizeObserver(()=>document.documentElement.style.setProperty('--ph',(bar.hidden?0:Math.round(bar.offsetHeight))+'px')).observe(bar);
window.PTH={paint,get open(){return alive()},get nav(){return NAVI}};
if(D.user)render();
})();
