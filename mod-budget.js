/* =====================================================================
   مديول الموازنة (مستقل): موازنات المشروعات للتبرعات والمصروفات والأصول والإيرادات الأخرى
   ← لوحة تحكم + موازنات (إعداد/اعتماد/نسخ/إقفال) + مناقلات وتعديلات + تقارير (مقابل الفعلي/تصنيفات التبرعات/ملخص المشروعات/شهري)
   ← بنود موازنة مكوّدة (بند واحد يجمع عدة حسابات) + شجرة تصنيفات مصدر التبرع + رقابة على الاعتماد.
   الواجهة تعرض فقط؛ كل الأرقام والقواعد والصلاحيات في الخادم (Budget.gs).
   ===================================================================== */
(()=>{
MODS.bud={title:'الموازنة',has:()=>D.user.mods&&D.user.mods.bud,nav:()=>[['bg_dash','لوحة التحكم'],['c_bud','الموازنات'],['bg_rev','المناقلات والتعديلات'],['c_bvr','تقارير الموازنة'],['bg_item','بنود الموازنة'],['bg_dcat','تصنيفات مصدر التبرع'],['c_bct','رقابة الموازنة']].concat(NAVX.bud)};
const VIEWS=['bg_dash','c_bud','bg_rev','c_bvr','bg_item','bg_dcat','c_bct'];
const KEYS={docs:'budList',revs:'budRevs',items:'budItems',cats:'donCats',dash:'budDash',form:'budForm'};
const ST={docs:null,revs:null,items:null,cats:null,dash:null,form:null,loading:{},err:{},after:null,q:'',st:'',pj:'',rq:'',rst:'',cur:null,
  rep:{mode:'rep',asOf:today(),proj:'',doc:'',months:false,R:null,loading:0,err:''}};
const role=()=>D.user.role==='admin'?'admin':D.user.bud;
const isMgr=()=>['admin','manager'].includes(role());
const canW=k=>['admin','manager','officer'].includes(role())&&canV('c',k||view);
const me=()=>D.user.username;
const rr=()=>{if(VIEWS.includes(view))render()};
const ld=(k,force)=>{if(force){ST[k]=null;delete ST.err[k]}
  if(!ST[k]&&!ST.loading[k]&&!ST.err[k]){ST.loading[k]=1;api(KEYS[k]).then(j=>{ST[k]=j;ST.loading[k]=0;rr();const af=ST.after;ST.after=null;if(af)af()}).catch(e=>{ST.loading[k]=0;ST.err[k]=e.message;ST.after=null;rr()})}
  return ST[k]};
const inval=()=>{['docs','revs','items','cats','dash','form'].forEach(k=>ST[k]=null);ST.err={};ST.rep.R=null};
const mut=async(a,d,msg)=>{inval();const j=await run(a,d,msg);inval();rr();return j};
A.bgre=k=>{ld(k,true);rr()};
const errBox=k=>`<div class="box" style="color:var(--er)">${esc(ST.err[k])} <button class="b s" data-a="bgre" data-i="${k}">إعادة المحاولة</button></div>`;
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
const accLine=l=>l.kind==='don'?(l.dk==='cash'?'نقدي فقط':l.dk==='inkind'?'عيني فقط':'نقدي وعيني'):l.rest?'<span class="mu">باقي الحسابات</span>':(l.acats&&l.acats.length?esc(l.acats.map(c=>c==='__none'?'(بدون فئة)':c).join('، ')):esc((l.accNames||[]).join('، '))||'—');
/* ---------- جدول بنود نوع واحد (عرض/تقرير) ---------- */
const secTbl=(ev,k,docId,asOf,print)=>{
  const ls=ev.lines.filter(l=>l.kind===k),t=ev.tot[k],unb=ev.unbItems.filter(x=>x.kind===k);
  if(!ls.length&&!unb.length)return '';
  const dr=(l)=>print?'':btn('bddr',docId+'|'+l.id+'|'+asOf,'تفصيل','o');
  const heads=['البند','الربط','الموازنة الأصلية','تعديلات','المعدّلة','الفعلي'].concat(k==='exp'||k==='ast'?['ارتباطات','المتاح']:['المتبقي للمستهدف']).concat([k==='don'||k==='rev'?'الإنجاز':'الاستهلاك','الموازنة حتى تاريخه','الانحراف (+ أفضل)','']);
  const rows=ls.map(l=>[`<b>${esc(l.name)}</b>${l.itemCode?` <small class="mu">${esc(l.itemCode)}</small>`:''}`,accLine(l),f(l.amount),l.adj?neg(l.adj):'—',f(l.rev),f(l.act)].concat(k==='exp'||k==='ast'?[l.com?f(l.com):'—',neg(l.avail)]:[neg(r2(l.rev-l.act))]).concat([pbar(l.pct,k),f(l.b2d),neg(l.v2d),dr(l)]));
  unb.forEach(x=>rows.push([`<span style="color:var(--er)">غير مدرج: ${esc(x.label)}</span>`,'<small class="mu">خارج بنود الموازنة</small>','—','—','—',f(x.act)].concat(k==='exp'||k==='ast'?[x.com?f(x.com):'—','—']:['—']).concat(['—','—','—',print?'':btn('bddr',docId+'|~|'+k+'|'+x.key+'|'+asOf,'تفصيل','o')])));
  const B=x=>x===''?'':'<b>'+x+'</b>';
  rows.push([B('إجمالي '+KS[k]),'',B(f(t.amount)),B(t.adj?neg(t.adj):'—'),B(f(t.rev)),B(f(t.actAll))].concat(k==='exp'||k==='ast'?[B(f(t.comAll)),B(neg(t.avail))]:[B(neg(r2(t.rev-t.actAll)))]).concat([pbar(t.pct,k),B(f(t.b2d)),B(neg(t.v2d)),'']));
  return `<h4 style="margin:14px 0 6px;color:var(--p)">${KN[k]}</h4><div style="overflow-x:auto">${tbl(heads,rows)}</div>`;
};
const fundBox=(fund,tot)=>{const g=(a,b)=>`<div class="card"><div class="mu">${a}</div><b>${b}</b></div>`;
  return `<div class="cards">${g('إجمالي التمويل المخطط (تبرعات + إيرادات)',f(r2(tot.don.rev+tot.rev.rev)))}${g('إجمالي الإنفاق المخطط (مصروفات + أصول)',f(r2(tot.exp.rev+tot.ast.rev)))}${g('الفائض / العجز المخطط',neg(fund.plan))}${g('الفائض / العجز الفعلي حتى التاريخ',neg(fund.act))}${g('نسبة تغطية التمويل للإنفاق',pc(fund.cover))}</div>`};
/* ---------- لوحة التحكم ---------- */
V.bg_dash=()=>{const T=ld('dash'),ttl='لوحة الموازنة';
  if(ST.err.dash)return head(ttl)+errBox('dash');
  if(!T)return head(ttl)+loadBox;
  const t=T.tot,card=(a,b,s,c)=>`<div class="card"${c?` style="border-inline-start-color:${c}"`:''}><div class="mu">${a}</div><b style="font-size:20px">${b}</b>${s?`<div><small class="mu">${s}</small></div>`:''}</div>`;
  const cards=[card('مستهدف التبرعات',f(t.don.rev),'محصَّل '+f(t.don.actAll)+' — '+pc(t.don.pct),'#1e7a46'),
    card('موازنة المصروفات',f(t.exp.rev),'فعلي '+f(t.exp.actAll)+' + ارتباطات '+f(t.exp.comAll)+' — '+pc(t.exp.pct),t.exp.pct>100?'#b3261e':'#1d5fa8'),
    card('موازنة الأصول',f(t.ast.rev),'فعلي '+f(t.ast.actAll)+' + ارتباطات '+f(t.ast.comAll)+' — '+pc(t.ast.pct),'#7a4f9a'),
    card('إيرادات أخرى ومنح',f(t.rev.rev),'محصَّل '+f(t.rev.actAll)+' — '+pc(t.rev.pct),'#00838f'),
    card('بنود تجاوزت الحد',T.nOver,T.nNear+' بند وصل 80% فأكثر',T.nOver?'#b3261e':'#1e7a46'),
    card('بانتظار الاعتماد',T.pendDocs+' موازنة / '+T.pendRevs+' مناقلة وتعديل',isMgr()?`<a href="#" data-a="go" data-i="c_bud">افتح الموازنات</a>`:'','#c77a00')];
  const rows=T.docs.map(d=>[`<b>${esc(d.no)}</b><br><small class="mu">${esc(d.name)}</small>`,esc(d.proj?d.proj+' · '+d.projName:d.projName),`${esc(d.from)}<br>${esc(d.to)}<br>${pbar(d.time,'inc')}`,
    f(d.tot.don.rev),f(d.tot.don.actAll),pbar(d.tot.don.pct,'don'),f(d.tot.exp.rev),f(d.tot.exp.actAll+d.tot.exp.comAll),pbar(d.tot.exp.pct,'exp'),f(d.tot.ast.rev),f(d.tot.ast.actAll+d.tot.ast.comAll),pbar(d.tot.ast.pct,'ast'),neg(d.fund.plan),neg(d.fund.act),btn('bdv',d.id,'عرض','o')]);
  const al=T.alerts.map(a=>[esc(a.proj),esc(a.line)+(a.kind==='ast'?' <small class="mu">(أصول)</small>':''),a.rev?f(a.rev):'—',f(a.used),a.pct>=999?'<b style="color:var(--er)">بلا موازنة</b>':pbar(a.pct,'exp'),btn('bdv',a.doc,'الموازنة','o')]);
  const cr=T.topCats.map(x=>[`<b>${esc(x.name)}</b>`,f(x.tgt),f(x.act),pbar(x.pct,'don')]);
  return head(ttl,'',' ',`<button class="b o" data-a="bgre" data-i="dash">تحديث</button>`)+`<p class="mu">الأرقام للموازنات المعتمدة السارية بتاريخ ${esc(T.today)}. «الفعلي» من القيود المرحّلة وسجل التبرعات المعتمدة، و«الارتباطات» أوامر التوريد المعتمدة غير المستلمة.</p>`
   +`<div class="cards">${cards.join('')}</div>`
   +CH.grid([[1,T.docs.some(d=>d.tot.exp.rev>0)?CH.box({t:'goal',title:'استهلاك موازنة المصروفات',sub:'الفعلي والارتباطات، والعلامة = ما مضى من المدة',x:T.docs.slice(0,8).map(d=>d.projName||d.name),s:[{n:'المستهلك',v:T.docs.slice(0,8).map(d=>d.tot.exp.actAll+d.tot.exp.comAll)}],of:T.docs.slice(0,8).map(d=>d.tot.exp.rev),at:T.docs.slice(0,8).map(d=>d.time),act:['bdv',T.docs.slice(0,8).map(d=>d.id)]}):''],[1,T.docs.some(d=>d.tot.don.rev>0)?CH.box({t:'goal',up:1,title:'تحقيق مستهدف التبرعات',sub:'المحصَّل من المستهدف، والعلامة = ما مضى من المدة',x:T.docs.slice(0,8).map(d=>d.projName||d.name),s:[{n:'المحصَّل',v:T.docs.slice(0,8).map(d=>d.tot.don.actAll)}],of:T.docs.slice(0,8).map(d=>d.tot.don.rev),at:T.docs.slice(0,8).map(d=>d.time),act:['bdv',T.docs.slice(0,8).map(d=>d.id)]}):''],[1,T.topCats.length?CH.box({t:'goal',up:1,title:'مستهدفات التبرعات حسب المصدر',x:T.topCats.slice(0,8).map(x=>x.name),s:[{n:'المحصَّل',v:T.topCats.slice(0,8).map(x=>x.act)}],of:T.topCats.slice(0,8).map(x=>x.tgt)}):'']])
   +(T.docs.length?`<div class="box"><h3>الموازنات السارية</h3>${tbl(['الموازنة','المشروع','الفترة / مرور الوقت','تبرعات مستهدفة','محصَّل','%','مصروفات موازنة','فعلي + ارتباط','%','أصول موازنة','فعلي + ارتباط','%','فائض مخطط','فائض فعلي',''],rows)}</div>`:`<div class="box">لا توجد موازنة معتمدة سارية اليوم. ${canW('c_bud')?'<button class="b g s" data-a="go" data-i="c_bud">أنشئ موازنة من «الموازنات»</button>':''}</div>`)
   +(al.length?`<div class="box"><h3>تنبيهات الاستهلاك (80% فأكثر)</h3>${tbl(['المشروع','البند','الموازنة','المستهلك (فعلي + ارتباط)','الاستهلاك',''],al)}</div>`:'')
   +(cr.length?`<div class="box"><h3>مستهدفات التبرعات حسب المصدر (إجمالي الفروع)</h3>${tbl(['التصنيف','المستهدف','المحصَّل','الإنجاز'],cr)}</div>`:'')};
/* ---------- الموازنات: القائمة ---------- */
V.c_bud=()=>{const T=ld('docs'),ttl='الموازنات';
  if(ST.err.docs)return head(ttl)+errBox('docs');
  if(!T)return head(ttl)+loadBox;
  const q=ST.q.trim(),L=T.docs.filter(x=>(!ST.st||x.st===ST.st)&&(!ST.pj||(ST.pj==='GEN'?!x.proj:(x.root||x.proj)===ST.pj))&&(!q||nz(x.no+' '+x.name+' '+x.projCode+' '+x.projName).includes(nz(q))));
  const acts=x=>{let b=btn('bdv',x.id,'عرض','o');const own=x.by===me()||isMgr();
    if(canW('c_bud')&&['مسودة','مرفوض'].includes(x.st)&&own)b+=btn('bde',x.id,'تعديل','o');
    if(canW('c_bud')&&x.st==='مسودة'&&own&&x.n)b+=btn('bdsub',x.id,'إرسال للاعتماد','g');
    if(x.st==='مسودة'&&wfOk('BUD',x.id,isMgr()&&canV('a','c_bud')&&(x.by!==me()||D.user.role==='admin')))b+=btn('bdap',x.id,'اعتماد','g')+btn('bdrj',x.id,'رفض','r');
    if(canW('c_bud'))b+=btn('bdcp',x.id,'نسخ','o');
    if(canW('bg_rev')&&x.st==='معتمد')b+=btn('rvn',x.id,'مناقلة/تعديل','o');
    if(isMgr()&&canV('a','c_bud')&&x.st==='معتمد')b+=btn('bdcl',x.id,'إقفال','o');
    if(isMgr()&&canV('a','c_bud')&&x.st==='مغلق')b+=btn('bdro',x.id,'إعادة فتح','o');
    if(isMgr()&&canV('d','c_bud')&&['معتمد','مغلق'].includes(x.st))b+=btn('bdcx',x.id,'إلغاء','r');
    if(canW('c_bud')&&['مسودة','مرفوض'].includes(x.st)&&own)b+=btn('bddel',x.id,'حذف','r');
    return b};
  const rows=L.map(x=>[`<b>${esc(x.no)}</b>`,esc(x.name),esc(x.projCode?x.projCode+' · '+x.projName:x.projName),esc(x.from)+'<br>'+esc(x.to),f(x.tot.don),f(x.tot.exp),f(x.tot.ast),x.pct?pbar(x.pct.exp,'exp'):'—',bd(x.st)+(x.pendRev?`<br><small class="mu">${x.pendRev} مناقلة/تعديل معلّق</small>`:'')+(x.st==='مرفوض'&&x.reason?`<br><small class="mu">${esc(x.reason)}</small>`:''),acts(x)]);
  const pjs=[['','كل المشروعات'],['GEN','الإدارة العامة / دون مشروع']].concat(T.projects.map(p=>[p.id,p.code+' · '+p.name]));
  return head(ttl,canW('c_bud')?'bde':'','+ موازنة جديدة',`<select onchange="bgF('st',this.value)"><option value="">كل الحالات</option>${['مسودة','معتمد','مغلق','مرفوض','ملغي'].map(s=>`<option${ST.st===s?' selected':''}>${s}</option>`).join('')}</select><select onchange="bgF('pj',this.value)">${pjs.map(p=>`<option value="${esc(p[0])}"${ST.pj===p[0]?' selected':''}>${esc(p[1])}</option>`).join('')}</select>`)
   +`<div class="box">${tbl(['الرقم','الموازنة','المشروع','الفترة','تبرعات','مصروفات','أصول','استهلاك المصروفات','الحالة',''],rows)}</div>`
   +`<p class="mu">الدورة: إعداد مسودة ← إرسال للاعتماد ← اعتماد (حسب سلسلة الاعتماد إن فُعِّلت) ← مناقلات وتعديلات معتمدة ← إقفال. الموازنة المعتمدة لا تُعدَّل مباشرة حفاظًا على الأصل؛ والمبالغ المعروضة هنا هي المعدّلة (الأصل ± التعديلات). لا يعتمد المُعِدّ موازنته بنفسه.</p>`};
window.bgF=(k,v)=>{ST[k]=v;rr()};
/* ---------- الموازنة: العرض التفصيلي ---------- */
// توزيع الفعلي على فروع المشروع الرئيسي
const subsT=ev=>ev.subs&&ev.subs.length?`<h4 style="margin:14px 0 6px;color:var(--p)">الفعلي حسب المشروعات الفرعية</h4><div style="overflow-x:auto">${tbl(['المشروع','تبرعات','إيرادات أخرى','مصروفات','أصول','ارتباطات'],ev.subs.map(s=>[esc(s.code+' · '+s.name)+(s.alone?'<br><small class="mu">له موازنة مستقلة، وحركته خلال فترتها محسوبة فيها</small>':''),f(s.don),f(s.rev),f(s.exp),f(s.ast),f(s.com)]))}</div>`:'';
const docHtml=(j,print)=>{const d=j.doc,ev=j.ev;const as=(ST.cur&&ST.cur.asOf)||today();
  const head1=`<div class="db">${kv('الموازنة',d.no+' — '+d.name)}${kv('المشروع',d.projCode?d.projCode+' · '+d.projName:d.projName)}${kv('الفترة',d.from+' ← '+d.to)}<div><label>الحالة</label><div>${bd(d.st)}</div></div>${kv('أعدّها',d.byName)}${kv('اعتمدها/آخر إجراء',d.actBy?d.actBy+(d.apAt?' — '+String(d.apAt).slice(0,10):''):'—')}${d.reason?kv('السبب',d.reason):''}${d.note?`<div class="full"><label>ملاحظات</label><div>${esc(d.note)}</div></div>`:''}</div>`;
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
// تفصيل بند: الحركات والمستندات التي كوّنت الفعلي والارتباطات
A.bddr=async s=>{const p=String(s).split('|');try{toast('جارٍ التحميل…');
  const q=p[1]==='~'?{doc:p[0],unb:p[3],kind:p[2],asOf:p[4]}:{doc:p[0],line:p[1],asOf:p[2]};const j=await api('budDrill',q);
  const src={je:'قيد',asset:'أصل',don:'تبرع',po:'أمر توريد'};
  const t=r=>{const pj=r.some(x=>x.proj);return tbl(['التاريخ','المرجع','البيان','الحساب / التصنيف'].concat(pj?['المشروع']:[],['المبلغ']),r.map(x=>[esc(x.date),esc(x.no||''),esc(x.text||''),esc(x.who||'')].concat(pj?[esc(x.proj||'—')]:[],[f(x.amount)])))};
  mdl('تفصيل: '+j.line.name,`<div class="full"><div class="cards"><div class="card"><div class="mu">المعدّلة</div><b>${j.line.rev==null?'—':f(j.line.rev)}</b></div><div class="card"><div class="mu">الفعلي حتى ${esc(j.asOf)}</div><b>${f(j.total)}</b></div><div class="card"><div class="mu">الارتباطات</div><b>${f(j.comTotal)}</b></div></div>
   <h4>الحركات الفعلية (${j.rows.length}${j.more?' من '+(j.rows.length+j.more):''})</h4><div style="overflow-x:auto">${t(j.rows)}</div>${j.com.length?`<h4>الارتباطات (أوامر توريد معتمدة غير مستلمة ومصروفات معتمدة غير مصروفة)</h4><div style="overflow-x:auto">${t(j.com)}</div>`:''}</div>`,null)}catch(e){toast(e.message,1)}};
/* ---------- الموازنة: إجراءات الدورة ---------- */
const dfind=i=>((ST.docs||{}).docs||[]).find(x=>x.id===i);
A.bdsub=async i=>{const x=dfind(i);if(!x)return;if(!await ask('إرسال الموازنة '+x.no+' للاعتماد؟ سيُنبَّه المعتمدون.'))return;mut('submitBudget',{id:i},'أُرسلت للاعتماد')};
A.bdap=async i=>{const x=dfind(i);if(!x)return;if(!await ask('اعتماد الموازنة '+x.no+'؟\nبعد الاعتماد لا تُعدَّل مباشرة؛ التغيير يكون بمناقلات وتعديلات معتمدة، وتبدأ الرقابة (إن كانت مفعّلة) على أساسها.'))return;mut('approveBudget',{id:i,ver:x.ver},'تم اعتماد الموازنة')};
A.bdrj=i=>{const x=dfind(i);if(!x)return;mdl('رفض الموازنة '+x.no,fld('سبب الرفض','reason','','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب سبب الرفض',1);return false}return mut('rejectBudget',{id:i,ver:x.ver,reason:r},'تم الرفض')},'رفض')};
A.bdcl=async i=>{const x=dfind(i);if(!x)return;if(!await ask('إقفال الموازنة '+x.no+'؟ تتوقف الرقابة عليها وتبقى للتقارير (يمكن إعادة فتحها).'))return;mut('closeBudget',{id:i,ver:x.ver},'تم الإقفال')};
A.bdro=i=>{const x=dfind(i);if(!x)return;mut('reopenBudget',{id:i,ver:x.ver},'أُعيد فتح الموازنة')};
A.bdcx=i=>{const x=dfind(i);if(!x)return;mdl('إلغاء الموازنة '+x.no,fld('سبب الإلغاء','reason','','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب سبب الإلغاء',1);return false}return mut('cancelBudget',{id:i,ver:x.ver,reason:r},'تم الإلغاء')},'إلغاء الموازنة')};
A.bddel=async i=>{const x=dfind(i);if(!x)return;if(!await ask('حذف مسودة الموازنة '+x.no+' نهائيًا؟'))return;mut('delBudDoc',{id:i},'تم الحذف')};
A.bdcp=i=>{const x=dfind(i);if(!x)return;const r=fyRange(x.to>today()?x.to:today()),nx=(()=>{const d=new Date(x.to+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10)})();
  const per=fyRange(nx);
  mdl('نسخ الموازنة '+x.no,fld('اسم الموازنة الجديدة','name',x.name+' (نسخة)','text','full')+sel('المشروع','proj',[['GEN','الإدارة العامة / دون مشروع']].concat(((ST.docs||{}).projects||[]).map(p=>[p.id,p.code+' · '+p.name])),x.root||x.proj||'GEN')+fld('نسبة الزيادة / النقص على المبالغ %','pct',0,'number')+fld('من','from',per[0],'date')+fld('إلى','to',per[1],'date')
   +'<div class="full mu">تُنسخ كل البنود (بمبالغها المعدّلة) كمسودة جديدة. ضع نسبة موجبة للزيادة وسالبة للنقص.</div>',
   ()=>{const o=rd();if(!o.name.trim()){toast('اكتب اسم الموازنة',1);return false}return mut('copyBudDoc',{id:i,name:o.name,proj:o.proj,pct:+o.pct||0,from:o.from,to:o.to},'تم النسخ كمسودة — راجعها واعتمدها')},'نسخ')};
/* ---------- محرر الموازنة (إعداد/تعديل مسودة) ---------- */
let E=null;
const FM=()=>ST.form||{cats:[],items:[],accs:[],assetCats:[],linked:false};
const monthsOf=(a,b)=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(a||'')||!/^\d{4}-\d{2}-\d{2}$/.test(b||'')||b<a)return [];const o=[];let y=+a.slice(0,4),m=+a.slice(5,7);const ty=+b.slice(0,4),tm=+b.slice(5,7);while((y<ty||(y===ty&&m<=tm))&&o.length<61){o.push(y+'-'+('0'+m).slice(-2));m++;if(m>12){m=1;y++}}return o};
const mkLine=(kind,o)=>Object.assign({id:'',kind,item:'',name:'',accs:[],acats:[],cat:'',dk:'all',rest:false,amount:'',dist:'even',ph:[],note:''},o||{});
const accById=id=>FM().accs.find(a=>a.id===id);
const accLbl=id=>{const a=accById(id);return a?a.code+' '+a.name:'؟'};
const phSum=l=>r2((l.ph||[]).reduce((s,x)=>s+(+x||0),0));
const amt=l=>l.dist==='manual'?phSum(l):(+l.amount||0);
const claimedA=(i,k)=>{const s=new Set();E.lines.forEach((l,j)=>{if(j!==i&&l.kind===k&&!l.rest)l.accs.forEach(a=>s.add(a))});return s};
const claimedC=i=>{const s=new Set();E.lines.forEach((l,j)=>{if(j!==i&&l.kind==='ast'&&!l.rest)l.acats.forEach(a=>s.add(a))});return s};
const chip=(txt,call)=>`<span class="st" style="margin:1px;display:inline-block">${esc(txt)} <a style="cursor:pointer;color:var(--er)" onclick="${call}">×</a></span>`;
const optH=(L,v)=>L.map(o=>`<option value="${esc(o[0])}"${o[0]===v?' selected':''}>${esc(o[1])}</option>`).join('');
const catList=cur=>{const L=[['','— اختر تصنيف مصدر التبرع —']].concat(FM().cats.map(c=>[c.id,'\u00A0\u00A0'.repeat(c.level)+(c.level?'↳ ':'')+c.name]));if(cur&&!FM().cats.some(c=>c.id===cur))L.push([cur,'(تصنيف موقوف)']);return L};
const linkCell=(l,i)=>{const k=l.kind,byCat=k==='ast'&&E.astBy==='cat';
  const rest=`<label style="font-weight:400;display:block"><input type="checkbox"${l.rest?' checked':''} onchange="bdI(${i},'rest',this.checked);bdRe()"> ${byCat?'باقي الفئات':'باقي الحسابات'}</label>`;
  if(l.rest)return rest+`<small class="mu">${byCat?'كل فئات الأصول غير المدرجة في بنود أخرى':'كل حسابات هذا النوع غير المدرجة في بنود أخرى بهذه الموازنة'}</small>`;
  if(byCat){const cl=claimedC(i),op=[['__none','(بدون فئة)']].concat(FM().assetCats.map(c=>[c,c])).filter(o=>!l.acats.includes(o[0])&&!cl.has(o[0]));
    return l.acats.map((c,j)=>chip(c==='__none'?'(بدون فئة)':c,`bdAcR(${i},${j})`)).join('')+`<div><select onchange="bdAc(${i},this.value);this.value=''"><option value="">+ فئة أصول</option>${op.map(o=>`<option value="${esc(o[0])}">${esc(o[1])}</option>`).join('')}</select> <input placeholder="فئة أخرى ثم Enter" style="width:130px" onkeydown="if(event.key==='Enter'){event.preventDefault();bdAc(${i},this.value)}"></div>`+rest}
  const cl=claimedA(i,k),op=FM().accs.filter(a=>(k==='exp'?a.type==='expense':k==='rev'?a.type==='revenue':a.type==='asset')&&a.active&&!l.accs.includes(a.id)&&!cl.has(a.id));
  return l.accs.map((id,j)=>chip(accLbl(id),`bdAccR(${i},${j})`)).join('')+`<div><select onchange="bdAcc(${i},this.value);this.value=''"><option value="">+ ربط حساب</option>${op.map(a=>`<option value="${esc(a.id)}">${esc(a.code+' '+a.name)}</option>`).join('')}</select></div>`+rest};
const lineRow=(l,i)=>{const k=l.kind,man=l.dist==='manual',months=monthsOf(E.from,E.to);let c1,c2;
  if(k==='don'){c1=`<select onchange="bdI(${i},'cat',this.value)">${optH(catList(l.cat),l.cat)}</select>`;c2=`<select onchange="bdI(${i},'dk',this.value)">${optH([['all','نقدي وعيني'],['cash','نقدي فقط'],['inkind','عيني فقط']],l.dk)}</select>`}
  else{const its=FM().items.filter(x=>x.kind===k);c1=`<input placeholder="اسم البند (مثال: مصروفات السيارات)" value="${esc(l.name)}" oninput="bdI(${i},'name',this.value)" style="min-width:200px">`+(its.length?`<div><select onchange="bdItem(${i},this.value)"><option value="">— من دليل البنود المكوّدة —</option>${its.map(x=>`<option value="${esc(x.id)}"${x.id===l.item?' selected':''}>${esc(x.code+' · '+x.name)}</option>`).join('')}</select></div>`:'');c2=linkCell(l,i)}
  const dc=E.amend?'':`<td><select onchange="bdDist(${i},this.value)">${optH([['even','متساوٍ'],['manual','يدوي شهري']],l.dist)}</select></td>`;
  const row=`<tr><td>${c1}</td><td>${c2}</td><td><input type="number" step="0.01" min="0" id="bda${i}" value="${man?phSum(l):esc(l.amount)}"${man?' disabled':''} oninput="bdI(${i},'amount',this.value)" style="width:120px"></td>${dc}<td><button type="button" class="b s r" onclick="bdD(${i})">حذف</button></td></tr>`;
  const grid=man&&!E.amend?`<tr><td colspan="5"><div style="display:flex;flex-wrap:wrap;gap:6px;align-items:end">${months.map((m,j)=>`<label style="font-size:11px">${m}<input type="number" step="0.01" min="0" style="width:92px;display:block" value="${esc((l.ph||[])[j]||0)}" oninput="bdPh(${i},${j},this.value)"></label>`).join('')}<button type="button" class="b s o" onclick="bdEven(${i})">توزيع الإجمالي بالتساوي</button> <b id="bdp${i}">المجموع: ${f(phSum(l))}</b></div></td></tr>`:'';
  return row+grid};
const edLines=()=>KORD.map(k=>{const ix=E.lines.map((l,i)=>i).filter(i=>E.lines[i].kind===k);
  const hd=E.amend?['البند الجديد','الربط','مبلغ الإضافة','']:['البند','الربط','المبلغ المخطط','التوزيع على الأشهر',''];
  return `<div style="margin:10px 0"><div style="display:flex;gap:8px;align-items:center"><h4 style="margin:0;color:var(--p);flex:1">${KN[k]}</h4><button type="button" class="b s g" onclick="bdAdd('${k}')">${k==='don'?'+ تصنيف تبرعات':'+ بند'}</button></div>`
   +(ix.length?`<div style="overflow-x:auto"><table><thead><tr>${hd.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${ix.map(i=>lineRow(E.lines[i],i)).join('')}</tbody></table></div>`:`<small class="mu">${k==='don'?'حدّد مستهدف التبرعات لكل مصدر (الأفراد، الشركات، الجمعيات ... وتفريعاتها مثل المتطوعين والبازارات).':k==='exp'?'أنشئ بند مصروف واربطه بحساب أو أكثر (مثال: «مصروفات السيارات» = وقود + إصلاح).':k==='ast'?'خطّط لمشتريات الأصول الثابتة (بالحسابات أو بفئات سجل الأصول).':'اختياري: منح أو إيرادات غير التبرعات.'}</small>`)+'</div>'}).join('');
const bdTotHtml=()=>{const t={don:0,rev:0,exp:0,ast:0};E.lines.forEach(l=>{t[l.kind]+=amt(l)});return `<div class="cards" style="margin:8px 0 0">${KORD.map(k=>`<div class="card"><div class="mu">${KS[k]}</div><b>${f(t[k])}</b></div>`).join('')}<div class="card"><div class="mu">الفائض / العجز المخطط</div><b>${neg(r2(t.don+t.rev-t.exp-t.ast))}</b></div></div>`};
window.bdTot=()=>{const e=$('#bdt');if(e)e.innerHTML=bdTotHtml()};
window.bdRe=()=>{const e=$('#bdl');if(e)e.innerHTML=edLines();bdTot()};
window.bdAdd=k=>{E.lines.push(mkLine(k));bdRe()};
window.bdD=i=>{E.lines.splice(i,1);bdRe()};
window.bdI=(i,fl,v)=>{const l=E.lines[i];if(!l)return;l[fl]=v;if(fl==='amount')bdTot();if(fl==='cat'){const c=FM().cats.find(z=>z.id===v);l.name=c?(c.path||c.name):''}};
window.bdItem=(i,id)=>{const l=E.lines[i],it=FM().items.find(x=>x.id===id);if(!l)return;l.item=id||'';if(it){l.name=it.name;l.accs=it.accs.slice();l.acats=(it.acats||[]).slice();l.rest=false}bdRe()};
window.bdAcc=(i,id)=>{if(!id)return;const l=E.lines[i];if(l&&!l.accs.includes(id)){l.accs.push(id);bdRe()}};
window.bdAccR=(i,j)=>{E.lines[i].accs.splice(j,1);bdRe()};
window.bdAc=(i,c)=>{c=String(c||'').trim();if(!c)return;const l=E.lines[i];if(l&&!l.acats.includes(c)){l.acats.push(c);bdRe()}};
window.bdAcR=(i,j)=>{E.lines[i].acats.splice(j,1);bdRe()};
const evenSplit=(total,n)=>{const o=[];let rem=r2(total);for(let j=0;j<n;j++){const v=j===n-1?rem:r2(total/n);o.push(v);rem=r2(rem-v)}return o};
window.bdDist=(i,v)=>{const l=E.lines[i],n=monthsOf(E.from,E.to).length;if(v==='manual'){l.ph=evenSplit(+l.amount||0,n);l.dist='manual'}else{l.amount=phSum(l);l.dist='even'}bdRe()};
window.bdPh=(i,j,v)=>{const l=E.lines[i];l.ph[j]=+v||0;const e=$('#bdp'+i);if(e)e.textContent='المجموع: '+f(phSum(l));const a=$('#bda'+i);if(a)a.value=phSum(l);bdTot()};
window.bdEven=i=>{const l=E.lines[i];l.ph=evenSplit(phSum(l),monthsOf(E.from,E.to).length);bdRe()};
window.bdPer=()=>{const n=monthsOf(E.from,E.to).length;E.lines.forEach(l=>{if(l.dist==='manual'&&(l.ph||[]).length!==n)l.ph=evenSplit(phSum(l),n)});bdRe()};
dlg.addEventListener('change',e=>{if(!E||E.amend||!$('#m .bdform'))return;const n=e.target&&e.target.name;if(n==='from'||n==='to'||n==='astBy'||n==='proj'){E[n]=e.target.value;if(n!=='proj')bdPer()}});
const payLines=()=>E.lines.map(l=>({id:l.id,kind:l.kind,item:l.item,name:l.name,accs:l.accs,acats:l.acats,cat:l.cat,dk:l.dk,rest:!!l.rest,amount:amt(l),dist:l.dist,ph:l.dist==='manual'?l.ph.map(x=>+x||0):[],note:l.note}));
A.bde=async i=>{if(!canW('c_bud'))return;try{
  const F=ST.form||(ST.form=await api('budForm')),L=ST.docs||(ST.docs=await api('budList'));
  if(i){const j=await api('budDoc',{id:i}),x=j.doc;E={id:x.id,ver:x.ver,name:x.name,proj:x.proj||'GEN',from:x.from,to:x.to,astBy:x.astBy,note:x.note||'',amend:0,
    lines:j.ev.lines.map(l=>mkLine(l.kind,{id:l.id,item:l.item,name:l.name,accs:l.accs.slice(),acats:(l.acats||[]).slice(),cat:l.cat,dk:l.dk,rest:l.rest,amount:l.amount,dist:l.dist,ph:(l.ph||[]).slice(),note:l.note}))}}
  else{const r=fyRange(today());E={id:'',ver:0,name:'',proj:'',from:r[0],to:r[1],astBy:'cat',note:'',amend:0,lines:[]}}
  const pj=[['','— اختر المشروع —']].concat(L.canGen?[['GEN','الإدارة العامة / دون مشروع']]:[]).concat(L.projects.map(p=>[p.id,p.code+' · '+p.name]));
  mdl(E.id?'تعديل الموازنة':'موازنة جديدة',fld('اسم الموازنة (مثال: موازنة مشروع ... 2027)','name',E.name,'text','full')+sel('المشروع الرئيسي (تشمل الموازنة كل فروعه)','proj',pj,E.proj)+sel('ربط بنود الأصول','astBy',[['cat','بفئات سجل الأصول الثابتة (موصى به)'],['acc','بحسابات الأصول (من القيود المحاسبية)']],E.astBy)+fld('بداية الفترة','from',E.from,'date')+fld('نهاية الفترة','to',E.to,'date')+fld('ملاحظات','note',E.note,'ta','full')
   +`<div class="full bdform" id="bdl">${edLines()}</div><div class="full" id="bdt">${bdTotHtml()}</div>`
   +`<div class="full mu"><small>• «باقي الحسابات» بند يجمع تلقائيًا كل حسابات نوعه غير المدرجة في بنود أخرى. • الفعلي يُحسب من القيود المرحّلة على المشروع، والتبرعات من سجل التبرعات المعتمدة بحسب «تصنيف مصدر التبرع»: يُسنَد كل تبرع إلى أقرب تصنيف له بند (هو أو أحد آبائه). • الحساب الواحد لا يظهر في بندين بنفس الموازنة.</small></div>`,
   async()=>{const h=rd();return mut('saveBudDoc',{id:E.id,ver:E.ver,name:h.name,proj:h.proj,from:h.from,to:h.to,astBy:h.astBy,note:h.note,lines:payLines()},'تم حفظ الموازنة كمسودة — أرسلها للاعتماد')},'حفظ المسودة')}catch(e){toast(e.message,1)}};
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
  return head(ttl,'','',`<select onchange="bgF('rst',this.value)"><option value="">كل الحالات</option>${['مسودة','معتمد','مرفوض','ملغي'].map(s=>`<option${ST.rst===s?' selected':''}>${s}</option>`).join('')}</select>${nb}`)
   +`<div class="box">${tbl(['الرقم','الموازنة','النوع','التاريخ','السبب','البنود (التغيير)','الحالة',''],rows)}</div>
   <p class="mu"><b>المناقلة</b> تنقل مبلغًا بين بنود من نفس النوع (المجموع صفر) دون تغيير إجمالي الموازنة. <b>التعديل</b> يزيد أو ينقص بنودًا أو يضيف بندًا جديدًا. لا تتغير الأرقام إلا بعد الاعتماد، وتُحفظ الموازنة الأصلية للمقارنة. لا يُخفَّض بند مصروف/أصل عن المستهلك والمرتبط فيه.</p>`};
A.rvv=i=>{const x=rfind(i);if(!x)return;mdl(x.kind+' موازنة '+x.no,`<div class="db">${kv('الموازنة',x.docNo+' — '+x.docName)}${kv('النوع',x.kind)}${kv('التاريخ',x.date)}<div><label>الحالة</label><div>${bd(x.st)}</div></div>${kv('أعدّه',x.byName)}${kv('آخر إجراء',x.actBy||'—')}<div class="full"><label>السبب</label><div>${esc(x.reason)}</div></div>${x.rjReason?`<div class="full"><label>سبب الرفض/الإلغاء</label><div>${esc(x.rjReason)}</div></div>`:''}</div>`
   +`<div class="full">${tbl(['البند','التغيير'],x.lines.map(l=>[esc(l.name)+(l.nw?' <small class="mu">(بند جديد)</small>':''),neg(l.delta)]))}</div>`+(typeof attBox==='function'?attBox('BREV',x.id):''),null);if(typeof attInit==='function')attInit()};
A.rvsub=async i=>{const x=rfind(i);if(!x)return;if(!await ask('إرسال '+x.kind+' '+x.no+' للاعتماد؟'))return;mut('submitBudRev',{id:i},'أُرسل للاعتماد')};
A.rvap=async i=>{const x=rfind(i);if(!x)return;if(!await ask('اعتماد '+x.kind+' '+x.no+'؟ تتغير أرقام الموازنة فور الاعتماد.'))return;mut('approveBudRev',{id:i,ver:x.ver},'تم الاعتماد وتحديث الموازنة')};
A.rvrj=i=>{const x=rfind(i);if(!x)return;mdl('رفض '+x.kind+' '+x.no,fld('سبب الرفض','reason','','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب سبب الرفض',1);return false}return mut('rejectBudRev',{id:i,ver:x.ver,reason:r},'تم الرفض')},'رفض')};
A.rvcx=i=>{const x=rfind(i);if(!x)return;mdl('إلغاء '+x.kind+' معتمد '+x.no,'<div class="full mu">سيُعكس أثره على الموازنة إن كان ذلك ممكنًا (لا يقل بند عن المستهلك والمرتبط).</div>'+fld('سبب الإلغاء','reason','','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب سبب الإلغاء',1);return false}return mut('cancelBudRev',{id:i,ver:x.ver,reason:r},'تم الإلغاء وعُكس الأثر')},'إلغاء')};
A.rvdel=async i=>{const x=rfind(i);if(!x)return;if(!await ask('حذف '+x.kind+' '+x.no+'؟'))return;mut('delBudRev',{id:i},'تم الحذف')};
let R=null;
const lineOpts=(d,kindFilter)=>[['','— اختر البند —']].concat((d?d.lines:[]).filter(l=>!kindFilter||l.kind===kindFilter).map(l=>[l.id,'['+KS[l.kind]+'] '+l.name+' — المعدّلة '+f(l.rev)+(l.kind==='exp'||l.kind==='ast'?' | المتاح '+f(l.avail):'')]));
const rvDyn=()=>{const T=ST.revs,d=T.docs.find(x=>x.id===R.doc);if(!d)return '<div class="mu">اختر الموازنة أولًا.</div>';
  if(R.kind==='مناقلة')return sel('من بند (يُخفَض)','from',lineOpts(d),R.from)+sel('إلى بند (يُزاد — من نفس النوع)','to',lineOpts(d),R.to)+fld('مبلغ المناقلة','amount',R.amt,'number')+'<div class="full mu"><small>يُنقل المبلغ من البند الأول إلى الثاني. لا يتجاوز المتاح في البند المنقول منه (الموازنة − الفعلي − الارتباطات).</small></div>';
  return `<div class="full"><b>تغيير بنود قائمة</b> <button type="button" class="b s g" onclick="rvAddRow()">+ بند</button>${R.rows.length?`<table><thead><tr><th>البند</th><th>التغيير (+ زيادة / − نقص)</th><th></th></tr></thead><tbody>${R.rows.map((r,i)=>`<tr><td><select onchange="rvRow(${i},'line',this.value)">${optH(lineOpts(d),r.line)}</select></td><td><input type="number" step="0.01" value="${esc(r.delta)}" oninput="rvRow(${i},'delta',this.value)" style="width:130px"></td><td><button type="button" class="b s r" onclick="rvDelRow(${i})">حذف</button></td></tr>`).join('')}</tbody></table>`:''}</div>`
   +`<div class="full"><b>بنود جديدة تُضاف للموازنة</b><div class="bdform" id="bdl">${edLines()}</div></div>`};
window.rvRe=()=>{const e=$('#rvd');if(e)e.innerHTML=rvDyn()};
window.rvAddRow=()=>{R.rows.push({line:'',delta:''});rvRe()};
window.rvDelRow=i=>{R.rows.splice(i,1);rvRe()};
window.rvRow=(i,fl,v)=>{R.rows[i][fl]=v};
dlg.addEventListener('change',e=>{if(!R||!$('#m .rvform'))return;const n=e.target&&e.target.name;if(n==='doc'){R.doc=e.target.value;const d=ST.revs.docs.find(x=>x.id===R.doc);E={amend:1,lines:[],astBy:d?d.astBy:'acc',from:d?d.from:'',to:d?d.to:''};R.rows=[];R.from=R.to='';rvRe()}else if(n==='from'||n==='to'||n==='amount'){R[n==='amount'?'amt':n]=e.target.value}});
A.rvn=async s=>{if(!canW('bg_rev'))return;s=String(s||'');
  if(s&&!/^[TA]:/.test(s)){mdl('مناقلة أو تعديل؟','<div class="full"><button class="b g" data-a="rvn" data-i="T:'+esc(s)+'">مناقلة بين بنود</button> <button class="b g" data-a="rvn" data-i="A:'+esc(s)+'">تعديل (زيادة / نقص / بند جديد)</button></div>',null);return}
  const kind=s.startsWith('T:')?'مناقلة':'تعديل',doc=s.slice(2);
  try{const T=ST.revs||(ST.revs=await api('budRevs'));ST.form=ST.form||T.form;
    if(!T.docs.length){toast('لا توجد موازنة معتمدة لإجراء مناقلة أو تعديل عليها',1);return}
    R={id:'',ver:0,kind,doc,date:today(),reason:'',from:'',to:'',amt:'',rows:[]};const d0=T.docs.find(x=>x.id===doc);E={amend:1,lines:[],astBy:d0?d0.astBy:'acc',from:d0?d0.from:'',to:d0?d0.to:''};rvOpen(T)}catch(e){toast(e.message,1)}};
A.rve=async i=>{const x=rfind(i);if(!x||!canW('bg_rev'))return;try{const T=ST.revs||(ST.revs=await api('budRevs'));ST.form=ST.form||T.form;
  R={id:x.id,ver:x.ver,kind:x.kind,doc:x.doc,date:x.date,reason:x.reason,from:'',to:'',amt:'',rows:[]};const d=T.docs.find(z=>z.id===x.doc);E={amend:1,lines:[],astBy:d?d.astBy:'acc',from:d?d.from:'',to:d?d.to:''};
  if(x.kind==='مناقلة'){const a=x.lines.find(l=>l.delta<0),b=x.lines.find(l=>l.delta>0);R.from=a?a.line:'';R.to=b?b.line:'';R.amt=a?Math.abs(a.delta):''}
  else x.lines.forEach(l=>{if(l.nw)E.lines.push(mkLine(l.nw.kind,{item:l.nw.item,name:l.nw.name,accs:(l.nw.accs||[]).slice(),acats:(l.nw.acats||[]).slice(),cat:l.nw.cat,dk:l.nw.dk,rest:!!l.nw.rest,amount:l.delta,note:l.nw.note}));else R.rows.push({line:l.line,delta:l.delta})});
  rvOpen(T)}catch(e){toast(e.message,1)}};
const rvOpen=T=>{mdl((R.id?'تعديل ':'')+R.kind+(R.id?'':' جديدة'),sel('الموازنة (المعتمدة)','doc',[['','— اختر —']].concat(T.docs.map(x=>[x.id,x.no+' · '+(x.projCode||'عام')+' · '+x.name])),R.doc)+fld('التاريخ','date',R.date,'date')+fld('السبب (إلزامي)','reason',R.reason,'ta','full')+`<div class="full rvform" id="rvd" style="display:contents">${rvDyn()}</div>`,
  async()=>{const h=rd();let lines;
    if(R.kind==='مناقلة'){const a=+h.amount;if(!h.from||!h.to||!(a>0)){toast('اختر البندين وأدخل مبلغًا أكبر من صفر',1);return false}lines=[{line:h.from,delta:-a},{line:h.to,delta:a}]}
    else{lines=R.rows.filter(r=>r.line&&+r.delta).map(r=>({line:r.line,delta:+r.delta})).concat(E.lines.map(l=>({line:'',delta:+l.amount||0,nw:{kind:l.kind,item:l.item,name:l.name,accs:l.accs,acats:l.acats,cat:l.cat,dk:l.dk,rest:!!l.rest,note:l.note}})))}
    return mut('saveBudRev',{id:R.id,ver:R.ver,doc:h.doc,kind:R.kind,date:h.date,reason:h.reason,lines},'تم الحفظ كمسودة — أرسلها للاعتماد')},'حفظ')};
/* ---------- بنود الموازنة المكوّدة (بند واحد يجمع عدة حسابات) ---------- */
const IK={exp:'مصروفات',ast:'أصول',rev:'إيرادات أخرى ومنح'};
V.bg_item=()=>{const T=ld('items'),ttl='بنود الموازنة';
  if(ST.err.items)return head(ttl)+errBox('items');
  if(!T)return head(ttl)+loadBox;
  const rows=T.items.map(x=>[esc(x.code),`<b>${esc(x.name)}</b>`,IK[x.kind],esc(x.grp||'—'),esc((x.kind==='ast'&&x.acats.length?x.acats.join('، '):x.accNames.join('، '))||'—'),x.used?x.used+' بند':'—',x.active?st('فعّال'):st('موقوف'),isMgr()&&canV('c','bg_item')?btn('itn',x.id,'تعديل','o')+btn('itdel',x.id,'حذف','r'):'']);
  return head(ttl,isMgr()&&canV('c','bg_item')?'itn':'','+ بند جديد')+`<div class="box">${tbl(['الكود','البند','النوع','المجموعة','الحسابات / الفئات المرتبطة','مستخدم في','الحالة',''],rows)}</div>
   <p class="mu">دليل البنود لتكويد بنود الموازنة وإعادة استخدامها في موازنات مشروعات مختلفة. مثال: بند «مصروفات السيارات» يربط حسابَي «وقود السيارات» و«إصلاح السيارات»، فيظهر في تقرير الموازنة المخطط والفعلي لهذا البند مجمّعًا. عند إضافة البند لموازنة تُنسخ حساباته للبند (ويمكن تعديلها هناك)، فلا يغيّر تعديل الدليل موازنة معتمدة. بنود التبرعات لا تُكوَّد هنا بل تُبنى على «تصنيفات مصدر التبرع».</p>`};
let I=null;
const accLb2=id=>{const a=((ST.items||{}).accs||[]).find(z=>z.id===id);return a?a.code+' '+a.name:'؟'};
const itLinks=()=>{const k=I.kind,T=ST.items,op=T.accs.filter(a=>(k==='exp'?a.type==='expense':k==='rev'?a.type==='revenue':a.type==='asset')&&a.active&&!I.accs.includes(a.id));
  let h=`<label>الحسابات المرتبطة بالبند (يمكن ربط أكثر من حساب)</label><div>${I.accs.map((id,j)=>chip(accLb2(id),`itAccR(${j})`)).join('')||'<small class="mu">لم يُربط حساب بعد</small>'}</div><select onchange="itAcc(this.value);this.value=''"><option value="">+ ربط حساب</option>${op.map(a=>`<option value="${esc(a.id)}">${esc(a.code+' '+a.name)}</option>`).join('')}</select>`;
  if(k==='ast')h+=`<div style="margin-top:8px"><label>أو فئات الأصول (من سجل الأصول الثابتة) — تُستخدم عند اختيار «بفئات سجل الأصول» في الموازنة</label><div>${I.acats.map((c,j)=>chip(c,`itAcR(${j})`)).join('')}</div><input placeholder="اكتب الفئة ثم Enter" onkeydown="if(event.key==='Enter'){event.preventDefault();itAc(this.value);this.value=''}"></div>`;
  return h};
window.itRe=()=>{const e=$('#itl');if(e)e.innerHTML=itLinks()};
window.itAcc=id=>{if(id&&!I.accs.includes(id)){I.accs.push(id);itRe()}};
window.itAccR=j=>{I.accs.splice(j,1);itRe()};
window.itAc=c=>{c=String(c||'').trim();if(c&&!I.acats.includes(c)){I.acats.push(c);itRe()}};
window.itAcR=j=>{I.acats.splice(j,1);itRe()};
dlg.addEventListener('change',e=>{if(!I||!$('#m .itform'))return;if(e.target&&e.target.name==='kind'){I.kind=e.target.value;I.accs=[];I.acats=[];itRe()}});
A.itn=i=>{if(!isMgr())return;const T=ST.items;if(!T){ST.after=()=>A.itn(i);ld('items');toast('جارٍ التحميل…');return}
  const x=i?T.items.find(z=>z.id===i):null;if(i&&!x)return;
  I=x?{id:x.id,ver:x.ver,kind:x.kind,accs:x.accs.slice(),acats:(x.acats||[]).slice()}:{id:'',ver:0,kind:'exp',accs:[],acats:[]};
  mdl(x?'تعديل بند '+x.code:'بند موازنة جديد',fld('اسم البند (مثال: مصروفات السيارات)','name',x?x.name:'','text','full')+sel('النوع','kind',Object.entries(IK),I.kind)+fld('المجموعة (للتبويب في التقارير)','grp',x?x.grp:'')+fld('الكود (اختياري — يُولَّد تلقائيًا)','code',x?x.code:'')+(x?sel('الحالة','active',[['true','فعّال'],['false','موقوف']],x.active?'true':'false'):'')+fld('ملاحظات','note',x?x.note:'','ta','full')+`<div class="full itform" id="itl">${itLinks()}</div>`,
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
const MODES=[['rep','الموازنة مقابل الفعلي'],['mon','التوزيع الشهري'],['don','مستهدفات التبرعات حسب المصدر'],['sum','ملخص المشروعات']];
const rpRun=async()=>{const r=ST.rep;r.loading=1;r.err='';
  try{const q={asOf:r.asOf||today(),proj:r.proj,doc:r.doc};
    r.R=await api(r.mode==='don'?'budDon':r.mode==='sum'?'budSum':'budRep',r.mode==='mon'?Object.assign(q,{months:true}):q);r.R._mode=r.mode;r.R._asOf=q.asOf}
  catch(e){r.err=e.message;r.R=null}finally{r.loading=0;rr()}};
window.bgR=(k,v)=>{const r=ST.rep;r[k]=v;if(k==='proj')r.doc='';r.R=null;r.err='';rr()};
A.rpgo=()=>{ST.rep.R=null;ST.rep.err='';rr()};
const repTotals=R=>{const t=R.tot,rows=KORD.filter(k=>t[k].n||t[k].actAll||t[k].rev).map(k=>[`<b>${KS[k]}</b>`,f(t[k].rev),f(t[k].actAll),k==='exp'||k==='ast'?f(t[k].comAll):'—',neg(t[k].avail),pbar(t[k].pct,k)]);
  return rows.length?`<div class="box"><h3>الإجمالي${R.docs&&R.docs.length>1?' ('+R.docs.length+' موازنة)':''}</h3>${tbl(['النوع','الموازنة المعدّلة','الفعلي','الارتباطات','المتاح / المتبقي','الاستهلاك'],rows)}${fundBox(R.fund,R.tot)}</div>`:''};
const repBody=(R,print)=>{const as=R._asOf||today();
  if(R._mode==='rep'||R._mode==='mon'){
    if(!R.docs.length)return '<div class="box mu">لا توجد موازنات معتمدة تغطي هذا التاريخ بهذه الفلاتر. اختر موازنة محددة أو غيّر التاريخ.</div>';
    return R.docs.map(ev=>{const d=ev.doc,tot=ev.tot;
      const mon=R._mode==='mon'&&ev.monthly?`<h4 style="margin:14px 0 6px;color:var(--p)">التوزيع الشهري (الموازنة × الفعلي)</h4><div style="overflow-x:auto">${tbl(['الشهر'].concat(KORD.filter(k=>tot[k].n).flatMap(k=>[KS[k]+' — موازنة',KS[k]+' — فعلي',KS[k]+' — تراكمي (فعلي − موازنة)'])),(()=>{const cum={};return ev.monthly.map(m=>[m.m].concat(KORD.filter(k=>tot[k].n).flatMap(k=>{cum[k]=r2((cum[k]||0)+m.act[k]-m.bud[k]);return [f(m.bud[k]),f(m.act[k]),neg(cum[k])]})))})())}</div>`:'';
      return `<div class="box"><h3>${esc(d.no)} — ${esc(d.name)} ${bd(d.st)} <small class="mu">${esc(d.projCode?d.projCode+' · '+d.projName:d.projName)} | ${esc(d.from)} ← ${esc(d.to)}</small></h3>${fundBox(ev.fund,tot)}${KORD.map(k=>secTbl(ev,k,d.id,as,print)).join('')}${subsT(ev)}${mon}</div>`}).join('')+(R.docs.length>1?repTotals(R):'')}
  if(R._mode==='don'){
    const rows=R.rows.map(x=>[`<span style="padding-inline-start:${x.level*22}px">${x.level?'↳ ':''}<b>${esc(x.name)}</b></span>${x.hasLine?' <small class="mu">●</small>':''}`,f(x.tgt),f(x.act),neg(x.left),pbar(x.pct,'don'),x.hasLine?f(x.ownTgt)+' / '+f(x.ownAct):'—']);
    R.unb.forEach(u=>rows.push([`<span style="color:var(--er)">تبرعات غير مدرجة في مستهدف: ${esc(u.name)}</span>`,'—',f(u.act),'—','—','—']));
    rows.push([`<b>إجمالي التبرعات</b>`,`<b>${f(R.tot.tgt)}</b>`,`<b>${f(R.tot.actAll)}</b>`,`<b>${neg(r2(R.tot.tgt-R.tot.actAll))}</b>`,pbar(R.tot.pct,'don'),'']);
    return `<div class="box"><h3>مستهدفات التبرعات حسب تصنيف المصدر <small class="mu">(${R.docs.map(d=>esc(d.no)).join('، ')||'لا توجد موازنات'})</small></h3><div style="overflow-x:auto">${tbl(['التصنيف','المستهدف (شامل الفروع)','المحصَّل (شامل الفروع)','المتبقي','الإنجاز','البند المباشر: مستهدف / محصَّل'],rows)}</div><p class="mu"><small>● تصنيف له بند مستهدف مباشر. يُسنَد كل تبرع لأقرب تصنيف له بند (هو أو أحد آبائه)، وتُجمَّع الفروع في آبائها.</small></p></div>`}
  if(R._mode==='sum'){
    if(!R.rows.length)return '<div class="box mu">لا توجد موازنات معتمدة تغطي هذا التاريخ.</div>';
    const rows=R.rows.map(d=>[`<b>${esc(d.no)}</b><br><small class="mu">${esc(d.projCode?d.projCode+' · '+d.projName:d.projName)}</small>`,f(d.tot.don.rev),f(d.tot.don.actAll),pbar(d.tot.don.pct,'don'),f(d.tot.rev.rev),f(d.tot.rev.actAll),f(d.tot.exp.rev),f(d.tot.exp.actAll),f(d.tot.exp.comAll),pbar(d.tot.exp.pct,'exp'),f(d.tot.ast.rev),f(d.tot.ast.actAll),pbar(d.tot.ast.pct,'ast'),neg(d.fund.plan),neg(d.fund.act),print?'':btn('bdv',d.id,'عرض','o')]);
    const t=R.tot;rows.push([`<b>الإجمالي</b>`,`<b>${f(t.don.rev)}</b>`,`<b>${f(t.don.actAll)}</b>`,pbar(t.don.pct,'don'),`<b>${f(t.rev.rev)}</b>`,`<b>${f(t.rev.actAll)}</b>`,`<b>${f(t.exp.rev)}</b>`,`<b>${f(t.exp.actAll)}</b>`,`<b>${f(t.exp.comAll)}</b>`,pbar(t.exp.pct,'exp'),`<b>${f(t.ast.rev)}</b>`,`<b>${f(t.ast.actAll)}</b>`,pbar(t.ast.pct,'ast'),`<b>${neg(R.fund.plan)}</b>`,`<b>${neg(R.fund.act)}</b>`,'']);
    return `<div class="box"><h3>ملخص المشروعات والموازنات</h3><div style="overflow-x:auto">${tbl(['الموازنة / المشروع','تبرعات: مستهدف','محصَّل','%','إيرادات أخرى: مستهدف','محصَّل','مصروفات: موازنة','فعلي','ارتباطات','%','أصول: موازنة','فعلي','%','فائض مخطط','فائض فعلي',''],rows)}</div></div>`}
  return ''};
V.c_bvr=()=>{const T=ld('docs'),ttl='تقارير الموازنة',r=ST.rep;
  if(ST.err.docs)return head(ttl)+errBox('docs');
  if(!T)return head(ttl)+loadBox;
  if(!r.R&&!r.loading&&!r.err)rpRun();
  const docs=T.docs.filter(x=>['معتمد','مغلق'].includes(x.st)&&(!r.proj||(r.proj==='GEN'?!x.proj:(x.root||x.proj)===r.proj)));
  const pjs=[['','كل المشروعات'],['GEN','الإدارة العامة / دون مشروع']].concat(T.projects.map(p=>[p.id,p.code+' · '+p.name]));
  const bar=`<div class="box"><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">${MODES.map(m=>`<button class="b s ${r.mode===m[0]?'g':'o'}" onclick="bgR('mode','${m[0]}')">${m[1]}</button>`).join('')}</div>
   <div class="db" style="grid-template-columns:repeat(auto-fit,minmax(190px,1fr))"><div><label>حتى تاريخ</label><input type="date" value="${esc(r.asOf)}" onchange="bgR('asOf',this.value)"></div>
   <div><label>المشروع</label><select onchange="bgR('proj',this.value)">${pjs.map(p=>`<option value="${esc(p[0])}"${r.proj===p[0]?' selected':''}>${esc(p[1])}</option>`).join('')}</select></div>
   <div><label>الموازنة</label><select onchange="bgR('doc',this.value)"><option value="">كل الموازنات السارية بالتاريخ</option>${docs.map(x=>`<option value="${esc(x.id)}"${r.doc===x.id?' selected':''}>${esc(x.no+' · '+x.name)}</option>`).join('')}</select></div></div>
   <div style="margin-top:8px"><button class="b g" data-a="rpgo">تحديث التقرير</button> ${r.R?`<button class="b o" data-a="rppr">طباعة</button> <button class="b o" data-a="rpxl">Excel</button>`:''}</div></div>`;
  return head(ttl,'',' ')+bar+(r.loading?loadBox:r.err?`<div class="box" style="color:var(--er)">${esc(r.err)}</div>`:r.R?`<div id="bgrp">${repBody(r.R,false)}</div>`:'')+`<p class="mu">«الفعلي»: المصروفات والأصول والإيرادات الأخرى من القيود المرحّلة على المشروع في فترة الموازنة، والتبرعات من سجل التبرعات المعتمدة بحسب تصنيف المصدر. «الارتباطات»: أوامر التوريد المعتمدة غير المستلمة. «الموازنة حتى تاريخه» تُحسب بالتوزيع الشهري للبند. زر «تفصيل» يعرض الحركات والمستندات خلف كل رقم.</p>`};
A.rppr=()=>{const R=ST.rep.R;if(R)docOut(repBody(R,true),'تقرير الموازنة — '+(MODES.find(m=>m[0]===R._mode)||[])[1])};
A.rpxl=()=>{const R=ST.rep.R;if(R)docOut(repBody(R,true),'تقرير الموازنة — '+(MODES.find(m=>m[0]===R._mode)||[])[1],1)};
/* ---------- رقابة الموازنة والإعدادات ---------- */
V.c_bct=()=>{const c=(D.bud||{}).cfg||{ctl:'off',tol:0,unb:'warn',basis:'approved'},ttl='رقابة الموازنة',mg=isMgr()&&canV('c','c_bct');
  return head(ttl)+`<div class="box" id="bcf"><div class="db">
   ${sel('وضع الرقابة عند اعتماد أمر التوريد والمصروف','mode',[['off','مُعطّلة'],['warn','تنبيه فقط (يُعتمد المستند ويُنبَّه المسؤولون)'],['block','منع الاعتماد عند تجاوز الموازنة']],c.ctl,'full')}
   ${sel('حساب غير مدرج في أي بند بالموازنة','unb',[['allow','يُسمح دون تنبيه'],['warn','تنبيه'],['block','منع (في وضع المنع)']],c.unb)}
   ${fld('نسبة السماح فوق البند والإجمالي %','tol',c.tol,'number')}
   ${sel('أساس احتساب التبرعات المحصَّلة','basis',[['approved','التبرعات المعتمدة (افتراضي)'],['collected','المحصَّلة فعلًا فقط (استبعاد بانتظار تأكيد الحسابات)']],c.basis,'full')}
   ${mg?`<div class="full"><button class="b g" data-a="bcs">حفظ الإعدادات</button></div>`:''}</div></div>
   <div class="box"><h3>كيف تعمل الرقابة؟</h3><ul style="line-height:1.9;margin:0;padding-inline-start:20px"><li>تُفحص عند <b>اعتماد أمر التوريد</b> و<b>اعتماد المصروف</b> (و<b>طلب الشراء</b> بتنبيه فقط) للمشروع الذي له موازنة معتمدة سارية بتاريخ المستند؛ المشروعات بلا موازنة معتمدة لا تُراقَب.</li>
   <li>الفحص على <b>مستوى البند</b> (بحسب حساب المصروف/الأصل أو فئة الأصل) وعلى <b>إجمالي المشروع</b> لكل نوع: المتاح = الموازنة المعدّلة − الفعلي − الارتباطات.</li>
   <li>الارتباطات: المتبقي غير المستلم من أوامر التوريد المعتمدة؛ فلا يُحتسب المبلغ مرتين عند الاستلام.</li>
   <li>في وضع «المنع» تُرفض الموافقة برسالة تذكر البند والمتاح؛ وفي «التنبيه» تُعتمد مع تحذير وإشعار لمدراء الحسابات والموازنة.</li></ul></div>
   ${mg?`<div class="box"><h3>أدوات</h3><p class="mu">إن كانت لديك موازنات في النظام القديم (بند إجمالي وبنود حسابات) فتُرحَّل تلقائيًا عند الإعداد، ويمكنك تشغيل الترحيل يدويًا هنا (آمن للتكرار).</p><button class="b o" data-a="bcm">ترحيل الموازنات القديمة</button></div>`:''}`};
A.bcs=()=>{if(!isMgr())return;const o=rd('#bcf');run('saveBudCfg',{mode:o.mode,unb:o.unb,tol:+o.tol||0,basis:o.basis},'تم حفظ إعدادات الرقابة')};
A.bcm=async()=>{if(!isMgr()||!await ask('ترحيل الموازنات القديمة إلى مديول الموازنة الجديد؟'))return;const j=await mut('budMigrate',{});if(j)toast(j.docs?'رُحِّلت '+j.docs+' موازنة ('+j.lines+' بند)':'لا توجد موازنات قديمة للترحيل')};
})();
