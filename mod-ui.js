/* =====================================================================
   تصميم واجهة الدور بالشكل الفعلي (مثل أنظمة الـ ERP)
   • المدير يفتح النظام بنفس شكله ويُعلّم بمربعات اختيار على كل ما يظهر لأصحاب الدور:
     مديول رئيسي / تاب فرعي / زر أو خيار / عمود جدول / كارت مؤشر / حقل نموذج.
   • المحفوظ في الدور (Profiles.ui): hide = عناصر مخفية من الشاشة (إجراء a: / عمود c: / كارت k: / حقل f:)
     وsens = مجموعات بيانات حساسة تُحجب من الخادم نفسه (فلا تصل المتصفح أصلًا).
   • هذا هو المكان الوحيد لضبط صلاحيات الدور: مستوى كل مديول (من سجل المديولات تلقائيًا) + أفعال كل شاشة (عرض/إنشاء وتعديل/اعتماد/رفض/حذف/تقارير) يفرضها الخادم.
     والتعديل على سجل قائم له ثلاثة أوضاع: أي سجل / ما أدخله المستخدم نفسه فقط / ممنوع. وتُطبَّق هذه الأفعال على أزرار الشاشة تلقائيًا (D.actmap من الخادم) فتختفي الأزرار الممنوعة.
   • «جدول الصلاحيات» (dzmx): كل المديولات والشاشات والأفعال في جدول واحد، فلا يتوقف ضبط أي زر على وجود مستند ظاهر على الشاشة. الفعل الذي لا يملكه مستوى الدور
     يظهر مقفلًا (D.actlv من الخادم)، والاعتماد الذي تحكمه سلسلة يظهر بخطوة الدور فيها ويُضبط من «سلاسل الاعتماد» وحدها.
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
const NAVA=['go','mod','ng','home','hmM','hmC','chtb','itab','cmd','bell','prof','xl','ref','dzgo','dzmx','dzsave','dzcancel','dzsens','uxv']; // أزرار تنقل/نظام ليست من أفعال الشاشة
const readOnly=a=>KEEP.includes(a)||(typeof LD_READ!=='undefined'&&LD_READ.test(a))||/(Dash|Cats|Inbox|Runs)$/.test(a)||/^(att|note)List$/.test(a);

/* ---------- عناصر الشاشة القابلة للتحكم ---------- */
const colLabel=th=>th.textContent.replace(/[⇅↑↓▲▼↕]/g,'').replace(/\s+/g,' ').trim();
const cardLabel=c=>{const m=c.querySelector(':scope>.mu,:scope>small')||c.querySelector('.mu')||c; // العنوان وحده: كان الرقم يدخل في المفتاح فيعود الكارت المخفي للظهور كلما تغيّرت قيمته
  return m.textContent.replace(/\s+/g,' ').trim().slice(0,60)};
const fieldWrap=el=>{const w=el.closest('#mb > div, #mb .db > div, #mb .full, #mb div');return w&&w.querySelector('label')&&w.querySelectorAll('[name]').length===1?w:null};
// زر الاعتماد الجماعي يتبع مربع زر الاعتماد الفردي (نفس الإجراء على أكثر من مستند)
const AL={dapm:'apd',dapr:'rjd'};
const items=(root,isDlg)=>{
  const v=typeof view==='string'?view:'',out=[];
  root.querySelectorAll('[data-a]').forEach(e=>{
    const a=e.dataset.a;if(!a||NAVA.includes(a)||e.closest('#dzbar,.itabs,#nav,#mods'))return;
    out.push({el:e,key:'a:'+v+'|'+(AL[a]||a),kind:'a'})});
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
  const hasUi=!!S&&(S.hide.length||S.sens.length),hasVb=hasVerbRules()||!!(S&&(S.denyApi||[]).length);if(!hasUi&&!hasVb)return;
  fixAppended(root);
  const its=items(root,isDlg),cols={};
  its.forEach(x=>{
    if(x.kind==='c'){if(H.has(x.key)||sensHit(colLabel(x.el))){(cols[x.table.dataset.dzt||(x.table.dataset.dzt=Math.random().toString(36).slice(2))]=cols[x.table.dataset.dzt]||{t:x.table,n:x.table.tHead.rows[0].cells.length,i:[]}).i.push(x.idx)}}
    else if(x.kind==='a'&&window.wfBtn&&wfBtn(x.el))return; // عليه الدور الآن في سلسلة الاعتماد: زر القرار لا يخفيه تصميم الدور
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
// إجراءات الخادم التي يستدعيها معالج زر (بحث في نص المعالج وما يستدعيه). mut وcall هما غلافا الحفظ في الخزينة والموازنة والبنوك والعقود ودليل الحسابات
const APIRE=()=>/\b(?:run|api|mut|call)\(\s*['"]([A-Za-z0-9_]+)['"]/g;
// أزرار تصل للخادم من خلال دالة داخلية في مديولها فلا يكشفها نص المعالج
const XAPI={cEd:['saveAcc'],cNw:['saveAcc'],nct:['saveContract'],plpr:['planPR'],ncui:['saveCui'],ncua:['saveCua'],ncus:['saveCus'],cuadd:['saveCua'],custl:['saveCus'],cok_cui:['decideCui','execCui'],cex_cui:['execCui'],cun_cui:['undoCui'],cbk_cui:['dropCui'],cdl_cui:['dropCui'],cok_cua:['decideCua','execCua'],cex_cua:['execCua'],cun_cua:['undoCua'],cbk_cua:['dropCua'],cdl_cua:['dropCua'],cok_cus:['decideCus','execCus'],cex_cus:['execCus'],cun_cus:['undoCus'],cbk_cus:['dropCus'],cdl_cus:['dropCus'],curt:['routeCus'],api1:['wfBulk'],apr1:['wfBulk'],apt1:['wfBulk'],apbk:['wfBulk']};
const apisOf=(name,seen=new Set(),d=0)=>{const out=new Set(d?[]:XAPI[name]||[]);if(seen.has(name)||d>3||typeof A[name]!=='function')return out;seen.add(name);
  const src=String(A[name]),re=APIRE();let m;while((m=re.exec(src)))out.add(m[1]);
  const re2=/\bA\.([A-Za-z0-9_]+)\(/g;while((m=re2.exec(src)))apisOf(m[1],seen,d+1).forEach(x=>out.add(x));return out};
const TWIN={approveDonation:'approveDonations',rejectDonation:'rejectDonations'};
const denyApis=()=>{const out=new Set();DES.hide.forEach(k=>{if(k[0]!=='a')return;const [v,n]=k.slice(2).split('|');apisOf(n).forEach(a=>{if(!readOnly(a)){out.add(v+'|'+a);if(TWIN[a])out.add(v+'|'+TWIN[a])}})});return [...out]};
/* ---------- أفعال الشاشة ← الأزرار الفعلية ----------
   الخادم يفرض أفعال كل تاب (D.actmap: الإجراء ← [التاب، الفعل، 1 إن أمكن تمييز تعديل سجل قائم]) ويرفض ما يخالفها.
   هنا تُطبَّق القواعد نفسها على الأزرار: لكل زر نستخرج إجراءات الخادم التي يستدعيها (apisOf)، فإن كانت كلها معروفة وممنوعة على الدور
   حُذف الزر (وفي وضع التصميم يظهر باهتًا بإطار منقّط ليرى المصمم أثر كل خيار فورًا). أي زر يستدعي إجراءً غير معروف للخريطة يبقى (والخادم هو المرجع). */
const AM=()=>D.actmap||{};
const APIC=new Map();
// إجراءات الخادم التي يصل إليها زر (مع كل نسخ معالجه: الأصلية والملتفّة بواسطة مديولات أخرى مثل A.ndn في التبرعات)
const fnsOf=n=>{const h=(typeof AHIST!=='undefined'&&AHIST[n])||[];return h.length?h:(typeof A[n]==='function'?[A[n]]:[])};
const apisAll=(name,seen=new Set(),d=0)=>{const out=new Set(d?[]:XAPI[name]||[]);if(seen.has(name)||d>3)return out;seen.add(name);
  fnsOf(name).forEach(fn=>{const src=String(fn),re=APIRE();let m;while((m=re.exec(src)))out.add(m[1]);
    const re2=/\bA\.([A-Za-z0-9_]+)\(/g;while((m=re2.exec(src)))apisAll(m[1],seen,d+1).forEach(x=>out.add(x))});return out};
const apisCached=n=>{let r=APIC.get(n);if(!r){r=apisAll(n);APIC.set(n,r)}return r};
// حروف المنع الفعلية لتاب عند المستخدم الحالي: تاب مخفي = كل شيء، تاب للعرض فقط = لا إنشاء ولا اعتماد ولا حذف
window.btnApis=n=>[...apisCached(n)].filter(a=>!readOnly(a));window.recBy=id=>recIx().get(String(id)); // لوحدة الاعتمادات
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
  if(!design&&window.wfApi){const w=wfApi(a,el);if(w!==null)return w}   // مستند له سلسلة اعتماد: السلسلة هي المرجع لا صلاحيات الدور
  if(!design&&((D.user.ui||{}).denyApi||[]).includes(m[0]+'|'+a))return true; // زر أُخفي في شاشته: يختفي أينما ظهر، والخادم يرفضه
  const dn=dnOf(m[0]);if(!design&&window.wfAskAct&&wfAskAct(a,el))return dn.includes('x')&&dn.includes('ro'); // مُسمّى «الطالب» لهذه العملية
  const v=m[1];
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
  document.querySelectorAll('#v [data-a],#mb [data-a]').forEach(e=>{const a=e.dataset.a;if(!a||NAVA.includes(a)||e.closest('#dzbar,.itabs,#nav,#mods'))return;e.classList.toggle('dzblk',!(e.previousElementSibling&&e.previousElementSibling.classList.contains('dzl'))&&btnBlocked(e,desDeny,true))})};
// لوحة «أفعال الشاشة» للتاب الحالي: لا تُعرض إلا الأفعال التي لها إجراءات فعلية في هذه الشاشة (وبجانب كل فعل الأزرار التي يتحكم فيها)
/* ---------- مستوى الدور وسلاسل الاعتماد: ما الذي يملكه الدور فعلًا؟ ---------- */
const lvAllow=a=>{const L=(D.actlv||{})[a];return !L||!DES||L.some(([m,R])=>R.includes(DES.modR[m]||'none'))};
const lvLocked=el=>{const L=[...apisCached(el.dataset.a)].filter(a=>!readOnly(a)&&AM()[a]);return L.length>0&&L.every(a=>!lvAllow(a))};
const modOfTab=k=>Object.keys(TABL).find(m=>TABL[m][1].some(t=>t[0]===k));
const lvName=el=>{const a=[...apisCached(el.dataset.a)].find(x=>AM()[x]),m=a&&((D.actlv||{})[a]||[])[0];return m?((MODR[m[0]]||{})[DES.modR[m[0]]]||'بدون وصول'):''};
const WFW={approveDonations:'DON',rejectDonations:'DON',bulkAidAct:'AID'};
const wfK=()=>(D.ap&&D.ap.kinds)||[],wfRu=k=>((D.ap&&D.ap.rules)||[]).filter(r=>r.active&&r.kind===k),wfFull=k=>wfRu(k).some(r=>!r.min&&!r.max&&!r.projs.length&&!r.depts.length);
const wfOfApi=a=>(wfK().find(k=>(k.acts||[]).includes(a))||{}).kind||WFW[a]||'';
const ofRole=(us,pid)=>(us||[]).some(n=>(D.users||[]).some(u=>u.username===n&&u.active&&u.role!=='admin'&&u.prof===pid)); // أشخاص من هذا الدور مختارون بأسمائهم
const stepsOf=(k,pid)=>{const s=new Set();wfRu(k).forEach(r=>r.levels.forEach((l,i)=>{const n=i===r.levels.length-1?'المنفذ':'المصرح';if((l.profs||[]).includes(pid))s.add(n);else if(ofRole(l.users,pid))s.add(n+' (أشخاص منه)')}));return [...s]};
const inWf=pid=>wfK().some(k=>stepsOf(k.kind,pid).length); // للدور خطوة في أي سلسلة
const reqOf=(k,pid)=>!wfRu(k).length||wfRu(k).some(r=>{const q=r.req||{};return !((q.users||[]).length+(q.profs||[]).length)||(q.profs||[]).includes(pid)||ofRole(q.users,pid)});
// زر اعتماد تحكمه سلسلة تغطي كل مستندات النوع: لا مربع له، والمرجع «سلاسل الاعتماد»
const wfLock=n=>{const L=[...apisCached(n)].filter(a=>!readOnly(a)&&AM()[a]);if(!L.length||n==='xmo')return null;const ks=L.map(wfOfApi);if(!ks.every(k=>k&&wfFull(k)))return null;
  const s=stepsOf(ks[0],DES.id),lb=(wfK().find(k=>k.kind===ks[0])||{}).label;return {on:s.length>0,t:s.length?'هذا الدور هو «'+s.join(' و')+'» في سلسلة اعتماد '+lb+'. يُضبط من الاعتمادات ← سلاسل الاعتماد':'الاعتماد هنا تحدده سلسلة اعتماد '+lb+' وهذا الدور ليس فيها، فلا يظهر له الزر. يُضبط من الاعتمادات ← سلاسل الاعتماد'}};
/* ---------- جدول الصلاحيات ---------- */
const MXV=[['v','عرض','فتح الشاشة ورؤية بياناتها'],['c','إنشاء وتعديل',''],['e','تعديل القائم','السجلات المسجّلة من قبل'],['a','اعتماد وترحيل',''],['r','رفض وإرجاع','يتبع الاعتماد'],['d','حذف وإلغاء وعكس',''],['x','تقارير وكشوف','']];
const mxCell=(m,k,v,S,ti)=>{const no=t=>`<td class="mxn" title="${esc(t)}">—</td>`,off=m!=='ap'&&!modOn(m),key=`data-mxk="${k}" data-mxv="${v}"`;
  if(v==='v'&&k==='ap_in'&&inWf(DES.id))return '<td><button type="button" class="mxw on" data-mxg title="هذا الدور في سلسلة اعتماد، فيظهر له الصندوق دائمًا">ظاهر دائمًا</button></td>';
  if(v==='v')return `<td><input type="checkbox" ${key}${S.has('v')?' checked':''}${off?' disabled':''} aria-label="عرض"></td>`;
  if(m==='ap')return no('يتبع عضوية الدور في سلاسل الاعتماد');
  if(v==='e'){if(!ti.edit)return no('لا يوجد تعديل على سجل قائم في هذه الشاشة');if(!Object.keys(AM()).some(a=>AM()[a][0]===k&&AM()[a][1]==='c'&&AM()[a][2]&&lvAllow(a)))return no('مستوى الدور لا يملك التعديل هنا');{const mk=(D.ap&&D.ap.mk)||{},E=Object.keys(AM()).filter(a=>AM()[a][0]===k&&AM()[a][1]==='c'&&AM()[a][2]);if(E.length&&E.every(a=>mk[a]&&!reqOf(mk[a],DES.id)))return no('ليس «الطالب» في سلسلة الاعتماد: يعدّل ما سجّله هو فقط')}if(!S.has('c')||!S.has('v')||off)return no('يلزم «إنشاء وتعديل» أولًا');const e=DES.eo[k]||'all';return `<td><select ${key} aria-label="تعديل القائم">${[['all','أي سجل'],['own','ما أدخله هو'],['none','ممنوع']].map(o=>`<option value="${o[0]}"${e===o[0]?' selected':''}>${o[1]}</option>`).join('')}</select></td>`}
  const acts=Object.keys(AM()).filter(a=>AM()[a][0]===k&&AM()[a][1]===v);if(!acts.length)return no('لا يوجد هذا الفعل في هذه الشاشة');
  const lvl=((MODR[m]||{})[DES.modR[m]])||'بدون وصول';let tag='';
  if(v==='a'||v==='r'){const ks=[...new Set(acts.map(wfOfApi).filter(x=>x&&wfRu(x).length))];
    if(ks.length&&!off){const s=[...new Set(ks.flatMap(x=>stepsOf(x,DES.id)))],all=acts.every(a=>{const x=wfOfApi(a);return x&&wfFull(x)});
      const b=`<button type="button" class="mxw${s.length?' on':''}" data-mxg title="يحدده: الاعتمادات ← سلاسل الاعتماد">${s.length?esc(s.join(' و')):'ليس في السلسلة'}</button>`;if(all)return `<td>${b}</td>`;tag=b}}
  if(v==='c'||v==='a'||v==='d'){const mk=(D.ap&&D.ap.mk)||{},ks=[...new Set(acts.map(a=>mk[a]).filter(x=>x&&wfRu(x).length))];if(ks.length&&!off){const bad=ks.filter(x=>!reqOf(x,DES.id));
      if(bad.length){const b='<button type="button" class="mxw" data-mxg title="خطوة «الطالب» في سلسلة الاعتماد لا تشمل هذا الدور">ليس «الطالب»</button>';if(acts.every(a=>mk[a]&&bad.includes(mk[a])))return `<td>${b}</td>`;tag=b}}}
  if(off)return no('المديول بدون وصول');
  if(!acts.some(lvAllow))return `<td>${tag||`<span class="mxl" title="مستوى «${esc(lvl)}» لا يملك هذا الفعل. ارفع المستوى${v==='a'||v==='r'?' أو أضف الدور في سلسلة الاعتماد':''}">${svg('lock',13)}</span>`}</td>`;
  const par=v==='r'&&acts.length&&!S.has('a');
  return `<td><input type="checkbox" ${key}${S.has(v)?' checked':''}${!S.has('v')||par?' disabled':''} aria-label="${esc((MXV.find(x=>x[0]===v)||[])[1])}">${tag}</td>`};
const mxMod=m=>{const T=TABL[m];if(!T)return '';const ap=m==='ap',on=ap||modOn(m),tabs=T[1].filter(t=>ap?['ap_in','ap_dl'].includes(t[0]):m==='acc'&&DES.modR.acc==='requester'?/^c_cu[iasr]$/.test(t[0]):true); // طالب العهدة: شاشات العهد وحدها
  return `<details class="mxm${on?'':' off'}" data-mxm="${m}"${on&&!ap?' open':''}><summary><span class="mxt">${svg(m,18)} <b>${esc(MODN[m]||T[0])}</b></span>${ap?'<small class="mu">الاعتماد نفسه يتبع سلاسل الاعتماد</small>':`<select data-mxl="${m}" aria-label="مستوى الدور في ${esc(MODN[m]||T[0])}">${[['none','بدون وصول']].concat(Object.entries(MODR[m]||{}).filter(e=>e[0]!=='admin'&&e[0]!=='none')).map(([r,l])=>`<option value="${esc(r)}"${(DES.modR[m]||'none')===r?' selected':''}>${esc(l)}</option>`).join('')}</select>${on?`<span class="mxq"><button type="button" class="b s o" data-mxa="${m}|all">كل ما يسمح به المستوى</button><button type="button" class="b s o" data-mxa="${m}|ro">عرض وتقارير فقط</button></span>`:''}`}</summary>
  ${on?`<div class="mxs"><table data-nolz data-plain><thead><tr><th>الشاشة</th>${MXV.map(v=>`<th${v[2]?` title="${v[2]}"`:''}>${v[1]}</th>`).join('')}</tr></thead><tbody>${tabs.map(([k,n])=>{const S=getVB(k),ti=tabInfo(k);return `<tr class="${S.has('v')?'':'off'}"><td>${esc(n)}</td>${MXV.map(v=>mxCell(m,k,v[0],S,ti)).join('')}</tr>`}).join('')}</tbody></table></div>`:''}</details>`};
const mxHtml=()=>`<p class="mu mxi">كل تعديل هنا يفرضه الخادم وتختفي أزراره لأصحاب الدور. ${svg('lock',13)} فعل لا يملكه مستوى الدور في المديول: ارفع المستوى ليصبح متاحًا. وخانة الاعتماد التي تظهر بها خطوة («المصرح» أو «المنفذ» أو «ليس في السلسلة») تحددها سلاسل الاعتماد وحدها.</p>${MOD_ORDER.filter(m=>TABL[m]).map(mxMod).join('')}`;
let MXD=null;
const mxPaint=m=>{if(!MXD)return;const e=m&&MXD.querySelector('[data-mxm="'+m+'"]');if(e){const op=e.open;e.outerHTML=mxMod(m);const n=MXD.querySelector('[data-mxm="'+m+'"]');if(n)n.open=op||modOn(m)}else MXD.querySelector('.mxb').innerHTML=mxHtml()};
const mxSheet=()=>{if(!DES)return;MXD=sheet('جدول الصلاحيات: '+esc(DES.name),`<div class="mxb">${mxHtml()}</div>`,{cls:'wide mxd',foot:'<button type="button" class="b" data-mxok>حفظ الصلاحيات</button><button type="button" class="b o" data-shx>متابعة على الشاشات</button><button type="button" class="b o" data-mxx>إلغاء بلا حفظ</button>',onClose:()=>{MXD=null;if(DES){redeco();bar()}}});
  const d=MXD;d.addEventListener('change',e=>{const t=e.target;if(!DES)return;
    if(t.dataset.mxl){DES.modR[t.dataset.mxl]=t.value;mxPaint(t.dataset.mxl);return}
    const k=t.dataset.mxk,v=t.dataset.mxv;if(!k)return;const S=getVB(k);if(v==='e')DES.eo[k]=t.value;else setVb(k,v,t.checked);mxPaint(modOfTab(k))});
  d.addEventListener('click',e=>{const t=e.target,a=t.closest('[data-mxa]');if(t.closest('summary')&&(t.closest('select')||a))e.preventDefault();
    if(a){const [m,q]=a.dataset.mxa.split('|');TABL[m][1].forEach(([k])=>{getVB(k);DES.vb[k]=new Set(q==='all'?['v','c','a','r','d','x']:['v','x']);DES.eo[k]=q==='all'?'all':'none'});mxPaint(m);return}
    if(t.closest('[data-mxok]')){d.close();A.dzsave();return}
    if(t.closest('[data-mxx]')){A.dzcancel();return}
    if(t.closest('[data-mxg]'))toast('يُضبط من: الاعتمادات ← سلاسل الاعتماد')})};
A.dzmx=i=>{if(!DES)A.dzgo(i,1);if(DES)mxSheet()};
const setVb=(k,v,on)=>{const S=getVB(k);on?S.add(v):S.delete(v);
  if(v==='a'){on?S.add('r'):S.delete('r')}                                              // الرفض يتبع الاعتماد
  if(v==='c')DES.eo[k]=on?(DES.eo[k]==='none'?'all':DES.eo[k]||'all'):'none'};           // إلغاء الإنشاء يمنع تعديل القائم أيضًا
const vbPanel=ct=>{const k=ct[0],S=getVB(k),ti=tabInfo(k),any=!!D.actmap,has=v=>!any||ti.s.has(v),lb=btnLabels(),eo=DES.eo[k]||'all';
  const names=v=>{const L=lb[v]||[];return L.length?` <span class="dzbt">(${esc(L.slice(0,4).join(' · '))}${L.length>4?' …':''})</span>`:''};
  const acts=v=>Object.keys(AM()).filter(a=>AM()[a][0]===k&&AM()[a][1]===v),lk=v=>{if(k==='ap_in'&&v!=='v'&&v!=='x')return 'يتبع سلاسل الاعتماد';if(v==='v'||!any)return '';const L=acts(v);if(!L.length)return '';if((v==='a'||v==='r')&&L.every(a=>{const x=wfOfApi(a);return x&&wfFull(x)})){const s=stepsOf(wfOfApi(L[0]),DES.id);return 'تحدده سلسلة الاعتماد: '+(s.length?s.join(' و'):'ليس فيها')}return L.some(lvAllow)?'':'لا يملكه مستوى الدور'};
  const row=(v,l,sub)=>lk(v)?`<div class="chk dzlk${sub?' dzsub':''}">${svg('lock',14)} ${l} <span class="dzbt">(${esc(lk(v))})</span></div>`:`<label class="chk${sub?' dzsub':''}"><input type="checkbox" data-dzv="${v}"${S.has(v)?' checked':''}${v==='r'&&!S.has('a')?' disabled':''}> ${l}${names(v)}</label>`;
  const editSel=(has('c')&&(!any||ti.edit))?`<label class="chk dzsub">تعديل سجل قائم: <select data-dze${S.has('c')?'':' disabled'}><option value="all"${eo==='all'?' selected':''}>أي سجل</option><option value="own"${eo==='own'?' selected':''}>ما أدخلته أنا فقط</option><option value="none"${eo==='none'?' selected':''}>ممنوع</option></select></label>`:'';
  return `<details class="dzs" data-p="v"><summary>${svg('check',16)} أفعال الشاشة: ${esc(ct[1])}</summary><div>`
    +row('v','عرض')+(has('c')?row('c','إنشاء/تعديل')+editSel:'')+(has('a')?row('a','اعتماد/ترحيل'):'')+(has('r')?row('r','رفض/إرجاع',1):'')+(has('d')?row('d','حذف/إلغاء/عكس'):'')+(has('x')?row('x','تقارير'):'')
    +`<div class="mu">يفرضها الخادم على كل إجراءات هذه الشاشة وتختفي أزرارها تلقائيًا لأصحاب الدور (تظهر هنا باهتة بإطار منقّط). «رفض» يتبع «اعتماد/ترحيل». «ما أدخلته أنا فقط»: يعدّل المستخدم السجلات التي سجّلها هو فقط.</div></div></details>`};
const colCells=(x)=>{const t=x.table;return [...t.rows].map(r=>r.cells.length===t.tHead.rows[0].cells.length?r.cells[x.idx]:null).filter(Boolean)};
/* مربع الزر يوضع بجانبه لا بداخله: فيعمل مع الأزرار المعطّلة وحين يتغير نص الزر، ويظهر بجانب الزر في كل الصفوف */
const lockEl=(t,c)=>{const i=document.createElement('span');i.className='dz dzl '+(c||'');i.title=t;i.innerHTML=svg('lock',13);return i};
const putCb=(el,cb)=>{const p=el.parentElement;if(!p||/^(TR|TBODY|TABLE|THEAD|UL|OL)$/.test(p.tagName)||/^(TR|TD|TH)$/.test(el.tagName))el.prepend(cb);else el.before(cb)};
const decorate=(root,isDlg)=>{
  if(!DES)return;
  items(root,isDlg).forEach(x=>{
    if(x.el.dataset.dzk)return;x.el.dataset.dzk=x.key;
    if(x.kind==='c')colCells(x).forEach(c=>{c.dataset.dzk=x.key});
    if(x.kind==='a'){
      const w=wfLock(x.el.dataset.a);
      if(w){x.el.classList.toggle('dzoff',!w.on);putCb(x.el,lockEl(w.t,w.on?'on':''));return}
      if(lvLocked(x.el)){x.el.classList.add('dzoff');putCb(x.el,lockEl('مستوى الدور «'+lvName(x.el)+'» لا يملك هذا الزر، فلا يظهر لأصحابه. غيّر المستوى من «المديولات ومستواها»'));return}
      putCb(x.el,mk(x.key,isOn(x.key),'إظهار هذا الزر/الخيار'));return}
    const cb=mk(x.key,isOn(x.key),{c:'إظهار هذا العمود',k:'إظهار هذا الكارت',f:'إظهار هذا الحقل في النموذج'}[x.kind]);
    if(x.kind==='k'){x.el.style.position='relative';cb.classList.add('dzc');x.el.prepend(cb)}else if(x.kind==='f'){const l=x.el.querySelector('label');(l||x.el).prepend(cb)}else x.el.prepend(cb);
  });
  document.querySelectorAll('[data-dzk]').forEach(e=>{const k=e.dataset.dzk;if(!k.startsWith('m:')&&!k.startsWith('t:')&&!(e.previousElementSibling&&e.previousElementSibling.classList.contains('dzl')))e.classList.toggle('dzoff',!isOn(k))});
};
const undeco=()=>{document.querySelectorAll('input.dz,.dzl').forEach(x=>x.remove());document.querySelectorAll('[data-dzk],[data-dzn]').forEach(x=>{delete x.dataset.dzk;delete x.dataset.dzn;x.classList.remove('dzoff')});document.querySelectorAll('.dzblk').forEach(x=>x.classList.remove('dzblk'))};
const redeco=()=>{undeco();const v=document.getElementById('v'),m=document.getElementById('mb');if(v)decorate(v,false);if(m)decorate(m,true);decorateNav()};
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
  <button class="b o" data-a="dzmx">${svg('list',16)} جدول الصلاحيات</button><span class="dzn">مقيّد: ${n}</span><button class="b g" data-a="dzsave">حفظ التصميم</button><button class="b o" data-a="dzcancel">إلغاء</button>`;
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
  else if(t.dataset.dzm){const k=t.dataset.dzm;DES.modR[k]=t.value;document.querySelectorAll('input.dz[data-dk="m:'+k+'"]').forEach(x=>{x.checked=modOn(k)});document.querySelectorAll('[data-dzk="m:'+k+'"]').forEach(x=>x.classList.toggle('dzoff',!modOn(k)));redeco();bar()}
  else if(t.dataset.dzv){const ct=curTab();if(!ct)return;const k=ct[0],S=getVB(k),v=t.dataset.dzv;setVb(k,v,t.checked);
    document.querySelectorAll('input.dz[data-dk="t:'+k+'"]').forEach(x=>{x.checked=S.has('v')});document.querySelectorAll('[data-dzk="t:'+k+'"]').forEach(x=>x.classList.toggle('dzoff',!S.has('v')));bar()}
  else if(t.dataset.dze!==undefined){const ct=curTab();if(!ct)return;DES.eo[ct[0]]=t.value;bar()}});

// منع العمليات الفعلية في وضع التصميم (القراءة فقط)
{const o=window.api;window.api=function(a){if(DES&&!readOnly(a)){toast('وضع التصميم: العمليات الفعلية معطّلة',1);return Promise.reject(new Error('وضع التصميم: العمليات الفعلية معطّلة'))}return o.apply(this,arguments)}}

A.dzgo=(i,q)=>{const p=(D.profiles||[]).find(x=>x.id==i);if(!p)return;
  DES={id:p.id,p,name:p.name,hide:new Set((p.ui&&p.ui.hide)||[]),sens:new Set((p.ui&&p.ui.sens)||[]),vb:{},eo:{},modR:{}};
  Object.keys(MODN).forEach(k=>{DES.modR[k]=(p.mods&&p.mods[k])||'none'});
  document.body.classList.add('dzmode');try{dlg.close()}catch(e){}
  UX.home=true;render();bar();if(!q)toast('وضع التصميم: علّم على ما يظهر لأصحاب الدور «'+p.name+'»')};
A.dzcancel=async ()=>{if(!DES)return;if(!await ask('إلغاء التصميم بدون حفظ؟'))return;if(MXD){const d=MXD;MXD=null;d.close()}exit()};
const exit=()=>{DES=null;document.body.classList.remove('dzmode');undeco();bar();UX.home=true;render()};
A.dzsave=async()=>{if(!DES)return;const d=DES,p=d.p,mods={};
  Object.keys(MODN).forEach(k=>{mods[k]=modOn(k)?d.modR[k]:'none'});
  const {tabs,deny}=compile(),ui={hide:[...d.hide],sens:[...d.sens],denyApi:denyApis()};
  DES=null;document.body.classList.remove('dzmode');
  try{await run('saveProfile',{id:p.id,name:p.name,desc:p.desc==='auto'?'':p.desc,active:p.active,mods,tabs,deny,limits:p.limits||{},scope:p.scope||{},ui},'تم حفظ صلاحيات الدور «'+p.name+'»')}catch(e){toast(e.message,1)}
  undeco();bar();render()};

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
#dzbar .dzlk{color:#6b6b6b;margin:4px 0;display:flex;align-items:center;gap:5px;flex-wrap:wrap}
input.dz{flex:none!important;width:18px!important;height:18px!important;min-width:0!important;min-height:0!important;padding:0!important}
.dzl{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:6px;background:var(--wnb);color:var(--wn);margin:0 3px;vertical-align:middle;cursor:help}.dzl.on{background:var(--okb);color:var(--ok)}
dialog.sht.mxd{width:min(1180px,calc(100vw - 28px));max-height:92dvh}.mxi{margin:0 0 10px;line-height:1.8}.mxi .ic{vertical-align:-2px}
.mxm{border:1px solid var(--l);border-radius:14px;margin-bottom:10px;background:var(--c);overflow:hidden}.mxm summary{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:10px 14px;cursor:pointer;list-style:none}.mxm summary::-webkit-details-marker{display:none}.mxm summary select{min-width:190px;width:auto}.mxm.off{background:var(--s)}
.mxt{display:flex;gap:8px;align-items:center;min-width:150px}.mxq{display:flex;gap:6px;margin-inline-start:auto;flex-wrap:wrap}.mxs{overflow-x:auto;border-top:1px solid var(--l)}
.mxs table{width:100%;border-collapse:collapse;font-size:13.5px}.mxs th{font-weight:600;color:var(--m);font-size:12.5px;padding:9px 8px;text-align:center;white-space:nowrap}.mxs th:first-child,.mxs td:first-child{text-align:start;padding-inline-start:16px}.mxs td{padding:7px 8px;text-align:center;border-top:1px solid var(--l)}.mxs tr.off td:first-child{color:var(--m);text-decoration:line-through}
.mxs input[type=checkbox]{width:19px;height:19px;margin:0}.mxs select{width:auto;min-width:104px;padding:4px 8px;min-height:32px}.mxn{color:var(--l2)}.mxl{color:var(--m);display:inline-grid;place-items:center;vertical-align:middle;height:19px;cursor:help}.mxs td{vertical-align:middle}
.mxw{border:0;border-radius:8px;padding:3px 9px;font:500 12px var(--fb);background:var(--s);color:var(--m);cursor:pointer;margin-inline-start:4px}.mxw.on{background:var(--okb);color:var(--ok)}
#dzbar .dzsub{margin-inline-start:22px}#dzbar .dzbt{color:#6b6b6b;font-size:11px}#dzbar .dzs select{min-width:0;padding:2px 6px}
td.dzoff,th.dzoff{background:repeating-linear-gradient(45deg,transparent 0 6px,rgba(179,38,30,.07) 6px 12px)}
`;document.head.appendChild(st);
})();
