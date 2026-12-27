/* تحصيل التبرعات — تاب c_dpn في مديول الحسابات
   ما يعتمده مدير النظام يُرحَّل قيده فورًا ولا يمر من هنا (الإعدادات ← الحسابات). وما يعتمده غيره لا يُرحَّل قيده النقدي حتى يؤكد المحاسب وصول المبلغ (confirmDonation)،
   وتبرعات القنوات المرتبطة بمقدّم خدمة تحصيل (Paymob وغيره) تُحمَّل على حسابه إلى أن يورّدها للبنك (settleProv).
   البيانات يرسلها الخادم أصلًا في D.acc.donPend = { pend, done, provs, hist }. */
(()=>{
const FD=()=>{const x=(D.acc&&D.acc.donPend)||{};return {pend:x.pend||[],done:x.done||[],provs:x.provs||[],hist:x.hist||[]}};
const can=()=>['admin','manager','accountant'].includes((D.acc||{}).role);
const accs=()=>(D.acc&&D.acc.payAccts)||[];
const accOpts=()=>accs().map(x=>[x.id,x.code+' · '+x.name+' (رصيد '+f(x.bal)+')']);
const accName=id=>{const a=accs().find(x=>x.id==id);return a?esc(a.code+' · '+a.name):'—'};
NAVX.acc.push(['c_dpn','تحصيل التبرعات']);

V.c_dpn=()=>{
  if(!S().accLink)return head('تحصيل التبرعات','')+'<div class="box mu">الربط المحاسبي غير مفعّل، فلا حاجة لتأكيد التحصيل: تُسجَّل التبرعات المعتمدة مباشرة. يفعّله مدير النظام من مديول الحسابات.</div>';
  const P=FD(),ok=can();
  const chn=x=>esc(x.chn||'—')+(x.provName?' <span class="mu">(عبر '+esc(x.provName)+')</span>':'');
  const pend=P.pend.length
    ?tbl(['الرقم','التاريخ','المتبرع','المبلغ','طريقة الدفع','القناة','المرجع','المشروع',''],P.pend.map(x=>[esc(x.no),esc(x.date),esc(x.donor),f(x.amount),esc(x.method),chn(x),esc(x.ref),esc(x.proj),ok?btn('cdp',x.id,'تأكيد التحصيل','g'):'']))
    :'<p class="mu">لا توجد تبرعات بانتظار تأكيد التحصيل.</p>';
  const provs=P.provs.length
    ?`<div class="box"><h3>مقدّمو خدمات التحصيل</h3><p class="mu">تبرعات قنواتهم تُحمَّل على حساب كل مقدّم إلى أن يورّد المبلغ إلى البنك؛ سجّل التوريد هنا ليُرحَّل قيد التسوية والعمولة.</p>${tbl(['مقدّم الخدمة','القنوات','المستحق لدى المقدّم',''],P.provs.map(p=>[esc(p.name),esc((p.channels||[]).join('، ')),f(p.bal),ok?btn('spv',p.id,'تسجيل توريد (تسوية)','g'):'']))}</div>`
    :'';
  const hist=P.hist.length?`<div class="box"><h3>آخر التسويات</h3>${tbl(['القيد','التاريخ','البيان'],P.hist.map(h=>[esc(h.no),esc(h.date),esc(h.memo)]))}</div>`:'';
  return head('تحصيل التبرعات','')
   +`<div class="box"><h3>بانتظار تأكيد التحصيل (${P.pend.length})</h3><p class="mu">${{all:'كل تبرع نقدي يُعتمد يُرحَّل قيده فورًا، فلا يظهر هنا إلا ما اعتُمد قبل ذلك أو تعذّر ترحيله.',off:'تبرعات نقدية اعتُمدت ولم يُرحَّل قيدها بعد. أكّد وصول المبلغ إلى الخزينة أو البنك ليُرحَّل القيد وتدخل الإيراد في الدفاتر.'}[S().donAuto]||'ما يعتمده مدير النظام يُرحَّل قيده فورًا ولا يظهر هنا. هذه تبرعات اعتمدها غيره، أو اعتُمدت قبل ذلك: أكّد وصول المبلغ ليُرحَّل القيد.'}</p>${ok&&P.pend.length>1?`<div class="rwb"><button class="b" data-a="cdpA">تأكيد تحصيل الكل (${P.pend.length})</button></div>`:''}${pend}</div>`
   +provs
   +`<div class="box"><h3>آخر ما أُكِّد تحصيله</h3>${tbl(['الرقم','تاريخ التحصيل','المتبرع','المبلغ','الحساب','أكّده'],P.done.map(x=>[esc(x.no),esc(x.fdate),esc(x.donor),f(x.amount),x.prov?esc('حساب مقدّم الخدمة '+(x.provName||'')):accName(x.acc),esc(x.finByName)]))}</div>`
   +hist};

A.cdp=i=>{
  const x=FD().pend.find(y=>y.id==i);if(!x)return;
  const dest=x.prov
    ?`<div class="full box mu" style="padding:8px">القناة «${esc(x.chn)}» تمر عبر مقدّم الخدمة «${esc(x.provName)}»: يُحمَّل المبلغ على حسابه إلى أن يورّده للبنك، ثم سجّل توريده من «مقدّمو خدمات التحصيل».</div>`
    :sel('دخل المبلغ في','acc',accOpts(),x.chnAcc||'');
  mdl('تأكيد تحصيل التبرع '+x.no+' — '+f(x.amount),dest+fld('تاريخ التحصيل','date',x.date>today()?x.date:today(),'date'),
    ()=>{const o=rd();return run('confirmDonation',{id:i,ver:x.ver,acc:o.acc||'',date:o.date},'تم تأكيد التحصيل وترحيل القيد')},'تأكيد');
};
/* تأكيد كل المنتظر دفعة واحدة: كل تبرع على حساب قناته وبتاريخه */
A.cdpA=()=>{
  const L=FD().pend,no=L.filter(x=>!x.prov&&!x.chnAcc);if(!L.length)return;
  mdl('تأكيد تحصيل '+L.length+' تبرع',`<div class="full">الإجمالي: <b>${f(L.reduce((s,x)=>s+(+x.amount||0),0))}</b> ج.م</div><div class="full mu">يُرحَّل قيد كل تبرع بتاريخه على حساب قناة التحصيل الخاصة به.</div>`+(no.length?sel('حساب '+no.length+' تبرع قناتها بلا حساب محدد','acc',accOpts(),'','full fl2'):''),
    async()=>{const acc=no.length?rd().acc:'',bad=[];let ok=0;const h=window.ldrHold?ldrHold('تأكيد التحصيل'):null;
      try{for(let k=0;k<L.length;k+=10){const j=await api('confirmDonations',{acc,items:L.slice(k,k+10).map(x=>({id:x.id,ver:x.ver}))});ok+=j.n;j.res.filter(r=>!r.ok).forEach(r=>bad.push(r));if(h)h.set(Math.min(L.length,k+10),L.length)}}catch(e){toast(e.message,1)}finally{if(h)h.end()}
      await load(1);toast('تم تأكيد '+ok+' تبرع وترحيل قيودها');if(bad.length)setTimeout(()=>mdl('تعذّر تأكيد بعض التبرعات',`<div class="full">${tbl(['الرقم','السبب'],bad.map(r=>[esc(r.no||'—'),esc(r.msg)]))}</div>`,null),80);return true},'تأكيد الكل');
};
A.spv=i=>{
  const p=FD().provs.find(y=>y.id==i);if(!p)return;
  mdl('تسوية مستحقات '+p.name+' — المستحق '+f(p.bal),
    sel('وُرِّد في حساب','acc',accOpts(),p.bank||'')
    +fld('المبلغ (الإجمالي قبل العمولة)','amount',p.bal>0?p.bal:'','num')
    +fld('عمولة مقدّم الخدمة (إن وُجدت)','fee','','num')
    +fld('تاريخ التوريد','date',today(),'date')
    +fld('مرجع التوريد','ref','','text','full'),
    ()=>{const o=rd();o.prov=i;return run('settleProv',o,'تمت التسوية وترحيل القيد')},'تسوية');
};
})();
