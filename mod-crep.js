/* =====================================================================
   تقارير التواصل والمتابعة (التبرعات ← التقارير): الرد وعدم الرد من كل وسائل التواصل، أداء كل مسؤول، المتبرعون المضافون،
   كبار المتبرعين بمعايير يحددها المستخدم، المتبرعون المتكررون، والمتابعات المفتوحة. «المسؤول» = المسؤول عن المتبرع، وليس من أضافه أو سجّل حركته. الأرقام كلها من الخادم (donCommRep وdonTopRep في Donations.gs) حسب نطاق المستخدم
   ===================================================================== */
(()=>{
const DN=()=>D.don||{campaigns:[],donors:[]};
const add=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*864e5).toISOString().slice(0,10);
const mEnd=d=>new Date(Date.UTC(+d.slice(0,4),+d.slice(5,7),0)).toISOString().slice(0,10);
/* الفترات الجاهزة */
const PR={d:['اليوم',t=>[t,t]],w:['آخر 7 أيام',t=>[add(t,-6),t]],m:['هذا الشهر',t=>[t.slice(0,8)+'01',t]],pm:['الشهر الماضي',t=>{const e=add(t.slice(0,8)+'01',-1);return [e.slice(0,8)+'01',e]}],q:['هذا الربع',t=>{const m=Math.floor((+t.slice(5,7)-1)/3)*3+1;return [t.slice(0,5)+String(m).padStart(2,'0')+'-01',t]}],y:['هذه السنة',t=>[t.slice(0,5)+'01-01',t]]};
const NEW=()=>({tab:'sum',pre:'m',from:PR.m[1](today())[0],to:today(),by:'',dept:'',type:'',r:null,ld:0,err:'',lf:'all',v:'',
  T:{period:'range',sort:'total',top:25,minTotal:'',minN:'',minMax:'',kind:'',campaign:'',city:'',idle:'',lapse:''},tr:null,tl:0,te:'',
  P:{period:'range',minN:2},pr:null,pl:0,pe:'',pv:''});
let R=NEW();
const SORT=[['total','إجمالي التبرعات'],['n','عدد مرات التبرع'],['max','أكبر تبرع واحد'],['avg','متوسط التبرع'],['last','الأحدث تبرعًا']];
const TABS=()=>{const r=R.r;return [['sum','الملخص'],['ppl','أداء المسؤولين',r&&r.people.length],['log','سجل التواصل',r&&r.logN],['add','المتبرعون المضافون',r&&r.addedN],['top','كبار المتبرعين'],['rep','المتبرعون المتكررون'],['fu','متابعات مفتوحة',r&&r.fu.length]]};
const on=()=>view==='d_crep'&&!UX.home;
const flt=()=>({from:R.from,to:R.to,by:R.by,dept:R.dept,type:R.type});
/* التحميل: تتغير الفلاتر فيُعاد الطلب، والرد المتأخر لطلب أقدم يُهمل */
let SQ=0;
const load0=async()=>{const q=++SQ;R.ld=1;R.err='';try{const j=await api('donCommRep',flt());if(q!==SQ)return;R.r=j;R.v=D.v}catch(e){if(q!==SQ)return;R.err=e.message;R.r=null}R.ld=0;if(on())render()};
let TQ=0;
const loadT=async()=>{const q=++TQ;R.tl=1;R.te='';const t=R.T;try{const j=await api('donTopRep',{...t,all:t.period==='all',from:R.from,to:R.to,by:R.by,dept:R.dept,type:R.type});if(q!==TQ)return;R.tr=j}catch(e){if(q!==TQ)return;R.te=e.message;R.tr=null}R.tl=0;if(on())render()};
let PQ=0;
const loadP=async()=>{const q=++PQ;R.pl=1;R.pe='';R.pv=D.v;const p=R.P;try{const j=await api('donTopRep',{sort:'n',minN:Math.max(2,+p.minN||2),top:1000,all:p.period==='all',from:R.from,to:R.to,by:R.by,dept:R.dept,type:R.type});if(q!==PQ)return;R.pr=j}catch(e){if(q!==PQ)return;R.pe=e.message;R.pr=null}R.pl=0;if(on())render()};
const again=()=>{R.tr=R.pr=null;R.pe='';load0();if(R.tab==='top')loadT();if(R.tab==='rep')loadP();render()};
const un=x=>((R.r&&R.r.users)||[]).find(u=>u.un===x),byN=()=>R.by?(un(R.by)||{name:R.by}).name:'كل المسؤولين';
const dshow=d=>d?d.split('-').reverse().join('/'):'—';
const pc=v=>v==null?'—':v+'%';
/* مقارنة بالفترة السابقة المساوية لها في الطول. inv: الزيادة سلبية (مثل لم يُرد) */
const dl=(a,b,inv)=>{if(a==null||b==null)return '';if(!b)return a?'<span class="crd">الفترة السابقة: 0</span>':'';const p=Math.round((a-b)/b*100);return `<span class="crd ${p===0?'':(p>0)!==!!inv?'up':'dn'}" title="الفترة السابقة: ${kfmt(b)}">${p===0?'بلا تغيّر':(p>0?'▲ ':'▼ ')+Math.abs(p)+'%'} <i>عن السابقة</i></span>`};
const card=(l,v,d,o={})=>`<div class="card ${o.c||''}"${o.go?` data-a="crt" data-i="${o.go}"`:''}><small${o.t?` title="${esc(o.t)}"`:''}>${l}</small><h2>${v}</h2>${d||''}</div>`;
const donorC=x=>`<b>${esc(x.name)}</b> <small class="mu">${esc(x.code)}</small>`;
const phC=x=>x.phone?`<span dir="ltr">${esc(x.phone)}</span>`:'—';
const outC=o=>o?st(o,o==='لم يرد'?'er':['تبرع','وعد بالتبرع','شكر / تقدير'].includes(o)?'ok':o==='اعتذر'?'nu':o==='يحتاج متابعة'?'wn':'in'):'—';
const canC=()=>['admin','manager','officer'].includes(DN().role)&&canDo('d_com','c','saveComm');
const actC=x=>(DN().donors||[]).some(d=>d.id===x.id)?(canC()?btn('ncm',x.id,'تسجيل تواصل','g'):'')+btn('dst',x.id,'كشف حساب','o'):'';

/* ---------- الملخص ---------- */
const cmN=p=>p.calls+p.other; // إجمالي التواصل بكل الوسائل
const lab=k=>R.r.unit==='m'?new Date(k+'-01T00:00').toLocaleDateString('ar-EG',{month:'short'}):k.slice(8)+'/'+k.slice(5,7);
const full=k=>R.r.unit==='m'?new Date(k+'-01T00:00').toLocaleDateString('ar-EG',{month:'long',year:'numeric'}):(R.r.unit==='w'?'أسبوع يبدأ ':'')+dshow(k);
const cards=()=>{const k=R.r.k,p=R.r.p;return `<h3 class="crh">التواصل بكل الوسائل</h3><div class="cards">${card('إجمالي التواصل',kfmt(k.comms),dl(k.comms,p.comms),{go:'log|all',t:'مكالمات، واتساب، بريد، زيارات، اجتماعات، رسائل'})}${card('تم الرد عليها',kfmt(k.ans),dl(k.ans,p.ans),{c:'gd',go:'log|ans'})}${card('لم يُرد عليها',kfmt(k.no),dl(k.no,p.no,1),{c:k.no?'al':'',go:'log|no'})}${card('نسبة الرد',pc(k.rate),p.rate==null?'':`<span class="crd">السابقة: ${pc(p.rate)}</span>`)}${card('منها مكالمات هاتفية',kfmt(k.calls),`<span class="crd">و${kfmt(k.comms-k.calls)} بوسائل أخرى</span>`,{go:'log|call'})}</div>
  <h3 class="crh">المتبرعون</h3><div class="cards">${card('متبرعون تم التواصل معهم',kfmt(k.touched),dl(k.touched,p.touched),{t:'متبرعون مختلفون بكل الوسائل'})}${card('متبرعون ردّوا',kfmt(k.reached),`<span class="crd">من ${kfmt(k.touched)} تم التواصل معهم</span>`,{t:'متبرعون مختلفون ردّوا مرة واحدة على الأقل بأي وسيلة'})}${card('متبرعون مضافون',kfmt(k.added),dl(k.added,p.added)||(k.added?`<span class="crd">تبرع منهم ${kfmt(k.addedGave)}</span>`:''),{go:'add'})}${card(R.by||R.dept?'متبرعون مسجّلون عليه':'إجمالي المتبرعين النشطين',kfmt(k.base),k.cover==null?'':`<span class="crd">تم التواصل مع ${pc(k.cover)} منهم</span>`)}</div>
  <h3 class="crh">النتائج</h3><div class="cards">${card('متبرعون تبرعوا في الفترة',kfmt(k.donors),dl(k.donors,p.donors))}${card('قيمة تبرعاتهم (ج.م)',kfmt(k.donAmt),dl(k.donAmt,p.donAmt))}${card('تبرعوا بعد التواصل',kfmt(k.convD),`<span class="crd">بقيمة ${kfmt(k.convAmt)} ج.م</span>`,{t:'تبرع معتمد بتاريخ أول تواصل في الفترة أو بعده'})}${card('وعود بالتبرع',kfmt(k.promise),dl(k.promise,p.promise))}${card('متابعات متأخرة',kfmt(k.fuLate),`<span class="crd">من ${kfmt(k.fuOpen)} مفتوحة</span>`,{c:k.fuLate?'al':'',go:'fu'})}</div><p class="mu crn">المقارنة بالفترة السابقة المساوية لها: ${dshow(R.r.pFrom)} إلى ${dshow(R.r.pTo)}.</p>`};
const sumV=()=>{const r=R.r,s=r.series,X=s.map(z=>lab(z.k)),F=s.map(z=>full(z.k)),ppl=r.people.filter(cmN);
  if(!r.k.comms&&!r.k.added&&!r.k.donN)return cards()+`<div class="box empty"><b>لا نشاط مسجل في هذه الفترة</b>جرّب فترة أطول أو مسؤولًا آخر. التواصل يُسجَّل من «التواصل والمتابعة».</div>`;
  return cards()+CH.grid([[2,CH.box({t:'cols',stack:1,title:'الرد وعدم الرد خلال الفترة',xl:'الفترة',u:'تواصل',kpi:kfmt(r.k.comms),x:X,full:F,s:[{n:'تم الرد',c:'--s1',v:s.map(z=>z.ans)},{n:'لم يُرد',c:'--er',v:s.map(z=>z.no)}],h:230})],[1,CH.box(r.outs.length>1&&r.outs.length<6?{t:'ring',title:'نتائج التواصل',u:'تواصل',x:r.outs.map(z=>z.k),s:[{n:'تواصل',v:r.outs.map(z=>z.n)}]}:CH.top(r.outs.map(z=>[z.k,z.n]),{title:'نتائج التواصل',u:'تواصل'}))],
   ...(ppl.length>1?[[2,CH.box({t:'comp',title:'الرد وعدم الرد حسب المسؤول',u:'تواصل',x:ppl.slice(0,10).map(p=>p.name),s:[{n:'تم الرد',c:'--s1',v:ppl.slice(0,10).map(p=>p.ans)},{n:'لم يُرد',c:'--er',v:ppl.slice(0,10).map(p=>p.no)}]})]]:[]),
   ...(r.k.added?[[1,CH.box({t:'cols',title:'المتبرعون المضافون',xl:'الفترة',u:'متبرع',kpi:kfmt(r.k.added),x:X,full:F,s:[{n:'مضافون',v:s.map(z=>z.added)}],h:200})]]:[])])};

/* ---------- أداء المسؤولين ---------- */
const PH=['المسؤول','إجمالي التواصل','تم الرد','لم يُرد','نسبة الرد','متوسط يومي','منها مكالمات','متبرعون تم التواصل معهم','مضافون','وعود','تبرعوا بعد التواصل','قيمة تبرعاتهم','تبرعات متبرعيه','قيمتها','متابعات مفتوحة','المتأخر منها'];
const pplT=pr=>{const L=R.r.people,s=k=>L.reduce((a,p)=>a+(+p[k]||0),0),k=R.r.k,b=x=>`<b>${x}</b>`;
  return tbl(PH,L.map(p=>[pr||!p.un?b(esc(p.name)):`<a href="#" data-a="crp" data-i="${esc(p.un)}">${esc(p.name)}</a>`+(p.dept?` <small class="mu">${esc(dpl(p.dept))}</small>`:''),cmN(p),p.ans,p.no?`<span style="color:var(--er)">${p.no}</span>`:0,pc(p.rate),p.perDay||'—',p.calls,p.touched,p.added,p.promise,p.convD,f(p.convAmt),p.donN,f(p.donAmt),p.fuOpen,p.fuLate?`<span style="color:var(--er)">${p.fuLate}</span>`:0])
   .concat(L.length>1?[[b('الإجمالي'),b(L.reduce((a,p)=>a+cmN(p),0)),b(s('ans')),b(s('no')),b(pc(k.rate)),'',b(s('calls')),b(k.touched),b(s('added')),b(s('promise')),b(k.convD),b(f(k.convAmt)),b(s('donN')),b(f(s('donAmt'))),b(s('fuOpen')),b(s('fuLate'))]]:[])).replace(/<tr>(?=<td><b>الإجمالي)/,'<tr class="tot">')};
const pplV=()=>`<div class="box">${R.r.people.length?pplT():'<div class="empty">لا نشاط لأي مسؤول في هذه الفترة.</div>'}</div><p class="mu">اضغط على اسم المسؤول لعرض التقرير كله له وحده. كل الأرقام منسوبة إلى المسؤول المسجَّل على المتبرع، أيًا كان من أضاف المتبرع أو سجّل التواصل معه. «متوسط يومي» = عدد مرات التواصل ÷ الأيام التي تم فيها التواصل.</p>`;

/* ---------- سجل التواصل ---------- */
const isC=x=>x.ch==='اتصال هاتفي',LF={all:['الكل',()=>1],ans:['تم الرد',x=>x.out!=='لم يرد'],no:['لم يُرد',x=>x.out==='لم يرد'],call:['مكالمات هاتفية',isC],oth:['وسائل أخرى',x=>!isC(x)]};
const logT=pr=>tbl(['التاريخ','المتبرع','النوع','الهاتف','الوسيلة','النتيجة','الموضوع','ملاحظات','المتابعة القادمة','المسؤول عنه','سجّله'].concat(pr?[]:['']),R.r.log.filter(LF[R.lf][1]).map(x=>[esc(x.date),donorC(x),esc(x.type),phC(x),esc(x.ch),outC(x.out),esc(x.subj),esc(x.notes)||'—',x.next?esc(x.next)+(x.fst==='تمت'?' <small class="mu">(تمت)</small>':''):'—',esc(x.owner),esc(x.by)].concat(pr?[]:[actC(x)])));
const logV=()=>{const L=R.r.log;return `<div class="seg crs">${Object.keys(LF).map(k=>`<button type="button" class="${R.lf===k?'on':''}" data-a="crl" data-i="${k}">${LF[k][0]} (${L.filter(LF[k][1]).length})</button>`).join('')}</div>${R.r.logN>L.length?`<div class="nt w">يُعرض أحدث ${L.length} من ${R.r.logN} سجل؛ ضيّق الفترة أو اختر مسؤولًا لعرض الباقي. أرقام الملخص محسوبة على الكل.</div>`:''}<div class="box">${logT()}</div>`};

/* ---------- المتبرعون المضافون ---------- */
const addT=pr=>tbl(['تاريخ الإضافة','المتبرع','النوع','الهاتف','المدينة','المصدر','أضافه','المسؤول عنه','مرات التواصل','آخر نتيجة','عدد تبرعاته','إجمالي تبرعاته'].concat(pr?[]:['']),R.r.added.map(x=>[esc(x.date),donorC(x),esc(x.type),phC(x),esc(x.city)||'—',esc(x.src)||'—',esc(x.by),esc(x.owner)||'—',x.comms||`<span style="color:var(--er)">لم يُتواصل</span>`,outC(x.out),x.n,f(x.total)].concat(pr?[]:[actC(x)])));
const addV=()=>{const A=R.r.added,n=R.r.addedN,nc=A.filter(x=>!x.comms).length;return `<div class="cards">${card('إجمالي المضافين',kfmt(n),dl(n,R.r.p.added))}${card('تبرعوا فعلًا',kfmt(R.r.k.addedGave),n?`<span class="crd">${Math.round(R.r.k.addedGave/n*100)}% من المضافين</span>`:'')}${card('لم يُتواصل معهم بعد',kfmt(nc),'',{c:nc?'wn':''})}${card('إجمالي تبرعاتهم (ج.م)',kfmt(A.reduce((s,x)=>s+x.total,0)))}</div>${n>A.length?`<div class="nt w">يُعرض أحدث ${A.length} من ${n}.</div>`:''}<div class="box">${addT()}</div>`};

/* ---------- كبار المتبرعين ---------- */
const topT=pr=>{const j=R.tr;return tbl(['#','المتبرع','النوع','الهاتف','المسؤول عنه','الفئة','الإجمالي','النسبة','عدد المرات','المتوسط','أكبر تبرع','آخر تبرع','آخر تواصل','التزامات قائمة'].concat(pr?[]:['']),j.rows.map((x,i)=>[i+1,donorC(x)+(x.dnc?' <span class="st" data-s="er">لا يُتواصل معه</span>':''),esc(x.type),phC(x),esc(x.owner)||'—',st(x.cls,x.cls==='أ'?'ok':x.cls==='ب'?'in':'nu'),`<b>${f(x.total)}</b>`,x.share+'%',x.n,f(x.avg),f(x.max),`${esc(x.last)}<br><small class="mu">منذ ${x.gap} يوم</small>`,x.cdate?`${esc(x.cdate)} ${outC(x.cout)}<br><small class="mu">${esc(x.cby)}</small>`:'<span style="color:var(--er)">لم يُتواصل</span>',x.pledge?f(x.pledge):'—'].concat(pr?[]:[actC(x)])))};
const critTxt=()=>{const t=R.T,c=[];c.push(t.period==='all'?'كل الفترات':`من ${dshow(R.from)} إلى ${dshow(R.to)}`);c.push('الترتيب حسب '+SORT.find(s=>s[0]===t.sort)[1]);if(R.by)c.push('المسؤول: '+byN());if(R.dept)c.push('الإدارة: '+dpl(R.dept));if(R.type)c.push('النوع: '+R.type);[['minTotal','إجمالي لا يقل عن '],['minN','مرات لا تقل عن '],['minMax','أكبر تبرع لا يقل عن ']].forEach(([k,l])=>{if(+t[k])c.push(l+kfmt(t[k]))});if(t.kind)c.push('تبرعات '+t.kind+'ة');if(t.campaign)c.push('حملة: '+((DN().campaigns.find(x=>x.id===t.campaign)||{}).name||''));if(t.city)c.push('المدينة: '+t.city);if(+t.idle)c.push('بلا تواصل منذ '+t.idle+' يومًا');if(+t.lapse)c.push('لم يتبرع منذ '+t.lapse+' يومًا');return c.join(' · ')};
const topV=()=>{const t=R.T,j=R.tr;if(!j&&!R.tl&&!R.te)setTimeout(loadT,0);
  return `<div class="box"><h3>معايير الاختيار</h3><div class="db" id="crt">${sel('التبرعات المحسوبة','period',[['range','في فترة التقرير'],['all','كل الفترات']],t.period)}${sel('الترتيب حسب','sort',SORT,t.sort)}${sel('العدد المعروض','top',[[10,'أكبر 10'],[25,'أكبر 25'],[50,'أكبر 50'],[100,'أكبر 100'],[1000,'كل المطابقين']],t.top)}${fld('إجمالي لا يقل عن (ج.م)','minTotal',t.minTotal,'number')}${fld('عدد مرات لا يقل عن','minN',t.minN,'number')}${fld('أكبر تبرع لا يقل عن (ج.م)','minMax',t.minMax,'number')}${sel('نوع التبرع','kind',[['','نقدي وعيني'],['نقدي','نقدي فقط'],['عيني','عيني فقط']],t.kind)}${sel('الحملة','campaign',[['','كل الحملات']].concat(DN().campaigns.map(c=>[c.id,c.name])),t.campaign)}${fld('المدينة','city',t.city)}${fld('بلا تواصل منذ (يوم)','idle',t.idle,'number')}${fld('لم يتبرع منذ (يوم)','lapse',t.lapse,'number')}</div><div class="rpa"><button class="b" data-a="crtg">تطبيق المعايير</button><button class="b o" data-a="crtx">مسح</button></div></div>`
  +(R.te?`<div class="nt w">${esc(R.te)}</div>`:!j||R.tl?'<div class="sk" style="height:260px"></div>':`<div class="cards">${card('متبرعون مطابقون',kfmt(j.n))}${card('إجمالي تبرعاتهم (ج.م)',kfmt(j.sum),`<span class="crd">${j.share}% من كل التبرعات</span>`)}${card('متوسط المتبرع (ج.م)',kfmt(j.n?j.sum/j.n:0))}${card('الفئة أ',kfmt(j.cls[0].n),j.sum?`<span class="crd">يقدّمون ${Math.round(j.cls[0].total/j.sum*100)}% من الإجمالي</span>`:'')}</div><div class="box">${j.rows.length?topT():'<div class="empty"><b>لا متبرعين بهذه المعايير</b>خفّف أحد الشروط أو اختر «كل الفترات».</div>'}</div><p class="mu">${esc(critTxt())}. تُحسب التبرعات المعتمدة فقط، والتبرع المقسّم على مشروعات يُعد مرة واحدة. الفئة أ: من يقدّمون أول 80% من الإجمالي، ب: حتى 95%، ج: الباقي.</p>`)};

/* ---------- المتبرعون المتكررون: من تبرع أكثر من مرة (تبرعات معتمدة)، الأكثر تكرارًا أولًا ---------- */
const gapC=x=>{const g=Math.round((Date.parse(x.last)-Date.parse(x.first))/864e5/(x.n-1));return !g?'في اليوم نفسه':g===1?'كل يوم':g===2?'كل يومين':'كل '+g+(g%100>10?' يومًا':g%100>2?' أيام':' يوم')};
const repT=pr=>tbl(['#','المتبرع','النوع','الهاتف','المسؤول عنه','عدد مرات التبرع','إجمالي التبرعات','متوسط التبرع','أول تبرع','آخر تبرع','متوسط التكرار'].concat(pr?[]:['']),R.pr.rows.map((x,i)=>[i+1,donorC(x)+(x.dnc?' <span class="st" data-s="er">لا يُتواصل معه</span>':''),esc(x.type),phC(x),esc(x.owner)||'—',`<b>${x.n}</b>`,f(x.total),f(x.avg),esc(x.first),`${esc(x.last)}<br><small class="mu">منذ ${x.gap} يوم</small>`,gapC(x)].concat(pr?[]:[actC(x)])));
const repTxt=()=>{const c=[R.P.period==='all'?'كل الفترات':`من ${dshow(R.from)} إلى ${dshow(R.to)}`,+R.P.minN>2?`${R.P.minN} مرات فأكثر`:'أكثر من مرة واحدة','الأكثر تكرارًا أولًا'];if(R.by)c.push('المسؤول: '+byN());if(R.dept)c.push('الإدارة: '+dpl(R.dept));if(R.type)c.push('النوع: '+R.type);return c.join(' · ')};
const repV=()=>{const p=R.P,j=R.pr;if(!R.pl&&!R.pe&&(!j||R.pv!==D.v)){R.pv=D.v;setTimeout(loadP,0)}
  return `<div class="box"><div class="db" id="crv" style="margin:0">${sel('التبرعات المحسوبة','period',[['range','في فترة التقرير'],['all','كل الفترات']],p.period)}${sel('عدد مرات التبرع','minN',[[2,'أكثر من مرة'],[3,'3 مرات فأكثر'],[5,'5 مرات فأكثر'],[10,'10 مرات فأكثر']],p.minN)}</div></div>`
  +(R.pe?`<div class="nt w">${esc(R.pe)}</div>`:!j?'<div class="sk" style="height:260px"></div>':`<div class="cards">${card('متبرعون متكررون',kfmt(j.n))}${card('إجمالي مرات تبرعهم',kfmt(j.times))}${card('إجمالي تبرعاتهم (ج.م)',kfmt(j.sum),`<span class="crd">${j.share}% من كل التبرعات</span>`)}${card('أكثر عدد مرات لمتبرع واحد',kfmt(j.n?j.rows[0].n:0),j.n?`<span class="crd">${esc(j.rows[0].name)}</span>`:'')}</div>${j.n>j.rows.length?`<div class="nt w">يُعرض أكثر ${j.rows.length} متبرع تكرارًا من ${j.n}. الأرقام أعلاه محسوبة على الكل.</div>`:''}<div class="box">${j.rows.length?repT():`<div class="empty"><b>لا متبرعين متكررين بهذه المعايير</b>${p.period==='all'?'جرّب عدد مرات أقل أو مسؤولًا آخر.':'جرّب فترة أطول، أو <button type="button" class="b s o" data-a="crva">اعرض كل الفترات</button>'}</div>`}</div><p class="mu">${esc(repTxt())}. تُحسب التبرعات المعتمدة فقط، والتبرع المقسّم على مشروعات يُعد مرة واحدة. عند تساوي عدد المرات يتقدم الأعلى إجمالًا.</p>`)};

/* ---------- المتابعات المفتوحة ---------- */
const fuT=pr=>tbl(['موعد المتابعة','التأخير','المتبرع','الهاتف','الموضوع','آخر نتيجة','تاريخ التواصل','المسؤول عنه','سجّله'].concat(pr?[]:['']),R.r.fu.map(x=>[esc(x.next)||'—',x.late?`<b style="color:var(--er)">${x.late} يوم</b>`:'في موعدها',donorC(x),phC(x),esc(x.subj),outC(x.out),esc(x.date),esc(x.owner),esc(x.by)].concat(pr?[]:[actC(x)])));
const fuV=()=>`<div class="box">${R.r.fu.length?fuT():'<div class="empty">لا متابعات مفتوحة.</div>'}</div><p class="mu">كل المتابعات المفتوحة حتى اليوم بغض النظر عن فترة التقرير، والمتأخرة أولًا. تُقفل من شاشة «التواصل والمتابعة».</p>`;

/* ---------- الشاشة ---------- */
V.d_crep=()=>{if(!R.r&&!R.ld&&!R.err)setTimeout(load0,0);else if(R.r&&R.v!==D.v&&!R.ld){R.v=D.v;setTimeout(load0,0)}
  const r=R.r,us=(r&&r.users)||[],B={sum:sumV,ppl:pplV,log:logV,add:addV,top:topV,rep:repV,fu:fuV}[R.tab];
  return `<div class="tb"><h2>تقارير التواصل والمتابعة</h2><button class="b o" data-a="crpr">${svg('print',16)} طباعة</button><button class="b g" data-a="xl">تصدير Excel</button></div>
  <div class="box rpb"><div class="seg">${Object.keys(PR).map(k=>`<button type="button" class="${R.pre===k?'on':''}" data-a="crq" data-i="${k}">${PR[k][0]}</button>`).join('')}</div>
   <div class="db" id="crf">${fld('من','from',R.from,'date')}${fld('إلى','to',R.to,'date')}${sel('المسؤول عن المتبرع','by',[['','كل المسؤولين']].concat(us.map(u=>[u.un,u.name]),R.by&&!us.some(u=>u.un===R.by)?[[R.by,R.by]]:[]),R.by)}${(D.depts||[]).length?sel('إدارة المسؤول','dept',[['','كل الإدارات']].concat(D.depts.filter(d=>d.active).map(d=>[d.code,d.name])),R.dept):''}${sel('نوع المتبرع','type',[['','كل الأنواع']].concat((DN().types||[]).map(t=>[t,t])),R.type)}</div></div>
  <div class="crtb" role="tablist">${TABS().map(t=>`<button type="button" role="tab" aria-selected="${R.tab===t[0]}" class="${R.tab===t[0]?'on':''}" data-a="crt" data-i="${t[0]}">${t[1]}${t[2]?` <em>${t[2]}</em>`:''}</button>`).join('')}</div>
  ${R.err?`<div class="box">تعذّر تحميل التقرير: ${esc(R.err)} <button class="b s o" data-a="crr">إعادة المحاولة</button></div>`:!r?'<div class="sk" style="height:96px"></div><div class="sk" style="height:280px"></div>':`<div class="${R.ld?'crld':''}">${B()}</div>`}`};
A.crq=k=>{const p=PR[k][1](today());R.pre=k;R.from=p[0];R.to=p[1];again()};
A.crt=i=>{const [t,l]=i.split('|');R.tab=t;if(l)R.lf=l;render();const e=document.querySelector('.crtb');if(e&&e.getBoundingClientRect().top<0)e.scrollIntoView()};
A.crl=k=>{R.lf=k;render()};A.crp=u=>{R.by=u;R.tab='sum';again()};A.crr=()=>again();
const readT=()=>{const o=rd('#crt');Object.assign(R.T,o,{top:+o.top||25})};
const readP=()=>{const o=rd('#crv');R.P={period:o.period==='all'?'all':'range',minN:Math.max(2,+o.minN||2)}};
A.crva=()=>{R.P.period='all';R.pr=null;loadP();render()};
A.crtg=()=>{readT();loadT();render()};A.crtx=()=>{R.T=NEW().T;loadT();render()};
document.addEventListener('change',e=>{const t=e.target;if(!on()||!t.closest||!t.name)return;
  if(t.closest('#crf')){const o=rd('#crf');if(!o.from||!o.to)return;if(o.from>o.to){toast('تاريخ البداية بعد تاريخ النهاية',1);return}if(o.from!==R.from||o.to!==R.to)R.pre='';Object.assign(R,{from:o.from,to:o.to,by:o.by||'',dept:o.dept||'',type:o.type||''});again()}
  else if(t.closest('#crt')&&t.tagName==='SELECT'){readT();loadT();render()}
  else if(t.closest('#crv')){readP();R.pr=null;loadP();render()}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&on()&&e.target.closest&&e.target.closest('#crt')){e.preventDefault();A.crtg()}});
/* الطباعة والتصدير: التبويب المعروض مع الفلاتر المستخدمة، والملخص يُطبع كاملًا مع أداء المسؤولين */
const meta=()=>[({top:R.T,rep:R.P}[R.tab]||{}).period==='all'?'الفترة: كل الفترات':`الفترة: ${dshow(R.from)} إلى ${dshow(R.to)}`,'المسؤول: '+byN()].concat(R.dept?['الإدارة: '+dpl(R.dept)]:[],R.type?['نوع المتبرع: '+R.type]:[]);
const ttl=()=>'تقرير '+({sum:'التواصل والمتابعة',ppl:'أداء مسؤولي التواصل',log:'سجل التواصل'+(R.lf==='all'?'':' — '+LF[R.lf][0]),add:'المتبرعين المضافين',top:'كبار المتبرعين',rep:'المتبرعين المتكررين',fu:'المتابعات المفتوحة'})[R.tab];
const kT=()=>{const k=R.r.k,p=R.r.p,W=(l,a,b)=>[l,a,b==null?'—':b];return tbl(['المؤشر','الفترة','الفترة السابقة'],[W('إجمالي التواصل (كل الوسائل)',k.comms,p.comms),W('تم الرد عليها',k.ans,p.ans),W('لم يُرد عليها',k.no,p.no),W('نسبة الرد',pc(k.rate),pc(p.rate)),W('منها مكالمات هاتفية',k.calls,p.calls),W('منها وسائل أخرى',k.comms-k.calls,p.comms-p.calls),W('متبرعون تم التواصل معهم',k.touched,p.touched),W('متبرعون ردّوا',k.reached,p.reached),W('متبرعون مضافون',k.added,p.added),W('متبرعون تبرعوا في الفترة',k.donors,p.donors),W('قيمة تبرعاتهم',f(k.donAmt),f(p.donAmt)),W('متبرعون تبرعوا بعد التواصل',k.convD,p.convD),W('قيمة التبرعات بعد التواصل',f(k.convAmt),f(p.convAmt)),W('وعود بالتبرع',k.promise,p.promise),W('متابعات مفتوحة الآن',k.fuOpen,null),W('المتأخر منها',k.fuLate,null)])};
const body=()=>R.tab==='sum'?'<h3>المؤشرات</h3>'+kT()+'<h3>أداء المسؤولين</h3>'+pplT(1)+'<h3>نتائج التواصل</h3>'+tbl(['النتيجة','العدد'],R.r.outs.map(o=>[esc(o.k),o.n])):R.tab==='top'?`<p>${esc(critTxt())}</p>`+topT(1):R.tab==='rep'?`<p>${esc(repTxt())}</p>`+repT(1):{ppl:pplT,log:logT,add:addT,fu:fuT}[R.tab](1);
const ready=()=>{if(!R.r||(R.tab==='top'&&!R.tr)||(R.tab==='rep'&&!R.pr)){toast('انتظر اكتمال التقرير',1);return false}return true};
A.crpr=()=>{if(ready())docOut(printHead(ttl())+`<p>${meta().map(esc).join(' &nbsp;|&nbsp; ')}</p>`+body()+printFoot(),ttl())};
window.XLV=window.XLV||{};
window.XLV.d_crep=async()=>{if(!ready())return{cancel:true};if(R.tab==='sum'){docOut(printHead(ttl())+`<p>${meta().map(esc).join(' | ')}</p>`+body(),ttl(),1);return{cancel:true}}return{title:ttl(),meta:meta().concat(R.tab==='top'?[critTxt()]:R.tab==='rep'?[repTxt()]:[])}};
{const o=A.go;A.go=v=>{if(v==='d_crep'&&view!=='d_crep')R=Object.assign(NEW(),{r:null});o(v)}}
const cs=document.createElement('style');cs.textContent=`.crh{margin:4px 0 8px;font-size:14px;color:var(--m);font-weight:600}.crd{font-size:12px;color:var(--m)}.crd i{font-style:normal;color:var(--m)}.crd.up{color:var(--ok)}.crd.dn{color:var(--er)}
.crtb{display:flex;gap:4px;overflow-x:auto;border-bottom:1px solid var(--l2);margin-bottom:16px}.crtb button{border:0;background:none;font:500 14px var(--fb);color:var(--m);padding:11px 14px;cursor:pointer;white-space:nowrap;border-bottom:2px solid transparent;margin-bottom:-1px}.crtb button:hover{color:var(--t)}.crtb button.on{color:var(--pt);border-color:var(--p);font-weight:600}.crtb em{font-style:normal;font-size:11.5px;background:var(--s);border-radius:8px;padding:1px 7px;margin-inline-start:3px}
.crn{margin:-8px 0 14px;font-size:12.5px}.crs{margin-bottom:12px;flex-wrap:wrap}.crld{opacity:.55;transition:opacity .15s;pointer-events:none}.box.rpb .db{margin:0}`;document.head.appendChild(cs);
})();
