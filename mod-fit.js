/* =====================================================================
   mod-fit.js — مرونة العرض: كل جدول يناسب المساحة المتاحة مهما كان الزوم أو حجم الشاشة، بلا أعمدة مخفية ولا تحريك جانبي
   لكل جدول ثلاث حالات تُختار بالقياس الفعلي لمساحته (لا بعرض الشاشة):
   1) جدول عادي   2) جدول مضغوط (خط ومسافات أقل ورؤوس على سطرين)   3) بطاقة لكل سجل: كل عمود باسمه وقيمته
   وعلى الهاتف: شريط سفلي للتنقل، وترتيب السجلات من قائمة بدل رؤوس الأعمدة
   ===================================================================== */
(()=>{
const clean=s=>String(s||'').replace(/[⇅▲▼↕]/g,'').replace(/\s+/g,' ').trim();
const inner=e=>{const c=getComputedStyle(e);return e.clientWidth-parseFloat(c.paddingLeft)-parseFloat(c.paddingRight)};
/* عرض مريح للخلية: القصير على سطر واحد، والطويل بحد أدنى يمنع تكسير الكلمات */
const cellW=r=>{if(r.dataset.cw)return;r.dataset.cw=1;for(const c of r.cells){if(c.className==='nw'&&c.textContent.trim().length<=12)c.classList.add('sh');if(/\b(nw|sq|act)\b/.test(c.className)||c.colSpan>1||c.querySelector('input,select,.b'))continue;const n=clean(c.textContent).length;if(n){c.classList.add(n<=18?'nw':'tx');if(n<=12||/^[\d\s,.:\/()%+\u200e\u2066\u2069-]+$/.test(c.textContent))c.classList.add('sh')}}};
const labels=t=>{const h=t.tHead&&t.tHead.rows[t.tHead.rows.length-1],L=[];if(h)[...h.cells].forEach(c=>{const s=c.firstElementChild&&t.classList.contains('atg')?clean(c.childNodes[0].textContent+' '+(c.querySelector('small')||{textContent:''}).textContent):clean(c.textContent);for(let i=0;i<(c.colSpan||1);i++)L.push(s)});return L};
const tag=t=>{const L=labels(t);[...t.tBodies].forEach(b=>[...b.rows].forEach(r=>{if(r.dataset.lb===String(r.cells.length)+L.length)return;r.dataset.lb=String(r.cells.length)+L.length;
  if(r.cells.length===1){r.classList.add('rhd');return}
  let p=0,first=true;[...r.cells].forEach((c,i)=>{const l=L[p]||'',sp=c.colSpan||1;p+=sp;const last=i===r.cells.length-1,ctl=c.querySelector('input:not([type=checkbox]):not([type=hidden]),select,textarea'),bt=c.querySelector('.b'),ck=!ctl&&c.querySelector('input[type=checkbox]');
    c.classList.remove('c0','cac','cmt','cck','sqh');
    if(/^(م|#|ت|مسلسل|الصف)$/.test(l)&&/^\d*$/.test(clean(c.textContent))&&!ctl){c.classList.add('sqh');return}
    if(c.classList.contains('sq')||c.classList.contains('sqx'))return;
    if(l&&!/^إجراءات?$/.test(l))c.dataset.l=l;else c.removeAttribute('data-l');
    if(last&&bt&&!ctl)c.classList.add('cac');
    else if(ck&&!l)c.classList.add('cck');
    else if(first&&!ctl){c.classList.add('c0');first=false}
    else if(!ctl&&!bt&&!ck&&!c.querySelector('img,svg,canvas,.pgb')&&(clean(c.textContent)===''||clean(c.textContent)==='—'))c.classList.add('cmt');
    if(ctl)first=false})}))};
/* ترتيب السجلات في وضع البطاقات (رؤوس الأعمدة غير ظاهرة فيه) */
const sorter=t=>{const h=t.parentElement;let s=t.previousElementSibling&&t.previousElementSibling.classList.contains('srb')?t.previousElementSibling:null;
  const on=t.classList.contains('rc')&&t.tHead&&t.querySelector('th.sr')&&t.tBodies[0]&&t.tBodies[0].rows.length>3;
  if(!on){if(s)s.remove();return}if(s||!h)return;
  s=document.createElement('label');s.className='srb';const H=[...t.tHead.rows[0].cells];
  s.innerHTML='<span>ترتيب حسب</span><select data-ss="1"><option value="">الترتيب الأصلي</option>'+H.map((c,i)=>c.classList.contains('sr')?`<option value="${i}">${esc(clean(c.textContent))}</option>`:'').join('')+'</select><button type="button" class="b s o" data-r title="عكس الترتيب" aria-label="عكس الترتيب">⇅</button><button type="button" class="b s o" data-q>بحث في عمود</button>';
  const sl=s.querySelector('select'),cs=()=>t._col&&t._col.s;if(cs())sl.value=String(cs()[0]);sl.onchange=()=>{if(sl.value)COL.set(t,+sl.value,{s:true});else if(cs())COL.set(t,cs()[0],{s:null})};
  s.querySelector('[data-r]').onclick=e=>{e.preventDefault();if(cs())COL.set(t,cs()[0],{s:!cs()[1]})};
  s.querySelector('[data-q]').onclick=e=>{e.preventDefault();popMenu(e.currentTarget,H.map((c,i)=>c.classList.contains('sr')?{t:clean(c.textContent),on:!!(t._col&&t._col.f[i]),fn:()=>COL.open(c,s)}:null).filter(Boolean),{title:'بحث في عمود'})};t.before(s)};window.fitBar=t=>{if(t._lv===2)sorter(t)};
/* أعمدة فارغة تمامًا في كل السجلات المعروضة: لا معلومة فيها، فلا تأخذ مساحة في الجدول المضغوط (تعود فور ظهور قيمة) */
const empt=t=>{if(t.dataset.allcols!==undefined)return;const n=t.tHead.rows[0].cells.length,R=[...t.tBodies[0].rows].filter(r=>!r.classList.contains('tot'));t.querySelectorAll('.ec').forEach(c=>c.classList.remove('ec'));if(R.length<1||[...t.tBodies[0].rows].some(r=>r.cells.length!==n))return;
  for(let i=1;i<n;i++)if(R.every(r=>{const c=r.cells[i];return !c.querySelector('input,select,button,img,svg,a')&&/^[—\-–]?$/.test(clean(c.textContent))})&&clean(t.tHead.rows[0].cells[i].textContent)){t.tHead.rows[0].cells[i].classList.add('ec');[...t.tBodies[0].rows].forEach(r=>r.cells[i].classList.add('ec'))}};
const cl=(t,k)=>{t.classList.toggle('d1',k===1||k===3);t.classList.toggle('d2',k===3)};
const setL=(t,k)=>{if(t._lv===k)return;t._lv=k;cl(t,k);t.classList.toggle('rc',k===2);if(k===2)tag(t);const h=t.parentElement;if(h)h.classList.toggle('rch',k===2);sorter(t)};
// جدول طويل: يُقاس على أول 60 صفًا، فلا تُحسب مقاسات آلاف الصفوف 3 مرات مع كل رسم (والتأكد النهائي في fitT على الجدول كله)
const BIG=t=>!!t.tBodies[0]&&t.tBodies[0].rows.length>90;
const need=(t,k)=>{const lv=t._lv,big=BIG(t)&&!t.classList.contains('mz');if(big)t.classList.add('mz');cl(t,k);t.classList.remove('rc');const w=t.style.width,m=t.style.minWidth;t.style.width='1px';t.style.minWidth='0';const r=t.offsetWidth;t.style.width=w;t.style.minWidth=m;cl(t,lv);t.classList.toggle('rc',lv===2);if(big)t.classList.remove('mz');return r};
const fitT=t=>{const h=t.parentElement;if(!h||!t.offsetParent&&!t.offsetWidth)return;const cw=inner(h);if(cw<40)return;
  if(t.classList.contains('lnt')){const lw=parseFloat(getComputedStyle(t).getPropertyValue('--lw'))||1000;setL(t,cw<Math.min(lw*.8,940)?2:cw<lw?1:0);return}
  if(!t.tHead||!t.tBodies[0]||t.closest('#ps,[data-nofit]')){return}
  if(t._w0===undefined){if(!t.classList.contains('atg')&&!t.classList.contains('pm'))[...t.tBodies[0].rows].forEach(cellW);t._w0=need(t,0);t._w1=null}
  let k=0;if(t._w0>cw+1){const g=t.classList.contains('atg');if(t._w1===null){if(!g&&!t.classList.contains('pm'))empt(t);t._w1=g?t._w0:need(t,1);t._w2=null}k=t._w1<=cw+1?1:2;if(k===2&&!g&&cw>560){if(t._w2===null)t._w2=need(t,3);if(t._w2<=cw+1)k=3}}
  const cols=t.tHead.rows[0].cells.length;if(k===2&&cols<=2)k=1;
  setL(t,k);if(k!==2&&cols>2&&t.offsetWidth>cw+1){k===3?t._w2=t.offsetWidth:k?t._w1=t.offsetWidth:t._w0=t.offsetWidth;t._try=(t._try||0)+1;if(t._try<6)fitT(t)}else t._try=0};
const gt=()=>document.querySelectorAll('#v .gtt').forEach(g=>{const w=inner(g.parentElement);const n=(g.style.gridTemplateColumns.match(/repeat\((\d+)/)||[])[1];if(n)g.style.setProperty('--gn',n);g.classList.toggle('gtn',w<172+(n||14)*57);g.classList.toggle('gtx',w<420)});
const hosts=()=>['#v','#mb'].map(s=>document.querySelector(s)).filter(Boolean);
/* النماذج: عدد الأعمدة حسب مساحة النموذج نفسه */
const forms=()=>hosts().forEach(r=>[...(r.id==='mb'?[r]:[]),...r.querySelectorAll('.db')].forEach(d=>{const w=d.clientWidth;if(!w)return;const c=String(w>=980?4:w>=700?3:w>=(r.id==='v'?290:430)?2:1);if(d.dataset.c!==c)d.dataset.c=c}));
/* بطاقات الأرقام: الرقم الطويل يصغر مع كل مجموعته بدل أن ينكسر على سطرين */
const nums=()=>hosts().forEach(r=>r.querySelectorAll('.cards').forEach(c=>{const n=Math.max(0,...[...c.querySelectorAll('.card>h2')].flatMap(h=>h.textContent.trim().split(/\s+/).map(w=>/\d/.test(w)?w.length:0)));if(n>6){if(c.style.getPropertyValue('--kn')!==String(n))c.style.setProperty('--kn',n)}else if(c.style.getPropertyValue('--kn'))c.style.removeProperty('--kn')}));
const all=root=>{const B=(root?[root]:hosts()).flatMap(r=>[...r.querySelectorAll('table:not(.lnt)')]).filter(t=>t._w0===undefined&&BIG(t));B.forEach(t=>t.classList.add('mz'));forms();nums();document.querySelectorAll('#v [data-fw],#mb [data-fw]').forEach(e=>{const v=e.clientWidth<680?'n':'w';if(e.dataset.fw!==v)e.dataset.fw=v});(root?[root]:hosts()).forEach(r=>r.querySelectorAll('table').forEach(t=>{try{fitT(t)}catch(e){}}));B.forEach(t=>t.classList.remove('mz'));B.forEach(t=>{const h=t.parentElement;if(h&&t._lv!==2&&t.offsetWidth>inner(h)+1)try{fitT(t)}catch(e){}});gt();stick()};
/* رأس الجدول يبقى ظاهرًا أثناء النزول في الجداول الطويلة */
const stick=()=>document.querySelectorAll('#v .box').forEach(b=>{const t=b.querySelector(':scope > table');if(t)b.classList.toggle('fit',t._lv!==2&&t.rows.length>12&&b.scrollWidth<=b.clientWidth+1)});
let q=0;const kick=()=>{if(!q)q=requestAnimationFrame(()=>{q=0;all()})};
window.fitAll=()=>{all()};window.fitReset=t=>{if(t){t._w0=undefined;fitT(t)}};
if('ResizeObserver'in window){const W=new Map(),ro=new ResizeObserver(es=>{let g=false;es.forEach(e=>{const w=Math.round(e.contentRect.width);if(W.get(e.target)!==w){W.set(e.target,w);g=true}});if(g)kick()});hosts().forEach(h=>ro.observe(h))}else addEventListener('resize',kick);
new MutationObserver(ms=>{let g=false;ms.forEach(m=>{const e=m.target.nodeType===1?m.target:m.target.parentElement;if(!e||!e.closest)return;const t=e.closest('table');
  if(t){if(e.closest('#v,#mb')){if(!t.classList.contains('lnt'))t._w0=undefined;if(t._lv===2)t.querySelectorAll('tr[data-lb]').forEach(r=>{if(r.contains(e))delete r.dataset.lb});if(t._lv===2)tag(t);g=true}}
  else for(const n of m.addedNodes)if(n.nodeType===1&&!n.classList.contains('srb')&&(n.tagName==='TABLE'||(n.querySelector&&n.querySelector('table,.gtt,.db,[data-fw],.cards'))||n.classList.contains('db')||n.classList.contains('cards'))){g=true;break}});if(g)kick()}).observe(document.body,{childList:true,subtree:true});
document.fonts&&document.fonts.ready.then(()=>{document.querySelectorAll('#v table,#mb table').forEach(t=>{t._w0=undefined});kick()});
document.fonts&&document.fonts.addEventListener&&document.fonts.addEventListener('loadingdone',()=>{document.querySelectorAll('#v table,#mb table').forEach(t=>{t._w0=undefined});kick()});
document.addEventListener('toggle',e=>{if(e.target.tagName==='DETAILS'&&!e.target.classList.contains('ram'))kick()},true);

/* ---------- الهاتف: شريط التنقل السفلي ---------- */
const nav=document.createElement('nav');nav.id='bnav';nav.hidden=true;nav.setAttribute('aria-label','تنقل سريع');document.body.append(nav);
A.qsh=()=>{const L=window.quickActs?quickActs():[];const d=document.createElement('dialog');d.className='akd qsh';
  d.innerHTML=`<div class="akb"><b>إضافة جديد</b></div><div class="qsl">${L.length?L.map(x=>`<button type="button" data-q="${x[0]}|${x[1]}|${x[2]}" data-m="${x[0]}"><i>${svg(x[0],20)}</i>${x[3]}</button>`).join(''):'<p class="mu">لا توجد إجراءات متاحة لحسابك.</p>'}</div><div class="akf"><button type="button" class="b o" data-q="">إغلاق</button></div>`;
  d.addEventListener('click',e=>{const b=e.target.closest('[data-q]');if(b){d.close();if(b.dataset.q)A.qk(b.dataset.q)}else if(e.target===d)d.close()});d.addEventListener('close',()=>d.remove());document.body.append(d);d.showModal()};
const paint=()=>{nav.hidden=!D.user||!API_URL||(D.user&&D.user.mustChange);if(nav.hidden)return;const h=window.UX&&UX.home,n=D.unread||0;
  nav.innerHTML=[['home','home','الرئيسية',h],['cmd','search','بحث'],['qsh','plus','جديد',0,1],['bell','bell','التنبيهات',0,0,n],['sbt','menu','القائمة']].map(x=>`<button type="button" data-a="${x[0]}" class="${x[3]?'on':''}${x[4]?' pl':''}">${svg(x[1],21)}<span>${x[2]}</span>${x[5]?`<em>${n>99?'99+':n}</em>`:''}</button>`).join('')};
{const o=window.render;window.render=function(){o.apply(this,arguments);paint();kick()}}
// لوحة المفاتيح مفتوحة على الهاتف: يُخفى الشريط السفلي حتى لا يغطي الحقول
const typing=()=>{const a=document.activeElement;document.body.classList.toggle('kbd',!!(a&&!a.readOnly&&/^(INPUT|TEXTAREA)$/.test(a.tagName)&&!/^(checkbox|radio|button|date|month)$/.test(a.type)))};
addEventListener('focusin',typing);addEventListener('focusout',()=>setTimeout(typing,60));
})();
