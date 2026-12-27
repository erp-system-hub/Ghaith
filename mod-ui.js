/* =====================================================================
   تصميم واجهة الدور بالشكل الفعلي (مثل أنظمة الـ ERP)
   • المدير يفتح النظام بنفس شكله ويُعلّم بمربعات اختيار على كل ما يظهر لأصحاب الدور:
     مديول رئيسي / تاب فرعي / زر أو خيار / عمود جدول / كارت مؤشر / حقل نموذج.
   • المحفوظ في الدور (Profiles.ui): hide = عناصر مخفية من الشاشة (إجراء a: / عمود c: / كارت k: / حقل f:)
     وsens = مجموعات بيانات حساسة تُحجب من الخادم نفسه (فلا تصل المتصفح أصلًا).
   • هذا هو المكان الوحيد لضبط صلاحيات الدور: مستوى كل مديول (من سجل المديولات تلقائيًا) + أفعال كل شاشة (عرض/إنشاء وتعديل/اعتماد/رفض/حذف/تقارير) يفرضها الخادم.
     والتعديل على سجل قائم له ثلاثة أوضاع: أي سجل / ما أدخله المستخدم نفسه فقط / ممنوع. وتُطبَّق هذه الأفعال على أزرار الشاشة تلقائيًا (D.actmap من الخادم) فتختفي الأزرار الممنوعة.
   • الزر المخفي تُستخرج منه إجراءات الخادم التابعة لشاشته (denyApi) ويرفضها الخادم أيضًا؛ العمود/الكارت/الحقل المخفي إخفاء عرض، والبيانات الحساسة تُحجب من الخادم.
   ===================================================================== */
(()=>{
const SENS={
 hr_pay:{t:'رواتب الموظفين ومسيرات الرواتب',pre:'h_',cols:['الأساسي','البدلات','مكافأة','استقطاع ثابت','استقطاع إضافي','خصم سلفة','الصافي','الاستقطاعات','الإجمالي','الراتب']},
 hr_id:{t:'هوية الموظفين وبياناتهم البنكية وتواصلهم',pre:'h_',cols:['الرقم القومي','البنك','الهاتف','البريد']},
 ben_pii:{t:'هوية المستفيدين ودخلهم وتواصلهم',pre:'b_',cols:['الرقم القومي','الدخل','الهاتف','العنوان']},
 don_pii:{t:'بيانات تواصل المتبرعين وهوياتهم',pre:'d_',cols:['الهاتف','البريد','رقم الهوية']},
 inv_cost:{t:'تكلفة وقيمة المخزون',pre:'i_',cols:['القيمة','المتوسط','متوسط التكلفة','التكلفة','القيمة الحالية']}
};
let DES=null;               // حالة وضع التصميم
const KEEP=['bootstrap','ping','pub'];
const NAVA=['go','mod','ng','home','hmM','hmC','chtb','itab','cmd','bell','prof','xl','ref','dzgo','dzsave','dzcancel','dzsens']; // أزرار تنقل/نظام ليست من أفعال الشاشة
const readOnly=a=>KEEP.includes(a)||(typeof LD_READ!=='undefined'&&LD_READ.test(a))||/(Dash|Cats|Inbox|Runs)$/.test(a)||/^(att|note)List$/.test(a);

/* ---------- عناصر الشاشة القابلة للتحكم ---------- */
const colLabel=th=>th.textContent.replace(/[⇅↑↓▲▼↕]/g,'').replace(/\s+/g,' ').trim();
const cardLabel=c=>{const m=c.querySelector('.mu')||c;return m.textContent.replace(/\s+/g,' ').trim().slice(0,60)};
const fieldWrap=el=>{const w=el.closest('#mb > div, #mb .db > div, #mb .full, #mb div');return w&&w.querySelector('label')&&w.querySelectorAll('[name]').length===1?w:null};
const items=(root,isDlg)=>{
  const v=typeof view==='string'?view:'',out=[];
  root.querySelectorAll('[data-a]').forEach(e=>{
    const a=e.dataset.a;if(!a||NAVA.includes(a)||e.closest('#dzbar,.itabs,#nav,#mods'))return;
    out.push({el:e,key:'a:'+v+'|'+a,kind:'a'})});
  root.querySelectorAll('.card').forEach(c=>{const l=cardLabel(c);if(l)out.push({el:c,key:'k:'+v+'|'+l,kind:'k'})});
  root.querySelectorAll('table').forEach(t=>{const hr=t.tHead&&t.tHead.rows[0];if(!hr)return;
    [...hr.cells].forEach((th,i)=>{const l=colLabel(th);if(l)out.push({el:th,key:'c:'+v+'|'+l,kind:'c',table:t,idx:i})})});
  if(isDlg)root.querySelectorAll('[name]').forEach(e=>{const w=fieldWrap(e);if(w&&!e.closest('#dzbar'))out.push({el:w,key:'f:'+v+'|'+e.name,kind:'f'})});
  return out;
};
const sensHit=(label)=>{const v=typeof view==='string'?view:'';const S=D.user&&D.user.ui&&D.user.ui.sens||[];
  return S.some(g=>SENS[g]&&v.startsWith(SENS[g].pre)&&SENS[g].cols.includes(label))};
const hiddenSet=()=>DES?DES.hide:new Set((D.user&&D.user.ui&&D.user.ui.hide)||[]);

// حذف عدة أعمدة من جدول دفعة واحدة: تُلتقط خلايا كل صف سليم (عدد خلاياه n) قبل أي حذف حتى لا يتغير ترقيم الأعمدة
// أثناء الحذف (كان الحذف المتتابع يُسقط كل عمود بعد الأول). ويُحفظ ما حُذف لتنظيف الصفوف التي تُضاف لاحقًا بكامل أعمدتها
const removeCols=(t,idxs,n)=>{
  const idx=[...new Set(idxs)];
  [...t.rows].filter(r=>r.cells.length===n).forEach(r=>{const cs=idx.map(i=>r.cells[i]);cs.forEach(c=>c&&c.remove())});
  let prev=null;try{prev=t.dataset.dzr?JSON.parse(t.dataset.dzr):null}catch(e){}
  t.dataset.dzr=JSON.stringify({n:n,i:[...new Set((prev&&prev.n===n?prev.i:[]).concat(idx))]});
};
const fixAppended=root=>root.querySelectorAll('table[data-dzr]').forEach(t=>{try{const o=JSON.parse(t.dataset.dzr);removeCols(t,o.i,o.n)}catch(e){}});
// هل لدور المستخدم قيود أفعال (deny) أو تابات للعرض فقط/مخفية؟ عندها تُحذف الأزرار التي يمنعها الخادم
const hasVerbRules=()=>{const u=D.user||{};return Object.values(u.deny||{}).some(Boolean)||Object.values(u.tabs||{}).some(Boolean)};
const applyReal=(root,isDlg)=>{
  const H=hiddenSet(),S=D.user&&D.user.ui;if(!D.user||D.user.role==='admin')return;
  const hasUi=!!S&&(S.hide.length||S.sens.length),hasVb=hasVerbRules();if(!hasUi&&!hasVb)return;
  fixAppended(root);
  const its=items(root,isDlg),cols={};
  its.forEach(x=>{
    if(x.kind==='c'){if(H.has(x.key)||sensHit(colLabel(x.el))){(cols[x.table.dataset.dzt||(x.table.dataset.dzt=Math.random().toString(36).slice(2))]=cols[x.table.dataset.dzt]||{t:x.table,n:x.table.tHead.rows[0].cells.length,i:[]}).i.push(x.idx)}}
    else if(H.has(x.key))x.el.remove();
    else if(x.kind==='a'&&hasVb&&btnBlocked(x.el,effDeny,false))x.el.remove()}); // أفعال الشاشة: زر إجراء يمنعه الخادم على هذا الدور
  Object.values(cols).forEach(c=>removeCols(c.t,c.i,c.n));
};

/* ---------- وضع التصميم ---------- */
const mk=(key,checked,title)=>{const i=document.createElement('input');i.type='checkbox';i.className='dz';i.dataset.dk=key;i.checked=checked;i.title=title||'ظاهر لأصحاب الدور';return i};
const dimAll=(key)=>{document.querySelectorAll('[data-dzk="'+CSS.escape(key)+'"]').forEach(e=>e.classList.toggle('dzoff',!isOn(key)))};
/* أفعال الشاشة لكل تاب: DES.vb[تاب] = مجموعة المسموح من v عرض، c إنشاء/تعديل، a اعتماد/ترحيل، r رفض (يتبع a)، d حذف/إلغاء/عكس، x تقارير
   + DES.eo[تاب] = وضع تعديل السجل القائم: all أي سجل / own ما أدخله المستخدم فقط / none ممنوع (يُحفظ في deny بالحرفين o و e)
   قراءة القيم القديمة: الحرف c في الأدوار القديمة يمنع الإنشاء والتعديل معًا، والحرف a يمنع الرفض أيضًا (كما كان قبل فصلهما) */
const getVB=k=>{if(!DES.vb[k]){const t=DES.p.tabs&&DES.p.tabs[k]||'',dn=DES.p.deny&&DES.p.deny[k]||'',S=new Set();
  if(t!=='x'){S.add('v');
    if(t!=='r'){['c','a','d'].forEach(v=>{if(!dn.includes(v))S.add(v)});if(S.has('a')&&!dn.includes('r'))S.add('r')}
    if(!dn.includes('x'))S.add('x')}
  DES.vb[k]=S;DES.eo[k]=(!S.has('c')||dn.includes('e'))?'none':dn.includes('o')?'own':'all'}
  return DES.vb[k]};
const isRestricted=k=>{const S=getVB(k);return !(['v','c','a','r','d','x'].every(v=>S.has(v))&&(DES.eo[k]||'all')==='all')};
const modOn=k=>!!DES.modR[k]&&DES.modR[k]!=='none';
const defRole=k=>{const L=Object.keys(MODR[k]||{}).filter(r=>r!=='none'&&r!=='admin');return L.includes('viewer')?'viewer':L[0]||'none'};
const isOn=key=>{if(key.startsWith('m:'))return modOn(key.slice(2));if(key.startsWith('t:'))return getVB(key.slice(2)).has('v');return !DES.hide.has(key)};
const compile=()=>{const tabs={...(DES.p.tabs||{})},deny={...(DES.p.deny||{})};
  Object.keys(DES.vb).forEach(k=>{const S=DES.vb[k];delete tabs[k];delete deny[k];
    if(!S.has('v')){tabs[k]='x';return}
    const dn=['c','a','d','x'].filter(v=>!S.has(v));
    if(S.has('a')&&!S.has('r'))dn.push('r');                        // الرفض وحده ممنوع (الاعتماد مسموح)
    if(S.has('c')){const e=DES.eo[k]||'all';if(e==='none')dn.push('e');else if(e==='own')dn.push('o')}   // قيد تعديل السجل القائم
    if(!S.has('c')&&!S.has('a')&&!S.has('d')){tabs[k]='r';if(dn.includes('x'))deny[k]='x'}else if(dn.length)deny[k]=dn.join('')});
  return {tabs,deny}};
// إجراءات الخادم التي يستدعيها معالج زر (بحث في نص المعالج وما يستدعيه)
const apisOf=(name,seen=new Set(),d=0)=>{const out=new Set();if(seen.has(name)||d>3||typeof A[name]!=='function')return out;seen.add(name);
  const src=String(A[name]),re=/\b(?:run|api)\(\s*['"]([A-Za-z0-9_]+)['"]/g;let m;while((m=re.exec(src)))out.add(m[1]);
  const re2=/\bA\.([A-Za-z0-9_]+)\(/g;while((m=re2.exec(src)))apisOf(m[1],seen,d+1).forEach(x=>out.add(x));return out};
const denyApis=()=>{const out=new Set();DES.hide.forEach(k=>{if(k[0]!=='a')return;const [v,n]=k.slice(2).split('|');apisOf(n).forEach(a=>{if(!readOnly(a))out.add(v+'|'+a)})});return [...out]};
/* ---------- أفعال الشاشة ← الأزرار الفعلية ----------
   الخادم يفرض أفعال كل تاب (D.actmap: الإجراء ← [التاب، الفعل، 1 إن أمكن تمييز تعديل سجل قائم]) ويرفض ما يخالفها.
   هنا تُطبَّق القواعد نفسها على الأزرار: لكل زر نستخرج إجراءات الخادم التي يستدعيها (apisOf)، فإن كانت كلها معروفة وممنوعة على الدور
   حُذف الزر (وفي وضع التصميم يظهر باهتًا بإطار منقّط ليرى المصمم أثر كل خيار فورًا). أي زر يستدعي إجراءً غير معروف للخريطة يبقى (والخادم هو المرجع). */
const AM=()=>D.actmap||{};
const APIC=new Map();
// إجراءات الخادم التي يصل إليها زر (مع كل نسخ معالجه: الأصلية والملتفّة بواسطة مديولات أخرى مثل A.ndn في التبرعات)
const fnsOf=n=>{const h=(typeof AHIST!=='undefined'&&AHIST[n])||[];return h.length?h:(typeof A[n]==='function'?[A[n]]:[])};
const apisAll=(name,seen=new Set(),d=0)=>{const out=new Set();if(seen.has(name)||d>3)return out;seen.add(name);
  fnsOf(name).forEach(fn=>{const src=String(fn),re=/\b(?:run|api)\(\s*['"]([A-Za-z0-9_]+)['"]/g;let m;while((m=re.exec(src)))out.add(m[1]);
    const re2=/\bA\.([A-Za-z0-9_]+)\(/g;while((m=re2.exec(src)))apisAll(m[1],seen,d+1).forEach(x=>out.add(x))});return out};
const apisCached=n=>{let r=APIC.get(n);if(!r){r=apisAll(n);APIC.set(n,r)}return r};
// حروف المنع الفعلية لتاب عند المستخدم الحالي: تاب مخفي = كل شيء، تاب للعرض فقط = لا إنشاء ولا اعتماد ولا حذف
const effDeny=k=>{const u=D.user||{},t=(u.tabs||{})[k]||'',dn=(u.deny||{})[k]||'';return t==='x'?'cadxero':t==='r'?dn+'cda':dn};
// الحروف نفسها في وضع التصميم من خيارات المصمم الحالية
const desDeny=k=>{const S=getVB(k),e=DES.eo[k]||'all';if(!S.has('v'))return 'cadxero';
  let dn='';['c','a','d','x'].forEach(v=>{if(!S.has(v))dn+=v});
  if(S.has('a')&&!S.has('r'))dn+='r';
  if(S.has('c')){if(e==='none')dn+='e';else if(e==='own')dn+='o'}
  if(!S.has('c')&&!S.has('a')&&!S.has('d'))dn+='cda';
  return dn};
// فهرس مُدخِلي السجلات من بيانات الواجهة (id ← by) لتطبيق «ما أدخلته أنا فقط»؛ يُعاد بناؤه بعد كل تحديث للبيانات
let RIX=null,RIXK='';
const recIx=()=>{const k=(typeof lastApply!=='undefined'?lastApply:0)+'|'+(D.v||'');
  if(!RIX||RIXK!==k){RIX=new Map();RIXK=k;
    const scan=o=>Object.values(o).forEach(v=>{if(Array.isArray(v)&&v.length&&v[0]&&typeof v[0]==='object'&&'id' in v[0]&&'by' in v[0])v.forEach(r=>{if(r&&r.id!=null)RIX.set(String(r.id),String(r.by||''))})});
    scan(D);Object.values(D).forEach(v=>{if(v&&typeof v==='object'&&!Array.isArray(v))scan(v)})}
  return RIX};
// هل يمنع الدور (حروف dnOf) إجراء الخادم a كما يستدعيه هذا الزر؟ true/false، أو null إن لم يكن الإجراء في الخريطة
const apiBlocked=(a,el,dnOf,design)=>{const m=AM()[a];if(!m)return null;
  const dn=dnOf(m[0]),v=m[1];
  if(dn.includes(v)||(v==='r'&&dn.includes('a')))return true;
  if(v==='c'&&m[2]&&el&&el.dataset.i){            // إجراء حفظ ومعه id لسجل موجود في بيانات الشاشة = تعديل (المعرّف المبدئي مثل d:متبرع أو p:التزام إنشاء جديد)
    const ix=recIx(),id=String(el.dataset.i);
    if(ix.has(id)){
      if(dn.includes('e'))return true;
      if(dn.includes('o')&&!design&&ix.get(id)!==D.user.username)return true}}
  return false};
const btnBlocked=(el,dnOf,design)=>{const n=el.dataset.a;if(!n)return false;
  const L=[...apisCached(n)].filter(a=>!readOnly(a));if(!L.length)return false;
  for(const a of L){if(apiBlocked(a,el,dnOf,design)!==true)return false}
  return true};
// أفعال أزرار الشاشة الحالية: {فعل: [نصوص الأزرار]} لإظهار ما يتحكم فيه كل خيار في لوحة المصمم
const btnLabels=()=>{const o={},v=document.getElementById('v');if(!v)return o;
  v.querySelectorAll('[data-a]').forEach(e=>{const a=e.dataset.a;if(!a||NAVA.includes(a)||e.closest('#dzbar,.itabs,#nav,#mods'))return;
    const t=e.textContent.replace(/\s+/g,' ').trim().slice(0,24);if(!t)return;
    const vs=new Set();apisCached(a).forEach(x=>{const m=AM()[x];if(m)vs.add(m[1])});
    vs.forEach(x=>{(o[x]=o[x]||[]);if(!o[x].includes(t))o[x].push(t)})});return o};
const tabInfo=k=>{const r={s:new Set(),edit:false};Object.values(AM()).forEach(m=>{if(m[0]!==k)return;r.s.add(m[1]);if(m[1]==='c'&&m[2])r.edit=true});return r};
// وضع التصميم: يُظلَّل كل زر تمنعه خيارات المصمم الحالية
const refreshBlk=()=>{if(!DES)return;
  document.querySelectorAll('#v [data-a],#mb [data-a]').forEach(e=>{const a=e.dataset.a;if(!a||NAVA.includes(a)||e.closest('#dzbar,.itabs,#nav,#mods'))return;e.classList.toggle('dzblk',btnBlocked(e,desDeny,true))})};
// لوحة «أفعال الشاشة» للتاب الحالي: لا تُعرض إلا الأفعال التي لها إجراءات فعلية في هذه الشاشة (وبجانب كل فعل الأزرار التي يتحكم فيها)
const vbPanel=ct=>{const k=ct[0],S=getVB(k),ti=tabInfo(k),any=!!D.actmap,has=v=>!any||ti.s.has(v),lb=btnLabels(),eo=DES.eo[k]||'all';
  const names=v=>{const L=lb[v]||[];return L.length?` <span class="dzbt">(${esc(L.slice(0,4).join(' · '))}${L.length>4?' …':''})</span>`:''};
  const row=(v,l,sub)=>`<label class="chk${sub?' dzsub':''}"><input type="checkbox" data-dzv="${v}"${S.has(v)?' checked':''}${v==='r'&&!S.has('a')?' disabled':''}> ${l}${names(v)}</label>`;
  const editSel=(has('c')&&(!any||ti.edit))?`<label class="chk dzsub">تعديل سجل قائم: <select data-dze${S.has('c')?'':' disabled'}><option value="all"${eo==='all'?' selected':''}>أي سجل</option><option value="own"${eo==='own'?' selected':''}>ما أدخلته أنا فقط</option><option value="none"${eo==='none'?' selected':''}>ممنوع</option></select></label>`:'';
  return `<details class="dzs" data-p="v"><summary>${svg('check',16)} أفعال الشاشة: ${esc(ct[1])}</summary><div>`
    +row('v','عرض')+(has('c')?row('c','إنشاء/تعديل')+editSel:'')+(has('a')?row('a','اعتماد/ترحيل'):'')+(has('r')?row('r','رفض/إرجاع',1):'')+(has('d')?row('d','حذف/إلغاء/عكس'):'')+(has('x')?row('x','تقارير'):'')
    +`<div class="mu">يفرضها الخادم على كل إجراءات هذه الشاشة وتختفي أزرارها تلقائيًا لأصحاب الدور (تظهر هنا باهتة بإطار منقّط). «رفض» يتبع «اعتماد/ترحيل». «ما أدخلته أنا فقط»: يعدّل المستخدم السجلات التي سجّلها هو فقط.</div></div></details>`};
const colCells=(x)=>{const t=x.table;return [...t.rows].map(r=>r.cells.length===t.tHead.rows[0].cells.length?r.cells[x.idx]:null).filter(Boolean)};
const decorate=(root,isDlg)=>{
  if(!DES)return;const seen=new Set();
  items(root,isDlg).forEach(x=>{
    if(x.el.dataset.dzk)return;x.el.dataset.dzk=x.key;
    if(x.kind==='c')colCells(x).forEach(c=>{c.dataset.dzk=x.key});
    x.el.classList.toggle('dzoff',!isOn(x.key));if(x.kind==='c')colCells(x).forEach(c=>c.classList.toggle('dzoff',!isOn(x.key)));
    if(seen.has(x.key)&&x.kind==='a')return; seen.add(x.key);
    const cb=mk(x.key,isOn(x.key),{a:'إظهار هذا الزر/الخيار',c:'إظهار هذا العمود',k:'إظهار هذا الكارت',f:'إظهار هذا الحقل في النموذج'}[x.kind]);
    if(x.kind==='a')x.el.prepend(cb);else if(x.kind==='k'){x.el.style.position='relative';cb.classList.add('dzc');x.el.prepend(cb)}else if(x.kind==='f'){const l=x.el.querySelector('label');(l||x.el).prepend(cb)}else x.el.prepend(cb);
  });
  document.querySelectorAll('[data-dzk]').forEach(e=>{const k=e.dataset.dzk;if(!k.startsWith('m:')&&!k.startsWith('t:'))e.classList.toggle('dzoff',!isOn(k))});
};
const decorateNav=()=>{
  if(!DES)return;
  document.querySelectorAll('[data-a="mod"][data-i]').forEach(e=>{const k=e.dataset.i;if(!(k in MODN)||e.dataset.dzn||e.closest('.bc'))return;e.dataset.dzn=1;
    const key='m:'+k;e.dataset.dzk=key;e.classList.toggle('dzoff',!isOn(key));const cb=mk(key,isOn(key),'إظهار هذا المديول لأصحاب الدور');cb.classList.add('dzm');e.prepend(cb)});
  document.querySelectorAll('#nav [data-a="go"][data-i]').forEach(e=>{const k=e.dataset.i;if(e.dataset.dzn)return;e.dataset.dzn=1;
    const key='t:'+k;e.dataset.dzk=key;e.classList.toggle('dzoff',!isOn(key));const cb=mk(key,isOn(key),'إظهار هذا التاب لأصحاب الدور');cb.classList.add('dzt');e.prepend(cb)});
};
const curTab=()=>{const v=typeof view==='string'?view:'';let r=null;Object.values(TABL).forEach(([t,L])=>L.forEach(([k,n])=>{if(k===v)r=[k,n]}));return r};
const bar=()=>{let b=document.getElementById('dzbar');if(!DES){if(b)b.remove();return}
  if(!b){b=document.createElement('div');b.id='dzbar';document.body.appendChild(b)}
  const open=[...b.querySelectorAll('details[open]')].map(d=>d.dataset.p);
  const n=DES.hide.size+Object.keys(DES.vb).filter(isRestricted).length+Object.keys(MODN).filter(k=>!modOn(k)).length;
  const ct=curTab();
  b.innerHTML=`<b>${svg('palette',18)} مصمم الصلاحيات: ${esc(DES.name)}</b><span class="mu">المربع المحدد = ظاهر/مسموح. تنقّل بين الشاشات وافتح النوافذ لتعليم الأزرار والأعمدة والكروت والحقول (العمليات الفعلية معطّلة).</span>
  <details class="dzs" data-p="m"><summary>${svg('grid',16)} المديولات ومستواها</summary><div>${Object.keys(MODN).map(k=>`<label class="dzr"><span>${esc(MODN[k])}</span><select data-dzm="${k}">${[['none','بدون وصول']].concat(Object.entries(MODR[k]||{}).filter(e=>e[0]!=='admin'&&e[0]!=='none')).map(([r,l])=>`<option value="${esc(r)}"${(DES.modR[k]||'none')===r?' selected':''}>${esc(l)}</option>`).join('')}</select></label>`).join('')}</div></details>
  ${ct?vbPanel(ct):''}
  <details class="dzs" data-p="s"><summary>${svg('lock',16)} حجب بيانات حساسة من الخادم (${DES.sens.size})</summary><div>${Object.entries(SENS).map(([k,s])=>`<label class="chk"><input type="checkbox" data-dzs="${k}"${DES.sens.has(k)?' checked':''}> ${s.t}</label>`).join('')}<div class="mu">المحجوب لا يصل متصفح المستخدم أصلًا (حتى من أدوات المطوّر).</div></div></details>
  <span class="dzn">مقيّد: ${n}</span><button class="b g" data-a="dzsave">حفظ التصميم</button><button class="b o" data-a="dzcancel">إلغاء</button>`;
  b.querySelectorAll('details').forEach(d=>{if(open.includes(d.dataset.p))d.open=true});refreshBlk()};

document.addEventListener('click',e=>{
  const t=e.target;if(!DES||!t||!t.classList)return;
  if(t.classList.contains('dz')){e.stopPropagation();const key=t.dataset.dk,on=t.checked;
    if(key.startsWith('m:')){const k=key.slice(2);DES.modR[k]=on?(DES.modR[k]&&DES.modR[k]!=='none'?DES.modR[k]:defRole(k)):'none'}
    else if(key.startsWith('t:')){const S=getVB(key.slice(2));on?S.add('v'):S.delete('v')}
    else{if(on)DES.hide.delete(key);else DES.hide.add(key)}
    document.querySelectorAll('[data-dzk="'+CSS.escape(key)+'"]').forEach(x=>x.classList.toggle('dzoff',!on));
    document.querySelectorAll('input.dz[data-dk="'+CSS.escape(key)+'"]').forEach(x=>{x.checked=on});bar();return}
  if(t.dataset&&t.dataset.dzs!==undefined){e.stopPropagation();return}
},true);
document.addEventListener('change',e=>{const t=e.target;if(!DES||!t||!t.dataset)return;
  if(t.dataset.dzs){t.checked?DES.sens.add(t.dataset.dzs):DES.sens.delete(t.dataset.dzs);bar()}
  else if(t.dataset.dzm){const k=t.dataset.dzm;DES.modR[k]=t.value;document.querySelectorAll('input.dz[data-dk="m:'+k+'"]').forEach(x=>{x.checked=modOn(k)});document.querySelectorAll('[data-dzk="m:'+k+'"]').forEach(x=>x.classList.toggle('dzoff',!modOn(k)));bar()}
  else if(t.dataset.dzv){const ct=curTab();if(!ct)return;const k=ct[0],S=getVB(k),v=t.dataset.dzv;t.checked?S.add(v):S.delete(v);
    if(v==='a'){t.checked?S.add('r'):S.delete('r')}                                                   // الرفض يتبع الاعتماد
    if(v==='c'){DES.eo[k]=t.checked?(DES.eo[k]==='none'?'all':DES.eo[k]||'all'):'none'}              // إلغاء الإنشاء/التعديل يمنع تعديل السجلات القائمة أيضًا
    document.querySelectorAll('input.dz[data-dk="t:'+k+'"]').forEach(x=>{x.checked=S.has('v')});document.querySelectorAll('[data-dzk="t:'+k+'"]').forEach(x=>x.classList.toggle('dzoff',!S.has('v')));bar()}
  else if(t.dataset.dze!==undefined){const ct=curTab();if(!ct)return;DES.eo[ct[0]]=t.value;bar()}});

// منع العمليات الفعلية في وضع التصميم (القراءة فقط)
{const o=window.api;window.api=function(a){if(DES&&!readOnly(a)){toast('وضع التصميم: العمليات الفعلية معطّلة',1);return Promise.reject(new Error('وضع التصميم: العمليات الفعلية معطّلة'))}return o.apply(this,arguments)}}

A.dzgo=i=>{const p=(D.profiles||[]).find(x=>x.id==i);if(!p)return;
  DES={id:p.id,p,name:p.name,hide:new Set((p.ui&&p.ui.hide)||[]),sens:new Set((p.ui&&p.ui.sens)||[]),vb:{},eo:{},modR:{}};
  Object.keys(MODN).forEach(k=>{DES.modR[k]=(p.mods&&p.mods[k])||'none'});
  document.body.classList.add('dzmode');try{dlg.close()}catch(e){}
  UX.home=true;render();bar();toast('وضع التصميم: علّم على ما يظهر لأصحاب الدور «'+p.name+'»')};
A.dzcancel=async ()=>{if(!DES)return;if(!await ask('إلغاء التصميم بدون حفظ؟'))return;exit()};
const exit=()=>{DES=null;document.body.classList.remove('dzmode');document.querySelectorAll('input.dz').forEach(x=>x.remove());document.querySelectorAll('[data-dzk],[data-dzn]').forEach(x=>{delete x.dataset.dzk;delete x.dataset.dzn;x.classList.remove('dzoff')});document.querySelectorAll('.dzblk').forEach(x=>x.classList.remove('dzblk'));bar();UX.home=true;render()};
A.dzsave=async()=>{if(!DES)return;const d=DES,p=d.p,mods={};
  Object.keys(MODN).forEach(k=>{mods[k]=modOn(k)?d.modR[k]:'none'});
  const {tabs,deny}=compile(),ui={hide:[...d.hide],sens:[...d.sens],denyApi:denyApis()};
  DES=null;document.body.classList.remove('dzmode');
  try{await run('saveProfile',{id:p.id,name:p.name,desc:p.desc==='auto'?'':p.desc,active:p.active,mods,tabs,deny,limits:p.limits||{},scope:p.scope||{},ui},'تم حفظ صلاحيات الدور «'+p.name+'»')}catch(e){toast(e.message,1)}
  document.querySelectorAll('input.dz').forEach(x=>x.remove());document.querySelectorAll('[data-dzk],[data-dzn]').forEach(x=>{delete x.dataset.dzk;delete x.dataset.dzn;x.classList.remove('dzoff')});document.querySelectorAll('.dzblk').forEach(x=>x.classList.remove('dzblk'));bar();render()};

/* ---------- الربط بالعرض ---------- */
{const o=window.render;window.render=function(){o.apply(this,arguments);try{
  const v=document.getElementById('v');if(!D.user||!v)return;
  if(DES){decorate(v,false);decorateNav();bar()}else applyReal(v,false);watch()}catch(e){console.error('ui',e)}}}
{const o=window.mdl;window.mdl=function(){o.apply(this,arguments);try{
  const m=document.getElementById('mb');if(!m||!D.user)return;
  if(DES)decorate(m,true);else applyReal(m,true);watch()}catch(e){console.error('ui',e)}}}
/* إعادة تطبيق الإخفاء بعد أي تحديث جزئي للشاشة أو النافذة (تقارير تُحمَّل بعد الرسم، إعادة كتابة #v مباشرة، صفوف تُضاف، نتائج بحث)
   وإلا ظهرت الأزرار والأعمدة والحقول المخفية للدور من جديد. التطبيق متكرر الأمان (idempotent) ولا يُشغَّل لمدير النظام */
let OBS=null,OBS_BUSY=false,OBS_Q=0;
function watch(){
  if(OBS||typeof MutationObserver==='undefined')return;
  const run=()=>{OBS_Q=0;if(!D.user||(!DES&&D.user.role==='admin'))return;OBS_BUSY=true;
    try{const v=document.getElementById('v'),m=document.getElementById('mb');
      if(DES){if(v)decorate(v,false);if(m)decorate(m,true)}else{if(v)applyReal(v,false);if(m)applyReal(m,true)}}
    catch(e){console.error('ui',e)}finally{OBS.takeRecords();OBS_BUSY=false}};
  OBS=new MutationObserver(()=>{if(OBS_BUSY||OBS_Q)return;OBS_Q=requestAnimationFrame(run)});
  ['v','mb'].forEach(id=>{const e=document.getElementById(id);if(e)OBS.observe(e,{childList:true,subtree:true})});
}
const st=document.createElement('style');st.textContent=`
body.dzmode{padding-bottom:84px}
#dzbar{position:fixed;left:0;right:0;bottom:0;z-index:90;background:#12372a;color:#fff;padding:10px 16px;display:flex;gap:12px;align-items:center;flex-wrap:wrap;box-shadow:0 -4px 16px rgba(0,0,0,.25)}
#dzbar .mu{color:#cfe3d9;font-size:12px;flex:1;min-width:260px}
#dzbar .dzs{position:relative}#dzbar .dzs summary{cursor:pointer;background:#1f5a44;padding:6px 10px;border-radius:8px}
#dzbar .dzs>div{position:absolute;bottom:42px;right:0;background:#fff;color:#222;border-radius:10px;padding:12px;min-width:320px;box-shadow:0 6px 22px rgba(0,0,0,.3)}
#dzbar .dzs .chk{display:block;margin:4px 0;color:#222}
#dzbar .dzr{display:flex;justify-content:space-between;gap:10px;align-items:center;margin:5px 0;color:#222}#dzbar .dzr select{min-width:150px}
#dzbar summary{display:flex;align-items:center;gap:6px}#dzbar b{display:flex;align-items:center;gap:6px}
#dzbar .dzs>div{max-height:60vh;overflow:auto}
#dzbar .dzn{background:#c77a00;border-radius:12px;padding:3px 10px;font-size:12px}
input.dz{margin:0 4px}
input.dz.dzc{position:absolute;top:6px;left:6px;z-index:2}
input.dz.dzm,input.dz.dzt{margin-inline-end:6px}
.dzoff{opacity:.35;text-decoration:line-through}
.dzblk{opacity:.4;outline:2px dashed #b3261e;outline-offset:2px}
#dzbar .dzsub{margin-inline-start:22px}#dzbar .dzbt{color:#6b6b6b;font-size:11px}#dzbar .dzs select{min-width:0;padding:2px 6px}
td.dzoff,th.dzoff{background:repeating-linear-gradient(45deg,transparent 0 6px,rgba(179,38,30,.07) 6px 12px)}
`;document.head.appendChild(st);
})();
