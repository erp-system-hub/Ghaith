/* =====================================================================
   وحدة «الاعتمادات»: صندوق الاعتمادات الموحّد + سلاسل الاعتماد (الطالب ← المصرح ← المنفذ) لكل مستندات المديولات + التفويض + السجل والمؤشرات + مسار الاعتماد داخل كل مستند
   المنطق كله في الخادم (Approvals.gs)؛ هنا العرض فقط
   ===================================================================== */
(()=>{
const ST={T:null,loading:0,err:'',H:null,hl:0,days:90,tab:'list',q:'',kind:'',sort:'old',sel:new Set(),at:0};
const uN=n=>{const u=(D.users||[]).find(x=>x.username===n),p=u?null:((D.ap&&D.ap.ppl)||[]).find(x=>x[0]===n);return u?u.name:p?p[1]:n};
const AP=()=>D.ap||{kinds:[],rules:[],deleg:[],n:0,mine:false};
const adm=()=>D.user&&D.user.role==='admin';
const KD=k=>(AP().kinds||[]).find(x=>x.kind===k)||{kind:k,label:k,app:'ap'};
const prN=id=>id==='@admin'?'مدير النظام':((D.profiles||[]).find(x=>x.id==id)||{name:id}).name;
const rr=()=>{if(['ap_in','ap_cfg','ap_dl','ap_hist'].includes(view)&&!UX.home)render()};
const age=h=>h<1?'منذ دقائق':h<24?'منذ '+Math.round(h)+' ساعة':'منذ '+Math.round(h/24)+' يوم';
const hrT=h=>h==null?'—':h<1?'أقل من ساعة':h<48?Math.round(h*10)/10+' ساعة':Math.round(h/24*10)/10+' يوم';
const amt=x=>x.amount?(KD(x.kind).unit?x.amount+' '+KD(x.kind).unit:f(x.amount)+' <small>ج.م</small>'):'';
const ini=n=>esc((String(n||'؟').replace(/^دور: /,'').trim()[0]||'؟'));
const loadIn=force=>{if(force){ST.T=null;ST.err=''}if(!ST.T&&!ST.loading&&!ST.err){ST.loading=1;const v=D.v;api('wfInbox').then(j=>{ST.T=j;ST.v=v;ST.loading=0;rr()}).catch(e=>{ST.loading=0;ST.err=e.message;rr()})}return ST.T};
const reload=()=>{ST.T=null;ST.err='';rr()};
MOD_ORDER.splice(1,0,'ap');
MODS.ap={title:'الاعتمادات',has:()=>!!D.user&&(adm()||AP().mine),
 nav:()=>{const n=[['ap_in','صندوق الاعتمادات']];if(adm()||AP().app)n.push(['ap_dl','التفويض']);if(adm()){n.push(['ap_cfg','سلاسل الاعتماد']);n.push(['ap_hist','السجل والمؤشرات'])}return n}};

/* ================================ صندوق الاعتمادات ================================ */
const TABS=()=>{const T=ST.T||{};return [['list','دوري الآن','مستندات وصلت إلى خطوتك في سلسلة اعتماد'],['one','اعتماد بخطوة واحدة','مستندات بلا سلسلة، ولديك صلاحية اعتمادها'],['sent','أرسلتها','مستنداتك التي تنتظر قرار غيرك']].concat(adm()?[['all','كل الجاري','كل ما يمر بالسلاسل الآن في السيستم']]:[]).concat([['done','قراراتي','آخر ما اعتمدته أو رفضته']]).map(t=>t.concat((T[t[0]]||[]).length))};
const key=x=>x.kind+'|'+x.doc;
const rows=()=>{const q=nz(ST.q);return ((ST.T||{})[ST.tab]||[]).filter(x=>(!ST.kind||x.kind===ST.kind)&&(!q||nz([x.no,x.desc,x.byName,uN(x.by),x.chain,x.proj,(x.info||[]).map(i=>i[1]).join(' '),x.amount].join(' ')).includes(q))).sort((a,b)=>ST.tab==='done'?0:ST.sort==='amt'?b.amount-a.amount:ST.sort==='new'?a.hrs-b.hrs:(b.late?1:0)-(a.late?1:0)||b.hrs-a.hrs)};
const pick=i=>{const T=ST.T||{};for(const k of ['list','one','sent','all'])for(const x of T[k]||[])if(key(x)===i)return x;return null};
const steps=x=>x.pr&&x.pr.length?`<ol class="wa-st">${x.pr.map(p=>`<li class="${p.s===2?'ok':p.s===1?'now':''}"><i>${p.s===2?svg('ok',11):''}</i><span>${esc(p.n)}</span></li>`).join('')}</ol>`:'';
const canDo=x=>x.mine||(ST.tab==='one'&&tl('ap_in')!=='r'); // من عليه الدور في السلسلة يقرّر مهما كانت صلاحيات دوره
/* أثر العملية قبل اعتمادها: حركة المخزن والقيد المحاسبي كما سيُسجَّلان */
const effH=e=>e?`${e.warn?`<div class="wf-w">${esc(e.warn)}</div>`:''}${e.st?`<h4>الحركة المخزنية</h4>${tbl(['الصنف','المخزن','الكمية'].concat(e.st.r[0].length>4?['القيمة']:[]),e.st.r.map(x=>[esc(x[0]),esc(x[2]),`<b>${x[3]>0?'وارد ':'صرف '}${Math.abs(x[3]).toLocaleString('en-US')}</b> ${esc(x[1])}`].concat(x.length>4?[f(Math.abs(x[4]))]:[])))}${e.st.more?`<p class="mu">و${e.st.more} صنفًا آخر</p>`:''}`:''}${e.je?`<h4>القيد المحاسبي</h4>${tbl(['الحساب','مدين','دائن','المشروع'],e.je.r.map(x=>[esc(x[0]),x[1]?f(x[1]):'—',x[2]?f(x[2]):'—',esc(x[3]||'—')]))}${e.je.more?`<p class="mu">و${e.je.more} سطرًا آخر</p>`:''}`:''}`:'';
const dsc=x=>x.op&&x.no?esc(x.desc).replace(esc(x.no),`<bdi style="white-space:nowrap">${esc(x.no)}</bdi>`):esc(x.desc);
const infH=L=>(L||[]).map(n=>`<div class="${String(n[1]).length>40?'w':''}"><small>${esc(n[0])}</small><b>${esc(n[1])}</b></div>`).join('');
A.opx=async i=>{if(await ask('سحب هذه العملية؟\nلن تُنفَّذ، ويمكنك تسجيلها من جديد.')){document.querySelectorAll('dialog.sht').forEach(d=>d.close());ST.T=null;return run('cancelOp',{id:i},'تم سحب العملية')}};
const card=x=>{const k=key(x),kd=KD(x.kind),act=canDo(x)&&ST.tab!=='sent',on=ST.sel.has(k);
  return `<article class="wa-c${on?' on':''}${x.late?' late':''}" data-m="${kd.app}">${act?`<label class="wa-ck"><input type="checkbox" data-wsel="${esc(k)}"${on?' checked':''} aria-label="تحديد ${esc(x.desc)}"></label>`:''}
   <button type="button" class="wa-ic" data-a="wad" data-i="${esc(k)}" aria-label="تفاصيل ${esc(x.desc)}">${svg(kd.app,20)}</button>
   <div class="wa-b" data-a="wad" data-i="${esc(k)}"><div class="wa-t"><b>${dsc(x)}</b>${x.amount?`<strong>${amt(x)}</strong>`:''}</div>
    <div class="wa-m"><span>${esc(x.byName||uN(x.by)||'—')}</span><span>${age(x.hrs)}</span>${x.proj?`<span>${esc(x.proj)}</span>`:''}${x.late?`<span class="er">تجاوز المدة (${x.sla} ساعة)</span>`:''}${x.levelName?`<span>الخطوة: ${esc(x.levelName)}${x.need?' '+esc(x.need):''}</span>`:''}${ST.tab==='sent'||ST.tab==='all'?`<span>عند: ${esc((x.who||[]).slice(0,3).join('، ')||'مدير '+(UX.title?UX.title(kd.app):kd.label))}</span>`:''}</div>
    ${(x.info||[]).length?`<p>${x.info.slice(0,2).map(i=>`<span>${esc(i[0])}:</span> ${esc(i[1])}`).join(' &nbsp; ')}</p>`:''}${steps(x)}${x.blk?`<div class="wf-w">${esc(x.blk)}</div>`:''}</div>
   <div class="wa-x">${act?`<button class="b s" data-a="api1" data-i="${esc(k)}">${okT(x)}</button>${x.rej?`<button class="b s o" data-a="apr1" data-i="${esc(k)}">رفض</button>`:''}`:ST.tab==='sent'?(x.op?`<button class="b s o" data-a="opx" data-i="${esc(x.doc)}">سحب</button>`:''):`<small class="mu">${x.early?'الدور على غيرك':x.blk?'فوق حدّك المالي':'للمتابعة'}</small>`}<button class="b s o wa-mo" data-a="wam" data-i="${esc(k)}" aria-label="المزيد">${'<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><circle cx="3" cy="8" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="13" cy="8" r="1.5"/></svg>'}</button></div></article>`};
const doneT=L=>`<div class="box">${tbl(['التاريخ','المستند','النوع','القرار','المرحلة','بعد','ملاحظة'],L.map(x=>[esc(String(x.at).slice(0,16).replace('T',' ')),`<b>${esc(x.no||x.doc)}</b>`,esc(KD(x.kind).label),st(x.act,/رفض/.test(x.act)?'er':/إعادة/.test(x.act)?'wn':'ok'),esc(x.stage||'—'),x.hrs===''?'—':hrT(+x.hrs),esc(x.note||'—')]))}</div>`;
V.ap_in=()=>{const fresh=ST.T&&ST.v===D.v;if(ST.T&&!fresh&&!ST.loading){ST.loading=1;const v=D.v;api('wfInbox').then(j=>{ST.T=j;ST.v=v;ST.loading=0;rr()}).catch(()=>{ST.loading=0})}
  const T=ST.T||loadIn();
  if(ST.err)return `<div class="tb"><h2>صندوق الاعتمادات</h2></div><div class="box">تعذّر التحميل: ${esc(ST.err)} <button class="b s o" data-a="apre">إعادة المحاولة</button></div>`;
  if(!T)return `<div class="tb"><h2>صندوق الاعتمادات</h2></div><div class="sk" style="height:86px"></div><div class="sk" style="height:86px"></div><div class="sk" style="height:86px"></div>`;
  if(!ST.auto){ST.auto=1;if(!T.list.length&&T.one.length)ST.tab='one'}
  const TB=TABS(),L=rows(),src=T[ST.tab]||[],ks=[...new Set(src.map(x=>x.kind))],late=T.list.filter(x=>x.late).length;ST.sel.forEach(k=>{if(!src.some(x=>key(x)===k))ST.sel.delete(k)});
  const cur=TB.find(t=>t[0]===ST.tab);
  return `<div class="tb"><h2>صندوق الاعتمادات</h2>${ST.tab==='done'?'':`<input placeholder="بحث..." value="${esc(ST.q)}" oninput="wfQ(this)">`}<button class="b o" data-a="apre">${svg('ref',16)} تحديث</button></div>
  <div class="wa-tabs" role="tablist">${TB.map(t=>`<button role="tab" aria-selected="${t[0]===ST.tab}" class="${t[0]===ST.tab?'on':''}" data-a="aptab" data-i="${t[0]}"><b>${t[3]}</b><span>${t[1]}</span>${t[0]==='list'&&late?`<em>${late} متأخر</em>`:''}</button>`).join('')}</div>
  ${ST.tab==='done'?doneT(T.done||[]):`<div class="wa-f">${ks.length>1?`<button class="wa-k${ST.kind?'':' on'}" data-a="apk" data-i="">الكل ${src.length}</button>`+ks.map(k=>`<button class="wa-k${ST.kind===k?' on':''}" data-a="apk" data-i="${k}">${esc(KD(k).label)} ${src.filter(x=>x.kind===k).length}</button>`).join(''):`<span class="mu">${cur[2]}</span>`}
    ${src.length>1?`<select class="wa-s" aria-label="الترتيب" onchange="wfSort(this.value)">${[['old','الأقدم أولًا'],['new','الأحدث أولًا'],['amt','الأعلى مبلغًا']].map(o=>`<option value="${o[0]}"${ST.sort===o[0]?' selected':''}>${o[1]}</option>`).join('')}</select>`:''}</div>
   ${(ST.tab==='list'||ST.tab==='one')&&L.length>1?`<label class="chk wa-all"><input type="checkbox" onchange="wfAll(this.checked)"${ST.sel.size&&L.every(x=>ST.sel.has(key(x)))?' checked':''}> تحديد الكل (${L.length})</label>`:''}
   <div class="wa-l">${L.length?L.map(card).join(''):`<div class="box empty"><b>${ST.q||ST.kind?'لا نتائج بهذا الفلتر':ST.tab==='sent'?'لا شيء من مستنداتك ينتظر قرارًا':'لا شيء ينتظرك الآن'}</b>${ST.tab==='list'?'عند وصول مستند إلى خطوتك يظهر هنا ويصلك إشعار.':''}</div>`}</div>`}
  <div class="wa-bar" id="wabar"${ST.sel.size?'':' hidden'}>${bar()}</div>`};
const bar=()=>{const S=[...ST.sel].map(pick).filter(Boolean),t=S.reduce((s,x)=>s+(KD(x.kind).unit?0:x.amount),0);return `<b>${S.length} محدد</b>${t?`<span>${f(t)} ج.م</span>`:''}<span class="sp"></span><button class="b" data-a="apbk" data-i="ok">اعتماد</button><button class="b o" data-a="apbk" data-i="no">رفض</button><button class="b o" data-a="apbk" data-i="ret">إعادة للتعديل</button><button class="b o" data-a="apcl" aria-label="إلغاء التحديد">إلغاء</button>`};
const selUp=()=>{const b=$('#wabar');if(b){b.hidden=!ST.sel.size;b.innerHTML=bar()}$$('.wa-c').forEach(c=>{const i=c.querySelector('[data-wsel]');if(i){i.checked=ST.sel.has(i.dataset.wsel);c.classList.toggle('on',i.checked)}})};
document.addEventListener('change',e=>{const i=e.target.closest&&e.target.closest('[data-wsel]');if(!i)return;if(i.checked)ST.sel.add(i.dataset.wsel);else ST.sel.delete(i.dataset.wsel);selUp()});
window.wfAll=v=>{ST.sel.clear();if(v)rows().slice(0,60).forEach(x=>ST.sel.add(key(x)));selUp()};
window.wfSort=v=>{ST.sort=v;rr()};
window.wfQ=e=>{ST.q=e.value;const l=$('.wa-l');if(l){const L=rows();l.innerHTML=L.length?L.map(card).join(''):'<div class="box empty"><b>لا نتائج بهذا البحث</b></div>'}};
A.aptab=k=>{ST.tab=k;ST.kind='';ST.sel.clear();rr()};A.apk=k=>{ST.kind=k;ST.sel.clear();rr()};A.apre=reload;A.apcl=()=>{ST.sel.clear();selUp()};

/* تنفيذ القرار: مستند واحد أو أكثر، على دفعات، ونتيجة كل مستند مستقلة */
const decide=async(L,dec,note)=>{const res=[],H=L.length>4?ldrHold(dec==='ok'?'جارٍ الاعتماد':'جارٍ التنفيذ'):null;
  try{for(let i=0;i<L.length;i+=8){if(H)H.set(i,L.length);const j=await api('wfBulk',{dec,note,items:L.slice(i,i+8).map(x=>({kind:x.kind,doc:x.doc,ver:x.ver}))});res.push(...j.res)}}catch(e){toast(e.message,1)}finally{if(H)H.end()}
  ST.sel.clear();ST.T=null;await load(1);rr();const bad=res.filter(r=>!r.ok),ok=res.filter(r=>r.ok);
  if(L.length===1){const r=res[0];if(r)toast(r.ok?'✓ '+r.msg+(r.warn?' — '+r.warn:''):r.msg,!r.ok);return !!(r&&r.ok)}
  if(!res.length)return false;
  if(!bad.length){toast('✓ '+ok.length+' مستندًا: تم بنجاح');return true}
  sheet('نتيجة التنفيذ',`<p>تم ${ok.length}، وتعذّر ${bad.length}:</p><div class="wa-r">${bad.map(r=>`<div><b>${esc(r.no||r.doc)}</b><span>${esc(r.msg)}</span></div>`).join('')}</div>`);return true};
const askNote=(title,L,dec)=>new Promise(res=>{const need=dec!=='ok',one=L.length===1?L[0]:null;let v=null;
  const d=sheet(title,`${one?`<div class="wa-sum"><b>${esc(one.desc)}</b>${one.amount?`<strong>${amt(one)}</strong>`:''}<small>${esc(one.byName||uN(one.by))}${one.levelName?' — الخطوة: '+esc(one.levelName):''}</small></div>`:`<div class="wa-sum"><b>${L.length} مستندًا</b><strong>${f(L.reduce((s,x)=>s+(KD(x.kind).unit?0:x.amount),0))} <small>ج.م</small></strong></div>`}
   ${one&&(one.mine||one.early)&&adm()&&!one.named&&dec==='ok'?'<p class="wa-adm">'+(one.seq?'المستند الآن عند '+esc((one.who||[])[0]||'صاحب الدور')+'، وأنت تعتمد هذا الدور نيابةً عنه بصفتك مدير النظام. باقي الترتيب كما هو.':'أنت تعتمد خطوة «'+esc(one.levelName)+'» كاملة بصفتك مدير النظام.')+'</p>':''}
   <label for="wan">${dec==='ok'?'ملاحظة (اختياري)':dec==='ret'?'ما المطلوب تعديله؟':'سبب الرفض'}</label><textarea id="wan" rows="3" maxlength="300"></textarea>`,{cls:'mini',focus:need,foot:`<button type="button" class="b ${dec==='no'?'dng':''}" data-ok>${dec==='ok'?'اعتماد':dec==='ret'?'إعادة للتعديل':'رفض'}</button><button type="button" class="b o" data-shx>رجوع</button>`,onClose:()=>res(v)});
  if(need&&!TCH())d.querySelector('#wan').focus();
  d.querySelector('[data-ok]').onclick=()=>{const t=d.querySelector('#wan').value.trim();if(need&&!t){toast(dec==='ret'?'اكتب المطلوب تعديله':'اكتب سبب الرفض',1);return}v=t;d.close()}});
// طلب الشراء والموازنة مفعّلة: الاعتماد من نافذة التوجيه (البند والمخزني/المصروف/الأصل)
const toRoute=x=>x&&(x.kind==='PR'?A.prok:/^CU[IAS]$/.test(x.kind)?A.cuok:null); // العهد النقدية: المراجعة والصرف والتوجيه من نافذتها
const okT=x=>!toRoute(x)?'اعتماد':x.fin===false?'مراجعة وتمرير':x.kind==='PR'?'توجيه واعتماد':'مراجعة واعتماد';
const act1=async(i,dec)=>{const x=pick(i);if(!x)return;if(dec==='ok'&&toRoute(x))return toRoute(x)(x.doc);const n=await askNote(dec==='ok'?'اعتماد المستند':dec==='ret'?'إعادة للتعديل':'رفض المستند',[x],dec);if(n!==null)return decide([x],dec,n)};
A.api1=i=>act1(i,'ok');A.apr1=i=>act1(i,'no');A.apt1=i=>act1(i,'ret');
A.apbk=async dec=>{let L=[...ST.sel].map(pick).filter(Boolean);if(!L.length)return;const n0=L.length;if(dec==='no')L=L.filter(x=>x.rej);if(dec==='ret')L=L.filter(x=>x.ret);
  if(!L.length){toast('المحدد لا يقبل هذا الإجراء',1);return}if(L.length<n0)toast((n0-L.length)+' من المحدد لا يقبل هذا الإجراء وسيُترك كما هو');
  const n=await askNote(dec==='ok'?'اعتماد المحدد':dec==='ret'?'إعادة المحدد للتعديل':'رفض المحدد',L,dec);if(n!==null)return decide(L,dec,n)};
A.apq=i=>{const x=pick(i)||{kind:i.split('|')[0],doc:i.split('|')[1],desc:''};const d=sheet('استفسار',`<p class="mu">يصل للمُعِد إشعار باستفسارك ويُسجَّل في مسار المستند، والمستند يبقى كما هو.</p><label for="waq">${esc(x.desc)}</label><textarea id="waq" rows="3" maxlength="400"></textarea>`,{cls:'mini',focus:1,foot:'<button type="button" class="b" data-ok>إرسال</button><button type="button" class="b o" data-shx>رجوع</button>'});
  if(!TCH())d.querySelector('#waq').focus();d.querySelector('[data-ok]').onclick=async()=>{const t=d.querySelector('#waq').value.trim();if(!t){toast('اكتب الاستفسار',1);return}try{await api('wfAsk',{kind:x.kind,doc:x.doc,text:t});d.close();toast('أُرسل الاستفسار')}catch(e){toast(e.message,1)}}};
A.wam=i=>{const x=pick(i);if(!x)return;const b=LB&&LB.el,c=canDo(x)&&ST.tab!=='sent';popMenu(b,[{t:'التفاصيل ومسار الاعتماد',ic:'list',fn:()=>A.wad(i)},{t:x.op?'فتح الشاشة':'فتح المستند',ic:'folder',fn:()=>A.apo(i)}].concat(x.op&&x.by===D.user.username?[{t:'سحب العملية',ic:'x',bad:1,fn:()=>A.opx(x.doc)}]:[],c?[x.ret?{t:'إعادة للتعديل',ic:'undo',fn:()=>A.apt1(i)}:null,{t:'إرسال استفسار للمُعِد',ic:'chat',fn:()=>A.apq(i)}].filter(Boolean):x.early?[{t:okT(x)+' نيابةً عن صاحب الدور',ic:'ok',fn:()=>A.api1(i)}].concat(x.rej?{t:'رفض',ic:'x',bad:1,fn:()=>A.apr1(i)}:[]):x.by===D.user.username?[{t:'رد على استفسار',ic:'chat',fn:()=>A.apq(i)}]:[]),{title:x.desc})};
/* فتح المستند نفسه: ينتقل لشاشته ثم يفتح صفحته */
A.apo=i=>{const x=pick(i)||{kind:String(i).split('|')[0],doc:String(i).split('|')[1]},k=KD(x.kind);if(!canGo(k.app,k.tab)){toast('ليس لديك وصول لشاشة هذا المستند، ويمكنك الاطلاع على تفاصيله من هنا',1);return A.wad(i)}
  document.querySelectorAll('dialog.sht').forEach(d=>d.close());A.jump(k.app+'|'+k.tab);const fn=k.view&&A[k.view];if(fn)setTimeout(()=>{try{const r=fn(x.doc);if(r&&r.catch)r.catch(fail)}catch(e){}},60)};

/* ---------- مسار الاعتماد (خط الزمن) ---------- */
const needT=l=>l.need==='seq'?'بالترتيب':l.need==='all'?'كل المعتمدين':+l.need>1?l.need+' معتمدين':'';
const viaT=g=>g.via==='تصعيد'?' <small>(بالتصعيد)</small>':g.via?` <small>(بتفويض من ${esc(g.via)})</small>`:g.adm?' <small>(نيابةً عنه: مدير النظام)</small>':'';
const tmT=t=>`<small>${esc(String(t).slice(0,16).replace('T',' '))}</small>`;
const turns=s=>`<ol class="wa-sq">${s.seq.map((q,n)=>`<li class="${q.s===2?'ok':q.s===1?'now':''}"><i>${q.s===2?svg('ok',10):n+1}</i><div><span>${esc(q.n)}</span>${q.s===2?`${q.by&&q.by!==q.n?' — '+esc(q.by):''}${viaT(q)} ${tmT(q.at)}${q.note?`<q>${esc(q.note)}</q>`:''}`:q.s===1?` <b>عنده الآن</b> <small${s.late?' class="er"':''}>${age(s.hrs)}${s.sla?` (المدة ${s.sla} ساعة${s.esc?'، ثم '+esc(s.esc):''})`:''}</small>`:q.s===-1?' <small>(يُتخطى: هو صاحب المستند)</small>':s.s===1||s.s===0?' <small>ينتظر دوره</small>':''}</div></li>`).join('')}</ol>`;
const tline=j=>{if(!j.stages.length&&!j.log.length)return '';
  const S=(j.stages.length?`<li class="ok"><i>${svg('ok',13)}</i><div><b>الطالب</b><p><span class="avx">${ini(j.by)}</span>${esc(j.by||'—')} <small>${esc(String(j.at).slice(0,16).replace('T',' '))}</small></p></div></li>`:'')+j.stages.map((s,i)=>`<li class="${s.s===2?'ok':s.s===1?'now':s.s===-1?'no':''}${s.late?' late':''}"><i>${s.s===2?svg('ok',13):s.s===-1?svg('x',13):i+2}</i><div><b>${esc(s.name)}</b>${needT(s)?` <span class="tag">${needT(s)}</span>`:''}${s.seq?turns(s):s.got.map(g=>`<p><span class="avx">${ini(g.by)}</span>${esc(g.by)}${viaT(g)} ${tmT(g.at)}${g.note?`<q>${esc(g.note)}</q>`:''}</p>`).join('')}${s.seq?'':s.s===1||(!s.got.length&&s.s===0)?`<p class="mu">${s.s===1?'بانتظار: ':''}${esc(s.who.join('، '))}${s.s===1?` — ${age(s.hrs)}`:''}${s.sla?` <small${s.late?' class="er"':''}>(المدة ${s.sla} ساعة${s.esc?'، ثم '+esc(s.esc):''})</small>`:''}</p>`:''}</div></li>`).join('');
  const L=j.log.filter(l=>l.act!=='اعتماد مرحلة'||!j.stages.length);
  return `${j.back?'<div class="wf-w">أُعيد لصاحبه للتعديل، ويعود للاعتماد بعد تعديله وحفظه.</div>':''}${j.chain?`<div class="wa-ch">${esc(j.chain)}</div>`:''}${S?`<ol class="wa-tl">${S}</ol>`:''}${L.length?`<div class="wa-lg">${L.slice().reverse().map(l=>`<div>${st(l.act,/رفض/.test(l.act)?'er':/إعادة|تذكير|تصعيد/.test(l.act)?'wn':l.act==='استفسار'?'in':'ok')} <b>${esc(l.by)}</b>${l.stage?` <small>${esc(l.stage)}</small>`:''} <small>${esc(String(l.at).slice(0,16).replace('T',' '))}</small>${l.note?`<q>${esc(l.note)}</q>`:''}</div>`).join('')}</div>`:''}`};
A.wad=async i=>{const x=pick(i),[k,id]=String(i).split('|'),kd=KD(k),c=x&&canDo(x)&&ST.tab!=='sent';
  const d=sheet(x?dsc(x):esc(kd.label),`${x?`<div class="wa-kv">${x.amount?`<div><small>المبلغ</small><b>${amt(x)}</b></div>`:''}<div><small>أعدّه</small><b>${esc(x.byName||uN(x.by)||'—')}</b></div>${x.proj?`<div><small>المشروع</small><b>${esc(x.proj)}</b></div>`:''}${infH((x.info||[]).filter(n=>!(x.proj&&n[0]==='المشروع')))}</div>${effH(x.eff)}`:''}<div class="wa-op"></div><h4>مسار الاعتماد</h4><div class="wa-tw"><div class="mu">جارٍ التحميل…</div></div>`,
   {cls:'wide',foot:`${c?`<button type="button" class="b" data-do="ok">${okT(x)}</button>${x.rej?'<button type="button" class="b o" data-do="no">رفض</button>':''}${x.ret?'<button type="button" class="b o" data-do="ret">إعادة للتعديل</button>':''}<button type="button" class="b o" data-do="q">استفسار</button>`:''}<button type="button" class="b o" data-do="open">${kd.op?'فتح الشاشة':'فتح المستند'}</button>`});
  d.querySelector('.shf').onclick=e=>{const b=e.target.closest('[data-do]');if(!b)return;const w=b.dataset.do;d.close();if(w==='open')A.apo(i);else if(w==='q')A.apq(i);else act1(i,w)};
  try{const j=await api('wfDoc',{kind:k,doc:id}),w=d.querySelector('.wa-tw'),q=d.querySelector('.wa-op'),o=j.op;
    if(q&&o)q.innerHTML=(x?'':`<div class="wa-kv"><div class="w"><small>العملية</small><b>${esc(j.desc)}</b></div>${j.amount?`<div><small>المبلغ</small><b>${f(j.amount)} <small>ج.م</small></b></div>`:''}<div><small>قدّمها</small><b>${esc(j.by)}</b></div>${infH(o.info)}</div>${effH(o.eff)}`)+(j.open?'':`<div class="nt"><span>${st(j.st)} ${esc(o.res?'صدر المستند '+o.res:o.reason||'')}</span></div>`)+(o.can?`<p><button type="button" class="b s o" data-a="opx" data-i="${esc(id)}">سحب العملية</button></p>`:'');
    if(w)w.innerHTML=((j.files||[]).length?`<div class="wa-lg wa-fi">${j.files.map(x=>`<div>${esc(x.name)} <small>${esc(x.by||'')}</small> <button type="button" class="b s o" data-a="attGet" data-i="${esc(x.id)}">تنزيل</button></div>`).join('')}</div>`:'')+(tline(j)||'<p class="mu">يُعتمد هذا المستند بخطوة واحدة، ولا قرارات مسجلة عليه بعد.</p>')}catch(e){const w=d.querySelector('.wa-tw');if(w)w.innerHTML='<p class="mu">'+esc(e.message)+'</p>'}};
/* داخل صفحة عرض المستند نفسه */
const VW={vpr:'PR',vpo:'PO',vje:'JE',vdn:'DON',apv:'AID',vmo:'MO',vrn:'PAY',vsi:'SINV',vpi:'PINV',vcu:i=>window.cuKind?cuKind(i):'',vd:i=>{const x=((D.inv&&D.inv.docs)||[]).find(r=>r.id==i);return x&&['REQ','CNT','TRF'].includes(x.type)?x.type:''}};
const hookV=()=>Object.keys(VW).forEach(a=>{const o=A[a];if(!o||o.__wf)return;A[a]=function(i){const r=o.apply(this,arguments);Promise.resolve(r).then(async()=>{const k=typeof VW[a]==='function'?VW[a](i):VW[a];if(!k||!dlg.open||!D.ap)return;const at=$('#mb .att'),h0=$('#mt').textContent;
   try{const j=await api('wfDoc',{kind:k,doc:String(i)});if(!dlg.open||$('#mt').textContent!==h0||$('#mb .wa-in'))return;const H=tline(j);if(!H)return;const e=document.createElement('div');e.className='full wa-in';e.innerHTML='<h4>'+svg('ap',16)+' مسار الاعتماد</h4>'+H;if(at&&at.isConnected)at.before(e);else $('#mb').append(e)}catch(x){}}).catch(()=>{});return r};A[a].__wf=1});
setTimeout(hookV,0);addEventListener('load',hookV);MODS_P.then(hookV).catch(()=>{});

/* ================================ سلاسل الاعتماد: الطالب ← المصرح ← المنفذ ================================ */
const ADMR='@admin',STP=[['req','الطالب','يسجّل المستند ويرسله'],['auth','المصرح','يراجع ويوافق قبل التنفيذ'],['exec','المنفذ','قراره ينفّذ المستند فعليًا']];
// ترتيب أصحاب الخطوة: seq المحفوظ، وما لم يُرتَّب بعد يأتي في آخره. الخانة u:مستخدم أو p:دور
const sqL=l=>{const S=(l.profs||[]).map(p=>'p:'+p).concat((l.users||[]).map(u=>'u:'+u)),q=(l.seq||[]).filter((x,i,a)=>S.includes(x)&&a.indexOf(x)===i);return q.concat(S.filter(x=>!q.includes(x)))},slN=x=>x[0]==='p'?prN(x.slice(2)):uN(x.slice(2));
const whoTxt=l=>l.need==='seq'?sqL(l).map((x,i)=>(i+1)+'- '+slN(x)):(l.users||[]).map(uN).concat((l.profs||[]).map(prN));
const rng=r=>!r.min&&!r.max?'أي مبلغ':r.max?`من ${f(r.min)} إلى ${f(r.max)}`:`من ${f(r.min)} فأكثر`;
const projN=c=>((D.projects||[]).find(p=>p.code===c)||{name:c}).name,depN=c=>((D.depts||[]).find(p=>p.code===c)||{name:c}).name;
const reqAny=q=>!q||!((q.users||[]).length+(q.profs||[]).length);
// المنفذ الافتراضي لنوع بلا سلسلة: مستوى المديول الذي يعتمده أصلًا
const defExec=k=>{if(k.op)return 'تُنفَّذ فورًا لمن له صلاحيتها';const m=k.mod==='role'?'proc':k.mod,R=(typeof MODR!=='undefined'&&MODR[m])||{};return (k.roles||[]).map(r=>String(R[r]||r).replace(/\s*\(.*$/,'')).join('، ')||'مدير المديول'};
const node=(n,t,w,o={})=>`<span class="wf-n s3${o.off?' sk':''}${o.dim?' df':''}"><i class="wf-no3">${n}</i><span><b>${esc(t)}</b><small>${esc(w.slice(0,4).join('، ')||'لم يُحدَّد')}${w.length>4?' و'+(w.length-4)+' آخرون':''}</small>${(o.tags||[]).map(x=>`<em>${esc(x)}</em>`).join('')}</span></span>`;
const tagsOf=l=>[l.need==='seq'?'بالترتيب':l.need==='all'?'كلهم مطلوبون':+l.need>1?l.need+' معتمدين':'',l.min>0?'من '+f(l.min):'',l.sla>0?l.sla+' ساعة':'',typeof l.skip==='string'?l.skip:''].filter(Boolean);
const AR='<i class="wf-ar"></i>';
const flow=(L,q,o={})=>{const au=L.length>1||(L[0]&&L[0].k==='auth')?L.slice(0,-1):[],ex=L[L.length-1]||{};
  return `<div class="wf-fl">${node(1,'الطالب',reqAny(q)?['كل من له صلاحية التسجيل']:q.who||whoTxt(q),o)}${AR}${au.length?au.map(l=>node(2,au.length>1&&l.name?'المصرح: '+l.name:'المصرح',l.who||whoTxt(l),{...o,tags:tagsOf(l),off:!!l.skip})).join(AR):node(2,'المصرح',['ملغاة: لا تحتاج تصريحًا'],{off:1})}${AR}${node(3,'المنفذ',ex.who||(o.dim?ex.txt:whoTxt(ex)),{...o,tags:tagsOf(ex)})}</div>`};
/* فحص الربط: خطوة لا يستطيع أصحابها تنفيذها بسبب الدور أو الحد المالي أو النطاق، ومستندات متوقفة، مع السبب وما يحله */
let CK={v:null,j:null,l:0,e:''};
const ckLoad=()=>{if(CK.l||CK.v===D.v)return;CK.l=1;const v=D.v;api('wfCheck').then(j=>{CK={v,j,l:0,e:''};if(view==='ap_cfg'&&!UX.home)render()}).catch(e=>{CK={v,j:CK.j,l:0,e:e.message};if(view==='ap_cfg'&&!UX.home)render()})};
const ckBox=()=>{ckLoad();const j=CK.j;if(CK.e&&!j)return `<div class="box"><h3>فحص الربط</h3><p class="mu">${esc(CK.e)}</p></div>`;if(!j)return '<div class="sk" style="height:64px"></div>';if(!j.n)return '';
  const I=j.iss,S=j.stuck;if(!I.length&&!S.length)return `<div class="nt wf-ck"><span>${svg('ok',18)}</span><span><b>فحص الربط: سليم.</b> كل خطوة في السلاسل لها من يستطيع اعتمادها، ولا توجد مستندات متوقفة.</span></div>`;
  return `<div class="box wf-ck"><h3>فحص الربط بين السلاسل والأدوار</h3>${I.length?tbl(['السلسلة','الخطوة','المشكلة','الحل',''],I.map(x=>[`<b>${esc(x.label)}</b><br><small class="mu">${esc(x.name)}</small>`,esc(x.step),st(x.st==='er'?'يوقف المستند':'تنبيه',x.st==='er'?'er':'wn')+' '+esc(x.t),esc(x.fix),btn('nwf',x.id,'تعديل السلسلة','o')])):''}${S.length?`<h4>مستندات متوقفة (${S.length})</h4>${tbl(['المستند','أعدّه','الخطوة','عند','السبب',''],S.map(x=>[`<b>${esc(x.desc)}</b>`,esc(x.by),esc(x.step),esc(x.who),esc(x.why),btn('wad',x.kind+'|'+x.doc,'المسار','o')]))}<p class="mu">حلّ السبب ليصل المستند لصاحبه، أو اعتمده أنت من «صندوق الاعتمادات ← كل الجاري».</p>`:''}</div>`};
V.ap_cfg=()=>{const P=AP(),R=P.rules,ORD=['don','ben','sal','proc','inv','mfg','hr','acc','bud'],apps=[...new Set(P.kinds.map(k=>k.app))].sort((a,b)=>(ORD.indexOf(a)+99)%99-(ORD.indexOf(b)+99)%99);
  const rule=(r,k,i,n)=>`<div class="wf-r${r.active?'':' off'}"><div class="wf-rh">${n>1?`<span class="wf-o"><button class="pdd" data-a="wfo" data-i="${r.id}|-1"${i?'':' disabled'} aria-label="تقديم">▲</button><button class="pdd" data-a="wfo" data-i="${r.id}|1"${i<n-1?'':' disabled'} aria-label="تأخير">▼</button></span>`:''}<div class="wf-rn"><b>${esc(r.name)}</b><span>${[k.amt&&(r.min||r.max)?rng(r):'',r.projs.length?'المشروع: '+esc(r.projs.map(projN).join('، ')):'',r.depts.length?'الإدارة: '+esc(r.depts.map(depN).join('، ')):''].filter(Boolean).join(' · ')||'على كل المستندات من هذا النوع'}</span>${r.levels.length>2?'<small class="mu">سلسلة قديمة بأكثر من مصرح متتابع، تعمل كما هي. عند تعديلها يصبح المصرحون داخل خطوة واحدة بنفس ترتيبهم.</small>':''}${r.note?`<small class="mu">${esc(r.note)}</small>`:''}</div>
     <label class="swt" title="${r.active?'إيقاف':'تشغيل'}"><input type="checkbox"${r.active?' checked':''} onchange="A.wft('${r.id}',this)" aria-label="تشغيل السلسلة"><i></i></label><button class="b s o" data-a="nwf" data-i="${r.id}">تعديل</button><button class="b s o wa-mo" data-a="wfm" data-i="${r.id}" aria-label="المزيد">⋯</button></div>${flow(r.levels,r.req)}</div>`;
  const kindBox=k=>{const rs=R.filter(r=>r.kind===k.kind),on=rs.some(r=>r.active);
   return `<div class="wf-kd"><div class="wf-h"><h4>${esc(k.label)}</h4>${on?st('سلسلة مفعّلة','ok'):st('الوضع الافتراضي','nu')}${rs.filter(r=>r.active).length>1?'<small class="mu">تُطبَّق أول سلسلة يكون صاحب المستند طالبًا فيها وتنطبق شروطها، من أعلى لأسفل</small>':''}<button class="b s ${rs.length?'o':''}" data-a="nwk" data-i="${k.kind}">${rs.length?'+ سلسلة أخرى':'تخصيص'}</button></div>
    ${rs.map((r,i)=>rule(r,k,i,rs.length)).join('')}${on?'':`<div class="wf-r">${rs.length?'<small class="mu">السلسلة موقوفة، والمطبّق الآن:</small>':''}${flow([{k:'exec',txt:[defExec(k)]}],null,{dim:1})}</div>`}</div>`};
  return `<div class="tb"><h2>سلاسل الاعتماد</h2><button class="b o" data-a="wsim">${svg('search',16)} تجربة على مستند</button>${canV('c')?`<button class="b g" data-a="nwf" data-i="">+ سلسلة جديدة</button>`:''}</div>
  <div class="nt wf-hp"><span>${svg('ap',18)}</span><span>كل مستند يمر بثلاث خطوات: <b>الطالب</b> يسجّله، و<b>المصرح</b> يوافق عليه (يمكن إلغاء هذه الخطوة)، و<b>المنفذ</b> يعتمده نهائيًا. وداخل كل خطوة يمكن ترتيب المعتمدين، فلا يصل المستند لأحدهم إلا بعد اعتماد من قبله. ما دامت للمستند سلسلة فلا يظهر زر الاعتماد أو الرفض إلا لصاحب الخطوة الحالية، ولا يقبله الخادم من غيره حتى لو كان مدير المديول. مدير النظام يستطيع اعتماد أي خطوة، ويظهر ذلك في السجل. ووجود الشخص أو دوره في السلسلة يكفي ليظهر له المستند وزر الاعتماد، ولو كان دوره في المديول «اطلاع» أو بلا وصول.</span></div>
  ${ckBox()}
  ${apps.map(a=>{const K=P.kinds.filter(k=>k.app===a),O=K.filter(k=>k.op),on=O.filter(k=>R.some(r=>r.kind===k.kind)),off=O.filter(k=>!on.includes(k));
    return `<div class="box wf-k" data-m="${a}"><div class="wf-mh">${svg(a,20)}<h3>${esc(modT(a))}</h3></div>${K.filter(k=>!k.op).map(kindBox).join('')}${on.map(kindBox).join('')}
    ${off.length?`<details class="wf-ops"${OPN[a]?' open':''} ontoggle="wfOpn('${a}',this.open)"><summary><b>عمليات تُنفَّذ فورًا بلا سلسلة (${off.length})</b><small class="mu">${esc(off.slice(0,3).map(k=>k.label).join('، '))}${off.length>3?'…':''}</small></summary><p class="mu">كل عملية هنا تُنفَّذ بمجرد حفظها. أضف لها سلسلة لتتحول إلى طلب: يرى المعتمد أثرها على المخزن والحسابات، ولا تُنفَّذ إلا بعد آخر اعتماد.</p><div class="wf-ol">${off.map(k=>`<div><span>${esc(k.label)}</span><button class="b s o" data-a="nwk" data-i="${k.kind}">+ سلسلة</button></div>`).join('')}</div></details>`:''}</div>`}).join('')}`};
const OPN={};window.wfOpn=(a,v)=>{OPN[a]=v};
const modT=a=>(typeof MODN!=='undefined'&&MODN[a])||(MODS[a]||{}).title||a;
A.wft=async(id,e)=>{const on=e.checked;try{await api('wfSet',{id,active:on});await load(1);toast(on?'السلسلة فعّالة الآن':'أُوقفت السلسلة. المستندات الجارية تكمل مسارها')}catch(x){e.checked=!on;toast(x.message,1)}};
A.wfo=async i=>{const [id,d]=i.split('|'),r=AP().rules.find(x=>x.id===id),L=AP().rules.filter(x=>x.kind===r.kind).map(x=>x.id),a=L.indexOf(id),b=a+ +d;if(b<0||b>=L.length)return;[L[a],L[b]]=[L[b],L[a]];return run('wfSet',{order:L},'تم تغيير الترتيب')};
A.wfm=i=>{const b=LB&&LB.el;popMenu(b,[{t:'نسخ إلى مستندات أخرى',ic:'plus',fn:()=>A.nwf(i,1)},{t:'تجربة على مستند',ic:'search',fn:()=>A.wsim(AP().rules.find(r=>r.id===i).kind)},{t:'حذف',ic:'x',bad:1,fn:async()=>{if(await ask('حذف هذه السلسلة؟\nالمستندات الجارية تكمل بخطواتها المحفوظة، والجديدة تعود للوضع الافتراضي أو لسلسلة أخرى.'))run('delWf',{id:i},'تم الحذف')}}],{title:'السلسلة'})};
A.xwf=i=>A.wfm(i);
A.nwk=k=>A.nwf('',0,{kind:k});A.nwt=()=>A.nwf('');

/* ---------- مصمم السلسلة: ثلاث خطوات ثابتة ---------- */
let W=null;
const lvN=l=>({users:[],profs:[],need:'any',min:0,sla:0,esc:'',...l,seq:[...(l&&l.seq||[])],users:[...(l&&l.users||[])],profs:[...(l&&l.profs||[])]});
const chip=(k,v,s)=>`<span class="apc"><i>${k==='p'?svg('shield',13):ini(uN(v))}</i>${esc(k==='p'?prN(v):uN(v))}<button type="button" data-a="lvrm" data-i="${s}|${k}|${esc(v)}" aria-label="إزالة">×</button></span>`;
const inRole=(u,p)=>p===ADMR?u.role==='admin':u.role!=='admin'&&u.prof===p;
const peopleOf=l=>{const s=new Set(l.users);(D.users||[]).forEach(u=>{if(u.active&&l.profs.some(p=>inRole(u,p)))s.add(u.username)});return s};
const isAdmU=n=>((D.users||[]).find(u=>u.username===n)||{}).role==='admin';
const stepW=s=>{const l=W[s],w=[];if(s==='auth'&&!W.auth.on)return w;if(s==='req'&&W.req.any)return w;
  if(!l.users.length&&!l.profs.length)w.push('أضف دورًا أو شخصًا واحدًا على الأقل');
  l.profs.forEach(p=>{if(!(D.users||[]).some(u=>u.active&&inRole(u,p)))w.push('لا يوجد مستخدم فعّال بدور «'+prN(p)+'» الآن')});
  l.users.forEach(n=>{const u=(D.users||[]).find(x=>x.username===n);if(u&&!u.active)w.push('حساب '+u.name+' موقوف')});
  if(+l.need>1&&peopleOf(l).size<+l.need)w.push('المتاح '+peopleOf(l).size+' فقط من '+l.need+' معتمدين');
  if(s==='exec'){const E=[...peopleOf(l)].filter(n=>!isAdmU(n)),adm1=[...peopleOf(l)].some(isAdmU);
    if(W.auth.on&&!adm1&&E.length&&E.every(n=>peopleOf(W.auth).has(n))&&peopleOf(W.auth).size<=E.length)w.push('المصرح والمنفذ نفس الأشخاص، ولا يعتمد الشخص الواحد خطوتين في المستند نفسه');
    if(!W.req.any&&!adm1&&E.length===1&&peopleOf(W.req).size===1&&peopleOf(W.req).has(E[0]))w.push('المنفذ هو نفسه الطالب، ولا يعتمد الشخص مستنده')}
  return w};
// قائمة مرقّمة بترتيب الاعتماد: رقم 1 يصله المستند أولًا
const seqC=(s,l)=>{const L=sqL(l);return `<ol class="wf-sq">${L.map((x,i)=>{const p=x[0]==='p',v=x.slice(2),us=p?(D.users||[]).filter(u=>u.active&&inRole(u,v)).map(u=>u.name):[];return `<li><b>${i+1}</b><span>${esc(slN(x))}<small>${p?'دور: '+esc(us.slice(0,3).join('، ')||'لا مستخدمين الآن')+(us.length>3?' و'+(us.length-3)+' آخرون':''):isAdmU(v)?'مدير النظام':'شخص محدد'}</small></span><button type="button" class="pdd" data-a="lvmv" data-i="${s}|${i}|-1"${i?'':' disabled'} aria-label="تقديم ${esc(slN(x))}">▲</button><button type="button" class="pdd" data-a="lvmv" data-i="${s}|${i}|1"${i<L.length-1?'':' disabled'} aria-label="تأخير ${esc(slN(x))}">▼</button><button type="button" class="pdd" data-a="lvrm" data-i="${s}|${x[0]}|${esc(v)}" aria-label="إزالة ${esc(slN(x))}">×</button></li>`}).join('')}</ol><p class="mu wf-ht">يصل المستند إلى رقم 1 أولًا، ولا يظهر لمن بعده ولا يصله إشعار إلا بعد اعتماد من قبله.${s==='exec'?' والأخير هو من ينفّذ المستند.':''} لو كان الطالب نفسه في القائمة يُتخطى دوره.</p>`};
const stepC=([s,t,d],n)=>{const l=W[s],sq=s!=='req'&&l.need==='seq',off=s==='auth'&&!W.auth.on,any=s==='req'&&W.req.any,w=stepW(s),ad=s!=='req'&&(l.min>0||l.sla>0||l.adv),cnt=l.users.length+l.profs.length;
  return `<div class="wf-lv${off?' off':''}" data-n="${s}"><div class="wf-lh"><span class="wf-no2">${n+1}</span><div class="wf-lt"><b>${t}</b><small>${off?'ملغاة: ينتقل المستند من الطالب إلى المنفذ مباشرة':d}</small></div>${s==='auth'?`<label class="swt" title="تفعيل أو إلغاء خطوة المصرح"><input type="checkbox" id="wfau"${off?'':' checked'} onchange="A.lvon(this.checked)" aria-label="خطوة المصرح"><i></i></label>`:''}</div>
  ${s==='req'?`<div class="seg wf-rq"><button type="button" class="${any?'on':''}" data-a="lvrq" data-i="1">كل من له صلاحية التسجيل</button><button type="button" class="${any?'':'on'}" data-a="lvrq" data-i="0">أدوار أو أشخاص محددون</button></div>`:''}
  ${off||any?'':`${sq?seqC(s,l):''}<div class="chs">${sq?'':l.profs.map(p=>chip('p',p,s)).join('')+l.users.map(u=>chip('u',u,s)).join('')}<button type="button" class="b s o" data-a="lvpk" data-i="${s}">+ أدوار وأشخاص</button></div>
  ${s==='req'?'<p class="mu wf-ht">غيرهم لا يظهر له زر التسجيل لهذا المستند.</p>':`${cnt>1||l.profs.length?`<div class="wf-nd"><span>المطلوب موافقة:</span><div class="seg">${[['any','أي واحد منهم']].concat(cnt>1?[['seq','كلهم بالترتيب']]:[],[['all',cnt>1?'كلهم بأي ترتيب':'كلهم'],['n','عدد محدد']]).map(o=>`<button type="button" class="${(o[0]==='n'?+l.need>1:l.need===o[0])?'on':''}" data-a="lvnd" data-i="${s}|${o[0]}">${o[1]}</button>`).join('')}</div>${+l.need>1?`<input type="number" min="2" max="10" data-lf="need" value="${l.need}" aria-label="عدد المعتمدين" style="width:76px">`:''}</div>`:''}${cnt===1?'<p class="mu wf-ht">أضف دورًا أو شخصًا آخر لتحديد من يعتمد أولًا ومن بعده.</p>':''}
  ${ad?`<div class="wf-ad">${s==='auth'?`<div class="wf-mn"><label>يُطلب التصريح للمبالغ من</label><input type="number" min="0" data-lf="min" value="${l.min||''}" placeholder="كل المبالغ"></div>`:''}<div><label>${sq?'مدة قرار كل معتمد (ساعة)':'مدة القرار (ساعة)'}</label><input type="number" min="0" max="720" data-lf="sla" value="${l.sla||''}" placeholder="بلا مدة"></div><div><label>عند التأخر يُصعَّد إلى</label><select data-lf="esc"><option value="">تذكير فقط</option>${(D.users||[]).filter(u=>u.active).map(u=>`<option value="${esc(u.username)}"${u.username===l.esc?' selected':''}>${esc(u.name)}</option>`).join('')}</select></div></div>`:`<button type="button" class="wf-mr" data-a="lvad" data-i="${s}">خيارات: ${s==='auth'?'مبلغ يبدأ منه التصريح، ':''}مدة القرار، التصعيد</button>`}`}`}
  ${w.length?`<div class="wf-w">${w.map(esc).join('<br>')}</div>`:''}</div>`};
const outLv=()=>(W.auth.on?[{k:'auth',...W.auth}]:[]).concat([{k:'exec',...W.exec,min:0}]).map(l=>({k:l.k,users:l.users,profs:l.profs,need:l.need,min:l.min,sla:l.sla,esc:l.esc,...(l.need==='seq'?{seq:sqL(l)}:{})}));
const outRq=()=>W.req.any?{users:[],profs:[]}:{users:W.req.users,profs:W.req.profs};
const pv=()=>{const p=$('#wfp');if(p)p.innerHTML=flow(outLv(),W.req.any?null:{...outRq(),who:whoTxt(W.req)})};
const draw=()=>{const b=$('#wfd');if(!b)return;b.innerHTML=STP.map(stepC).join('<i class="wf-dn"></i>');pv();amtUp()};
const msel=(id,L,v)=>`<div class="wf-ms" id="${id}">${L.map(x=>`<label class="chk"><input type="checkbox" value="${esc(x[0])}"${v.includes(x[0])?' checked':''}> ${esc(x[1])}</label>`).join('')||'<span class="mu">لا يوجد</span>'}</div>`;
const kindsNow=()=>W.id?[W.kind]:$$('#wfkd input:checked').map(e=>e.value);
const amtUp=()=>{const a=kindsNow().some(k=>KD(k).amt);$$('.wf-amt,.wf-mn').forEach(e=>e.hidden=!a);if(!a)$$('.wf-amt input').forEach(e=>e.value='')};
A.nwf=(i,copy,tpl)=>{const x=i?AP().rules.find(r=>r.id==i):{min:0,max:0,active:true,projs:[],depts:[],levels:[],...tpl};if(!x)return;const L=x.levels||[],au=L.slice(0,-1),q=x.req||{},ed=!!i&&!copy;
  // سلسلة قديمة بأكثر من مصرح متتابع: يصبحون في خطوة مصرح واحدة بنفس ترتيبهم
  const A0=au.length>1?{users:[...new Set(au.flatMap(l=>l.users))],profs:[...new Set(au.flatMap(l=>l.profs))],need:'seq',seq:[...new Set(au.flatMap(sqL))],sla:Math.max(...au.map(l=>+l.sla||0))}:au[0];
  W={id:ed?i:'',kind:x.kind,req:{any:reqAny(q),users:[...(q.users||[])],profs:[...(q.profs||[])]},auth:{...lvN(A0),on:!!A0},exec:lvN(L[L.length-1])};
  const PJs=pjFOpts('code',p=>pjOn(p)||x.projs.includes(p.code)),DPs=(D.depts||[]).filter(p=>p.active||x.depts.includes(p.code)).map(p=>[p.code,p.name]),cond=x.projs.length||x.depts.length||x.min||x.max,ks=AP().kinds||[],one=ed||x.kind;
  mdl(ed?'تعديل سلسلة '+KD(x.kind).label:copy?'نسخ السلسلة إلى مستندات أخرى':'سلسلة اعتماد جديدة',
   fld('اسم السلسلة','name',copy?x.name:x.name||(x.kind?'سلسلة '+KD(x.kind).label:''),'text','full f1')+sel('الحالة','active',[['true','فعّالة'],['false','موقوفة']],String(x.active!==false))
   +(ed?'':`<div class="full"><label>تنطبق على (يمكن اختيار أكثر من مستند لنفس الخطوات)</label><div class="wf-kg" id="wfkd">${[...new Set(ks.map(k=>k.app))].map(a=>`<details${ks.some(k=>k.app===a&&!copy&&k.kind===x.kind)?' open':''}><summary>${svg(a,15)} ${esc(modT(a))}</summary>${[ks.filter(k=>k.app===a&&!k.op),ks.filter(k=>k.app===a&&k.op)].map((L,n)=>L.length?`${n?'<p class="mu">عمليات تُنفَّذ فورًا، وتصبح بالسلسلة طلبًا ينتظر الاعتماد:</p>':''}<div class="wf-ks">${L.map(k=>`<label class="chk"><input type="checkbox" value="${k.kind}"${!copy&&k.kind===x.kind?' checked':''} onchange="A.lvkd()"> ${esc(k.label)}</label>`).join('')}</div>`:'').join('')}</details>`).join('')}</div></div>`)
   +sec('الخطوات')+(au.length>1?'<div class="full nt w">كانت هذه السلسلة بأكثر من مصرح متتابع. أصبحوا داخل خطوة «المصرح» بنفس ترتيبهم، وكل من في القائمة يعتمد بدوره؛ راجعها قبل الحفظ.</div>':'')+`<div class="full" id="wfd"></div>`+sec('المسار كما سيمر به المستند')+`<div class="full" id="wfp"></div>`
   +`<details class="full wf-cd"${cond?' open':''}><summary>شروط اختيارية: مبلغ أو مشروع أو إدارة محددة</summary><div class="g2"><div class="wf-amt">${fld('من مبلغ','min',x.min||'','number')}</div><div class="wf-amt">${fld('إلى مبلغ (فارغ = بلا حد)','max',x.max||'','number')}</div><div><label>المشروعات (بلا تحديد = الكل، والرئيسي يشمل فروعه)</label>${msel('wfpj',PJs,x.projs)}</div><div><label>إدارة صاحب المستند (بلا تحديد = الكل)</label>${msel('wfdp',DPs,x.depts)}</div></div><p class="mu">المستند الذي لا تنطبق عليه شروط أي سلسلة يبقى على الوضع الافتراضي (يعتمده مدير المديول).</p></details>`
   +fld('ملاحظة لمديري النظام (اختياري)','note',x.note||'','text','full f1')
   +'<div class="full mu">لا يعتمد صاحب المستند مستنده، ولا يعتمد الشخص خطوتين في المستند نفسه. المستندات التي بدأت مسارها تكمله بالخطوات التي بدأت بها.</div>',
   ()=>{const o=rd(),k=kindsNow();if(ed)o.id=i;if(!k.length){toast('اختر نوع مستند واحدًا على الأقل',1);return false}if(ed)o.kind=x.kind;else o.kinds=k;
     o.levels=outLv();o.req=outRq();o.projs=$$('#wfpj input:checked').map(e=>e.value);o.depts=$$('#wfdp input:checked').map(e=>e.value);
     const bad=STP.find(([s])=>!(s==='req'&&W.req.any)&&!(s==='auth'&&!W.auth.on)&&!W[s].users.length&&!W[s].profs.length);if(bad){toast(bad[1]+': أضف دورًا أو شخصًا واحدًا على الأقل',1);const c=$('.wf-lv[data-n='+bad[0]+']');if(c)c.scrollIntoView({block:'center'});return false}
     return run('saveWf',o,k.length>1?'تم حفظ السلسلة على '+k.length+' مستندات':'تم حفظ السلسلة')});
  draw()};
const dirty=()=>{pgDirty=true};
A.lvkd=()=>{dirty();amtUp();const k=kindsNow(),n=$('#mb [name=name]');if(n&&(!n.value||/^سلسلة /.test(n.value)&&!W.id))n.value=k.length===1?'سلسلة '+KD(k[0]).label:k.length?'سلسلة موحّدة':''};
A.lvon=v=>{W.auth.on=!!v;dirty();draw()};
A.lvrq=i=>{W.req.any=i==='1';dirty();draw();if(!W.req.any&&!W.req.users.length&&!W.req.profs.length)A.lvpk('req')};
A.lvrm=i=>{const [s,k,...v]=i.split('|'),l=W[s],a=k==='p'?'profs':'users';l.seq=sqL(l);l[a]=l[a].filter(x=>x!==v.join('|'));one1(l);dirty();draw()};
const one1=l=>{if(l.need==='seq'&&l.users.length+l.profs.length<2)l.need='any'}; // الترتيب لأكثر من واحد
A.lvmv=i=>{const [s,n,d]=i.split('|'),l=W[s],L=sqL(l),a=+n,b=a+ +d;if(b<0||b>=L.length)return;[L[a],L[b]]=[L[b],L[a]];l.seq=L;dirty();draw();const e=$(`.wf-lv[data-n=${s}] [data-a=lvmv][data-i="${s}|${b}|${d}"]`);if(e&&!e.disabled)e.focus()};
A.lvnd=i=>{const [s,k]=i.split('|');W[s].need=k==='n'?2:k;W[s].seq=sqL(W[s]);dirty();draw()};
A.lvad=s=>{W[s].adv=1;draw()};
document.addEventListener('input',e=>{const t=e.target,c=t.closest&&t.closest('.wf-lv');if(!c||!t.dataset.lf||!W||!W[c.dataset.n])return;const l=W[c.dataset.n],k=t.dataset.lf;l[k]=k==='esc'?t.value:k==='need'?(+t.value>1?Math.min(10,Math.floor(+t.value)):2):Math.max(0,+t.value||0);pv()});
document.addEventListener('change',e=>{const t=e.target,c=t.closest&&t.closest('.wf-lv');if(c&&t.dataset.lf==='esc'&&W&&W[c.dataset.n])W[c.dataset.n].esc=t.value});
/* اختيار أصحاب الخطوة: أدوار وأشخاص، مع بحث واختيار أكثر من واحد */
A.lvpk=s=>{const l=W[s],nm=(STP.find(x=>x[0]===s)||[])[1],U=new Set(l.users),P=new Set(l.profs),row=(k,v,t,x)=>`<label class="pmi wf-pk"><input type="checkbox" data-k="${k}" value="${esc(v)}"${(k==='p'?P:U).has(v)?' checked':''}><span>${esc(t)}<small>${esc(x)}</small></span></label>`;
  const us=(D.users||[]).filter(u=>u.active),nU=p=>us.filter(u=>inRole(u,p)),who=p=>nU(p).map(u=>u.name).slice(0,3).join('، ')||'لا مستخدمين بهذا الدور',pf=(D.profiles||[]).filter(p=>p.active||P.has(p.id)).sort((a,b)=>!!nU(b.id).length-!!nU(a.id).length);
  const d=sheet('خطوة «'+nm+'»: من هم؟',`<div class="pml"><div class="pms">أدوار: كل من يحمل الدور الآن أو لاحقًا</div>${row('p',ADMR,'مدير النظام',who(ADMR))}${pf.map(p=>row('p',p.id,p.name,who(p.id))).join('')}<div class="pms">أشخاص بعينهم</div>${us.map(u=>row('u',u.username,u.name,u.role==='admin'?'مدير النظام':u.profName||'بلا دور')).join('')}</div>`,{cls:'pmx',bar:'<div class="shq"><input type="search" placeholder="ابحث بالاسم أو الدور…" aria-label="بحث"></div>',foot:'<button type="button" class="b" data-ok>تم</button>'});
  d.querySelector('.shq input').oninput=e=>{const q=nz(e.target.value);d.querySelectorAll('.wf-pk').forEach(r=>r.hidden=!!q&&!nz(r.textContent).includes(q))};
  d.querySelector('[data-ok]').onclick=()=>{const g=k=>[...d.querySelectorAll(`input[data-k=${k}]:checked`)].map(x=>x.value);const q0=sqL(l),q1=[...d.querySelectorAll('.wf-pk input:checked')].map(x=>x.dataset.k+':'+x.value);l.seq=q0.filter(x=>q1.includes(x)).concat(q1.filter(x=>!q0.includes(x)));l.users=g('u');l.profs=g('p');one1(l);if(l.users.length+l.profs.length<2&&!l.profs.length)l.need='any';d.close();dirty();draw()}};
/* تجربة السلسلة على مستند افتراضي قبل استخدامها فعليًا */
A.wsim=k0=>{const ks=AP().kinds,d=sheet('تجربة على مستند',`<div class="db" id="wsf">${sel('نوع المستند','kind',ks.map(k=>[k.kind,modT(k.app)+': '+k.label]),k0||'DON')}${fld('المبلغ','amount','10000','number')}${sel('المشروع','proj',[['','— بلا مشروع —']].concat(pjOpts('')),'')}${sel('صاحب المستند','by',[['','— أي مستخدم —']].concat((D.users||[]).filter(u=>u.active).map(u=>[u.username,u.name])),'')}</div><div id="wsr"></div>`,{cls:'wide',foot:'<button type="button" class="b" data-ok>عرض المسار</button><button type="button" class="b o" data-shx>إغلاق</button>'});
  const go=async()=>{const g=n=>d.querySelector('[name='+n+']').value,by=g('by'),k=g('kind'),r=d.querySelector('#wsr');r.innerHTML='<div class="mu">جارٍ الفحص…</div>';
   try{const j=await api('wfSim',{kind:k,amount:g('amount'),proj:g('proj'),by,dept:((D.users||[]).find(u=>u.username===by)||{}).dept||''}),no=j.mk===false?`<div class="wf-w">${esc(uN(by))} ليس «الطالب» في أي سلسلة لهذا المستند، فلا يستطيع تسجيله أصلًا.</div>`:'';
    r.innerHTML=no+(j.none?`<p><b>لا توجد سلسلة تنطبق:</b> يُعتمد بالوضع الافتراضي.</p>${flow([{k:'exec',txt:[defExec(KD(k))]}],null,{dim:1})}`:`<p>ستُطبَّق سلسلة <b>«${esc(j.name)}»</b>، والأسماء هي من يستطيع الاعتماد الآن:</p>${flow(j.stages,j.req.any?null:{users:['x'],who:j.req.who})}${j.stages.filter(s=>!s.skip&&(s.gap||!s.who.length)).length?'<div class="wf-w">توجد خطوة لا يملك أحد اعتمادها غير مدير النظام في هذه الحالة.</div>':''}`)+(j.why.length?`<div class="wa-lg">${j.why.map(w=>`<div>${st(w.hit?'مطبّقة':'غير مطبّقة',w.hit?'ok':'nu')} <b>${esc(w.name)}</b> <small>${esc(w.why)}</small></div>`).join('')}</div>`:'')}catch(e){r.innerHTML='<p class="mu">'+esc(e.message)+'</p>'}};
  d.querySelector('[data-ok]').onclick=go;go()};

/* ================================ التفويض ================================ */
const dlS=x=>!x.active?'موقوف':x.end<today()?'منتهٍ':x.start>today()?'قادم':'ساري';
V.ap_dl=()=>{const L=AP().deleg.slice().sort((a,b)=>a.end<b.end?1:-1);
  return head('تفويض الاعتماد','ndl','+ تفويض')+`<div class="box"><p class="mu">المفوَّض إليه يعتمد بدلًا من صاحب الصلاحية خلال الفترة فقط، ويظهر في السجل أنه اعتمد بالتفويض.</p>${tbl(['من','إلى','من تاريخ','إلى تاريخ','المستندات','ملاحظة','الحالة','إجراءات'],L.map(x=>[esc(uN(x.from)),esc(uN(x.to)),esc(x.start),esc(x.end),x.kinds?esc(String(x.kinds).split(',').map(k=>KD(k).label).join('، ')):'الكل',esc(x.note||'—'),st(dlS(x)),btn('ndl',x.id,'تعديل','o')+btn('xdl',x.id,'حذف','r')]))}</div>`};
A.ndl=i=>{const x=i?AP().deleg.find(r=>r.id==i):{from:D.user.username,start:today(),end:'',active:true,kinds:''};if(!x)return;const ks=String(x.kinds||'').split(',').filter(Boolean),us=(D.users||[]).length?D.users.filter(u=>u.active).map(u=>[u.username,u.name]):AP().ppl||[];
  mdl(i?'تعديل تفويض':'تفويض جديد',(adm()?sel('من (صاحب الصلاحية)','from',us,x.from):'')+(us.length?sel('إلى','to',[['','— اختر —']].concat(us.filter(u=>u[0]!==(adm()?'':D.user.username))),x.to):fld('إلى (اسم المستخدم)','to',x.to||''))+fld('من تاريخ','start',x.start,'date')+fld('إلى تاريخ','end',x.end,'date')+(i?sel('الحالة','active',[['true','فعّال'],['false','موقوف']],String(!!x.active)):'')+`<div class="full"><label>أنواع المستندات (بلا تحديد = كل ما يعتمده)</label>${msel('dlk',AP().kinds.filter(k=>!k.op||ks.includes(k.kind)||(P_=>(P_.rules||[]).some(r=>r.kind===k.kind)||(P_.full||[]).includes(k.kind)||(P_.chain||[]).some(c=>c.startsWith(k.kind+'|')))(AP())).map(k=>[k.kind,k.label]),ks)}</div>`+fld('ملاحظة','note',x.note||'','text','full f1'),
   ()=>{const o=rd();if(i)o.id=i;o.kinds=$$('#dlk input:checked').map(e=>e.value);if(!o.to){toast('اختر المفوَّض إليه',1);return false}if(!o.start||!o.end){toast('حدّد فترة التفويض',1);return false}return run('saveDeleg',o,'تم حفظ التفويض')})};
A.xdl=async i=>{if(await ask('حذف هذا التفويض؟'))run('delDeleg',{id:i},'تم الحذف')};

/* ================================ السجل والمؤشرات ================================ */
V.ap_hist=()=>{if(!ST.H&&!ST.hl){ST.hl=1;api('wfRuns',{days:ST.days}).then(j=>{ST.H=j;ST.hl=0;rr()}).catch(e=>{ST.hl=0;ST.H={err:e.message};rr()})}
  const hd=`<div class="tb"><h2>سجل الاعتمادات ومؤشراتها</h2><select aria-label="الفترة" onchange="wfDays(this.value)">${[[30,'آخر 30 يومًا'],[90,'آخر 90 يومًا'],[365,'آخر سنة']].map(o=>`<option value="${o[0]}"${ST.days==o[0]?' selected':''}>${o[1]}</option>`).join('')}</select><button class="b o" data-a="ahref">تحديث</button></div>`;
  if(!ST.H)return hd+'<div class="sk" style="height:300px"></div>';if(ST.H.err)return hd+`<div class="box">${esc(ST.H.err)}</div>`;
  const H=ST.H,b=(L,t,nm)=>{L=L.filter(x=>x.avg!=null).slice(0,8);const mx=Math.max(.1,...L.map(x=>x.avg));return `<div class="box"><h3>${t}</h3>${L.length?L.map(x=>hbr(nm(x.k),x.avg,mx,hrT(x.avg)+` <small class="mu">(${x.n})</small>`)).join(''):'<div class="empty">لا قرارات مسجلة في هذه الفترة</div>'}</div>`};
  const all=H.byUser.reduce((s,x)=>[s[0]+(x.avg||0)*x.n,s[1]+x.n],[0,0]);
  return hd+cardsH([['قرارات في الفترة',H.sum.dec],['متوسط زمن القرار',all[1]?hrT(Math.round(all[0]/all[1]*10)/10):'—'],['رفض وإعادة للتعديل',H.sum.dec?Math.round(H.sum.rj/H.sum.dec*100)+'%':'—'],['جارية الآن في السلاسل',H.sum.open,'','ap_in'],['متأخرة عن مدتها',H.sum.late,H.sum.late?'al':'']])
   +`<div class="g2">${b(H.byUser,'متوسط زمن القرار لكل معتمد',k=>k)}${b(H.byKind,'متوسط زمن القرار لكل نوع مستند',k=>KD(k).label)}</div>
   <div class="box"><h3>آخر القرارات</h3>${H.log.length?tbl(['التاريخ','المستند','النوع','القرار','المرحلة','بواسطة','بعد','ملاحظة',''],H.log.map(x=>[esc(String(x.at).slice(0,16).replace('T',' ')),`<b>${esc(x.no||x.doc)}</b>`,esc(KD(x.kind).label),st(x.act,/رفض/.test(x.act)?'er':/إعادة|تذكير|تصعيد/.test(x.act)?'wn':x.act==='استفسار'?'in':'ok'),esc(x.stage||'—'),esc(x.byName)+(x.via?` <small class="mu">(${x.via==='تصعيد'?'بالتصعيد':'عن '+esc(uN(x.via))})</small>`:''),x.hrs===''?'—':hrT(+x.hrs),esc(x.note||'—'),btn('wad',x.kind+'|'+x.doc,'المسار','o')])):'<div class="empty">يبدأ تسجيل القرارات من هذا الإصدار.</div>'}</div>
   ${H.old.length?`<details class="box"><summary><b>سجل السلاسل السابق (${H.old.length})</b></summary>${tbl(['التاريخ','النوع','المستند','السلسلة','الحالة','المراحل المنفّذة'],H.old.map(r=>[esc(String(r.at||'').slice(0,10)),esc(KD(r.kind).label),esc(r.no||r.doc),esc(r.name),st(r.st),(r.steps||[]).map(s=>esc(s.name)+': '+esc(s.byName||s.by)).join('<br>')||'—']))}</details>`:''}`};
window.wfDays=v=>{ST.days=+v;ST.H=null;rr()};A.ahref=()=>{ST.H=null;rr()};
{const o=A.go;A.go=v=>{if(v===view&&!UX.home&&v==='ap_hist')ST.H=null;if(v===view&&!UX.home&&v==='ap_in'){ST.auto=0;ST.tab=ST.tab==='done'?'list':ST.tab}o(v)}}

/* ---------- إزالة أزرار الاعتماد والتسجيل عمّن ليس صاحبها في السلسلة ----------
   الشاشات نفسها لا ترسم الزر لمن ليس دوره (wfOk في index.html)؛ وهذه طبقة ثانية تلتقط أي مكان آخر يظهر فيه (لوحات، نوافذ عرض، نتائج بحث) */
const BM={ok:'PR',prok:'PR',rj:'PR',rpo:'PO',rok:'REQ',rrj:'REQ',cok:'CNT',crj:'CNT',tsd:'TRF',apd:'DON',rjd:'DON',bapd:'AID',apr:'AID',abk:'AID',abj:'AID',pst:'JE',rjj:'JE',iad:'ADV',bdap:'BUD',bdrj:'BUD',rvap:'BREV',rvrj:'BREV',apm:'MO',rjm:'MO',lva:'LV',lvr:'LV',pya:'PAY',pyj:'PAY',psi:'SINV',ppi:'PINV'},BB={dapm:'DON',dapr:'DON','adB|ok':'AID'};
// إجراء خادم يستدعيه زر: true ممنوع بالسلسلة، false مسموح بها، null لا علاقة (تستخدمه أيضًا صلاحيات الدور في mod-ui.js)
window.wfApi=(a,el)=>{const P=D.ap;if(!P||!D.user||D.user.role==='admin'||(el&&el.dataset.a==='xmo'))return null;const k=(P.kinds||[]).find(x=>(x.acts||[]).includes(a));if(!k)return null;let id=el&&el.dataset.i||'';if(k.kind==='PO'){const [i,to]=id.split('|');if(to&&to!=='معتمد')return null;id=i}
  return wfSet(P,'chain').has(k.kind+'|'+id)?!wfSet(P,'mineDocs').has(k.kind+'|'+id):null};
// زر قرار على مستند ينتظر هذا المستخدم الآن في سلسلته (فردي أو جماعي): لا تخفيه قيود دوره
window.wfBtn=el=>{const P=D.ap;if(!P||!D.user)return false;const a=el.dataset.a,i=el.dataset.i||'',[d,to]=i.split('|'),M=wfSet(P,'mineDocs');if(!M.size)return false;
  if(a==='adv')return to==='معتمد'&&M.has('PO|'+d);if(BM[a])return M.has(BM[a]+'|'+d);const g=BB[a]||BB[a+'|'+i];return !!g&&(P.mineDocs||[]).some(k=>k.startsWith(g+'|'))};
const OB={diss:'oISS',dscr:'oISS'}; // زر الصرف المباشر: إجراؤه مشترك مع الصرف على الطلبات المعتمدة
// عملية هذا المستخدم مُسمّى «الطالب» فيها: يقدّمها للاعتماد ولو كان دوره لا ينفّذها
window.wfAsk=k=>!!D.ap&&(D.ap.ask||[]).includes(k)&&D.user.role!=='admin';
window.wfAskAct=(a,el)=>{const P=D.ap;if(!P||!D.user||D.user.role==='admin')return false;const k=(P.mk||{})[a]||(el&&OB[el.dataset.a]);return !!k&&wfAsk(k)};
/* شريط داخل الشاشة: عمليات قُدّمت من هنا وتنتظر الاعتماد */
const opBar=()=>{if(!D.user||D.__core||UX.home)return;const L=((D.ap||{}).ops||[]).filter(x=>x.tabs.includes(view)),v=$('#v');if(!L.length||!v||v.querySelector('.opb'))return;
  const h=`<details class="box opb"${L.length<5?' open':''}><summary><b>بانتظار الاعتماد (${L.length})</b><small class="mu">لم تُنفَّذ بعد ولا تدخل في الأرصدة والنتائج</small></summary>${tbl(['الرقم','العملية','قدّمها','التاريخ','عند',''],L.slice(0,30).map(x=>[esc(x.no),esc(x.t),esc(x.byName||uN(x.by)),esc(String(x.at).slice(0,10)),esc((x.who||[]).join('، ')||'مدير المديول'),btn('wad',x.kind+'|'+x.id,'التفاصيل','o')+(x.by===D.user.username||adm()?btn('opx',x.id,'سحب','o'):'')]))}</details>`,t=v.querySelector(':scope>.tb');t?t.insertAdjacentHTML('afterend',h):v.insertAdjacentHTML('afterbegin',h)};
{const o=window.render;window.render=function(){o.apply(this,arguments);try{opBar()}catch(e){console.error(e)}}}
{const e=document.createElement('style');e.textContent='.opb>summary,.wf-ops>summary,.wf-kg summary{cursor:pointer;display:flex;gap:10px;align-items:center;flex-wrap:wrap;min-height:36px}.opb>summary,.wf-ops>summary,.wf-kg summary{list-style:none}.opb>summary::-webkit-details-marker,.wf-ops>summary::-webkit-details-marker,.wf-kg summary::-webkit-details-marker{display:none}.opb>summary::after,.wf-ops>summary::after,.wf-kg summary::after{content:"";width:8px;height:8px;border:solid var(--m);border-width:0 2px 2px 0;transform:rotate(45deg);margin-inline-start:auto;margin-inline-end:6px;transition:transform .15s}.opb[open]>summary::after,.wf-ops[open]>summary::after,.wf-kg details[open]>summary::after{transform:rotate(-135deg)}.wf-kg p{margin:8px 0 6px}.opb table{margin-top:8px}.wf-ops{border-top:1px solid var(--l);margin-top:12px;padding-top:8px}.wf-ol{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,330px),1fr));gap:6px 18px}.wf-ol>div{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid var(--l)}.wf-kg details{border-bottom:1px solid var(--l);padding:2px 0}.wf-kg details[open]{padding-bottom:8px}.wa-op .wa-kv{margin-bottom:10px}';document.head.appendChild(e)}
let hq=0;
const hideAp=()=>{hq=0;const P=D.ap;if(!P||!D.user)return;
  if(D.user.role==='admin'){ // مُسمّى في السلسلة والدور على غيره: لا زر اعتماد على شاشة المستند (الاعتماد نيابةً من «كل الجاري»)
    if((P.wait||[]).length)document.querySelectorAll('button[data-a]').forEach(b=>{const [d,to]=(b.dataset.i||'').split('|'),k=b.dataset.a==='adv'?(to==='معتمد'?'PO':''):BM[b.dataset.a];if(k&&wfSet(P,'wait').has(k+'|'+d))b.remove()});return}
  if(!((P.chain||[]).length+(P.full||[]).length+(P.make||[]).length))return;
  document.querySelectorAll('button[data-a]').forEach(b=>{const a=b.dataset.a;let id=b.dataset.i||'',k=BM[a];
    if(a==='adv'){const [d,to]=id.split('|');if(to!=='معتمد')return;k='PO';id=d}
    if(k){if(!wfOk(k,id,true))b.remove();return}
    const g=BB[a]||BB[a+'|'+id];if(g){if(!wfAny(g,true))b.remove();return}
    if(OB[a]){if((P.make||[]).includes(OB[a]))b.remove();return}
    // زر تسجيل مستند ليس «الطالب» فيه (تعديل ما سجّله هو يبقى متاحًا)
    if((P.make||[]).length&&window.btnApis){const L=btnApis(a);if(L.length&&L.every(x=>P.mk&&P.make.includes(P.mk[x]))&&!(id&&window.recBy&&recBy(id)===D.user.username))b.remove()}})};
new MutationObserver(()=>{if(!hq){hq=1;requestAnimationFrame(hideAp)}}).observe(document.body,{childList:true,subtree:true});
})();
