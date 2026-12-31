/* =====================================================================
   mod-app.js — هيكل الواجهة: الرئيسية، تنسيق النماذج في شبكة منتظمة، قوائم الإجراءات في الجداول،
   إكمال الجداول الطويلة عند النزول، ورؤوس الجداول الثابتة. طبقة عرض فقط لا تغيّر البيانات ولا الصلاحيات.
   ===================================================================== */
(()=>{
const T0=()=>today();
A.jump=i=>pgThen(()=>{const [m,v]=String(i).split('|');if(!MODS[m]||!avMods().includes(m)){toast('ليس لديك وصول لهذه الشاشة',1);return}
  UX.home=false;UX.fold=false;mod=m;view=v;LASTV[m]=v;render();window.scrollTo(0,0)},String(i));
const can=(m,v)=>{try{return avMods().includes(m)&&MODS[m].nav().some(n=>n[0]===v&&tl(v)!=='x')}catch(e){return false}};
window.canGo=can;

/* قوائم الاختيار المركزية (الإعدادات ← القوائم): تُقترح أثناء الكتابة في الحقل مع السماح بقيمة جديدة */
window.listOf=LV.fn(k=>String((S()||{})[k]||'').split('\n').map(x=>x.trim()).filter(Boolean));
window.useList=(name,key,extra)=>{const e=document.querySelector('#mb [name="'+name+'"]');if(!e||e.tagName!=='INPUT')return;const id='dl_'+name;let d=document.getElementById(id);if(d)d.remove();
  const L=[...new Set(listOf(key).concat(extra||[]))].filter(Boolean);if(!L.length)return;d=document.createElement('datalist');d.id=id;d.innerHTML=L.map(x=>`<option value="${esc(x)}">`).join('');e.after(d);e.setAttribute('list',id);e.setAttribute('autocomplete','off')};

/* ---------- ما يحتاج متابعة: من البيانات الفعلية حسب صلاحيات المستخدم ---------- */
const N=f=>{try{return +f()||0}catch(e){return 0}};
const todos=()=>{const t=T0(),L=[],me=D.user.username,ad=is('admin'),add=(k,m,v,n,l,s,ic)=>{if(n>0&&can(m,v))L.push({k,m,v,n,l,s,ic})};
  const po=D.po||[],docs=(D.inv&&D.inv.docs)||[],X=D.sup2||{};
  add('er','ap','ap_in',N(()=>D.ap.n),'بانتظار اعتمادك','مستندات في دورك ضمن سلاسل الاعتماد','ap');
  if(ad||is('approver')){add('wn','proc','p_pr',N(()=>D.pr.filter(p=>p.st==='جديد'&&wfOk('PR',p.id,true)).length),'طلبات شراء تنتظر الاعتماد','','proc');add('wn','proc','p_po',N(()=>po.filter(p=>p.st==='مسودة'&&wfOk('PO',p.id,true)).length),'أوامر توريد تنتظر الاعتماد','','proc')}
  if(!ad&&(is('procurement','finance')||['admin','manager','accountant'].includes(D.user.acc)))add('in','proc','p_pr',N(()=>D.pr.filter(p=>p.st==='جديد'&&p.items.some(z=>!z.rt&&!z.it&&!z.xc)).length),'طلبات شراء تحتاج توجيه أسطرها','على الأصناف والخدمات قبل الاعتماد النهائي','proc');
  if(ad||is('procurement'))add('in','proc','p_pr',N(()=>D.pr.filter(p=>p.st==='معتمد').length),'طلبات معتمدة بانتظار التنفيذ','','proc');
  add('er','proc','p_po',N(()=>po.filter(p=>['معتمد','مستلم جزئيًا'].includes(p.st)&&p.dd&&p.dd<t).length),'توريدات متأخرة عن موعدها','تجاوزت تاريخ التسليم ولم تُستلم كاملة','truck');
  add('wn','inv','i_plan',N(()=>X.reorder.length),'أصناف وصلت لحد إعادة الطلب','يمكن تحويلها لطلب شراء بضغطة','inv');
  add('er','inv','i_lot',N(()=>X.lots.exp),'تشغيلات منتهية الصلاحية','لها رصيد في المخازن','warn');
  add('wn','inv','i_lot',N(()=>X.lots.soon),'تشغيلات تقترب من انتهاء الصلاحية','','clock');
  add('in','inv','i_grn',N(()=>D.inv.pos.length),'أوامر توريد جاهزة للاستلام','','truck');
  add('in','inv','i_req',N(()=>docs.filter(d=>d.type==='REQ'&&['معتمد','مصروف جزئيًا'].includes(d.st)).length),'طلبات صرف جاهزة للصرف','','inv');
  if(ad||iis('manager')){add('wn','inv','i_req',N(()=>docs.filter(d=>d.type==='REQ'&&d.st==='جديد'&&wfOk('REQ',d.id,true)).length),'طلبات صرف تنتظر الاعتماد','','inv');add('wn','inv','i_cnt',N(()=>docs.filter(d=>d.type==='CNT'&&d.st==='مقدم'&&wfOk('CNT',d.id,true)).length),'جرد ينتظر الاعتماد','','inv')}
  add('in','inv','i_trf',N(()=>docs.filter(d=>d.type==='TRF'&&d.st==='مرسل').length),'تحويلات في الطريق','','truck');
  add('wn','mfg','m_mo',N(()=>D.mfg.orders.filter(x=>x.st==='مسودة'&&wfOk('MO',x.id,true)).length),'أوامر إنتاج تنتظر الاعتماد','','mfg');
  add('er','mfg','m_mo',N(()=>D.mfg.orders.filter(x=>['معتمد','قيد التنفيذ'].includes(x.st)&&x.due&&x.due<t).length),'أوامر إنتاج متأخرة','','mfg');
  add('wn','acc','c_je',N(()=>D.acc.je.filter(j=>j.st==='مسودة'&&wfOk('JE',j.id,true)).length),'قيود بانتظار الترحيل','','acc');
  {const cu=D.cus||{},R=cu.reqs||[],O=(cu.advs||[]).filter(a=>a.st==='مصروفة'),[s1,s2,s3,s4]=['c_cui','c_cua','c_cus','c_cur'],wt=k=>N(()=>R.filter(r=>r.k===k&&r.can).length),ex=k=>cu.fin?N(()=>R.filter(r=>r.k===k&&r.st==='معتمد').length):0;
   if(cu.fin){add('wn','acc',s1,wt('CUI'),'طلبات صرف عهد تنتظر قرارك','','acc');add('wn','acc',s2,wt('CUA'),'طلبات استعاضة تنتظر قرارك','','acc');add('wn','acc',s3,wt('CUS'),'تسويات عهد تنتظر مراجعتك وتوجيهها','','acc');add('in','acc',s1,ex('CUI'),'عهد معتمدة بانتظار الصرف','','acc');add('in','acc',s2,ex('CUA'),'استعاضات معتمدة بانتظار الصرف','','acc');add('in','acc',s3,ex('CUS'),'تسويات معتمدة بانتظار الترحيل','','acc');add('in','acc',s4,N(()=>O.filter(a=>a.left<-0.004).length),'مستحقات لموظفين من تسوية عهدهم','','acc')}
   const mine=O.filter(a=>a.me);add('er','acc',s4,N(()=>(cu.fin?O:mine).filter(a=>a.late).length),cu.fin?'عهد تأخرت تسويتها':'عهدتك تجاوزت موعد التسوية','','clock');if(!cu.fin)add('in','acc',s3,N(()=>mine.filter(a=>!a.late&&a.left>0.004).length),'عهد قائمة عليك تنتظر التسوية','','acc');
   ['CUI','CUA','CUS'].forEach((k,i)=>add('er','acc',[s1,s2,s3][i],N(()=>R.filter(r=>r.k===k&&r.by===me&&r.st==='مرفوض').length),['طلبات صرف عهدة أُعيدت إليك','طلبات استعاضة أُعيدت إليك','تسويات أُعيدت إليك'][i],'عدّلها وأعد إرسالها','acc'))}
  add('in','acc','c_ap',N(()=>(D.acc.prx||[]).length),'مصروفات معتمدة بانتظار الصرف','','acc');
  if(is('finance')&&!can('acc','c_ap'))add('in','proc','p_pr',N(()=>(D.acc.prx||[]).length),'مصروفات معتمدة بانتظار الصرف','','proc');
  add('in','acc','c_dpn',N(()=>D.acc.donPend.pend.length),'تبرعات تنتظر تأكيد التحصيل','','don');
  add('wn','don','d_don',N(()=>D.don.donations.filter(x=>x.st==='مسودة'&&wfOk('DON',x.id,true)).length),'تبرعات بحالة مسودة','','don');
  add('er','don','d_plg',N(()=>D.don.pledges.filter(x=>x.st==='قائم'&&x.due&&x.due<t).length),'التزامات تبرع متأخرة','','don');
  add('wn','don','d_com',N(()=>D.don.comms.filter(x=>x.fst==='مفتوحة'&&x.next&&x.next<=t).length),'متابعات متبرعين مستحقة','','chat');
  add('wn','hr','h_lv',N(()=>D.hr.leaves.filter(l=>l.st==='معلقة'&&wfOk('LV',l.id,true)).length),'طلبات إجازة معلقة','','hr');
  add('wn','ben','b_aid',N(()=>D.ben.aid.filter(a=>a.st==='بانتظار الاعتماد'&&wfOk('AID',a.id,true)).length),'مساعدات تنتظر الاعتماد','','ben');
  add('er','proc','p_pr',N(()=>D.pr.filter(p=>p.by===me&&p.st==='مرفوض').length),'طلبات شراء مرفوضة لك','عدّلها وأعد إرسالها','proc');
  const o={er:0,wn:1,in:2};return L.sort((a,b)=>o[a.k]-o[b.k])};
window.todoList=todos;

/* ---------- إجراءات سريعة ---------- */
const QKW={p_pr:'PR',i_req:'REQ',d_don:'DON',b_aid:'AID',m_mo:'MO',c_je:'JE',h_lv:'LV',c_cui:'CUI',c_cus:'CUS'};
const quick=n=>[['don','d_don','ndn','تسجيل تبرع'],['acc','c_cui','ncui','صرف عهدة'],['acc','c_cus','ncus','تسوية عهدة'],['proc','p_pr','npr','طلب شراء'],['inv','i_req','nreq','طلب صرف'],['ben','b_aid','nad2','مساعدة'],['inv','i_grn','ngrn','استلام مخزني'],['mfg','m_mo','nmo','أمر إنتاج'],['acc','c_je','nje','قيد يومية'],['hr','h_lv','nlv','طلب إجازة']]
  .filter(q=>can(q[0],q[1])&&(!QKW[q[1]]||wfMake(QKW[q[1]]))&&typeof A[q[2]]==='function'&&tl(q[1])!=='r'&&canV('c',q[1])&&!(q[0]==='inv'&&iis('viewer')&&!is('admin'))).slice(0,n||7);
window.quickActs=()=>quick(11);
A.qk=i=>pgThen(()=>{const [m,v,a]=i.split('|');A.jump(m+'|'+v);A[a]('')},i.split('|').slice(0,2).join('|'));

/* ---------- الرئيسية ---------- */
const kfmt=n=>{n=+n||0;if(n<0)return '\u2066-'+kfmt(-n).replace(/^([\d.,]+)/,'$1\u2069');const a=Math.abs(n);return a>=1e6?(n/1e6).toLocaleString('en-US',{maximumFractionDigits:2})+' مليون':a>=1e4?Math.round(n).toLocaleString('en-US'):n.toLocaleString('en-US',{maximumFractionDigits:0})};
window.kfmt=kfmt;
const months=n=>{const d=new Date(),o=[];for(let i=n-1;i>=0;i--){const x=new Date(d.getFullYear(),d.getMonth()-i,1);o.push([x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0'),x.toLocaleDateString('ar-EG',{month:'long'})])}return o};
window.lastMonths=months;
const colChart=(L)=>{const mx=Math.max(1,...L.map(x=>x[1]));return `<div class="gch">${L.map(x=>`<div title="${esc(x[0])}: ${f(x[1])} ج.م"><b>${x[1]?kfmt(x[1]):''}</b><i style="height:${Math.max(3,x[1]/mx*140)}px"></i>${esc(x[0])}</div>`).join('')}</div>`};
if(!window.CH)window.colChart=colChart; // الرسوم التفاعلية في mod-charts.js
/* على أي مشروعات أو إدارات تُحسب الأرقام التي يراها هذا المستخدم */
window.numTag=()=>{const u=D.user,s=u&&u.scope;if(!s||u.role==='admin')return '';const P=(s.projs||[]).map(c=>((D.projects||[]).find(p=>p.code===c)||{}).name).filter(Boolean),dn=c=>((D.depts||[]).find(d=>d.code===c)||{name:c}).name,G=[...new Set((s.depts||[]).concat(s.own&&u.dept?[u.dept]:[]))].map(dn),L=P.map(n=>'مشروع '+n).concat(G.map(n=>'إدارة '+n));
  return L.length?`<div class="sctag">${svg('shield',15)}<span>الأرقام والنتائج على: <b>${esc(L.slice(0,4).join('، '))}</b>${L.length>4?' و'+(L.length-4)+' أخرى':''}</span></div>`:s.mine?`<div class="sctag">${svg('shield',15)}<span>الأرقام والنتائج على ما سجّلته أنت</span></div>`:''};
{const e=document.createElement('style');e.textContent='.sctag{display:flex;align-items:center;gap:8px;color:var(--m);font-size:13px;margin:0 0 12px}.sctag svg{flex:none}.sctag b{color:var(--t);font-weight:600}';document.head.appendChild(e)}
{const o=window.render;window.render=function(){o.apply(this,arguments);if(!D.user||D.__core||UX.home||!/(_dash|_rep|_an|_drep)$|^i_stock$/.test(view))return;const v=document.getElementById('v'),h=numTag();if(!v||!h||v.querySelector('.sctag'))return;const t=v.querySelector(':scope>.tb');t?t.insertAdjacentHTML('afterend',h):v.insertAdjacentHTML('afterbegin',h)}}
window.homeView=()=>{const h=new Date().getHours(),u=D.user,ks=avMods(),L=D.__core?[]:todos(),q=quick();
  const hi=`<div class="hi"><canvas aria-hidden="true"></canvas><div><h1>${h<12?'صباح الخير':'مساء الخير'}، ${esc(u.name)}</h1><p>${new Date().toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}${u.profName?' — '+esc(u.profName):''}</p></div>${D.__core?'':`<div class="qa">${q.map((x,i)=>`<button class="b ${i?'o':''}" data-a="qk" data-i="${x[0]}|${x[1]}|${x[2]}">${svg('plus',16)}${x[3]}</button>`).join('')}</div>`}</div>`;
  const apps=`<div class="apps">${ks.map(k=>{const n=D.__core?0:UX.pending(k);return `<button class="app" data-a="mod" data-i="${k}"><i>${svg(k,21)}</i><b>${esc(UX.title(k))}</b>${n?`<em>${n}</em>`:''}</button>`}).join('')}</div>`;
  if(D.__core)return hi+apps+'<div class="cards">'+'<div class="sk"></div>'.repeat(4)+'</div><div class="g2"><div class="sk" style="height:260px"></div><div class="sk" style="height:260px"></div></div>';
  const M=months(6),dn=can('don','d_don')||can('don','d_dash')?(D.don&&D.don.donations):null,ok=(dn||[]).filter(x=>!['مسودة','مرفوض','ملغي'].includes(x.st));
  const dm=M.map(m=>[m[1],ok.filter(x=>String(x.date).startsWith(m[0])).reduce((s,x)=>s+(+x.amount||0),0)]);
  const k=[],s=D.acc&&D.acc.sum;
  if(s&&can('acc','c_dash'))k.push(['رصيد الخزائن والبنوك',kfmt(s.cash),'','c_dash'],['مستحق للموردين',kfmt(s.ap),'','c_ap'],['الفائض (العجز) منذ البداية',kfmt(s.surplus),s.surplus<0?'al':'','c_rep']);
  if(dn)k.push(['تبرعات الشهر',kfmt(dm[5][1]),'','d_don']);
  if(D.inv&&D.inv.cost&&can('inv','i_stock'))k.push(['قيمة المخزون',kfmt(D.inv.stock.reduce((a,x)=>a+(x.v||0),0)),'','i_stock']);
  if(D.mfg&&can('mfg','m_mo'))k.push(['أوامر إنتاج تحت التشغيل',D.mfg.orders.filter(x=>x.st==='قيد التنفيذ').length,'','m_mo']);
  if(D.ben&&D.ben.list&&can('ben','b_ben'))k.push(['المستفيدون',kfmt(D.ben.list.length),'','b_ben']);
  if(!k.length&&D.pr&&can('proc','p_pr'))k.push(['إجمالي طلباتي',D.pr.length,'','p_pr'],['معتمدة',D.pr.filter(p=>['معتمد','محوّل','منصرف'].includes(p.st)).length,'gd','p_pr'],['بانتظار الاعتماد',D.pr.filter(p=>p.st==='جديد').length,'wn','p_pr']);
  const V2M={c:'acc',d:'don',i:'inv',m:'mfg',b:'ben',p:'proc'};
  const cards=k.length?`<div class="cards">${k.slice(0,6).map(c=>`<div class="card ${c[2]}" data-a="jump" data-i="${V2M[c[3][0]]}|${c[3]}" role="button" tabindex="0"><small>${c[0]}</small><h2>${c[1]}</h2></div>`).join('')}</div>`:'';
  const tl_=`<div class="box"><h3>يحتاج متابعتك</h3>${L.length?`<div class="tl">${L.slice(0,9).map(x=>`<a data-a="jump" data-i="${x.m}|${x.v}"><span class="dt ${x.k}">${svg(x.ic,18)}</span><span class="gx"><b>${x.l}</b>${x.s?`<small>${x.s}</small>`:''}</span><span class="nn">${x.n}</span></a>`).join('')}</div>`:'<div class="empty"><b>لا شيء معلّق</b>كل ما يخصك مكتمل الآن.</div>'}</div>`;
  let r='';
  if(D.inv&&D.inv.docs&&can('inv','i_dash'))r=`<div class="box"><h3>آخر حركات المخازن</h3>${tbl(['المستند','التاريخ','الحالة'],D.inv.docs.slice(0,7).map(x=>[x.no,x.date,st(x.st)]))}</div>`;
  else if(D.pr&&can('proc','p_pr'))r=`<div class="box"><h3>آخر طلبات الشراء</h3>${tbl(['الرقم','التاريخ','الحالة'],D.pr.slice(0,7).map(x=>[x.no,x.date,st(x.st)]))}</div>`;
  const tag=numTag(),HB=window.homeBoard?homeBoard(tl_,r):null; // المؤشرات والرسوم: mod-charts.js
  return hi+(HB?`<div class="cards" id="hmk">${HB.kpi||cards.replace(/^<div class="cards">|<\/div>$/g,'')}</div>`:cards)+apps+tag+(HB?HB.board:`<div class="g2">${tl_}${r}</div>`)};
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('.card[data-a]')){e.preventDefault();e.target.click()}});

/* ---------- النماذج: عنوان في سطر واحد (والشرح في علامة ؟) وعرض موحّد للحقول ---------- */
const splitLabel=l=>{if(l.dataset.lb||l.classList.contains('chk')||l.querySelector('input:not(.dz),select,button,b,a'))return;l.dataset.lb=1;
  const dz=l.querySelector('.dz'),t=l.textContent.replace(/\s+/g,' ').trim();if(!t)return;let m=t,h='',req=false;
  if(/\(?إلزامي\)?/.test(m)&&/\(\s*إلزامي/.test(m)){req=true;m=m.replace(/\s*\(\s*إلزامي\s*[:،-]?\s*/,' (').replace(/\(\s*\)/,'').trim()}
  if(m.length>26){const p=m.indexOf('('),d=m.indexOf(' — ');
    if(p>3&&(d<0||p<d)){h=m.slice(p).replace(/^\(|\)\s*$/g,'').trim();m=m.slice(0,p).trim()}
    else if(d>3){h=m.slice(d+3).trim();m=m.slice(0,d).trim()}}
  l.innerHTML=`<span class="lt" title="${esc(m)}">${esc(m)}</span>${req?'<span style="color:var(--er)" title="إلزامي">*</span>':''}${h?`<span class="hint" tabindex="0" data-h="${esc(h)}">؟</span>`:''}`;if(dz)l.prepend(dz)};
const layForm=root=>{if(!root)return;
  root.querySelectorAll('.db label,.rfb label').forEach(splitLabel);if(root.id==='mb')root.querySelectorAll('label').forEach(splitLabel);
  const G=root.id==='mb'?[root,...root.querySelectorAll('.db')]:[...root.querySelectorAll('.db')];
  G.forEach(g=>[...g.children].forEach(d=>{if(!d.classList.contains('full')||d.dataset.fl)return;d.dataset.fl=1;
    const c=d.querySelectorAll(':scope > input:not([type=checkbox]):not([type=file]):not([type=hidden]),:scope > select,:scope > .ss,:scope > .dtw');
    if(c.length===1&&!d.querySelector('textarea,table,button')&&d.children.length<=3)d.classList.add('f1')}))};

/* ---------- إجراءات الصف: زرّان ظاهران والباقي في قائمة ⋯ ---------- */
const menuRow=td=>{if(td.dataset.rm||document.body.classList.contains('dzmode'))return;const B=[...td.children];if(B.length<2||!B.every(b=>b.matches&&b.matches('.b.s[data-a],small,br,.st')))return;const btns=B.filter(b=>b.matches('.b'));if(btns.length<2)return;
  td.dataset.rm=1;td.classList.add('act');const w=document.createElement('span');w.className='rw';
  if(btns.length<=2){btns.forEach(b=>w.append(b));td.prepend(w);return}
  const pos=btns.find((b,i)=>i&&!b.matches('.o,.g,.r'))||btns.find((b,i)=>i&&b.matches('.g')&&!/طباعة|Excel/.test(b.textContent))||btns[1],vis=[btns[0],pos],rest=btns.filter(b=>!vis.includes(b));
  vis.forEach(b=>w.append(b));const d=document.createElement('details');d.className='ram';d.innerHTML='<summary title="إجراءات أخرى" aria-label="إجراءات أخرى"><svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><circle cx="3" cy="8" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="13" cy="8" r="1.5"/></svg></summary><div></div>';
  rest.forEach(b=>d.lastChild.append(b));w.append(d);td.prepend(w)};
const menus=root=>root.querySelectorAll('table:not(.pm):not(.gtt) > tbody > tr > td:last-child,.kc .f').forEach(menuRow);
document.addEventListener('toggle',e=>{const d=e.target;if(!d.classList||!d.classList.contains('ram')||!d.open)return;
  document.querySelectorAll('.ram[open]').forEach(x=>{if(x!==d)x.open=false});const r=d.firstElementChild.getBoundingClientRect(),m=d.lastElementChild;
  if(!m.querySelector('.b')){d.open=false;return}
  const h=m.offsetHeight,w=m.offsetWidth;m.style.top=(r.bottom+h+8>innerHeight?Math.max(6,r.top-h-4):r.bottom+4)+'px';m.style.left=Math.min(innerWidth-w-6,Math.max(6,r.left))+'px'},true);
const shut=e=>document.querySelectorAll('.ram[open]').forEach(x=>{if(!e||!x.contains(e.target)||(e.target.closest&&e.target.closest('.ram>div .b')))x.open=false});
document.addEventListener('click',shut);addEventListener('scroll',e=>{if(document.querySelector('.ram[open]')&&!(e.target.closest&&e.target.closest('.ram')))shut()},true);

/* ---------- الجداول: رأس ثابت أثناء النزول إن اتسعت، وإكمال الصفوف عند الاقتراب من النهاية ---------- */
const fit=()=>{if(window.fitAll)fitAll()};   // ملاءمة الجداول للمساحة: mod-fit.js
const more=b=>{const l=b.closest('.lst'),t=l&&l.parentElement.querySelector('table[data-lz]');if(!t){b.remove();return}if(!tblMore(t,250))b.remove()};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-more]');if(b)more(b)});
const io='IntersectionObserver' in window?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting&&e.target.isConnected)more(e.target)}),{rootMargin:'600px'}):null;
window.rowsAdded=(t,rows)=>{rows.forEach(r=>{const c=r.cells[r.cells.length-1];if(c)menuRow(c)})};
window.lstCount=()=>document.querySelectorAll('#v .box > table').forEach(t=>COL.count(t));
window.viewDone=v=>{layForm(v);menus(v);fit();if(io)v.querySelectorAll('[data-more]').forEach(b=>io.observe(b))};
{const o=window.mdl;window.mdl=function(){o.apply(this,arguments);const m=$('#mb');layForm(m);menus(m);
  const e=!('ontouchstart' in window)&&m.querySelector('input:not([type=hidden]):not([type=checkbox]):not([readonly]):not(.dtt),textarea');if(e&&$('#ms').style.display!=='none'&&!e.closest('.ss,.att,.chat'))e.focus({preventScroll:true})}}
/* تحديثات جزئية داخل الشاشة أو النافذة (تقارير تُحمَّل بعد الرسم، نماذج يُعاد بناؤها) */
{let q=0;const run=()=>{q=0;const m=$('#mb'),v=$('#v');if(dlg.open)layForm(m);if(D.user){layForm(v);menus(v);if(dlg.open)menus(m);if(io)document.querySelectorAll('#v [data-more],#mb [data-more]').forEach(b=>io.observe(b))}};
 const ob=new MutationObserver(()=>{if(!q)q=requestAnimationFrame(run)});ob.observe($('#mb'),{childList:true,subtree:true});ob.observe($('#v'),{childList:true,subtree:true})}
/* كثافة العرض (مريح/مضغوط) تفضيل لكل جهاز */
const dens=()=>{let d=null;try{d=localStorage.getItem('gh_dens')}catch(e){}if(d===null)d=(window.LKO||D.settings||{}).uiDens==='compact'?'compact':'';if(d==='comfy')d='';document.documentElement.toggleAttribute('data-dens',!!d);if(d)document.documentElement.setAttribute('data-dens',d)};window.densSync=dens;dens();
A.dens=k=>{try{localStorage.setItem('gh_dens',k||'comfy')}catch(e){}dens();if(D.user)render()};
{const o=window.render;window.render=function(){o.apply(this,arguments);if(window.upBar)upBar();const h=document.querySelector('#v .hi>canvas');if(h&&window.FX)FX.hero(h)}}
})();
