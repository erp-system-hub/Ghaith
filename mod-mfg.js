/* =====================================================================
   التكاليف والإنتاج (1): لوحة التحكم، أوامر الإنتاج (إنشاء، صرف الخامات، مرتجع، تسجيل عمل، إقفال الأمر وتسجيل الإنتاج، الانحرافات)، مراكز العمل
   التكاليف والمنتجات والمصروفات والمحاكاة والتقارير في mod-cost.js، والجاهزية والتخطيط والجدولة والجودة في mod-mrp.js
   مرتبط بالمخازن (مستندات MIS/MRT/MFR بالمتوسط المرجح والأقرب انتهاءً)، والحسابات (إنتاج تحت التشغيل)، والمشاريع، والمرفقات.
   ===================================================================== */
(()=>{
const MF=()=>D.mfg||{orders:[],boms:[],wcs:[],whs:[],docs:[],times:[],elems:[],caps:{}};
const mr=()=>MF().role;
const isM=()=>['admin','manager'].includes(mr());
const canW=()=>['admin','manager','operator'].includes(mr());
const cst=()=>MF().cost;
const seeC=()=>cst()&&canGo('mfg','m_cost'); // يرى تفاصيل التكاليف
const CAT=()=>D.catalog||[];
const itO=id=>CAT().find(x=>x.id==id)||{};
const itN=id=>{const i=itO(id);return i.code?i.code+' · '+i.name:'؟'};
const itU=id=>itO(id).unit||'';
const whN=id=>((MF().whs||[]).find(w=>w.id==id)||{}).name||'—';
const bomO=id=>MF().boms.find(x=>x.id==id)||{};
const moO=id=>MF().orders.find(x=>x.id==id)||{};
const wcO=id=>MF().wcs.find(x=>x.id==id)||{};
const wcN=id=>{const w=wcO(id);return w.code?w.code+' · '+w.name:'—'};
const DTM={MIS:'صرف خامات',MRT:'مرتجع خامات',MFR:'استلام منتج تام'};
const r2=n=>Math.round((+n||0)*100)/100,r3=n=>Math.round((+n||0)*1000)/1000;
const ST={short:null,fs:''};
const fin=x=>['مكتمل','مقفل'].includes(x.st)&&x.done>0;
const dOf=x=>(x.res&&x.res.date)||x.start; // تاريخ الإنتاج
const uCost=x=>x.done>0?(x.fgV+(x.varV||0))/x.done:0;
const pjn=v=>{const p=v&&pjf(v);return p?p.name:v||''};
const sgk=v=>Math.abs(+v||0)>=1000?`<span class="${v>0?'warn':'good'}">${LRM}${v>0?'+':''}${nfmt(v,{maximumFractionDigits:0})}</span>`:sgn(v); // للبطاقات: بلا قروش للأرقام الكبيرة
const fk=v=>Math.abs(+v||0)>=1e4?kfmt(v):f(v);
const sgn=v=>`<span class="${v>.005?'warn':v<-.005?'good':''}">${LRM}${v>.005?'+':''}${f(v)}</span>`;

MODS.mfg={title:'التكاليف والإنتاج',has:()=>D.user.mods.mfg&&D.mfg,nav:()=>[['m_dash','لوحة التحكم'],['m_bom','المنتجات وبطاقة التكلفة']].concat(cst()?[['m_cost','المصروفات التشغيلية'],['m_exp','المصروفات الفعلية'],['m_sim','المحاكاة']]:[],[['m_mo','أوامر الإنتاج'],['m_sch','جدول الإنتاج'],['m_qc','الجودة'],['m_ready','جاهزية التنفيذ'],['m_plan','خطة الاحتياجات والشراء']],mr()==='operator'?[]:[['m_rep','التقارير']],[['m_wc','مراكز العمل']])};

/* ---------- كميات الوصفة (نفس تعريف الخادم في Mfg.gs) ---------- */
const gross=(q,s)=>{q=+q||0;s=Math.max(0,+s||0);return s>0?(s<=90?q/(1-s/100):q*(1+s/100)):q};
const goodOf=b=>(+b.qty||1)*(1-Math.min(90,Math.max(0,+b.loss||0))/100);
const WHOLE=/^(قطعة|قطعه|حبة|علبة|علبه|عبوة|عبوه|كيس|طبق|كوب|وحدة|ملعقة|شنطة|غطاء|صينية|وجبة|كرتونة|كرتون|زجاجة|برطمان|باكت|باكو|بطانية|طقم|عدد)$/;
const need=(b,c,n)=>{const q=gross(c.pk?(+c.q||0)*(+b.qty||1):c.q,c.scrap)*n/goodOf(b);return r3(c.pk&&WHOLE.test(itU(c.item).trim())?Math.ceil(q-1e-6):q)};
const needs=(b,n)=>{const m=new Map();(b.comps||[]).forEach(c=>{const x=m.get(c.item)||{item:c.item,q:0};x.q=r3(x.q+need(b,c,n));m.set(c.item,x)});return [...m.values()]};
/* قراءات الشاشات: تُعرض آخر نسخة فورًا وتُجلب الأحدث في الخلفية عند تغيّر البيانات */
const RD={};
const get=(name,act,data,done)=>{const c=RD[name]||(RD[name]={}),sig=act+JSON.stringify(data),k=sig+'|'+dataSeq;
  if(c.k!==k&&c.bz!==k){c.bz=k;api(act,data).then(j=>{if(c.bz!==k)return;c.bz='';const ch=c.sig!==sig||JSON.stringify(c.j)!==JSON.stringify(j)||c.err;c.k=k;c.sig=sig;c.j=j;c.err='';if(ch)done(j)},e=>{if(c.bz!==k)return;c.bz='';c.k=k;if(e.stale)return;c.sig=sig;c.j=null;c.err=e.message||'تعذر التحميل';done(null)})}
  return c.sig===sig?c:{}};
const fill=(id,html)=>{const e=$(id);if(e){e.innerHTML=html;if(window.viewDone)viewDone($('#v'))}};
const errB=m=>`<div class="nt e">${svg('warn',17)}<span>${esc(m)}</span></div>`;
/* ---------- أنواع المنتجات: وجبات، كراتين، شنط… بوحدة كل نوع (الإعدادات ← التكاليف والإنتاج) ---------- */
const TYL=()=>MF().types||[],TF={v:''},theU=u=>{u=String(u||'').trim();return u&&!/\s/.test(u)&&!/^ال/.test(u)?'ال'+u:'الوحدة'};
const uB=b=>itU(b.item)||'وحدة',usedT=()=>{const u=[...new Set(MF().boms.map(b=>b.type))],o=TYL().map(t=>t.n);return u.sort((a,b)=>(o.indexOf(a)+99)%99-(o.indexOf(b)+99)%99)};
const inT=t=>!TF.v||t===TF.v,moT=x=>bomO(x.bom).type||'',tyT=t=>t?`<span class="tyg">${esc(t)}</span>`:'';
/* شريط اختيار النوع: يظهر فقط لمن ينتج أكثر من نوع، واختياره يسري على كل شاشات المديول */
const tyBar=()=>{const T=usedT();if(TF.v&&!T.includes(TF.v))TF.v='';return T.length>1?`<div class="seg tyb" role="group" aria-label="نوع المنتج">${[['','كل المنتجات']].concat(T.map(t=>[t,t])).map(t=>`<button type="button" class="${TF.v===t[0]?'on':''}" data-a="mTy" data-i="${esc(t[0])}">${esc(t[1])}</button>`).join('')}</div>`:''};
A.mTy=t=>{TF.v=t;render()};
/* وحدة مجموعة منتجات: وحدتها إن اتفقت، وإلا «وحدة» */
const uAll=L=>{const u=[...new Set(L)];return u.length===1?u[0]:'وحدة'};
/* تكلفة الوحدة الفعلية آخر 4 شهور لكل منتج (أكثر 4 منتجات إنتاجًا) */
const costSpec=()=>{const from=new Date(Date.now()-120*864e5).toISOString().slice(0,10),m=new Map();MF().orders.filter(x=>fin(x)&&dOf(x)>=from&&x.fgV>0&&inT(moT(x))).forEach(x=>{const a=m.get(x.bom)||[];a.push([dOf(x),r2(uCost(x)),x]);m.set(x.bom,a)});
  const S=[...m].map(([b,p])=>({n:bomO(b).name||itO(p[0][2].item).name||'—',p:p.sort((x,y)=>x[0]<y[0]?-1:1)})).sort((a,b)=>b.p.length-a.p.length).slice(0,4);if(!S.some(s=>s.p.length>1))return null;
  // منتجات بأسعار متباعدة (وجبة وكرتونة): خط السعر يبدو مستويًا، فنعرض الفعلي كنسبة من المعياري لكل منتج
  const mx=S.map(s=>Math.max(...s.p.map(p=>p[1])));if(Math.max(...mx)>3*Math.min(...mx)){const P=S.map((s,i)=>({n:s.n,c:'--s'+(i+1),p:s.p.filter(p=>p[2].su>0).map(p=>[p[0],Math.round(p[1]/p[2].su*1000)/10,p[2].no,p[2].id])})).filter(s=>s.p.length);if(P.some(s=>s.p.length>1))return {...timeSpec(P.concat([{n:'المعياري = 100%',dash:1,v:100}]),{from,to:today(),act:'vmo',fv:v=>nfmt(v,{maximumFractionDigits:1})+'%'}),title:'التكلفة الفعلية مقابل المعياري',sub:'آخر 4 شهور، لكل منتج. فوق 100% زيادة عن المعياري'}}return timeSpec(S.map((s,i)=>({n:s.n,c:'--s'+(i+1),p:s.p.map(p=>[p[0],p[1],p[2].no,p[2].id])})),{from,to:today(),act:'vmo'})};
/* سلاسل زمنية بتواريخ فعلية: [{n,c,dash,p:[[تاريخ، قيمة، وصف، معرّف]]}] ← مواصفة منحنى */
const timeSpec=(S,o={})=>{const P=S.filter(s=>!s.dash).flatMap((s,k)=>s.p.map(p=>({d:p[0],k:p[0]+'|'+(p[2]||''),t:p[2],id:p[3]}))),K=[...new Map(P.map(p=>[p.k,p])).values()].sort((a,b)=>a.k<b.k?-1:1),a=Date.parse(o.from||K[0].d),b=Math.max(Date.parse(o.to||K[K.length-1].d),Date.parse(K[K.length-1].d)),sp=Math.max(864e5,b-a),X=d=>Math.max(0,(Date.parse(d)-a)/sp);
  const mon=[];for(let d=new Date(a);d.getTime()<=b;d=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1)))mon.push([X(d.toISOString().slice(0,10)),d.toLocaleDateString('ar-EG',{month:'long',timeZone:'UTC'})]);const tk=mon.filter((m,i)=>i===mon.length-1?m[0]<.97:mon[i+1][0]-m[0]>.12);
  return {t:'line',join:1,zero:0,xs:K.map(p=>X(p.d)),tk,x:K.map(p=>p.d),full:K.map(p=>(p.t?p.t+' · ':'')+p.d),xl:'التاريخ',s:S.map(s=>({n:s.n,c:s.c,dash:s.dash,v:s.dash?K.map(()=>s.v):K.map(p=>{const h=s.p.find(z=>z[0]+'|'+(z[2]||'')===p.k);return h?h[1]:null})})),...(o.act?{act:[o.act,K.map(p=>p.id)]}:{}),...(o.fv?{fv:o.fv}:{}),h:o.h||230}};
const costBox=(o={})=>{if(!seeC())return '';const c=costSpec();return c?CH.box({title:'تكلفة الوحدة الفعلية',sub:'آخر 4 شهور، ج.م لكل وحدة',...c,...o}):''};
const CS=[['mat','مكونات',1],['pack','تغليف',2],['lab','أجور تشغيل',3],['oh','أعباء مركز العمل',4],['ind','مصروفات تشغيلية',5]];
const stack=(o,tot)=>tot>0?`<div class="stk" role="img" aria-label="${esc(CS.filter(c=>o[c[0]]>0).map(c=>c[1]+' '+Math.round(o[c[0]]/tot*100)+'%').join('، '))}">${CS.filter(c=>o[c[0]]/tot>.004).map(c=>`<i style="flex:${o[c[0]]/tot};--k:var(--s${c[2]})" title="${c[1]}: ${f(o[c[0]])} (${Math.round(o[c[0]]/tot*1000)/10}%)"></i>`).join('')}</div>`:'';
/* مكونات تكلفة كل منتج: شريط لكل منتج والضغط يفتح بطاقته */
const mixSpec=(R,o={})=>{const K=CS.filter(c=>R.some(x=>Math.abs(x[c[0]]||0)>.004));return {t:'comp',title:'مكونات تكلفة كل منتج',sub:'ج.م لكل وحدة',x:R.map(x=>x.name),s:K.map(c=>({n:c[1],c:'--s'+c[2],v:R.map(x=>r2(x[c[0]]))})),vt:R.map(x=>f(x.unit)),...(R[0]&&(R[0].bom||R[0].id)?{act:['rcO',R.map(x=>x.bom||x.id)]}:{}),...o}};
window.MFX={pjn,sgk,fk,gross,goodOf,need,needs,get,fill,errB,timeSpec,CS,stack,mixSpec,seeC,sgn,fin,dOf,uCost,WHOLE,RD,TYL,TF,theU,uB,uAll,usedT,inT,moT,tyT,tyBar};

/* ---------- عناصر مشتركة ---------- */
const itemOpts=cur=>'<option value="">— الصنف —</option>'+CAT().map(i=>`<option value="${esc(i.id)}"${i.id==cur?' selected':''}>${esc(i.code+' · '+i.name+' ('+i.unit+')')}</option>`).join('');
const wcOpts=cur=>'<option value="">— مركز العمل —</option>'+MF().wcs.filter(w=>w.active||w.id==cur).map(w=>`<option value="${esc(w.id)}"${w.id==cur?' selected':''}>${esc(w.code+' · '+w.name)}</option>`).join('');
const whOpts=()=>[['','— اختر المخزن —']].concat((MF().whs||[]).map(w=>[w.id,w.code+' · '+w.name]));
const delBtn='<td><button type="button" class="b s r" aria-label="حذف السطر" onclick="this.closest(\'tr\').remove()">✕</button></td>';
const num=(cls,v,w,ph)=>`<input class="${cls}" type="number" min="0" step="any" value="${v==null||v===''?'':v}"${ph?` placeholder="${ph}"`:''} style="width:${w||90}px">`;
const ivT=id=>((D.inv&&D.inv.items)||[]).find(z=>z.id==id)||{};
const reopen=id=>r=>{if(r!==false)setTimeout(()=>A.vmo(id),60);return r!==false};
Object.assign(MFX,{itemOpts,wcOpts,whOpts,delBtn,num});

/* ---------- لوحة التحكم ---------- */
const prog=(a,b)=>pgb(a,b);
const lateM=x=>['معتمد','قيد التنفيذ'].includes(x.st)&&x.due&&x.due<today();
const prm=x=>x.prio&&x.prio!=='عادي'?' '+st(x.prio):'';
const dashK=()=>{const c=get('dash','mfgDash',{},()=>{if(view==='m_dash'){fill('#mdk',dashK());fill('#mdb',dashB())}}),j=c.j;if(c.err)return errB(c.err);if(!j)return '<div class="cards">'+'<div class="sk"></div>'.repeat(5)+'</div>';
  const T=(j.types||[]).filter(t=>inT(t.n)),q=T.reduce((s,t)=>s+t.q,0),bad=T.reduce((s,t)=>s+t.bad,0),mk=q+bad,act=T.reduce((s,t)=>s+(t.unit||0)*t.q,0),sd=T.reduce((s,t)=>s+(t.su||0)*t.q,0),dv=sd>0?Math.round((act-sd)/sd*1000)/10:null,un=r2((j.actual||0)-(j.applied||0));
  /* لكل نوع بطاقته بوحدته ومتوسط تكلفته: متوسط واحد لوجبة وكرتونة معًا لا معنى له */
  const TC=(T.length?T:[{n:TF.v||'إنتاج صالح',u:'',q:0}]).slice(0,3).map(t=>[t.n+' هذا الشهر',q3(t.q)+(t.u?` <small class="mu">${esc(t.u)}</small>`:'')+(t.unit?`<small class="mu kln">متوسط ${esc(theU(t.u))} ${f(t.unit)} ج.م</small>`:''),'','m_mo']);
  return cardsH(TC.concat([dv!=null&&act?['الانحراف عن المعياري',`${LRM}${dv>0?'+':''}${dv}%`,dv>5?'al':dv>0?'wn':'gd','m_rep']:null,['نسبة الصالح',mk?Math.round(q/mk*1000)/10+'%':'—',mk&&bad/mk>.05?'wn':'gd'],
    !TF.v&&j.actual!==undefined&&(j.actual||j.applied)?[un>0?'مصروفات لم تُحمَّل على المنتجات':'محمّل بالزيادة',fk(Math.abs(un)),un>j.applied*.05?'al':'','m_exp']:null]))};
/* الإنتاج الشهري: عمود لكل شهر مقسّم على الأنواع، وتفصيل كل شهر حسب المنتج */
const prodBox=()=>{const M=lastMonths(6),L=MF().orders.filter(x=>x.done>0&&inT(moT(x))),of=m=>L.filter(x=>String(dOf(x)).startsWith(m)),A6=M.flatMap(m=>of(m[0]));if(!A6.length)return ['',''];const sum=a=>r3(a.reduce((s,x)=>s+x.done,0)),T=usedT().filter(t=>A6.some(x=>moT(x)===t)),u=uAll(A6.map(x=>itU(x.item)||'وحدة')),P={};A6.forEach(x=>{const n=itO(x.item).name||x.bomName;P[n]=(P[n]||0)+x.done});const G=Object.entries(P).sort((a,b)=>b[1]-a[1]),K=G.length>5?G.slice(0,4).concat([['منتجات أخرى',r3(G.slice(4).reduce((s,x)=>s+x[1],0))]]):G;
  return [CH.box({t:'cols',title:'الإنتاج الشهري',kpi:q3(sum(A6)),ku:u+' صالحة في 6 أشهر',x:M.map(m=>m[1]),stack:T.length>1?1:0,s:T.length>1?T.slice(0,5).map(t=>({n:t,c:CH.tyC(t),v:M.map(m=>sum(of(m[0]).filter(x=>moT(x)===t)))})):[{n:T[0]||u,v:M.map(m=>sum(of(m[0])))}],by:'حسب المنتج',more:i=>{const o={};of(M[i][0]).forEach(x=>{const n=itO(x.item).name||x.bomName;o[n]=(o[n]||0)+x.done});return Object.entries(o).map(x=>[x[0],r3(x[1])]).sort((a,b)=>b[1]-a[1])},go:canGo('mfg','m_mo')?'mfg|m_mo':'',h:230}),
    K.length>1?CH.box({t:'ring',title:'توزيع الإنتاج على المنتجات',sub:'آخر 6 أشهر',u,x:K.map(x=>x[0]),s:[{n:u,v:K.map(x=>x[1])}]}):'']};
const dashB=()=>{const c=get('dash','mfgDash',{},()=>{}),j=c.j,[p1,p2]=prodBox(),cc=costBox();if(c.err||!j)return CH.grid([[2,p1],[1,p2],[3,cc]])+(c.err?'':'<div class="g2"><div class="sk" style="height:240px"></div><div class="sk" style="height:240px"></div></div>');
  const cov=j.cover.filter(x=>(x.max>0||x.lim)&&inT(x.type)).sort((a,b)=>b.max-a.max).slice(0,8),mix=(j.mix||[]).filter(x=>x.unit&&inT(x.type)).sort((a,b)=>b.unit-a.unit).slice(0,8),vs=j.act!==undefined&&j.g>0&&!TF.v,cp=TF.v?[]:j.caps,pn=x=>x.proj==='*'?'كل المشروعات':pjl(x.proj);
  return CH.grid([[2,p1],[1,p2],[2,cc],
    [1,cp.length===1?CH.box({t:'gauge',title:'الطاقة الشهرية',x:['من طاقة الشهر'],s:[{n:'مخطط ومنتج',v:[r2(cp[0].done+cp[0].plan)]}],of:[cp[0].cap],cap:`أُنتج ${q3(cp[0].done)}، ومخطط ${q3(cp[0].plan)}، من ${q3(cp[0].cap)} وحدة`}):cp.length?CH.box({t:'goal',title:'الطاقة الشهرية لكل مشروع',x:cp.map(pn),s:[{n:'مخطط ومنتج',v:cp.map(x=>r2(x.done+x.plan))}],of:cp.map(x=>x.cap)}):''],
    [2,mix.length?CH.box(mixSpec(mix,canGo('mfg','m_bom')?{}:{act:undefined})):''],
    [1,vs?CH.box({t:'div',title:'سبب انحراف التكلفة',sub:'هذا الشهر، ج.م',kpi:sgk(r2(j.act-j.std)),u:'ج.م',x:['كمية الخامات','أسعار الخامات','المصروفات والتشغيل'],sb:['استهلاك أكثر أو أقل من الوصفة','فرق سعر الشراء عن وقت التخطيط','فرق المحمّل عن المعياري'],s:[{n:'الفرق',v:[j.vq,j.vp,j.voh]}],go:canGo('mfg','m_rep')?'mfg|m_rep':''}):''],
    [2,cov.length?CH.box(CH.top(cov.map(x=>[x.name,x.max,x.lim?'يتوقف عند: '+x.lim:'',q3(x.max)+' '+x.unit+(x.fg?' + '+q3(x.fg)+' جاهز':'')]),{title:'ما يكفيه المخزون الآن',sub:'من الرصيد الصالح غير المحجوز',u:'وحدة',go:canGo('mfg','m_ready')?'mfg|m_ready':''})):'']])};
V.m_dash=()=>{const L=MF().orders.filter(x=>inT(moT(x))),NL=MF().nx?L.concat(MF().nx.filter(x=>inT(moT(x)))):L,wip=cst()?NL.filter(x=>x.st!=='مقفل'&&x.st!=='ملغي').reduce((s,x)=>s+(+x.wip||0),0):0,n=s=>NL.filter(x=>x.st==s).length,late=NL.filter(lateM),run_=L.filter(x=>x.st=='قيد التنفيذ'),wait=L.filter(x=>x.st=='مسودة'),t=today();
  const sh=ST.short;
  const shBox=`<div class="box"><h3>احتياجات الأوامر المفتوحة مقابل الأرصدة</h3>${sh?tbl(['الصنف','الاحتياج المتبقي','المتاح','العجز','الأوامر'],sh.map(x=>[esc(x.code+' · '+x.name),q3(x.need)+' '+esc(x.unit),q3(x.avail),x.short>0?`<b class="warn">${q3(x.short)}</b>`:'—',esc(x.orders.join('، '))])):'<p class="mu">اضغط «تحديث» لحساب الخامات المتبقية على الأوامر المفتوحة ومقارنتها بالأرصدة.</p>'}<div class="rpa"><button class="b o" data-a="mSh">تحديث الاحتياجات</button>${canGo('mfg','m_plan')?'<button class="b g" data-a="go" data-i="m_plan">الخطة الكاملة وطلب الشراء</button>':''}</div></div>`;
  return `<div class="tb"><h2>لوحة التحكم</h2>${tyBar()}${canGo('mfg','m_ready')?'<button class="b o" data-a="go" data-i="m_ready">فحص جاهزية التنفيذ</button>':''}${canW()&&canV('c','m_mo')&&canGo('mfg','m_mo')?'<button class="b g" data-a="nmo" data-i="">+ أمر إنتاج</button>':''}</div><div id="mdk">${dashK()}</div>`
  +cardsH([['بانتظار الاعتماد',n('مسودة'),n('مسودة')?'wn':'','m_mo'],['معتمدة لم تُصرف خاماتها',n('معتمد'),'','m_mo'],['تحت التشغيل',n('قيد التنفيذ'),'','m_mo'],['مكتملة لم تُقفل',n('مكتمل'),'','m_mo'],['متأخرة عن التسليم',late.length,late.length?'al':'','m_sch'],cst()?['قيمة ما تحت التشغيل (ج.م)',fk(wip)]:null])
  +`<div id="mdb">${dashB()}</div>`
  +(run_.length||L.length?`<div class="box"><h3>أوامر تحت التشغيل</h3>${tbl(['الأمر','المنتج','المخطط','أُنتج','التقدم','التسليم','إجراءات'],run_.slice(0,10).map(x=>[esc(x.no),esc(itO(x.item).name||'؟'),q3(x.plan)+' '+esc(itU(x.item)),q3(x.done),prog(x.done,x.plan),x.due?(lateM(x)?`<b class="warn">${esc(x.due)}</b>`:esc(x.due)):'—',btn('vmo',x.id,'تفاصيل','o')+(canW()?btn('mfn',x.id,'تسجيل الإنتاج','g'):'')]))}</div>`:'')
  +(wfAny('MO',isM()&&canDo('m_mo','a','decideMO'))&&wait.length?`<div class="box"><h3>بانتظار الاعتماد</h3>${tbl(['الأمر','المنتج','الكمية','أنشأه','إجراءات'],wait.map(x=>[esc(x.no),esc(itO(x.item).name||'؟'),q3(x.plan),esc(x.byName),btn('vmo',x.id,'عرض','o')+(wfOk('MO',x.id,isM()&&(x.by!==D.user.username||D.user.role==='admin'))?btn('apm',x.id,'اعتماد','g')+btn('rjm',x.id,'رفض','r'):'')]))}</div>`:'')+(L.some(x=>['معتمد','قيد التنفيذ'].includes(x.st))?shBox:'')
  +(!MF().boms.length&&isM()?`<div class="box"><div class="empty"><b>ابدأ بأول منتج</b>أي شيء تجهزونه: وجبة، كرتونة رمضان، شنطة مدرسية… أضف مكوناته وتغليفه، ثم المصروفات التشغيلية، فتظهر تكلفته ومؤشراته هنا.<br><button class="b" data-a="nbm" data-i="" style="margin-top:12px">إضافة منتج</button></div></div>`:'')};
A.mSh=async()=>{const j=await api('mfgShort');ST.short=j.rows;render()};

/* ---------- أوامر الإنتاج ---------- */
V.m_mo=()=>{const c=seeC(),L=MF().orders.filter(x=>(!ST.fs||x.st===ST.fs)&&inT(moT(x)));
  const sf=`<select onchange="mfs(this.value)" style="width:auto" aria-label="الحالة"><option value="">كل الحالات</option>${['مسودة','معتمد','قيد التنفيذ','مكتمل','مقفل','مرفوض','ملغي'].map(s=>`<option${ST.fs===s?' selected':''}>${s}</option>`).join('')}</select>`;
  return head('أوامر الإنتاج',canW()?'nmo':'','+ أمر إنتاج',tyBar()+sf+(isM()&&canV('a')?'<button class="b o" data-a="mfq" data-i="">إنتاج سريع</button>':'')+(canW()&&canV('c')?'<button class="b o" data-a="mwk">خطة أسبوعية</button>':''))+costBox()
  +`<div class="box">${tbl(['الأمر','التاريخ','المنتج','المشروع','المخطط','الصالح','هالك'].concat(c?['المعياري للوحدة','الفعلي للوحدة']:[],['الحالة','إجراءات']),L.map(x=>{const u=fin(x)&&c?uCost(x):0;return [`<b>${esc(x.no)}</b>${prm(x)}`,`<span class="nw">${esc(dOf(x))}</span>`+(x.due&&x.due!==dOf(x)&&!fin(x)?`<br><small class="${lateM(x)?'warn':'mu'} nw">التسليم ${esc(x.due)}</small>`:lateM(x)?'<br><small class="warn">متأخر</small>':''),esc(itO(x.item).name||'؟')+tyT(moT(x))+(x.resp?`<br><small class="mu">${esc(x.resp)}</small>`:''),esc(pjn(x.proj))||'—',q3(x.plan)+' '+esc(itU(x.item)),x.done?q3(x.done):'—',x.scrap?q3(x.scrap):'—'].concat(c?[x.su?f(x.su):'—',u?`<b class="${x.su&&u>x.su*1.05?'warn':''}">${f(u)}</b>`:'—']:[],[`<span class="nw">${st(x.st)}</span>`,
    btn('vmo',x.id,'تفاصيل','o')+(canW()&&x.st==='معتمد'?btn('mis',x.id,'صرف الخامات','g'):'')+(canW()&&x.st==='قيد التنفيذ'?btn('mfn',x.id,'تسجيل الإنتاج','g'):'')+(canW()?btn('cmo',x.id,'نسخ','o'):'')+(['مسودة','مرفوض'].includes(x.st)&&canW()&&(isM()||x.by===D.user.username)?btn('nmo',x.id,x.st==='مرفوض'?'تعديل وإعادة إرسال':'تعديل','o'):'')+(x.st==='مسودة'&&wfOk('MO',x.id,isM()&&(x.by!==D.user.username||D.user.role==='admin'))?btn('apm',x.id,'اعتماد','g')+btn('rjm',x.id,'رفض','r'):'')])}))}</div>`};
window.mfs=v=>{ST.fs=v;render()};
A.cmo=i=>A.nmo('',i);
/* المنتج المربوط بمشروع: تُقصر قائمة المشروع في أمر الإنتاج على مشروعه (أو فروعه)، والوحيد يُختار تلقائيًا */
window.bomPj=(b,p)=>{if(!p||p.tagName!=='SELECT')return;const q=b&&b.proj?pjf(b.proj):null,L=q?pjLeaves(q).filter(x=>!x.out):null,k=L?L.map(x=>x.code).join():'*';if(p.dataset.bp===k)return;const v=p.value;p.dataset.bp=k;
  p.innerHTML=L?(L.length===1?'':'<option value="">— اختر الفرع —</option>')+L.map(x=>`<option value="${esc(x.code)}">${esc(x.code+' · '+pjPath(x))}</option>`).join(''):'<option value="">— بدون مشروع —</option>'+optH(pjOpts(v),v);
  p.value=L?(L.length===1?L[0].code:L.some(x=>x.code===v)?v:''):v;p.dispatchEvent(new Event('change',{bubbles:true}))};
A.nmo=(i,cp)=>{const lw=MF().orders[0]||{},x=i?Object.assign({},moO(i)):cp?{...moO(cp),start:today(),due:'',lot:'',exp:''}:{start:today(),whSrc:lw.whSrc,whDst:lw.whDst};
  if(!MF().boms.filter(b=>b.active).length){toast('أضف منتجًا بمكوناته أولًا من «المنتجات وبطاقة التكلفة»',1);return}
  mdl(i?'تعديل '+x.no:cp?'أمر إنتاج (نسخة من '+x.no+')':'أمر إنتاج جديد',sel('المنتج','bom',[['','— اختر —']].concat(MF().boms.filter(b=>b.active||b.id==x.bom).sort((a,b)=>usedT().indexOf(a.type)-usedT().indexOf(b.type)).map(b=>[b.id,(usedT().length>1?b.type+' · ':'')+b.name+(itO(b.item).name&&itO(b.item).name!==b.name?' ← '+itO(b.item).name:'')+' ('+uB(b)+')'])),x.bom||'','full fl2')+`<div class="moq">${fld('الكمية المطلوبة','plan',x.plan||'','number')}</div>`+fld('تاريخ الإنتاج','start',x.start||'','date')+psl('المشروع (تُحمَّل عليه التكلفة)',x.proj||'')+fld('تاريخ التسليم المخطط','due',x.due||'','date')
   +sel('مخزن الخامات','whSrc',whOpts(),x.whSrc||'')+sel('مخزن المنتج التام','whDst',whOpts(),x.whDst||'')+sel('الأولوية','prio',[['عادي','عادي'],['عاجل','عاجل'],['عاجل جدًا','عاجل جدًا']],x.prio||'عادي')+fld('المسؤول عن التنفيذ','resp',x.resp||'')+(window.moEv?moEv(x.event):'')+fld('عدد المستفيدين المستهدف','ben',x.ben||'','number')+fld('رقم تشغيلة المنتج (اختياري)','lot',x.lot||'')+fld('صلاحية المنتج حتى (تلقائي من مدة الصلاحية)','exp',x.exp||'','date')+'<div class="full" id="mox"></div>'+fld('ملاحظات','note',x.note,'ta','full'),
  ()=>run('saveMO',{...rd(),id:i||undefined,ver:i?x.ver:undefined},'تم حفظ أمر الإنتاج كمسودة').then(r=>r!==false),'حفظ الأمر');
  MOX={k:'',q:null};$('#m [name=bom]').addEventListener('change',()=>{const b=bomO($('#m [name=bom]').value),p=$('#m [name=proj]');bomPj(b,p);moxUp()});bomPj(bomO(x.bom),$('#m [name=proj]'));
  ['plan','whSrc','start'].forEach(k=>{const e=$('#m [name='+k+']');if(e)e.addEventListener(k==='plan'?'input':'change',moxUp)});moxUp()};
// الخامات المطلوبة مقابل الرصيد الصالح في المخزن المختار أثناء تعبئة الأمر
let MOX={};
const moxUp=()=>{const b=$('#mox');if(!b)return;const g=k=>($('#m [name='+k+']')||{}).value||'',m=bomO(g('bom')),p=+g('plan')||0,wh=g('whSrc');{const l=$('#m .moq label .lt')||$('#m .moq label');if(l){const t='الكمية المطلوبة'+(m.id?' ('+uB(m)+')':'');if(l.textContent!==t)l.textContent=t}}if(!m.id||!(p>0)){b.innerHTML='';return}
  const k=[m.id,wh,g('start')].join('|');if(MOX.k!==k){MOX={k,q:null};const dt=g('start');api('mfgAvail',{bom:m.id,wh:wh||undefined,date:dt>today()?dt:undefined}).then(j=>{if(MOX.k===k){MOX.q=j.q;MOX.old=j.old;moxUp()}},()=>{})}
  const Q=MOX.q,R=needs(m,p).map(c=>({...c,a:Q?Q[c.item]||0:null})),bad=R.filter(c=>c.a!=null&&c.a+1e-9<c.q);
  b.innerHTML=`<label>الخامات المطلوبة</label>${Q?(bad.length?`<div class="nt w">${svg('warn',17)}<span>${bad.length} صنف رصيده الصالح لا يكفي${wh?' في المخزن المختار':''}. يمكن حفظ الأمر الآن، لكن الصرف لن يتم قبل توفير الناقص.</span></div>`:`<div class="nt k">${svg('ok',17)}<span>كل الخامات متوفرة${wh?' في المخزن المختار':''}.</span></div>`):''}${tbl(['الصنف','المطلوب','المتاح الصالح','الناقص'],R.map(c=>[esc(itN(c.item)),q3(c.q)+' '+esc(itU(c.item)),c.a==null?'…':q3(c.a),c.a==null?'…':c.a+1e-9<c.q?`<b class="warn">${q3(r3(c.q-c.a))}</b>`:'—']))}`;};
A.apm=async i=>{const x=moO(i);if(!await ask('اعتماد أمر الإنتاج '+x.no+'؟'))return;run('decideMO',{id:i,ver:x.ver,decision:'اعتماد'},'تم اعتماد الأمر')};
A.rjm=i=>{const x=moO(i);if(!x.id)return;if(dlg.open)dlg.close();mdl('رفض أمر الإنتاج '+x.no,`<div class="full mu">يعود الأمر لمن أنشأه مع السبب ليعدّله ويعيد إرساله أو يحذفه.</div>`+fld('سبب الرفض (إلزامي)','reason','','ta','full'),
  ()=>{const r=rd().reason.trim();if(!r){toast('اكتب سبب الرفض',1);return false}return run('decideMO',{id:i,ver:x.ver,decision:'رفض',reason:r},'تم رفض الأمر').then(z=>z!==false)},'تأكيد الرفض')};
A.xmo=i=>{const x=moO(i);mdl('إلغاء '+x.no,fld('سبب الإلغاء','reason','','ta','full'),()=>run('decideMO',{id:i,ver:x.ver,decision:'إلغاء',reason:rd().reason},'تم إلغاء الأمر').then(r=>r!==false),'إلغاء الأمر')};
A.dmo=async i=>{const x=moO(i);if(await ask('حذف المسودة '+x.no+'؟'))run('delMO',{id:i,ver:x.ver},'تم الحذف')};
A.rmo=i=>{const x=moO(i);revMdl('إعادة فتح '+x.no,`<div class="full mu">يعود الأمر «مكتمل» فيمكن عكس استلامه أو صرفه وتصحيحه، ثم يُقفل من جديد. يُعكس قيد فروقات الإقفال إن وُجد.</div>`+fld('سبب إعادة الفتح','reason','','ta','full'),'reopenMO',{id:i},o=>run('reopenMO',{id:i,ver:x.ver,reason:o.reason,revDate:o.revDate},'أُعيد فتح الأمر').then(reopen(i)),'إعادة الفتح')};

const hist=mo=>{const D2=MF().docs.filter(d=>d.refId==mo.id),T=MF().times.filter(t=>t.mo==mo.id),live=!['مقفل','ملغي'].includes(mo.st);if(!D2.length&&!T.length)return '';
  const dr=D2.map(d=>[esc(d.no),esc(DTM[d.type]||d.type),esc(d.date),esc((d.items||[]).map(l=>itN(l.item)+' × '+q3(l.q)).join('، ')),cst()?f((d.items||[]).reduce((s,l)=>s+(+l.v||0),0)):'—',st(d.st==='معكوس'?'معكوس':'مرحّل'),isM()&&live&&d.st==='مرحّل'?btn('mrv',d.id+'|'+mo.id,'عكس','r'):'']);
  const tr=T.map(t=>[esc(t.date),esc(t.opName)+(t.who&&t.who!=='موظف'?`<br><small class="mu">${esc(t.who)}${t.n>1?' × '+t.n:''}</small>`:''),q3(t.hrs),esc(wcN(t.wc)),cst()?f(t.lab+t.oh):'—',st(t.st),isM()&&live&&t.st==='مرحّل'?btn('mrt2',t.id+'|'+mo.id,'عكس','r'):'']);
  return (D2.length?`<div class="full" style="overflow-x:auto"><h4>مستندات المخزون</h4>${tbl(['المستند','النوع','التاريخ','الأصناف','القيمة','الحالة',''],dr)}</div>`:'')+(T.length?`<div class="full" style="overflow-x:auto"><h4>تسجيل العمل</h4>${tbl(['التاريخ','العملية','ساعات','مركز العمل','التكلفة','الحالة',''],tr)}</div>`:'')};
const NEXT={'مسودة':'بانتظار اعتماد مدير الإنتاج قبل صرف الخامات.','مرفوض':'عدّل الأمر وأعد إرساله، أو احذفه.','معتمد':'اصرف الخامات من المخزن. يُصرف الأقرب لانتهاء الصلاحية أولًا، ولا يُصرف منتهي الصلاحية.','قيد التنفيذ':'بعد انتهاء الإنتاج والتعبئة سجّل الكمية الصالحة والهالك والخامات المرتجعة، فتُحسب التكلفة الفعلية ويدخل المنتج المخزن.','مكتمل':'راجع الأمر ثم أقفله نهائيًا. يمكن عكس المستندات قبل الإقفال فقط.','مقفل':'الأمر مقفل. لتصحيحه يلزم إعادة فتحه أولًا.','ملغي':'تم إلغاء الأمر.'};
A.vmo=i=>{const x=moO(i);if(!x.id)return;const c=cst(),s=x.st,act=['معتمد','قيد التنفيذ'].includes(s),me=D.user.username,F_=fin(x),u=uCost(x),P=[],B=[];
  if(canW()){if(s==='معتمد')P.push(btn('mis',i,'صرف الخامات','g'));if(s==='قيد التنفيذ')P.push(btn('mfn',i,'إقفال الأمر وتسجيل الإنتاج','g'));if(act&&isM()&&A.mfq)P.push(btn('mfq',i,'تنفيذ كل الخطوات مرة واحدة','o'))}
  if(s==='مسودة'&&wfOk('MO',i,isM()&&(x.by!==me||D.user.role==='admin')))P.push(btn('apm',i,'اعتماد','g'),btn('rjm',i,'رفض','r'));
  if(s==='مرفوض'&&canW()&&(isM()||x.by===me))P.push(btn('nmo',i,'تعديل وإعادة إرسال','g'));
  if(isM()&&s==='مكتمل')P.push(btn('mcl',i,'إقفال نهائي','g'));if(isM()&&s==='مقفل')P.push(btn('rmo',i,'إعادة فتح للتصحيح','o'));
  if(canW()&&s==='قيد التنفيذ')B.push(btn('mis',i,'صرف خامات إضافية','o'),btn('mrt',i,'مرتجع خامات','o'),btn('mfr',i,'استلام جزئي','o'));if(canW()&&act)B.push(btn('mtm',i,'تسجيل عمل','o'));
  if(canW()&&s==='مكتمل')B.push(btn('mtm',i,'تسجيل عمل','o'),btn('mrt',i,'مرتجع خامات','o'));if(isM()&&s==='قيد التنفيذ')B.push(btn('mcl',i,'إقفال بلا إنتاج آخر','o'));
  if(canW()&&act&&A.nqc&&canGo('mfg','m_qc'))B.push(btn('moq',i,'فحص جودة','o'));if(isM()&&['مسودة','معتمد','قيد التنفيذ'].includes(s)&&canGo('mfg','m_sch'))B.push(btn('mvo',i,'الجدولة والمسؤول','o'));
  B.push(btn('pmo',i,'طباعة','o'));if(['مسودة','معتمد','قيد التنفيذ'].includes(s)&&(isM()||x.by===me)&&canW())B.push(btn('xmo',i,'إلغاء الأمر','r'));if(['مسودة','مرفوض'].includes(s)&&canW()&&(isM()||x.by===me))B.push(btn('dmo',i,'حذف','r'));
  const k=x.done>0?cardsH([['كمية صالحة',q3(x.done)+(x.scrap?` <small class="mu">هالك ${q3(x.scrap)}</small>`:'')],c?['تكلفة '+theU(itU(x.item))+' الفعلية',f(F_?u:x.fgV/x.done)]:null,c&&x.su?['التكلفة المعيارية',f(x.su)]:null,c?['إجمالي تكلفة الأمر',f(x.matV+x.labV+x.ohV)]:null,c&&!F_?['تحت التشغيل',f(x.wip)]:null,c&&F_&&x.su?['الانحراف عن المعياري',`${LRM}${u>x.su?'+':''}${Math.round((u/x.su-1)*1000)/10}%`,u>x.su*1.05?'al':u>x.su*1.001?'wn':'gd']:null,c&&+x.ben&&x.done>0?['تكلفة المستفيد',f(x.fgV/x.ben)]:null]):'';
  mdl(x.no+' — '+q3(x.plan)+' '+itU(x.item)+' '+(itO(x.item).name||''),`<div class="full mst"><div>${st(s)}<span>${NEXT[s]||''}</span></div><div class="rpa">${P.join('')}</div></div>`+(k?`<div class="full">${k}</div>`:'')
   +kv('المنتج',x.bomName)+(moT(x)?kv('النوع',moT(x)):'')+kv('الصنف في المخزن',itN(x.item))+kv('المخطط / الصالح / الهالك',q3(x.plan)+' / '+q3(x.done)+' / '+q3(x.scrap))+kv('المشروع',pjl(x.proj))+kv('مخزن الخامات',whN(x.whSrc))+kv('مخزن المنتج التام',whN(x.whDst))+kv('تاريخ الإنتاج',dOf(x)+(x.due&&x.due!==dOf(x)?' ← '+x.due:''))+kv('أنشأه',x.byName)
   +(x.prio!=='عادي'?kv('الأولوية',x.prio):'')+(x.resp?kv('المسؤول',x.resp):'')+(x.event?kv('الحدث أو القافلة',((MF().evs||[]).find(e=>e[0]===x.event)||[0,''])[1]):'')+(+x.ben?kv('المستفيدون',q3(x.ben)):'')+(x.lot||x.exp?kv('التشغيلة / الصلاحية',[x.lot,x.exp].filter(Boolean).join(' / ')):'')+(x.reason?kv(s==='مرفوض'?'سبب الرفض':'السبب',x.reason):'')+(x.note?`<div class="full"><label>ملاحظات</label>${esc(x.note)}</div>`:'')
   +(seeC()&&x.done>0?'<div class="full" id="mov"><div class="sk" style="height:150px"></div></div>':`<div class="full" style="overflow-x:auto"><h4>الخامات والتغليف</h4>${tbl(['الصنف','المخطط','المنصرف (صافي)','المتبقي'].concat(c?['قيمة المنصرف']:[]),x.comps.map(m=>{const rem=r3(Math.max(0,m.q-(m.iss||0)));return [esc(itN(m.item)),q3(m.q)+' '+esc(itU(m.item)),q3(m.iss||0),rem>0?q3(rem):'—'].concat(c?[f(m.v||0)]:[])}))}</div>`)
   +(x.ops.length?`<div class="full" style="overflow-x:auto"><h4>العمليات</h4>${tbl(['العملية','مركز العمل','ساعات مخططة','ساعات فعلية'],x.ops.map(o=>[esc(o.name),esc(wcN(o.wc)),q3(o.hrs),q3(o.act||0)]))}</div>`:'')+hist(x)+`<div class="full rpa">${B.join('')}</div>`+attBox('MO',i),null);
  if(seeC()&&x.done>0)api('moCost',{id:i}).then(j=>{const e=$('#mov');if(e)e.innerHTML=varBox(j,x)},e=>{const b=$('#mov');if(b)b.innerHTML=errB(e.message)})};
/* الانحراف: السبب ثم الأصناف ثم المصروفات المحمّلة */
const varBox=(j,x)=>{const v=j.v;return (v?`<h4>سبب الانحراف</h4><table data-plain><tbody>${[['كمية الخامات','استهلاك أكثر أو أقل من الوصفة',v.vq],['أسعار الخامات','فرق سعر الشراء عن سعر وقت التخطيط',v.vp],['المصروفات والتشغيل','فرق المحمّل عن المعياري',v.voh]].map(r=>`<tr><td>${r[0]}<br><small class="mu">${r[1]}</small></td><td><b>${sgn(r[2])}</b></td></tr>`).join('')}<tr class="tot"><td>الإجمالي (${f(v.act)} فعلي مقابل ${f(v.std)} معياري)</td><td><b>${sgn(v.tot)}</b></td></tr></tbody></table>${v.snap?'':'<p class="mu">الأمر أُنشئ قبل حفظ التكلفة المعيارية على الأوامر، فالمقارنة بمتوسط الأسعار الحالي.</p>'}
  <h4 style="margin-top:14px">الخامات والتغليف</h4>${tbl(['الصنف','المعياري للإنتاج الفعلي','الفعلي','فرق كمية (ج.م)','فرق سعر (ج.م)'],v.lines.map(l=>[esc(l.name)+(l.pk?' <span class="tg b2">تغليف</span>':''),q3(l.sq)+' '+esc(l.unit),q3(l.aq),sgn(l.vq),sgn(l.vp)]))}`:'')
  +(j.oh.length||x.labV||x.ohV-x.indV>.004?`<h4 style="margin-top:14px">المصروفات والتشغيل المحمّل</h4>${tbl(['البند','المبلغ','لكل وحدة','المعياري للوحدة'],[].concat(x.labV?[['أجور تشغيل',f(x.labV),f(x.labV/x.done),j.std?f(j.std.lab):'—']]:[],x.ohV-x.indV>.004?[['أعباء مركز العمل',f(x.ohV-x.indV),f((x.ohV-x.indV)/x.done),j.std?f(j.std.oh):'—']]:[],j.oh.map(o=>[esc(o.name),f(o.v),f(o.v/x.done),o.std==null?'—':f(o.std)])))}`:'')};
MFX.varBox=varBox;
A.moq=i=>A.nqc('',{kind:'إنتاج',ref:i});
A.pmo=i=>{const x=moO(i),c=seeC();
  docOut(printHead('أمر إنتاج '+x.no)+`<div class="g"><div><p><b>المنتج:</b> ${esc(itO(x.item).name)}</p><p><b>الكمية المخططة:</b> ${q3(x.plan)} ${esc(itU(x.item))}</p><p><b>الأولوية:</b> ${esc(x.prio||'عادي')}</p>${x.done?`<p><b>الصالح / الهالك:</b> ${q3(x.done)} / ${q3(x.scrap)}</p>`:''}</div><div><p><b>المشروع:</b> ${esc(pjl(x.proj))||'—'}</p><p><b>التاريخ:</b> ${esc(dOf(x))}${x.due&&x.due!==dOf(x)?' ← '+esc(x.due):''}</p>${x.resp?`<p><b>المسؤول:</b> ${esc(x.resp)}</p>`:''}${c&&fin(x)?`<p><b>تكلفة ${esc(theU(itU(x.item)))}:</b> ${f(uCost(x))} ج.م</p>`:''}</div><div><p><b>مخزن الخامات:</b> ${esc(whN(x.whSrc))}</p><p><b>مخزن المنتج التام:</b> ${esc(whN(x.whDst))}</p><p><b>الحالة:</b> ${esc(x.st)}</p></div></div><h3>الخامات والتغليف</h3>`+tbl(['الصنف','الوحدة','المخطط','المنصرف فعليًا','المرتجع'],x.comps.map(k=>[esc(itN(k.item)),esc(itU(k.item)),q3(k.q),k.iss?q3(k.iss):'','']))+(x.ops.length?'<h3>مراحل التشغيل</h3>'+tbl(['العملية','مركز العمل','ساعات مخططة','ساعات فعلية','توقيع'],x.ops.map(o=>[esc(o.name),esc(wcN(o.wc)),q3(o.hrs),o.act?q3(o.act):'',''])):'')+(x.note?`<p><b>ملاحظات:</b> ${esc(x.note)}</p>`:'')+`<div class="sg"><div>أمين المخزن</div><div>المسؤول عن التنفيذ<br>${esc(x.resp||'')}</div><div>مدير التشغيل<br>${esc(x.actBy||'')}</div></div>`+printFoot(),'أمر إنتاج '+x.no)};

/* ---------- صرف الخامات ومرتجعها ---------- */
const mrow=x=>`<tr${x.fix?` data-it="${esc(x.item)}"`:''}><td>${x.fix?`${esc(itN(x.item))}${x.lot?`<br><small class="mu">أقرب صلاحية ${x.lot}</small>`:''}`:`<select style="min-width:210px">${itemOpts('')}</select>`}</td><td>${x.fix?q3(x.plan)+' '+esc(itU(x.item)):'—'}</td><td class="av">${x.a==null?'—':x.a+1e-9<x.q?`<b class="warn">${q3(x.a)}</b>`:q3(x.a)}</td><td>${num('mq',x.q,110)}</td>${x.fix?'<td></td>':delBtn}</tr>`;
window.maddI=()=>{$('#mlt tbody').insertAdjacentHTML('beforeend',mrow({}))};
const getLines=()=>$$('#mlt tbody tr').map(r=>({item:r.dataset.it||(r.querySelector('select')||{}).value,q:(r.querySelector('.mq')||{}).value})).filter(l=>l.item&&+l.q>0);
A.mis=async i=>{const x=moO(i),av=await api('mfgAvail',{id:i}),first=x.st==='معتمد';
  const R=x.comps.map(k=>({fix:1,item:k.item,plan:r3(Math.max(0,k.q-(k.iss||0))),a:av.q[k.item]||0,lot:av.lots[k.item]?av.lots[k.item][0][1]+' ('+q3(av.lots[k.item][0][2])+')':''})).filter(k=>first||k.plan>0).map(k=>({...k,q:k.plan})),bad=R.filter(k=>k.a+1e-9<k.q),old=Object.keys(av.old||{});
  mdl((first?'صرف خامات ':'صرف خامات إضافية ')+x.no,fld('تاريخ الصرف','date',today(),'date')+`<div class="full mu">يُصرف من «${esc(whN(x.whSrc))}». عدّل «المنصرف» بالكمية التي خرجت فعلًا.</div>`+(bad.length?`<div class="full nt w">${svg('warn',17)}<span>رصيد ${esc(bad.map(b=>itO(b.item).name).join('، '))} لا يكفي. وفّر الناقص أو قلّل الكمية.</span></div>`:'')+(old.length?`<div class="full nt i">${svg('clock',17)}<span>يوجد رصيد منتهي الصلاحية من ${esc(old.map(k=>itO(k).name).join('، '))} غير محسوب في المتاح ولا يُصرف.</span></div>`:'')
   +`<div class="full" style="overflow-x:auto"><table id="mlt"><thead><tr><th>الصنف</th><th>المخطط</th><th>المتاح الصالح</th><th>المنصرف</th><th></th></tr></thead><tbody>${R.map(mrow).join('')||mrow({})}</tbody></table><button type="button" class="b s o" onclick="maddI()">+ صنف خارج الوصفة</button></div>`+fld('ملاحظات','note','','text','full'),
  ()=>{const L=getLines();if(!L.length){toast('أدخل كمية لصنف واحد على الأقل',1);return false}return run('mfgIssue',{id:i,ver:x.ver,date:rd().date,note:rd().note,items:L},'تم صرف الخامات وقيدها على الأمر').then(reopen(i))},'اعتماد الصرف')};
A.mrt=i=>{const x=moO(i),R=x.comps.filter(k=>(k.iss||0)>0);if(!R.length){toast('لا خامات مصروفة على هذا الأمر',1);return}
  mdl('مرتجع خامات من '+x.no,fld('تاريخ المرتجع','date',today(),'date')+`<div class="full mu">يعود المرتجع إلى «${esc(whN(x.whSrc))}» بنفس تكلفة ما صُرف على هذا الأمر.</div><div class="full" style="overflow-x:auto"><table id="mlt"><thead><tr><th>الصنف</th><th>المنصرف</th><th>المرتجع</th></tr></thead><tbody>${R.map(k=>`<tr data-it="${esc(k.item)}"><td>${esc(itN(k.item))}</td><td>${q3(k.iss)} ${esc(itU(k.item))}</td><td>${num('mq','',110)}</td></tr>`).join('')}</tbody></table></div>`+fld('ملاحظات','note','','text','full'),
  ()=>{const L=getLines();if(!L.length){toast('أدخل كمية مرتجع لصنف واحد على الأقل',1);return false}return run('mfgReturn',{id:i,ver:x.ver,date:rd().date,note:rd().note,items:L},'تم تسجيل المرتجع').then(reopen(i))},'تسجيل المرتجع')};

/* ---------- تسجيل العمل ---------- */
window.mtmSw=()=>{const v=($('#m [name=op]')||{}).value,e=$('#m .mtx');if(e)e.hidden=v!=='';};
A.mtm=i=>{const x=moO(i);
  const ops=[['','عمل إضافي (حدّد مركز العمل)']].concat(x.ops.map((o,n)=>[String(n),o.name+' — '+wcN(o.wc)+' (مخطط '+q3(o.hrs)+' س / فعلي '+q3(o.act||0)+' س)']));
  mdl('تسجيل عمل على '+x.no,fld('التاريخ','date',today(),'date')+sel('العملية','op',ops,x.ops.length?'0':'','full')+`<div class="mtx full" ${x.ops.length?'hidden':''}><label>مركز العمل</label><select name="wc">${wcOpts('')}</select>${fld('اسم العمل','opName','عمل إضافي')}</div>`+fld('عدد الساعات لكل فرد','hrs','','number')+sel('من قام بالعمل','who',[['موظف','موظفون (بأجر مركز العمل)'],['عمالة يومية','عمالة يومية (بأجر محدد)'],['متطوع','متطوعون (بلا تكلفة)']],'موظف')+fld('عدد الأفراد','n','1','number')+`<div class="mtr" hidden>${fld('أجر الساعة للفرد','rate','','number')}</div>`+fld('ملاحظات','note','','text','full')
   +(cst()?'<div class="full mu">تُحمَّل التكلفة = الساعات × (أجر + أعباء) مركز العمل، مدين إنتاج تحت التشغيل.</div>':''),
  ()=>{const o=rd();return run('mfgTime',{id:i,ver:x.ver,date:o.date,op:o.op,wc:o.wc,opName:o.opName,hrs:o.hrs,note:o.note,who:o.who,n:o.n,rate:o.who==='عمالة يومية'?o.rate:undefined},'تم تسجيل العمل').then(reopen(i))},'تسجيل');
  const sel0=$('#m [name=op]');if(sel0)sel0.setAttribute('onchange','mtmSw()');const w=$('#m [name=who]');w.addEventListener('change',()=>{$('#m .mtr').hidden=w.value!=='عمالة يومية'})};
A.mrt2=i=>{const [tid,mid]=String(i).split('|');revMdl('عكس تسجيل عمل',fld('سبب العكس','reason','','ta','full'),'reverseMfgTime',{id:tid},o=>run('reverseMfgTime',{id:tid,reason:o.reason,revDate:o.revDate},'تم العكس').then(reopen(mid)),'عكس')};

/* ---------- إقفال الأمر وتسجيل الإنتاج ---------- */
const lotF=x=>{const t=ivT(x.item),b=bomO(x.bom),tr=t.track||b.shelf>0;return tr?fld('رقم التشغيلة','lot',x.lot||x.no)+fld('تاريخ الصلاحية'+(b.shelf?' (فارغ = '+q3(b.shelf)+' يوم من الإنتاج)':''),'exp',x.exp||'','date'):''};
A.mfn=i=>{const x=moO(i),left=r3(Math.max(0,x.plan-x.done)),R=x.comps.filter(k=>(k.iss||0)>0),ops=x.ops.filter(o=>o.hrs-(o.act||0)>1e-6),qc=String(S().qcMfg)==='true',c=cst(),b=bomO(x.bom),ov=+MF().over||0;
  mdl('إقفال '+x.no+' وتسجيل الإنتاج',fld('تاريخ الإنتاج','date',today(),'date')+fld('كمية صالحة'+(x.done?' (سبق استلام '+q3(x.done)+')':''),'good',left||'','number')+fld('هالك أو تالف','bad','0','number')+lotF(x)+'<div class="full" id="mfp"></div>'
   +`<div class="full" style="overflow-x:auto"><label>الخامات المرتجعة للمخزن (اترك الفارغ إن استُهلكت كلها)</label><table id="mlt"><thead><tr><th>الصنف</th><th>المنصرف</th><th>المرتجع</th></tr></thead><tbody>${R.map(k=>`<tr data-it="${esc(k.item)}" data-iss="${k.iss}" data-v="${k.v||0}"><td>${esc(itN(k.item))}</td><td>${q3(k.iss)} ${esc(itU(k.item))}</td><td>${num('mq','',110,'0')}</td></tr>`).join('')}</tbody></table></div>`
   +(ops.length?`<label class="chk full"><input type="checkbox" id="mfT" checked> تسجيل ساعات التشغيل المخططة التي لم تُسجَّل (${ops.map(o=>esc(o.name)+' '+q3(r3(o.hrs-(o.act||0)))+' س').join('، ')})</label>`:'')+(qc?'<label class="chk full"><input type="checkbox" id="mfQ"> فُحصت الكمية وقُبلت (فحص الجودة إلزامي)</label>':'')+(isM()?'<label class="chk full"><input type="checkbox" id="mfC" checked> إقفال الأمر نهائيًا بعد التسجيل</label>':'')+fld('ملاحظات','note','','text','full'),
  async()=>{const o=rd(),g=+o.good||0,z=+o.bad||0;if(!(g>0)){toast('اكتب الكمية الصالحة',1);return false}const made=r3(x.done+x.scrap+g+z),big=made>x.plan*(1+ov/100)+1e-9;
    if(big&&!await ask('المنتَج '+q3(made)+' أكبر من المخطط '+q3(x.plan)+' بأكثر من '+ov+'%.\nهل العدد صحيح؟',{ok:'نعم، العدد صحيح'}))return false;
    const r=await run('mfgFinish',{id:i,ver:x.ver,date:o.date,good:g,bad:z,rets:getLines(),lot:o.lot,exp:o.exp,note:o.note,okOver:big,time:!!($('#mfT')||{}).checked,qc:!!($('#mfQ')||{}).checked,close:!!($('#mfC')||{}).checked},'تم تسجيل الإنتاج ودخل المنتج المخزن');if(r&&r.unit&&c)setTimeout(()=>toast('تكلفة '+theU(itU(x.item))+' الفعلية '+f(r.unit)+' ج.م'),700);return reopen(i)(r)},'تسجيل الإنتاج');
  const up=()=>{const e=$('#mfp');if(!e)return;const g=+$('#m [name=good]').value||0,z=+$('#m [name=bad]').value||0,mk=g+z,made=x.done+x.scrap+mk,back=$$('#mlt tbody tr').reduce((s,r)=>s+Math.min(+r.dataset.iss,+r.querySelector('.mq').value||0)*(+r.dataset.v/(+r.dataset.iss||1)),0);
    const pc=mk?Math.round(z/mk*1000)/10:0,bits=[];if(mk)bits.push('نسبة الهالك '+pc+'%'+(b.loss?' (الطبيعي '+q3(b.loss)+'%)':''));if(x.plan)bits.push(made<x.plan?'أقل من المخطط بـ '+q3(r3(x.plan-made)):made>x.plan?'أكثر من المخطط بـ '+q3(r3(made-x.plan)):'مطابق للمخطط');
    if(c&&seeC()&&g>0&&window.MFX.ohOf){const mat=x.matV-back,tot=x.fgV?null:mat+x.labV+(x.ohV-x.indV)+MFX.ohOf(x,{q:x.done+g,made,mat,conv:x.labV+x.ohV-x.indV});if(tot)bits.push('التكلفة المتوقعة ل'+theU(itU(x.item)).slice(1)+' نحو <b>'+f(tot/(x.done+g))+'</b> ج.م'+(x.su?' (المعياري '+f(x.su)+')':''))}
    e.innerHTML=bits.length?`<div class="nt ${pc>Math.max(5,(+b.loss||0)*2)||made>x.plan*(1+ov/100)?'w':'i'}">${svg('num',17)}<span>${bits.join('، ')}</span></div>`:''};
  $('#mb').oninput=up;up()};
A.mfr=i=>{const x=moO(i),left=r3(Math.max(0,x.plan-x.done));
  mdl('استلام جزئي — '+x.no,fld('تاريخ الاستلام','date',today(),'date')+fld('كمية صالحة (المتبقي '+q3(left)+')','q','','number')+fld('هالك أو تالف','scrap','0','number')+lotF(x)+fld('ملاحظات','note','','text','full')
   +`<div class="full mu">للدفعات التي تخرج قبل انتهاء الأمر: تدخل «${esc(whN(x.whDst))}» بنصيبها من التكلفة حتى الآن. عند آخر دفعة استخدم «إقفال الأمر وتسجيل الإنتاج».</div>`,
  async()=>{const o=rd(),r=await run('mfgReceive',{id:i,ver:x.ver,date:o.date,q:o.q,scrap:o.scrap,note:o.note,lot:o.lot,exp:o.exp},'تم الاستلام');if(r!==false)setTimeout(()=>A.vmo(i),60);return r!==false},'استلام')};
A.mcl=i=>{const x=moO(i);
  mdl('إقفال '+x.no,`<div class="full">الصالح <b>${q3(x.done)}</b> من <b>${q3(x.plan)}</b>.${cst()&&Math.abs(x.wip)>.004?' المتبقي تحت التشغيل <b>'+f(x.wip)+'</b> ج.م سيُرحَّل إلى «فروقات الإنتاج».':''}</div><div class="full mu">بعد الإقفال لا صرف ولا استلام. تأكد من تسجيل كل الخامات والمرتجعات والعمل أولًا.</div>`,
  ()=>run('closeMO',{id:i,ver:x.ver},'تم إقفال الأمر').then(r=>r!==false),'إقفال نهائي')};
A.mrv=i=>{const [did,mid]=String(i).split('|'),d=MF().docs.find(z=>z.id==did);
  revMdl('عكس '+(d?DTM[d.type]+' '+d.no:'مستند'),`<div class="full mu">تُسجَّل حركة عكسية في دفتر المخزون وقيد عكسي، ولا يُحذف المستند.</div>`+fld('سبب العكس','reason','','ta','full'),'reverseMfgDoc',{id:did},o=>run('reverseMfgDoc',{id:did,reason:o.reason,revDate:o.revDate},'تم العكس').then(reopen(mid)),'عكس')};

/* ---------- مراكز العمل ---------- */
V.m_wc=()=>head('مراكز العمل',isM()?'nwc':'','+ مركز عمل')+`<div class="box">${tbl(['الكود','المركز','الطاقة (ساعة/يوم)'].concat(cst()?['أجر الساعة','أعباء الساعة']:[]).concat(['ملاحظات','الحالة','إجراءات']),MF().wcs.map(w=>[`<b>${esc(w.code)}</b>`,esc(w.name),w.cap||((S().wcCap||8)+' (افتراضي)')].concat(cst()?[f(w.rate),f(w.ohRate)]:[]).concat([esc(w.note)||'—',st(w.active?'نشط':'موقوف'),isM()?btn('nwc',w.id,'تعديل','o')+btn('dwc',w.id,'حذف','r'):''])))}</div><p class="mu">استخدم مراكز العمل إن كنت تريد جدولة الأوامر وحساب أجور التشغيل بالساعة (فرن، خط تعبئة، فريق عمل). إن كانت أجور العمال مسجلة كمبلغ شهري في «المصروفات التشغيلية» فلا تكررها هنا.</p>`;
A.nwc=i=>{const w=i?wcO(i):{active:true,rate:'',ohRate:''};
  mdl(i?'تعديل '+w.code:'مركز عمل جديد',fld('اسم المركز','name',w.name||'','text','full')+(cst()?fld('أجر الساعة (ج.م)','rate',w.rate,'number')+fld('أعباء الساعة (ج.م)','ohRate',w.ohRate,'number'):'')+fld('الطاقة (ساعة/يوم)، الفارغ = الافتراضي','cap',w.cap||'','number')+fld('ملاحظات','note',w.note||'','text','full')+(i?sel('الحالة','active',[['true','نشط'],['false','موقوف']],w.active?'true':'false'):''),
  ()=>run('saveWC',{...rd(),id:i||undefined},'تم الحفظ').then(r=>r!==false))};
A.dwc=async i=>{const w=wcO(i);if(await ask('حذف مركز العمل '+w.name+'؟'))run('delWC',{id:i},'تم الحذف')};
/* منتج ← أمر إنتاج مباشرة */
A.bmo=i=>{const b=bomO(i);A.nmo('');const m=$('#m [name=bom]');if(!m)return;m.value=i;m.dispatchEvent(new Event('change',{bubbles:true}));$('#m [name=plan]').value=b.qty;moxUp()};
})();
