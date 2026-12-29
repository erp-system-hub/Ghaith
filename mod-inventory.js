/* =====================================================================
   مديول المخازن: الأصناف، المخازن، الأرصدة، الاستلام (GRN) من المشتريات،
   طلبات وأذون الصرف، التحويل بين المخازن، الجرد، الرصيد الافتتاحي، فحص السلامة
   ===================================================================== */
(()=>{
const IV=()=>D.inv||{role:'none',cost:false,wh:[],items:[],stock:[],docs:[],pos:[]};
const itm=id=>IV().items.find(i=>i.id==id)||D.catalog.find(i=>i.id==id)||{};
const whn=id=>(IV().wh.find(w=>w.id==id)||{}).name||'—';
const iname=id=>{const i=itm(id);return i.code?i.code+' · '+i.name:'—'};
const unit=id=>itm(id).unit||'';
const isM=()=>iis('admin','manager')||is('admin');
const ro=()=>iis('admin','manager','storekeeper')||is('admin');   // يستطيع تنفيذ حركات
const roleOf=()=>is('admin')?'admin':ir();
const actWh=()=>IV().wh.filter(w=>w.active);
const DT={REQ:'طلب صرف',ISS:'إذن صرف',GRN:'إذن استلام',TRF:'تحويل مخزني',CNT:'جرد',OPN:'رصيد افتتاحي',DNI:'استلام تبرع عيني',PRT:'مرتجع للمورد',PGR:'استلام فاتورة شراء',SRT:'مرتجع مبيعات'};
// أسماء حركات دفتر المخزون (بطاقة الصنف)
const LT={GRN:'استلام من مورد',ISS:'صرف',OPN:'رصيد افتتاحي',DNI:'تبرع عيني',PGR:'فاتورة شراء مباشرة',PRT:'مرتجع للمورد',SRT:'مرتجع مبيعات',SINV:'فاتورة مبيعات','TRF-OUT':'تحويل صادر','TRF-IN':'تحويل وارد','TRF-RET':'إرجاع تحويل','CNT-ADJ':'تسوية جرد',PINV:'فاتورة شراء مباشرة',MIS:'صرف للإنتاج',MRT:'مرتجع إنتاج',MFR:'استلام منتج تام'};
window.ledType=t=>{t=String(t);return t.startsWith('REV-')?'عكس '+(LT[t.slice(4)]||t.slice(4)):LT[t]||t};
const scrapD=d=>d.type==='ISS'&&d.refNo==='إعدام';
const dT=d=>scrapD(d)?'إذن إعدام مخزون':DT[d.type]||d.type;
const docs=t=>IV().docs.filter(d=>d.type==t);
const vdoc=id=>IV().docs.find(d=>d.id==id);
const stk=(wh,item)=>{let q=0;IV().stock.forEach(s=>{if(s.item==item&&(!wh||s.wh==wh))q+=s.q});return Math.round(q*1000)/1000};
const dl=(t,d)=>d.map(x=>x);

MODS.inv={title:'المخازن',has:()=>D.user.mods.inv,nav:()=>{
  const r=roleOf();
  if(r=='requester')return[['i_dash','لوحة التحكم'],['i_req','طلبات الصرف']];
  const N=[['i_dash','لوحة التحكم'],['i_stock','الأرصدة'],['i_req','طلبات الصرف'],['i_grn','الاستلام'],['i_iss','الصرف'],['i_trf','التحويلات'],['i_cnt','الجرد'],['i_items','الأصناف']];
  N.push(['i_plan','تخطيط إعادة الطلب'],['i_lot','الصلاحية والتشغيلات'],['i_rep','تقارير المخازن']);
  if(r=='admin'||r=='manager')N.push(['i_wh','المخازن']);
  return N;
}};

/* ---------- محرر البنود العام ---------- */
// mode: q = صنف + كمية | cnt = صنف + رصيد دفتري + كمية فعلية | opn = صنف + كمية + تكلفة الوحدة
const ITYPES=['مخزني','مستهلك','خدمة','أصل'],ityp=i=>(i&&i.type)||'مخزني';
const iopts=(s,all)=>'<option value="">— اختر الصنف —</option>'+IV().items.filter(i=>(i.active||i.id==s)&&(all||ityp(i)==='مخزني')).map(i=>`<option value="${esc(i.id)}"${i.id==s?' selected':''}>${esc(i.code)} · ${esc(i.name)}</option>`).join('');
const lrow=(mode,x={})=>{const sel=`<select class="li" style="min-width:200px">${iopts(x.item)}</select>`,
  qi=`<input class="lq" type="number" min="0" step="any" value="${x.q??x.cnt??''}" style="width:90px">`;
  let cells=`<td>${sel}<div class="sub av"></div></td><td class="un">${esc(unit(x.item))}</td>`;
  if(mode=='cnt')cells+=`<td class="sy">—</td><td>${qi}</td>`;
  else if(mode=='opn')cells+=`<td>${qi}</td><td><input class="lc" type="number" min="0" step="any" value="${x.c??''}" style="width:100px"></td><td class="ltc"><span class="mu">—</span></td>`;
  else cells+=`<td>${qi}</td>`;
  return `<tr>${cells}<td><button type="button" class="b s r" onclick="this.closest('tr').remove()">✕</button></td></tr>`};
const lhead={q:['الصنف','الوحدة','الكمية'],cnt:['الصنف','الوحدة','الرصيد الدفتري','الكمية الفعلية'],opn:['الصنف','الوحدة','الكمية','تكلفة الوحدة','التشغيلة / الصلاحية']};
// حقول التشغيلة والصلاحية: تظهر للأصناف المفعَّل لها التتبع فقط
const lotCell=it=>it&&it.track?`<input class="xl" placeholder="رقم التشغيلة" style="width:110px"><input class="xe" type="date" title="تاريخ الصلاحية${it.shelf?' (يُحسب تلقائيًا من مدة الصلاحية إن تُرك فارغًا)':' (إلزامي)'}" style="width:135px;margin-top:4px">`:'<span class="mu">—</span>';
const lotGet=r=>{const a=r.querySelector('.xl'),b=r.querySelector('.xe');return{lot:a?a.value.trim():undefined,exp:b?b.value:undefined}};
const led=(mode,rows)=>`<div class="full" style="overflow-x:auto"><table id="le" data-mode="${mode}"><thead><tr>${lhead[mode].map(h=>`<th>${h}</th>`).join('')}<th></th></tr></thead><tbody>${(rows&&rows.length?rows:[{}]).map(x=>lrow(mode,x)).join('')}</tbody></table><button type="button" class="b o s" style="margin-top:6px" onclick="ladd()">+ إضافة صنف</button></div>`;
window.ladd=()=>{const m=$('#le').dataset.mode;$('#le tbody').insertAdjacentHTML('beforeend',lrow(m));icalc()};
const lget=()=>{const m=$('#le').dataset.mode;return $$('#le tbody tr').map(r=>({item:r.querySelector('.li').value,q:r.querySelector('.lq').value,c:(r.querySelector('.lc')||{}).value,cnt:r.querySelector('.lq').value,...lotGet(r)})).filter(x=>x.item||x.q!=='')};
// عرض المتاح/الرصيد الدفتري حسب المخزن المختار في نفس النافذة
window.icalc=()=>{const t=$('#le');if(!t)return;const m=t.dataset.mode,w=($('#m [name=wh]')||{}).value;
  t.querySelectorAll('tbody tr').forEach(r=>{const id=r.querySelector('.li').value;r.querySelector('.un').textContent=unit(id);
    const av=r.querySelector('.av'),sy=r.querySelector('.sy');
    if(sy)sy.textContent=id&&w?q3(stk(w,id)):'—';
    const lx=r.querySelector('.ltc');if(lx&&lx.dataset.i!==id){lx.dataset.i=id;lx.innerHTML=lotCell(itm(id))}
    if(av)av.textContent=!id?'':(m=='q'&&iis('requester')&&!is('admin')?'المتاح بالمخازن: '+q3(D.avail[id]||0):(w?'المتاح بالمخزن: '+q3(stk(w,id)):'المتاح بالمخازن: '+q3(D.avail[id]||0)))});
};
const prevHook=mdlHook;mdlHook=()=>{prevHook&&prevHook();icalc()};
dlg.addEventListener('change',e=>{const t=e.target;if(!t||!t.matches)return;
  if(t.matches('#le .li,#m [name=wh]'))icalc();
  if(t.name=='poId')A.grnFill();
});
const lines=(it,mode)=>{
  const cost=IV().cost,h=['م','الصنف','الوحدة'];
  if(mode=='cnt')h.push('الدفتري','الفعلي','الفرق');else if(mode=='grn')h.push('البيان','الكمية','المعامل','التشغيلة / الصلاحية');else h.push(mode=='req'?'الكمية المطلوبة':'الكمية');if(mode=='req')h.push('المصروف');
  if(cost&&mode!='cnt'&&mode!='req')h.push(mode=='opn'?'تكلفة الوحدة':'القيمة');if(cost&&mode=='cnt')h.push('قيمة التسوية');const olt=mode=='opn'&&it.some(x=>x.exp||x.lot),orv=mode=='opn'&&it.some(x=>x.rv);if(cost&&mode=='opn')h.push('القيمة');if(olt)h.push('التشغيلة / الصلاحية');if(orv)h.push('الحالة');
  return tbl(h,it.map((x,n)=>{
    if(mode=='grn'){const r=[n+1,x.ns?'<small class="mu">خدمة / غير مخزني</small>':esc(iname(x.item)),esc(x.ns?x.u:unit(x.item)),esc(x.d),q3(x.q),x.ns?'—':q3(x.cf),esc([x.lot,x.exp].filter(Boolean).join(' / '))||'—'];if(cost)r.push(f(x.v));return r}
    if(mode=='cnt'){const r=[n+1,esc(iname(x.item)),esc(unit(x.item)),q3(x.sys),q3(x.cnt),x.delta==null?'—':q3(x.delta)];if(cost)r.push(x.v==null?'—':f(x.v));return r}
    const r=[n+1,esc(iname(x.item)),esc(unit(x.item)),q3(x.q)];
    if(mode=='req')r.push(x.i!=null?q3(x.i):'—');
    if(cost&&mode=='opn')r.push(f(x.c),f((+x.q||0)*(+x.c||0)));else if(cost&&mode!='req')r.push(x.v==null?'—':f(x.v));if(olt)r.push(esc([x.lot,x.exp].filter(Boolean).join(' / '))||'—');if(orv)r.push(x.rv?st('معكوس'):st('ساري'));
    return r}));
};

/* ---------- لوحة التحكم ---------- */
const lowItems=()=>IV().items.filter(i=>i.active&&i.min>0&&stk('',i.id)<=i.min);
V.i_dash=()=>{const r=roleOf(),d=IV().docs,n=(t,s)=>d.filter(x=>x.type==t&&x.st==s).length;
  if(r=='requester'){const m=d.filter(x=>x.type=='REQ');
    return `<div class="cards">${[['إجمالي طلباتي',m.length],['قيد الاعتماد',m.filter(x=>x.st=='جديد').length],['جاهزة / قيد الصرف',m.filter(x=>['معتمد','مصروف جزئيًا'].includes(x.st)).length],['تم صرفها',m.filter(x=>x.st=='مصروف').length]].map(c=>`<div class="card"><small>${c[0]}</small><h2>${c[1]}</h2></div>`).join('')}</div><div class="box"><h3>آخر طلباتي</h3>${tbl(['الرقم','التاريخ','الجهة','الحالة'],m.slice(0,6).map(x=>[x.no,x.date,esc(x.party),st(x.st)]))}</div>`}
  const val=IV().stock.reduce((s,x)=>s+(x.v||0),0),low=lowItems();
  const cd=[['أصناف نشطة',IV().items.filter(i=>i.active).length],['أصناف تحت الحد الأدنى',low.length,low.length?'al':'','i_plan']];
  if(IV().cost)cd.push([IV().pv?'قيمة مخزون مشروعاتك (ج.م)':'قيمة المخزون (ج.م)',f(val)]);
  if(isM())cd.push(['طلبات صرف بانتظار الاعتماد',n('REQ','جديد')],['جرد بانتظار الاعتماد',n('CNT','مقدم')]);
  const X=D.sup2||{reorder:[],lots:{}};
  cd.push(['طلبات جاهزة للصرف',n('REQ','معتمد')+n('REQ','مصروف جزئيًا'),'','i_req'],['أوامر توريد بانتظار الاستلام',IV().pos.length,'','i_grn'],['تحويلات في الطريق',n('TRF','مرسل'),'','i_trf'],['تشغيلات منتهية / قاربت',(X.lots.exp||0)+' / '+(X.lots.soon||0),X.lots.exp?'al':X.lots.soon?'wn':'','i_lot']);
  const wv=IV().cost?IV().wh.map(w=>[w.name,IV().stock.filter(z=>z.wh===w.id).reduce((a,z)=>a+(z.v||0),0)]).filter(z=>z[1]>0).sort((a,b)=>b[1]-a[1]):[],mx=wv[0]?wv[0][1]:1;
  const catBox=()=>{if(!IV().cost)return '';const o={},T=new Map(IV().items.map(i=>[i.id,i.cat||'بدون تصنيف']));IV().stock.forEach(z=>{const k=T.get(z.item)||'بدون تصنيف';o[k]=(o[k]||0)+(z.v||0)});const L=Object.entries(o).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,10);return L.length>1?CH.box({t:'map',title:'قيمة المخزون حسب التصنيف',u:'ج.م',x:L.map(x=>x[0]),s:[{n:'ج.م',v:L.map(x=>x[1])}],h:230,go:'inv|i_stock'}):''};
  return cardsH(cd)+(wv.length>1?CH.grid([[1,CH.box(wv.length>5?CH.top(wv.slice(0,10),{title:'قيمة المخزون حسب المخزن',u:'ج.م',go:'inv|i_stock'}):{t:'ring',title:'قيمة المخزون حسب المخزن',u:'ج.م',x:wv.map(z=>z[0]),s:[{n:'ج.م',v:wv.map(z=>z[1])}],go:'inv|i_stock'})],[2,catBox()]]):catBox()?CH.grid([[3,catBox()]]):'')+
  `<div class="box"><h3>أصناف تحت الحد الأدنى</h3>${tbl(['الكود','الصنف','الرصيد','الحد الأدنى'],low.map(i=>[esc(i.code),esc(i.name),q3(stk('',i.id))+' '+esc(i.unit),q3(i.min)]))}</div>`+
  `<div class="box"><h3>آخر الحركات</h3>${tbl(['المستند','النوع','التاريخ','المخزن','الحالة'],d.filter(x=>x.type!='REQ').slice(0,8).map(x=>[x.no,dT(x),x.date,esc(whn(x.wh)),st(x.st)]))}</div>`};

/* ---------- الأرصدة ---------- */
let swf='';
V.i_stock=()=>{const cost=IV().cost,X=(D.sup2&&D.sup2.x)||{},h=['الكود','الصنف','الوحدة','الرصيد','المحجوز','المتاح','تحت التوريد','الحد الأدنى','الحالة'];const pv=IV().pv;if(pv)h.splice(4,0,'رصيد مشروعاتك');if(cost)h.push('متوسط التكلفة',pv?'قيمة رصيد مشروعاتك':'القيمة');h.push('');
  const wopt='<option value="">كل المخازن</option>'+IV().wh.map(w=>`<option value="${esc(w.id)}"${w.id==swf?' selected':''}>${esc(w.name)}</option>`).join('');
  const rows=IV().items.filter(i=>ityp(i)==='مخزني'&&(i.active||stk(swf,i.id))).map(i=>{const q=stk(swf,i.id);let v=0,pq=0;IV().stock.forEach(s=>{if(s.item==i.id&&(!swf||s.wh==swf)){v+=s.v||0;pq+=s.pq||0}});
    const low=i.min>0&&q<=i.min,z=(!swf&&X[i.id])||{},r=[esc(i.code),`<b>${esc(i.name)}</b>${i.bin?`<br><small class="mu">${esc(i.bin)}</small>`:''}`,esc(i.unit),`<b>${q3(q)}</b>`,z.r?q3(z.r):'—',swf?'—':q3(q-(z.r||0)),z.o?q3(z.o):'—',q3(i.min),q<=0?st('نفد'):low?st('تحت الحد'):st('متوفر')];
    if(pv)r.splice(4,0,pq?q3(pq):'—');if(cost)r.push((pv?pq:q)>0?f(v/(pv?pq:q)):'—',f(v));r.push(btn('card',i.id,'كشف حساب','o'));return r});
  return head('أرصدة المخازن','',' ',`<select class="sel-sm" onchange="swf_(this.value)">${wopt}</select><button class="b o" data-a="card" data-i="">كشف حساب صنف</button>`)+`<div class="box">${tbl(h,rows)}</div>`};
window.swf_=v=>{swf=v;render()};
/* ---------- بطاقة الصنف = كشف حساب الصنف ----------
   كشف واحد لكل الأنواع: رصيد أول المدة ← وارد / منصرف ← الرصيد بعد كل حركة ← رصيد آخر المدة، كميةً وقيمةً.
   المخزني: الرصيد هو الموجود في المخزن. غير المخزني (مستهلك / خدمة / أصل): يُحمَّل على حسابه عند الاستلام، فالرصيد هو صافي ما ورد منه حتى تاريخه. */
let CD={id:'',from:'',to:'',wh:'',j:null};
const ctb=(h,R)=>`<table data-allcols><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${R.map(r=>`<tr${r.tot?' class="tot"':''}>${(r.tot||r).map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const cdNo=(r,pr)=>!pr&&r.docId&&vdoc(r.docId)?`<a href="#" data-a="cardd" data-i="${esc(r.docId)}" title="عرض المستند">${esc(r.docNo)}</a>`:esc(r.docNo);
const cdPt=r=>{const o=r.wh2?(r.qty<0?'إلى: ':'من: ')+whn(r.wh2):dpl(r.party)||'',m=[r.proj?pjl(r.proj):'',r.note].filter(Boolean).join(' — ');return (esc(o)||(m?'':'—'))+(m?`${o?'<br>':''}<small class="mu">${esc(m)}</small>`:'')};
const CDL={stock:['وارد','منصرف','الرصيد','تكلفة الوحدة','قيمة الوارد','قيمة المنصرف','قيمة الرصيد'],exp:['وارد','منصرف','الرصيد','سعر الوحدة','قيمة الوارد','قيمة المنصرف','قيمة الرصيد'],sale:['مبيعات','مرتجع','الصافي','سعر البيع','قيمة المبيعات','قيمة المرتجع','صافي القيمة']};
const cdTbl=(s,j,pr)=>{const c=j.cost,B=x=>`<b>${x}</b>`,E=n=>Array(n).fill(''),L=CDL[s.kind]||CDL.stock,first=j.from?B('رصيد أول المدة'):B('رصيد البداية');
  const un=r=>r.u&&r.u!==j.item.unit?` <small class="mu">${esc(r.u)}</small>`:'';
  const h=['التاريخ','نوع الحركة','المستند','المرجع','الجهة / البيان','المخزن',L[0],L[1],L[2]].concat(c?L.slice(3):[]);
  return ctb(h,[{tot:[esc(j.from||''),first,...E(6),B(q3(s.open.q))].concat(c?['','','',B(f(s.open.v))]:[])}]
   .concat(s.rows.map(r=>[esc(r.date),esc(ledType(r.type)),cdNo(r,pr),esc(r.ref)||'—',cdPt(r),r.wh?esc(whn(r.wh)):'—',r.qty>0?q3(r.qty)+un(r):'',r.qty<0?q3(-r.qty)+un(r):'',B(q3(r.bq))].concat(c?[f(r.p),r.value>0?f(r.value):'',r.value<0?f(-r.value):'',f(r.bv)]:[])))
   .concat([{tot:[esc(j.to||''),B('الإجمالي ورصيد آخر المدة'),...E(4),B(q3(s.tot.iq)),B(q3(s.tot.xq)),B(q3(s.close.q))].concat(c?['',B(f(s.tot.iv)),B(f(s.tot.xv)),B(f(s.close.v))]:[])}]))};
const cdHtml=(j,pr)=>{const it=j.item,c=j.cost,u=' '+esc(it.unit||''),stk_=j.kind==='stock',avg=j.close.q>0?j.close.v/j.close.q:0,x=((D.sup2||{}).x||{})[it.id]||{};
  const K=[['رصيد أول المدة',q3(j.open.q)+u],['إجمالي الوارد',q3(j.tot.iq)+u],['إجمالي المنصرف',q3(j.tot.xq)+u],['رصيد آخر المدة',q3(j.close.q)+u,stk_&&it.min>0&&j.close.q<=it.min?'al':'gd']]
    .concat(c?[['قيمة الرصيد (ج.م)',f(j.close.v)],[stk_?'متوسط تكلفة الوحدة':'متوسط سعر الوحدة',avg?f(avg):'—']]:[],stk_&&!j.wh&&(x.r||x.o)?[['محجوز / تحت التوريد',q3(x.r||0)+' / '+q3(x.o||0)]]:[]);
  return (pr?printHead('كشف حساب صنف'):'')+`<p><b>الصنف:</b> ${esc(it.code)} · ${esc(it.name)} &nbsp; <b>النوع:</b> ${esc(it.type)} &nbsp; <b>الوحدة:</b> ${esc(it.unit)}${it.cat?` &nbsp; <b>التصنيف:</b> ${esc(it.cat)}`:''}${it.bin?` &nbsp; <b>مكان التخزين:</b> ${esc(it.bin)}`:''}${j.accTo?` &nbsp; <b>الحساب:</b> ${esc(j.accTo)}`:''}<br><b>المخزن:</b> ${j.wh?esc(whn(j.wh)):'كل المخازن'} &nbsp; <b>الفترة:</b> ${j.from||j.to?'من '+esc(j.from||'البداية')+' إلى '+esc(j.to||'اليوم'):'كل الفترات'}</p>`
   +(pr?'':cardsH(K))+cdTbl(j,j,pr)
   +(stk_?'':`<p class="mu">صنف غير مخزني (${esc(it.type)}): يُحمَّل على ${it.type==='أصل'?'الأصول الثابتة':'المصروف'} عند الاستلام. الرصيد هنا صافي ما ورد منه بعد المرتجع والمعكوس${c?'، بقيمته قبل الضريبة':''}، وليس بضاعة في المخزن.</p>`)
   +(j.alt?`<h4>${j.alt.kind==='stock'?'حركاته المخزنية عندما كان صنفًا مخزنيًا':'مشترياته عندما كان صنفًا غير مخزني'}</h4>`+cdTbl(j.alt,j,pr):'')
   +(j.sale?'<h4>مبيعات الصنف</h4>'+cdTbl(j.sale,j,pr):'')+(pr?printFoot():'')};
// اختيار الصنف من داخل الكشف: المخزني وغير المخزني في قائمة واحدة
const cdOpt=()=>{const g=(t,L)=>L.length?`<optgroup label="${t}">${L.map(i=>`<option value="${esc(i.id)}"${i.id===CD.id?' selected':''}>${esc(i.code)} · ${esc(i.name)}${ityp(i)==='مخزني'?'':' ('+esc(ityp(i))+')'}${i.active?'':' — موقوف'}</option>`).join('')}</optgroup>`:'',A_=IV().items;
  return (CD.id?'':'<option value="">— اختر الصنف —</option>')+g('أصناف مخزنية',A_.filter(i=>ityp(i)==='مخزني'))+g('أصناف غير مخزنية',A_.filter(i=>ityp(i)!=='مخزني'))};
const cdGet=h=>api('stockCard',Object.assign({item:CD.id,wh:CD.wh||undefined,from:CD.from,to:CD.to},h?{hideRev:true}:{}));
const cdT=j=>'كشف حساب الصنف: '+j.item.code+' · '+j.item.name;
let cdSeq=0;
const cdShow=async()=>{const n=++cdSeq,j=await cdGet();if(n!==cdSeq)return CD.j;CD.j=j;const b=$('#cdb');if(b){b.innerHTML=cdHtml(j,false);ltrNum(b);const t=$('#mt');if(t){t.innerHTML=bcHtml(cdT(j));ltrNum(t)}}return j};
const cdOpen=async()=>{const j=CD.id?await cdShow():null;
  mdl(j?cdT(j):'كشف حساب صنف',`<div class="full db" data-flt style="display:flex;gap:8px;flex-wrap:wrap;align-items:end"><div style="flex:1 1 320px;min-width:240px"><label>الصنف</label><select name="cit">${cdOpt()}</select></div>${fld('من تاريخ','cfrom',CD.from,'date')}${fld('إلى تاريخ','cto',CD.to,'date')}${sel('المخزن','cwh',[['','كل المخازن']].concat(IV().wh.map(w=>[w.id,w.name])),CD.wh)}<button type="button" class="b" data-a="cardf">عرض الفترة</button><button type="button" class="b o" data-a="cardm" data-i="m">هذا الشهر</button><button type="button" class="b o" data-a="cardm" data-i="y">هذه السنة</button><button type="button" class="b o" data-a="cardm" data-i="a">كل الفترات</button></div><div class="full" id="cdb" style="overflow-x:auto">${j?cdHtml(j,false):'<div class="empty">اختر صنفًا مخزنيًا أو غير مخزني لعرض كشف حسابه.</div>'}</div><div class="full"><button class="b g" data-a="cardp">طباعة</button> <button class="b g" data-a="cardx">Excel</button> ${HR.box()}</div>`,null)};
A.card=async i=>{const t=today();CD={id:i||'',from:t.slice(0,4)+'-01-01',to:t,wh:view==='i_stock'?swf:'',j:null};try{await cdOpen()}catch(e){toast(e.message,1)}};
const cdRun=async()=>{if(!CD.id){toast('اختر الصنف',1);return}try{await cdShow()}catch(e){toast(e.message,1)}};
A.cardf=()=>{const o=rd();CD.from=o.cfrom||'';CD.to=o.cto||'';CD.wh=o.cwh||'';return cdRun()};
A.cardm=i=>{const t=today(),p=i==='m'?[t.slice(0,8)+'01',t]:i==='y'?[t.slice(0,4)+'-01-01',t]:['',''];CD.from=p[0];CD.to=p[1];CD.wh=($('#m [name=cwh]')||{}).value||'';[['cfrom',p[0]],['cto',p[1]]].forEach(([n,v])=>{const e=$('#m [name='+n+']');if(e)e.value=v});return cdRun()};
dlg.addEventListener('change',e=>{const n=e.target&&e.target.name;if(n==='cit'&&$('#cdb')){if(e.target.value){CD.id=e.target.value;A.cardf()}}else if(n==='cwh'&&CD.id)A.cardf()});
// فتح مستند من داخل الكشف مع زر رجوع إليه بنفس الفترة والمخزن
A.cardd=i=>{A.vd(i);$('#mb').insertAdjacentHTML('afterbegin','<div class="full"><button type="button" class="b o" data-a="cardb">رجوع لكشف حساب الصنف</button></div>')};
A.cardb=async()=>{try{await cdOpen()}catch(e){toast(e.message,1)}};
const cardOut=async x=>{if(!CD.j)return;try{const j=HR.on()?await cdGet(1):CD.j;docOut(cdHtml(j,true),'كشف حساب '+j.item.name,x)}catch(e){toast(e.message,1)}};
A.cardp=()=>cardOut(0);A.cardx=()=>cardOut(1);

/* ---------- عرض مستند + طباعة + عكس ---------- */
const hdr=d=>kv('الرقم',d.no)+kv('النوع',dT(d))+kv('الحالة',d.st)+kv('التاريخ',d.date)+(d.wh?kv(d.type=='TRF'?'من مخزن':'المخزن',whn(d.wh)):'')+(d.wh2?kv('إلى مخزن',whn(d.wh2)):'')+(d.refNo?kv('المرجع',d.refNo):'')+(d.party?kv(['GRN','PRT','PGR'].includes(d.type)?'المورد':'الجهة / المستلم',d.type=='REQ'?dpl(d.party):d.party):'')+(d.proj?kv('المشروع',pjl(d.proj)):'')+(d.dn?kv(d.type=='PRT'?'من استلام':'رقم إذن التسليم',d.dn):'')+kv('أعدّه',d.byName)+(d.actBy?kv('آخر إجراء بواسطة',d.actBy):'')+(d.reason?kv('السبب / الملاحظة',d.reason):'')+(d.rev?kv('العكس',String(d.rev).split('|').slice(1).join(' — ')):'');
A.vd=i=>{const d=vdoc(i),m={REQ:'req',ISS:'iss',GRN:'grn',TRF:'trf',CNT:'cnt',OPN:'opn',DNI:'opn'}[d.type]||'iss';
  const it=d.type=='REQ'?d.items.map((x,n)=>Object.assign({},x,{i:(d.iss||[])[n]||0})):d.items;
  mdl(dT(d)+' '+d.no,hdr(d)+`<div class="full" style="overflow-x:auto">${lines(it,m=='req'?'req':m)}</div>`+(d.note?`<div class="full"><label>ملاحظات</label>${esc(d.note)}</div>`:'')+attBox(d.type=='REQ'?'REQ':'DOC',d.id)+`<div class="full">${btn('pd',d.id,'طباعة','g')} ${btn('pdx',d.id,'Excel','g')}</div>`,null)};
A.pd=(i,x)=>{const d=vdoc(i),m={ISS:'iss',GRN:'grn',TRF:'trf',REQ:'req',CNT:'cnt',OPN:'opn',DNI:'opn'}[d.type]||'iss',cost=IV().cost;
  const it=d.type=='REQ'?d.items.map((x,n)=>Object.assign({},x,{i:(d.iss||[])[n]||0})):d.items;
  const P=(l,t)=>t?`<p><b>${l}:</b> ${esc(t)}</p>`:'';
  docOut(printHead(dT(d))+`<div class="g"><div>${P('الرقم',d.no)+P('التاريخ',d.date)+P('الحالة',d.st)}</div><div>${P(d.type=='TRF'?'من مخزن':'المخزن',d.wh?whn(d.wh):'')+P('إلى مخزن',d.wh2?whn(d.wh2):'')}</div><div>${P('المرجع',d.refNo)+P(['GRN','PRT','PGR'].includes(d.type)?'المورد':'الجهة / المستلم',d.type=='REQ'?dpl(d.party):d.party)}</div><div>${P('المشروع',pjl(d.proj))+P(d.type=='PRT'?'من استلام':'رقم إذن التسليم',d.dn)}</div></div>`+lines(it,m)+(d.note?`<p><b>ملاحظات:</b> ${esc(d.note)}</p>`:'')+`<div class="sg"><div>أعدّه<br>${esc(d.byName)}</div><div>أمين المخزن</div><div>المستلم / المعتمد</div></div>`+printFoot(),dT(d)+' '+d.no,x)};
A.pdx=i=>A.pd(i,1);
// عكس الرصيد الافتتاحي: كل البنود أو بنود محددة لتصحيحها ثم إعادة تسجيلها
const revOpn=d=>{const L=d.items.map((x,n)=>({...x,n})).filter(x=>!x.rv);
  revMdl('عكس رصيد افتتاحي '+d.no,`<div class="full mu">حدّد البنود التي سُجّلت خطأً: تخرج من المخزن بنفس كميتها وقيمتها ويُعكس قيدها، ثم سجّلها من جديد بالكمية أو التكلفة الصحيحة. البند الذي صُرف منه لا يُعكس؛ صحّح كميته بالجرد.</div><div class="full" style="overflow-x:auto"><table id="orv"><thead><tr><th><input type="checkbox" checked title="تحديد الكل" onchange="this.closest('table').querySelectorAll('tbody input').forEach(e=>{if(COL.on(e.closest('tr')))e.checked=this.checked})"></th><th>الصنف</th><th>الكمية</th>${IV().cost?'<th>تكلفة الوحدة</th>':''}<th>الصلاحية</th></tr></thead><tbody>${L.map(x=>`<tr><td><input type="checkbox" value="${x.n}" checked></td><td>${esc(iname(x.item))}</td><td>${q3(x.q)} ${esc(unit(x.item))}</td>${IV().cost?`<td>${f(x.c)}</td>`:''}<td>${esc(x.exp)||'—'}</td></tr>`).join('')}</tbody></table></div>`+fld('سبب العكس (إلزامي)','reason','','ta','full'),'reverseDoc',{id:d.id},
   o=>{const r=o.reason.trim(),k=$$('#orv tbody input:checked').filter(e=>COL.on(e.closest('tr'))).map(e=>+e.value);if(!k.length){toast('حدّد بندًا واحدًا على الأقل',1);return false}if(!r){toast('اكتب سبب العكس',1);return false}return run('reverseDoc',{id:d.id,reason:r,lines:k,revDate:o.revDate},'تم عكس '+k.length+' بند').then(z=>z!==false)},'تأكيد العكس')};
A.rev=i=>{const d=vdoc(i);if(d.type==='OPN')return revOpn(d);mdl('عكس '+dT(d)+' '+d.no,`<div class="full mu">يُنشئ حركة عكسية في دفتر المخزون (لا يحذف المستند الأصلي) ${d.type=='GRN'?'ويعيد الكمية لأمر التوريد':d.type=='PRT'?'وتعود الكمية للمخزن والمستحق للمورد':d.refId?'ويعيد حالة طلب الصرف':''}.</div>`+fld('سبب العكس (إلزامي)','reason','','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب سبب العكس',1);return false}return run('reverseDoc',{id:i,reason:r},'تم عكس المستند')},'تأكيد العكس')};
const rvBtn=d=>isM()&&d.st=='مرحّل'&&!(d.type=='ISS'&&/^(SINV|INK|AID)/.test(d.refNo||''))?btn('rev',d.id,'عكس','r'):'';

/* ---------- طلبات الصرف ---------- */
V.i_req=()=>{const me=D.user.username,can=['admin','manager','storekeeper','requester'].includes(roleOf());
  return head('طلبات الصرف',can?'nreq':'','+ طلب صرف جديد')+`<div class="box">${tbl(['الرقم','التاريخ','الطالب','الجهة','المشروع','البنود','نسبة الصرف','الحالة','إجراءات'],docs('REQ').map(x=>{const own=x.by==me;let b=btn('vd',x.id,'عرض','o');
    if(x.st=='جديد'&&wfOk('REQ',x.id,isM()&&(!own||is('admin'))))b+=btn('rok',x.id,'اعتماد')+btn('rrj',x.id,'رفض','r');
    if((own||is('admin'))&&['جديد','مرفوض'].includes(x.st))b+=btn('nreq',x.id,x.st=='مرفوض'?'تعديل وإعادة إرسال':'تعديل','o');
    if(['معتمد','مصروف جزئيًا'].includes(x.st)&&ro())b+=btn('iss',x.id,'صرف','g');
    if(x.st=='جديد'||x.st=='مرفوض'){if(own||isM())b+=btn('rcn',x.id,'إلغاء','o')}else if(x.st=='معتمد'&&isM())b+=btn('rcn',x.id,'إلغاء','o');
    b+=btn('pd',x.id,'طباعة','g')+(can?btn('creq',x.id,'نسخ','o'):'');
    const tq=x.items.reduce((s,z)=>s+(+z.q||0),0),ti=(x.iss||[]).reduce((s,z)=>s+(+z||0),0);
    return[x.no,x.date,esc(x.byName),esc(x.type=='REQ'||!x.type?dpl(x.party):x.party),esc(pjl(x.proj)),x.items.length,['معتمد','مصروف جزئيًا','مصروف'].includes(x.st)?pgb(ti,tq):'—',st(x.st)+(x.st=='مرفوض'&&x.reason?`<br><small class="mu">${esc(x.reason)}</small>`:''),b]}))}</div>`};
A.creq=i=>A.nreq('',i);
A.nreq=(i,cp)=>{const src=cp?vdoc(cp):null,x=i?vdoc(i):{items:src?src.items.map(z=>({item:z.item,q:z.q})):[],party:src?src.party:(D.user.dept||''),proj:src?src.proj:'',note:src?src.note:'',date:today()};mdl(i?'تعديل طلب صرف':cp?'طلب صرف (نسخة من '+src.no+')':'طلب صرف جديد',dsl('الجهة / القسم الطالب',x.party)+fld('التاريخ','date',x.date,'date')+psl('المشروع / البرنامج',x.proj,'full')+led('q',x.items)+fld('ملاحظات','note',x.note,'ta','full'),()=>{const o=rd(),it=lget().filter(z=>z.item||z.q!=='');
  if(!o.dept.trim()||!it.length){toast('أدخل الجهة وصنفًا واحدًا على الأقل',1);return false}if(it.some(z=>!z.item||!(+z.q>0))){toast('اختر الصنف وأدخل كمية أكبر من صفر لكل بند',1);return false}
  return run('saveReq',{...o,items:it.map(z=>({item:z.item,q:+z.q})),id:i||undefined,ver:x.ver},'تم حفظ الطلب')})};
A.rok=async i=>{if(await ask('اعتماد طلب الصرف؟'))run('decideReq',{id:i,ver:vdoc(i).ver,decision:'معتمد'},'تم اعتماد الطلب')};
A.rrj=i=>mdl('رفض طلب الصرف '+vdoc(i).no,fld('سبب الرفض (إلزامي)','reason','','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب سبب الرفض',1);return false}return run('decideReq',{id:i,ver:vdoc(i).ver,decision:'مرفوض',reason:r},'تم رفض الطلب')},'تأكيد الرفض');
A.rcn=async i=>{if(await ask('تأكيد إلغاء طلب الصرف؟'))run('cancelReq',{id:i,ver:vdoc(i).ver},'تم إلغاء الطلب')};

/* ---------- الصرف (ISS) ---------- */
V.i_iss=()=>head('أذون الصرف',isM()||(ro()&&window.wfAsk&&wfAsk('oISS'))?'diss':'','+ صرف مباشر',isM()?`<button class="b o" data-a="dscr" data-i="">إعدام مخزون</button>`:'')+`<div class="box">${tbl(['الرقم','التاريخ','المخزن','الطلب','المستلم / الجهة','الحالة','إجراءات'],docs('ISS').map(x=>[x.no,x.date,esc(whn(x.wh)),esc(x.refNo),esc(x.party),st(x.st),btn('vd',x.id,'عرض','o')+btn('pd',x.id,'طباعة','g')+btn('pdx',x.id,'Excel','g')+rvBtn(x)]))}</div>`;
const whSel=(v)=>sel('المخزن','wh',actWh().filter(w=>iis('admin','manager')||is('admin')||(D.user.wh||[]).includes('*')||(D.user.wh||[]).includes(w.id)).map(w=>[w.id,w.name]),v);
A.iss=i=>{const r=vdoc(i),rem=r.items.map((x,n)=>({item:x.item,rem:Math.round((x.q-((r.iss||[])[n]||0))*1000)/1000})).filter(x=>x.rem>0);
  mdl('صرف على الطلب '+r.no,`<div class="full mu">الجهة: ${esc(dpl(r.party))} — يتم تحديد الكمية المصروفة لكل صنف (الافتراضي = المتبقي من الطلب).</div>`+whSel()+fld('التاريخ','date',today(),'date')+fld('المستلم (اختياري)','party',dpl(r.party))+
  `<div class="full" style="overflow-x:auto"><table id="le" data-mode="iss"><thead><tr><th>الصنف</th><th>الوحدة</th><th>المتبقي بالطلب</th><th>الكمية المصروفة</th></tr></thead><tbody>${rem.map(x=>`<tr data-i="${esc(x.item)}"><td>${esc(iname(x.item))}<input class="li" type="hidden" value="${esc(x.item)}"><div class="sub av"></div></td><td class="un">${esc(unit(x.item))}</td><td>${q3(x.rem)}</td><td><input class="lq" type="number" min="0" step="any" value="${x.rem}" style="width:90px"></td></tr>`).join('')}</tbody></table></div>`+fld('ملاحظات','note','','ta','full'),()=>{const o=rd(),it=$$('#le tbody tr').map(t=>({item:t.dataset.i,q:+t.querySelector('.lq').value||0})).filter(x=>x.q>0);
    if(!o.wh){toast('اختر المخزن',1);return false}if(!it.length){toast('أدخل كمية لصنف واحد على الأقل',1);return false}
    return run('postIssue',{reqId:i,wh:o.wh,date:o.date,party:o.party,note:o.note,items:it},'تم ترحيل إذن الصرف')},'ترحيل الصرف')};
A.diss=()=>mdl('صرف مباشر بدون طلب',`<div class="full mu">${((D.ap||{}).ask||[]).includes('oISS')?'يُرسل للاعتماد، ولا يخرج من المخزن إلا بعد موافقة أصحاب السلسلة. ':''}يتطلب المستلم وسبب الصرف.</div>`+whSel()+fld('التاريخ','date',today(),'date')+fld('المستلم / الجهة','party')+psl('المشروع','')+led('q',[])+fld('سبب الصرف المباشر (إلزامي)','note','','ta','full'),()=>{const o=rd(),it=lget();
  if(!o.wh||!o.party.trim()||!o.note.trim()){toast('اختر المخزن واكتب المستلم وسبب الصرف',1);return false}if(!it.length||it.some(z=>!z.item||!(+z.q>0))){toast('أضف أصنافًا بكميات أكبر من صفر',1);return false}
  return run('postIssue',{...o,items:it.map(z=>({item:z.item,q:+z.q}))},'تم ترحيل إذن الصرف')},((D.ap||{}).ask||[]).includes('oISS')?'إرسال للاعتماد':'ترحيل الصرف');

A.dscr=()=>mdl('إعدام مخزون (تالف / منتهي الصلاحية)',`<div class="full nt w">يخرج من المخزون بقيمته ويُحمَّل على «فروقات المخزون»، ويُسمح فيه بصرف المنتهي (يُسحب المنتهي أولًا). أرفق محضر الإعدام بعد الحفظ من «عرض».</div>`+whSel()+fld('التاريخ','date',today(),'date')+fld('لجنة / جهة الإعدام','party','لجنة الإعدام')+led('q',[])+fld('السبب (إلزامي)','note','','ta','full'),()=>{const o=rd(),it=lget();
  if(!o.wh||!o.party.trim()||!o.note.trim()){toast('اختر المخزن واكتب الجهة والسبب',1);return false}if(!it.length||it.some(z=>!z.item||!(+z.q>0))){toast('أضف أصنافًا بكميات أكبر من صفر',1);return false}
  return run('postIssue',{...o,scrap:true,items:it.map(z=>({item:z.item,q:+z.q}))},'تم ترحيل إذن الإعدام')},'ترحيل الإعدام');

/* ---------- الاستلام (GRN) ---------- */
V.i_grn=()=>head('الاستلام المخزني',ro()?'ngrn':'','+ استلام من أمر توريد')+`<div class="box">${tbl(['الرقم','التاريخ','المخزن','أمر التوريد','المورد','إذن التسليم','الحالة','إجراءات'],docs('GRN').map(x=>[x.no,x.date,esc(whn(x.wh)),esc(x.refNo),esc(x.party),esc(x.dn),st(x.st),btn('vd',x.id,'عرض','o')+btn('pd',x.id,'طباعة','g')+btn('pdx',x.id,'Excel','g')+(ro()&&x.st=='مرحّل'?btn('nprt',x.id,'مرتجع للمورد','o'):'')+rvBtn(x)]))}</div>`+prtBox()+(docs('PGR').length?`<div class="box"><h3>استلام من فواتير شراء مباشرة</h3>${tbl(['الرقم','التاريخ','المخزن','الفاتورة','المورد','الحالة','إجراءات'],docs('PGR').map(x=>[x.no,x.date,esc(whn(x.wh)),esc(x.refNo),esc(x.party),st(x.st),btn('vd',x.id,'عرض','o')+btn('pd',x.id,'طباعة','g')]))}</div>`:'')+(docs('SRT').length?`<div class="box"><h3>مرتجعات مبيعات</h3>${tbl(['الرقم','التاريخ','المخزن','المرتجع','العميل','الحالة','إجراءات'],docs('SRT').map(x=>[x.no,x.date,esc(whn(x.wh)),esc(x.refNo),esc(x.party),st(x.st),btn('vd',x.id,'عرض','o')+btn('pd',x.id,'طباعة','g')]))}</div>`:'')+(docs('DNI').length?`<div class="box"><h3>استلام تبرعات عينية (من مديول التبرعات)</h3>${tbl(['الرقم','التاريخ','المخزن','التبرع','المتبرع','الحالة','إجراءات'],docs('DNI').map(x=>[x.no,x.date,esc(whn(x.wh)),esc(x.refNo),esc(x.party),st(x.st),btn('vd',x.id,'عرض','o')+btn('pd',x.id,'طباعة','g')+btn('pdx',x.id,'Excel','g')]))}<p class="mu">تُنشأ هذه المستندات تلقائيًا عند اعتماد تبرع عيني، وتُلغى بإلغاء التبرع نفسه.</p></div>`:'');
/* مرتجع للمورد من استلام مرحّل */
const prtBox=()=>docs('PRT').length?`<div class="box"><h3>مرتجعات الموردين</h3>${tbl(['الرقم','التاريخ','المخزن','من استلام','أمر التوريد','المورد','السبب','الحالة','إجراءات'],docs('PRT').map(x=>[x.no,x.date,esc(whn(x.wh)),esc(x.dn),esc(x.refNo),esc(x.party),esc(x.note),st(x.st),btn('vd',x.id,'عرض','o')+btn('pd',x.id,'طباعة','g')+btn('pdx',x.id,'Excel','g')+rvBtn(x)]))}</div>`:'';
A.nprt=async i=>{let j;try{j=await api('prtInfo',{id:i})}catch(e){toast(e.message,1);return}const g=vdoc(i);
  if(!j.lines.some(l=>l.max>0)){toast('لا توجد كميات قابلة للإرجاع من هذا الاستلام',1);return}
  mdl('مرتجع للمورد من '+j.no,kv('المورد',g.party)+kv('أمر التوريد',g.refNo)+kv('المخزن',whn(g.wh))+fld('تاريخ المرتجع','date',today(),'date')
   +`<div class="full"><table id="ptl"><thead><tr><th>البند</th><th>المستلم</th><th>سبق إرجاعه</th><th>المتاح للإرجاع</th><th>الكمية المرتجعة</th></tr></thead><tbody>${j.lines.map(l=>`<tr data-pl="${l.pl}"><td>${esc(l.d)}<br><small class="mu">${esc(l.code||'')} ${esc(l.name||'')}${l.ns?' (غير مخزني)':''}</small></td><td>${q3(l.q)} ${esc(l.u||'')}</td><td>${q3(l.ret)}</td><td>${q3(l.max)}</td><td><input type="number" min="0" max="${l.max}" step="any" style="width:110px"${l.max>0?'':' disabled'}></td></tr>`).join('')}</tbody></table></div>`
   +sel('ماذا بعد الإرجاع؟','again',j.inv?[['false','خصم القيمة من مستحق المورد']]:[['true','المورد سيورّد بديلًا (يبقى الأمر مفتوحًا للاستلام)'],['false','خصم القيمة من مستحق المورد نهائيًا']],j.inv?'false':'true','full')+(j.inv?'<div class="full mu">الاستلام مفوتر، فيُسجَّل المرتجع كخصم من مستحق المورد.</div>':'')
   +fld('سبب الإرجاع (إلزامي)','note','','ta','full')+`<div class="full mu">تخرج الكمية من المخزن بمتوسط تكلفتها، ويُخصم من المورد سعر الشراء مع ضريبته، والفرق على «فروق أسعار المشتريات».${j.lines.some(l=>l.ns)?' البند غير المخزني يُخصم من المصروف الذي حُمِّل عليه.':''}</div>`,
   ()=>{const o=rd(),L=$$('#ptl tbody tr').map(r=>({pl:+r.dataset.pl,q:+r.querySelector('input').value||0})).filter(x=>x.q>0);if(!L.length){toast('أدخل كمية مرتجعة لبند واحد على الأقل',1);return false}if(!o.note.trim()){toast('اكتب سبب الإرجاع',1);return false}
    return run('postPrt',{grn:i,date:o.date,again:o.again,note:o.note,lines:L},'تم ترحيل المرتجع')},'ترحيل المرتجع')};
A.ngrn=()=>{const P=IV().pos;if(!P.length){toast('لا توجد أوامر توريد معتمدة بانتظار الاستلام',1);return}
  mdl('استلام مخزني من أمر توريد',sel('أمر التوريد','poId',[['','— اختر أمر التوريد —']].concat(P.map(p=>[p.id,p.no+' — '+p.sup+(p.st=='مستلم جزئيًا'?' (جزئي)':'')])),P.length==1?P[0].id:'','full')+whSel()+fld('التاريخ','date',today(),'date')+fld('رقم إذن تسليم المورد','dn')+`<div class="full" id="gl"></div>`+fld('ملاحظات','note','','ta','full'),()=>{const o=rd(),ls=$$('#gl tbody tr').map(r=>({pl:+r.dataset.pl,q:+r.querySelector('.gq').value||0,item:r.querySelector('.gi').value,kind:r.querySelector('.gk').value,life:+r.querySelector('.gl').value||0,cf:+r.querySelector('.gc').value||1,...lotGet(r)})).filter(x=>x.q>0);
    if(!o.poId||!o.wh){toast('اختر أمر التوريد والمخزن',1);return false}if(!ls.length){toast('أدخل كمية مستلمة لبند واحد على الأقل',1);return false}
    const bad=ls.find(x=>!x.item&&!x.kind);if(bad){toast('اربط كل بند مستلم بصنف، أو اختر له معالجة (صنف جديد / خدمة / مستهلك)',1);return false}
    const nl=ls.find(x=>!x.item&&x.kind==='nw:أصل'&&!(x.life>0));if(nl){toast('حدّد العمر الإنتاجي (بالأشهر) للأصل الجديد',1);return false}
    const nx=ls.find(x=>x.item&&itm(x.item).track&&!x.exp&&!(itm(x.item).shelf>0));if(nx){toast('أدخل تاريخ صلاحية الصنف '+itm(nx.item).name,1);return false}
    return run('postGrn',{poId:o.poId,wh:o.wh,date:o.date,dn:o.dn,note:o.note,lines:ls.map(x=>{const o2={pl:x.pl,q:x.q,cf:x.cf,lot:x.lot,exp:x.exp};if(x.item)o2.item=x.item;else if(x.kind.startsWith('nw:'))o2.nw={type:x.kind.slice(3),life:x.life};else{o2.ns=true;o2.kind=x.kind.slice(4)}return o2})},'تم ترحيل الاستلام')},'ترحيل الاستلام');
  A.grnFill()};
const grnRow=r=>{const gi=r.querySelector('.gi'),it=itm(gi.value),t=gi.value?ityp(it):'',k=r.querySelector('.gk');r.querySelector('.gt').innerHTML=gi.value?`<span class="mu">النوع: ${esc(t)} — ${t==='مخزني'?'يدخل المخزن':t==='أصل'?'أصل ثابت':'مصروف'}</span>`:'';k.disabled=!!gi.value;if(gi.value)k.value='';r.querySelector('.gl').hidden=!(k.value==='nw:أصل');
  const lx=r.querySelector('.ltc');if(lx&&lx.dataset.i!==gi.value){lx.dataset.i=gi.value;lx.innerHTML=lotCell(it);const c=r.querySelector('.gc');c.value=ucf(it,r.dataset.u)}};
dlg.addEventListener('change',e=>{const r=e.target&&e.target.closest&&e.target.closest('#gl tr[data-pl]');if(r&&(e.target.classList.contains('gi')||e.target.classList.contains('gk')))grnRow(r)});
A.grnFill=()=>{const g=$('#gl');if(!g)return;const id=($('#m [name=poId]')||{}).value,p=IV().pos.find(x=>x.id==id);if(!p){g.innerHTML='';return}
  const rec=p.rec||[];
  g.innerHTML=`<div style="overflow-x:auto"><table><thead><tr><th>البيان</th><th>المطلوب</th><th>المستلم سابقًا</th><th>المتبقي</th><th>الكمية المستلمة الآن</th><th>الصنف (من الدليل)</th><th>إن لم يكن له صنف</th><th>معامل التحويل</th><th>التشغيلة / الصلاحية</th></tr></thead><tbody>${p.items.map((x,n)=>{const r=rec[n]||0,m=Math.max(0,Math.round((x.q-r)*1000)/1000);
    return `<tr data-pl="${n}" data-u="${esc(x.u)}"><td>${esc(x.d)}<br><small class="mu">${esc(x.u)}</small></td><td>${q3(x.q)}</td><td>${q3(r)}</td><td>${q3(m)}</td><td><input class="gq" type="number" min="0" step="any" value="${m}" style="width:90px"></td><td><select class="gi" style="min-width:170px">${iopts(x.it,true)}</select><div class="sub gt"></div></td><td><select class="gk" style="min-width:170px"><option value="">— اختر المعالجة —</option><option value="nw:مخزني">+ صنف مخزني جديد (يدخل المخزن)</option><option value="nw:مستهلك">+ صنف مستهلك جديد (مصروف)</option><option value="nw:أصل">+ أصل ثابت جديد</option><option value="svc:خدمة">خدمة (مصروف خدمات)</option><option value="svc:مستهلك">مستهلك بدون صنف (مصروف مواد)</option></select> <input class="gl" type="number" min="1" placeholder="العمر بالأشهر" style="width:90px" hidden></td><td><input class="gc" type="number" min="0" step="any" value="1" style="width:70px" title="كم وحدة مخزنية تساوي وحدة الشراء الواحدة"></td><td class="ltc"></td></tr>`}).join('')}</tbody></table><p class="mu">معامل التحويل: عدد وحدات المخزن لكل وحدة شراء (مثال: الشراء بالكرتونة والمخزن بالقطعة → 12). التكلفة تُحسب تلقائيًا من سعر أمر التوريد.</p><p class="mu">نوع الصنف هو الذي يحدد القيد: المخزني → المخزون، المستهلك والخدمة → مصروف، الأصل → الأصول الثابتة. البند بلا صنف (مثل «شاكوش» جديد) اختر له «+ صنف جديد» ليُكوَّد ويُوجَّه صحيحًا.</p></div>`;$$('#gl tr[data-pl]').forEach(r=>{const x=p.items[+r.dataset.pl]||{};if(x.rt==='exp'&&!x.it)r.querySelector('.gk').value='svc:خدمة';grnRow(r)})};

/* ---------- التحويل بين المخازن ---------- */
V.i_trf=()=>{const me=D.user.username;return head('التحويل بين المخازن',ro()?'ntrf':'','+ تحويل جديد')+`<div class="box">${tbl(['الرقم','التاريخ','من','إلى','الحالة','إجراءات'],docs('TRF').map(x=>{let b=btn('vd',x.id,'عرض','o')+btn('pd',x.id,'طباعة','g')+btn('pdx',x.id,'Excel','g');
  if(x.st=='مسودة'&&wfOk('TRF',x.id,ro()))b+=btn('tsd',x.id,'إرسال');
  if(ro()){if(x.st=='مسودة')b+=btn('ntrf',x.id,'تعديل','o');if(x.st=='مرسل')b+=btn('trc',x.id,'تأكيد الاستلام','g');
    if(x.st=='مسودة'&&(x.by==me||isM()))b+=btn('tcn',x.id,'إلغاء','o');if(x.st=='مرسل'&&isM())b+=btn('tcn',x.id,'إلغاء (إرجاع للمصدر)','o')}
  return[x.no,x.date,esc(whn(x.wh)),esc(whn(x.wh2)),st(x.st),b]}))}</div>`};
A.ntrf=i=>{const x=i?vdoc(i):{items:[],date:today()};const o=actWh().map(w=>[w.id,w.name]);
  mdl(i?'تعديل تحويل':'تحويل مخزني جديد',sel('من مخزن','wh',o.filter(a=>whSel(0).includes('value="'+a[0]+'"')),x.wh)+sel('إلى مخزن','wh2',o,x.wh2)+fld('التاريخ','date',x.date,'date')+led('q',x.items)+fld('ملاحظات','note',x.note,'ta','full'),()=>{const v=rd(),it=lget();
    if(!v.wh||!v.wh2||v.wh==v.wh2){toast('اختر مخزنين مختلفين',1);return false}if(!it.length||it.some(z=>!z.item||!(+z.q>0))){toast('أضف أصنافًا بكميات أكبر من صفر',1);return false}
    return run('saveTrf',{...v,items:it.map(z=>({item:z.item,q:+z.q})),id:i||undefined,ver:x.ver},'تم حفظ التحويل')})};
A.tsd=async i=>{if(await ask('إرسال التحويل؟ سيُخصم من المخزن المصدر فورًا.'))run('sendTrf',{id:i,ver:vdoc(i).ver},'تم إرسال التحويل')};
A.trc=async i=>{if(await ask('تأكيد استلام التحويل في المخزن المستلم؟'))run('receiveTrf',{id:i,ver:vdoc(i).ver},'تم استلام التحويل')};
A.tcn=async i=>{const d=vdoc(i);if(d.st=='مسودة'){if(await ask('إلغاء التحويل؟'))run('cancelTrf',{id:i,ver:d.ver},'تم الإلغاء');return}
  mdl('إلغاء التحويل '+d.no,fld('سبب الإلغاء (إلزامي)','reason','','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب سبب الإلغاء',1);return false}return run('cancelTrf',{id:i,ver:d.ver,reason:r},'تم الإلغاء وإرجاع الكميات')},'تأكيد الإلغاء')};

/* ---------- الجرد ---------- */
V.i_cnt=()=>{const me=D.user.username;return head('الجرد',ro()?'ncnt':'','+ جرد جديد')+`<div class="box">${tbl(['الرقم','التاريخ','المخزن','الحالة','إجراءات'],docs('CNT').map(x=>{let b=btn('vd',x.id,'عرض','o');
  if(ro()&&['مسودة','مرفوض'].includes(x.st)&&(x.by==me||isM()))b+=btn('ncnt',x.id,'تعديل','o')+btn('csb',x.id,'تقديم للاعتماد');
  if(x.st=='مقدم'&&wfOk('CNT',x.id,isM()&&(x.by!=me||is('admin'))))b+=btn('cok',x.id,'اعتماد وترحيل')+btn('crj',x.id,'رفض','r');
  return[x.no,x.date,esc(whn(x.wh)),st(x.st)+(x.st=='مرفوض'&&x.reason?`<br><small class="mu">${esc(x.reason)}</small>`:''),b]}))}</div>`};
A.ncnt=i=>{const x=i?vdoc(i):{items:[],date:today()};
  mdl(i?'تعديل جرد':'جرد جديد',`<div class="full mu">الرصيد الدفتري يُسحب لحظة الحفظ. أدخل الكمية الفعلية بعد العد.</div>`+whSel(x.wh)+fld('التاريخ','date',x.date,'date')+`<div class="full"><button type="button" class="b o s" onclick="cfill()">تعبئة بكل أصناف المخزن المختار</button></div>`+led('cnt',x.items)+fld('ملاحظات','note',x.note,'ta','full'),()=>{const o=rd(),it=lget();
    if(!o.wh){toast('اختر المخزن',1);return false}if(!it.length||it.some(z=>!z.item||z.cnt===''||!(+z.cnt>=0))){toast('اختر الصنف وأدخل الكمية الفعلية لكل بند',1);return false}
    return run('saveCnt',{...o,items:it.map(z=>({item:z.item,cnt:+z.cnt})),id:i||undefined,ver:x.ver},'تم حفظ الجرد')})};
window.cfill=()=>{const w=($('#m [name=wh]')||{}).value;if(!w){toast('اختر المخزن أولًا',1);return}const its=IV().items.filter(i=>stk(w,i.id)>0);
  if(!its.length){toast('لا توجد أصناف ذات رصيد في هذا المخزن',1);return}$('#le tbody').innerHTML=its.map(i=>lrow('cnt',{item:i.id})).join('');icalc()};
A.csb=async i=>{if(await ask('تقديم الجرد للاعتماد؟'))run('submitCnt',{id:i,ver:vdoc(i).ver},'تم تقديم الجرد')};
A.cok=async i=>{if(await ask('اعتماد الجرد وترحيل فروقه على المخزون؟'))run('decideCnt',{id:i,ver:vdoc(i).ver,decision:'مرحّل'},'تم اعتماد الجرد وترحيل الفروق')};
A.crj=i=>mdl('رفض الجرد '+vdoc(i).no,fld('سبب الرفض (إلزامي)','reason','','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب سبب الرفض',1);return false}return run('decideCnt',{id:i,ver:vdoc(i).ver,decision:'مرفوض',reason:r},'تم رفض الجرد')},'تأكيد الرفض');

/* ---------- الأصناف ---------- */
let IF={t:'',c:'',a:'1'};
window.itF=(k,v)=>{IF[k]=v;render()};
const cats=()=>[...new Set(IV().items.map(i=>i.cat).filter(Boolean))].sort();
V.i_items=()=>{const L=IV().items.filter(i=>(!IF.t||ityp(i)===IF.t)&&(!IF.c||i.cat===IF.c)&&(IF.a===''||String(+i.active)===IF.a)),x=(D.sup2&&D.sup2.x)||{};
  const flt=`<select onchange="itF('t',this.value)"><option value="">كل الأنواع</option>${ITYPES.map(t=>`<option${IF.t===t?' selected':''}>${t}</option>`).join('')}</select><select onchange="itF('c',this.value)"><option value="">كل التصنيفات</option>${cats().map(t=>`<option${IF.c===t?' selected':''}>${esc(t)}</option>`).join('')}</select><select onchange="itF('a',this.value)">${[['1','النشطة'],['0','الموقوفة'],['','الكل']].map(t=>`<option value="${t[0]}"${IF.a===t[0]?' selected':''}>${t[1]}</option>`).join('')}</select><button class="b o" data-a="card" data-i="">كشف حساب صنف</button><button class="b o" data-a="lbls" data-i="">ملصقات باركود</button>${isM()?'<button class="b o" data-a="itops" data-i="">سجل تغيير الوحدات والنقل</button>':''}`;
  return head('دليل الأصناف',ro()?'nitm':'','+ صنف جديد',flt)+`<div class="box">${tbl(['الكود','الصنف','النوع','التصنيف','الوحدة','الباركود','الحد الأدنى','الأقصى','الرصيد','تحت التوريد','الحالة',''],L.map(i=>{const m=ityp(i)==='مخزني',q=stk('',i.id);return[esc(i.code),`<b>${esc(i.name)}</b>${i.track?'<br><small class="mu">يُتتبَّع بالصلاحية</small>':''}`,esc(ityp(i)),esc(i.cat)||'—',esc(i.unit)+(i.u2?`<br><small class="mu">${esc(i.u2)} = ${q3(i.cf2)}</small>`:''),esc(i.bar)||'—',m?q3(i.min):'—',m&&i.max?q3(i.max):'—',m?(i.min>0&&q<=i.min?`<b style="color:var(--er)">${q3(q)}</b>`:q3(q)):'—',m&&x[i.id]&&x[i.id].o?q3(x[i.id].o):'—',st(i.active?'نشط':'موقوف'),(isM()?btn('nitm',i.id,'تعديل','o'):'')+btn('card',i.id,'كشف حساب','g')+(isM()?btn('itmv',i.id,'نقل الحركات','o'):'')+(ro()?btn('citm',i.id,'نسخ','o'):'')+btn('lbls',i.id,'ملصق باركود','o')]}))}</div>`};
const accSee=()=>!!((D.acc&&D.acc.accounts)||[]).length;
const expAccs=(asset)=>((D.acc&&D.acc.accounts)||[]).filter(a=>a.active&&(asset?a.type==='asset'&&!a.cash&&!a.sys:a.type==='expense')).map(a=>[a.id,a.code+' · '+a.name]);
const itmSync=()=>{const t=($('#m [name=type]')||{}).value;$$('#m .it-life').forEach(e=>e.hidden=t!=='أصل');$$('#m .it-acc').forEach(e=>e.hidden=t==='مخزني');$$('#m .it-stk').forEach(e=>e.hidden=t!=='مخزني');const s=$('#m [name=acc]');if(s){const cur=s.value;s.innerHTML=[['','— الحساب الافتراضي للنوع —']].concat(expAccs(t==='أصل')).map(o=>`<option value="${esc(o[0])}"${o[0]==cur?' selected':''}>${esc(o[1])}</option>`).join('')}};
dlg.addEventListener('change',e=>{if(e.target&&e.target.name==='type'&&$('#m .it-life'))itmSync()});
A.citm=i=>A.nitm('',i);
A.nitm=(i,cp)=>{const x=i?itm(i):cp?{...itm(cp),name:'',bar:'',code:''}:{active:true},t=ityp(x),hid=c=>c?'':' hidden',sups=(D.sup||[]);
  mdl(i?'تعديل صنف '+x.code:'صنف جديد',sec('البيانات الأساسية')+fld('اسم الصنف','name',x.name,'text','full f1')+sel('نوع الصنف','type',[['مخزني','مخزني — يدخل المخزن'],['مستهلك','مستهلك — مصروف عند الاستلام'],['خدمة','خدمة'],['أصل','أصل ثابت']],t,'full f1')
   +fld('وحدة القياس','unit',x.unit)+fld('التصنيف','cat',x.cat)+(i?fld('كود الصنف','code',x.code):'')+(i?'<div class="full" id="ucv"></div>':'')+`<div class="it-stk"${hid(t==='مخزني')}>${fld('الباركود','bar',x.bar)}</div>`+fld('سعر البيع الافتراضي','price',x.price||'','number')+(D.inv&&D.inv.cost?`<div class="it-stk"${hid(t==='مخزني')}>${fld('السعر المعياري (لحساب التكلفة)','std',x.std||'','number')}</div>`:'')
   +`<div class="it-acc full f1"${hid(t!=='مخزني')}>${accSee()?sel('الحساب (اختياري)','acc',[['','— الحساب الافتراضي للنوع —']].concat(expAccs(t==='أصل')),x.acc||''):'<div class="mu">يُحمَّل على الحساب المحدد لهذا النوع في الربط المحاسبي، ويمكن للمحاسب تخصيص حساب للصنف.</div>'}</div><div class="it-life"${hid(t==='أصل')}>${fld('العمر الإنتاجي (بالأشهر)','life',x.life||'','number')}</div>`
   +`<div class="it-stk full"${hid(t==='مخزني')}><div class="db">${sec('التخزين وإعادة الطلب')}${fld('الحد الأدنى','min',x.min||0,'number')}${fld('الحد الأقصى (يُطلب حتى يصل إليه)','max',x.max||'','number')}${fld('مضاعف الطلب (أقل كمية تُطلب)','rq',x.rq||'','number')}${fld('مدة التوريد (أيام)','lead',x.lead||'','number')}${sups.length?sel('المورد المعتاد','sup',[['','—']].concat(sups.map(s=>[s.id,s.name])),x.sup||''):''}${fld('مكان التخزين (رف / صف)','bin',x.bin)}${fld('وحدة الشراء (إن اختلفت)','u2',x.u2)}${fld('كم وحدة مخزنية في وحدة الشراء','cf2',x.cf2||'','number')}
     ${sec('الصلاحية')}${sel('تتبع تاريخ الصلاحية','track',[['false','لا'],['true','نعم — إلزامي عند كل استلام']],x.track?'true':'false')}${fld('مدة الصلاحية (أيام)','shelf',x.shelf||'','number')}</div></div>`
   +fld('ملاحظات','note',x.note,'ta','full')+(i?sel('الحالة','active',[['true','نشط'],['false','موقوف']],x.active?'true':'false'):''),
   ()=>{const o=rd();if(!o.name.trim()||!o.unit.trim()){toast('أدخل اسم الصنف والوحدة',1);return false}if(!sups.length)delete o.sup;if(o.type!=='مخزني')['bar','max','rq','lead','sup','bin','u2','cf2','track','shelf'].forEach(k=>delete o[k]);const cv=i?ucGet(o):{};if(!cv)return false;return run('saveItem',{...o,...cv,id:i||undefined},cv.cv?'تم حفظ الصنف وتغيير وحدته':'تم حفظ الصنف').then(r=>r!==false)});if(i)ucWatch(x);
  useList('unit','l_units');useList('cat','l_cats',cats());useList('u2','l_units')};

/* ---------- وحدة الصنف: تغييرها وعليه حركات، ونقل حركات صنف إلى آخر ---------- */
/* كم وحدة مخزنية في وحدة سطر الشراء: وحدة الشراء، أو وحدة سابقة للصنف صدر بها أمر التوريد */
const ucf=(it,u)=>{u=String(u||'').trim();if(!it||!u||u===String(it.unit||'').trim())return 1;return it.u2&&it.cf2>0&&u===String(it.u2).trim()?it.cf2:+(it.uh||{})[u]||1};
/* وحدات معروفة بمعاملها ليُقترح تلقائيًا */
const KU=[['w',1e6,'طن'],['w',1e3,'كجم|كيلو|كيلوجرام|كيلو جرام|ك|ك.ج|kg'],['w',1,'جم|جرام|g'],['v',1e3,'لتر|ل|l'],['v',1,'مل|مللي|ملليلتر|ml'],['n',12,'دستة|درزن'],['n',1,'قطعة|قطعه|حبة|حبه|وحدة|عدد']],kuOf=u=>KU.find(k=>k[2].split('|').map(nz).includes(nz(u)));
const facOf=(a,b,A={},B={})=>{ // معامل مقترح من a إلى b
  if(A.u2&&A.cf2>0&&String(A.u2).trim()===b)return{x:A.cf2,dir:'old'};if(B.u2&&B.cf2>0&&String(B.u2).trim()===a)return{x:B.cf2,dir:'new'};const h=(A.uh||{})[b]||0,g=(B.uh||{})[a]||0;if(g)return g>=1?{x:g,dir:'new'}:{x:r6(1/g),dir:'old'};if(h)return h>=1?{x:h,dir:'old'}:{x:r6(1/h),dir:'new'};
  const p=kuOf(a),q=kuOf(b);if(p&&q&&p[0]===q[0]&&p[1]!==q[1])return p[1]>q[1]?{x:p[1]/q[1],dir:'new'}:{x:q[1]/p[1],dir:'old'};return{x:'',dir:'new'}};
const r6=v=>Math.round(v*1e6)/1e6,facV=c=>+c.x>0?(c.dir==='old'?1/+c.x:+c.x):0;
const facRow=(c,a,b)=>{const[p,q]=c.dir==='old'?[b,a]:[a,b];return `<div class="ufc"><span>1 <b>${esc(p)}</b> =</span><input type="number" min="0" step="any" value="${esc(c.x)}" aria-label="كم ${esc(q)} في ${esc(p)}" oninput="ucX(this.value)"><b>${esc(q)}</b><button type="button" class="b s o" onclick="ucS()">اعكس: 1 ${esc(q)} = ؟ ${esc(p)}</button></div>`};
let UC=null; // {x:الصنف، use، mode، c:{x,dir}، to}
const ucDraw=()=>{const e=$('#ucv');if(!e)return;if(!UC||!UC.use||!UC.use.n){e.innerHTML='';return}const x=UC.x,u=UC.use,o=x.unit,n=UC.to,f0=facV(UC.c),cn=UC.mode==='conv',seg=(k,t,dis)=>`<button type="button" class="${UC.mode===k?'on':''}"${dis?' disabled':''} onclick="ucM('${k}')">${t}</button>`;
  e.innerHTML=`<div class="nt w ucb"><div><b>الصنف مستخدم: ${u.list.filter(z=>z.q).map(z=>esc(z.t)+' '+z.n).join('، ')}</b><p>ماذا يعني تغيير الوحدة من «${esc(o)}» إلى «${esc(n)}»؟</p><div class="seg">${seg('conv','تحويل الكميات بمعامل',u.prod)}${seg('name','تصحيح اسم الوحدة فقط')}</div>
   ${u.prod?'<p class="mu">الصنف منتج تُحسب تكلفته وأوامر إنتاجه على وحدته، فيُصحَّح اسمها فقط.</p>':''}
   ${cn?facRow(UC.c,o,n)+(f0?`${tbl(['المخزن','الرصيد الآن','بعد التغيير'].concat(IV().cost?['القيمة (لا تتغير)','تكلفة الوحدة']:[]),(u.wh.length?u.wh:[]).map(w=>[esc(w.name),q3(w.q)+' '+esc(o),`<b>${q3(w.q*f0)} ${esc(n)}</b>`].concat(IV().cost?[f(w.v),w.q>0?f(w.v/w.q)+' ← '+f(w.v/w.q/f0):'—']:[])))}<p class="mu">تتحول معه الحركات والمستندات والوصفات، وحدود الطلب والأسعار التي لم تغيّرها هنا. أوامر التوريد تبقى كما صدرت للمورد، ويُحسب المستلم منها بالمعامل.</p>`:''):UC.mode==='name'?'<p class="mu">الكميات والقيم تبقى كما هي. اختره إذا كان اسم الوحدة مكتوبًا خطأ والكميات مسجلة صحيحة.</p>':''}</div></div>`};
window.ucM=k=>{UC.mode=k;ucDraw()};window.ucS=()=>{UC.c={x:+UC.c.x>0?'':UC.c.x,dir:UC.c.dir==='old'?'new':'old'};(UC.re||ucDraw)()};
window.ucX=v=>{UC.c.x=v;clearTimeout(UC.t);UC.t=setTimeout(()=>{const i=$('#m .ufc input'),p=i&&document.activeElement===i;(UC.re||ucDraw)();if(p){const j=$('#m .ufc input');if(j){j.focus();const s=j.value;j.value='';j.value=s}}},UC.re?0:450)};
const ucWatch=x=>{UC={x,use:null,mode:'',c:{x:'',dir:'new'},to:x.unit};const i=$('#m [name=unit]');if(!i)return;let t=0;
  const go=async()=>{const me=UC,v=i.value.trim(),ty=($('#m [name=type]')||{}).value||'مخزني';if(!me||me.x!==x)return;if(!v||v===String(x.unit||'').trim()||ty!=='مخزني'){me.to=x.unit;$('#ucv').innerHTML='';return}
    if(!me.use){try{me.use=await api('itemUse',{id:x.id})}catch(e){toast(e.message,1);return}if(me!==UC)return}
    if(me.to!==v){me.to=v;me.c=facOf(String(x.unit||'').trim(),v,x);me.mode=me.use.prod?'name':me.c.x?'conv':''}ucDraw()};
  i.addEventListener('input',()=>{clearTimeout(t);t=setTimeout(go,500)});i.addEventListener('change',()=>{clearTimeout(t);go()})};
/* يرجع بيانات cv للحفظ، أو false إن نقص شيء */
const ucGet=o=>{const x=UC&&UC.x;if(!x||o.type!=='مخزني'||ityp(x)!=='مخزني'||o.unit.trim()===String(x.unit||'').trim()||(UC.use&&!UC.use.n))return{};if(!UC.mode){toast('حدّد معنى تغيير الوحدة: تحويل الكميات أم تصحيح الاسم',1);const e=$('#ucv');if(e)e.scrollIntoView({block:'center'});return false}
  if(UC.mode==='conv'&&!facV(UC.c)){toast('أدخل معامل التحويل بين الوحدتين',1);return false}return{cv:{mode:UC.mode,x:UC.c.x,dir:UC.c.dir}}};

/* نقل الحركات */
let XM=null;const MT={...DT,REQ:'طلب صرف وأذونه',GRN:'استلام من مورد',SINV:'فاتورة مبيعات',MO:'أمر إنتاج',ISS:'إذن صرف / مساعدات'};
const xmSig=()=>JSON.stringify([XM.to,XM.c,XM.mode,[...XM.on].sort(),XM.old]);
const xmData=()=>({from:XM.x.id,to:XM.to,x:XM.c.x,dir:XM.c.dir,mode:XM.mode,docs:[...XM.on],old:XM.mode==='all'?XM.old:'keep'});
const xmBtn=()=>{const b=$('#ms');if(b)b.textContent=XM.ok&&XM.ok===xmSig()?'تنفيذ النقل':'مراجعة النقل'};
const xmHead=()=>{const x=XM.x,t=XM.to?itm(XM.to):null,df=t&&ityp(x)==='مخزني'&&String(t.unit||'').trim()!==String(x.unit||'').trim(),stkT=ityp(x)==='مخزني';
  $('#xmh').innerHTML=(df?`<label>الوحدتان مختلفتان، فما العلاقة بينهما؟</label>${facRow(XM.c,x.unit,t.unit)}`:'')+(stkT?`<label>ما الذي ينتقل؟</label><div class="seg"><button type="button" class="${XM.mode==='all'?'on':''}" onclick="xmM('all')">كل الحركات (دمج الصنفين)</button><button type="button" class="${XM.mode==='docs'?'on':''}" onclick="xmM('docs')">مستندات محددة</button></div>`:'')
   +(XM.mode==='all'?`<p class="mu">ينتقل كل شيء: الحركات والمستندات والوصفات وأوامر التوريد والمساعدات${stkT?'، ويصبح رصيد الصنفين رصيدًا واحدًا':''}.</p>`:'<p class="mu">للمستندات التي سُجّلت على الصنف الخطأ. المرتبط ببعضه ينتقل معًا: الطلب وأذونه، والاستلام ومرتجعه، والفاتورة ومرتجعها.</p>')};
const xmList=()=>{const e=$('#xml');if(!e)return;if(XM.mode!=='docs'){e.innerHTML='';return}if(!XM.L){e.innerHTML='<div class="sk" style="height:120px"></div>';return}
  const q=nz(XM.q||''),L=XM.L.filter(r=>!q||nz([r.no,r.docs.join(' '),MT[r.type]||r.type,r.party,r.date].join(' ')).includes(q)),n=XM.on.size;
  e.querySelector('#xmq')||(e.innerHTML='<div class="xtb"><input type="search" id="xmq" placeholder="بحث برقم المستند أو الجهة أو التاريخ" style="flex:1;min-width:200px" oninput="xmQ(this.value)"><b id="xmn"></b></div><div id="xmt" style="max-height:44vh;overflow:auto"></div>');
  $('#xmn').textContent=n?n+' محدد':'';$('#xmt').innerHTML=L.length?`<table data-plain data-nolz><thead><tr><th></th><th>التاريخ</th><th>المستند</th><th>النوع</th><th>الجهة</th><th>صافي الكمية</th>${IV().cost?'<th>القيمة</th>':''}</tr></thead><tbody>${L.slice(0,300).map(r=>`<tr><td><input type="checkbox" value="${esc(r.k)}"${XM.on.has(r.k)?' checked':''}${r.err?' disabled':''} onchange="xmC(this)" aria-label="${esc(r.no)}"></td><td>${esc(r.date)}</td><td><b>${esc(r.no)}</b>${r.docs.filter(d=>d!==r.no).length?`<br><small class="mu">${esc(r.docs.filter(d=>d!==r.no).slice(0,4).join('، '))}</small>`:''}${r.err?`<br><small class="warn">${esc(r.err)}</small>`:''}</td><td>${esc(MT[r.type]||r.type)}</td><td>${esc(r.party)||'—'}</td><td>${r.q>0?'+':''}${q3(r.q)}</td>${IV().cost?`<td>${f(r.v)}</td>`:''}</tr>`).join('')}</tbody></table>${L.length>300?'<p class="mu">يظهر أحدث 300؛ استخدم البحث للوصول إلى غيرها.</p>':''}`:'<div class="empty">لا توجد حركات مطابقة</div>'};
const xmPrev=()=>{const e=$('#xmp');if(!e)return;if(XM.err){e.innerHTML=`<div class="nt e"><span>${svg('warn',18)}</span><span>${esc(XM.err)}</span></div>`;return}const j=XM.ok===xmSig()&&XM.j;if(!j){e.innerHTML='';return}
  const x=XM.x,t=itm(XM.to),side=(nm,un,a,b)=>[...new Set(a.wh.concat(b.wh).map(w=>w.wh))].map(w=>{const p=a.wh.find(z=>z.wh===w)||{q:0,v:0},n=b.wh.find(z=>z.wh===w)||{q:0,v:0};return[`<b>${esc(nm)}</b>`,esc((a.wh.concat(b.wh).find(z=>z.wh===w)||{}).name),q3(p.q)+' '+esc(un),`<b>${q3(n.q)} ${esc(un)}</b>`].concat(IV().cost?[f(p.v),`<b>${f(n.v)}</b>`]:[])}),R=side(x.name,x.unit,j.a0,j.a1).concat(side(t.name,t.unit,j.b0,j.b1));
  e.innerHTML=`<h4 style="margin:12px 0 6px">نتيجة النقل قبل التنفيذ</h4>${R.length?tbl(['الصنف','المخزن','الرصيد الآن','الرصيد بعد النقل'].concat(IV().cost?['القيمة الآن','القيمة بعد النقل']:[]),R):''}<p>ينتقل: ${j.n?`<b>${j.n}</b> حركة مخزون، و`:''}${j.list.map(z=>esc(z.t)+' '+z.n).join('، ')||'لا مستندات أخرى'}.${j.old?' ثم '+esc(j.old.replace(/^حُذف/,'يُحذف').replace(/^أُوقف/,'يُوقف'))+'.':''}</p>${j.note.map(n=>`<p class="mu">• ${esc(n)}</p>`).join('')}`};
const xmRe=()=>{xmHead();xmList();xmPrev();xmBtn()};
window.xmM=k=>{XM.mode=k;XM.err='';if(k==='docs'&&!XM.L){const me=XM;api('itemMoves',{id:XM.x.id}).then(j=>{if(me!==XM)return;XM.L=j.rows;xmRe()}).catch(e=>{if(me===XM){XM.err=e.message;xmRe()}})}xmRe();const o=$('#m [name=old]');if(o)o.closest('div').hidden=k!=='all'};
window.xmQ=v=>{XM.q=v;clearTimeout(XM.t);XM.t=setTimeout(xmList,200)};window.xmC=e=>{e.checked?XM.on.add(e.value):XM.on.delete(e.value);$('#xmn').textContent=XM.on.size?XM.on.size+' محدد':'';XM.err='';xmPrev();xmBtn()};
A.itmv=i=>{const x=itm(i),T=IV().items.filter(z=>z.active&&z.id!==i&&ityp(z)===ityp(x)),q=stk('',i);if(!T.length){toast('لا يوجد صنف آخر نشط من نفس النوع لنقل الحركات إليه',1);return}
  XM={x,to:'',c:{x:'',dir:'new'},mode:'all',on:new Set(),old:'stop',L:null,ok:'',j:null,err:''};UC={c:XM.c,re:()=>{XM.c=UC.c;XM.err='';const p=$('#m .ufc');if(p&&document.activeElement&&p.contains(document.activeElement)&&document.activeElement.tagName==='INPUT'){xmPrev();xmBtn()}else xmRe()}};
  mdl('نقل حركات صنف',kv('من الصنف',x.code+' · '+x.name)+(ityp(x)==='مخزني'?kv('رصيده الآن',q3(q)+' '+x.unit):kv('النوع',ityp(x)))+sel('إلى الصنف','to',[['','— اختر الصنف الصحيح —']].concat(T.map(z=>[z.id,z.code+' · '+z.name+' ('+z.unit+')'])),'','full fl2')+'<div class="full" id="xmh"></div><div class="full" id="xml"></div>'
   +sel('الصنف القديم بعد النقل','old',[['stop','إيقافه (يبقى في الدليل موقوفًا)'],['del','حذفه من الدليل'],['keep','إبقاؤه نشطًا']],'stop')+fld('سبب النقل (إلزامي)','reason','','text','full')+'<div class="full" id="xmp"></div>',
   async()=>{const o=rd();if(!XM.to){toast('اختر الصنف الذي تنتقل إليه الحركات',1);return false}const t=itm(XM.to);if(ityp(x)==='مخزني'&&t.unit.trim()!==x.unit.trim()&&!facV(XM.c)){toast('أدخل العلاقة بين الوحدتين',1);return false}if(XM.mode==='docs'&&!XM.on.size){toast('اختر مستندًا واحدًا على الأقل',1);return false}
    if(XM.ok!==xmSig()){const s=xmSig();XM.err='';try{XM.j=await api('xferItemPrev',xmData());XM.ok=s}catch(e){XM.ok='';XM.err=e.message}xmPrev();xmBtn();const p=$('#xmp');if(p)p.scrollIntoView({block:'nearest'});return false}
    if(!o.reason.trim()){toast('اكتب سبب النقل',1);return false}RID=newRid();const r=await run('xferItem',{...xmData(),reason:o.reason},'تم نقل الحركات');return r!==false},'مراجعة النقل');
  const s=$('#m [name=to]'),d=$('#m [name=old]');s.addEventListener('change',()=>{XM.to=s.value;XM.err='';const t=itm(XM.to);XM.c=XM.to?facOf(String(x.unit||'').trim(),String(t.unit||'').trim(),x,t):{x:'',dir:'new'};UC.c=XM.c;xmRe()});d.addEventListener('change',()=>{XM.old=d.value;xmPrev();xmBtn()});xmRe()};
A.itops=async()=>{let j;try{j=await api('itemOps',{})}catch(e){toast(e.message,1);return}
  mdl('سجل تغيير الوحدات ونقل الحركات',`<div class="full">${j.list.length?tbl(['الرقم','التاريخ','العملية','النتيجة','نفّذها','الحالة',''],j.list.map(x=>[`<b>${esc(x.no)}</b>`,esc(String(x.at).slice(0,16).replace('T',' ')),esc(x.kind==='UNIT'?'تغيير وحدة':'نقل حركات')+`<br><small class="mu">${esc(x.title)}</small>`,(x.sum.n?x.sum.n+' حركة':'—')+(x.sum.je?`<br><small class="mu">قيد ${esc(x.sum.je)}</small>`:''),esc(x.by),st(x.st,x.st==='منفّذ'?'ok':'nu')+(x.undoBy?`<br><small class="mu">${esc(x.undoBy)}</small>`:''),x.can?btn('itundo',x.id,'تراجع','r'):''])):'<div class="empty">لا توجد عمليات بعد</div>'}</div><p class="full mu">التراجع يعيد كل حركة ومستند كما كان. لا يُتاح إن تغيّرت المستندات بعد العملية.</p>`,null)};
A.itundo=async i=>{if(!await ask('التراجع عن العملية؟\nتعود الحركات والمستندات كما كانت قبلها.'))return;const r=await run('itemUndo',{id:i},'تم التراجع');if(r!==false&&dlg.open)dlg.close()};
{const e=document.createElement('style');e.textContent='.ufc{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:10px 0}.ufc input{width:120px}.nt.ucb{display:block;color:var(--t)}.ucb p{margin:6px 0}.ucb .seg button:disabled{opacity:.45;cursor:not-allowed}#xmh>label{margin-top:10px}';document.head.appendChild(e)}

/* ---------- المخازن + رصيد افتتاحي + فحص السلامة ---------- */
V.i_wh=()=>head('المخازن','nwh','+ مخزن جديد',`<button class="b o" data-a="opn" data-i="">رصيد افتتاحي</button>${D.imp&&(D.imp.ents||[]).includes('opn')&&A.impOpen?'<button class="b o" data-a="impOpen" data-i="opn">افتتاحي من Excel</button>':''}<button class="b o" data-a="rec" data-i="">فحص سلامة الأرصدة</button>`)+`<div class="box">${tbl(['الكود','المخزن','النوع','الموقع','أمين المخزن','أصناف بها رصيد'].concat(IV().cost?['قيمة المخزون']:[],['الحالة','']),IV().wh.map(w=>{const s=IV().stock.filter(z=>z.wh===w.id&&z.q>0);return[esc(w.code),`<b>${esc(w.name)}</b>`,esc(w.kind)||'—',esc(w.loc)||'—',esc(w.keeper)||'—',s.length].concat(IV().cost?[f(s.reduce((a,z)=>a+(z.v||0),0))]:[],[st(w.active?'نشط':'موقوف'),btn('nwh',w.id,'تعديل','o')])}))}</div>`
 +(docs('OPN').length?`<div class="box"><h3>مستندات الأرصدة الافتتاحية</h3>${tbl(['الرقم','التاريخ','المخزن','عدد البنود'].concat(IV().cost?['القيمة']:[],['أعدّه','الحالة','إجراءات']),docs('OPN').map(x=>{const L=x.items.filter(z=>!z.rv);return[esc(x.no),esc(x.date),esc(whn(x.wh)),L.length+(L.length<x.items.length?` <small class="mu">من ${x.items.length}</small>`:'')].concat(IV().cost?[f(L.reduce((s,z)=>s+Math.round((+z.q||0)*(+z.c||0)*100)/100,0))]:[],[esc(x.byName),st(x.st)+(x.reason?`<br><small class="mu">${esc(x.reason)}</small>`:''),btn('vd',x.id,'عرض','o')+btn('pd',x.id,'طباعة','g')+btn('pdx',x.id,'Excel','g')+rvBtn(x)])}))}</div>`:'');
A.nwh=i=>{const x=i?IV().wh.find(w=>w.id==i):{active:true};mdl(i?'تعديل مخزن':'مخزن جديد',fld('اسم المخزن','name',x.name,'text','full')+sel('نوع المخزن','kind',[['','—'],['رئيسي','رئيسي'],['مطبخ','مطبخ'],['تبريد وتجميد','تبريد وتجميد'],['فرعي','فرعي / مشروع'],['عهدة متنقلة','عهدة متنقلة (سيارة/قافلة)']],x.kind||'')+fld('أمين المخزن','keeper',x.keeper)+fld('الموقع','loc',x.loc,'text','full')+fld('ملاحظات','note',x.note,'text','full')+(i?sel('الحالة','active',[['true','نشط'],['false','موقوف']],x.active?'true':'false'):''),()=>{const o=rd();if(!o.name.trim()){toast('أدخل اسم المخزن',1);return false}return run('saveWh',{...o,id:i||undefined},'تم حفظ المخزن')})};
A.opn=()=>{if(!actWh().length){toast('أضف مخزنًا أولًا',1);return}mdl('رصيد افتتاحي',`<div class="full mu">يُسجَّل به المخزون الموجود فعلًا عند بدء التشغيل، مرة واحدة لكل صنف في كل مخزن، بتاريخ الجرد الفعلي. التكلفة إلزامية. الصنف المتتبَّع بأكثر من تاريخ صلاحية: سطر لكل تاريخ.</div>`+whSel()+fld('التاريخ','date',today(),'date')+`<div class="full"><button type="button" class="b o s" onclick="ofill()">إدراج كل الأصناف المخزنية</button> <span class="mu">اكتب الكمية والتكلفة لما هو موجود فعلًا؛ السطر الفارغ يُتجاهل.</span></div>`+led('opn',[])+`<div class="full"><b id="ots"></b></div>`+fld('ملاحظات','note','','ta','full'),()=>{const o=rd(),it=lget().filter(z=>z.q!==''||z.c!=='');
  if(!o.wh){toast('اختر المخزن',1);return false}if(!it.length||it.some(z=>!z.item||!(+z.q>0)||!(+z.c>0))){toast('أدخل الصنف والكمية وتكلفة الوحدة (أكبر من صفر) لكل بند',1);return false}
  return run('postOpn',{...o,items:it.map(z=>({item:z.item,q:+z.q,c:+z.c,lot:z.lot,exp:z.exp}))},'تم ترحيل الرصيد الافتتاحي')},'ترحيل')};
window.ofill=()=>{const w=($('#m [name=wh]')||{}).value,has={};docs('OPN').forEach(d=>{if(d.wh===w&&d.st==='مرحّل')d.items.forEach(x=>{if(!x.rv)has[x.item]=1})});const L=IV().items.filter(i=>i.active&&ityp(i)==='مخزني'&&(i.track||!has[i.id]));
  if(!L.length){toast('كل الأصناف لها رصيد افتتاحي في هذا المخزن',1);return}$('#le tbody').innerHTML=L.map(i=>lrow('opn',{item:i.id})).join('');icalc()};
dlg.addEventListener('input',e=>{const o=$('#ots');if(!o||!e.target.closest||!e.target.closest('#le'))return;let v=0,n=0;$$('#le tbody tr').forEach(r=>{const q=+r.querySelector('.lq').value||0,c=+r.querySelector('.lc').value||0;if(q>0&&c>0){v+=q*c;n++}});o.textContent=n?n+' بند — إجمالي القيمة '+f(v)+' ج.م':''});
A.rec=async()=>{try{const j=await api('reconcile');mdl('فحص سلامة الأرصدة',`<div class="full">${j.issues.length?`<p style="color:var(--er)"><b>تم العثور على ${j.issues.length} ملاحظة:</b></p><ul>${j.issues.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:`<p class="good"><b>✔ لا توجد اختلافات.</b></p>`}<p class="mu">تمت مطابقة ${j.ledgerRows} حركة في دفتر المخزون مع ${j.docs} مستند وأوامر التوريد وطلبات الصرف.</p></div>`,null)}catch(e){toast(e.message,1)}};
})();
