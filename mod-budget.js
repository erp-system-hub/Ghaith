/* =====================================================================
   مديول الموازنة (مستقل): موازنات المشروعات للتبرعات والمصروفات والأصول والإيرادات الأخرى
   ← لوحة تحكم + موازنات (إعداد/اعتماد/نسخ/إقفال) + مناقلات وتعديلات + تقارير (مقابل الفعلي/سجل المحجوز/تصنيفات التبرعات/ملخص المشروعات/شهري)
   ← البند يُختار من «بنود الموازنة» المكوّدة، واسمه وحساباته من هناك وحدها + شجرة تصنيفات مصدر التبرع + مقارنة كل المديولات بالموازنة.
   الواجهة تعرض فقط؛ كل الأرقام والقواعد والصلاحيات في الخادم (Budget.gs).
   ===================================================================== */
(()=>{
MODS.bud={title:'الموازنة',has:()=>D.user.mods&&D.user.mods.bud,nav:()=>[['bg_dash','لوحة التحكم'],['c_bud','الموازنات'],['bg_rev','المناقلات والتعديلات'],['c_bvr','تقارير الموازنة'],['bg_item','بنود الموازنة'],['bg_dcat','تصنيفات مصدر التبرع'],['c_bct','رقابة الموازنة']].concat(NAVX.bud)};
const VIEWS=['bg_dash','c_bud','bg_rev','c_bvr','bg_item','bg_dcat','c_bct'];
const KEYS={docs:'budList',revs:'budRevs',items:'budItems',cats:'donCats',dash:'budDash',form:'budForm'};
const ST={docs:null,revs:null,items:null,cats:null,dash:null,form:null,sq:{},loading:{},err:{},after:null,q:'',st:'',pj:'',rq:'',rst:'',cur:null,
  rep:{mode:'an',asOf:today(),proj:'',doc:'',by:'proj',by2:'item',kind:'spend',dept:'',months:false,R:null,loading:0,err:''}};
// جهات الموازنة في الفلاتر والنماذج: مشروعات رئيسية، وإدارات، والإدارة العامة
const whoL=LV.fn((T,o={})=>{const d=T.depts||[],L=[];if(o.all)L.push(['',o.all]);if(o.gen)L.push(['GEN','الإدارة العامة / دون مشروع']);if(T.projects.length)L.push({g:'المشروعات',o:T.projects.map(p=>[p.id,p.code+' · '+p.name])});if(d.length)L.push({g:'الإدارات',o:(o.all?[['DEPT','كل الإدارات']]:[]).concat(d.map(x=>[x.id,x.name]))});return L});
const whoIs=(x,v)=>!v||(v==='GEN'?x.key==='GEN':v==='DEPT'?!!x.dept:v.startsWith('D:')?x.key===v:(x.root||x.proj)===v);
const grpO=(L,v)=>L.map(o=>o.o?`<optgroup label="${esc(o.g)}" data-g>${grpO(o.o,v)}</optgroup>`:`<option value="${esc(o[0])}"${o[0]===v?' selected':''}>${esc(o[1])}</option>`).join('');
const role=()=>D.user.role==='admin'?'admin':D.user.bud;
const isMgr=()=>['admin','manager'].includes(role());
const canW=k=>['admin','manager','officer'].includes(role())&&canV('c',k||view);
const me=()=>D.user.username;
const rr=()=>{if(VIEWS.includes(view))render()};
const ld=(k,force)=>{if(force){ST[k]=null;delete ST.err[k]}
  const gen=ST.gen;if(!ST[k]&&!ST.loading[k]&&!ST.err[k]){ST.loading[k]=1;const sq=dataSeq;api(KEYS[k]).then(j=>{ST.loading[k]=0;if(ST.gen!==gen){ST[k]=null;rr();return}ST[k]=j;ST.sq[k]=sq;rr();const af=ST.after;ST.after=null;if(af)af()}).catch(e=>{ST.loading[k]=0;ST.err[k]=e.message;ST.after=null;rr()})}
  return ST[k]};
// gen: يزيد مع كل حفظ، فرد طلبٍ خرج قبل الحفظ ووصل بعده لا يُعرض (كان يعيد الأرقام القديمة)
ST.gen=0;
const inval=()=>{ST.gen++;['docs','revs','items','cats','dash','form'].forEach(k=>ST[k]=null);ST.err={};ST.rep.R=null};
const mut=async(a,d,msg)=>{inval();const j=await run(a,d,msg);inval();rr();return j};
A.bgre=k=>{ld(k,true);rr()};
// بيانات النماذج (البنود والتصنيفات والحسابات والموازنات المعتمدة): تُطلب من جديد إن تغيّر أي شيء بعدها، فيظهر البند أو التصنيف الجديد فورًا
const fresh=async k=>{if(!ST[k]||ST.sq[k]!==dataSeq){const sq=dataSeq;ST[k]=await api(KEYS[k]);ST.sq[k]=sq}return ST[k]};
const errBox=k=>`<div class="box" style="color:var(--er)">${esc(ST.err[k])} <button class="b s" data-a="bgre" data-i="${k}">إعادة المحاولة</button></div>`;
const badTx=x=>x.bad?`<br><small style="color:var(--er)">${esc(x.bad)}</small>`:'';
const loadBox='<div class="box mu">جارٍ التحميل…</div>';
/* ---------- تنسيق ---------- */
const KN={don:'تبرعات (مستهدف حسب مصدر التبرع)',rev:'إيرادات أخرى ومنح',exp:'مصروفات',ast:'أصول (مصروفات رأسمالية)'};
const KS={don:'التبرعات',rev:'الإيرادات الأخرى والمنح',exp:'المصروفات',ast:'الأصول'};
const KORD=['don','rev','exp','ast'];
const bd=s=>st(s);
const neg=v=>v<0?`<span style="color:var(--er)">${f(v)}</span>`:f(v);
const pc=p=>p==null?'—':p+'%';
const pbar=(p,k)=>{if(p==null)return '<span class="mu">—</span>';const inc=k==='don'||k==='rev';const c=inc?(p>=100?'var(--ok)':p>=50?'var(--in)':'var(--wn)'):(p>100?'var(--er)':p>=80?'var(--wn)':'var(--ok)');const w=Math.min(100,Math.max(0,p));
  return `<div style="display:flex;align-items:center;gap:6px;min-width:120px"><div style="flex:1;background:var(--nub);border-radius:6px;height:9px;overflow:hidden"><i style="display:block;height:9px;width:${w}%;background:${c}"></i></div><b style="font-size:12px;color:${c}">${p}%</b></div>`};
const fyRange=(d)=>{const fy=+((D.settings||{}).fyStart)||1,y=+d.slice(0,4),m=+d.slice(5,7);if(fy<=1)return [y+'-01-01',y+'-12-31'];const sy=m>=fy?y:y-1;const s=new Date(Date.UTC(sy,fy-1,1)),e=new Date(Date.UTC(sy+1,fy-1,0));return [s.toISOString().slice(0,10),e.toISOString().slice(0,10)]};
// المحجوز: معتمد لم يصبح مصروفًا فعليًا بعد، بمصدره
const HB={cpr:'طلبات شراء',cpo:'أوامر توريد',cst:'مخزون لم يُصرف',cad:'مساعدات'};
const held=(l,print)=>{if(!(l.com>0.004))return '—';const k=Object.keys(HB).filter(x=>l[x]>0.004);return f(l.com)+(print||!k.length?'':'<br><small class="mu">'+(k.length===1?HB[k[0]]:k.map(x=>HB[x]+' '+f(l[x])).join('<br>'))+'</small>')};
/* ---------- جدول بنود نوع واحد (عرض/تقرير) ---------- */
const secTbl=(ev,k,docId,asOf,print)=>{
  const ls=ev.lines.filter(l=>l.kind===k),t=ev.tot[k],unb=ev.unbItems.filter(x=>x.kind===k);
  if(!ls.length&&!unb.length)return '';
  const dr=(l)=>print?'':btn('bddr',docId+'|'+l.id+'|'+asOf,'تفصيل','o');
  const sp=k==='exp'||k==='ast',grp=new Set(ls.map(l=>l.grp||'')).size>1,G=l=>grp?[esc(l||'—')]:[];
  // الشاشة: المعدّلة وتحتها الأصل. الطباعة وExcel: كل رقم في عمود
  const B3=print?l=>[f(l.amount),l.adj?neg(l.adj):'—',f(l.rev)]:l=>[f(l.rev)+(l.adj?`<br><small class="mu">الأصل ${f(l.amount)} ${l.adj>0?'+':'−'} ${f(Math.abs(l.adj))}</small>`:'')];
  const heads=['البند'].concat(grp?['المجموعة']:[],print?['الموازنة الأصلية','التعديلات','المعدّلة']:['الموازنة'],['الفعلي'],sp?['المحجوز','المتاح']:['المتبقي للمستهدف'],[sp?'الاستهلاك':'الإنجاز','المخطط حتى تاريخه','الانحراف (+ أفضل)'],print?[]:['']);
  const E1=x=>print?[]:[x];
  const rows=ls.map(l=>[`<b>${esc(l.name)}</b>${l.itemCode?` <small class="mu">${esc(l.itemCode)}</small>`:k!=='don'&&!l.rest&&!l.item&&!print?' <small style="color:var(--wn)">غير مكوّد</small>':''}${k==='don'&&l.dk!=='all'?` <small class="mu">${l.dk==='cash'?'نقدي فقط':'عيني فقط'}</small>`:''}`].concat(G(l.grp),B3(l),[f(l.act)],sp?[held(l,print),neg(l.avail)+(l.pend&&!print?`<br><small class="mu">بانتظار الاعتماد ${f(l.pend)}</small>`:'')]:[neg(r2(l.rev-l.act))],[pbar(l.pct,k),f(l.b2d),neg(l.v2d)],E1(dr(l))));
  unb.forEach(x=>rows.push([`<span style="color:var(--er)">خارج البنود: ${esc(x.label)}</span>`].concat(grp?['—']:[],print?['—','—','—']:['—'],[f(x.act)],sp?[x.com?f(x.com):'—','—']:['—'],['—','—','—'],E1(btn('bddr',docId+'|~|'+k+'|'+x.key+'|'+asOf,'تفصيل','o')))));
  const B=x=>'<b>'+x+'</b>';
  rows.push([B('إجمالي '+KS[k])].concat(grp?['']:[],print?[B(f(t.amount)),B(t.adj?neg(t.adj):'—'),B(f(t.rev))]:[B(f(t.rev))],[B(f(t.actAll))],sp?[B(f(t.comAll)),B(neg(t.avail))]:[B(neg(r2(t.rev-t.actAll)))],[pbar(t.pct,k),B(f(t.b2d)),B(neg(t.v2d))],E1('')));
  return `<h4 style="margin:14px 0 6px;color:var(--p)">${KN[k]}</h4><div style="overflow-x:auto">${tbl(heads,rows)}</div>`;
};
const fundBox=(fund,tot)=>{const g=(a,b)=>`<div class="card"><div class="mu">${a}</div><b>${b}</b></div>`;
  return `<div class="cards">${g('إجمالي التمويل المخطط (تبرعات + إيرادات)',f(r2(tot.don.rev+tot.rev.rev)))}${g('إجمالي الإنفاق المخطط (مصروفات + أصول)',f(r2(tot.exp.rev+tot.ast.rev)))}${g('الفائض / العجز المخطط',neg(fund.plan))}${g('الفائض / العجز الفعلي حتى التاريخ',neg(fund.act))}${g('نسبة تغطية التمويل للإنفاق',pc(fund.cover))}</div>`};
// حالة الموازنة: مفعّلة تُقارن بها كل المديولات، أو معطّلة
const onBar=(on,c)=>{const go=view!=='c_bct'&&canV('v','c_bct')?' <button class="b s o" data-a="go" data-i="c_bct">رقابة الموازنة</button>':'',off=!c||c.ctl==='off';
  return on?`<div class="nt"><span>${svg('ok',18)}</span><span><b>الموازنة مفعّلة (${c.ctl==='block'?'منع التجاوز':'تنبيه عند التجاوز'}):</b> كل طلب وأمر توريد وقيد ومساعدة وصرف يُقارن بها.</span>${go}</div>`
   :`<div class="nt w"><span>${svg('warn',18)}</span><span><b>الموازنة ${off?'معطّلة':'غير سارية'}:</b> ${off?'كل المديولات تعمل بشكلها المعتاد دون مقارنة.':'الرقابة مفعّلة ولا توجد موازنة معتمدة بعد، فلا مقارنة حتى تُعتمد موازنة.'}</span>${go}</div>`};
const oldBar=n=>n?`<div class="nt w"><span>${svg('warn',18)}</span><span>${n} بند في موازناتك مكتوب بالاسم وغير مكوّد، فلا يمكن الطلب عليه.</span>${isMgr()&&canV('c','bg_item')?' <button class="b s" data-a="bdcode">تكويدها الآن</button>':''}</div>`:'';
A.bdcode=async()=>{if(!isMgr()||!await ask('تكويد البنود القديمة؟\nيُنشأ بند مكوّد لكل بند مكتوب بالاسم (أو يُربط بالموجود المطابق له)، وتبقى المبالغ والأرقام كما هي.'))return;const j=await mut('budCodeLines',{});if(j)toast('كُوِّد '+j.lines+' بند، منها '+j.made+' بند جديد في الدليل')};
/* ---------- لوحة التحكم ---------- */
V.bg_dash=()=>{const T=ld('dash'),ttl='لوحة الموازنة';
  if(ST.err.dash)return head(ttl)+errBox('dash');
  if(!T)return head(ttl)+loadBox;
  const t=T.tot,card=(a,b,s,c)=>`<div class="card"${c?` style="border-inline-start-color:${c}"`:''}><div class="mu">${a}</div><b style="font-size:20px">${b}</b>${s?`<div><small class="mu">${s}</small></div>`:''}</div>`;
  const cards=[card('مستهدف التبرعات',f(t.don.rev),'محصَّل '+f(t.don.actAll)+' — '+pc(t.don.pct),'#1e7a46'),
    card('موازنة المصروفات',f(t.exp.rev),'فعلي '+f(t.exp.actAll)+' + محجوز '+f(t.exp.comAll)+' — '+pc(t.exp.pct),t.exp.pct>100?'#b3261e':'#1d5fa8'),
    card('موازنة الأصول',f(t.ast.rev),'فعلي '+f(t.ast.actAll)+' + محجوز '+f(t.ast.comAll)+' — '+pc(t.ast.pct),'#7a4f9a'),
    card('محجوز لم يُصرف بعد',f(r2(t.exp.comAll+t.ast.comAll)),Object.keys(HB).map(k=>[HB[k],r2((t.exp[k]||0)+(t.ast[k]||0))]).filter(x=>x[1]).map(x=>x[0]+' '+f(x[1])).join('، ')||'لا شيء محجوز','#c77a00'),
    card('طلبات شراء بانتظار الاعتماد',f((T.pend||{}).amount||0),((T.pend||{}).n||0)+' طلب، لم تُخصم بعد','#5b6b73'),
    card('إيرادات أخرى ومنح',f(t.rev.rev),'محصَّل '+f(t.rev.actAll)+' — '+pc(t.rev.pct),'#00838f'),
    card('بنود تجاوزت الحد',T.nOver,T.nNear+' بند وصل 80% فأكثر',T.nOver?'#b3261e':'#1e7a46'),
    card('بانتظار الاعتماد',T.pendDocs+' موازنة / '+T.pendRevs+' مناقلة وتعديل',isMgr()?`<a href="#" data-a="go" data-i="c_bud">افتح الموازنات</a>`:'','#c77a00')];
  // فرع ضمن نطاق المستخدم وموازنته على المشروع الرئيسي: منصرفه ومحجوزه منها
  const PT=T.part||[],part=PT.length?`<div class="box"><h3>مشروعاتك ضمن موازنة المشروع الرئيسي</h3><p class="mu">الموازنة موضوعة على المشروع الرئيسي بكل فروعه، فيظهر هنا المنصرف والمحجوز على مشروعك منها. لتظهر موازنة مشروعك نفسه، ضع له موازنة مستقلة.</p>${tbl(['المشروع','على موازنة','الفترة','المنصرف','المحجوز','الإجمالي','حسب البند'],PT.map(x=>[`<b>${esc(x.projName)}</b>`,esc(x.main),esc(x.from)+'<br>'+esc(x.to),f(x.act),f(x.com),`<b>${f(r2(x.act+x.com))}</b>`,x.lines.map(l=>esc(l.name)+': '+f(r2(l.act+l.com))).join('<br>')||'—']))}</div>`:'';
  const rows=T.docs.map(d=>[`<b>${esc(d.no)}</b><br><small class="mu">${esc(d.name)}</small>${badTx(d)}`,esc(d.proj?d.proj+' · '+d.projName:d.projName),`${esc(d.from)}<br>${esc(d.to)}<br>${pbar(d.time,'inc')}`,
    f(d.tot.don.rev),f(d.tot.don.actAll),pbar(d.tot.don.pct,'don'),f(d.tot.exp.rev),f(d.tot.exp.actAll+d.tot.exp.comAll),pbar(d.tot.exp.pct,'exp'),f(d.tot.ast.rev),f(d.tot.ast.actAll+d.tot.ast.comAll),pbar(d.tot.ast.pct,'ast'),neg(d.fund.plan),neg(d.fund.act),btn('bdv',d.id,'عرض','o')]);
  const al=T.alerts.map(a=>[esc(a.proj),esc(a.line)+(a.kind==='ast'?' <small class="mu">(أصول)</small>':''),a.rev?f(a.rev):'—',f(a.used),a.pct>=999?'<b style="color:var(--er)">بلا موازنة</b>':pbar(a.pct,'exp'),btn('bdv',a.doc,'الموازنة','o')]);
  const cr=T.topCats.map(x=>[`<b>${esc(x.name)}</b>`,f(x.tgt),f(x.act),pbar(x.pct,'don')]);
  return head(ttl,'',' ',`<button class="b o" data-a="bgre" data-i="dash">تحديث</button>`)+onBar(T.on,T.cfg)+oldBar(T.old)+`<p class="mu">الموازنات المعتمدة السارية بتاريخ ${esc(T.today)}.</p>`
   +(T.docs.length||!part?`<div class="cards">${cards.join('')}</div>`:'')
   +CH.grid([[1,T.docs.some(d=>d.tot.exp.rev>0)?CH.box({t:'goal',title:'استهلاك موازنة المصروفات',sub:'الفعلي والمحجوز، والعلامة = ما مضى من المدة',x:T.docs.slice(0,8).map(d=>d.projName||d.name),s:[{n:'المستهلك',v:T.docs.slice(0,8).map(d=>d.tot.exp.actAll+d.tot.exp.comAll)}],of:T.docs.slice(0,8).map(d=>d.tot.exp.rev),at:T.docs.slice(0,8).map(d=>d.time),act:['bdv',T.docs.slice(0,8).map(d=>d.id)]}):''],[1,T.docs.some(d=>d.tot.don.rev>0)?CH.box({t:'goal',up:1,title:'تحقيق مستهدف التبرعات',sub:'المحصَّل من المستهدف، والعلامة = ما مضى من المدة',x:T.docs.slice(0,8).map(d=>d.projName||d.name),s:[{n:'المحصَّل',v:T.docs.slice(0,8).map(d=>d.tot.don.actAll)}],of:T.docs.slice(0,8).map(d=>d.tot.don.rev),at:T.docs.slice(0,8).map(d=>d.time),act:['bdv',T.docs.slice(0,8).map(d=>d.id)]}):''],[1,T.topCats.length?CH.box({t:'goal',up:1,title:'مستهدفات التبرعات حسب المصدر',x:T.topCats.slice(0,8).map(x=>x.name),s:[{n:'المحصَّل',v:T.topCats.slice(0,8).map(x=>x.act)}],of:T.topCats.slice(0,8).map(x=>x.tgt)}):'']])
   +(T.docs.length?`<div class="box"><h3>الموازنات السارية</h3>${tbl(['الموازنة','المشروع','الفترة / مرور الوقت','تبرعات مستهدفة','محصَّل','%','مصروفات موازنة','فعلي + محجوز','%','أصول موازنة','فعلي + محجوز','%','فائض مخطط','فائض فعلي',''],rows)}</div>`:part?'':`<div class="box">لا توجد موازنة معتمدة سارية اليوم. ${canW('c_bud')?'<button class="b g s" data-a="go" data-i="c_bud">أنشئ موازنة من «الموازنات»</button>':''}</div>`)
   +part
   +(al.length?`<div class="box"><h3>تنبيهات الاستهلاك (80% فأكثر)</h3>${tbl(['المشروع','البند','الموازنة','المستهلك (فعلي + محجوز)','الاستهلاك',''],al)}</div>`:'')
   +(cr.length?`<div class="box"><h3>مستهدفات التبرعات حسب المصدر (إجمالي الفروع)</h3>${tbl(['التصنيف','المستهدف','المحصَّل','الإنجاز'],cr)}</div>`:'')};
/* ---------- الموازنات: القائمة ---------- */
V.c_bud=()=>{const T=ld('docs'),ttl='الموازنات';
  if(ST.err.docs)return head(ttl)+errBox('docs');
  if(!T)return head(ttl)+loadBox;
  const q=ST.q.trim(),L=T.docs.filter(x=>(!ST.st||x.st===ST.st)&&whoIs(x,ST.pj)&&(!q||nz(x.no+' '+x.name+' '+x.projCode+' '+x.projName).includes(nz(q))));
  const acts=x=>{let b=btn('bdv',x.id,'عرض','o');const own=x.by===me()||isMgr();
    if(canW('c_bud')&&['مسودة','مرفوض'].includes(x.st)&&own)b+=btn('bde',x.id,'تعديل','o');
    if(canW('c_bud')&&x.st==='مسودة'&&own&&x.n)b+=btn('bdsub',x.id,'إرسال للاعتماد','g');
    if(x.st==='مسودة'&&wfOk('BUD',x.id,isMgr()&&canV('a','c_bud')&&(x.by!==me()||D.user.role==='admin')))b+=btn('bdap',x.id,'اعتماد','g')+btn('bdrj',x.id,'رفض','r');
    if(canW('c_bud'))b+=btn('bdcp',x.id,'نسخ','o');
    if(canW('bg_rev')&&x.st==='معتمد')b+=btn('rvn',x.id,'مناقلة/تعديل','o');
    if(isMgr()&&canV('a','c_bud')&&x.st==='معتمد')b+=btn('bdcl',x.id,'إقفال','o');
    if(isMgr()&&canV('a','c_bud')&&['مغلق','ملغي'].includes(x.st))b+=btn('bdro',x.id,'إعادة فتح',x.st==='ملغي'?'g':'o');
    if(isMgr()&&canW('c_bud')&&x.st==='ملغي')b+=btn('bde',x.id,'تعديل','o');
    if(isMgr()&&canV('d','c_bud')&&['معتمد','مغلق'].includes(x.st))b+=btn('bdcx',x.id,'إلغاء','r');
    if(canW('c_bud')&&['مسودة','مرفوض'].includes(x.st)&&own&&!x.apAt)b+=btn('bddel',x.id,'حذف','r');
    if(D.user.role==='admin'&&(x.apAt||['معتمد','مغلق','ملغي'].includes(x.st)))b+=btn('bddx',x.id,'حذف','r');
    return b};
  const rows=L.map(x=>[`<b>${esc(x.no)}</b>`,esc(x.name)+badTx(x),esc(x.projCode?x.projCode+' · '+x.projName:x.projName),esc(x.from)+'<br>'+esc(x.to),f(x.tot.don),f(x.tot.exp),f(x.tot.ast),x.pct?pbar(x.pct.exp,'exp'):'—',bd(x.st)+(x.pendRev?`<br><small class="mu">${x.pendRev} مناقلة/تعديل معلّق</small>`:'')+(['مرفوض','ملغي'].includes(x.st)&&x.reason?`<br><small class="mu">${esc(x.reason)}</small>`:''),acts(x)]);
  const pjs=whoL(T,{all:'كل الجهات',gen:1});
  return head(ttl,canW('c_bud')?'bde':'','+ موازنة جديدة',`<select onchange="bgF('st',this.value)"><option value="">كل الحالات</option>${['مسودة','معتمد','مغلق','مرفوض','ملغي'].map(s=>`<option${ST.st===s?' selected':''}>${s}</option>`).join('')}</select><select onchange="bgF('pj',this.value)">${pjs.map(p=>`<option value="${esc(p[0])}"${ST.pj===p[0]?' selected':''}>${esc(p[1])}</option>`).join('')}</select>`)
   +`<div class="box">${tbl(['الرقم','الموازنة','المشروع','الفترة','تبرعات','مصروفات','أصول','استهلاك المصروفات','الحالة',''],rows)}</div>`
   +`<p class="mu">الدورة: إعداد مسودة ← إرسال للاعتماد ← اعتماد (حسب سلسلة الاعتماد إن فُعِّلت) ← مناقلات وتعديلات معتمدة ← إقفال. الموازنة المعتمدة لا تُعدَّل مباشرة حفاظًا على الأصل؛ والمبالغ المعروضة هنا هي المعدّلة (الأصل ± التعديلات). لا يعتمد المُعِدّ موازنته بنفسه. والموازنة الملغاة يمكن إعادة فتحها كما كانت، أو تعديلها فتعود مسودة وتُعتمد من جديد. ويحذف مدير النظام أي موازنة ليست عليها حركات.</p>`};
window.bgF=(k,v)=>{ST[k]=v;rr()};
/* ---------- الموازنة: العرض التفصيلي ---------- */
// توزيع الفعلي على فروع المشروع الرئيسي
const subsT=ev=>ev.subs&&ev.subs.length?`<h4 style="margin:14px 0 6px;color:var(--p)">الفعلي حسب المشروعات الفرعية</h4><div style="overflow-x:auto">${tbl(['المشروع','تبرعات','إيرادات أخرى','مصروفات','أصول','محجوز'],ev.subs.map(s=>[esc(s.code+' · '+s.name)+(s.alone?'<br><small class="mu">له موازنة مستقلة، وحركته خلال فترتها محسوبة فيها</small>':''),f(s.don),f(s.rev),f(s.exp),f(s.ast),f(s.com)]))}</div>`:'';
const docHtml=(j,print)=>{const d=j.doc,ev=j.ev;const as=(ST.cur&&ST.cur.asOf)||today();
  const head1=`<div class="db">${kv('الموازنة',d.no+' — '+d.name)}${kv('الجهة',d.projCode?d.projCode+' · '+d.projName:d.projName)}${kv('الفترة',d.from+' ← '+d.to)}<div><label>الحالة</label><div>${bd(d.st)}</div></div>${kv('أعدّها',d.byName)}${kv('اعتمدها/آخر إجراء',d.actBy?d.actBy+(d.apAt?' — '+String(d.apAt).slice(0,10):''):'—')}${d.reason?kv('السبب',d.reason):''}${d.note?`<div class="full"><label>ملاحظات</label><div>${esc(d.note)}</div></div>`:''}</div>`;
  const tot=ev.tot,fund=ev.fund;
  const secs=KORD.map(k=>secTbl(ev,k,d.id,as,print)).join('');
  const mon=ev.monthly&&ev.monthly.length?`<details style="margin-top:12px"${print?' open':''}><summary><b>التوزيع الشهري (الموازنة × الفعلي)</b></summary><div style="overflow-x:auto">${tbl(['الشهر'].concat(KORD.filter(k=>tot[k].n).flatMap(k=>[KS[k]+' — موازنة',KS[k]+' — فعلي'])),ev.monthly.map(m=>[m.m].concat(KORD.filter(k=>tot[k].n).flatMap(k=>[f(m.bud[k]),f(m.act[k])]))))}</div></details>`:'';
  const rv=j.revs&&j.revs.length?`<h4 style="margin:14px 0 6px;color:var(--p)">المناقلات والتعديلات</h4>${tbl(['الرقم','النوع','التاريخ','السبب','البنود','الحالة'],j.revs.map(r=>[esc(r.no),esc(r.kind),esc(r.date),esc(r.reason),esc(r.lines.map(x=>x.name+' ('+(x.delta>0?'+':'')+f(x.delta)+')').join('، ')),bd(r.st)]))}`:'';
  return head1+fundBox(fund,tot)+secs+subsT(ev)+mon+rv};
A.bdv=async i=>{try{toast('جارٍ التحميل…');const j=await api('budDoc',{id:i});j.asOf=today();ST.cur=j;const d=j.doc;
  const bt=`<div class="full">${btn('bdpr',d.id,'طباعة','g')} ${btn('bdxl',d.id,'Excel','g')}</div>`;
  mdl('موازنة '+d.no,`<div class="full" style="overflow-x:auto">${docHtml(j,false)}</div>`+bt+(typeof attBox==='function'?attBox('BUD',d.id):''),null);if(typeof attInit==='function')attInit()}catch(e){toast(e.message,1)}};
A.bdpr=()=>{if(ST.cur)docOut(docHtml(ST.cur,true),'موازنة '+ST.cur.doc.no)};
A.bdxl=()=>{if(ST.cur)docOut(docHtml(ST.cur,true),'موازنة '+ST.cur.doc.no,1)};
// تفصيل بند: الحركات والمستندات التي كوّنت الفعلي والمحجوز
A.bddr=async s=>{const p=String(s).split('|');try{toast('جارٍ التحميل…');
  const q=p[1]==='~'?{doc:p[0],unb:p.slice(3,-1).join('|'),kind:p[2],asOf:p[p.length-1]}:{doc:p[0],line:p[1],asOf:p[2]};const j=await api('budDrill',q);
  
  const t=(r,h)=>{const pj=r.some(x=>x.proj);return tbl(['التاريخ','المرجع','البيان',h||'الحساب / التصنيف'].concat(pj?['المشروع']:[],['المبلغ']),r.map(x=>[esc(x.date),esc(x.no||''),esc(x.text||''),esc(x.who||'')].concat(pj?[esc(x.proj||'—')]:[],[f(x.amount)])))};
  mdl('تفصيل: '+j.line.name,`<div class="full"><div class="cards"><div class="card"><div class="mu">المعدّلة</div><b>${j.line.rev==null?'—':f(j.line.rev)}</b></div><div class="card"><div class="mu">الفعلي حتى ${esc(j.asOf)}</div><b>${f(j.total)}</b></div><div class="card"><div class="mu">المحجوز</div><b>${f(j.comTotal)}</b></div></div>
   <h4>الحركات الفعلية (${j.rows.length}${j.more?' من '+(j.rows.length+j.more):''})</h4><div style="overflow-x:auto">${t(j.rows)}</div>${j.com.length?`<h4>المحجوز (${j.com.length})</h4><div style="overflow-x:auto">${t(j.com,'المصدر')}</div>`:''}</div>`,null)}catch(e){toast(e.message,1)}};
/* ---------- الموازنة: إجراءات الدورة ---------- */
const dfind=i=>((ST.docs||{}).docs||[]).find(x=>x.id===i);
A.bdsub=async i=>{const x=dfind(i);if(!x)return;if(!await ask('إرسال الموازنة '+x.no+' للاعتماد؟ سيُنبَّه المعتمدون.'))return;mut('submitBudget',{id:i},'أُرسلت للاعتماد')};
A.bdap=async i=>{const x=dfind(i);if(!x)return;if(!await ask('اعتماد الموازنة '+x.no+'؟\nبعد الاعتماد لا تُعدَّل مباشرة؛ التغيير يكون بمناقلات وتعديلات معتمدة، وتبدأ الرقابة (إن كانت مفعّلة) على أساسها.'))return;mut('approveBudget',{id:i,ver:x.ver},'تم اعتماد الموازنة')};
A.bdrj=i=>{const x=dfind(i);if(!x)return;mdl('رفض الموازنة '+x.no,fld('سبب الرفض','reason','','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب سبب الرفض',1);return false}return mut('rejectBudget',{id:i,ver:x.ver,reason:r},'تم الرفض')},'رفض')};
A.bdcl=async i=>{const x=dfind(i);if(!x)return;if(!await ask('إقفال الموازنة '+x.no+'؟ تتوقف الرقابة عليها وتبقى للتقارير (يمكن إعادة فتحها).'))return;mut('closeBudget',{id:i,ver:x.ver},'تم الإقفال')};
A.bdro=async i=>{const x=dfind(i);if(!x)return;if(x.st==='ملغي'&&!await ask('إعادة فتح الموازنة الملغاة '+x.no+'؟\nتعود «معتمد» بنفس أرقامها وتسري على الحركات من جديد.'+(x.reason?'\nسبب إلغائها كان: '+x.reason:''),{ok:'إعادة فتح'}))return;mut('reopenBudget',{id:i,ver:x.ver},'أُعيد فتح الموازنة')};
A.bdcx=i=>{const x=dfind(i);if(!x)return;mdl('إلغاء الموازنة '+x.no,fld('سبب الإلغاء','reason','','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب سبب الإلغاء',1);return false}return mut('cancelBudget',{id:i,ver:x.ver,reason:r},'تم الإلغاء')},'إلغاء الموازنة')};
A.bddel=async i=>{const x=dfind(i);if(!x)return;if(!await ask('حذف مسودة الموازنة '+x.no+' نهائيًا؟'))return;mut('delBudDoc',{id:i},'تم الحذف')};
// حذف موازنة معتمدة أو مغلقة أو ملغاة (مدير النظام): يُفحص ما سُجّل عليها أولًا
A.bddx=async i=>{const x=dfind(i);if(!x)return;let j;try{toast('جارٍ فحص الحركات…');j=await api('budDoc',{id:i})}catch(e){toast(e.message,1);return}
  const z=j.del;if(!z)return;
  if(z.used){sheet('لا يمكن حذف الموازنة '+esc(x.no),`<p>${esc(z.txt)}.</p><p class="mu">تُحذف الموازنة التي لم يُسجَّل على بنودها شيء. ${!['معتمد','مغلق'].includes(x.st)?'هذه الموازنة غير سارية، ولا تؤثر على أي عملية وهي باقية هنا.':'يمكنك إلغاؤها أو إقفالها، فتتوقف الرقابة عليها وتبقى أرقامها محفوظة.'}</p>`,{cls:'mini',foot:'<button type="button" class="b" data-sw>عرض الموازنة وحركاتها</button><button type="button" class="b o" data-shx>رجوع</button>'}).querySelector('[data-sw]').onclick=e=>{e.target.closest('dialog').close();A.bdv(i)};return}
  if(!await ask('حذف الموازنة '+x.no+' «'+x.name+'» نهائيًا؟\nلا توجد حركات على بنودها.'+(z.revs?'\nسيُحذف معها '+z.revs+' مناقلة/تعديل.':'')+(z.out?'\nللجهة حركات خارج بنود هذه الموازنة، ولن تتأثر.':'')+(x.st==='معتمد'?'\nالموازنة معتمدة، وبعد حذفها تصبح الجهة بلا موازنة من '+x.from+' إلى '+x.to+'.':'')+'\nلا يمكن التراجع عن الحذف.',{ok:'حذف نهائي',bad:true}))return;
  mut('delBudDoc',{id:i,ver:j.doc.ver},'تم حذف الموازنة')};
A.bdcp=i=>{const x=dfind(i);if(!x)return;const r=fyRange(x.to>today()?x.to:today()),nx=(()=>{const d=new Date(x.to+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10)})();
  const per=fyRange(nx);
  mdl('نسخ الموازنة '+x.no,fld('اسم الموازنة الجديدة','name',x.name+' (نسخة)','text','full')+sel('الجهة','proj',whoL(ST.docs||{projects:[]},{gen:1}),x.dept?x.key:x.root||x.proj||'GEN')+fld('نسبة الزيادة / النقص على المبالغ %','pct',0,'number')+fld('من','from',per[0],'date')+fld('إلى','to',per[1],'date')
   +'<div class="full mu">تُنسخ كل البنود (بمبالغها المعدّلة) كمسودة جديدة. ضع نسبة موجبة للزيادة وسالبة للنقص.</div>',
   ()=>{const o=rd();if(!o.name.trim()){toast('اكتب اسم الموازنة',1);return false}return mut('copyBudDoc',{id:i,name:o.name,proj:o.proj,pct:+o.pct||0,from:o.from,to:o.to},'تم النسخ كمسودة — راجعها واعتمدها')},'نسخ')};
/* ---------- محرر الموازنة (إعداد/تعديل مسودة) ---------- */
let E=null;
const FM=()=>ST.form||{cats:[],items:[],accs:[],assetCats:[],linked:false};
const monthsOf=(a,b)=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(a||'')||!/^\d{4}-\d{2}-\d{2}$/.test(b||'')||b<a)return [];const o=[];let y=+a.slice(0,4),m=+a.slice(5,7);const ty=+b.slice(0,4),tm=+b.slice(5,7);while((y<ty||(y===ty&&m<=tm))&&o.length<61){o.push(y+'-'+('0'+m).slice(-2));m++;if(m>12){m=1;y++}}return o};
const mkLine=(kind,o)=>Object.assign({id:'',kind,item:'',name:'',cat:'',dk:'all',rest:false,amount:'',dist:'even',ph:[],note:''},o||{});
const phSum=l=>r2((l.ph||[]).reduce((s,x)=>s+(+x||0),0));
const amt=l=>l.dist==='manual'?phSum(l):(+l.amount||0);
const chip=(txt,call)=>`<span class="st" style="margin:1px;display:inline-block">${esc(txt)} <a style="cursor:pointer;color:var(--er)" onclick="${call}">×</a></span>`;
const optH=(L,v)=>L.map(o=>`<option value="${esc(o[0])}"${o[0]===v?' selected':''}>${esc(o[1])}</option>`).join('');
const catList=cur=>{const L=[['','— اختر تصنيف مصدر التبرع —']].concat(FM().cats.map(c=>[c.id,'\u00A0\u00A0'.repeat(c.level)+(c.level?'↳ ':'')+c.name]));if(cur&&!FM().cats.some(c=>c.id===cur))L.push([cur,'(تصنيف موقوف)']);return L};
/* البند من دليل البنود المكوّدة وحده: لا اسم حر ولا ربط حسابات هنا */
const RN={rev:'باقي الإيرادات',exp:'باقي المصروفات',ast:'باقي الأصول'};
const itsOf=k=>FM().items.filter(x=>x.kind===k);
const taken=(k,i)=>new Set(E.lines.filter((z,j)=>j!==i&&z.kind===k).map(z=>z.rest?'@rest':z.item).concat((E.have||[]).filter(z=>z.kind===k).map(z=>z.rest?'@rest':z.item)).filter(Boolean));
const itSel=(l,i)=>{const k=l.kind,u=taken(k,i),cur=l.rest?'@rest':l.item,L=itsOf(k).filter(x=>x.id===cur||!u.has(x.id)),g=[...new Set(L.map(x=>x.grp||''))],o=x=>`<option value="${esc(x.id)}"${x.id===cur?' selected':''}>${esc(x.code+' · '+x.name)}</option>`;
  return `<select data-bi="${i}" aria-label="البند" onchange="bdItem(${i},this.value)" style="min-width:min(220px,30vw)"><option value="">— اختر البند —</option>${cur&&cur!=='@rest'&&!L.some(x=>x.id===cur)?`<option value="${esc(cur)}" selected>${esc(l.name)} (موقوف)</option>`:''}${g.length>1?g.map(n=>`<optgroup data-g label="${esc(n||'بدون مجموعة')}">${L.filter(x=>(x.grp||'')===n).map(o).join('')}</optgroup>`).join(''):L.map(o).join('')}${cur==='@rest'||!u.has('@rest')?`<option value="@rest"${l.rest?' selected':''}>${RN[k]} (كل ما ليس له بند هنا)</option>`:''}</select>${!cur&&l.name?`<div class="sub">كان مكتوبًا «${esc(l.name)}»، اختر بنده المكوّد</div>`:''}`};
const refOf=l=>{const R=E.ref;return !R?null:l.kind==='don'?(R.cats||{})[l.cat]:(R.items||{})[l.item]};
const hasRef=()=>!E.amend&&E.ref&&(Object.keys(E.ref.items||{}).length||Object.keys(E.ref.cats||{}).length);
const lineRow=(l,i)=>{const k=l.kind,man=l.dist==='manual',months=monthsOf(E.from,E.to),rf=hasRef(),z=rf&&refOf(l);
  const c1=k==='don'?`<select onchange="bdI(${i},'cat',this.value);bdRe()" style="min-width:min(220px,30vw)">${optH(catList(l.cat),l.cat)}</select>`:itSel(l,i);
  const c2=k==='don'?`<td><select onchange="bdI(${i},'dk',this.value)">${optH([['all','نقدي وعيني'],['cash','نقدي فقط'],['inkind','عيني فقط']],l.dk)}</select></td>`:'';
  const c3=rf?`<td>${z?`<button type="button" class="b s o" title="استخدم الفعلي السابق مبلغًا لهذا البند" onclick="bdUse(${i})">${f(z.act)}</button>${z.bud?`<div class="sub">موازنته ${f(z.bud)}</div>`:''}`:'—'}</td>`:'';
  const dc=E.amend?'':`<td><select onchange="bdDist(${i},this.value)">${optH([['even','متساوٍ'],['manual','يدوي شهري']],l.dist)}</select></td>`;
  const row=`<tr><td>${c1}</td>${c2}${c3}<td><input type="number" step="0.01" min="0" id="bda${i}" value="${man?phSum(l):esc(l.amount)}"${man?' disabled':''} oninput="bdI(${i},'amount',this.value)" style="width:130px"></td>${dc}<td><input value="${esc(l.note)}" maxlength="300" placeholder="ملاحظة" oninput="bdI(${i},'note',this.value)" style="min-width:120px"></td><td><button type="button" class="b s r" onclick="bdD(${i})">حذف</button></td></tr>`;
  const grid=man&&!E.amend?`<tr><td colspan="7"><div style="display:flex;flex-wrap:wrap;gap:6px;align-items:end">${months.map((m,j)=>`<label style="font-size:11px">${m}<input type="number" step="0.01" min="0" style="width:92px;display:block" value="${esc((l.ph||[])[j]||0)}" oninput="bdPh(${i},${j},this.value)"></label>`).join('')}<button type="button" class="b s o" onclick="bdEven(${i})">توزيع الإجمالي بالتساوي</button> <b id="bdp${i}">المجموع: ${f(phSum(l))}</b></div></td></tr>`:'';
  return row+grid};
const canCode=()=>isMgr()&&canV('c','bg_item');
const edLines=()=>KORD.map(k=>{const ix=E.lines.map((l,i)=>i).filter(i=>E.lines[i].kind===k),don=k==='don',rf=hasRef();
  const hd=[don?'مصدر التبرع':'البند'].concat(don?['النوع']:[],rf?['الفعلي السابق']:[],[E.amend?'مبلغ الإضافة':'المبلغ المخطط'],E.amend?[]:['التوزيع على الأشهر'],['ملاحظات','']);
  const left=don?0:itsOf(k).filter(x=>!taken(k,-1).has(x.id)).length,none=!don&&!itsOf(k).length;
  return `<div style="margin:14px 0"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px"><h4 style="margin:0;color:var(--p);flex:1;min-width:200px">${KN[k]} <small class="mu" id="bdk_${k}">${f(E.lines.filter(l=>l.kind===k).reduce((s,l)=>s+amt(l),0))}</small></h4>${left>1&&!E.amend?`<button type="button" class="b s o" onclick="bdAll('${k}')">+ كل البنود المكوّدة (${left})</button>`:''}${!don&&canCode()?`<button type="button" class="b s o" onclick="bdNew('${k}')">تكويد بند جديد</button>`:''}<button type="button" class="b s g" onclick="bdAdd('${k}')">${don?'+ تصنيف تبرعات':'+ بند'}</button></div>`
   +(ix.length?`<div style="overflow-x:auto"><table><thead><tr>${hd.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${ix.map(i=>lineRow(E.lines[i],i)).join('')}</tbody></table></div>`:`<small class="mu">${don?'مستهدف التبرعات لكل مصدر (الأفراد، الشركات، الجمعيات وتفريعاتها).':none?'لا توجد بنود مكوّدة من هذا النوع. '+(canCode()?'كوّد أول بند من هنا أو من «بنود الموازنة».':'يضيفها مدير الموازنة من «بنود الموازنة».'):k==='rev'?'اختياري: منح أو إيرادات غير التبرعات.':'اختر من البنود المكوّدة.'}</small>`)+'</div>'}).join('');
const bdTotHtml=()=>{const t={don:0,rev:0,exp:0,ast:0};E.lines.forEach(l=>{t[l.kind]+=amt(l)});return `<div class="cards" style="margin:8px 0 0">${KORD.map(k=>`<div class="card"><div class="mu">${KS[k]}</div><b>${f(t[k])}</b></div>`).join('')}<div class="card"><div class="mu">الفائض / العجز المخطط</div><b>${neg(r2(t.don+t.rev-t.exp-t.ast))}</b></div></div>`};
window.bdTot=()=>{const e=$('#bdt');if(e)e.innerHTML=bdTotHtml();KORD.forEach(k=>{const h=$('#bdk_'+k);if(h)h.textContent=f(E.lines.filter(l=>l.kind===k).reduce((s,l)=>s+amt(l),0))})};
window.bdRe=()=>{const e=$('#bdl');if(e)e.innerHTML=edLines();bdTot()};
window.bdAdd=k=>{E.lines.push(mkLine(k));bdRe()};
window.bdD=i=>{E.lines.splice(i,1);bdRe()};
window.bdI=(i,fl,v)=>{const l=E.lines[i];if(!l)return;l[fl]=v;if(fl==='amount')bdTot();if(fl==='cat'){const c=FM().cats.find(z=>z.id===v);l.name=c?(c.path||c.name):''}};
window.bdItem=(i,id)=>{const l=E.lines[i],it=FM().items.find(x=>x.id===id);if(!l)return;l.rest=id==='@rest';l.item=l.rest?'':id||'';l.name=l.rest?RN[l.kind]:it?it.name:'';bdRe()};
window.bdAll=k=>{const u=taken(k,-1);itsOf(k).filter(x=>!u.has(x.id)).forEach(x=>E.lines.push(mkLine(k,{item:x.id,name:x.name})));bdRe()};
window.bdUse=i=>{const l=E.lines[i],z=refOf(l);if(!z)return;const v=Math.max(0,r2(z.act*(1+(+E.pct||0)/100)));l.dist='even';l.ph=[];l.amount=v;bdRe()};
window.bdFill=()=>{let n=0;E.lines.forEach((l,i)=>{const z=refOf(l);if(z&&z.act>0&&!(amt(l)>0)){l.dist='even';l.ph=[];l.amount=r2(z.act*(1+(+E.pct||0)/100));n++}});bdRe();toast(n?'مُلئ '+n+' بند من الفعلي السابق':'لا توجد بنود فارغة لها فعلي سابق')};
// مرجع الإعداد: فعلي وموازنة نفس الفترة السابقة لنفس المشروع
const refBar=()=>hasRef()?`<div class="nt" style="align-items:center;flex-wrap:wrap"><span>${svg('list',18)}</span><span>الفعلي السابق للمشروع من ${esc(E.ref.from)} إلى ${esc(E.ref.to)} أمام كل بند.</span> <label style="display:inline-flex;gap:6px;align-items:center;margin:0">زيادة % <input type="number" step="any" value="${esc(E.pct||0)}" style="width:80px" oninput="bdPct(this.value)"></label> <button type="button" class="b s" onclick="bdFill()">املأ البنود الفارغة منه</button></div>`:'';
window.bdPct=v=>{E.pct=+v||0};
const refLoad=async()=>{const X=E;if(!X||X.amend||!X.proj||!monthsOf(X.from,X.to).length)return;const k=[X.proj,X.from,X.to].join('|');if(X.rk===k)return;X.rk=k;
  try{const R=await api('budRef',{proj:X.proj,from:X.from,to:X.to});if(E!==X||X.rk!==k)return;X.ref=R}catch(e){X.ref=null}
  const put=n=>{if(E!==X||!$('#bdl'))return;const a=document.activeElement;if(n<20&&a&&a.closest&&a.closest('#bdl')){setTimeout(()=>put(n+1),500);return}$('#bdr').innerHTML=refBar();bdRe()};put(0)};
// تكويد بند من داخل الموازنة: يُحفظ في الدليل ثم يُضاف سطره
window.bdNew=k=>{I={id:'',ver:0,kind:k,accs:[],acats:[]};
  const d=sheet('تكويد بند جديد — '+IK[k],`<div class="db">${fld('اسم البند (مثال: مصروفات السيارات)','qname','','text','full')}${fld('المجموعة (للتبويب في التقارير)','qgrp','','text','full')}</div><div id="itl" style="margin-top:10px">${itLinks()}</div>`,{focus:1,foot:'<button type="button" class="b" data-ok>حفظ البند وإضافته</button><button type="button" class="b o" data-shx>رجوع</button>'});
  d.querySelector('[data-ok]').onclick=async e=>{const b=e.target,name=d.querySelector('[name=qname]').value.trim();if(!name){toast('اكتب اسم البند',1);return}b.disabled=true;
    try{const j=await api('saveBudItem',{name,kind:k,grp:d.querySelector('[name=qgrp]').value,accs:I.accs,acats:I.acats});ST.items=null;ST.form=await api('budForm');const e0=E.lines.find(l=>l.kind===k&&!l.item&&!l.rest&&!l.id);if(e0){e0.item=j.id;e0.name=name}else E.lines.push(mkLine(k,{item:j.id,name}));d.close();bdRe();toast('تم تكويد البند وإضافته')}catch(x){toast(x.message,1);b.disabled=false}}};
const evenSplit=(total,n)=>{const o=[];let rem=r2(total);for(let j=0;j<n;j++){const v=j===n-1?rem:r2(total/n);o.push(v);rem=r2(rem-v)}return o};
window.bdDist=(i,v)=>{const l=E.lines[i],n=monthsOf(E.from,E.to).length;if(v==='manual'){l.ph=evenSplit(+l.amount||0,n);l.dist='manual'}else{l.amount=phSum(l);l.dist='even'}bdRe()};
window.bdPh=(i,j,v)=>{const l=E.lines[i];l.ph[j]=+v||0;const e=$('#bdp'+i);if(e)e.textContent='المجموع: '+f(phSum(l));const a=$('#bda'+i);if(a)a.value=phSum(l);bdTot()};
window.bdEven=i=>{const l=E.lines[i];l.ph=evenSplit(phSum(l),monthsOf(E.from,E.to).length);bdRe()};
window.bdPer=()=>{const n=monthsOf(E.from,E.to).length;E.lines.forEach(l=>{if(l.dist==='manual'&&(l.ph||[]).length!==n)l.ph=evenSplit(phSum(l),n)});bdRe()};
dlg.addEventListener('change',e=>{if(!E||E.amend||!$('#m .bdform'))return;const n=e.target&&e.target.name;if(n==='from'||n==='to'||n==='proj'){E[n]=e.target.value;if(n!=='proj')bdPer();refLoad()}});
// سطر بلا مبلغ لم يُكتب له شيء لا يُحفظ (الصفر المكتوب يُحفظ: بند لا يُصرف منه)
const blank=l=>!l.id&&l.dist!=='manual'&&String(l.amount)==='';
const payLines=()=>E.lines.filter(l=>!blank(l)).map(l=>({id:l.id,kind:l.kind,item:l.item,cat:l.cat,dk:l.dk,rest:!!l.rest,amount:amt(l),dist:l.dist,ph:l.dist==='manual'?l.ph.map(x=>+x||0):[],note:l.note}));
A.bde=async i=>{if(!canW('c_bud'))return;try{
  await fresh('form');const L=await fresh('docs');
  if(i){const j=await api('budDoc',{id:i}),x=j.doc;E={id:x.id,ver:x.ver,name:x.name,proj:x.key||x.proj||'GEN',from:x.from,to:x.to,note:x.note||'',amend:0,back:x.st==='ملغي'?{reason:x.reason||'',revs:j.revs.filter(r=>r.st==='معتمد').length}:null,
    lines:j.ev.lines.map(l=>{const o=mkLine(l.kind,{id:l.id,item:l.item,name:l.name,cat:l.cat,dk:l.dk,rest:l.rest,amount:l.amount,dist:l.dist,ph:(l.ph||[]).slice(),note:l.note});
      if(x.st==='ملغي'&&l.rev!==l.amount){o.amount=l.rev;const s=phSum(o);if(o.dist==='manual'&&s>0){o.ph=o.ph.map(v=>r2(v*l.rev/s));const n=o.ph.length-1;o.ph[n]=r2(o.ph[n]+l.rev-phSum(o))}}return o})}}
  else{const r=fyRange(today());E={id:'',ver:0,name:'',proj:'',from:r[0],to:r[1],note:'',amend:0,lines:[]}}
  const pj=[['','— اختر المشروع أو الإدارة —']].concat(whoL(L,{gen:L.canGen}));
  mdl(E.back?'تعديل الموازنة الملغاة':E.id?'تعديل الموازنة':'موازنة جديدة',(E.back?`<div class="full nt w"><span>بعد الحفظ تعود الموازنة مسودة وتحتاج اعتمادًا من جديد.${E.back.revs?' المبالغ المعروضة تشمل '+E.back.revs+' مناقلة/تعديل سبق اعتمادها.':''}${E.back.reason?' سبب الإلغاء كان: '+esc(E.back.reason):''}</span></div>`:'')+fld('اسم الموازنة (مثال: موازنة مشروع ... 2027)','name',E.name,'text','full')+sel('الجهة: مشروع رئيسي (بكل فروعه) أو إدارة','proj',pj,E.proj)+fld('بداية الفترة','from',E.from,'date')+fld('نهاية الفترة','to',E.to,'date')+fld('ملاحظات','note',E.note,'ta','full')
   +`<div class="full" id="bdr"></div><div class="full bdform" id="bdl">${edLines()}</div><div class="full" id="bdt">${bdTotHtml()}</div>`
   +`<div class="full mu"><small>أسماء البنود وحساباتها من «بنود الموازنة»، وأي تعديل هناك يظهر هنا مباشرة حتى إقفال الموازنة.</small></div>`,
   async()=>{const h=rd(),L=payLines(),n=E.lines.length-L.length;if(L.some(l=>l.kind!=='don'&&!l.item&&!l.rest&&!l.id)){toast('اختر البند المكوّد لكل سطر له مبلغ',1);return false}
     return mut('saveBudDoc',{id:E.id,ver:E.ver,name:h.name,proj:h.proj,from:h.from,to:h.to,note:h.note,lines:L},'تم حفظ الموازنة كمسودة، أرسلها للاعتماد'+(n?' (تُرك '+n+' سطر بلا مبلغ)':''))},'حفظ المسودة');refLoad()}catch(e){toast(e.message,1)}};
/* ---------- المناقلات والتعديلات ---------- */
const rfind=i=>((ST.revs||{}).revs||[]).find(x=>x.id===i);
V.bg_rev=()=>{const T=ld('revs'),ttl='المناقلات والتعديلات';
  if(ST.err.revs)return head(ttl)+errBox('revs');
  if(!T)return head(ttl)+loadBox;
  const q=ST.rq.trim(),L=T.revs.filter(x=>(!ST.rst||x.st===ST.rst)&&(!q||nz(x.no+' '+x.docNo+' '+x.docName+' '+x.reason).includes(nz(q))));
  const acts=x=>{let b=btn('rvv',x.id,'عرض','o');const own=x.by===me()||isMgr();
    if(canW('bg_rev')&&['مسودة','مرفوض'].includes(x.st)&&own)b+=btn('rve',x.id,'تعديل','o');
    if(canW('bg_rev')&&x.st==='مسودة'&&own)b+=btn('rvsub',x.id,'إرسال للاعتماد','g');
    if(x.st==='مسودة'&&wfOk('BREV',x.id,isMgr()&&canV('a','bg_rev')&&(x.by!==me()||D.user.role==='admin')))b+=btn('rvap',x.id,'اعتماد','g')+btn('rvrj',x.id,'رفض','r');
    if(isMgr()&&canV('d','bg_rev')&&x.st==='معتمد')b+=btn('rvcx',x.id,'إلغاء','r');
    if(canW('bg_rev')&&['مسودة','مرفوض'].includes(x.st)&&own)b+=btn('rvdel',x.id,'حذف','r');
    return b};
  const rows=L.map(x=>[`<b>${esc(x.no)}</b>`,esc(x.docNo)+'<br><small class="mu">'+esc(x.docName)+'</small>',esc(x.kind),esc(x.date),esc(x.reason),esc(x.lines.map(l=>l.name+' ('+(l.delta>0?'+':'')+f(l.delta)+')').join('، ')),bd(x.st)+(x.rjReason?`<br><small class="mu">${esc(x.rjReason)}</small>`:''),acts(x)]);
  const nb=canW('bg_rev')?`<button class="b g" data-a="rvn" data-i="T:">+ مناقلة</button><button class="b g" data-a="rvn" data-i="A:">+ تعديل</button>`:'';
  return head(ttl,'','',`<select onchange="bgF('rst',this.value)"><option value="">كل الحالات</option>${['مسودة','معتمد','مرفوض','ملغي','مدمج'].map(s=>`<option${ST.rst===s?' selected':''}>${s}</option>`).join('')}</select>${nb}`)
   +`<div class="box">${tbl(['الرقم','الموازنة','النوع','التاريخ','السبب','البنود (التغيير)','الحالة',''],rows)}</div>
   <p class="mu"><b>المناقلة</b> تنقل مبلغًا بين بنود من نفس النوع (المجموع صفر) دون تغيير إجمالي الموازنة. <b>التعديل</b> يزيد أو ينقص بنودًا أو يضيف بندًا جديدًا. لا تتغير الأرقام إلا بعد الاعتماد، وتُحفظ الموازنة الأصلية للمقارنة. لا يُخفَّض بند مصروف/أصل عن المستهلك والمحجوز فيه.</p>`};
A.rvv=i=>{const x=rfind(i);if(!x)return;mdl(x.kind+' موازنة '+x.no,`<div class="db">${kv('الموازنة',x.docNo+' — '+x.docName)}${kv('النوع',x.kind)}${kv('التاريخ',x.date)}<div><label>الحالة</label><div>${bd(x.st)}</div></div>${kv('أعدّه',x.byName)}${kv('آخر إجراء',x.actBy||'—')}<div class="full"><label>السبب</label><div>${esc(x.reason)}</div></div>${x.rjReason?`<div class="full"><label>سبب الرفض/الإلغاء</label><div>${esc(x.rjReason)}</div></div>`:''}</div>`
   +`<div class="full">${tbl(['البند','التغيير'],x.lines.map(l=>[esc(l.name)+(l.nw?' <small class="mu">(بند جديد)</small>':''),neg(l.delta)]))}</div>`+(typeof attBox==='function'?attBox('BREV',x.id):''),null);if(typeof attInit==='function')attInit()};
A.rvsub=async i=>{const x=rfind(i);if(!x)return;if(!await ask('إرسال '+x.kind+' '+x.no+' للاعتماد؟'))return;mut('submitBudRev',{id:i},'أُرسل للاعتماد')};
A.rvap=async i=>{const x=rfind(i);if(!x)return;if(!await ask('اعتماد '+x.kind+' '+x.no+'؟ تتغير أرقام الموازنة فور الاعتماد.'))return;mut('approveBudRev',{id:i,ver:x.ver},'تم الاعتماد وتحديث الموازنة')};
A.rvrj=i=>{const x=rfind(i);if(!x)return;mdl('رفض '+x.kind+' '+x.no,fld('سبب الرفض','reason','','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب سبب الرفض',1);return false}return mut('rejectBudRev',{id:i,ver:x.ver,reason:r},'تم الرفض')},'رفض')};
A.rvcx=i=>{const x=rfind(i);if(!x)return;mdl('إلغاء '+x.kind+' معتمد '+x.no,'<div class="full mu">سيُعكس أثره على الموازنة إن كان ذلك ممكنًا (لا يقل بند عن المستهلك والمحجوز).</div>'+fld('سبب الإلغاء','reason','','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب سبب الإلغاء',1);return false}return mut('cancelBudRev',{id:i,ver:x.ver,reason:r},'تم الإلغاء وعُكس الأثر')},'إلغاء')};
A.rvdel=async i=>{const x=rfind(i);if(!x)return;if(!await ask('حذف '+x.kind+' '+x.no+'؟'))return;mut('delBudRev',{id:i},'تم الحذف')};
let R=null;
const lineOpts=(d,kindFilter)=>[['','— اختر البند —']].concat((d?d.lines:[]).filter(l=>!kindFilter||l.kind===kindFilter).map(l=>[l.id,'['+KS[l.kind]+'] '+l.name+' — المعدّلة '+f(l.rev)+(l.kind==='exp'||l.kind==='ast'?' | المتاح '+f(l.avail):'')]));
const rvDyn=()=>{const T=ST.revs,d=T.docs.find(x=>x.id===R.doc);if(!d)return '<div class="mu">اختر الموازنة أولًا.</div>';
  if(R.kind==='مناقلة')return sel('من بند (يُخفَض)','from',lineOpts(d),R.from)+sel('إلى بند (يُزاد — من نفس النوع)','to',lineOpts(d),R.to)+fld('مبلغ المناقلة','amount',R.amt,'number')+'<div class="full mu"><small>يُنقل المبلغ من البند الأول إلى الثاني. لا يتجاوز المتاح في البند المنقول منه (الموازنة − الفعلي − المحجوز).</small></div>';
  return `<div class="full"><b>تغيير بنود قائمة</b> <button type="button" class="b s g" onclick="rvAddRow()">+ بند</button>${R.rows.length?`<table><thead><tr><th>البند</th><th>التغيير (+ زيادة / − نقص)</th><th></th></tr></thead><tbody>${R.rows.map((r,i)=>`<tr><td><select onchange="rvRow(${i},'line',this.value)">${optH(lineOpts(d),r.line)}</select></td><td><input type="number" step="0.01" value="${esc(r.delta)}" oninput="rvRow(${i},'delta',this.value)" style="width:130px"></td><td><button type="button" class="b s r" onclick="rvDelRow(${i})">حذف</button></td></tr>`).join('')}</tbody></table>`:''}</div>`
   +`<div class="full"><b>بنود جديدة تُضاف للموازنة</b><div class="bdform" id="bdl">${edLines()}</div></div>`};
window.rvRe=()=>{const e=$('#bgrv');if(e)e.innerHTML=rvDyn()};
window.rvAddRow=()=>{R.rows.push({line:'',delta:''});rvRe()};
window.rvDelRow=i=>{R.rows.splice(i,1);rvRe()};
window.rvRow=(i,fl,v)=>{R.rows[i][fl]=v};
dlg.addEventListener('change',e=>{if(!R||!$('#m .rvform'))return;const n=e.target&&e.target.name;if(n==='doc'){R.doc=e.target.value;const d=ST.revs.docs.find(x=>x.id===R.doc);E={amend:1,lines:[],have:d?d.lines:[],from:d?d.from:'',to:d?d.to:''};R.rows=[];R.from=R.to='';rvRe()}else if(n==='from'||n==='to'||n==='amount'){R[n==='amount'?'amt':n]=e.target.value}});
A.rvn=async s=>{if(!canW('bg_rev'))return;s=String(s||'');
  if(s&&!/^[TA]:/.test(s)){mdl('مناقلة أو تعديل؟','<div class="full"><button class="b g" data-a="rvn" data-i="T:'+esc(s)+'">مناقلة بين بنود</button> <button class="b g" data-a="rvn" data-i="A:'+esc(s)+'">تعديل (زيادة / نقص / بند جديد)</button></div>',null);return}
  const kind=s.startsWith('T:')?'مناقلة':'تعديل',doc=s.slice(2);
  try{const T=await fresh('revs');ST.form=T.form;ST.sq.form=0;
    if(!T.docs.length){toast('لا توجد موازنة معتمدة لإجراء مناقلة أو تعديل عليها',1);return}
    R={id:'',ver:0,kind,doc,date:today(),reason:'',from:'',to:'',amt:'',rows:[]};const d0=T.docs.find(x=>x.id===doc);E={amend:1,lines:[],have:d0?d0.lines:[],from:d0?d0.from:'',to:d0?d0.to:''};rvOpen(T)}catch(e){toast(e.message,1)}};
A.rve=async i=>{let x=rfind(i);if(!x||!canW('bg_rev'))return;try{const T=await fresh('revs');ST.form=T.form;ST.sq.form=0;x=rfind(i);if(!x){toast('المستند لم يعد موجودًا',1);return}
  R={id:x.id,ver:x.ver,kind:x.kind,doc:x.doc,date:x.date,reason:x.reason,from:'',to:'',amt:'',rows:[]};const d=T.docs.find(z=>z.id===x.doc);E={amend:1,lines:[],have:d?d.lines:[],from:d?d.from:'',to:d?d.to:''};
  if(x.kind==='مناقلة'){const a=x.lines.find(l=>l.delta<0),b=x.lines.find(l=>l.delta>0);R.from=a?a.line:'';R.to=b?b.line:'';R.amt=a?Math.abs(a.delta):''}
  else x.lines.forEach(l=>{if(l.nw)E.lines.push(mkLine(l.nw.kind,{item:l.nw.item,name:l.nw.name,cat:l.nw.cat,dk:l.nw.dk,rest:!!l.nw.rest,amount:l.delta,note:l.nw.note}));else R.rows.push({line:l.line,delta:l.delta})});
  rvOpen(T)}catch(e){toast(e.message,1)}};
{const e=document.createElement('style');e.textContent='.rvform>.full{grid-column:1/-1;min-width:0}';document.head.appendChild(e)}
const rvOpen=T=>{mdl((R.id?'تعديل ':'')+R.kind+(R.id?'':R.kind==='مناقلة'?' جديدة':' جديد'),sel('الموازنة (المعتمدة)','doc',[['','— اختر —']].concat(T.docs.map(x=>[x.id,x.no+' · '+(x.projCode||'عام')+' · '+x.name])),R.doc)+fld('التاريخ','date',R.date,'date')+fld('السبب (إلزامي)','reason',R.reason,'ta','full')+`<div class="full rvform" id="bgrv" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px 16px">${rvDyn()}</div>`,
  async()=>{const h=rd();let lines;
    if(R.kind==='مناقلة'){const a=+h.amount;if(!h.from||!h.to||!(a>0)){toast('اختر البندين وأدخل مبلغًا أكبر من صفر',1);return false}lines=[{line:h.from,delta:-a},{line:h.to,delta:a}]}
    else{lines=R.rows.filter(r=>r.line&&+r.delta).map(r=>({line:r.line,delta:+r.delta})).concat(E.lines.map(l=>({line:'',delta:+l.amount||0,nw:{kind:l.kind,item:l.item,cat:l.cat,dk:l.dk,rest:!!l.rest,note:l.note}})))}
    return mut('saveBudRev',{id:R.id,ver:R.ver,doc:h.doc,kind:R.kind,date:h.date,reason:h.reason,lines},'تم الحفظ كمسودة — أرسلها للاعتماد')},'حفظ')};
/* ---------- بنود الموازنة المكوّدة (بند واحد يجمع عدة حسابات) ---------- */
const IK={exp:'مصروفات',ast:'أصول',rev:'إيرادات أخرى ومنح'};
V.bg_item=()=>{const T=ld('items'),ttl='بنود الموازنة';
  if(ST.err.items)return head(ttl)+errBox('items');
  if(!T)return head(ttl)+loadBox;
  const mg=isMgr()&&canV('c','bg_item'),lk=new Set();T.items.filter(x=>x.active).forEach(x=>x.accs.forEach(a=>lk.add(a)));const free=T.accs.filter(a=>a.active&&a.type==='expense'&&!lk.has(a.id));
  const rows=T.items.map(x=>[esc(x.code),`<b>${esc(x.name)}</b>`,IK[x.kind],esc(x.grp||'—'),esc(x.accNames.concat(x.kind==='ast'?x.acats.map(c=>'فئة: '+(c==='__none'?'بدون فئة':c)):[]).join('، '))||'<span style="color:var(--er)">غير مربوط</span>',x.used?((D.user.scope||{}).projs||[]).length||((D.user.scope||{}).depts||[]).length?'مستخدم':x.used+' موازنة':'—',x.active?st('فعّال'):st('موقوف'),mg?btn('itn',x.id,'تعديل','o')+btn('itdel',x.id,'حذف','r'):'']);
  return head(ttl,mg?'itn':'','+ بند جديد')+oldBar(T.old)+`<p class="mu">البند الواحد يجمع حسابًا أو أكثر، مثال: «مصروفات السيارات» = وقود + إصلاح. الربط من هنا فقط، وتعديله يسري على الموازنات المفتوحة مباشرة (المقفلة تبقى كما أُقفلت).</p><div class="box">${tbl(['الكود','البند','النوع','المجموعة','الحسابات / الفئات','مستخدم في','الحالة',''],rows)}</div>`
   +(free.length&&T.items.length?`<details class="box"><summary><b>حسابات مصروفات بلا بند (${free.length})</b> <small class="mu">ما يُصرف عليها يظهر «خارج البنود»</small></summary><div style="margin-top:10px">${tbl(['الحساب',''],free.map(a=>[esc(a.code+' '+a.name),mg?btn('itn','acc:'+a.id,'تكويد بند له','o'):'']))}</div></details>`:'')};
let I=null;
const itSrc=()=>ST.items||FM(),accLb2=id=>{const a=(itSrc().accs||[]).find(z=>z.id===id);return a?a.code+' '+a.name:'؟'};
// حساب مربوط ببند آخر يظهر باسم بنده، فلا يُربط الحساب ببندين بالخطأ
const itOwn=id=>{const x=(itSrc().items||[]).find(z=>z.id!==I.id&&z.kind===I.kind&&z.active&&z.accs.includes(id));return x?' — مربوط بـ «'+x.name+'»':''};
const itLinks=()=>{const k=I.kind,T=itSrc(),op=T.accs.filter(a=>(k==='exp'?a.type==='expense':k==='rev'?a.type==='revenue':a.type==='asset')&&a.active&&!I.accs.includes(a.id));
  let h=`<label>الحسابات المرتبطة بالبند (يمكن ربط أكثر من حساب)</label><div>${I.accs.map((id,j)=>chip(accLb2(id),`itAccR(${j})`)).join('')||'<small class="mu">لم يُربط حساب بعد</small>'}</div><select onchange="itAcc(this.value);this.value=''"><option value="">+ ربط حساب</option>${op.map(a=>`<option value="${esc(a.id)}">${esc(a.code+' '+a.name+itOwn(a.id))}</option>`).join('')}</select>`;
  if(k==='ast')h+=`<div style="margin-top:8px"><label>فئات الأصول في سجل الأصول الثابتة (مثال: أجهزة، سيارات)</label><div>${I.acats.map((c,j)=>chip(c,`itAcR(${j})`)).join('')}</div><input placeholder="اكتب الفئة ثم Enter" onkeydown="if(event.key==='Enter'){event.preventDefault();itAc(this.value);this.value=''}"></div>`;
  return h};
window.itRe=()=>{const e=$('#itl');if(e)e.innerHTML=itLinks()};
window.itAcc=id=>{if(id&&!I.accs.includes(id)){I.accs.push(id);itRe()}};
window.itAccR=j=>{I.accs.splice(j,1);itRe()};
window.itAc=c=>{c=String(c||'').trim();if(c&&!I.acats.includes(c)){I.acats.push(c);itRe()}};
window.itAcR=j=>{I.acats.splice(j,1);itRe()};
dlg.addEventListener('change',e=>{if(!I||!$('#m .itform'))return;if(e.target&&e.target.name==='kind'){I.kind=e.target.value;I.accs=[];I.acats=[];itRe()}});
A.itn=i=>{if(!isMgr())return;const T=ST.items;if(!T){ST.after=()=>A.itn(i);ld('items');toast('جارٍ التحميل…');return}
  const pre=String(i||'').startsWith('acc:')?T.accs.find(a=>a.id===i.slice(4)):null;if(pre)i='';
  const x=i?T.items.find(z=>z.id===i):null;if(i&&!x)return;
  I=x?{id:x.id,ver:x.ver,kind:x.kind,accs:x.accs.slice(),acats:(x.acats||[]).slice()}:{id:'',ver:0,kind:'exp',accs:pre?[pre.id]:[],acats:[]};
  mdl(x?'تعديل بند '+x.code:'بند موازنة جديد',fld('اسم البند (مثال: مصروفات السيارات)','name',x?x.name:pre?pre.name:'','text','full')+sel('النوع','kind',Object.entries(IK),I.kind)+fld('المجموعة (للتبويب في التقارير)','grp',x?x.grp:'')+fld('الكود (اختياري — يُولَّد تلقائيًا)','code',x?x.code:'')+(x?sel('الحالة','active',[['true','فعّال'],['false','موقوف']],x.active?'true':'false'):'')+fld('ملاحظات','note',x?x.note:'','ta','full')+`<div class="full itform" id="itl">${itLinks()}</div>`,
   ()=>{const o=rd();return mut('saveBudItem',{id:I.id,ver:I.ver,name:o.name,kind:I.kind,grp:o.grp,code:o.code,note:o.note,active:o.active!=='false',accs:I.accs,acats:I.acats},'تم حفظ البند')},'حفظ')};
A.itdel=async i=>{const x=((ST.items||{}).items||[]).find(z=>z.id===i);if(!x)return;if(!await ask('حذف البند «'+x.name+'»؟'))return;mut('delBudItem',{id:i},'تم الحذف')};
/* ---------- تصنيفات مصدر التبرع (شجرة) ---------- */
V.bg_dcat=()=>{const T=ld('cats'),ttl='تصنيفات مصدر التبرع';
  if(ST.err.cats)return head(ttl)+errBox('cats');
  if(!T)return head(ttl)+loadBox;
  const mg=isMgr()&&canV('c','bg_dcat');
  const rows=T.cats.map(c=>[esc(c.code),`<span style="padding-inline-start:${c.level*22}px">${c.level?'↳ ':''}<b>${esc(c.name)}</b></span>`,esc(c.dtype||'—'),c.don||'—',c.donors||'—',c.lines||'—',c.active?st('فعّال'):st('موقوف'),mg?btn('dcn','+'+c.id,'+ فرعي','o')+btn('dcn',c.id,'تعديل','o')+btn('dcdel',c.id,'حذف','r'):'']);
  return head(ttl,mg?'dcn':'','+ تصنيف رئيسي')
   +(!T.cats.length?`<div class="box">لا توجد تصنيفات. ${mg?'<button class="b g s" data-a="dcseed">إنشاء التصنيفات الافتراضية (الأفراد ← المتطوعون/التسويق/البازارات، الشركات، الجمعيات، ...)</button>':''}</div>`:'')
   +`<div class="box">${tbl(['الكود','التصنيف','التصنيف الافتراضي لنوع المتبرع','تبرعات','متبرعون','بنود موازنة','الحالة',''],rows)}</div>
   <p class="mu">شجرة تُحدِّد «مصدر» التبرع: مثال الأفراد ← (المتطوعون، التسويق، البازارات، ...) وأضف ما تشاء لاحقًا. يُختار التصنيف عند تسجيل التبرع، أو يؤخذ تلقائيًا من تصنيف المتبرع الافتراضي ثم من التصنيف المرتبط بنوعه. مستهدفات التبرعات في الموازنة تُبنى على هذه الشجرة: يُسنَد كل تبرع لأقرب تصنيف له بند مستهدف (هو أو أحد آبائه)، وتُجمَّع الفروع في الآباء بالتقارير. نقل تصنيف تحت أب آخر يغيّر إسناد تبرعاته في الموازنات (لا يغيّر سجل التبرعات).</p>`};
A.dcseed=()=>mut('seedDonCats',{},'تم إنشاء التصنيفات الافتراضية');
A.dcn=s=>{if(!isMgr())return;const T=ST.cats;if(!T){ST.after=()=>A.dcn(s);ld('cats');toast('جارٍ التحميل…');return}
  s=String(s||'');const child=s.startsWith('+'),x=!child&&s?T.cats.find(c=>c.id===s):null;if(s&&!child&&!x)return;
  const par=child?s.slice(1):(x?x.parent:'');
  const desc=new Set();if(x){let ch=true;desc.add(x.id);while(ch){ch=false;T.cats.forEach(c=>{if(c.parent&&desc.has(c.parent)&&!desc.has(c.id)){desc.add(c.id);ch=true}})}}
  const po=[['','— تصنيف رئيسي (بدون أب) —']].concat(T.cats.filter(c=>!desc.has(c.id)&&c.level<3).map(c=>[c.id,'\u00A0\u00A0'.repeat(c.level)+(c.level?'↳ ':'')+c.name]));
  mdl(x?'تعديل التصنيف '+x.code:child?'تصنيف فرعي جديد':'تصنيف رئيسي جديد',fld('اسم التصنيف (مثال: البازارات)','name',x?x.name:'','text','full')+sel('التصنيف الأب','parent',po,par)+sel('التصنيف الافتراضي لنوع المتبرع','dtype',[['','— لا شيء —']].concat(T.types.map(t=>[t,t])),x?x.dtype:'')+fld('الترتيب','sort',x?x.sort:'','number')+(x?sel('الحالة','active',[['true','فعّال'],['false','موقوف']],x.active?'true':'false'):'')+fld('ملاحظات','note',x?x.note:'','ta','full')
   +'<div class="full mu"><small>«التصنيف الافتراضي لنوع المتبرع»: التبرعات التي لا يُحدَّد لها تصنيف تُصنَّف تلقائيًا بتصنيف نوع متبرعها (فرد/شركة/جمعية ...). لكل نوع تصنيف واحد فعّال.</small></div>',
   ()=>{const o=rd();return mut('saveDonCat',{id:x?x.id:'',ver:x?x.ver:0,name:o.name,parent:o.parent,dtype:o.dtype,sort:o.sort,active:o.active!=='false',note:o.note},'تم حفظ التصنيف')},'حفظ')};
A.dcdel=async i=>{const x=((ST.cats||{}).cats||[]).find(z=>z.id===i);if(!x)return;if(!await ask('حذف التصنيف «'+x.name+'»؟'))return;mut('delDonCat',{id:i},'تم الحذف')};
/* ---------- تقارير الموازنة ---------- */
const MODES=[['an','حسب المشروع / الإدارة / البند / المديول'],['rep','الموازنة مقابل الفعلي'],['res','سجل المحجوز'],['mon','التوزيع الشهري'],['don','مستهدفات التبرعات حسب المصدر'],['sum','ملخص المشروعات']];
const rpRun=async()=>{const r=ST.rep;r.loading=1;r.err='';Object.keys(OWN.C).forEach(k=>{if(/^bud(Rep|Don|Sum|Res|An)$/.test(OWN.C[k].a))delete OWN.C[k]}); // المتابعة لنوع التقرير المعروض فقط
  try{const q={asOf:r.asOf||today(),proj:r.proj,doc:r.doc};
    r.R=await api(r.mode==='an'?'budAn':r.mode==='don'?'budDon':r.mode==='sum'?'budSum':r.mode==='res'?'budRes':'budRep',r.mode==='mon'?Object.assign(q,{months:true}):r.mode==='an'?Object.assign(q,{by:r.by,by2:r.by2,kind:r.kind,dept:r.dept}):q);r.R._mode=r.mode;r.R._asOf=q.asOf}
  catch(e){r.err=e.message;r.R=null}finally{r.loading=0;rr()}};
window.bgR=(k,v)=>{const r=ST.rep;r[k]=v;if(k==='proj')r.doc='';if(k==='by'&&r.by2===v)r.by2=v==='item'?'proj':'item';if(k==='kind')r.dept='';r.R=null;r.err='';rr()};
A.rpgo=()=>{ST.rep.R=null;ST.rep.err='';rr()};
A.bgrp=()=>{ST.docs=null;ST.rep.R=null;ST.rep.err='';rr()}; // تغيّرت البيانات أثناء عرض التقرير (قيد، تبرع، طلب شراء…)
const repTotals=R=>{const t=R.tot,rows=KORD.filter(k=>t[k].n||t[k].actAll||t[k].rev).map(k=>[`<b>${KS[k]}</b>`,f(t[k].rev),f(t[k].actAll),k==='exp'||k==='ast'?f(t[k].comAll):'—',neg(t[k].avail),pbar(t[k].pct,k)]);
  return rows.length?`<div class="box"><h3>الإجمالي${R.docs&&R.docs.length>1?' ('+R.docs.length+' موازنة)':''}</h3>${tbl(['النوع','الموازنة المعدّلة','الفعلي','المحجوز','المتاح / المتبقي','الاستهلاك'],rows)}${fundBox(R.fund,R.tot)}</div>`:''};
/* تحليل بأي معيار: صف لكل مشروع أو إدارة أو بند أو مديول، وتحته تفصيله بالمعيار الثاني */
const anBody=(R,print)=>{const dn=R.kind!=='spend',dp=R.by==='dept'&&!dn,N=Object.fromEntries(R.dims),z=v=>v?f(v):'<span class="mu">—</span>';
  if(!R.rows.length)return '<div class="box mu">لا توجد موازنات أو حركات بهذه الفلاتر في هذا التاريخ.</div>';
  const cols=dn?[N[R.by],R.kind==='don'?'المستهدف':'الموازنة','المحصَّل','المتبقي','الإنجاز']:[N[R.by],dp?'موازنة الإدارة':'الموازنة','الفعلي','طلبات شراء معتمدة','أوامر توريد','بضاعة بالمخزن','مساعدات معتمدة','المتبقي','الاستهلاك'].concat(dp?['منه على موازنات أخرى']:[]);
  const row=(x,l)=>{const b=t=>l?t:`<b>${t}</b>`,nm=l?`<span style="padding-inline-start:20px" class="mu">↳ ${esc(x.name)}</span>`:`<b>${esc(x.name)}</b>`,rv=x.hasRev?b(f(x.rev)):'<span class="mu">—</span>',av=x.hasRev?b(neg(x.avail)):'<span class="mu">—</span>';
    return dn?[nm,rv,b(z(x.act)),av,x.hasRev?pbar(x.pct,'don'):'—']:[nm,rv,b(z(x.act)),z(x.cpr),z(x.cpo),z(x.cst),z(x.cad),av,x.hasRev?pbar(x.pct,'exp'):'—'].concat(dp?[l||x.k?z(x.x):b(z(r2(R.rows.reduce((s,y)=>s+(y.x||0),0))))]:[])};
  const rows=R.rows.flatMap(x=>[row(x,0)].concat((x.sub||[]).filter(s=>s.rev||s.act||s.com||s.x).map(s=>row(s,1))));rows.push(row({...R.tot,name:'الإجمالي'},0));
  const top=R.rows.filter(x=>x.hasRev&&x.rev>0).slice(0,8);
  return `<div class="cards">${[[R.kind==='don'?'المستهدف':'الموازنة',R.tot.rev],[dn?'المحصَّل':'الفعلي',R.tot.act]].concat(dn?[]:[['محجوز بطلبات شراء معتمدة',R.tot.cpr],['باقي المحجوز',r2(R.tot.com-R.tot.cpr)]]).concat([['المتبقي',R.tot.avail||0]]).map(c=>`<div class="card"><small>${c[0]}</small><h2>${f(c[1])}</h2></div>`).join('')}</div>`
  +(!print&&top.length>1?CH.grid([[1,CH.box({t:'goal',title:dn?'المحصَّل مقابل المستهدف':'المستخدم من كل موازنة',sub:dn?'':'الفعلي والمحجوز معًا',x:top.map(x=>x.name),s:[{n:dn?'المحصَّل':'المستخدم',v:top.map(x=>r2(x.act+x.com))}],of:top.map(x=>x.rev)})]]):'')
  +`<div class="box"><h3>${dn?(R.kind==='don'?'التبرعات المحصّلة مقابل المستهدف':'الإيرادات الأخرى مقابل الموازنة'):'الموازنة والمستخدم منها'} حسب ${esc(N[R.by])}${R.by2?' ثم '+esc(N[R.by2]):''}</h3><div style="overflow-x:auto">${tbl(cols,rows)}</div>
   <p class="mu">${dn?'':'المتبقي = الموازنة − الفعلي − المحجوز. طلب الشراء يُخصم لحظة اعتماد المنفذ له، ثم ينتقل مبلغه بين الأعمدة حتى يصبح فعليًا دون أن يُحسب مرتين. '}«—» في عمود الموازنة: لا موازنة موضوعة على هذا المستوى${dp?'؛ وآخر عمود هو ما استخدمته الإدارة من موازنة مشروع أو من الإدارة العامة، ولا يُخصم من موازنتها':''}.${R.partial?' موازنة المشروع الرئيسي خارج نطاقك، فتظهر حركات فروعك فقط.':''}</p></div>`
  +(R.wait&&R.wait.length?`<div class="box"><h3>مسجّل في المديولات ولم يُخصم بعد <small class="mu">للعلم</small></h3>${tbl(['النوع','العدد','المبلغ'],R.wait.map(w=>[esc(w.name),w.n,f(w.amount)]))}<p class="mu">يُخصم من الموازنة عند اعتماده أو ترحيله أو تسويته.</p></div>`:'')};
const repBody=(R,print)=>{const as=R._asOf||today();if(R._mode==='an')return anBody(R,print);
  if(R._mode==='rep'||R._mode==='mon'){
    if(!R.docs.length)return '<div class="box mu">لا توجد موازنات معتمدة تغطي هذا التاريخ بهذه الفلاتر. اختر موازنة محددة أو غيّر التاريخ.</div>';
    return R.docs.map(ev=>{const d=ev.doc,tot=ev.tot;
      const mon=R._mode==='mon'&&ev.monthly?`<h4 style="margin:14px 0 6px;color:var(--p)">التوزيع الشهري (الموازنة × الفعلي)</h4><div style="overflow-x:auto">${tbl(['الشهر'].concat(KORD.filter(k=>tot[k].n).flatMap(k=>[KS[k]+' — موازنة',KS[k]+' — فعلي',KS[k]+' — تراكمي (فعلي − موازنة)'])),(()=>{const cum={};return ev.monthly.map(m=>[m.m].concat(KORD.filter(k=>tot[k].n).flatMap(k=>{cum[k]=r2((cum[k]||0)+m.act[k]-m.bud[k]);return [f(m.bud[k]),f(m.act[k]),neg(cum[k])]})))})())}</div>`:'';
      return `<div class="box"><h3>${esc(d.no)} — ${esc(d.name)} ${bd(d.st)} <small class="mu">${esc(d.projCode?d.projCode+' · '+d.projName:d.projName)} | ${esc(d.from)} ← ${esc(d.to)}</small>${badTx(ev)}</h3>${fundBox(ev.fund,tot)}${KORD.map(k=>secTbl(ev,k,d.id,as,print)).join('')}${subsT(ev)}${mon}</div>`}).join('')+(R.docs.length>1?repTotals(R):'')}
  if(R._mode==='res'){const c=(a,b)=>`<div class="card"><div class="mu">${a}</div><b>${f(b)}</b></div>`;
    if(!R.rows.length)return '<div class="box mu">لا توجد مبالغ محجوزة بهذه الفلاتر.</div>';
    const rows=R.rows.map(x=>[esc(x.srcN),`<b>${esc(x.no)}</b>`,esc(x.date),esc(x.proj),esc(dpl(x.dept))||'—',x.un?`<span style="color:var(--er)">خارج البنود: ${esc(x.line)}</span>`:esc(x.line),esc(x.text||'—'),f(x.amount),x.days?x.days+' يوم':'اليوم',x.st?st(x.st):'—',esc(x.by||'—')]);
    rows.push(['<b>الإجمالي</b>','','','','','','',`<b>${f(R.tot.all)}</b>`,'','','']);
    return `<div class="cards">${c('إجمالي المحجوز',R.tot.all)}${c('طلبات شراء معتمدة',R.tot.pr)}${c('أوامر توريد لم تُستلم',R.tot.po)}${c('مخزون لم يُصرف بعد',R.tot.stk)}${c('مساعدات لم تُصرف',R.tot.aid)}</div><div class="box"><h3>سجل المحجوز من الموازنة <small class="mu">الأقدم أولًا</small></h3><div style="overflow-x:auto">${tbl(['المصدر','المستند','التاريخ','المشروع','الإدارة','البند','البيان','المبلغ','محجوز منذ','الحالة','المُعِد'],rows)}</div>${R.more?`<p class="mu">و${R.more} سطر آخر؛ اختر موازنة محددة لعرضه.</p>`:''}</div>`}
  if(R._mode==='don'){
    const rows=R.rows.map(x=>[`<span style="padding-inline-start:${x.level*22}px">${x.level?'↳ ':''}<b>${esc(x.name)}</b></span>${x.hasLine?' <small class="mu">●</small>':''}`,f(x.tgt),f(x.act),neg(x.left),pbar(x.pct,'don'),x.hasLine?f(x.ownTgt)+' / '+f(x.ownAct):'—']);
    R.unb.forEach(u=>rows.push([`<span style="color:var(--er)">تبرعات غير مدرجة في مستهدف: ${esc(u.name)}</span>`,'—',f(u.act),'—','—','—']));
    rows.push([`<b>إجمالي التبرعات</b>`,`<b>${f(R.tot.tgt)}</b>`,`<b>${f(R.tot.actAll)}</b>`,`<b>${neg(r2(R.tot.tgt-R.tot.actAll))}</b>`,pbar(R.tot.pct,'don'),'']);
    return `<div class="box"><h3>مستهدفات التبرعات حسب تصنيف المصدر <small class="mu">(${R.docs.map(d=>esc(d.no)).join('، ')||'لا توجد موازنات'})</small></h3><div style="overflow-x:auto">${tbl(['التصنيف','المستهدف (شامل الفروع)','المحصَّل (شامل الفروع)','المتبقي','الإنجاز','البند المباشر: مستهدف / محصَّل'],rows)}</div><p class="mu"><small>● تصنيف له بند مستهدف مباشر. يُسنَد كل تبرع لأقرب تصنيف له بند (هو أو أحد آبائه)، وتُجمَّع الفروع في آبائها.</small></p></div>`}
  if(R._mode==='sum'){
    if(!R.rows.length)return '<div class="box mu">لا توجد موازنات معتمدة تغطي هذا التاريخ.</div>';
    const rows=R.rows.map(d=>[`<b>${esc(d.no)}</b><br><small class="mu">${esc(d.projCode?d.projCode+' · '+d.projName:d.projName)}</small>${badTx(d)}`,f(d.tot.don.rev),f(d.tot.don.actAll),pbar(d.tot.don.pct,'don'),f(d.tot.rev.rev),f(d.tot.rev.actAll),f(d.tot.exp.rev),f(d.tot.exp.actAll),f(d.tot.exp.comAll),pbar(d.tot.exp.pct,'exp'),f(d.tot.ast.rev),f(d.tot.ast.actAll),pbar(d.tot.ast.pct,'ast'),neg(d.fund.plan),neg(d.fund.act),print?'':btn('bdv',d.id,'عرض','o')]);
    const t=R.tot;rows.push([`<b>الإجمالي</b>`,`<b>${f(t.don.rev)}</b>`,`<b>${f(t.don.actAll)}</b>`,pbar(t.don.pct,'don'),`<b>${f(t.rev.rev)}</b>`,`<b>${f(t.rev.actAll)}</b>`,`<b>${f(t.exp.rev)}</b>`,`<b>${f(t.exp.actAll)}</b>`,`<b>${f(t.exp.comAll)}</b>`,pbar(t.exp.pct,'exp'),`<b>${f(t.ast.rev)}</b>`,`<b>${f(t.ast.actAll)}</b>`,pbar(t.ast.pct,'ast'),`<b>${neg(R.fund.plan)}</b>`,`<b>${neg(R.fund.act)}</b>`,'']);
    return `<div class="box"><h3>ملخص المشروعات والموازنات</h3><div style="overflow-x:auto">${tbl(['الموازنة / المشروع','تبرعات: مستهدف','محصَّل','%','إيرادات أخرى: مستهدف','محصَّل','مصروفات: موازنة','فعلي','محجوز','%','أصول: موازنة','فعلي','%','فائض مخطط','فائض فعلي',''],rows)}</div></div>`}
  return ''};
V.c_bvr=()=>{const T=ld('docs'),ttl='تقارير الموازنة',r=ST.rep;
  if(ST.err.docs)return head(ttl)+errBox('docs');
  if(!T)return head(ttl)+loadBox;
  if(!r.R&&!r.loading&&!r.err)rpRun();
  const docs=T.docs.filter(x=>['معتمد','مغلق'].includes(x.st)&&whoIs(x,r.proj));
  const pjs=whoL(T,{all:'كل الجهات',gen:1});
  const bar=`<div class="box"><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">${MODES.map(m=>`<button class="b s ${r.mode===m[0]?'g':'o'}" onclick="bgR('mode','${m[0]}')">${m[1]}</button>`).join('')}</div>
   <div class="db" style="grid-template-columns:repeat(auto-fit,minmax(190px,1fr))"><div><label>حتى تاريخ</label><input type="date" value="${esc(r.asOf)}" onchange="bgR('asOf',this.value)"></div>
   <div><label>الجهة</label><select onchange="bgR('proj',this.value)">${grpO(pjs,r.proj)}</select></div>
   <div><label>الموازنة</label><select onchange="bgR('doc',this.value)"><option value="">كل الموازنات السارية بالتاريخ</option>${docs.map(x=>`<option value="${esc(x.id)}"${r.doc===x.id?' selected':''}>${esc(x.no+' · '+x.name)}</option>`).join('')}</select></div>${r.mode==='an'?(()=>{const D0=[['proj','المشروع / الجهة'],['sub','المشروع الفرعي'],['dept','الإدارة'],['item','بند الموازنة'],['grp','مجموعة البنود'],['src','المديول المصدر'],['month','الشهر']],s=(k,l,o)=>`<div><label>${l}</label><select onchange="bgR('${k}',this.value)">${o.map(x=>`<option value="${esc(x[0])}"${x[0]===r[k]?' selected':''}>${esc(x[1])}</option>`).join('')}</select></div>`;return s('kind','البيان',[['spend','المصروفات والأصول'],['don','التبرعات المحصّلة'],['rev','إيرادات أخرى ومنح']])+s('by','التقرير حسب',D0)+s('by2','ثم حسب',[['','— بلا تفصيل —']].concat(D0.filter(x=>x[0]!==r.by)))+((T.depts||[]).length>1&&r.kind==='spend'?s('dept','الإدارة صاحبة الطلب',[['','كل الإدارات']].concat(T.depts.map(x=>[x.code,x.name]))):'')})():''}</div>
   <div style="margin-top:8px"><button class="b g" data-a="rpgo">تحديث التقرير</button> ${r.R?`<button class="b o" data-a="rppr">طباعة</button> <button class="b o" data-a="rpxl">Excel</button>`:''}</div></div>`;
  return head(ttl,'',' ')+bar+(r.loading?loadBox:r.err?`<div class="box" style="color:var(--er)">${esc(r.err)}</div>`:r.R?`<div id="bgrp">${repBody(r.R,false)}</div>`:'')+`<p class="mu">الفعلي من القيود المرحّلة والتبرعات المعتمدة. المحجوز معتمد ولم يُصرف بعد: طلبات شراء، أوامر توريد، بضاعة في المخزن، مساعدات. المتاح = الموازنة − الفعلي − المحجوز.</p>`};
A.rppr=()=>{const R=ST.rep.R;if(R)docOut(repBody(R,true),'تقرير الموازنة — '+(MODES.find(m=>m[0]===R._mode)||[])[1])};
A.rpxl=()=>{const R=ST.rep.R;if(R)docOut(repBody(R,true),'تقرير الموازنة — '+(MODES.find(m=>m[0]===R._mode)||[])[1],1)};
/* ---------- رقابة الموازنة والإعدادات ---------- */
V.c_bct=()=>{const c=(D.bud||{}).cfg||{ctl:'off',tol:0,unb:'warn',basis:'approved'},ttl='رقابة الموازنة',mg=isMgr()&&canV('c','c_bct');
  return head(ttl)+onBar((D.bud||{}).on,c)+`<div class="box" id="bcf"><div class="db">
   ${sel('الموازنة','mode',[['off','معطّلة: كل المديولات بشكلها المعتاد دون مقارنة'],['warn','مفعّلة مع تنبيه: تُقارن كل العمليات بها، والتجاوز يمر مع تحذير وإشعار'],['block','مفعّلة مع منع: تُقارن كل العمليات بها، والتجاوز يُرفض']],c.ctl,'full')}
   ${sel('حساب غير مدرج في أي بند بالموازنة','unb',[['allow','يُسمح دون تنبيه'],['warn','تنبيه'],['block','منع (في وضع المنع)']],c.unb)}
   ${fld('نسبة السماح فوق البند والإجمالي %','tol',c.tol,'number')}
   ${sel('أساس احتساب التبرعات المحصَّلة','basis',[['approved','التبرعات المعتمدة (افتراضي)'],['collected','المحصَّلة فعلًا فقط (استبعاد بانتظار تأكيد الحسابات)']],c.basis,'full')}
   ${mg?`<div class="full"><button class="b g" data-a="bcs">حفظ الإعدادات</button></div>`:''}</div></div>
   <div class="box"><h3>الدورة عند تفعيل الموازنة</h3><ol style="line-height:1.9;margin:0;padding-inline-start:20px"><li><b>الطالب</b> يطلب صنفًا مخزنيًا أو بند موازنة أو «أخرى»، ويرى المتاح في المشروع قبل الطلب وبعده.</li>
   <li><b>المصرح</b> يراجع البنود ويصححها، إن كانت خطوته مفعّلة في سلسلة الاعتماد.</li>
   <li><b>المنفذ</b> يوجّه كل سطر: مخزني أو مصروف أو أصل ثابت، ويحدد بنده وحسابه، ويعتمد. عندها يُحجز المبلغ من البند. يمكنه استبعاد سطر واعتماد الباقي، وتعديل التوجيه قبل التنفيذ.</li>
   <li><b>التنفيذ</b> بأمر توريد (لكل الأسطر أو بعضها)، أو صرف مباشر للمصروفات من «الموردون والسداد». وما لن يُنفَّذ يُقفل فيعود مبلغه للبند.</li></ol>
   <h3 style="margin-top:14px">ما الذي يُقارن؟</h3><p style="line-height:1.9;margin:0">طلبات الشراء، أوامر التوريد، الاستلام، صرف المخازن، الإنتاج، فواتير الموردين، القيود، العهد، المرتبات، المساعدات، والأصول. المقارنة للمشروع الذي له موازنة معتمدة سارية في تاريخ العملية، وتحوّل المحجوز إلى فعلي لا يُعد تجاوزًا.</p></div>
   ${mg?`<div class="box"><h3>أدوات</h3><p class="mu">إن كانت لديك موازنات في النظام القديم (بند إجمالي وبنود حسابات) فتُرحَّل تلقائيًا عند الإعداد، ويمكنك تشغيل الترحيل يدويًا هنا (آمن للتكرار).</p><button class="b o" data-a="bcm">ترحيل الموازنات القديمة</button></div>`:''}`};
A.bcs=()=>{if(!isMgr())return;const o=rd('#bcf');run('saveBudCfg',{mode:o.mode,unb:o.unb,tol:+o.tol||0,basis:o.basis},'تم حفظ الإعدادات').then(()=>{ST.dash=null;rr()})};
A.bcm=async()=>{if(!isMgr()||!await ask('ترحيل الموازنات القديمة إلى مديول الموازنة الجديد؟'))return;const j=await mut('budMigrate',{});if(j)toast(j.docs?'رُحِّلت '+j.docs+' موازنة ('+j.lines+' بند)':'لا توجد موازنات قديمة للترحيل')};
})();
