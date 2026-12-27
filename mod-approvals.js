/* =====================================================================
   وحدة «الاعتمادات»: صندوق الاعتمادات الموحّد + مصمم سلاسل الاعتماد + التفويض + السجل والمؤشرات + مسار الاعتماد داخل كل مستند
   المنطق كله في الخادم (Approvals.gs)؛ هنا العرض فقط
   ===================================================================== */
(()=>{
const ST={T:null,loading:0,err:'',H:null,hl:0,days:90,tab:'list',q:'',kind:'',sort:'old',sel:new Set(),at:0};
const uN=n=>{const u=(D.users||[]).find(x=>x.username===n),p=u?null:((D.ap&&D.ap.ppl)||[]).find(x=>x[0]===n);return u?u.name:p?p[1]:n};
const AP=()=>D.ap||{kinds:[],rules:[],deleg:[],n:0,mine:false};
const adm=()=>D.user&&D.user.role==='admin';
const KD=k=>(AP().kinds||[]).find(x=>x.kind===k)||{kind:k,label:k,app:'ap'};
const prN=id=>((D.profiles||[]).find(x=>x.id==id)||{name:id}).name;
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
const TABS=()=>{const T=ST.T||{};return [['list','دوري الآن','مستندات وصلت إلى مرحلتك في سلسلة اعتماد'],['one','اعتماد بخطوة واحدة','مستندات بلا سلسلة، ولديك صلاحية اعتمادها'],['sent','أرسلتها','مستنداتك التي تنتظر قرار غيرك']].concat(adm()?[['all','كل الجاري','كل ما يمر بالسلاسل الآن في السيستم']]:[]).concat([['done','قراراتي','آخر ما اعتمدته أو رفضته']]).map(t=>t.concat((T[t[0]]||[]).length))};
const key=x=>x.kind+'|'+x.doc;
const rows=()=>{const q=nz(ST.q);return ((ST.T||{})[ST.tab]||[]).filter(x=>(!ST.kind||x.kind===ST.kind)&&(!q||nz([x.no,x.desc,x.byName,uN(x.by),x.chain,x.proj,(x.info||[]).map(i=>i[1]).join(' '),x.amount].join(' ')).includes(q))).sort((a,b)=>ST.tab==='done'?0:ST.sort==='amt'?b.amount-a.amount:ST.sort==='new'?a.hrs-b.hrs:(b.late?1:0)-(a.late?1:0)||b.hrs-a.hrs)};
const pick=i=>{const T=ST.T||{};for(const k of ['list','one','sent','all'])for(const x of T[k]||[])if(key(x)===i)return x;return null};
const steps=x=>x.pr&&x.pr.length?`<ol class="wa-st">${x.pr.map(p=>`<li class="${p.s===2?'ok':p.s===1?'now':''}"><i>${p.s===2?svg('ok',11):''}</i><span>${esc(p.n)}</span></li>`).join('')}</ol>`:'';
const canDo=x=>(ST.tab==='one'||x.mine)&&tl('ap_in')!=='r';
const card=x=>{const k=key(x),kd=KD(x.kind),act=canDo(x)&&ST.tab!=='sent',on=ST.sel.has(k);
  return `<article class="wa-c${on?' on':''}${x.late?' late':''}" data-m="${kd.app}">${act?`<label class="wa-ck"><input type="checkbox" data-wsel="${esc(k)}"${on?' checked':''} aria-label="تحديد ${esc(x.desc)}"></label>`:''}
   <button type="button" class="wa-ic" data-a="wad" data-i="${esc(k)}" aria-label="تفاصيل ${esc(x.desc)}">${svg(kd.app,20)}</button>
   <div class="wa-b" data-a="wad" data-i="${esc(k)}"><div class="wa-t"><b>${esc(x.desc)}</b>${x.amount?`<strong>${amt(x)}</strong>`:''}</div>
    <div class="wa-m"><span>${esc(x.byName||uN(x.by)||'—')}</span><span>${age(x.hrs)}</span>${x.proj?`<span>${esc(x.proj)}</span>`:''}${x.late?`<span class="er">تجاوز المدة (${x.sla} ساعة)</span>`:''}${x.levelName?`<span>المرحلة: ${esc(x.levelName)}${x.need?' '+esc(x.need):''}</span>`:''}${ST.tab==='sent'||ST.tab==='all'?`<span>عند: ${esc((x.who||[]).slice(0,3).join('، ')||'مدير '+(UX.title?UX.title(kd.app):kd.label))}</span>`:''}</div>
    ${(x.info||[]).length?`<p>${x.info.slice(0,2).map(i=>`<span>${esc(i[0])}:</span> ${esc(i[1])}`).join(' &nbsp; ')}</p>`:''}${steps(x)}</div>
   <div class="wa-x">${act?`<button class="b s" data-a="api1" data-i="${esc(k)}">اعتماد</button>${x.rej?`<button class="b s o" data-a="apr1" data-i="${esc(k)}">رفض</button>`:''}`:ST.tab==='sent'?'':`<small class="mu">للمتابعة</small>`}<button class="b s o wa-mo" data-a="wam" data-i="${esc(k)}" aria-label="المزيد">${'<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><circle cx="3" cy="8" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="13" cy="8" r="1.5"/></svg>'}</button></div></article>`};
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
   <div class="wa-l">${L.length?L.map(card).join(''):`<div class="box empty"><b>${ST.q||ST.kind?'لا نتائج بهذا الفلتر':ST.tab==='sent'?'لا شيء من مستنداتك ينتظر قرارًا':'لا شيء ينتظرك الآن'}</b>${ST.tab==='list'?'عند وصول مستند إلى مرحلتك يظهر هنا ويصلك إشعار.':''}</div>`}</div>`}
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
  const d=sheet(title,`${one?`<div class="wa-sum"><b>${esc(one.desc)}</b>${one.amount?`<strong>${amt(one)}</strong>`:''}<small>${esc(one.byName||uN(one.by))}${one.levelName?' — المرحلة: '+esc(one.levelName)+' ('+one.level+' من '+one.of+')':''}</small></div>`:`<div class="wa-sum"><b>${L.length} مستندًا</b><strong>${f(L.reduce((s,x)=>s+(KD(x.kind).unit?0:x.amount),0))} <small>ج.م</small></strong></div>`}
   ${one&&one.mine&&adm()&&!one.named?'<p class="wa-adm">أنت تعتمد هذه المرحلة كاملة بصفتك مدير النظام.</p>':''}
   <label for="wan">${dec==='ok'?'ملاحظة (اختياري)':dec==='ret'?'ما المطلوب تعديله؟':'سبب الرفض'}</label><textarea id="wan" rows="3" maxlength="300"></textarea>`,{cls:'mini',focus:need,foot:`<button type="button" class="b ${dec==='no'?'dng':''}" data-ok>${dec==='ok'?'اعتماد':dec==='ret'?'إعادة للتعديل':'رفض'}</button><button type="button" class="b o" data-shx>رجوع</button>`,onClose:()=>res(v)});
  if(need&&!TCH())d.querySelector('#wan').focus();
  d.querySelector('[data-ok]').onclick=()=>{const t=d.querySelector('#wan').value.trim();if(need&&!t){toast(dec==='ret'?'اكتب المطلوب تعديله':'اكتب سبب الرفض',1);return}v=t;d.close()}});
const act1=async(i,dec)=>{const x=pick(i);if(!x)return;const n=await askNote(dec==='ok'?'اعتماد المستند':dec==='ret'?'إعادة للتعديل':'رفض المستند',[x],dec);if(n!==null)return decide([x],dec,n)};
A.api1=i=>act1(i,'ok');A.apr1=i=>act1(i,'no');A.apt1=i=>act1(i,'ret');
A.apbk=async dec=>{let L=[...ST.sel].map(pick).filter(Boolean);if(!L.length)return;const n0=L.length;if(dec==='no')L=L.filter(x=>x.rej);if(dec==='ret')L=L.filter(x=>x.ret);
  if(!L.length){toast('المحدد لا يقبل هذا الإجراء',1);return}if(L.length<n0)toast((n0-L.length)+' من المحدد لا يقبل هذا الإجراء وسيُترك كما هو');
  const n=await askNote(dec==='ok'?'اعتماد المحدد':dec==='ret'?'إعادة المحدد للتعديل':'رفض المحدد',L,dec);if(n!==null)return decide(L,dec,n)};
A.apq=i=>{const x=pick(i)||{kind:i.split('|')[0],doc:i.split('|')[1],desc:''};const d=sheet('استفسار',`<p class="mu">يصل للمُعِد إشعار باستفسارك ويُسجَّل في مسار المستند، والمستند يبقى كما هو.</p><label for="waq">${esc(x.desc)}</label><textarea id="waq" rows="3" maxlength="400"></textarea>`,{cls:'mini',focus:1,foot:'<button type="button" class="b" data-ok>إرسال</button><button type="button" class="b o" data-shx>رجوع</button>'});
  if(!TCH())d.querySelector('#waq').focus();d.querySelector('[data-ok]').onclick=async()=>{const t=d.querySelector('#waq').value.trim();if(!t){toast('اكتب الاستفسار',1);return}try{await api('wfAsk',{kind:x.kind,doc:x.doc,text:t});d.close();toast('أُرسل الاستفسار')}catch(e){toast(e.message,1)}}};
A.wam=i=>{const x=pick(i);if(!x)return;const b=LB&&LB.el,c=canDo(x)&&ST.tab!=='sent';popMenu(b,[{t:'التفاصيل ومسار الاعتماد',ic:'list',fn:()=>A.wad(i)},{t:'فتح المستند',ic:'folder',fn:()=>A.apo(i)}].concat(c?[x.ret?{t:'إعادة للتعديل',ic:'undo',fn:()=>A.apt1(i)}:null,{t:'إرسال استفسار للمُعِد',ic:'chat',fn:()=>A.apq(i)}].filter(Boolean):x.by===D.user.username?[{t:'رد على استفسار',ic:'chat',fn:()=>A.apq(i)}]:[]),{title:x.desc})};
/* فتح المستند نفسه: ينتقل لشاشته ثم يفتح صفحته */
A.apo=i=>{const x=pick(i)||{kind:String(i).split('|')[0],doc:String(i).split('|')[1]},k=KD(x.kind);if(!canGo(k.app,k.tab)){toast('ليس لديك وصول لشاشة هذا المستند، ويمكنك الاطلاع على تفاصيله من هنا',1);return A.wad(i)}
  document.querySelectorAll('dialog.sht').forEach(d=>d.close());A.jump(k.app+'|'+k.tab);const fn=k.view&&A[k.view];if(fn)setTimeout(()=>{try{const r=fn(x.doc);if(r&&r.catch)r.catch(fail)}catch(e){}},60)};

/* ---------- مسار الاعتماد (خط الزمن) ---------- */
const needT=l=>l.need==='all'?'كل المعتمدين':+l.need>1?l.need+' معتمدين':'';
const tline=j=>{if(!j.stages.length&&!j.log.length)return '';
  const S=j.stages.map((s,i)=>`<li class="${s.s===2?'ok':s.s===1?'now':s.s===-1?'no':''}${s.late?' late':''}"><i>${s.s===2?svg('ok',13):s.s===-1?svg('x',13):i+1}</i><div><b>${esc(s.name)}</b>${needT(s)?` <span class="tag">${needT(s)}</span>`:''}${s.got.map(g=>`<p><span class="avx">${ini(g.by)}</span>${esc(g.by)}${g.via==='تصعيد'?' <small>(بالتصعيد)</small>':g.via?` <small>(بتفويض من ${esc(g.via)})</small>`:''} <small>${esc(String(g.at).slice(0,16).replace('T',' '))}</small>${g.note?`<q>${esc(g.note)}</q>`:''}</p>`).join('')}${s.s===1||(!s.got.length&&s.s===0)?`<p class="mu">${s.s===1?'بانتظار: ':''}${esc(s.who.join('، '))}${s.s===1?` — ${age(s.hrs)}`:''}${s.sla?` <small${s.late?' class="er"':''}>(المدة ${s.sla} ساعة${s.esc?'، ثم '+esc(s.esc):''})</small>`:''}</p>`:''}</div></li>`).join('');
  const L=j.log.filter(l=>l.act!=='اعتماد مرحلة'||!j.stages.length);
  return `${j.chain?`<div class="wa-ch">${esc(j.chain)}</div>`:''}${S?`<ol class="wa-tl">${S}</ol>`:''}${L.length?`<div class="wa-lg">${L.slice().reverse().map(l=>`<div>${st(l.act,/رفض/.test(l.act)?'er':/إعادة|تذكير|تصعيد/.test(l.act)?'wn':l.act==='استفسار'?'in':'ok')} <b>${esc(l.by)}</b>${l.stage?` <small>${esc(l.stage)}</small>`:''} <small>${esc(String(l.at).slice(0,16).replace('T',' '))}</small>${l.note?`<q>${esc(l.note)}</q>`:''}</div>`).join('')}</div>`:''}`};
A.wad=async i=>{const x=pick(i),[k,id]=String(i).split('|'),kd=KD(k),c=x&&canDo(x)&&ST.tab!=='sent';
  const d=sheet(esc(x?x.desc:kd.label),`${x?`<div class="wa-kv">${x.amount?`<div><small>المبلغ</small><b>${amt(x)}</b></div>`:''}<div><small>أعدّه</small><b>${esc(x.byName||uN(x.by)||'—')}</b></div>${x.proj?`<div><small>المشروع</small><b>${esc(x.proj)}</b></div>`:''}${(x.info||[]).map(n=>`<div class="${String(n[1]).length>40?'w':''}"><small>${esc(n[0])}</small><b>${esc(n[1])}</b></div>`).join('')}</div>`:''}<h4>مسار الاعتماد</h4><div class="wa-tw"><div class="mu">جارٍ التحميل…</div></div>`,
   {cls:'wide',foot:`${c?`<button type="button" class="b" data-do="ok">اعتماد</button>${x.rej?'<button type="button" class="b o" data-do="no">رفض</button>':''}${x.ret?'<button type="button" class="b o" data-do="ret">إعادة للتعديل</button>':''}<button type="button" class="b o" data-do="q">استفسار</button>`:''}<button type="button" class="b o" data-do="open">فتح المستند</button>`});
  d.querySelector('.shf').onclick=e=>{const b=e.target.closest('[data-do]');if(!b)return;const w=b.dataset.do;d.close();if(w==='open')A.apo(i);else if(w==='q')A.apq(i);else act1(i,w)};
  try{const j=await api('wfDoc',{kind:k,doc:id}),w=d.querySelector('.wa-tw');if(w)w.innerHTML=tline(j)||'<p class="mu">يُعتمد هذا المستند بخطوة واحدة، ولا قرارات مسجلة عليه بعد.</p>'}catch(e){const w=d.querySelector('.wa-tw');if(w)w.innerHTML='<p class="mu">'+esc(e.message)+'</p>'}};
/* داخل صفحة عرض المستند نفسه */
const VW={vpr:'PR',vpo:'PO',vje:'JE',vdn:'DON',apv:'AID',vmo:'MO',vrn:'PAY',vd:i=>{const x=((D.inv&&D.inv.docs)||[]).find(r=>r.id==i);return x&&['REQ','CNT'].includes(x.type)?x.type:''}};
const hookV=()=>Object.keys(VW).forEach(a=>{const o=A[a];if(!o||o.__wf)return;A[a]=function(i){const r=o.apply(this,arguments);Promise.resolve(r).then(async()=>{const k=typeof VW[a]==='function'?VW[a](i):VW[a];if(!k||!dlg.open||!D.ap)return;const at=$('#mb .att'),h0=$('#mt').textContent;
   try{const j=await api('wfDoc',{kind:k,doc:String(i)});if(!dlg.open||$('#mt').textContent!==h0||$('#mb .wa-in'))return;const H=tline(j);if(!H)return;const e=document.createElement('div');e.className='full wa-in';e.innerHTML='<h4>'+svg('ap',16)+' مسار الاعتماد</h4>'+H;if(at&&at.isConnected)at.before(e);else $('#mb').append(e)}catch(x){}}).catch(()=>{});return r};A[a].__wf=1});
setTimeout(hookV,0);addEventListener('load',hookV);MODS_P.then(hookV).catch(()=>{});

/* ================================ سلاسل الاعتماد ================================ */
const whoTxt=l=>(l.users||[]).map(uN).concat((l.profs||[]).map(p=>'دور: '+prN(p)));
const rng=r=>!r.min&&!r.max?'أي مبلغ':r.max?`من ${f(r.min)} إلى ${f(r.max)}`:`من ${f(r.min)} فأكثر`;
const projN=c=>((D.projects||[]).find(p=>p.code===c)||{name:c}).name,depN=c=>((D.depts||[]).find(p=>p.code===c)||{name:c}).name;
const flow=(L,o={})=>`<div class="wf-fl"><span class="wf-n a">${svg(o.ic||'list',15)} ${esc(o.t||'المستند')}</span>${L.map((l,i)=>`<i class="wf-ar"></i><span class="wf-n${l.skip?' sk':''}"><b>${esc(l.name||'المرحلة '+(i+1))}</b><small>${esc((l.who||whoTxt(l)).slice(0,3).join('، ')||'لم يُحدَّد')}${(l.who||whoTxt(l)).length>3?' و'+((l.who||whoTxt(l)).length-3)+' آخرون':''}</small>${l.need==='all'?'<em>الكل</em>':+l.need>1?`<em>${l.need} معتمدين</em>`:''}${l.min>0?`<em>من ${f(l.min)}</em>`:''}${l.sla>0?`<em>${l.sla} ساعة</em>`:''}${l.skip?`<em>${esc(l.skip)}</em>`:''}</span>`).join('')}<i class="wf-ar"></i><span class="wf-n z">${svg('ok',14)} يُنفَّذ</span></div>`;
V.ap_cfg=()=>{const P=AP(),R=P.rules,wk=P.kinds.filter(k=>R.some(r=>r.kind===k.kind)),no=P.kinds.filter(k=>!R.some(r=>r.kind===k.kind));
  return `<div class="tb"><h2>سلاسل الاعتماد</h2><button class="b o" data-a="wsim">${svg('search',16)} تجربة على مستند</button>${canV('c')?`<button class="b g" data-a="nwt">+ سلسلة جديدة</button>`:''}</div>
  ${wk.map(k=>{const rs=R.filter(r=>r.kind===k.kind);return `<div class="box wf-k" data-m="${k.app}"><div class="wf-h">${svg(k.app,20)}<h3>${esc(k.label)}</h3>${rs.length>1?'<small class="mu">تُطبَّق أول سلسلة فعّالة تنطبق شروطها، من أعلى لأسفل</small>':''}<button class="b s o" data-a="nwk" data-i="${k.kind}">+ سلسلة</button></div>
   ${rs.map((r,i)=>`<div class="wf-r${r.active?'':' off'}"><div class="wf-rh">${rs.length>1?`<span class="wf-o"><button class="pdd" data-a="wfo" data-i="${r.id}|-1"${i?'':' disabled'} aria-label="تقديم">▲</button><button class="pdd" data-a="wfo" data-i="${r.id}|1"${i<rs.length-1?'':' disabled'} aria-label="تأخير">▼</button></span>`:''}<div class="wf-rn"><b>${esc(r.name)}</b><span>${k.amt?rng(r):''}${r.projs.length?` · المشروع: ${esc(r.projs.map(projN).join('، '))}`:''}${r.depts.length?` · الإدارة: ${esc(r.depts.map(depN).join('، '))}`:''}</span>${r.note?`<small class="mu">${esc(r.note)}</small>`:''}</div>
     <label class="swt" title="${r.active?'إيقاف':'تشغيل'}"><input type="checkbox"${r.active?' checked':''} onchange="A.wft('${r.id}',this)" aria-label="تشغيل السلسلة"><i></i></label><button class="b s o" data-a="nwf" data-i="${r.id}">تعديل</button><button class="b s o wa-mo" data-a="wfm" data-i="${r.id}" aria-label="المزيد">⋯</button></div>${flow(r.levels,{ic:k.app,t:k.label})}</div>`).join('')}</div>`}).join('')}
  ${no.length?`<div class="box"><h3>${wk.length?'مستندات تُعتمد بخطوة واحدة':'اختر المستند الذي تريد له سلسلة'}</h3><p class="mu">يعتمدها مدير المديول مباشرة. اضغط على أي نوع لإنشاء سلسلة له.</p><div class="wf-no">${no.map(k=>`<button data-a="nwk" data-i="${k.kind}" data-m="${k.app}">${svg(k.app,18)}<span>${esc(k.label)}</span>${svg('plus',14)}</button>`).join('')}</div></div>`:''}`};
A.wft=async(id,e)=>{const on=e.checked;try{await api('wfSet',{id,active:on});await load(1);toast(on?'السلسلة فعّالة الآن':'أُوقفت السلسلة. المستندات الجارية تكمل مسارها')}catch(x){e.checked=!on;toast(x.message,1)}};
A.wfo=async i=>{const [id,d]=i.split('|'),r=AP().rules.find(x=>x.id===id),L=AP().rules.filter(x=>x.kind===r.kind).map(x=>x.id),a=L.indexOf(id),b=a+ +d;if(b<0||b>=L.length)return;[L[a],L[b]]=[L[b],L[a]];return run('wfSet',{order:L},'تم تغيير الترتيب')};
A.wfm=i=>{const b=LB&&LB.el;popMenu(b,[{t:'نسخ إلى سلسلة جديدة',ic:'plus',fn:()=>A.nwf(i,1)},{t:'تجربة على مستند',ic:'search',fn:()=>A.wsim(AP().rules.find(r=>r.id===i).kind)},{t:'حذف',ic:'x',bad:1,fn:async()=>{if(await ask('حذف هذه السلسلة؟\nالمستندات الجارية تكمل بمراحلها المحفوظة، والجديدة تُعتمد بخطوة واحدة أو بسلسلة أخرى.'))run('delWf',{id:i},'تم الحذف')}}],{title:'السلسلة'})};
A.xwf=i=>A.wfm(i);
const TPL=[['مدير واحد','اعتماد من شخص أو دور واحد',[{name:'الاعتماد'}]],['مراجعة ثم اعتماد','مرحلتان: مراجعة مالية ثم قرار المدير',[{name:'المراجعة المالية'},{name:'اعتماد المدير'}]],['حسب المبلغ','المدير دائمًا، والإدارة العليا للمبالغ الكبيرة فقط',[{name:'مدير الإدارة'},{name:'الإدارة العليا',min:50000}]],['لجنة','يعتمد كل أعضاء اللجنة قبل التنفيذ',[{name:'اللجنة',need:'all'},{name:'الاعتماد النهائي'}]],['سلسلة فارغة','تبني المراحل بنفسك',[{}]]];
A.nwt=k=>{const d=sheet('ابدأ من قالب',`<div class="wf-tp">${TPL.map((t,i)=>`<button type="button" data-t="${i}"><b>${t[0]}</b><small>${t[1]}</small></button>`).join('')}</div>`);d.querySelector('.wf-tp').onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;d.close();const t=TPL[+b.dataset.t];A.nwf('',0,{kind:k||'PR',name:t[0]==='سلسلة فارغة'?'':t[0],levels:t[2]})}};
A.nwk=k=>A.nwt(k);

/* ---------- مصمم السلسلة ---------- */
let W=null;
const lvN=l=>({name:'',users:[],profs:[],need:'any',min:0,sla:0,esc:'',fin:false,...l,users:[...(l&&l.users||[])],profs:[...(l&&l.profs||[])]});
const chip=(k,v,n)=>`<span class="apc"><i>${k==='p'?svg('shield',13):ini(uN(v))}</i>${esc(k==='p'?prN(v):uN(v))}<button type="button" data-a="lvrm" data-i="${n}|${k}|${esc(v)}" aria-label="إزالة">×</button></span>`;
const peopleOf=l=>{const s=new Set(l.users);(D.users||[]).forEach(u=>{if(u.active&&u.prof&&l.profs.includes(u.prof))s.add(u.username)});return s};
const lvW=(l,i)=>{const w=[];if(!l.users.length&&!l.profs.length)w.push('أضف معتمدًا أو دورًا');l.profs.forEach(p=>{if(!(D.users||[]).some(u=>u.active&&u.prof===p))w.push('لا يوجد مستخدم فعّال بدور «'+prN(p)+'»')});l.users.forEach(n=>{const u=(D.users||[]).find(x=>x.username===n);if(u&&!u.active)w.push('حساب '+u.name+' موقوف');const j=W.levels.findIndex((x,k)=>k<i&&x.users.includes(n));if(j>=0)w.push(uN(n)+' يعتمد المرحلة '+(j+1)+' أيضًا، ولا يعتمد الشخص مرحلتين')});if(+l.need>1&&peopleOf(l).size<+l.need)w.push('المتاح '+peopleOf(l).size+' فقط من '+l.need+' معتمدين');return w};
const lvCard=(l,i)=>{const w=lvW(l,i),ad=l.min>0||l.sla>0||l.adv;return `<div class="wf-lv" data-n="${i}"><div class="wf-lh"><span class="wf-no2">${i+1}</span><input data-lf="name" placeholder="اسم المرحلة، مثال: المراجعة المالية" value="${esc(l.name)}" aria-label="اسم المرحلة"><span class="wf-lb"><button type="button" class="pdd" data-a="lvmv" data-i="${i}|-1"${i?'':' disabled'} aria-label="تقديم">▲</button><button type="button" class="pdd" data-a="lvmv" data-i="${i}|1"${i<W.levels.length-1?'':' disabled'} aria-label="تأخير">▼</button><button type="button" class="pdd" data-a="lvx" data-i="${i}" aria-label="حذف المرحلة">×</button></span></div>
  <label>من يعتمد؟</label><div class="chs">${l.users.map(u=>chip('u',u,i)).join('')}${l.profs.map(p=>chip('p',p,i)).join('')}<button type="button" class="b s o" data-a="lvpk" data-i="${i}">+ إضافة</button></div>
  ${l.users.length+l.profs.length>1||l.profs.length?`<div class="wf-nd"><span>يكفي:</span><div class="seg">${[['any','أي واحد منهم'],['all','كلهم'],['n','عدد محدد']].map(o=>`<button type="button" class="${(o[0]==='n'?+l.need>1:l.need===o[0])?'on':''}" data-a="lvnd" data-i="${i}|${o[0]}">${o[1]}</button>`).join('')}</div>${+l.need>1?`<input type="number" min="2" max="10" data-lf="need" value="${l.need}" aria-label="عدد المعتمدين" style="width:76px">`:''}</div>`:''}
  ${ad?`<div class="wf-ad"><div><label>تُطلب للمبالغ من</label><input type="number" min="0" data-lf="min" value="${l.min||''}" placeholder="كل المبالغ"></div><div><label>مدة القرار (ساعة)</label><input type="number" min="0" max="720" data-lf="sla" value="${l.sla||''}" placeholder="بلا مدة"></div><div><label>عند التأخر يُصعَّد إلى</label><select data-lf="esc"><option value="">تذكير فقط</option>${(D.users||[]).filter(u=>u.active).map(u=>`<option value="${esc(u.username)}"${u.username===l.esc?' selected':''}>${esc(u.name)}</option>`).join('')}</select></div></div>`:`<button type="button" class="wf-mr" data-a="lvad" data-i="${i}">خيارات: مبلغ تبدأ منه، مدة القرار، التصعيد</button>`}
  ${w.length?`<div class="wf-w">${w.map(esc).join('<br>')}</div>`:''}</div>`};
const draw=()=>{const b=$('#wfd');if(!b)return;b.innerHTML=W.levels.map((l,i)=>lvCard(l,i)+`<button type="button" class="wf-add" data-a="lvadd" data-i="${i+1}" title="إضافة مرحلة هنا">${svg('plus',14)}<span>مرحلة</span></button>`).join('');pv()};
const pv=()=>{const p=$('#wfp');if(p){const k=KD(($('#mb [name=kind]')||{}).value||W.kind);p.innerHTML=flow(W.levels,{ic:k.app,t:k.label})}};
const msel=(id,L,v)=>`<div class="wf-ms" id="${id}">${L.map(x=>`<label class="chk"><input type="checkbox" value="${esc(x[0])}"${v.includes(x[0])?' checked':''}> ${esc(x[1])}</label>`).join('')||'<span class="mu">لا يوجد</span>'}</div>`;
A.nwf=(i,copy,tpl)=>{const x=i?AP().rules.find(r=>r.id==i):{min:0,max:0,active:true,projs:[],depts:[],...tpl};if(!x)return;
  W={kind:x.kind,levels:(x.levels||[{}]).map(lvN)};const PJs=(D.projects||[]).filter(p=>p.active||x.projs.includes(p.code)).map(p=>[p.code,p.name]),DPs=(D.depts||[]).filter(p=>p.active||x.depts.includes(p.code)).map(p=>[p.code,p.name]),cond=x.projs.length||x.depts.length;
  mdl(i&&!copy?'تعديل سلسلة اعتماد':'سلسلة اعتماد جديدة',
   fld('اسم السلسلة','name',copy?x.name+' (نسخة)':x.name||'','text','full f1')+sel('تنطبق على','kind',(AP().kinds||[]).map(k=>[k.kind,k.label]),x.kind)+sel('الحالة','active',[['true','فعّالة'],['false','موقوفة']],String(x.active!==false&&!copy))
   +`<div class="wf-amt">${fld('من مبلغ','min',x.min||'','number')}</div><div class="wf-amt">${fld('إلى مبلغ (فارغ = بلا حد)','max',x.max||'','number')}</div>`
   +`<details class="full wf-cd"${cond?' open':''}><summary>شروط إضافية: مشروع أو إدارة محددة</summary><div class="g2"><div><label>المشروعات (بلا تحديد = الكل)</label>${msel('wfpj',PJs,x.projs)}</div><div><label>إدارة صاحب المستند (بلا تحديد = الكل)</label>${msel('wfdp',DPs,x.depts)}</div></div></details>`
   +sec('المراحل بالترتيب')+`<div class="full" id="wfd"></div>`+sec('المسار كما سيمر به المستند')+`<div class="full" id="wfp"></div>`+fld('ملاحظة لمديري النظام (اختياري)','note',x.note||'','text','full f1')
   +'<div class="full mu">لا يعتمد صاحب المستند مستنده، ولا يعتمد الشخص مرحلتين. مدير النظام يستطيع اعتماد أي مرحلة، ويظهر ذلك في السجل. المستندات التي بدأت مسارها تكمله بالمراحل التي بدأت بها.</div>',
   ()=>{const o=rd();if(i&&!copy)o.id=i;o.levels=W.levels.map(l=>({...l,adv:undefined}));o.projs=$$('#wfpj input:checked').map(e=>e.value);o.depts=$$('#wfdp input:checked').map(e=>e.value);
     const n=W.levels.findIndex(l=>!l.users.length&&!l.profs.length);if(n>=0){toast('المرحلة '+(n+1)+': أضف معتمدًا أو دورًا',1);const c=$$('.wf-lv')[n];if(c)c.scrollIntoView({block:'center'});return false}
     return run('saveWf',o,'تم حفظ السلسلة')});
  draw();const ka=()=>{const a=KD($('#mb [name=kind]').value).amt;$$('.wf-amt').forEach(e=>e.hidden=!a);if(!a){$('#mb [name=min]').value='';$('#mb [name=max]').value=''}pv()};$('#mb [name=kind]').onchange=ka;ka()};
const dirty=()=>{pgDirty=true};
A.lvadd=i=>{if(W.levels.length>=8){toast('الحد 8 مراحل',1);return}W.levels.splice(+i,0,lvN({}));dirty();draw()};
A.lvx=async i=>{if(W.levels.length<2){toast('لا بد من مرحلة واحدة على الأقل',1);return}W.levels.splice(+i,1);dirty();draw()};
A.lvmv=i=>{const [a,d]=i.split('|').map(Number),b=a+d;if(b<0||b>=W.levels.length)return;[W.levels[a],W.levels[b]]=[W.levels[b],W.levels[a]];dirty();draw()};
A.lvrm=i=>{const [n,k,...v]=i.split('|'),l=W.levels[+n],a=k==='p'?'profs':'users';l[a]=l[a].filter(x=>x!==v.join('|'));dirty();draw()};
A.lvnd=i=>{const [n,k]=i.split('|');W.levels[+n].need=k==='n'?2:k;dirty();draw()};
A.lvad=i=>{W.levels[+i].adv=1;draw()};
document.addEventListener('input',e=>{const t=e.target,c=t.closest&&t.closest('.wf-lv');if(!c||!t.dataset.lf||!W)return;const l=W.levels[+c.dataset.n],k=t.dataset.lf;l[k]=k==='name'||k==='esc'?t.value:k==='need'?(+t.value>1?Math.min(10,Math.floor(+t.value)):2):Math.max(0,+t.value||0);pv()});
document.addEventListener('change',e=>{const t=e.target,c=t.closest&&t.closest('.wf-lv');if(c&&t.dataset.lf==='esc'&&W)W.levels[+c.dataset.n].esc=t.value});
/* اختيار المعتمدين: أشخاص وأدوار مع بحث واختيار أكثر من واحد */
A.lvpk=i=>{const l=W.levels[+i],U=new Set(l.users),P=new Set(l.profs),row=(k,v,t,s)=>`<label class="pmi wf-pk"><input type="checkbox" data-k="${k}" value="${esc(v)}"${(k==='p'?P:U).has(v)?' checked':''}><span>${esc(t)}<small>${esc(s)}</small></span></label>`;
  const us=(D.users||[]).filter(u=>u.active),nU=p=>us.filter(u=>u.prof===p.id).length,pf=(D.profiles||[]).filter(p=>p.active).sort((a,b)=>!!nU(b)-!!nU(a));
  const d=sheet('من يعتمد هذه المرحلة؟',`<div class="pml"><div class="pms">أدوار: كل من يحمل الدور الآن أو لاحقًا</div>${pf.map(p=>row('p',p.id,p.name,us.filter(u=>u.prof===p.id).map(u=>u.name).slice(0,3).join('، ')||'لا مستخدمين بهذا الدور')).join('')||'<div class="mu shn">لا أدوار</div>'}<div class="pms">أشخاص بعينهم</div>${us.map(u=>row('u',u.username,u.name,u.role==='admin'?'مدير النظام':u.profName||'بلا دور')).join('')}</div>`,{cls:'pmx',bar:'<div class="shq"><input type="search" placeholder="ابحث بالاسم أو الدور…" aria-label="بحث"></div>',foot:'<button type="button" class="b" data-ok>تم</button>'});
  d.querySelector('.shq input').oninput=e=>{const q=nz(e.target.value);d.querySelectorAll('.wf-pk').forEach(r=>r.hidden=!!q&&!nz(r.textContent).includes(q))};
  d.querySelector('[data-ok]').onclick=()=>{const g=k=>[...d.querySelectorAll(`input[data-k=${k}]:checked`)].map(x=>x.value);l.users=g('u');l.profs=g('p');if(l.users.length+l.profs.length<2&&!l.profs.length)l.need='any';d.close();dirty();draw()}};
/* تجربة السلسلة على مستند افتراضي قبل استخدامها فعليًا */
A.wsim=k0=>{const ks=AP().kinds,d=sheet('تجربة على مستند',`<div class="db" id="wsf">${sel('نوع المستند','kind',ks.map(k=>[k.kind,k.label]),k0||'PR')}${fld('المبلغ','amount','10000','number')}${sel('المشروع','proj',[['','— بلا مشروع —']].concat((D.projects||[]).filter(p=>p.active).map(p=>[p.code,p.name])),'')}${sel('صاحب المستند','by',[['','— أي مستخدم —']].concat((D.users||[]).filter(u=>u.active).map(u=>[u.username,u.name])),'')}</div><div id="wsr"></div>`,{cls:'wide',foot:'<button type="button" class="b" data-ok>عرض المسار</button><button type="button" class="b o" data-shx>إغلاق</button>'});
  const go=async()=>{const g=n=>d.querySelector('[name='+n+']').value,by=g('by'),k=g('kind'),r=d.querySelector('#wsr');r.innerHTML='<div class="mu">جارٍ الفحص…</div>';
   try{const j=await api('wfSim',{kind:k,amount:g('amount'),proj:g('proj'),by,dept:((D.users||[]).find(u=>u.username===by)||{}).dept||''});
    r.innerHTML=(j.none?`<p><b>لا توجد سلسلة تنطبق:</b> يُعتمد بخطوة واحدة من مدير المديول.</p>`:`<p>ستُطبَّق سلسلة <b>«${esc(j.name)}»</b>:</p>${flow(j.stages,{ic:KD(k).app,t:KD(k).label})}${j.stages.filter(s=>!s.skip&&!s.who.length).length?'<div class="wf-w">توجد مرحلة لا يملك أحد اعتمادها غير مدير النظام في هذه الحالة.</div>':''}`)+(j.why.length?`<div class="wa-lg">${j.why.map(w=>`<div>${st(w.hit?'مطبّقة':'غير مطبّقة',w.hit?'ok':'nu')} <b>${esc(w.name)}</b> <small>${esc(w.why)}</small></div>`).join('')}</div>`:'')}catch(e){r.innerHTML='<p class="mu">'+esc(e.message)+'</p>'}};
  d.querySelector('[data-ok]').onclick=go;go()};

/* ================================ التفويض ================================ */
const dlS=x=>!x.active?'موقوف':x.end<today()?'منتهٍ':x.start>today()?'قادم':'ساري';
V.ap_dl=()=>{const L=AP().deleg.slice().sort((a,b)=>a.end<b.end?1:-1);
  return head('تفويض الاعتماد','ndl','+ تفويض')+`<div class="box"><p class="mu">المفوَّض إليه يعتمد بدلًا من صاحب الصلاحية خلال الفترة فقط، ويظهر في السجل أنه اعتمد بالتفويض.</p>${tbl(['من','إلى','من تاريخ','إلى تاريخ','المستندات','ملاحظة','الحالة','إجراءات'],L.map(x=>[esc(uN(x.from)),esc(uN(x.to)),esc(x.start),esc(x.end),x.kinds?esc(String(x.kinds).split(',').map(k=>KD(k).label).join('، ')):'الكل',esc(x.note||'—'),st(dlS(x)),btn('ndl',x.id,'تعديل','o')+btn('xdl',x.id,'حذف','r')]))}</div>`};
A.ndl=i=>{const x=i?AP().deleg.find(r=>r.id==i):{from:D.user.username,start:today(),end:'',active:true,kinds:''};if(!x)return;const ks=String(x.kinds||'').split(',').filter(Boolean),us=(D.users||[]).length?D.users.filter(u=>u.active).map(u=>[u.username,u.name]):AP().ppl||[];
  mdl(i?'تعديل تفويض':'تفويض جديد',(adm()?sel('من (صاحب الصلاحية)','from',us,x.from):'')+(us.length?sel('إلى','to',[['','— اختر —']].concat(us.filter(u=>u[0]!==(adm()?'':D.user.username))),x.to):fld('إلى (اسم المستخدم)','to',x.to||''))+fld('من تاريخ','start',x.start,'date')+fld('إلى تاريخ','end',x.end,'date')+(i?sel('الحالة','active',[['true','فعّال'],['false','موقوف']],String(!!x.active)):'')+`<div class="full"><label>أنواع المستندات (بلا تحديد = كل ما يعتمده)</label>${msel('dlk',AP().kinds.map(k=>[k.kind,k.label]),ks)}</div>`+fld('ملاحظة','note',x.note||'','text','full f1'),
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
{const o=A.go;A.go=v=>{if(v==='ap_hist')ST.H=null;if(v==='ap_in'){ST.auto=0;ST.tab=ST.tab==='done'?'list':ST.tab}o(v)}}

/* ---------- إخفاء أزرار الاعتماد عمّن ليس معتمد المرحلة الحالية ---------- */
const BM={pst:'JE',rjj:'JE',bapd:'AID',apr:'AID',apd:'DON',lva:'LV',lvr:'LV',rok:'REQ',rrj:'REQ',cok:'CNT',crj:'CNT',apm:'MO',iad:'ADV',pya:'PAY',ok:'PR|PO',rj:'PR|PO'};
let hq=0;
const hideAp=()=>{hq=0;const P=D.ap;if(!P||!D.user||D.user.role==='admin'||!(P.chain||[]).length)return;
  const ch=new Set(P.chain),mn=new Set(P.mineDocs||[]);
  document.querySelectorAll('button[data-a]').forEach(b=>{let ks=BM[b.dataset.a],id=b.dataset.i||'';
    if(b.dataset.a==='adv'){const [d,to]=id.split('|');if(to!=='معتمد')return;ks='PO';id=d}
    if(!ks)return;const k=ks.split('|').find(z=>ch.has(z+'|'+id));
    if(k&&!mn.has(k+'|'+id)){const sp=document.createElement('small');sp.className='mu';sp.textContent='بانتظار المعتمد';b.replaceWith(sp)}})};
new MutationObserver(()=>{if(!hq){hq=1;requestAnimationFrame(hideAp)}}).observe(document.body,{childList:true,subtree:true});
})();
