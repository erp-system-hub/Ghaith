/* =====================================================================
   طبقة تجربة الاستخدام (على نمط تطبيقات ERP الحديثة): شاشة التطبيقات، مسار التنقل، القوائم القابلة للترتيب،
   عرض البطاقات (Kanban)، شريط الحالة، سجل النقاش (Chatter) على السجلات، لوحة الأوامر (Ctrl+K)
   لا تغيّر البيانات ولا الصلاحيات — طبقة عرض فقط فوق الشاشات الموجودة
   ===================================================================== */
(()=>{
const UX={home:(()=>{try{return localStorage.getItem('gh_home')!=='0'}catch(e){return true}})(),kb:{}};
window.UX=UX;
const P={
ap:'<path d="M5 12.5l4.5 4.5L19 7"/><rect x="3" y="3" width="18" height="18" rx="3"/>',
proc:'<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.5 12h11l2-8H6"/>',
sal:'<path d="M20.6 13.4l-7.2 7.2a2 2 0 01-2.8 0L3 13V3h10l7.6 7.6a2 2 0 010 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
inv:'<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
acc:'<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 11h2M14 11h2M8 15h2M14 15h2M8 19h2M14 19h2"/>',
don:'<path d="M12 21s-8-5.2-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 10c0 5.8-8 11-8 11z"/>',
hr:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.6 3-6 7-6s7 2.4 7 6"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14c3 0 5 1.8 5 4.5"/>',
mfg:'<path d="M3 21V10l6 4V10l6 4V6h3v15z"/><path d="M3 21h18"/>',
bud:'<path d="M3 3v18h18"/><rect x="7" y="12" width="3" height="6"/><rect x="12" y="8" width="3" height="10"/><rect x="17" y="5" width="3" height="13"/>',
imp:'<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 19h16"/>',
ben:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/><path d="M5.6 5.6l3.9 3.9M14.5 14.5l3.9 3.9M18.4 5.6l-3.9 3.9M9.5 14.5l-3.9 3.9"/>',
adm:'<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
home:'<path d="M3 11.5L12 4l9 7.5"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-5h4v5"/>',
bell:'<path d="M6 8a6 6 0 0112 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 004 0"/>',
search:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
chev:'<path d="M15 6l-6 6 6 6"/>',
list:'<path d="M4 6h16M4 12h16M4 18h16"/>',
grid:'<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
chat:'<path d="M21 12a8 8 0 01-11.5 7.2L4 20l1-4.5A8 8 0 1121 12z"/>',
warn:'<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h0"/>',
ok:'<path d="M5 12.5l4.5 4.5L19 7"/>',
x:'<path d="M6 6l12 12M18 6L6 18"/>',
star:'<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2L3 9.6l6.2-.9z"/>',
check:'<path d="M5 12.5l4.5 4.5L19 7"/>',
lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
palette:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M9 9v12"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
hg:'<path d="M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9"/>',
user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.5-6.5 8-6.5s8 2.5 8 6.5"/>',
undo:'<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>',
ref:'<path d="M20 11a8 8 0 10-2.3 6.3"/><path d="M20 4v7h-7"/>',
xls:'<path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z"/><path d="M14 3v6h6M9 13l5 5M14 13l-5 5"/>',
plus:'<path d="M12 5v14M5 12h14"/>',truck:'<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
cal:'<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',tag:'<path d="M20.6 13.4l-7.2 7.2a2 2 0 01-2.8 0L3 13V3h10l7.6 7.6a2 2 0 010 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
shield:'<path d="M12 3l8 3v6c0 5-3.4 8-8 9-4.6-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',print:'<path d="M7 8V3h10v5M7 17H4v-7h16v7h-3"/><rect x="7" y="14" width="10" height="7"/>',num:'<path d="M9 4L7 20M17 4l-2 16M4 9h17M3 15h17"/>',
db:'<ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',pulse:'<path d="M3 12h4l3 8 4-16 3 8h4"/>',bld:'<path d="M4 21V5l8-3 8 3v16M9 21v-5h6v5M8 8h2M14 8h2M8 12h2M14 12h2"/>',folder:'<path d="M3 6a2 2 0 012-2h5l2 3h7a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>',
gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>'};
const svg=(k,n=20)=>`<svg class="ic" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[k]||P.grid}</svg>`;
window.svg=svg;

const modTitle=k=>MODS[k]?MODS[k].title:'';
const navOf=k=>{const keep=mod;try{return MODS[k].nav().filter(n=>tl(n[0])!=='x')}finally{}};
const pending=k=>{try{
  if(k==='ap')return (D.ap&&D.ap.n)||0;
  if(k==='proc'&&['admin','approver'].includes(D.user.role))return D.pr.filter(p=>p.st==='جديد'&&wfOk('PR',p.id,true)).length;
  if(k==='acc'&&D.acc&&D.acc.je)return D.acc.je.filter(j=>j.st==='مسودة'&&wfOk('JE',j.id,true)).length+((D.cus&&D.cus.reqs)||[]).filter(r=>r.can).length;
  if(k==='hr'&&D.hr)return D.hr.leaves.filter(l=>l.st==='معلقة'&&wfOk('LV',l.id,true)).length;
  if(k==='don'&&D.don&&D.don.donations)return D.don.donations.filter(x=>x.st==='مسودة'&&wfOk('DON',x.id,true)).length;
  if(k==='mfg'&&D.mfg&&D.mfg.orders&&['admin','manager'].includes(D.mfg.role))return D.mfg.orders.filter(x=>x.st==='مسودة'&&wfOk('MO',x.id,true)).length;
  if(k==='bud'&&D.bud)return (D.bud.pend||0)+(D.bud.revPend||0);
}catch(e){}return 0};

/* ---------- الرئيسية: تُبنى في mod-app.js (window.homeView) ---------- */
A.home=()=>{const w=UX.home;UX.home=true;render();if(!w)window.scrollTo(0,0)};
UX.pending=k=>pending(k);UX.title=k=>modTitle(k);
const launcher=()=>window.homeView?homeView():'';

{const o=A.mod;A.mod=k=>{const r=sbS()==='r',in_=LB&&LB.el.closest&&LB.el.closest('#side');if(!r&&!UX.home&&k===mod&&view)UX.fold=!UX.fold;else UX.fold=false;UX.home=false;if(r&&in_)mOpen=!(mOpen&&k===mod);o(k)}}
{const o=A.go;A.go=i=>{UX.home=false;UX.fold=false;o(i)}}

/* ---------- تغليف render ---------- */
/* المسار فوق الشاشة: شريط ثابت خارج محتوى الشاشة (mod-path.js) فلا يضيع مهما أعادت الشاشة رسم نفسها */
UX.bc=()=>{if(window.PTH)PTH.paint()};
/* عمود تسلسل «م»: يُضاف تلقائيًا لكل جدول قائمة. الترقيم بعدّاد CSS فيتحدّث وحده مع البحث والفرز */
const SEQ_SKIP=['#','م','الصف','التسلسل','مسلسل','ت'];
const addSeq=t=>{
  if(!t.tHead||!t.tBodies[0]||t.dataset.noseq!==undefined)return;
  const hr=t.tHead.rows[0],n0=hr.cells.length;if(!n0||SEQ_SKIP.includes(hr.cells[0].textContent.trim()))return;
  const rows=[...t.tBodies[0].rows];
  if(!rows.some(r=>r.cells.length===n0&&!r.classList.contains('tot')))return;
  const th=document.createElement('th');th.className='sq';th.textContent='م';hr.insertBefore(th,hr.cells[0]);
  rows.forEach(r=>{
    if(r.cells.length===n0){const td=document.createElement('td');td.className=r.classList.contains('tot')?'sqx':'sq';r.insertBefore(td,r.cells[0])}
    else if(r.cells.length===1&&r.cells[0].colSpan>1)r.cells[0].colSpan+=1;
  });
};
/* ---------- نافذة العمود ----------
   الضغط على رأس أي عمود في أي جدول (الشاشات، التقارير، جداول النوافذ) يفتح نافذة صغيرة فوقه: ترتيب العمود أو البحث داخله، ثم «تأكيد».
   • يمكن البحث في أكثر من عمود معًا، ويعمل ذلك مع البحث العام وفلتر الفترة. الصف المستبعد: tr[data-cf]
   • صفوف الإجمالي ورصيد أول المدة ثابتة مكانها في الترتيب، وتختفي أثناء البحث لأنها تخص الجدول كاملًا
   • جداول الإدخال (بنود تُكتب) وجدول الصلاحيات والحضور: بلا نافذة
   • جدول بياناته أكبر من المعروض (المتبرعون): يسجّل COL.ext فيُطبَّق البحث والترتيب على كل البيانات لا على الصفحة */
const COL=window.COL=(()=>{
const lat=s=>String(s==null?'':s).replace(/[\u200e\u200f\u061c\u202a-\u202e\u2066-\u2069]/g,'').replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).replace(/[۰-۹]/g,d=>d.charCodeAt(0)-1776).replace(/٫/g,'.').replace(/٬/g,',').replace(/\u2212/g,'-');
const cln=s=>lat(s).replace(/[⇅▲▼↕]/g,'').replace(/\s+/g,' ').trim(),hT=h=>cln(h.textContent);
const CTL='input:not([type=hidden]):not([type=checkbox]):not([type=radio]),select,textarea';
const NOH=/^(م|#|ت|مسلسل|التسلسل|إجراء|إجراءات|الإجراءات)$/;
/* نص الخلية كما يراه المستخدم، والقيمة الأساسية فيها للترتيب (بلا السطر الفرعي الصغير) */
const txt=c=>{if(!c)return '';const e=c.querySelector(CTL);if(!e)return c.textContent;return e.tagName==='SELECT'?((e.selectedOptions[0]||{}).textContent||''):e.type==='date'?e.value.replace(/^(\d{4})-(\d\d)-(\d\d)$/,'$3/$2/$1'):e.value};
const main=c=>{if(!c)return '';if(c.querySelector(CTL)||!c.querySelector('small,.mu,.sub'))return cln(txt(c));let s='';c.childNodes.forEach(n=>{if(n.nodeType===3||(n.nodeType===1&&!n.matches('small,.mu,.sub')))s+=' '+n.textContent});return cln(s)||cln(c.textContent)};
const blank=s=>/^[—–\-.\s]*$/.test(s);
const nOf=s=>{s=lat(s).replace(/,/g,'').replace(/\s+/g,' ').trim();let m=s.match(/^\((\d+(?:\.\d+)?)\)$/);if(m)return -m[1];m=s.match(/^([+-]?\d+(?:\.\d+)?)\s*(?:%|[^\d\-\/:]{1,16})?$/);return m?+m[1]:NaN};
const dOf=s=>{s=lat(s).trim();let m=s.match(/^(\d{4})-(\d{1,2})$/);if(!m&&(m=s.match(/^(\d{1,2})\/(\d{4})$/)))m=[0,m[2],m[1]];if(m)return m[1]+'-'+m[2].padStart(2,'0');if(!/^\D{0,12}\d{1,4}[-\/]\d{1,2}[-\/]\d{1,4}/.test(s))return '';
  const d=dIso(s);if(!d)return '';const h=s.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(ص|م|am|pm)?/i);if(!h)return d;let H=+h[1];if(h[4]){H%=12;if(/^(م|pm)$/i.test(h[4]))H+=12}return d+' '+String(H).padStart(2,'0')+':'+h[2]+':'+(h[3]||'00')};
/* مقارنة حسب نوع العمود نفسه: تواريخ أو أرقام أو نص. الفارغ آخر القائمة في الاتجاهين */
const cmpOf=(V,asc)=>{const nb=V.filter(x=>!blank(x)),n=nb.length||1,g=asc?1:-1;let K=x=>x,C=new Intl.Collator('ar',{numeric:true}).compare;
  if(nb.filter(x=>dOf(x)).length/n>=.8){K=dOf;C=(a,b)=>a<b?-1:a>b?1:0}else if(nb.filter(x=>!isNaN(nOf(x))).length/n>=.9){K=x=>{const v=nOf(x);return isNaN(v)?'':v};C=(a,b)=>a-b}
  const M=new Map();V.forEach(x=>{if(!M.has(x))M.set(x,blank(x)?'':K(x))});
  return(a,b)=>{const x=M.get(a),y=M.get(b);return x===''||y===''?(x===y?0:x===''?1:-1):g*C(x,y)}};
/* البحث: بجزء من الكلمة، ويقبل الأرقام العربية، والمبلغ بفاصلة الآلاف أو بدونها، والتاريخ بأصفار أو بدونها */
const dz=s=>s.replace(/(^|[\s\/\-])0+(?=\d)/g,'$1');
const hit=q=>{const a=nz(lat(q)),m=/^[+-]?[\d,.]+%?$/.test(a)?a.replace(/,/g,''):'',d=/\d[\/\-]|[\/\-]\d/.test(a)?dz(a):'';
  return s=>{const x=nz(lat(s));return x.includes(a)||(m&&x.replace(/,/g,'').includes(m))||(d&&dz(x).includes(d))}};

/* ---- الجدول ---- */
const hs=t=>[...t.tHead.rows[0].cells];
const entry=t=>(t.id||!t.closest('#v'))&&!!t.querySelector(['input:not([type=hidden]):not([type=checkbox]):not([type=radio])','select','textarea'].map(x=>'tbody '+x).join(','));
const okT=t=>!!(t.tHead&&t.tBodies[0]&&t.tHead.rows.length===1&&t.dataset.plain===undefined&&!t.closest('.pm,.gtt,.atg,.lnt,#ps')&&!entry(t));
const okH=h=>{const s=hT(h);return s&&!NOH.test(s)&&h.colSpan===1&&!h.classList.contains('sq')&&!h.querySelector('input,select,button')};
const st=t=>t._col||(t._col={s:null,f:{}}),act=t=>!!t._col&&(!!t._col.s||Object.keys(t._col.f).length>0);
const bind=t=>{const ok=okT(t);if(t._cb===ok)return;t._cb=ok;t._at=here();hs2(t).forEach(h=>{const y=ok&&okH(h);h.classList.toggle('sr',!!y);y?h.setAttribute('aria-haspopup','dialog'):h.removeAttribute('aria-haspopup')});if(t._lv===2&&window.fitBar)fitBar(t)};
const here=()=>mod+'/'+view,hs2=t=>t.tHead&&t.tHead.rows[0]?hs(t):[];
/* نوع كل صف وترتيبه الأصلي: d بيانات · t إجمالي أو رصيد ثابت · g عنوان مجموعة */
const TOT=/^(ال)?(إجمالي|اجمالي|إجماليات|مجموع)( العام| الكلي)?$/,OPB=/^(ال)?رصيد (أول|البداية|الافتتاحي|افتتاحي|السابق|سابق|ما قبل)/,CLB=/^رصيد (آخر|نهاية)/;
const mark=t=>{const R=[...t.tBodies[0].rows];if(R.every(r=>r._o!==undefined))return R;let n=hs(t).length;if(!R.some(r=>r.cells.length===n)){const m=Math.max(0,...new Set(R.map(r=>r.cells.length)));if(m>1)n=m}
  if(R.every(r=>r._o===undefined))t._on=0;const has=(r,x)=>[...r.cells].some(c=>x.test(cln(c.textContent)));
  R.forEach((r,i)=>{if(r._o!==undefined)return;r._o=t._on++;r._k=r.classList.contains('tot')?'t':r.cells.length!==n||(n>1&&[...r.cells].some(c=>c.colSpan>1))?'g':(i===0&&has(r,OPB)&&!dIso(r.textContent))||(i===R.length-1&&i>0&&(has(r,TOT)||has(r,CLB)))?'t':'d'});return R};
const order=t=>{const c=st(t),L=mark(t),R=L.slice().sort((a,b)=>a._o-b._o);let out=R;
  if(c.s){const [ci,asc]=c.s,V=new Map();R.forEach(r=>{if(r._k==='d')V.set(r,main(r.cells[ci]))});const C=cmpOf([...V.values()],asc);out=[];let g=[];
    const fl=()=>{g.sort((a,b)=>C(V.get(a),V.get(b)));g.forEach(r=>out.push(r));g=[]};R.forEach(r=>{if(r._k==='d')g.push(r);else{fl();out.push(r)}});fl()}
  if(out.some((r,i)=>r!==L[i])){const f=document.createDocumentFragment();out.forEach(r=>f.append(r));t.tBodies[0].append(f)}return out};
const filt=(t,R)=>{const F=Object.entries(st(t).f).map(([i,q])=>[+i,hit(q)]),on=F.length&&R.some(r=>r._k==='d');let v=false,g=false;
  for(let i=R.length-1;i>=0;i--){const r=R[i];let off=false;if(on){if(r._k==='d'){if(g){v=false;g=false}off=!F.every(([ci,m])=>m(txt(r.cells[ci])));if(!off)v=true}else if(r._k==='t')off=true;else{off=!v;g=true}}
    if(off!==(r.dataset.cf==='1')){if(off)r.dataset.cf='1';else delete r.dataset.cf}}};
const lzN=t=>t.dataset.lz&&LZ.get(t.dataset.lz)?LZ.get(t.dataset.lz).length:0;
/* سطر العدد تحت الجدول: «5 من 120 سجل» وبجانبه أعمدة البحث المفعّلة، والضغط على أيٍّ منها يلغيه */
const count=t=>{if(!t.tBodies[0]||!t.parentElement)return;let l=t.nextElementSibling;if(l&&l.classList.contains('kb'))l=l.nextElementSibling;if(l&&!l.classList.contains('lst'))l=null;
  const c=st(t),H=hs2(t),F=Object.keys(c.f).filter(i=>H[i]);if(l&&!t.dataset.lz){const m=l.querySelector('[data-more]');if(m)m.remove()}if(!l){if(!F.length)return;l=document.createElement('div');l.className='lst';l._own=1;l.innerHTML='<span></span>';t.after(l)}
  if(l._own&&!F.length){l.remove();return}
  const s=l.querySelector('span');if(t._ext){s.textContent='بحث في الأعمدة:'}else{const R=[...t.tBodies[0].rows].filter(r=>!r.classList.contains('tot')&&r.cells.length>1&&r._k!=='t'),v=R.filter(r=>!r.hidden&&!r.dataset.dr&&!r.dataset.cf).length+lzN(t),n=R.length+lzN(t);s.textContent=(v===n?n:v+' من '+n)+' سجل'}
  let b=l.querySelector('.cfs');if(!F.length){if(b)b.remove();return}if(!b){b=document.createElement('div');b.className='cfs';s.after(b)}b._t=t;
  b.innerHTML=F.map(i=>`<button type="button" data-cfx="${i}" title="إلغاء البحث في هذا العمود">${esc(hT(H[i]))}: <b>${esc(c.f[i])}</b><i>×</i></button>`).join('')};
const paint=t=>{const c=st(t);hs2(t).forEach((h,i)=>{const s=c.s&&c.s[0]===i;h.classList.toggle('asc',!!s&&c.s[1]);h.classList.toggle('dsc',!!s&&!c.s[1]);h.classList.toggle('cf',!!c.f[i]);if(s)h.setAttribute('aria-sort',c.s[1]?'ascending':'descending');else h.removeAttribute('aria-sort')});
  const b=t.previousElementSibling;if(b&&b.classList.contains('srb')){const e=b.querySelector('select');if(e)e.value=c.s?String(c.s[0]):'';const q=b.querySelector('[data-q]'),n=Object.keys(c.f).length;if(q){q.textContent='بحث في عمود'+(n?' ('+n+')':'');q.classList.toggle('o',!n)}}count(t)};
const apply=t=>{if(t._ext){t._ext(names(t));paint(t);return}if(act(t))tblAll(t);filt(t,order(t));paint(t);t.dispatchEvent(new CustomEvent('colchange',{bubbles:true}))};
const set=(t,ci,o)=>{const c=st(t);if(o.s!==undefined)c.s=o.s===null?(c.s&&c.s[0]===ci?null:c.s):[ci,o.s];if(o.q!==undefined){const q=String(o.q).trim();if(q)c.f[ci]=q;else delete c.f[ci]}apply(t)};
/* الحالة بأسماء الأعمدة: تُحفظ وتُعاد بعد إعادة رسم الشاشة */
const nm=t=>{const N={};return hs2(t).map(h=>{const s=hT(h);N[s]=(N[s]||0)+1;return N[s]>1?s+'#'+N[s]:s})};
const names=t=>{const c=st(t),N=nm(t);return{s:c.s?[N[c.s[0]],c.s[1]]:null,f:Object.fromEntries(Object.entries(c.f).map(([i,q])=>[N[i],q]))}};
const load=(t,p)=>{const N=nm(t),c=st(t);c.s=null;c.f={};if(p.s&&N.includes(p.s[0]))c.s=[N.indexOf(p.s[0]),p.s[1]];Object.entries(p.f||{}).forEach(([k,q])=>{if(N.includes(k))c.f[N.indexOf(k)]=q})};
const sig=t=>nm(t).filter(x=>x&&x!=='م').join('|');
const snap=t=>act(t)?{...names(t),k:sig(t)}:null,back=(t,p)=>{if(!p||t._ext||!t.tBodies[0]||!hs2(t).length)return;load(t,p);if(act(t))apply(t)};
/* بعد إعادة رسم الشاشة: الجدول نفسه إن وُجد، وإلا فهو جدول تجلب الشاشة بياناته بعد الرسم فتنتظره الحالة حتى يظهر (PD) */
let PD=[],RN=0;const again=(p,i)=>{const T=[...document.querySelectorAll('#v table')].filter(t=>t.tHead),x=document.querySelectorAll('#v table')[i],N=x&&x.tHead?nm(x):[],L=Object.keys(p.f).concat(p.s?[p.s[0]]:[]);
  const t=x&&x.tHead&&sig(x)===p.k?x:T.find(t=>sig(t)===p.k&&!act(t))||(L.every(k=>N.includes(k))?x:null);if(t)back(t,p);else hold(here(),p)};
const hold=(at,p)=>{PD=PD.filter(q=>q.p.k!==p.k||q.at!==at).slice(-9).concat({at,p,tm:Date.now()})};
/* جدول أعادت الشاشة جلبه من تلقاء نفسها: يُحفظ ما كان عليه. أما «عرض» تقرير جديد فيبدأ بلا بحث ولا ترتيب */
const gone=n=>{if(n.nodeType!==1||Date.now()-RN<15000)return;(n.tagName==='TABLE'?[n]:n.querySelectorAll?[...n.querySelectorAll('table')]:[]).forEach(t=>{if(act(t)&&!t._ext&&!t.isConnected&&t._at)hold(t._at,snap(t))})};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#v button');if(b&&!b.closest('table')&&/^عرض/.test(b.textContent.trim())&&b.dataset.more===undefined)RN=Date.now();else if(b)RN=0},true);
const pend=t=>{if(RN){RN=0;return}if(!PD.length)return;const k=sig(t),q=PD.find(q=>q.at===here()&&q.p.k===k&&Date.now()-q.tm<20000);if(q){PD=PD.filter(x=>x!==q);back(t,q.p)}};
const ext=(t,fn,p)=>{t._ext=fn;load(t,p);paint(t)};

/* ---- النافذة ---- */
let P=null,shut=null;
const close=()=>{if(!P)return;const d=P.d;P=null;d.remove()};
const place=()=>{if(!P)return;const a=P.a,r=a.isConnected&&a.getClientRects().length?a.getBoundingClientRect():null,vh=(window.visualViewport||{height:innerHeight}).height;if(!r||r.bottom<0||r.top>innerHeight){close();return}
  const d=P.d,w=d.offsetWidth,h=d.offsetHeight,cx=r.left+r.width/2,up=r.top-h-11>=6,x=Math.max(8,Math.min(innerWidth-w-8,cx-w/2)),y=up?r.top-h-11:Math.max(6,Math.min(r.bottom+11,vh-h-8));
  d.style.left=x+'px';d.style.top=y+'px';d.classList.toggle('dn',!up);d.style.setProperty('--ax',Math.max(20,Math.min(w-20,cx-x))+'px')};
const ok=()=>{if(!P)return;const {t,ci,d}=P,r=d.querySelector('input[type=radio]:checked'),q=d.querySelector('.cfq').value;close();set(t,ci,{s:r?r.value==='1':undefined,q})};
const open=(h,a)=>{const t=h.closest('table'),ci=h.cellIndex;close();if(!okT(t))return;const c=st(t),s=c.s&&c.s[0]===ci?c.s[1]:null,q=c.f[ci]||'',n=hT(h),d=document.createElement('div');
  d.className='cfp';d.dataset.flt='1';d.setAttribute('role','dialog');d.setAttribute('aria-label','ترتيب وبحث: '+n);
  d.innerHTML=`<div class="cfh"><b>${esc(n)}</b>${s!==null||q?'<button type="button" data-cfb="z" title="إلغاء الترتيب والبحث في هذا العمود">مسح</button>':''}</div>`
    +`<label><input type="radio" name="_cfs" value="1"${s===true?' checked':''}><span>↑ ترتيب من الأصغر إلى الأكبر</span></label><label><input type="radio" name="_cfs" value="0"${s===false?' checked':''}><span>↓ ترتيب من الأكبر إلى الأصغر</span></label>`
    +`<input type="text" class="cfq" value="${esc(q)}" placeholder="بحث بجزء من الكلمة في هذا العمود" aria-label="بحث في عمود ${esc(n)}" autocomplete="off" enterkeyhint="search"><div class="cfa"><button type="button" data-cfb="y">تأكيد</button><button type="button" data-cfb="n">إلغاء</button></div>`;
  ['input','change'].forEach(e=>d.addEventListener(e,x=>x.stopPropagation()));
  d.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('[data-cfb]');if(!b)return;const k=b.dataset.cfb;if(k==='y')ok();else{close();if(k==='z')set(t,ci,{s:null,q:''})}});
  (t.closest('dialog[open]')||document.body).append(d);P={d,t,h,ci,a:a||h};place();
  if(!(window.TCH&&TCH())){const i=d.querySelector('.cfq');i.focus({preventScroll:true});i.select()}};
document.addEventListener('pointerdown',e=>{shut=null;if(P&&!P.d.contains(e.target)){if(P.h.contains(e.target))shut=P.h;close()}},true);
document.addEventListener('keydown',e=>{if(!P)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close()}else if(e.key==='Enter'&&P.d.contains(e.target)&&e.target.tagName!=='BUTTON'){e.preventDefault();e.stopImmediatePropagation();ok()}
  else if(e.key==='Tab'&&P.d.contains(e.target)){const L=[...P.d.querySelectorAll('input,button')],i=L.indexOf(e.target);if(e.shiftKey?i===0:i===L.length-1){e.preventDefault();L[e.shiftKey?L.length-1:0].focus()}}},true);
{let q=0;const mv=()=>{if(P&&!q)q=requestAnimationFrame(()=>{q=0;place()})};addEventListener('scroll',mv,true);addEventListener('resize',mv);if(window.visualViewport)visualViewport.addEventListener('resize',mv);document.addEventListener('close',mv,true)}
document.addEventListener('click',e=>{const x=e.target;if(!x||!x.closest)return;const b=x.closest('[data-cfx]');if(b){const t=b.parentElement._t;if(t)set(t,+b.dataset.cfx,{q:''});return}
  const h=x.closest('th.sr');if(!h||x.closest('a,button,input,select'))return;if(shut===h){shut=null;return}open(h)});

/* الجداول التي تُرسم بعد الشاشة (تقارير، نوافذ) تُجهَّز فور ظهورها، والصفوف التي يُعاد ملؤها يُعاد عليها ترتيب العمود وبحثه */
const late=()=>{if(!D.user)return;if(P&&!P.h.isConnected)close();document.querySelectorAll('#v table,dialog[open] table').forEach(t=>{if(!t.tHead||t.closest('#ps'))return;
  if(!t.dataset.ux){t.dataset.ux=1;if(t.dataset.lz&&!(t.nextElementSibling&&t.nextElementSibling.classList.contains('lst')))t.insertAdjacentHTML('afterend','<div class="lst"><span>'+(t.tBodies[0].rows.length+lzN(t)-((LZ.get(t.dataset.lz)||[]).slice(-1)[0]||[]).some(c=>TOT.test(cln(String(c).replace(/<[^>]+>/g,'')))))+' سجل</span><button type="button" class="b s o" data-more>عرض المزيد</button></div>')}
  if(t._cb===undefined||t.id||!t.closest('#v')){const n=t._cb===undefined;bind(t);if(n&&t.closest('#v'))pend(t)}if(!t._ext&&act(t)&&t.tBodies[0]&&[...t.tBodies[0].rows].some(r=>r._o===undefined))apply(t)})};
{let q=0;new MutationObserver(ms=>{ms.forEach(m=>m.removedNodes.forEach(gone));if(!q)q=requestAnimationFrame(()=>{q=0;try{late()}catch(e){console.error(e)}})}).observe(document.body,{childList:true,subtree:true})}
return{bind,set,snap,again,ext,count,open,txt:hT,hit,cmp:cmpOf,has:act,on:r=>!r.hidden&&!r.dataset.dr&&!r.dataset.cf,busy:()=>!!P}})();
const sortable=root=>{root.querySelectorAll('table').forEach(t=>{
  if(t.dataset.ux||t.closest('.pm,.gtt')||t.dataset.plain!==undefined||(t.id&&t.querySelector('tbody input,tbody select')))return;t.dataset.ux=1;addSeq(t);COL.bind(t);
  const th=[...t.tHead?t.tHead.rows[0].cells:[]];
  const n=(t.tBodies[0]?[...t.tBodies[0].rows].filter(r=>r.cells.length===th.length&&!r.classList.contains('tot')).length:0)+(t.dataset.lz&&LZ.get(t.dataset.lz)?LZ.get(t.dataset.lz).length:0);
  if(n>0&&t.parentElement&&!t.parentElement.querySelector('.lst'))t.insertAdjacentHTML('afterend','<div class="lst"><span>'+n+' سجل</span>'+(t.dataset.lz?'<button type="button" class="b s o" data-more>عرض المزيد</button>':'')+'</div>')})};

/* ---------- فلتر الفترة (من / إلى) لأي جدول فيه عمود تاريخ ---------- */
const DF={};
const dIso=t=>{let m=String(t).match(/(\d{4})-(\d{2})-(\d{2})/);if(m)return m[1]+'-'+m[2]+'-'+m[3];m=String(t).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);return m?m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'):''};
const dfApply=(t,from,to,col)=>{if(from||to)tblAll(t);[...(t.tBodies[0]?t.tBodies[0].rows:[])].forEach(r=>{if(r.classList.contains('tot')||r.cells.length<=col)return;const d=dIso(r.cells[col].textContent);
    const out=(from||to)&&(!d||(from&&d<from)||(to&&d>to));if(out)r.dataset.dr='1';else delete r.dataset.dr});COL.count(t)};
const dateFilter=root=>{(root||document).querySelectorAll('#v table').forEach(t=>{
  if(t.dataset.df||t.closest('.pm,#dzbar')||!t.tHead||!t.tBodies[0])return;
  const th=[...t.tHead.rows[0].cells];let col=th.findIndex(h=>/^\s*(التاريخ|الوقت|تاريخ)\s*$/.test(h.textContent.replace(/[⇅↑↓▲▼↕]/g,'')));
  if(col<0)col=th.findIndex(h=>/التاريخ|تاريخ|الوقت/.test(h.textContent));
  const rows=[...t.tBodies[0].rows].filter(r=>!r.classList.contains('tot')&&r.cells.length===th.length);
  if(col<0||rows.length<2||!rows.some(r=>dIso(r.cells[col].textContent)))return;
  // شاشات لها فلتر فترة خاص بها، وملخصات اللوحات الصغيرة: بلا فلتر إضافي
  if(document.querySelector('#v .rpb,#v #lgf')||(rows.length<9&&t.parentElement.querySelector(':scope > h3')))return;
  t.dataset.df=1;const key=(typeof view==='string'?view:'')+'|'+th.map(h=>h.textContent.trim()).join(',').slice(0,80),st=DF[key]||(DF[key]={f:'',t:''});
  const bar=document.createElement('div');bar.className='dfb';
  bar.innerHTML=`<span class="dfl">${esc(th[col].textContent.replace(/[⇅↑↓▲▼↕]/g,'').trim())}:</span><label>من <input type="date" class="dff" value="${st.f}"></label><label>إلى <input type="date" class="dft" value="${st.t}"></label><button type="button" class="b s o dfx">كل الفترات</button>`;
  // الموضع: في شريط الأدوات العلوي بجوار البحث (للجدول الرئيسي في الشاشة)؛ وإلا فوق الجدول كما كان
  const tb=[...document.querySelectorAll('#v .tb')].find(x=>!x.closest('.box')),old=tb&&tb.querySelector('.dfb');
  if(old&&old._t&&!old._t.isConnected)old.remove();
  if(tb&&!tb.querySelector('.dfb')){bar.classList.add('dfi');const si=tb.querySelector('input[placeholder="بحث..."],input[type=search]');(si||tb.querySelector('h2')||tb.firstChild).after(bar)}
  else t.parentElement.insertBefore(bar,t);
  bar._t=t;
  const go=()=>{st.f=bar.querySelector('.dff').value;st.t=bar.querySelector('.dft').value;dfApply(t,st.f,st.t,col)};
  bar.addEventListener('change',go);bar.querySelector('.dfx').onclick=()=>{bar.querySelector('.dff').value='';bar.querySelector('.dft').value='';go()};
  if(st.f||st.t)go()})};
{let tm=0;const run=()=>{clearTimeout(tm);tm=setTimeout(()=>{try{dateFilter()}catch(e){}},120)};
 const v=document.getElementById('v');if(v)new MutationObserver(run).observe(v,{childList:true,subtree:true})}
const toKanban=(t)=>{tblAll(t);const th=[...t.tHead.rows[0].cells].map(h=>h.textContent.replace(/[⇅▲▼]/g,'').trim());
  const rows=[...t.tBodies[0].rows].filter(r=>r.cells.length===th.length);
  const last=th.length-1,hasAct=!th[last];
  return '<div class="kb">'+rows.map(r=>{const c=[...r.cells];let h='<div class="kc"><div class="t">'+c[0].innerHTML+'</div>';
    if(c[1])h+='<div class="s">'+c[1].innerHTML+'</div>';
    for(let i=2;i<(hasAct?last:th.length);i++){if(th[i]&&c[i].textContent.trim())h+='<div class="r"><span>'+esc(th[i])+'</span><span>'+c[i].innerHTML+'</span></div>'}
    if(hasAct&&c[last].innerHTML.trim())h+='<div class="f">'+c[last].innerHTML+'</div>';return h+'</div>'}).join('')+'</div>'};
const viewSwitch=root=>{const box=root.querySelector('.box>table');if(!box||root.querySelector('[data-noswitch]'))return;const t=box,tb=root.querySelector('.tb');
  if(!tb||tb.querySelector('.vs')||!t.tHead||t.tHead.rows[0].cells.length<4||t.tBodies[0].rows.length<2)return;
  const key=mod+'/'+view,on=UX.kb[key];
  const sw=document.createElement('span');sw.className='vs';sw.innerHTML=`<button class="${on?'':'on'}" data-a="uxv" data-i="0" title="قائمة">${svg('list',16)}</button><button class="${on?'on':''}" data-a="uxv" data-i="1" title="بطاقات">${svg('grid',16)}</button>`;
  tb.appendChild(sw);
  if(on){const k=document.createElement('div');k.innerHTML=toKanban(t);t.style.display='none';t.parentElement.querySelector('.lst')&&(t.parentElement.querySelector('.lst').style.display='none');t.insertAdjacentElement('afterend',k.firstChild)}};
A.uxv=i=>{UX.kb[mod+'/'+view]=i==='1';render()};

const side=document.createElement('aside');side.id='side';side.hidden=true;
const shell=document.createElement('div');shell.id='shell';
const mainEl=$('#v');mainEl.parentNode.insertBefore(shell,mainEl);shell.append(side,mainEl);
const holder=document.createElement('div');holder.id='navh';holder.hidden=true;document.body.appendChild(holder);
side.innerHTML='<button class="mi hm" data-a="home">'+svg('home')+'الرئيسية</button>';
side.appendChild($('#mods'));holder.appendChild($('#nav'));
// ثلاث حالات: شاشة واسعة (القائمة كاملة) | متوسطة أو زوم مكبّر أو طيّ بالاختيار (أيقونات، والضغط على مديول يفتح شاشاته فوق المحتوى) | هاتف (قائمة منزلقة)
const sbKey='gh_sb';let mOpen=false;
const sbS=()=>{if(innerWidth<900)return 's';if(innerWidth<1240)return 'r';try{return localStorage.getItem(sbKey)==='1'?'r':'f'}catch(e){return 'f'}};
const applySb=()=>{const k=sbS();document.body.classList.toggle('sb-off',k!=='f'&&!mOpen);document.body.classList.toggle('sb-rail',k==='r')};applySb();
let sbw=sbS();addEventListener('resize',()=>{const n=sbS();if(n!==sbw){sbw=n;mOpen=false;applySb()}});
A.sbt=()=>{const k=sbS();if(k==='s'||innerWidth<1240)mOpen=!mOpen;else{mOpen=false;try{localStorage.setItem(sbKey,k==='r'?'0':'1')}catch(e){}}applySb()};
/* ---------- البحث العام: حقل بحث حقيقي في الشريط العلوي، تظهر نتائجه في قائمة منسدلة تحته (بلا نافذة منبثقة) ----------
   • العنصر يُنشأ مرة واحدة ويُنقل داخل الشريط بعد كل render (الشريط يُعاد بناؤه بالكامل) فلا يضيع ما يكتبه المستخدم أثناء التحديث التلقائي
   • Ctrl+K أو ضغطة على الحقل ← كتابة مباشرة ← ↑ ↓ للتنقل ← ↵ للفتح ← Esc للمسح ثم الإغلاق */
const GS=(()=>{
  const el=document.createElement('div');el.className='gs';el.setAttribute('role','search');
  el.innerHTML='<span class="gsi" aria-hidden="true">'+svg('search',18)+'</span>'
    +'<input id="gsq" type="search" autocomplete="off" spellcheck="false" enterkeyhint="go" placeholder="ابحث عن أي شاشة…  (Ctrl+K)" aria-label="بحث عام" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-controls="gsl" aria-autocomplete="list">'
    +'<div class="gsl" id="gsl" role="listbox" hidden></div>';
  // كلمات يستخدمها الناس لنفس الشاشة، غير اسمها المكتوب
  const SYN={i_stock:'مخزون كمية كميات متوفر رصيد صنف',i_items:'خامات منتجات باركود كتالوج',i_grn:'وارد اضافة اذن استلام',i_iss:'منصرف اذن صرف هالك تالف',i_req:'احتياج طلب خامات',i_cnt:'تسوية عجز زيادة',i_plan:'نواقص حد الطلب',i_lot:'انتهاء تاريخ صلاحية',p_pr:'احتياج طلب',p_po:'امر شراء',p_sup:'مورد تاجر',p_rfq:'مناقصة مقارنة تسعير',c_je:'يومية قيد',c_rp:'سند قبض صرف خزنة خزينة نقدية',c_bk:'خزنة خزينة بنك محفظة فودافون كاش',c_ap:'سداد دفعات مستحقات مورد',c_gl:'حركة حساب كشف استاذ',c_coa:'شجرة الحسابات حساب',c_rep:'ارباح خسائر ايراد مصروف',d_don:'تبرع ايصال تحصيل',d_donors:'متبرع',d_cmp:'حملة مبادرة',b_ben:'مستفيد اسرة اسر حالات',b_aid:'مساعدة توزيع كرتونة شنطة اقرار استلام',m_bom:'وصفة ريسبي مكونات تكلفة وجبة',m_mo:'تصنيع طبخ تشغيل',m_cost:'غاز كهرباء عمالة تشغيل',m_qc:'فحص',h_emp:'موظف عامل',h_att:'بصمة غياب تاخير',h_pay:'راتب مرتب مرتبات مسير قسيمة',h_lv:'اجازة',ap_in:'موافقة موافقات اعتماد',ap_cfg:'دورة مستندية مراحل موافقة سلسلة',ap_dl:'توكيل انابة',i_imp:'اكسل excel شيت رفع بيانات',a_users:'مستخدم يوزر باسورد كلمة المرور حساب',a_prof:'صلاحية صلاحيات دور',a_bak:'باك اب نسخة احتياطية',a_log:'حركات عمليات مين عمل',a_sec:'قفل جلسة امان',a_set:'اعدادات ضبط'};
  const G={el,inp:el.querySelector('input'),box:el.querySelector('.gsl'),all:[],cur:[],sel:0,on:false,u:null},inp=G.inp;
  const hdr=()=>document.querySelector('header');
  G.index=()=>{const a=[];avMods().forEach(k=>navOf(k).forEach(n=>a.push({k,v:n[0],t:n[1],m:modTitle(k),n:nz(n[1]),h:nz(n[1]+' '+modTitle(k)),y:nz(SYN[n[0]]||'')})));
    if(window.quickActs)quickActs().forEach(q=>a.push({k:q[0],v:q[1],t:q[3]+' جديد',m:'إضافة سريعة',n:nz(q[3]),h:nz(q[3]+' جديد اضافة'),y:'',fn:()=>A.qk(q[0]+'|'+q[1]+'|'+q[2])}));
    if(window.SETG&&canGo('adm','a_set'))SETG.forEach(g=>a.push({k:'adm',v:'a_set',t:g[1],m:'الإعدادات',n:nz(g[1]),h:nz(g[1]),y:nz(g[2]),fn:()=>openSet(g[0])}));G.all=a};
  // كل كلمة مكتوبة يجب أن توجد في اسم الشاشة أو اسم المديول؛ الترتيب: تطابق تام ← يبدأ بها ← يحتويها ← الكلمات متفرقة ← عبر اسم المديول
  G.find=q=>{const s=nz(q);if(!s)return[];const w=s.split(' ');
    return G.all.map((x,i)=>({x,i,r:w.every(t=>x.h.includes(t))?(x.n===s?0:x.n.startsWith(s)?1:x.n.includes(s)?2:w.every(t=>x.n.includes(t))?3:4):w.every(t=>(x.h+' '+x.y).includes(t))?5:-1}))
      .filter(o=>o.r>=0).sort((a,b)=>a.r-b.r||a.i-b.i).slice(0,12).map(o=>o.x)};
  G.mark=sc=>{G.box.querySelectorAll('.gsr').forEach((r,i)=>{const on=i===G.sel;r.classList.toggle('on',on);r.setAttribute('aria-selected',on);if(on){inp.setAttribute('aria-activedescendant',r.id);if(sc)r.scrollIntoView({block:'nearest'})}})};
  G.draw=()=>{const q=inp.value.trim();G.cur=G.find(q);G.sel=Math.min(G.sel,Math.max(0,G.cur.length-1));
    G.box.innerHTML=!q?'':G.cur.length?G.cur.map((x,i)=>`<div class="gsr${i===G.sel?' on':''}" role="option" id="gso${i}" aria-selected="${i===G.sel}" data-gi="${i}"><span>${esc(x.t)}</span><small>${esc(x.m)}</small></div>`).join(''):'<div class="gse">لا توجد شاشة بهذا الاسم</div>';
    const show=G.on&&!!q;G.box.hidden=!show;inp.setAttribute('aria-expanded',String(show));
    if(show&&G.cur.length)inp.setAttribute('aria-activedescendant','gso'+G.sel);else inp.removeAttribute('aria-activedescendant')};
  G.open=()=>{if(G.on)return;G.on=true;G.index();el.classList.add('open');const h=hdr();if(h)h.classList.add('gso');G.draw()};
  G.close=blur=>{G.on=false;el.classList.remove('open');const h=hdr();if(h)h.classList.remove('gso');G.box.hidden=true;inp.setAttribute('aria-expanded','false');if(blur)inp.blur()};
  G.go=i=>{const x=G.cur[i];if(!x)return;if(x.fn){inp.value='';G.close(true);x.fn();return}
    pgThen(()=>{   // نموذج مفتوح: يبقى محفوظًا في شاشته ويظهر عند الرجوع إليها
    inp.value='';G.close(true);UX.home=false;UX.fold=false;mod=x.k;view=x.v;LASTV[x.k]=x.v;render()},x.k+'|'+x.v)};
  inp.addEventListener('focus',()=>G.open());
  inp.addEventListener('click',()=>{if(!G.on)G.open()});
  inp.addEventListener('input',()=>{G.sel=0;G.draw()});
  inp.addEventListener('keydown',e=>{if(e.isComposing)return;const k=e.key;
    if(k==='ArrowDown'||k==='ArrowUp'){if(!G.cur.length||G.box.hidden)return;e.preventDefault();const n=G.cur.length;G.sel=(G.sel+(k==='ArrowDown'?1:n-1))%n;G.mark(true)}
    else if(k==='Enter'){e.preventDefault();G.go(G.sel)}
    else if(k==='Escape'){e.preventDefault();e.stopPropagation();if(inp.value){inp.value='';G.sel=0;G.draw()}else G.close(true)}
    else if(k==='Tab')G.close()});
  G.box.addEventListener('mousedown',e=>e.preventDefault());   // الضغط على نتيجة لا يسحب التركيز من الحقل
  G.box.addEventListener('click',e=>{const r=e.target.closest('.gsr');if(r)G.go(+r.dataset.gi)});
  G.box.addEventListener('mouseover',e=>{const r=e.target.closest('.gsr');if(r&&+r.dataset.gi!==G.sel){G.sel=+r.dataset.gi;G.mark(false)}});
  document.addEventListener('pointerdown',e=>{if(G.on&&!el.contains(e.target))G.close()},true);
  return G})();

{const o=render;window.render=function(){const nv=$('#nav');if(nv&&nv.parentNode!==holder)holder.appendChild(nv);const gf=GS.inp===document.activeElement,g0=gf?GS.inp.selectionStart:0,g1=gf?GS.inp.selectionEnd:0;o();
  if(!D.user||!API_URL){side.hidden=true;return}
  side.hidden=false;applySb();
  const hb=$('#hb');
  if(hb&&!hb.querySelector('[data-a=sbt]')){hb.insertAdjacentHTML('afterbegin','<button class="b s h ib" data-a="sbt" title="القائمة الجانبية">'+svg('menu')+'</button>');
    }
  if(hb&&GS.el.parentNode!==hb){const nx=hb.querySelector('#netp');if(nx)nx.before(GS.el);else hb.append(GS.el)}
  if(GS.u!==D.user.username){GS.u=D.user.username;GS.inp.value='';GS.close()}   // مستخدم جديد: لا يرث نص بحث سابق
  if(gf&&GS.el.isConnected){GS.inp.focus({preventScroll:true});try{GS.inp.setSelectionRange(g0,g1)}catch(e){}}   // أعاد render بناء الشريط: نُرجع التركيز ومؤشر الكتابة
  const ks=avMods(),nav=$('#nav');
  $('#mods').innerHTML=ks.map(k=>{const on=!UX.home&&k==mod;return `<button class="mi ${on?'on':''}" data-a="mod" data-i="${k}" title="${esc(modTitle(k))}">${svg(k)}${esc(modTitle(k))}${pending(k)?`<em>${pending(k)}</em>`:''}${svg('chev',14)}</button>`}).join('');
  side.querySelector('.hm').classList.toggle('on',UX.home);
  if(UX.home){nv&&(nv.innerHTML='');$('#v').innerHTML=launcher();return}
  const on=$('#mods button.on');if(on&&nv){nv.hidden=!!UX.fold;on.after(nv);on.classList.toggle('fold',!!UX.fold)}
  const v=$('#v');UX.bc();
  viewSwitch(v);sortable(v);if(window.viewDone)viewDone(v);}}
document.addEventListener('click',e=>{if(mOpen&&(e.target.closest('#side button[data-a=go],#side button[data-a=home]')||!e.target.closest('#side,[data-a=sbt]'))){mOpen=false;applySb()}},true);

/* ---------- شريط الحالة في المستندات ---------- */
const sbar=window.sbar=(flow,cur,bad)=>`<div class="sbar">${flow.map((s,i)=>`<span class="${s===cur?'on':i<flow.indexOf(cur)?'dn':''}">${s}</span>`).join('')}${bad?`<span class="bad">${esc(bad)}</span>`:''}</div>`;
const wrapView=(name,key,flow,badSt)=>{const o=A[name];if(!o)return;A[name]=i=>{o(i);const x=(D[key]||[]).find(r=>r.id==i);if(!x)return;const bad=badSt.includes(x.st)?x.st:'';
  const flow2=flow.includes(x.st)||bad?flow:key==='pr'?flow.slice(0,-1).concat([x.st]):flow.concat([x.st]);$('#mb').insertAdjacentHTML('afterbegin',sbar(flow2,x.st,bad))}};
wrapView('vpr','pr',['جديد','معتمد','محوّل'],['مرفوض','مغلق']);
wrapView('vpo','po',['مسودة','معتمد','مستلم جزئيًا','مستلم','مدفوع'],['ملغي','مرفوض']);

/* ---------- سجل النقاش (Chatter) ---------- */
const ini=n=>esc((String(n||'?').trim()[0]||'?'));
const chatLoad=async()=>{const a=$('#mb .att[data-k]'),c=$('#mb .chat');if(!a||!c)return;
  try{const j=await api('noteList',{kind:a.dataset.k,ref:a.dataset.r});
    c.querySelector('.cl').innerHTML=j.items.length?j.items.map(x=>`<div class="it ${x.t==='log'?'lg2':''}"><div class="av2">${x.t==='log'?svg('gear',16):ini(x.byName)}</div><div><div class="mt"><b>${esc(x.byName||'')}</b> · ${esc(String(x.at).replace('T',' ').slice(0,16))}${x.t==='note'&&(x.by===D.user.username||D.user.role==='admin')?` · <a style="cursor:pointer;color:var(--er)" data-a="chdel" data-i="${esc(x.id)}">حذف</a>`:''}</div><div>${esc(x.text)}</div></div></div>`).join(''):'<div class="mu">لا توجد ملاحظات بعد.</div>'}
  catch(e){c.querySelector('.cl').innerHTML='<div class="mu">'+esc(e.message)+'</div>'}};
A.chsend=async()=>{const a=$('#mb .att[data-k]'),ta=$('#mb .chat textarea');if(!a||!ta)return;const text=ta.value.trim();if(!text){toast('اكتب الملاحظة',1);return}
  try{await api('noteAdd',{kind:a.dataset.k,ref:a.dataset.r,text});ta.value='';chatLoad()}catch(e){toast(e.message,1)}};
A.chdel=async i=>{if(!await ask('حذف الملاحظة؟'))return;try{await api('noteDel',{id:i});chatLoad()}catch(e){toast(e.message,1)}};
{const o=window.mdl;window.mdl=function(){o.apply(this,arguments);
  const a=$('#mb .att[data-k]');if(a&&!$('#mb .chat')){a.insertAdjacentHTML('afterend',`<div class="chat"><h4>${svg('chat',16)} النقاش والسجل</h4>${tl(view)==='r'?'':'<div class="nw"><textarea rows="2" placeholder="اكتب ملاحظة…"></textarea><button type="button" class="b s" data-a="chsend">إرسال</button></div>'}<div class="cl mu">جارٍ التحميل…</div></div>`);chatLoad()}}}

/* ---------- Ctrl+K (وعنصر «بحث وأوامر» في قائمة الملف الشخصي): يركّز حقل البحث العام في الشريط بدل فتح نافذة ---------- */
const modalOpen=()=>{try{return !!document.querySelector('dialog:modal')}catch(e){return false}};
A.cmd=()=>{if(!GS.el.isConnected||modalOpen())return;GS.inp.focus();GS.inp.select()};
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&D.user){e.preventDefault();A.cmd()}});

/* ---- تحويل الرموز النصية (⚠ ✔ ✘ ⭐ ⏰ ⏳ 👤 ↩) إلى أيقونات خطية موحّدة ---- */
const SYM={'⚠':['warn','iw'],'✔':['ok','io'],'✘':['x','ie'],'✕':['x','ie'],'⭐':['star','is'],'⏰':['clock','iw'],'⏳':['hg','iw'],'👤':['user','im'],'↩':['undo','im']};
const SRX=/[⚠✔✘✕⭐⏰⏳👤↩]️?/gu,SKIP=/^(SCRIPT|STYLE|TEXTAREA|OPTION|TITLE)$/;
const deco=(root)=>{if(!root)return;if(root.nodeType===3){root=root.parentNode;if(!root)return}
 if(root.nodeType!==1||SKIP.test(root.tagName))return;
 const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>SRX.test(n.nodeValue)&&(SRX.lastIndex=0,!SKIP.test(n.parentNode.tagName))?NodeFilter.FILTER_ACCEPT:(SRX.lastIndex=0,NodeFilter.FILTER_REJECT)});
 const list=[];while(w.nextNode())list.push(w.currentNode);
 list.forEach(n=>{const t=n.nodeValue,f=document.createDocumentFragment();let last=0,m;SRX.lastIndex=0;
  while((m=SRX.exec(t))){f.appendChild(document.createTextNode(t.slice(last,m.index)));const d=SYM[[...m[0]][0]],sp=document.createElement('span');sp.className='si '+d[1];sp.innerHTML=svg(d[0],15);f.appendChild(sp);last=m.index+m[0].length}
  f.appendChild(document.createTextNode(t.slice(last)));n.parentNode.replaceChild(f,n)})};
let pend=new Set(),tm=0;
new MutationObserver(ms=>{ms.forEach(m=>m.addedNodes.forEach(n=>pend.add(n)));if(!tm)tm=requestAnimationFrame(()=>{tm=0;const a=[...pend];pend=new Set();a.forEach(deco)})}).observe(document.body,{childList:true,subtree:true});
deco(document.body);
})();
