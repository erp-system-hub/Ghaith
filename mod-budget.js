/* =====================================================================
   مديول الموازنات (واجهة): بنود الموازنة · خطط الموازنة وإعدادها الشهري · تقرير الموازنة مقابل الفعلي · رقابة الموازنة
   تُحمَّل بعد mod-accounting.js و mod-extras.js. الخادم: Budget.gs
   ===================================================================== */
(()=>{
'use strict';

/* ---------- أنماط ---------- */
{const st=document.createElement('style');st.id='bud-css';st.textContent=`
.bkg{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin:10px 0}
.bkc{background:var(--c);border:1px solid var(--l);border-radius:12px;padding:12px 14px;border-top:4px solid var(--kc,#888)}
.bkc h4{margin:0 0 6px;font-size:13px;color:var(--m);font-weight:700}
.bkc .bkn{font-size:20px;font-weight:800;font-variant-numeric:tabular-nums}
.bkc .bks{font-size:12px;color:var(--m);display:flex;justify-content:space-between;gap:8px;margin-top:4px;flex-wrap:wrap}
.bbar{height:8px;border-radius:5px;background:var(--s);overflow:hidden;margin-top:8px;position:relative;min-width:60px}
.bbar i{display:block;height:100%;border-radius:5px}
.bbar b{position:absolute;top:0;height:100%;background:#8884;border-inline-start:1px solid #fff8}
.bt td.n,.bt th.n{font-variant-numeric:tabular-nums;white-space:nowrap;text-align:end}
.bt td:first-child{min-width:190px}
.bt.nw td:first-child{white-space:nowrap}
.nwc td:nth-child(-n+3){white-space:nowrap}
.bt tr.grp td{font-weight:700;background:var(--s)}
.bt tr.unm td{color:var(--m);font-style:italic}
.bt tr.tot td{font-weight:800;border-top:2px solid var(--l);background:var(--s)}
.bt td .bp{display:flex;align-items:center;gap:6px;min-width:110px}
.bt td .bp .bbar{flex:1;margin:0}
.bt td .bp span{font-size:12px;min-width:44px;text-align:end;font-variant-numeric:tabular-nums}
.bt .ov{color:#c0392b;font-weight:700}
.bt .gd{color:var(--ok)}
.bgrid{overflow-x:auto;max-width:100%;border:1px solid var(--l);border-radius:10px}
.bgrid table{min-width:max-content;border-collapse:separate;border-spacing:0}
.bgrid th,.bgrid td{padding:4px 6px;white-space:nowrap}
.bgrid td.bnm{position:sticky;inset-inline-start:0;background:var(--c);z-index:1;min-width:230px;box-shadow:-1px 0 0 var(--l)}
.bgrid th.bnm{position:sticky;inset-inline-start:0;background:var(--s);z-index:2;min-width:230px}
.bgrid tr.grp td{background:var(--s);font-weight:700}
.bgrid tr.grp td.bnm{background:var(--s)}
.bgrid input.bgi{width:94px;padding:4px 6px;text-align:end;direction:ltr;font-variant-numeric:tabular-nums}
.bgrid input.bgt{width:112px;font-weight:700}
.bgrid tfoot td{font-weight:800;background:var(--s);border-top:2px solid var(--l)}
.bgrid tfoot td.bnm{background:var(--s)}
.bseg{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}
.bseg button{border:1px solid var(--l);background:var(--c);color:var(--t);padding:6px 14px;border-radius:20px;cursor:pointer;font:inherit;font-weight:700}
.bseg button.on{background:var(--p);color:#fff;border-color:var(--p)}
.bseg button .mu{font-weight:400;opacity:.85}
.bseg button.on .mu{color:#fff;opacity:.9}
.bpr{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0;align-items:center}
.bpr button{border:1px solid var(--l);background:var(--c);color:var(--t);padding:5px 12px;border-radius:8px;cursor:pointer;font:inherit}
.bpr button.on{background:var(--a);color:#fff;border-color:var(--a)}
.bacl{max-height:300px;overflow:auto;border:1px solid var(--l);border-radius:8px;padding:4px 8px;margin-top:4px;display:grid;grid-template-columns:1fr}
.bacl .chk{display:flex;gap:6px;align-items:center;padding:3px 0;margin:0;font-weight:500}
.bacl .chk.dis{opacity:.55}
.bchip{display:inline-block;background:var(--s);border:1px solid var(--l);border-radius:12px;padding:1px 8px;font-size:12px;margin:1px 2px}
.bmb{display:flex;gap:2px;align-items:flex-end;height:34px;min-width:30px}
.bmb i{display:block;width:9px;background:#8886;border-radius:2px 2px 0 0}
.bmb b{display:block;width:9px;background:var(--p);border-radius:2px 2px 0 0}
.bnote{border-inline-start:4px solid var(--a);background:var(--s);padding:8px 12px;border-radius:8px;margin:8px 0;font-size:13px}
.bnote.w{border-color:#d9a441}
.bst{display:inline-block;padding:2px 10px;border-radius:12px;font-size:12px;font-weight:700;background:var(--s);border:1px solid var(--l)}
.bst.ap{background:#1b7f5a22;color:#1b7f5a;border-color:#1b7f5a55}
.bst.dr{background:#d9a44122;color:#9a6b0f;border-color:#d9a44155}
.bst.cl{background:#8882;color:var(--m)}
@media print{.bgrid{overflow:visible;border:0}.bseg,.bpr,.tb{display:none!important}}
`;document.head.appendChild(st)}

/* ---------- ثوابت ومساعدات ---------- */
const KD={don:'التبرعات',exp:'المصروفات',ast:'الأصول'};
const KS={don:'مصادر التبرع',exp:'بنود المصروفات',ast:'بنود الأصول'};
const KC={don:'#1b7f5a',exp:'#b3532b',ast:'#2a5db0'};
const KK=['don','exp','ast'];
const MN=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const mlab=ym=>MN[+ym.slice(5,7)-1]+' '+ym.slice(2,4);
const BD=()=>D.bud||{};
const ITEMS=()=>BD().items||[];
const PLANS=()=>BD().plans||[];
const CFGB=()=>Object.assign({ctl:'off',basis:'total',unb:'ignore',pr:false,tot:true},BD().cfg||{});
const ACCS=()=>(D.acc&&D.acc.accounts)||[];
const PJS=()=>(D.acc&&D.acc.projects)||[];
const isAM=()=>['admin','manager'].includes((D.acc||{}).role);
const accLbl=id=>{const a=ACCS().find(x=>x.id==id);return a?a.code+' · '+a.name:'؟'};
const pjn=k=>{if(!k||k==='~')return 'عام (بلا مشروع)';const p=PJS().find(x=>x.id==k);return p?p.code+' · '+p.name:'—'};
const pc=p=>p==null?'—':(Math.round(p*10)/10)+'%';
const num=v=>{v=String(v==null?'':v).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[,٬\s]/g,'').replace('٫','.');const n=parseFloat(v);return isFinite(n)&&n>0?Math.round(n*100)/100:0};
const fm=n=>{n=Math.round((+n||0)*100)/100;return Number.isInteger(n)?n.toLocaleString('en-US'):f(n)};
const fz=n=>(+n)?fm(n):'<span class="mu">—</span>';
const stCls=s=>s==='معتمدة'?'ap':s==='مسودة'?'dr':'cl';
const stB=s=>`<span class="bst ${stCls(s)}">${esc(s)}</span>`;
const iMap=()=>{const m={};ITEMS().forEach(i=>m[i.id]=i);return m};
// ترتيب الشجرة لنوع واحد (العمق + الأب أولًا)
const ordItems=kind=>{
  const L=ITEMS().filter(i=>i.kind===kind),kids={},out=[],seen={};
  L.forEach(i=>{(kids[i.parent||'']=kids[i.parent||'']||[]).push(i)});
  const walk=(p,d)=>{(kids[p]||[]).forEach(i=>{if(seen[i.id])return;seen[i.id]=1;out.push(Object.assign({},i,{depth:d,group:!!(kids[i.id]||[]).length}));walk(i.id,d+1)})};
  walk('',0);
  L.forEach(i=>{if(!seen[i.id])out.push(Object.assign({},i,{depth:0,group:false}))});
  return out;
};
const indent=d=>`<span style="display:inline-block;width:${d*18}px"></span>${d?'<span class="mu">└ </span>':''}`;
// خيارات مصدر التبرع لاستعمالها في القيود والسندات والعملاء
window.budDonOn=()=>ITEMS().some(i=>i.kind==='don'&&i.active);
window.budDonOpts=cur=>[['','— بدون تحديد —']].concat(ordItems('don').filter(i=>i.active||i.id===cur).map(i=>[i.id,'\u2003'.repeat(i.depth)+(i.depth?'└ ':'')+i.name+(i.active?'':' (موقوف)')]));
window.budDonSel=(cls,cur,dis)=>`<select class="${cls}"${dis?' disabled':''}>${budDonOpts(cur).map(o=>`<option value="${esc(o[0])}"${o[0]==cur?' selected':''}>${esc(o[1])}</option>`).join('')}</select>`;
window.budDonName=id=>{const i=iMap()[id];return i?i.name:''};

const needSetup=()=>BD().needSetup?'<div class="bnote w"><b>شيتات الموازنة غير موجودة بعد.</b> افتح محرر Apps Script وشغّل الدالة <code>setup()</code> مرة واحدة ثم حدّث الصفحة.</div>':'';
NAVX.acc.push(['c_bit','بنود الموازنة'],['c_bud','الموازنات'],['c_bvr','تقرير الموازنة'],['c_bct','رقابة الموازنة']);

/* =====================================================================
   ١) بنود الموازنة (شجرة التكويد): تبرعات / مصروفات / أصول — البند الواحد يضم عدة حسابات
   ===================================================================== */
const BI={kind:'don'};
const accKidsMap=()=>{const k={};ACCS().forEach(a=>{if(a.parentId)(k[a.parentId]=k[a.parentId]||[]).push(a.id)});return k};
// الحسابات المشمولة ببنود نشطة أخرى من نفس النوع (مباشرة أو عبر حساب رئيسي)
const coveredBy=(kind,selfId)=>{
  const m={},kids=accKidsMap();
  ITEMS().filter(i=>i.active&&i.kind===kind&&i.id!==selfId).forEach(i=>{
    const go=(id,d)=>{if(d>12)return;if(!m[id])m[id]=i;(kids[id]||[]).forEach(c=>go(c,d+1))};
    i.accs.forEach(id=>go(id,0));
  });
  return m;
};
const AST_SKIP=['INV','AR','AP','EMP_AR','SUP_AR','ADV','ACCDEP','VATIN','EMP_LOAN','EMP_LOAN_HIST','SAL_PAY'];
const accOk=(a,kind)=>{const t={don:'revenue',exp:'expense',ast:'asset'}[kind];if(a.type!==t)return false;if(kind==='ast')return !a.cash&&!AST_SKIP.includes(a.sys);return true};
const accDepth=a=>{let d=0,p=a.parentId,g=0;while(p&&g++<8){const x=ACCS().find(y=>y.id==p);if(!x)break;d++;p=x.parentId}return d};

const itemRows=kind=>{
  const L=ordItems(kind);
  return L.map(i=>{
    const chips=i.accs.slice(0,3).map(id=>`<span class="bchip">${esc(accLbl(id))}</span>`).join('')+(i.accs.length>3?`<span class="bchip">+${i.accs.length-3}</span>`:'');
    return [`<span class="mu">${esc(i.code)}</span>`,`${indent(i.depth)}${i.group?'<b>':''}${esc(i.name)}${i.group?'</b>':''}${i.active?'':' <span class="mu">(موقوف)</span>'}`,
      chips||'<span class="mu">— بلا حسابات (يُسجَّل بالوسم أو يُجمَّع من فروعه)</span>',i.note?esc(i.note):'',
      isAM()?btn('bie',i.id,'تعديل')+(i.depth<5?btn('biec',i.id,'+ فرعي','g'):'')+btn('bid',i.id,'حذف','r'):''];
  });
};
V.c_bit=()=>{
  const k=BI.kind,has=ITEMS().some(i=>i.kind==='don');
  return head('بنود الموازنة (التكويد)',isAM()?'bien':'','+ بند رئيسي')+needSetup()+
  `<div class="box"><div class="bnote"><b>كيف تعمل البنود؟</b> كل بند يُكوَّد مرة واحدة هنا ثم يُستخدم في كل الخطط والمشروعات. يمكن ربط <b>أكثر من حساب</b> ببند واحد (مثل «مصروفات السيارات» = وقود + صيانة)، ويُحسب الفعلي تلقائيًا من دفتر الأستاذ.
  أما <b>التبرعات</b> فشجرتها هي تصنيف المتبرعين (شركات / جمعيات / أفراد ← متطوعون، تسويق، بازارات …) ويمكنك إضافة أي تكويد جديد في أي وقت؛ وتُنسَب التبرعات إليها إمّا بحساب الإيراد المربوط أو بوسم «مصدر التبرع» على سند القبض/القيد/المتبرع.</div>
  ${!has&&isAM()?`<div class="bnote w">لا توجد مصادر تبرع بعد. <button class="b s g" data-a="bise">إنشاء الشجرة المقترحة (شركات · جمعيات · أفراد ← متطوعون / تسويق / بازارات)</button></div>`:''}
  <div class="bseg">${KK.map(x=>`<button class="${x===k?'on':''}" data-a="bik" data-i="${x}">${KS[x]} <span class="mu">(${ITEMS().filter(i=>i.kind===x).length})</span></button>`).join('')}</div>
  <div data-notf>${tbl(['الكود','البند','الحسابات المرتبطة','ملاحظات',''],itemRows(k)).replace('<table','<table data-ux="1"')}</div></div>`;
};
A.bik=i=>{BI.kind=i;render()};
A.bien=()=>A.bie('','',BI.kind);
A.biec=i=>A.bie('',i);
A.bise=()=>run('budSeed',{},'تم إنشاء شجرة مصادر التبرع المقترحة');
A.bid=i=>{const x=iMap()[i];if(x&&confirm('حذف البند «'+x.name+'»؟'))run('delBudItem',{id:i},'تم الحذف')};
// نافذة بند: i = معرّف للتعديل، p = أب لبند فرعي جديد، k = نوع لبند رئيسي جديد
A.bie=(i,p,k)=>{
  const m=iMap(),x=i?m[i]:null,par=x?(x.parent?m[x.parent]:null):(p?m[p]:null),kind=x?x.kind:(par?par.kind:(k||BI.kind));
  const down=new Set();if(x){const go=id=>{down.add(id);ITEMS().filter(y=>y.parent===id).forEach(y=>go(y.id))};go(x.id)}
  const parents=[['','— بند رئيسي —']].concat(ordItems(kind).filter(y=>!down.has(y.id)&&(y.active||(x&&x.parent===y.id))).map(y=>[y.id,'\u2003'.repeat(y.depth)+(y.depth?'└ ':'')+y.name]));
  const taken=coveredBy(kind,x?x.id:''),sel0=new Set(x?x.accs:[]);
  const rows=ACCS().filter(a=>accOk(a,kind)&&(a.active||sel0.has(a.id))).sort((a,b)=>a.code<b.code?-1:1).map(a=>{
    const t=taken[a.id],ch=sel0.has(a.id);
    return `<label class="chk${t?' dis':''}" data-q="${esc((a.code+' '+a.name).toLowerCase())}" style="padding-inline-start:${accDepth(a)*16}px"><input type="checkbox" class="bacx" value="${esc(a.id)}"${ch?' checked':''}${t&&!ch?' disabled':''}> ${esc(a.code)} · ${esc(a.name)}${t?` <span class="mu">— مرتبط بالبند «${esc(t.name)}»</span>`:''}${a.active?'':' <span class="mu">(موقوف)</span>'}</label>`;
  }).join('');
  const kn={don:'حسابات الإيراد',exp:'حسابات المصروف',ast:'حسابات الأصول غير النقدية'}[kind];
  mdl(x?'تعديل بند — '+KD[kind]:'بند جديد — '+KD[kind],`
    ${sel('البند الأب','parent',parents,x?x.parent:(p||''),'full')}
    ${fld('اسم البند','name',x?x.name:'','text','full')}
    ${fld('الكود (اختياري — يُولَّد تلقائيًا)','code',x?x.code:'')}${fld('الترتيب','sort',x?x.sort:0,'number')}
    ${sel('الحالة','active',[['true','نشط'],['false','موقوف']],x?String(x.active):'true')}
    ${fld('ملاحظات','note',x?x.note:'','ta','full')}
    <div class="full"><label>${kn} المرتبطة بالبند <span class="mu">— يمكن اختيار أكثر من حساب؛ اختيار حساب رئيسي يشمل فروعه</span></label>
      <input id="bacq" type="search" placeholder="بحث في الحسابات..." style="width:100%;box-sizing:border-box">
      <div class="bacl" id="bacl">${rows||'<p class="mu" style="padding:8px">لا توجد حسابات مناسبة في دليل الحسابات.</p>'}</div>
      <div class="mu" id="bacn" style="margin-top:4px"></div></div>`,
  ()=>{const o=rd();if(!o.name.trim()){toast('أدخل اسم البند',1);return false}
    const accs=[...$$('#mb .bacx:checked')].map(c=>c.value);
    return run('saveBudItem',{id:x?x.id:undefined,ver:x?x.ver:undefined,kind,name:o.name,parent:o.parent,code:o.code,sort:o.sort,active:o.active==='true',note:o.note,accs},'تم حفظ البند')});
  const cnt=()=>{const n=$$('#mb .bacx:checked').length;const e=$('#bacn');if(e)e.textContent=n?n+' حساب مرتبط':'لم تُربط حسابات بعد'};cnt();
};
document.addEventListener('input',e=>{const t=e.target;if(t&&t.id==='bacq'){const q=t.value.trim().toLowerCase();$$('#bacl .chk').forEach(r=>{r.hidden=!!q&&!r.dataset.q.includes(q)})}});
document.addEventListener('change',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('bacx')){const n=$$('#mb .bacx:checked').length,el=$('#bacn');if(el)el.textContent=n?n+' حساب مرتبط':'لم تُربط حسابات بعد'}});

/* =====================================================================
   ٢) خطط الموازنة: قائمة الخطط + محرر الموازنة الشهرية لكل مشروع (تبرعات / مصروفات / أصول)
   ===================================================================== */
const BP={cur:null,proj:'',kind:'don',ed:{},dirtyP:{}};
const r2=x=>Math.round((+x||0)*100)/100;
const sumO=m=>r2(Object.keys(m||{}).reduce((s,k)=>s+(+m[k]||0),0));
const rowTot=(pk,id)=>{const r=(BP.ed[pk]||{})[id];return r?sumO(r.m):0};
const hasVal=(pk,id)=>rowTot(pk,id)>0.004;
const arrSum=a=>r2((a||[]).reduce((s,v)=>s+(+v||0),0));
const edInitProj=pk=>{
  const c=BP.cur,mset={};c.months.forEach(m=>mset[m]=1);
  const o={};
  c.lines.filter(l=>(l.proj||'~')===pk).forEach(l=>{const m={};Object.keys(l.m||{}).forEach(ym=>{if(mset[ym]&&+l.m[ym]>0)m[ym]=+l.m[ym]});o[l.item]={m}});
  BP.ed[pk]=o;BP.dirtyP[pk]=false;
};
const edInit=()=>{BP.ed={};BP.dirtyP={};const ks={};BP.cur.lines.forEach(l=>{ks[l.proj||'~']=1});Object.keys(ks).forEach(edInitProj)};
const projKeysList=()=>{
  const ks=Object.keys(BP.ed).filter(k=>Object.keys(BP.ed[k]).some(id=>hasVal(k,id))||BP.dirtyP[k]||k===BP.proj);
  return ks.sort((a,b)=>a==='~'?1:b==='~'?-1:(pjn(a)<pjn(b)?-1:1));
};
const anyDirty=()=>Object.keys(BP.dirtyP).some(k=>BP.dirtyP[k]);
// الموازنة الفعّالة (شهريًا) لبنود نوع في مشروع: بند له قيمة ⇒ قيمته (مستهدف مجموعة)، وإلا مجموع فروعه
const effAll=(pk,L)=>{
  const ed=BP.ed[pk]||{},months=BP.cur.months,kids={},eff={};
  L.forEach(i=>{(kids[i.parent||'']=kids[i.parent||'']||[]).push(i)});
  const calc=id=>{if(eff[id])return eff[id];const r=ed[id];let a;
    if(r&&sumO(r.m)>0.004)a=months.map(m=>+r.m[m]||0);
    else{a=months.map(()=>0);(kids[id]||[]).forEach(c=>{const v=calc(c.id);for(let i=0;i<a.length;i++)a[i]+=v[i]})}
    return eff[id]=a};
  L.forEach(i=>calc(i.id));return eff;
};
const visItems=(pk,kind)=>ordItems(kind).filter(i=>i.active||hasVal(pk,i.id));
const kindTot=(pk,kind)=>{const L=visItems(pk,kind),eff=effAll(pk,L);return L.filter(i=>!i.parent||!L.some(x=>x.id===i.parent)).reduce((s,i)=>s+arrSum(eff[i.id]),0)};

/* ---- قائمة الخطط ---- */
const planRow=p=>{
  const am=isAM(),net=(p.tot.don||0)-(p.tot.exp||0);
  const acts=[btn('bpo',p.id,p.st==='مسودة'&&am?'إعداد البنود':'عرض'),btn('bpv',p.id,'التقرير','g')];
  if(am){
    if(p.st==='مسودة')acts.push(btn('bpa',p.id,'اعتماد','g'),btn('bpe',p.id,'بيانات'),btn('bpd',p.id,'حذف','r'));
    if(p.st==='معتمدة')acts.push(btn('bprv',p.id,'إصدار تعديل'),btn('bpf',p.id,'إعادة فتح'),btn('bpz',p.id,'إغلاق'));
    acts.push(btn('bpc',p.id,'نسخ'));
  }
  return [`<b>${esc(p.no)}</b>`,`${esc(p.name)}${p.rev?` <span class="bchip">تعديل ${p.rev}</span>`:''}${p.reason&&p.st!=='معتمدة'?`<div class="mu">${esc(p.reason)}</div>`:''}`,
    `${esc(p.from.slice(0,7))} → ${esc(p.to.slice(0,7))}`,stB(p.st),fm(p.tot.don),fm(p.tot.exp),fm(p.tot.ast),`<b class="${net<0?'ov':''}">${fm(net)}</b>`,p.nproj,`<div style="display:flex;gap:4px;flex-wrap:wrap">${acts.join('')}</div>`];
};
const listView=()=>{
  const L=PLANS(),leg=BD().legacy||0;
  return head('الموازنات',isAM()?'bpn':'','+ خطة موازنة')+needSetup()+`<div class="box">
    ${leg&&isAM()?`<div class="bnote w">يوجد ${leg} بند بالنموذج القديم للموازنة. يمكن ترحيله إلى خطة مسودة من شاشة «رقابة الموازنة».</div>`:''}
    ${!ITEMS().length&&isAM()?'<div class="bnote">ابدأ بتكويد البنود من شاشة «بنود الموازنة» (تبرعات / مصروفات / أصول) ثم أنشئ خطة وأدخل موازنة كل مشروع شهريًا.</div>':''}
    <div class="bnote">الخطة وثيقة لها فترة (حتى ${36} شهرًا) وحالة: <b>مسودة</b> تُعدّ وتُعدَّل بحرية ← <b>معتمدة</b> تُقفل وتصبح مرجع التقارير والرقابة ← <b>مستبدلة</b> عند اعتماد إصدار تعديل لها، أو <b>مغلقة</b>. لكل خطة موازنة تبرعات ومصروفات وأصول لكل مشروع.</div>
    <div data-notf class="nwc">${tbl(['الرقم','الخطة','الفترة','الحالة','موازنة التبرعات','موازنة المصروفات','موازنة الأصول','صافي مخطط (تبرعات − مصروفات)','مشروعات',''],L.map(planRow))}</div></div>`;
};

/* ---- محرر الخطة ---- */
const gridInner=()=>{
  const c=BP.cur,months=c.months,ro=c.plan.st!=='مسودة'||!isAM(),pk=BP.proj,kind=BP.kind;
  if(!pk)return '<tr><td style="padding:18px;text-align:center" class="mu">اختر مشروعًا من الأعلى أو أضف مشروعًا لبدء إدخال الموازنة.</td></tr>';
  const L=visItems(pk,kind),eff=effAll(pk,L),ed=BP.ed[pk]||{};
  if(!L.length)return `<tr><td style="padding:18px;text-align:center" class="mu">لا توجد بنود ${KD[kind]} مكوّدة. أضفها من شاشة «بنود الموازنة».</td></tr>`;
  const hd='<tr><th class="bnm">البند</th><th>الإجمالي</th>'+months.map(m=>`<th>${mlab(m)}</th>`).join('')+'</tr>';
  const rows=L.map(i=>{
    const r=ed[i.id],tot=rowTot(pk,i.id),auto=i.group&&tot<=0.004?arrSum(eff[i.id]):0;
    return `<tr data-r="${esc(i.id)}"${i.group?' class="grp"':''}><td class="bnm">${indent(i.depth)}${esc(i.name)} <span class="mu">${esc(i.code)}</span></td>
    <td><input class="bgi bgt" data-k="t:${esc(i.id)}" inputmode="decimal" value="${tot>0?tot:''}" placeholder="${auto?fm(auto):''}"${ro?' disabled':''}></td>
    ${months.map(m=>`<td><input class="bgi" data-k="m:${esc(i.id)}:${m}" inputmode="decimal" value="${r&&r.m[m]?r.m[m]:''}"${ro?' disabled':''}></td>`).join('')}</tr>`;
  }).join('');
  const roots=L.filter(i=>!i.parent||!L.some(x=>x.id===i.parent));
  const ft='<tr><td class="bnm">الإجمالي — '+KD[kind]+'</td><td data-f="t">'+fm(roots.reduce((s,i)=>s+arrSum(eff[i.id]),0))+'</td>'+months.map((m,ix)=>`<td data-f="${m}">${fm(roots.reduce((s,i)=>s+eff[i.id][ix],0))}</td>`).join('')+'</tr>';
  return {hd,rows,ft};
};
const edView=()=>{
  const c=BP.cur,p=c.plan,pm=PLANS().find(x=>x.id===p.id),tot=pm?pm.tot:{don:0,exp:0,ast:0},ro=p.st!=='مسودة'||!isAM(),pk=BP.proj;
  const keys=projKeysList();
  if(!pk&&keys.length)BP.proj=keys[0];
  const chips=keys.map(k=>`<button class="${k===BP.proj?'on':''}" data-a="bpp" data-i="${esc(k)}">${esc(k==='~'?'عام':pjn(k).split(' · ')[0])}${BP.dirtyP[k]?' ●':''}</button>`).join('');
  const have=new Set(keys),addOpts=[['','+ إضافة مشروع…']].concat((have.has('~')?[]:[['~','عام (بلا مشروع)']]).concat(PJS().filter(x=>x.active&&!have.has(x.id)).map(x=>[x.id,x.code+' · '+x.name])));
  const g=gridInner(),net=(tot.don||0)-(tot.exp||0);
  const card=(k,t)=>`<div class="bkc" style="--kc:${KC[k]}"><h4>${KD[k]} (إجمالي الخطة)</h4><div class="bkn">${fm(t)}</div></div>`;
  return `<div class="tb"><h2>${esc(p.no)} — ${esc(p.name)} ${stB(p.st)}${p.rev?` <span class="bchip">تعديل ${p.rev}</span>`:''}</h2>
    <button class="b s" data-a="bpx">← كل الخطط</button><button class="b s" data-a="bprl" title="إعادة قراءة الخطة من الخادم مع الإبقاء على ما لم يُحفظ">تحديث</button>
    ${!ro?'<button class="b s g" data-a="bpsv">حفظ موازنة المشروع</button>':''}
    ${p.st==='مسودة'&&isAM()?`<button class="b s" data-a="bpa" data-i="${esc(p.id)}">اعتماد الخطة</button>`:''}
    <button class="b s" data-a="bpv" data-i="${esc(p.id)}">التقرير</button></div>
  <div class="box"><div class="mu">الفترة: ${esc(p.from)} → ${esc(p.to)} (${c.months.length} شهرًا) ${ro?'— <b>للعرض فقط</b>'+(p.st==='معتمدة'&&isAM()?' (لتعديلها أصدر «إصدار تعديل» من قائمة الخطط)':''):''}</div>
    <div class="bkg">${card('don',tot.don)}${card('exp',tot.exp)}${card('ast',tot.ast)}<div class="bkc" style="--kc:#6b4bb8"><h4>صافي مخطط (تبرعات − مصروفات)</h4><div class="bkn ${net<0?'ov':''}">${fm(net)}</div></div></div>
    <div class="bpr"><b>المشروع:</b>${chips||'<span class="mu">لا توجد مشروعات في الخطة بعد</span>'}${!ro?`<select onchange="A.bpad(this.value)" style="max-width:260px">${addOpts.map(o=>`<option value="${esc(o[0])}">${esc(o[1])}</option>`).join('')}</select>`:''}</div>
    <div class="bseg" id="bgk">${KK.map(k=>`<button class="${k===BP.kind?'on':''}" data-a="bpk" data-i="${k}">${KD[k]} <span class="mu" data-kt="${k}">${pk?fm(kindTot(pk,k)):''}</span></button>`).join('')}</div>
    <div class="bgrid" data-notf><table data-ux="1"><thead id="bgh">${g.hd||''}</thead><tbody id="bgr">${g.rows||g}</tbody><tfoot id="bgf">${g.ft||''}</tfoot></table></div>
    <div class="mu" style="margin-top:6px">اكتب <b>الإجمالي</b> ليُوزَّع بالتساوي على أشهر الخطة، أو عدّل كل شهر على حدة (للمواسم مثل رمضان). المجموعة الأبوية: اتركها فارغة لتُجمَّع من فروعها، أو اكتب لها مستهدفًا إجماليًا أكبر من مجموع الفروع (الفرق يظهر «غير موزّع» في التقرير).</div>
    ${!ro&&pk?`<div class="bpr" style="margin-top:8px"><button data-a="bpps">لصق من Excel…</button><button data-a="bpcp">نسخ من مشروع آخر…</button><button data-a="bppc">زيادة/تخفيض بنسبة…</button><button data-a="bpcl">تفريغ موازنة هذا المشروع</button></div>`:''}</div>`;
};
V.c_bud=()=>BP.cur?edView():listView();

// تحديث الإجماليات المعروضة دون إعادة رسم (أثناء الكتابة)
const recalc=()=>{
  if(!BP.cur||!BP.proj)return;
  const pk=BP.proj,kind=BP.kind,months=BP.cur.months;
  KK.forEach(k=>{const e=$('#bgk [data-kt="'+k+'"]');if(e)e.textContent=fm(kindTot(pk,k))});
  const L=visItems(pk,kind),eff=effAll(pk,L),ae=document.activeElement;
  $$('#bgr tr[data-r]').forEach(tr=>{
    const id=tr.dataset.r,it=L.find(x=>x.id===id);if(!it)return;
    const inp=tr.querySelector('.bgt'),t=rowTot(pk,id),auto=it.group&&t<=0.004?arrSum(eff[id]):0;
    if(inp!==ae)inp.value=t>0?t:'';
    inp.placeholder=auto?fm(auto):'';
  });
  const roots=L.filter(i=>!i.parent||!L.some(x=>x.id===i.parent));
  const ft=$('#bgf');if(ft){const c=ft.querySelector('[data-f="t"]');if(c)c.textContent=fm(roots.reduce((s,i)=>s+arrSum(eff[i.id]),0));months.forEach((m,ix)=>{const x=ft.querySelector('[data-f="'+m+'"]');if(x)x.textContent=fm(roots.reduce((s,i)=>s+eff[i.id][ix],0))})}
};
document.addEventListener('input',e=>{
  const t=e.target;if(!t||!t.classList||!t.classList.contains('bgi')||!BP.cur||!BP.proj)return;
  const k=t.dataset.k.split(':'),pk=BP.proj,months=BP.cur.months,ed=(BP.ed[pk]=BP.ed[pk]||{});
  if(k[0]==='t'){ // إجمالي ← توزيع متساوٍ على كل الأشهر
    const id=k[1],v=num(t.value),r=ed[id]=ed[id]||{m:{}};r.m={};
    if(v>0){const n=months.length,b=Math.floor(v/n*100)/100;months.forEach((m,i)=>{r.m[m]=i===n-1?Math.round((v-b*(n-1))*100)/100:b})}
    t.closest('tr').querySelectorAll('input[data-k^="m:"]').forEach(inp=>{inp.value=r.m[inp.dataset.k.split(':')[2]]||''});
  }else{
    const id=k[1],ym=k[2],v=num(t.value),r=ed[id]=ed[id]||{m:{}};
    if(v>0)r.m[ym]=v;else delete r.m[ym];
  }
  BP.dirtyP[pk]=true;recalc();
});

const reloadCur=async(keep)=>{
  const id=BP.cur.plan.id,j=await api('budPlanGet',{plan:id});
  const old=BP.ed,dirty=BP.dirtyP;BP.cur=j;
  edInit();
  if(keep)Object.keys(dirty).forEach(k=>{if(dirty[k]){BP.ed[k]=old[k];BP.dirtyP[k]=true}});
};
A.bpo=async id=>{
  try{BP.cur=await api('budPlanGet',{plan:id});edInit();const ks=projKeysList();BP.proj=ks[0]||'';BP.kind='don';render()}
  catch(e){toast(e.message,1)}
};
A.bpx=()=>{if(anyDirty()&&!confirm('توجد تعديلات غير محفوظة؛ الخروج سيتجاهلها. متابعة؟'))return;BP.cur=null;BP.ed={};BP.dirtyP={};BP.proj='';render()};
A.bprl=async()=>{try{await reloadCur(true);render();toast('تم التحديث')}catch(e){toast(e.message,1)}};
A.bpp=k=>{BP.proj=k;render()};
A.bpk=k=>{BP.kind=k;render()};
A.bpad=v=>{if(!v)return;BP.proj=v;BP.ed[v]=BP.ed[v]||{};render()};
A.bpsv=async()=>{
  const c=BP.cur,pk=BP.proj;if(!pk){toast('اختر مشروعًا',1);return}
  const ed=BP.ed[pk]||{},lines=Object.keys(ed).map(id=>({item:id,m:ed[id].m})).filter(l=>sumO(l.m)>0.004);
  const j=await run('saveBudLines',{plan:c.plan.id,proj:pk,lines,ver:c.plan.ver},lines.length?'تم حفظ موازنة المشروع':'تم تفريغ موازنة المشروع');
  if(j){try{BP.dirtyP[pk]=false;await reloadCur(true);if(!BP.ed[pk])BP.ed[pk]={};render()}catch(e){toast(e.message,1)}}
};
A.bpcl=()=>{if(!BP.proj||!confirm('تفريغ كل موازنة هذا المشروع في المسودة؟ (لا يُحفظ إلا بعد الضغط على «حفظ»)'))return;BP.ed[BP.proj]={};BP.dirtyP[BP.proj]=true;render()};
// لصق صفوف منسوخة من Excel: كود البند (أو اسمه) ثم إجمالي واحد (يُوزَّع بالتساوي) أو قيم الأشهر بالترتيب
const parsePaste=(txt,months)=>{
  const byCode={},byName={};ITEMS().forEach(i=>{byCode[String(i.code).toLowerCase()]=i;byName[String(i.name).trim()]=i});
  const out=[],bad=[],n=months.length;
  String(txt||'').split(/\r?\n/).forEach((ln,ix)=>{
    if(!ln.trim())return;
    const cols=ln.split(/\t|;/).map(x=>x.trim()),key=cols[0],it=byCode[key.toLowerCase()]||byName[key];
    if(!it){bad.push('السطر '+(ix+1)+': بند غير معروف «'+key+'»');return}
    const nums=cols.slice(1).filter(x=>x!=='').map(num),m={};
    if(nums.length===1){const t=nums[0],b=Math.floor(t/n*100)/100;if(t>0)months.forEach((mm,i)=>{m[mm]=i===n-1?Math.round((t-b*(n-1))*100)/100:b})}
    else if(nums.length===n){nums.forEach((v,i)=>{if(v>0)m[months[i]]=v})}
    else{bad.push('السطر '+(ix+1)+': أعمدة غير مطابقة (إجمالي واحد أو '+n+' قيمة شهرية)');return}
    out.push({it,m});
  });
  return {out,bad};
};
A.bpps=()=>mdl('لصق موازنة من Excel — '+(BP.proj==='~'?'عام':pjn(BP.proj)),`<p class="mu full">الصق صفوفًا منسوخة من Excel: العمود الأول <b>كود البند</b> (أو اسمه كما في «بنود الموازنة»)، ثم إمّا <b>إجمالي واحد</b> يُوزَّع بالتساوي، أو <b>${BP.cur.months.length} قيمة شهرية</b> بالترتيب (${mlab(BP.cur.months[0])} ← ${mlab(BP.cur.months[BP.cur.months.length-1])}). تُطبَّق على المسودة ولا تُثبَّت إلا بعد «حفظ».</p>
  <div class="full"><textarea name="paste" rows="10" style="width:100%;box-sizing:border-box;font-family:monospace;direction:ltr" placeholder="D-COMP\t120000\nE-CARS\t1000\t1000\t1000 ..."></textarea></div>
  <div class="full">${(()=>{const L=ITEMS().filter(i=>i.active).slice(0,8).map(i=>esc(i.code)).join(' · ');return L?'<span class="mu">أمثلة على الأكواد: '+L+'</span>':''})()}</div>`,
  ()=>{const o=rd(),r=parsePaste(o.paste,BP.cur.months);
    if(r.bad.length){toast(r.bad.slice(0,3).join(' | ')+(r.bad.length>3?' …':''),1);return false}
    if(!r.out.length){toast('لا توجد صفوف صالحة',1);return false}
    const ed=(BP.ed[BP.proj]=BP.ed[BP.proj]||{});
    r.out.forEach(x=>{ed[x.it.id]={m:x.m}});
    BP.dirtyP[BP.proj]=true;render();toast('طُبّق '+r.out.length+' صف على المسودة؛ اضغط «حفظ» للتثبيت')});
A.bppc=()=>mdl('زيادة/تخفيض موازنة المشروع',`${fld('النسبة % (موجب = زيادة، سالب = تخفيض)','pct','10','number','full')}${sel('يشمل','kd',[['all','كل الأنواع'],['don','التبرعات فقط'],['exp','المصروفات فقط'],['ast','الأصول فقط']],'all','full')}`,
  ()=>{const o=rd(),p=parseFloat(o.pct);if(!isFinite(p)||p<=-100||p>1000){toast('نسبة غير صحيحة',1);return false}
    const k=1+p/100,ed=BP.ed[BP.proj]||{},ids=o.kd==='all'?null:new Set(ITEMS().filter(i=>i.kind===o.kd).map(i=>i.id));
    Object.keys(ed).forEach(id=>{if(ids&&!ids.has(id))return;Object.keys(ed[id].m).forEach(m=>{ed[id].m[m]=Math.round(ed[id].m[m]*k*100)/100})});
    BP.dirtyP[BP.proj]=true;render();toast('طُبّقت النسبة على المسودة؛ اضغط «حفظ» للتثبيت')});
A.bpcp=()=>{
  const src=projKeysList().filter(k=>k!==BP.proj&&Object.keys(BP.ed[k]||{}).some(id=>hasVal(k,id)));
  if(!src.length){toast('لا يوجد مشروع آخر بموازنة للنسخ منه',1);return}
  if(anyDirty()){toast('احفظ تعديلاتك أولًا ثم انسخ',1);return}
  mdl('نسخ موازنة مشروع إلى «'+(BP.proj==='~'?'عام':pjn(BP.proj))+'»',`${sel('نسخ من','from',src.map(k=>[k,pjn(k)]),src[0],'full')}${fld('نسبة زيادة/تخفيض %','pct','0','number','full')}<p class="mu full">يستبدل هذا الإجراء موازنة المشروع الحالي بنسخة من المصدر (بعد تطبيق النسبة).</p>`,
  async()=>{const o=rd(),j=await run('copyProjLines',{plan:BP.cur.plan.id,from:o.from,to:BP.proj,pct:+o.pct||0,ver:BP.cur.plan.ver},'تم نسخ الموازنة');if(j){await reloadCur(true);render()}return !!j});
};
A.bpn=()=>{const y=new Date().getFullYear();mdl('خطة موازنة جديدة',`${fld('اسم الخطة','name','موازنة '+y,'text','full')}${fld('من (يُقرَّب لأول الشهر)','from',y+'-01-01','date')}${fld('إلى (يُقرَّب لآخر الشهر)','to',y+'-12-31','date')}${fld('ملاحظات','note','','ta','full')}`,
  async()=>{const o=rd();if(!o.name.trim()){toast('أدخل اسم الخطة',1);return false}const j=await run('savePlan',o,'تم إنشاء الخطة');if(j&&j.id){setTimeout(()=>A.bpo(j.id),50)}return !!j})};
A.bpe=i=>{const p=PLANS().find(x=>x.id==i);if(!p)return;mdl('بيانات الخطة',`${fld('اسم الخطة','name',p.name,'text','full')}${fld('من','from',p.from,'date')}${fld('إلى','to',p.to,'date')}${fld('ملاحظات','note',p.note,'ta','full')}`,
  async()=>{const o=rd();const j=await run('savePlan',Object.assign(o,{id:i,ver:p.ver}),'تم الحفظ');if(j&&BP.cur&&BP.cur.plan.id===i){await reloadCur(true);render()}return !!j})};
A.bpd=i=>{const p=PLANS().find(x=>x.id==i);if(p&&confirm('حذف خطة المسودة '+p.no+' وكل أسطرها؟'))run('delPlan',{id:i},'تم الحذف')};
A.bpa=async i=>{
  const p=PLANS().find(x=>x.id==i)||(BP.cur&&BP.cur.plan);if(!p)return;
  if(anyDirty()){toast('احفظ تعديلات المشروعات أولًا',1);return}
  if(!confirm('اعتماد الخطة '+p.no+'؟ بعد الاعتماد تُقفل ولا تُعدَّل إلا بإصدار تعديل، وتصبح مرجع التقارير والرقابة.'))return;
  const ver=(BP.cur&&BP.cur.plan.id===i)?BP.cur.plan.ver:p.ver;
  const j=await run('approvePlan',{id:i,ver},'تم اعتماد الخطة');
  if(j&&BP.cur&&BP.cur.plan.id===i){try{await reloadCur(false);render()}catch(e){toast(e.message,1)}}
};
A.bprv=async i=>{if(!confirm('إنشاء إصدار تعديل (مسودة) من هذه الخطة؟ عند اعتماده يحلّ محلّها ويُحتفَظ بالأصل للمقارنة.'))return;const j=await run('revisePlan',{id:i},'تم إنشاء إصدار التعديل');if(j&&j.id)setTimeout(()=>A.bpo(j.id),50)};
const reasonDlg=(title,act,i,msg)=>{const p=PLANS().find(x=>x.id==i);if(!p)return;mdl(title,`${fld('السبب','reason','','ta','full')}`,async()=>{const o=rd();if(act==='reopenPlan'&&!o.reason.trim()){toast('اكتب السبب',1);return false}const j=await run(act,{id:i,ver:p.ver,reason:o.reason},msg);return !!j})};
A.bpf=i=>reasonDlg('إعادة الخطة للمسودة','reopenPlan',i,'أُعيدت الخطة للمسودة');
A.bpz=i=>reasonDlg('إغلاق الخطة','closePlan',i,'أُغلقت الخطة');
A.bpc=i=>{const p=PLANS().find(x=>x.id==i);if(!p)return;const y=+p.to.slice(0,4)+1;
  mdl('نسخ الخطة '+p.no,`${fld('اسم الخطة الجديدة','name','موازنة '+y,'text','full')}${fld('من','from',(+p.from.slice(0,4)+1)+p.from.slice(4),'date')}${fld('إلى','to',y+p.to.slice(4),'date')}${fld('زيادة/تخفيض %','pct','0','number','full')}<p class="mu full">يُنسخ النمط الشهري كما هو (ويتكرر دوريًا إن كانت المدة الجديدة أطول). تُنشأ الخطة كمسودة.</p>`,
  async()=>{const o=rd(),j=await run('copyPlan',{id:i,name:o.name,from:o.from,to:o.to,pct:+o.pct||0},'تم نسخ الخطة');if(j&&j.id)setTimeout(()=>A.bpo(j.id),50);return !!j})};
A.bpv=i=>{BR.plan=i;BR.res=null;BR.proj='all';A.go('c_bvr')};

/* =====================================================================
   ٣) تقرير الموازنة مقابل الفعلي: ملخص + ملخص المشروعات + شجرة البنود + الشهري + تفاصيل الأرقام
   ===================================================================== */
const BR={plan:'',proj:'all',mFrom:'',mTo:'',unb:false,zero:false,res:null,busy:false,err:'',init:false};
const barCol=(kind,p)=>p==null?'#bbb':kind==='don'?(p>=100?'var(--ok)':p>=60?'#2a5db0':'#d9a441'):(p>100?'#c0392b':p>=80?'#d9a441':'var(--ok)');
const bar=(kind,pct,act,com,plan)=>{
  const w=Math.max(0,Math.min(100,pct||0)),cw=(kind!=='don'&&plan>0&&com>0)?Math.max(0,Math.min(100-w,com/plan*100)):0;
  return `<div class="bp"><div class="bbar"><i style="width:${w}%;background:${barCol(kind,pct)}"></i>${cw?`<b style="inset-inline-start:${w}%;width:${cw}%" title="ارتباطات"></b>`:''}</div><span>${pc(pct)}</span></div>`;
};
const monthsOfPlan=p=>{const o=[];if(!p)return o;let y=+p.from.slice(0,4),m=+p.from.slice(5,7);const ey=+p.to.slice(0,4),em=+p.to.slice(5,7);while(y<ey||(y===ey&&m<=em)){o.push(y+'-'+String(m).padStart(2,'0'));m++;if(m>12){m=1;y++}}return o};
const curPlan=()=>{const id=BR.plan||(BR.res&&BR.res.plan&&BR.res.plan.id);return PLANS().find(p=>p.id===id)||(BR.res&&BR.res.plan)||null};
const filtersHtml=()=>{
  const L=PLANS(),p=curPlan(),ms=BR.res&&BR.res.months||monthsOfPlan(p);
  const pjO=[['all','كل المشروعات (إجمالي)'],['~','عام (بلا مشروع)']].concat(PJS().map(x=>[x.id,x.code+' · '+x.name+(x.active?'':' (موقوف)')]));
  return sel('الخطة','plan',L.map(x=>[x.id,x.no+' — '+x.name+(x.rev?' (تعديل '+x.rev+')':'')+' ['+x.st+']']),p?p.id:'','full').replace('<select','<select onchange="A.brpl(this.value)"')+
    sel('المشروع','proj',pjO,BR.proj||'all').replace('<select','<select onchange="A.brun()"')+
    sel('من شهر','mFrom',ms.map(m=>[m,mlab(m)+' ('+m+')']),BR.mFrom||ms[0]||'').replace('<select','<select onchange="A.brun()"')+
    sel('إلى شهر','mTo',ms.map(m=>[m,mlab(m)+' ('+m+')']),BR.mTo||ms[ms.length-1]||'').replace('<select','<select onchange="A.brun()"')+
    `<div><label class="chk"><input type="checkbox" name="unb"${BR.unb?' checked':''} onchange="A.brun()"> إظهار ما لا موازنة له (مشروعات بلا أسطر)</label><label class="chk"><input type="checkbox" name="zero"${BR.zero?' checked':''} onchange="A.brun()"> إظهار البنود الصفرية</label></div>
    <div style="display:flex;gap:6px;align-items:end;flex-wrap:wrap"><button class="b s g" data-a="brun">عرض</button><button class="b s" data-a="brpr" data-i="">طباعة</button><button class="b s" data-a="brpr" data-i="1">Excel</button></div>`;
};
const kpi=(k,t)=>{
  const don=k==='don';
  return `<div class="bkc" style="--kc:${KC[k]}"><h4>${KD[k]}</h4><div class="bkn">${fm(t.act)}</div>
    <div class="bks"><span>${don?'المستهدف':'الموازنة'}: <b>${fm(t.plan)}</b></span>${don?`<span>${t.gap>0?'متبقٍ للمستهدف':'فوق المستهدف'}: <b class="${don&&t.gap<=0?'gd':''}">${fm(Math.abs(t.gap))}</b></span>`:`<span>الارتباطات: <b>${fm(t.com)}</b></span>`}</div>
    ${bar(k,t.pct,t.act,t.com,t.plan)}
    <div class="bks">${don?`<span>إجمالي مستهدف الخطة: ${fm(t.planTot)}</span>`:`<span>المتاح: <b class="${t.avail<0?'ov':''}">${fm(t.avail)}</b></span><span>إجمالي الخطة: ${fm(t.planTot)}</span>`}</div></div>`;
};
const projSummary=res=>{
  const L=res.projects;
  const row=p=>{const k=p.kinds;return [`<a class="dd" data-a="brp" data-i="${esc(p.proj)}">${esc(p.code)} · ${esc(p.name)}</a>${p.hasPlan?'':' <span class="mu">(بلا موازنة)</span>'}`,
    fm(k.don.plan),fm(k.don.act),pc(k.don.pct),fm(k.exp.plan),fm(k.exp.act),fm(k.exp.com),`<span class="${k.exp.avail<0?'ov':''}">${fm(k.exp.avail)}</span>`,pc(k.exp.pct),fm(k.ast.plan),fm(k.ast.act),pc(k.ast.pct),fm(p.net.plan),`<b class="${p.net.act<0?'ov':''}">${fm(p.net.act)}</b>`]};
  const t=res.total,tr=['الإجمالي',fm(t.don.plan),fm(t.don.act),pc(t.don.pct),fm(t.exp.plan),fm(t.exp.act),fm(t.exp.com),`<span class="${t.exp.avail<0?'ov':''}">${fm(t.exp.avail)}</span>`,pc(t.exp.pct),fm(t.ast.plan),fm(t.ast.act),pc(t.ast.pct),fm(t.net.plan),`<b class="${t.net.act<0?'ov':''}">${fm(t.net.act)}</b>`];
  const h=['المشروع','مستهدف التبرعات','المحقق','%','موازنة المصروفات','الفعلي','الارتباطات','المتاح','%','موازنة الأصول','الفعلي','%','صافي مخطط','صافي فعلي'];
  return `<h3>ملخص المشروعات</h3><div style="overflow-x:auto" data-notf class="bt nw">${tbl(h,L.map(row).concat([tr])).replace('<table','<table data-ux="1"').replace(/<tr><td>الإجمالي/,'<tr class="tot"><td>الإجمالي')}</div>`;
};
const treeTbl=(kind,t,hasOrig)=>{
  const don=kind==='don';
  const H=[['البند'],hasOrig?['الأصلية']:null,[don?'المستهدف':'الموازنة'],[don?'المحقق':'الفعلي'],don?['الفرق']:['الارتباطات'],don?null:['المتاح'],[don?'التحقق':'الاستهلاك'],[don?'إجمالي مستهدف الخطة':'إجمالي موازنة الخطة'],[don?'المتبقي لبلوغ المستهدف':'المتبقي من الإجمالي']].filter(Boolean).map(x=>x[0]);
  const drill=(r,v,extra)=>(+v)?ddl('bdr',kind+'|'+r.id,fm(v),'عرض الحركات المكوِّنة'):'<span class="mu">—</span>';
  const rows=t.rows.map(r=>{
    const nm=`${indent(r.depth)}${r.group?'<b>':''}${esc(r.name)}${r.group?'</b>':''}${r.active?'':' <span class="mu">(موقوف)</span>'}${r.unalloc>0.004?` <span class="mu" title="مستهدف المجموعة أكبر من مجموع فروعها">· غير موزّع ${fm(r.unalloc)}</span>`:''}${r.unalloc<-0.004?` <span class="ov" title="مجموع الفروع يتجاوز مستهدف المجموعة">· الفروع تتجاوز المجموعة ${fm(-r.unalloc)}</span>`:''}`;
    const cells=[nm];
    if(hasOrig)cells.push(fz(r.orig));
    cells.push(fz(r.plan),drill(r,r.act));
    if(don)cells.push(`<span class="${r.gap<=0&&r.plan>0?'gd':''}">${r.plan||r.act?fm(r.gap):'<span class="mu">—</span>'}</span>`);
    else cells.push((+r.com)?ddl('bdr',kind+'|'+r.id,fm(r.com),'عرض أوامر التوريد'):'<span class="mu">—</span>',r.un?'<span class="mu">—</span>':`<span class="${r.avail<0?'ov':''}">${r.plan||r.act||r.com?fm(r.avail):'<span class="mu">—</span>'}</span>`);
    cells.push(r.un?'<span class="mu">خارج الخطة</span>':(r.plan>0?bar(kind,don?r.pct:r.pct,r.act,r.com,r.plan):(r.act>0&&!don?'<span class="ov">بلا موازنة</span>':'<span class="mu">—</span>')));
    cells.push(fz(r.planTot),`<span class="${r.remTot<0?'ov':''}">${r.planTot||r.actCum?fm(r.remTot):'<span class="mu">—</span>'}</span>`);
    const cls=r.group?'grp':r.un?'unm':'';
    return `<tr class="${cls}">`+cells.map((c,i)=>`<td${i?' class="n"':''}>${c}</td>`).join('')+'</tr>';
  });
  const T=t.tot,tc=['الإجمالي — '+KD[kind]];
  if(hasOrig)tc.push(fm(T.orig||0));
  tc.push(fm(T.plan),fm(T.act));
  if(don)tc.push(fm(T.gap));else tc.push(fm(T.com),`<span class="${T.avail<0?'ov':''}">${fm(T.avail)}</span>`);
  tc.push(bar(kind,T.pct,T.act,T.com,T.plan),fm(T.planTot),fm(T.remTot));
  rows.push('<tr class="tot">'+tc.map((c,i)=>`<td${i?' class="n"':''}>${c}</td>`).join('')+'</tr>');
  return `<h3 style="color:${KC[kind]}">${KD[kind]}</h3><div style="overflow-x:auto" data-notf class="bt nw"><table data-ux="1"><thead><tr>${H.map((h,i)=>`<th${i?' class="n"':''}>${h}</th>`).join('')}</tr></thead><tbody>${t.rows.length?rows.join(''):`<tr><td colspan="${H.length}" style="text-align:center" class="mu">لا توجد حركة أو موازنة لهذا النوع في النطاق المختار</td></tr>`}</tbody></table></div>`;
};
const monthlyTbl=res=>{
  const M=res.monthly,ms=M.months,i0=ms.indexOf(res.mFrom),i1=ms.indexOf(res.mTo);
  const rows=[];
  KK.forEach(k=>{
    const pl=M[k].plan,ac=M[k].act,mx=Math.max(1,...pl,...ac);
    rows.push(`<tr><td><b style="color:${KC[k]}">${KD[k]}</b> — ${k==='don'?'المستهدف':'الموازنة'}</td>${pl.map((v,i)=>`<td class="n">${fz(v)}</td>`).join('')}<td class="n"><b>${fm(arrSum(pl))}</b></td></tr>`);
    rows.push(`<tr><td>${k==='don'?'المحقق':'الفعلي'}</td>${ac.map((v,i)=>`<td class="n">${fz(v)}</td>`).join('')}<td class="n"><b>${fm(arrSum(ac))}</b></td></tr>`);
    rows.push(`<tr><td class="mu">رسم</td>${pl.map((v,i)=>`<td><div class="bmb" title="${mlab(ms[i])}"><i style="height:${Math.round(v/mx*34)}px"></i><b style="height:${Math.round(ac[i]/mx*34)}px;background:${KC[k]}"></b></div></td>`).join('')}<td></td></tr>`);
  });
  return `<h3>التوزيع الشهري (الخطة مقابل الفعلي)</h3><div style="overflow-x:auto" data-notf class="bt nw"><table data-ux="1"><thead><tr><th>البند</th>${ms.map((m,i)=>`<th class="n"${i>=i0&&i<=i1?' style="background:var(--s);box-shadow:inset 0 -3px 0 var(--a)"':''}>${mlab(m)}</th>`).join('')}<th class="n">الإجمالي</th></tr></thead><tbody>${rows.join('')}</tbody></table></div><div class="mu" style="margin-top:4px">العمود المظلَّل = الأشهر المحسوبة في التقرير.</div>`;
};
const repHtml=()=>{
  if(!PLANS().length)return '<div class="bnote">لا توجد خطط موازنة بعد. أنشئ خطة من شاشة «الموازنات» (بعد تكويد البنود من «بنود الموازنة»).</div>';
  if(BR.busy&&!BR.res)return '<p class="mu">جارٍ الحساب…</p>';
  if(BR.err&&!BR.res)return `<div class="bnote w">${esc(BR.err)}</div>`;
  const res=BR.res;if(!res)return '<p class="mu">اضغط «عرض».</p>';
  if(!res.plan)return '<div class="bnote">اختر خطة موازنة.</div>';
  const p=res.plan,hasOrig=!!p.orig,T=res.total,single=res.scope.single;
  const out=res.outside,outTxt=(out.don||out.exp||out.ast)&&!BR.unb&&!single?`<div class="bnote w">يوجد فعلي خارج المشروعات المشمولة بالخطة: ${KK.filter(k=>out[k]).map(k=>KD[k]+' '+fm(out[k])).join(' · ')} — فعّل «إظهار ما لا موازنة له» لعرضه.</div>`:'';
  return `<div class="bnote"><b>${esc(p.no)} — ${esc(p.name)}</b> ${stB(p.st)}${p.rev?` <span class="bchip">تعديل ${p.rev}</span>`:''} · الفترة المحسوبة: <b>${mlab(res.mFrom)}</b> ← <b>${mlab(res.mTo)}</b> (أشهر كاملة) · النطاق: <b>${esc(res.scope.name)}</b>${hasOrig?` · المقارنة بالموازنة الأصلية (${esc(p.orig)})`:''}
    ${p.st!=='معتمدة'?`<div class="ov">⚠ هذه الخطة ${esc(p.st)}${p.st==='مسودة'?' — أرقامها غير ملزمة ولا تعمل بها الرقابة':''}.</div>`:''}
    ${res.cfg.ctl==='off'?'<div class="mu">الرقابة على الموازنة متوقفة — الأرقام للمتابعة فقط.</div>':''}</div>
    <div class="bkg">${KK.map(k=>kpi(k,T[k])).join('')}
    <div class="bkc" style="--kc:#6b4bb8"><h4>صافي النتيجة (تبرعات − مصروفات)</h4><div class="bkn ${T.net.act<0?'ov':''}">${fm(T.net.act)}</div><div class="bks"><span>المخطط للفترة: <b>${fm(T.net.plan)}</b></span><span>الفرق: <b class="${T.net.act-T.net.plan<0?'ov':'gd'}">${fm(T.net.act-T.net.plan)}</b></span></div>
    <div class="bks"><span>تغطية التبرعات للمصروفات: <b>${T.exp.act>0?pc(Math.round(T.don.act/T.exp.act*1000)/10):'—'}</b></span></div></div></div>
    ${outTxt}${res.projects.length>1||!single?projSummary(res):''}
    ${KK.map(k=>treeTbl(k,res.tree[k],hasOrig)).join('')}${monthlyTbl(res)}`;
};
const repAll=()=>`<div class="db" id="brf">${filtersHtml()}</div><div id="brr" style="margin-top:10px">${repHtml()}</div>`;
V.c_bvr=()=>{
  if(!BR.res&&!BR.busy&&!BR.err&&PLANS().length&&!BD().needSetup)setTimeout(()=>A.brun(),0);
  return head('تقرير الموازنة مقابل الفعلي')+needSetup()+`<div class="box" id="brx">${repAll()}</div>`;
};
A.brpl=v=>{BR.plan=v;BR.mFrom='';BR.mTo='';BR.res=null;BR.init=false;A.brun()};
A.brp=k=>{BR.proj=k;A.brun()};
A.brun=async()=>{
  if($('#brf')&&BR.init){const o=rd('#brf');BR.proj=o.proj||BR.proj||'all';BR.mFrom=o.mFrom||BR.mFrom;BR.mTo=o.mTo||BR.mTo;BR.unb=!!$('#brf [name=unb]').checked;BR.zero=!!$('#brf [name=zero]').checked} // أول تشغيل: الخطة والفترة الافتراضيتان من الخادم لا من قيم القوائم
  BR.busy=true;BR.err='';const x0=$('#brr');if(x0&&BR.res)x0.style.opacity='.5';
  try{
    BR.res=await api('budRep',{plan:BR.plan||undefined,proj:BR.proj==='all'?undefined:BR.proj,mFrom:BR.mFrom||undefined,mTo:BR.mTo||undefined,unb:BR.unb?'1':undefined,zero:BR.zero?'1':undefined});
    if(BR.res.plan){BR.plan=BR.res.plan.id;BR.mFrom=BR.res.mFrom;BR.mTo=BR.res.mTo}
  }catch(e){BR.err=e.message;toast(e.message,1)}
  BR.busy=false;BR.init=true;const x=$('#brx');if(x)x.innerHTML=repAll();
};
A.brpr=x=>{
  if(!BR.res||!BR.res.plan){toast('اعرض التقرير أولًا',1);return}
  const r=BR.res,h=(typeof printHead==='function'?printHead('تقرير الموازنة مقابل الفعلي'):'<h2>تقرير الموازنة مقابل الفعلي</h2>')+`<p>الخطة: ${esc(r.plan.no)} — ${esc(r.plan.name)} · الفترة: ${esc(r.mFrom)} إلى ${esc(r.mTo)} · النطاق: ${esc(r.scope.name)}</p>`+$('#brr').innerHTML+(typeof printFoot==='function'?printFoot():'');
  docOut(h,'تقرير الموازنة',x?1:0);
};
// تفاصيل رقم: أسطر الدفتر المكوِّنة + أوامر التوريد المرتبطة
A.bdr=async s=>{
  const [kind,item]=String(s).split('|'),r=BR.res;if(!r||!r.plan)return;
  try{
    const j=await api('budDrill',{plan:r.plan.id,proj:BR.proj==='all'?undefined:BR.proj,kind,item,mFrom:r.mFrom,mTo:r.mTo,unb:BR.unb?'1':undefined});
    const it=iMap()[item],nm=item==='__none'?'مصروفات غير مبوّبة':(it?it.name:'—');
    const L=j.rows.map(x=>[esc(x.date),esc(x.no),esc(x.jt),esc(x.acc)+(x.src?`<div class="mu">${esc(x.src)}</div>`:''),esc(x.proj),esc(x.memo||x.jmemo||x.ref),`<b>${f(x.amt)}</b>`]);
    const C=j.commits.map(x=>[esc(x.doc==='PO'?'أمر توريد':'طلب شراء'),esc(x.no),esc(x.date),esc(x.desc),esc(x.proj),`<b>${f(x.amt)}</b>`]);
    mdl(KD[kind]+' — '+nm,`<div class="full"><div class="bnote"><b>${j.n}</b> حركة بإجمالي <b>${f(j.total)}</b> للفترة ${esc(j.from)} → ${esc(j.to)}${j.truncated?' <span class="ov">(عُرض أحدث 500 سطر فقط)</span>':''}</div>
      <div data-notf style="overflow-x:auto">${tbl(['التاريخ','القيد','النوع','الحساب','المشروع','البيان','المبلغ'],L)}</div>
      ${C.length?`<h3>الارتباطات المفتوحة (لم تُستلم بعد)</h3><div data-notf>${tbl(['المستند','الرقم','التاريخ','البيان','المشروع','القيمة'],C)}</div>`:''}</div>`);
  }catch(e){toast(e.message,1)}
};

/* =====================================================================
   ٤) رقابة الموازنة (إعدادات) + ترحيل الموازنات القديمة
   ===================================================================== */
V.c_bct=()=>{
  const c=CFGB(),leg=BD().legacy||0,am=isAM();
  const chk=(n,v,t)=>`<label class="chk"><input type="checkbox" name="${n}"${v?' checked':''}${am?'':' disabled'}> ${t}</label>`;
  return head('رقابة الموازنة')+needSetup()+`<div class="box"><h3>الرقابة على الصرف مقابل الموازنة المعتمدة</h3>
  <div class="bnote">تعمل الرقابة على <b>الخطط المعتمدة فقط</b>، وعلى المشروعات التي لها أسطر في الخطة. يُقاس المتاح بـ: <b>موازنة البند − الفعلي من دفتر الأستاذ − الارتباطات</b> (أوامر التوريد المعتمدة غير المستلمة). تُفحص أيضًا البنود الأبوية ذات المستهدف الصريح وإجمالي مصروفات المشروع.</div>
  <div class="db" id="bcf">
    ${sel('وضع الرقابة','mode',[['off','بدون رقابة (التقارير فقط)'],['warn','تنبيه فقط: تُنفَّذ العملية مع تحذير وإشعار للمديرين'],['block','منع التجاوز: تُرفض العملية عند تجاوز الموازنة']],c.ctl,'full')}
    ${sel('أساس الرقابة','basis',[['total','كامل مدة الخطة (سقف إجمالي للبند)'],['ytd','تراكمي حتى شهر العملية (يحترم التوزيع الشهري للموازنة)']],c.basis,'full')}
    ${sel('الصرف على بند بلا موازنة داخل مشروع له موازنة','unb',[['ignore','السماح'],['warn','تنبيه'],['block','منع (في وضع المنع فقط)']],c.unb,'full')}
    <div class="full">${chk('pr',c.pr,'احتساب طلبات الشراء المعتمدة غير المحوّلة لأمر توريد كارتباط')}${chk('tot',c.tot,'رقابة إجمالي مصروفات المشروع (تشمل المصروفات غير المبوّبة في بنود)')}</div>
  </div>${am?'<div style="margin-top:10px"><button class="b g" data-a="bcs">حفظ الإعدادات</button></div>':'<p class="mu">الإعدادات للمديرين فقط.</p>'}</div>
  <div class="box"><h3>أين تعمل الرقابة؟</h3><ul style="line-height:2;margin:0;padding-inline-start:20px">
    <li><b>طلب الشراء</b>: عند الاعتماد — تنبيه فقط (لا يُمنع).</li>
    <li><b>أمر التوريد</b>: عند الاعتماد — يُمنع في وضع المنع.</li>
    <li><b>القيود اليدوية وسندات الصرف</b>: عند الترحيل — مصروفات وأصول.</li>
    <li><b>فواتير المشتريات المباشرة</b>: عند الترحيل — مصروفات وأصول.</li>
    <li><b>اقتناء الأصول الثابتة نقدًا</b>: مقابل موازنة الأصول.</li>
    <li><b>الرواتب والاستهلاك المخزني وبقية الحركات</b>: تدخل الفعلي تلقائيًا من دفتر الأستاذ دون منع، فتظهر في التقرير (الرواتب تُحمَّل على مشروع الموظف).</li>
    <li><b>التبرعات</b>: تُقاس بالتقرير فقط (لا رقابة عليها لأنها مستهدف وليست سقفًا).</li>
  </ul></div>
  ${leg&&am?`<div class="box"><h3>الموازنات القديمة</h3><div class="bnote w">يوجد <b>${leg}</b> بند بالنموذج القديم (فرع + حساب + فترة). يمكن ترحيل البنود المحددة بحساب مصروف إلى بنود وخطط <b>مسودة</b> للمراجعة والاعتماد (بنود «إجمالي الفرع» لا تُرحَّل لأن الإجمالي يُحسب الآن من البنود). يتوقف العمل بالموازنات القديمة بعد الترحيل.</div><button class="b g" data-a="bmg">ترحيل الموازنات القديمة</button></div>`:''}`;
};
A.bcs=()=>{const o=rd('#bcf');return run('saveBudCfg',{mode:o.mode,basis:o.basis,unb:o.unb,pr:!!$('#bcf [name=pr]').checked,tot:!!$('#bcf [name=tot]').checked},'تم حفظ إعدادات الرقابة')};
A.bmg=async()=>{if(!confirm('ترحيل الموازنات القديمة إلى بنود وخطط مسودة؟'))return;const j=await run('budMigrate',{},'تم الترحيل');if(j)toast('رُحِّل '+j.moved+' بند في '+j.plans+' خطة (تخطّي '+j.skipped+')')};

/* ---------- لمحة الموازنة في لوحة تحكم الحسابات (للخطة المعتمدة الجارية) ---------- */
const dashPlan=()=>{const t=today();return PLANS().find(p=>p.st==='معتمدة'&&p.from<=t&&p.to>=t)};
const dashHtml=res=>{
  if(!res||!res.plan)return '';
  const T=res.total;
  return `<h3>الموازنة — ${esc(res.plan.name)} <span class="mu">(${esc(mlab(res.mFrom))} ← ${esc(mlab(res.mTo))} · ${esc(res.scope.name)})</span></h3>
  <div class="bkg">${KK.map(k=>kpi(k,T[k])).join('')}</div>
  <div><button class="b s g" data-a="dgo" data-i="c_bvr">تقرير الموازنة مقابل الفعلي</button></div>`;
};
const dashLoad=async()=>{
  const pl=dashPlan(),el=$('#bdash');if(!pl||!el)return;
  const c=window.BUD&&BUD.dash;
  if(c&&c.plan===pl.id&&Date.now()-c.t<120000){el.innerHTML=dashHtml(c.res);return}
  try{const res=await api('budRep',{plan:pl.id});BUD.dash={t:Date.now(),plan:pl.id,res};const e2=$('#bdash');if(e2)e2.innerHTML=dashHtml(res)}
  catch(e){const e2=$('#bdash');if(e2)e2.remove()}
};
if(typeof V.c_dash==='function'){
  const baseDash=V.c_dash;
  V.c_dash=()=>{
    const h=baseDash();
    if(!dashPlan())return h;
    setTimeout(dashLoad,0);
    const box='<div class="box" id="bdash"><p class="mu">جارٍ تحميل لمحة الموازنة…</p></div>';
    return /<p class="mu">/.test(h)?h.replace(/<p class="mu">/,box+'<p class="mu">'):h+box;
  };
}

window.BUD={BP,BR,BI,dash:null}; // حالة الشاشات (للتشخيص والاختبار)
})();
