/* =====================================================================
   مديول المشتريات: لوحة التحكم، طلبات الشراء، أوامر التوريد، الموردون
   يعتمد على نواة الواجهة في index.html (D, A, V, MODS, mdl, run, tbl ...)
   ===================================================================== */
(()=>{
const L=x=>r2((+x.q||0)*(+x.p||0)),sum=it=>r2(it.reduce((s,x)=>s+L(x),0)),VT=p=>r2(sum(p.items)*(+p.vat||0)/100),T=p=>r2(sum(p.items)+VT(p));
const supN=id=>(D.sup.find(s=>s.id==id)||{}).name||'—';
const ver=(k,id)=>D[k].find(x=>x.id==id);
const canAvail=()=>is('admin','approver','procurement')||(D.user.inv&&D.user.inv!=='none');
const catItem=id=>D.catalog.find(i=>i.id==id);
const apOf=id=>(D.acc.ap||[]).find(x=>x.po==id);
const canPayNow=p=>S().accLink&&tl('c_ap')===''&&D.acc.payAccts.length&&apOf(p.id)&&apOf(p.id).o>0.004;

MODS.proc={title:'المشتريات',has:()=>D.user.mods.proc,nav:()=>{
  const N=[['p_dash','لوحة التحكم'],['p_pr','طلبات الشراء']];
  if(is('admin','approver','procurement','finance'))N.push(['p_po','أوامر التوريد']);
  if(is('admin','procurement'))N.push(['p_sup','الموردون']);
  if(is('admin','approver','procurement','finance'))N.push(['p_rep','تقارير المشتريات']);
  return N;
}};

/* ---------- محرر البنود (مع ربط اختياري بصنف المخزن) ---------- */
const copts=s=>'<option value="">— بدون ربط بالمخزن —</option>'+D.catalog.map(i=>`<option value="${esc(i.id)}"${i.id==s?' selected':''}>${esc(i.code)} · ${esc(i.name)}</option>`).join('');
// آخر سعر شراء معتمد لكل صنف (يُقترح عند اختيار الصنف ويُقارن به أثناء الكتابة)
const lastP=id=>{const x=D.sup2&&D.sup2.x&&D.sup2.x[id];return x&&x.l?x:null};
const priO=[['عادي','عادي'],['عاجل','عاجل'],['عاجل جدًا','عاجل جدًا']];
const lateD=p=>['معتمد','مستلم جزئيًا'].includes(p.st)&&p.dd&&p.dd<today()?Math.round((Date.parse(today())-Date.parse(p.dd))/864e5):0;
const keepK=x=>{const o={};['pl','bi','ba','rt'].forEach(k=>{if(x[k]!==undefined&&x[k]!=='')o[k]=x[k]});return esc(JSON.stringify(o))};
// بند الموازنة في أمر التوريد: من الطلب ثابت، وفي الأمر المباشر يُختار (فارغ = بند حساب الصنف)
let PB={k:'',F:null};
const poBi=x=>x.pl!==undefined&&x.bi?`<td><span class="bix">${esc(biN(x.bi)||'—')}</span></td>`:`<td><select class="bs" style="min-width:170px">${poBo(x.bi)}</select></td>`;
const poBo=cur=>`<option value="">— تلقائي من الصنف —</option>`+(PB.F?bOpts(PB.F,cur):cur?`<option value="${esc(cur)}" selected>${esc(biN(cur)||'؟')}</option>`:'');
/* البيان لا يُملأ تلقائيًا عند اختيار الصنف: الخانة لما يضيفه المستخدم فقط. وعند الحفظ يُكتب اسم الصنف (ومعه البيان إن وُجد)
   ليظهر في الطباعة والاعتماد والاستلام، ويُعرض في التعديل ما كتبه المستخدم وحده. ما لم يتغير من سطر قديم يُحفظ بنصه كما هو */
const dShow=(it,d)=>{const c=it&&catItem(it),n=c?c.name:'';d=String(d||'');return !n?d:d.trim()===n.trim()?'':d.startsWith(n+' — ')?d.slice(n.length+3):d};
const dSave=(it,v,o)=>{const c=it&&catItem(it);v=String(v||'').trim();if(o&&o.d0&&v===String(o.v0||'').trim()&&String(it||'')===String(o.i0||''))return o.d0;return !c?v:!v?c.name:nz(v).includes(nz(c.name))?v:c.name+' — '+v};
const dKeep=x=>({d0:x.d||'',v0:dShow(x.it,x.d),i0:x.it||''});
const prow=(x={},ds)=>`<tr data-k="${keepK(x)}" data-d="${esc(JSON.stringify(dKeep(x)))}"><td${D.catalog.length?'':' hidden'}><select class="lk">${copts(x.it)}</select><div class="sub av"></div></td><td><input value="${esc(dShow(x.it,x.d))}" placeholder="البيان">${x.sn?`<div class="sub">خدمة: ${esc(x.sn)}</div>`:''}</td><td><input class="pu" value="${esc(x.u)}" list="dl_units" style="width:80px"></td><td><input type="number" min="0" step="any" value="${x.q??''}" style="width:85px" oninput="pcalc()"></td><td><input type="number" min="0" step="any" value="${x.g??x.p??''}" style="width:100px" oninput="pcalc()"><div class="sub lp"></div></td>${ds?`<td><input class="ds" type="number" min="0" max="99" step="any" value="${x.ds||''}" placeholder="0" style="width:65px" oninput="pcalc()"></td>`:''}${ds&&BON()?poBi(x):''}<td class="lt">${f(L(x))}</td><td><button type="button" class="b s r" title="حذف البند" onclick="this.closest('tr').remove();pcalc()">✕</button></td></tr>`;
const ped=(it,ds)=>`<div class="full" style="overflow-x:auto"><datalist id="dl_units">${listOf('l_units').map(u=>`<option value="${esc(u)}">`).join('')}</datalist><table id="it"${ds?' data-ds="1"':''}><thead><tr><th${D.catalog.length?'':' hidden'}>الصنف (من الدليل)</th><th>البيان</th><th>الوحدة</th><th>الكمية</th><th>السعر</th>${ds?'<th>خصم %</th>':''}${ds&&BON()?'<th>بند الموازنة</th>':''}<th>الإجمالي</th><th></th></tr></thead><tbody>${(it.length?it:[{}]).map(x=>prow(x,ds)).join('')}</tbody></table><div class="rwb"><button type="button" class="b o s" onclick="padd()">+ إضافة بند</button><b id="sm"></b></div></div>`;
window.padd=()=>{$('#it tbody').insertAdjacentHTML('beforeend',prow({},$('#it').dataset.ds));pcalc()};
const pgi=()=>$$('#it tbody tr').map(r=>{const i=r.querySelectorAll('td>input'),d=r.querySelector('.ds'),b=r.querySelector('select.bs');let k={};try{k=JSON.parse(r.dataset.k||'{}')}catch(e){}if(b){if(b.value)k.bi=b.value;else delete k.bi}let o={};try{o=JSON.parse(r.dataset.d||'{}')}catch(e){}const it=r.querySelector('select').value;return{...k,it,d:dSave(it,i[0].value,o),u:i[1].value.trim(),q:+i[2].value||0,p:+i[3].value||0,ds:d?+d.value||0:undefined}}).filter(x=>x.d);
window.pcalc=()=>{if(!$('#it'))return;let s=0;$$('#it tbody tr').forEach(r=>{const i=r.querySelectorAll('td>input'),d=r.querySelector('.ds'),k=d?1-(+d.value||0)/100:1,pr=+i[3].value||0,t=L({q:i[2].value,p:Math.round(pr*k*1e4)/1e4});r.querySelector('.lt').textContent=f(t);s+=t;
  const sl=r.querySelector('select'),av=r.querySelector('.av'),id=sl&&sl.value,x=(D.sup2&&D.sup2.x&&D.sup2.x[id])||{};if(av)av.textContent=(id&&canAvail())?'المتاح '+q3(D.avail[id]||0)+(x.o?' · تحت التوريد '+q3(x.o):''):'';
  const lp=r.querySelector('.lp'),z=id&&lastP(id);if(lp){const df=z&&pr?Math.round((pr-z.l)/z.l*100):0;lp.innerHTML=z?`آخر سعر ${f(z.l)}${df?` <b style="color:var(${df>0?'--er':'--ok'})">${df>0?'▲':'▼'} ${Math.abs(df)}%</b>`:''}`:''}});
  const v=$('#m [name=vat]'),vt=v?r2(s*(+v.value||0)/100):0;$('#sm').textContent=v?`قبل الضريبة ${f(r2(s))} — الضريبة ${f(vt)} — الإجمالي ${f(r2(s+vt))}`:'الإجمالي التقديري: '+f(r2(s))};
dlg.addEventListener('input',e=>{if(e.target&&e.target.name==='vat'&&$('#it'))pcalc()});
mdlHook=()=>window.pcalc();
// عند اختيار صنف من المخزن: نملأ الوحدة والسعر لو كانا فارغين (البيان يكتبه المستخدم)
dlg.addEventListener('change',e=>{
  if(!(e.target&&e.target.matches&&e.target.matches('#it select.lk')))return;
  const r=e.target.closest('tr'),i=r.querySelectorAll('td>input'),c=catItem(e.target.value),fi=((D.inv&&D.inv.items)||[]).find(z=>z.id==e.target.value)||{},z=lastP(e.target.value);
  if(c){if(!i[1].value.trim())i[1].value=fi.u2||c.unit;if(!+i[3].value&&z)i[3].value=z.l}
  window.pcalc();
});

const itemsView=(it,vat,rec)=>{
  const sb=sum(it),showAv=canAvail()&&it.some(x=>x.it),showRec=Array.isArray(rec);
  const hd=it.some(x=>x.ds),h=['م','البيان','الوحدة','الكمية','السعر'].concat(hd?['الخصم']:[],['الإجمالي']);if(showRec)h.push('المستلم');if(showAv)h.push('المتاح بالمخزن');
  const rows=it.map((x,n)=>{const r=[n+1,esc(x.d)+(x.it||x.bi||x.rt?`<br><small class="mu">${esc([rtL(x),cdL(x)||(x.nw&&x.nw.name?'جديد: '+x.nw.name:''),biN(x.bi)&&'بند: '+biN(x.bi)].filter(Boolean).join(' · '))}</small>`:'')+(x.xc?' '+st('مستبعد','nu'):''),esc(x.u),q3(x.q),f(x.g??x.p)].concat(hd?[x.ds?x.ds+'%':'—']:[],[f(L(x))]);if(showRec)r.push(q3(rec[n]||0)+' / '+q3(x.q));if(showAv)r.push(x.it&&(!x.rt||x.rt==='stk')?q3(D.avail[x.it]||0):'—');return r});
  return `<div class="full" style="overflow-x:auto">${tbl(h,rows)}<p style="text-align:left"><b>${vat!=null?`قبل الضريبة: ${f(sb)} — الضريبة (${vat}%): ${f(r2(sb*vat/100))} — الإجمالي: ${f(sb+r2(sb*vat/100))}`:`الإجمالي التقديري: ${f(sb)}`}</b></p></div>`;
};

/* ---------- طلب الشراء: طلب حر ثم توجيه ----------
   الطالب يكتب احتياجه بكلامه (البيان، الوحدة، الكمية، السعر) بلا تكويد ولا اختيار صنف أو بند، ومع الموازنة يرى المتاح للعلم.
   والمشتريات أو الحسابات أو مدير النظام أو المعتمد الأخير يوجّه كل سطر على المكوّد (صنف مخزني / خدمة / مصروف / أصل) من نافذة واحدة، بالموازنة وبدونها. */
const BON=()=>!!(D.bud&&D.bud.on);
const RT={stk:'مخزني',exp:'مصروف',ast:'أصل ثابت'},REST={'@exp':'باقي المصروفات','@ast':'باقي الأصول'};
const biN=id=>id?REST[id]||(D.budn||{})[id]||'':'';
const routed=x=>x.items.some(z=>z.rt);
const rtL=z=>z.sv?'خدمة':RT[z.rt]||'',cdL=z=>{const c=z.it&&catItem(z.it);return z.sv?z.sn||'':c?c.code+(nz(z.d).includes(nz(c.name))?'':' · '+c.name):''};
// موقف التوجيه في القائمة: كم سطرًا وُجّه، ثم البنود أو الأنواع بعد اكتماله
const rtS=x=>{const I=x.items.filter(z=>!z.xc),n=I.filter(z=>z.rt||z.it).length;return x.st==='جديد'&&n<I.length?n?st('وُجّه '+n+' من '+I.length,'wn'):'<span class="mu">بانتظار التوجيه</span>':esc([...new Set(I.map(z=>BON()&&biN(z.bi)||rtL(z)||(z.it?'صنف مكوّد':'—')))].join('، '))};
const canSpend=()=>!!(D.acc&&(D.acc.payAccts||[]).length);
try{STC['منصرف']='ok'}catch(e){}
{const e=document.createElement('style');e.textContent=`.pq-a{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}.pq-a .b{min-width:130px}
.prl{border:1px solid var(--l);border-radius:14px;background:var(--c);margin-bottom:10px;padding:12px 14px}.prl.no{border-color:color-mix(in srgb,var(--wn) 55%,transparent)}
.prl-h{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:10px}.prl.off .prl-h{margin-bottom:0}.prl-h b{font-size:15px}.prl-h strong{margin-inline-start:auto}
.prl-b{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px 14px;align-items:start}.prl-b label{display:block}.prl-b .seg{display:flex;width:100%}.prl-b .seg button{flex:1;padding:0 8px}
.prl-k{grid-column:1/-1}.prl-k .seg button{white-space:nowrap}@media(min-width:900px){.prl-k{grid-column:span 2}}.prl-c{min-width:min(100%,280px)}.pqt{--lw:640}.pqt td:nth-child(1){text-align:center;padding-top:14px}.pqt td.nt{padding-top:14px}#pq table.pqt.rc>tbody>tr{position:relative}#pq table.pqt.rc>tbody>tr>td:nth-child(2){grid-column:1/-1}#pq table.pqt.rc>tbody>tr>td.nt{padding-top:0}#pq table.pqt.rc>tbody>tr>td:last-child{position:absolute;inset-block-start:5px;inset-inline-end:8px;width:auto;margin:0;padding:0;border:0}#pq table.pqt.rc>tbody>tr>td:last-child .b{min-height:24px;height:24px;width:40px;min-width:40px;padding:0}
.prl .hint2{grid-column:1/-1;font-size:12.5px;color:var(--wn);display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap}.prl.off{background:none;border-style:dashed}.avb{border:1px solid var(--l);border-radius:12px;background:var(--c);padding:10px 14px;margin:8px 0}.avb summary{cursor:pointer;font-weight:700}.edl{padding:8px 0;border-top:1px solid var(--l)}.edl ul{margin:4px 0 0;padding-inline-start:20px}.rted .fg2{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px 14px;margin-bottom:12px}.prl-s{font-size:12px;color:var(--in);background:var(--inb);border-radius:99px;padding:1px 10px}.bneg{color:var(--er);font-weight:700}`;document.head.appendChild(e)}
// ملخص الأثر على البنود: المتاح، هذا الطلب، ما يتبقى
const impact=(F,amt,o={})=>{const ks=Object.keys(amt).filter(k=>k&&amt[k]>0.004),oth=amt['']||0;if(!ks.length&&!oth)return '';
  const rows=ks.map(k=>{const l=F.lines.find(z=>z.bi===k),a=l&&l.avail!=null?l.avail:null,v=r2(amt[k]),z=a==null?null:r2(a-v);
    return [`<b>${esc((l&&l.name)||biN(k)||'؟')}</b>`,a==null?(F.hide?'<span class="mu">يراه المعتمد</span>':F.has?'<span class="bneg">غير مدرج بالموازنة</span>':'—'):f(a)+(l.pend>0?`<br><small class="mu">منها ${f(l.pend)} مطلوبة في طلبات أخرى لم تُعتمد</small>`:''),f(v),z==null?'—':z<-0.004?`<span class="bneg">${f(z)}</span>`:f(z)]});
  if(oth)rows.push([o.oth||'أخرى','<span class="mu">يُحدَّد عند التوجيه</span>',f(oth),'—']);
  return tbl(['البند','المتاح الآن',o.h||'هذا الطلب','يتبقى بعده'],rows)};
const overs=(F,amt)=>Object.keys(amt).filter(k=>{const l=F.lines.find(z=>z.bi===k);return l&&l.avail!=null&&amt[k]>l.avail+0.004}).map(k=>F.lines.find(z=>z.bi===k));
const noDoc=F=>F.has?'':'<div class="nt w"><span>لا توجد موازنة معتمدة سارية لهذه الجهة في هذا التاريخ، فلا يوجد متاح للمقارنة.</span></div>';
const bOpts=(F,cur,flt)=>{const U=F.lines.filter(l=>!flt||flt(l)),g=[...new Set(U.map(l=>l.grp||''))],o=l=>`<option value="${esc(l.bi)}"${l.bi===cur?' selected':''}>${esc(l.name)}${l.avail==null?'':' — المتاح '+f(l.avail)}</option>`;
  return (cur&&!U.some(l=>l.bi===cur)?`<option value="${esc(cur)}" selected>${esc(biN(cur)||'؟')}${F.has?' (غير مدرج بالموازنة)':''}</option>`:'')+(g.length>1?g.map(n=>`<optgroup data-g label="${esc(n||'بدون مجموعة')}">${U.filter(l=>(l.grp||'')===n).map(o).join('')}</optgroup>`).join(''):U.map(o).join(''))};
/* ---------- نموذج الطالب ---------- */
let Q=null;
const qNew=()=>({d:'',u:'',q:1,p:''});
// سطر جاء من التخطيط أو من طلب سابق ومعه كوده: يبقى الكود ما دام البيان كما هو، ويسقط إن غيّره الطالب
const qCoded=l=>!!(l.it||l.sn||l.bi)&&nz(l.d)===nz(l.d0);
const qTag=l=>{if(!qCoded(l))return '';const c=l.it&&catItem(l.it);return c?'مكوّد: '+esc(c.code+(nz(c.name)===nz(l.d)?'':' · '+c.name)):l.sn?'مكوّد: '+esc(l.sn):''};
const qRow=(l,i)=>`<tr data-i="${i}"><td>${i+1}</td><td><input class="qd" value="${esc(l.d)}" list="dl_prd" maxlength="200" placeholder="اكتب المطلوب" aria-label="البيان" autocomplete="off" oninput="pqV(${i},'d',this.value)"><div class="sub" id="pqs${i}">${qTag(l)}</div></td><td><input class="qu" value="${esc(l.u)}" list="dl_units" aria-label="الوحدة" oninput="pqV(${i},'u',this.value)"></td><td><input type="number" class="qq" min="0" step="any" value="${esc(l.q)}" aria-label="الكمية" oninput="pqV(${i},'q',this.value)"></td><td><input type="number" class="qp" min="0" step="any" value="${esc(l.p)}" aria-label="السعر" oninput="pqV(${i},'p',this.value)"></td><td class="nt" id="pqt${i}">${f(L(l))}</td><td><button type="button" class="b s r" title="حذف السطر" aria-label="حذف السطر" onclick="pqD(${i})">${svg('x',14)}</button></td></tr>`;
const qBody=()=>`<datalist id="dl_units">${listOf('l_units').map(u=>`<option value="${esc(u)}">`).join('')}</datalist><datalist id="dl_prd"></datalist><div class="xls"><table data-plain data-nolz class="lnt pqt"><colgroup><col style="width:42px"><col><col style="width:110px"><col style="width:100px"><col style="width:125px"><col style="width:130px"><col style="width:52px"></colgroup><thead><tr><th>م</th><th>البيان</th><th>الوحدة</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th><th></th></tr></thead><tbody>${Q.L.map(qRow).join('')}</tbody></table></div>
  <div class="rwb"><button type="button" class="b o s" onclick="pqA()">+ إضافة سطر</button><b id="pqs"></b></div>`;
/* المتاح في موازنة الجهة المختارة: للعلم فقط، فالبند يُحدَّد عند التوجيه */
const qAv=F=>r2(F.lines.reduce((s,l)=>s+(l.avail||0),0));
const avBox=()=>{const F=Q.F,U=F.has&&!F.hide?F.lines.filter(l=>l.avail!=null):[];if(!U.length)return '';
  return `<details class="avb"><summary>المتاح في بنود الموازنة <small class="mu">${esc(F.doc.no)} · ${esc(F.doc.name)}</small></summary>${tbl(['البند','الموازنة','المستخدم والمحجوز','المتاح'],U.map(l=>[`<b>${esc(l.name)}</b>${l.grp?`<br><small class="mu">${esc(l.grp)}</small>`:''}`,f(l.rev),f(l.used),(l.avail<-0.004?`<span class="bneg">${f(l.avail)}</span>`:`<b>${f(l.avail)}</b>`)+(l.pend>0?`<br><small class="mu">وعليه طلبات لم تُعتمد بمبلغ ${f(l.pend)}</small>`:'')]))}</details>`};
const qT=()=>r2(Q.L.reduce((s,l)=>s+(String(l.d).trim()?L(l):0),0));
const qBud=(T0,F=Q.F)=>{const a=qAv(F),z=r2(a-T0);return tbl(['المتاح في الموازنة','هذا الطلب','يتبقى بعده'],[[`<b>${f(a)}</b>${F.pend>0?`<br><small class="mu">وعليه طلبات أخرى لم تُعتمد بمبلغ ${f(F.pend)}</small>`:''}`,f(T0),z<-0.004?`<span class="bneg">${f(z)}</span>`:f(z)]])};
const qOver=T0=>Q.F.has&&!Q.F.hide&&T0>qAv(Q.F)+0.004?`<div class="nt e"><span>${svg('warn',18)}</span><span>الطلب أكبر من المتاح في الموازنة كلها. ${Q.F.ctl==='block'?'لن يُعتمد إلا بعد مناقلة أو تعديل عليها.':'يمكن إرساله، ويظهر التجاوز للمعتمد.'}</span></div>`:'';
const qSum=()=>{const e=$('#pqz'),s=$('#pqs');if(!Q)return;const T0=qT();if(s)s.textContent='إجمالي الطلب: '+f(T0);Q.L.forEach((l,i)=>{const t=$('#pqt'+i);if(t)t.textContent=f(L(l))});if(!e)return;const F=Q.F;
  e.innerHTML=!BON()?'':F.hide?'<div class="nt"><span>أرصدة موازنة هذه الجهة خارج نطاقك، ويراجعها المعتمد عند التوجيه.</span></div>':Q.k===null||(String(Q.k||'').charAt(0)==='|'&&!F.has)?'<div class="nt"><span>اختر المشروع ليظهر المتاح في موازنته، أو اتركه فارغًا للصرف من موازنة إدارتك.</span></div>':!F.has?noDoc(F):qBud(T0)+qOver(T0)+avBox()};
const qRe=()=>{const e=$('#pq');if(e&&Q){e.innerHTML=qBody();qSum()}};
const qFoc=(i,c)=>{const e=$(`#pq tr[data-i="${i}"] .${c||'qd'}`);if(e)e.focus()};
window.pqA=k=>{Q.L.push(qNew());qRe();if(k||!(window.TCH&&TCH()))qFoc(Q.L.length-1)};
window.pqD=i=>{Q.L.splice(i,1);if(!Q.L.length)Q.L.push(qNew());qRe()};
// اقتراح البيان أثناء الكتابة من طلبات سابقة ومن أسماء الأصناف: اختصار للكتابة فقط، ولا يربط السطر بأي كود
const qSrc=()=>{if(Q.S)return Q.S;const m=new Map(),add=(d,u)=>{const k=nz(d);if(k&&!m.has(k))m.set(k,{d,u:u||'',k})};D.pr.slice(0,400).forEach(p=>p.items.forEach(z=>add(z.d,z.u)));D.catalog.forEach(c=>add(c.name,c.unit));return Q.S=[...m.values()]};
window.pqV=(i,k,v)=>{const l=Q.L[i];l[k]=v;if(k==='q'||k==='p'){qSum();return}if(k!=='d')return;
  const s=$('#pqs'+i),q=nz(v);if(s)s.innerHTML=qTag(l);const x=q.length>1?qSrc().find(z=>z.k===q):null;if(x&&x.u&&!l.u){l.u=x.u;const u=$(`#pq tr[data-i="${i}"] .qu`);if(u)u.value=x.u}
  const dl=$('#dl_prd');if(dl)dl.innerHTML=q.length>1&&!x?qSrc().filter(z=>z.k.includes(q)).slice(0,8).map(z=>`<option value="${esc(z.d)}">`).join(''):'';if(+l.p)qSum()};
// Enter ينزل للسطر التالي أو يضيف سطرًا، ولصق قائمة من Excel أو رسالة يملأ الأسطر
dlg.addEventListener('keydown',e=>{const r=e.key==='Enter'&&!e.isComposing&&Q&&e.target.closest&&e.target.closest('#pq tr[data-i]');if(!r||e.target.tagName!=='INPUT')return;e.preventDefault();e.stopPropagation();const i=+r.dataset.i+1;if(i<Q.L.length)qFoc(i,e.target.className.split(' ')[0]);else if(Q.L[i-1].d.trim())pqA(1)});
const qNum=s=>{const n=Number(arDig(s).replace(/[,،٬\s]/g,''));return String(s||'').trim()&&isFinite(n)?n:null};
dlg.addEventListener('paste',e=>{const t=e.target;if(!Q||!t.matches||!t.matches('#pq .qd'))return;const x=((e.clipboardData||{}).getData&&e.clipboardData.getData('text/plain')||'').replace(/\r/g,'').replace(/\n+$/,'');if(!/[\t\n]/.test(x))return;e.preventDefault();
  const N=x.split('\n').map(s=>s.split('\t').map(c=>c.trim())).filter(c=>c.some(Boolean)).map(c=>{if(c.length>1&&/^[\d٠-٩]+$/.test(c[0])&&qNum(c[1])===null)c=c.slice(1);if(c.some(z=>/^(البيان|الكمية)$/.test(z)))return null;const u=c.length>1&&qNum(c[1])===null;const [d,un,q,p]=u?c:[c[0],'',c[1],c[2]];return d?{d:d.slice(0,200),u:un||'',q:qNum(q)||1,p:qNum(p)||''}:null}).filter(Boolean);if(!N.length)return;
  const i=+t.closest('tr').dataset.i,o=Q.L[i];Q.L.splice(i,o.d.trim()?0:1,...N);qRe();toast('أُضيف '+N.length+' سطر من اللصق، راجع الكميات والأسعار')});
const qLoad=async()=>{if(!BON())return;const X=Q,p=($('#m [name=proj]')||{}).value||'',d=($('#m [name=date]')||{}).value||today(),dp=p?'':($('#m [name=dept]')||{}).value||'',k=p+'|'+d+'|'+dp;if(X.k===k)return;X.k=k;
  try{const F=await api('prBudForm',{proj:p,date:d,dept:dp,id:X.id||''});if(Q!==X||X.k!==k)return;X.F=F;qSum()}catch(e){X.k='';toast(e.message,1)}};
dlg.addEventListener('change',e=>{if(Q&&$('#pq')&&e.target&&(e.target.name==='proj'||e.target.name==='date'||e.target.name==='dept'))qLoad()});
const qConfirm=(o,it)=>new Promise(res=>{let v=false;const t=r2(it.reduce((s,x)=>s+L(x),0));
  const d=sheet('تأكيد طلب الشراء',`<p><b>${esc(pjl(o.proj)||'الإدارة العامة / دون مشروع')}</b> — ${it.length} سطر بإجمالي <b>${f(t)}</b></p>${Q.F.has&&!Q.F.hide?qBud(t):''}${qOver(t)}<p class="mu">بعد التأكيد ينتقل الطلب لصاحب الخطوة التالية في سلسلة الاعتماد. توجيه الأسطر على الأصناف والخدمات والبنود على إدارة المشتريات أو الحسابات، ويُحجز المبلغ من الموازنة عند الاعتماد النهائي.</p>`,{foot:'<button type="button" class="b" data-ok>تأكيد وإرسال</button><button type="button" class="b o" data-shx>رجوع للتعديل</button>',onClose:()=>res(v)});
  d.querySelector('[data-ok]').onclick=()=>{v=true;d.close()}});
const nprF=(i,x,title)=>{if(!i&&!x.items.length){const m=D.pr.find(p=>p.by===D.user.username)||{};x={...x,proj:x.proj||m.proj||'',dept:x.dept||m.dept||''}} // نفس مشروع وجهة آخر طلب له
  const on=BON();Q={id:i||'',ver:x.ver,k:null,F:{lines:[],has:false},L:x.items.length?x.items.map((z,n)=>({d:z.d||'',d0:z.d||'',it:z.it||'',bi:z.bi||'',sn:z.sn||'',pl:i?n:undefined,u:z.u||'',q:z.q,p:z.p||''})):[qNew()]};
  mdl(title,psl('المشروع / البرنامج',x.proj,'','— الإدارة العامة / دون مشروع —')+dsl('الجهة / القسم الطالب',x.dept)+fld('التاريخ','date',x.date,'date')+fld('مطلوب قبل','need',x.need||'','date')+sel('الأولوية','prio',priO,x.prio||'عادي')+`<div class="full" id="pq">${qBody()}</div><div class="full" id="pqz"></div>`+fld('ملاحظات','note',x.note,'ta','full'),
   async()=>{const o=rd(),it=Q.L.filter(l=>l.d.trim()||+l.p).map(l=>{const c=qCoded(l);return {d:l.d.trim(),u:l.u.trim(),q:+l.q||0,p:+l.p||0,it:c?l.it:'',bi:c?l.bi:'',pl:l.pl}});
    if(!(o.dept||'').trim()){toast('اختر الجهة الطالبة',1);return false}if(!it.length){toast('أضف سطرًا واحدًا على الأقل',1);return false}
    for(const [n,z] of it.entries()){const bad=!z.d?'اكتب البيان':z.q<=0?'الكمية يجب أن تكون أكبر من صفر':on&&!(z.p>0)?'اكتب السعر التقديري':'';if(bad){toast('السطر '+(n+1)+': '+bad,1);return false}}
    if(on&&!await qConfirm(o,it))return false;return run('savePR',{...o,items:it,id:i||undefined,ver:x.ver},'أُرسل الطلب للاعتماد')},on?'مراجعة وإرسال':'إرسال الطلب');qSum();qLoad()};
/* ---------- التوجيه والاعتماد ----------
   k = ما يختاره المستخدم (صنف مخزني / خدمة / مصروف / أصل)، ومنه rt الذي تفهمه الدورة: الخدمة والمستهلك مصروف له كود */
let T9=null;
const KT={stk:'صنف مخزني',svc:'خدمة',exp:'مصروف',ast:'أصل ثابت'},KR={stk:'stk',svc:'exp',exp:'exp',ast:'ast'},CK={stk:'stk',con:'stk',svi:'svc',svc:'svc',ast:'ast'},CR={stk:'stk',con:'exp',svi:'exp',svc:'exp',ast:'ast'};
const CG=[['stk','أصناف مخزنية'],['con','مستهلكات (لا تدخل المخزن)'],['svc','دليل الخدمات'],['svi','خدمات في دليل الأصناف'],['ast','أصول ثابتة']];
const rtB=k=>T9.j.form.lines.find(l=>l.bi===k),rtC=l=>T9.C[l.sv||l.it]||null;
const rtSet=l=>{const b=rtB(l.bi);if(b&&b.kind==='ast')l.k='ast';else if(b&&l.k==='ast')l.k='';
  let c=rtC(l);if(c&&CK[c.t]!==l.k){l.it=l.sv='';c=null}if(!c&&(l.it||l.sv)&&l.k!=='exp')l.it=l.sv='';if(l.k==='exp'){l.nw=null;l.it=l.sv=''}
  l.rt=c?CR[c.t]:KR[l.k]||'';if(c&&c.own)l.ba=c.acc;else if(b){if(b.accs.length===1)l.ba=b.accs[0][0];else if(!b.accs.some(a=>a[0]===l.ba))l.ba=''}else if(l.k!=='exp'&&l.k!=='svc')l.ba=''};
const rtMiss=l=>{if(l.no||l.lk)return '';const F=T9.j.form,b=rtB(l.bi),c=rtC(l);if(!l.k)return 'حدد نوع السطر، أو ابحث عن كوده مباشرة';
  if(l.k!=='exp'&&!c&&!(l.nw&&l.nw.name.trim()))return l.k==='svc'?'اختر الخدمة أو أنشئ خدمة جديدة':l.k==='ast'?'اختر الأصل أو أنشئ أصلًا جديدًا':'اختر الصنف أو أنشئ صنفًا جديدًا';
  if(F.has&&!l.bi)return c&&c.own&&!c.bi?'حساب «'+c.name+'» غير مدرج في بنود هذه الموازنة. اختر كودًا آخر أو وجّهه مصروفًا على بند':l.k==='ast'&&!F.lines.some(z=>z.kind==='ast')?'هذه الموازنة بلا بند للأصول. أضفه بتعديل على الموازنة، أو وجّه السطر مصروفًا، أو استبعده':'اختر بند الموازنة';
  if(b&&b.accs.length>1&&!l.ba&&!(l.k==='ast'&&F.doc&&F.doc.byCat)&&(l.k==='exp'||l.nw||(c&&!c.own)))return 'اختر الحساب';return l.k==='svc'&&l.nw&&!l.ba?'اختر حساب المصروف للخدمة الجديدة':''};
const rtHead=(x,i,extra='',end='')=>`<div class="prl-h"><b>${i+1}. ${esc(x.d)}</b><span class="mu">${q3(x.q)} ${esc(x.u)} × ${f(x.p)}</span>${extra}<strong>${f(x.amt)}</strong>${end}</div>`;
const rtLine=(l,i)=>{const x=T9.j.lines[i],F=T9.j.form,W=`<div class="prl off" data-l="${i}">`;
  if(l.lk)return W+`${rtHead(x,i)}<span class="mu">${esc([x.rtN,x.itN,x.biN,x.st].filter(Boolean).join(' · '))}</span></div>`;
  if(l.no)return W+`${rtHead(x,i,'<span class="mu">مستبعد، لن يُنفَّذ ولن يُحجز له شيء</span>',T9.m===2?'':`<button type="button" class="b s o" onclick="rtNo(${i},0)">إرجاع</button>`)}</div>`;
  const b=rtB(l.bi),c=rtC(l),m=rtMiss(l),byCat=l.k==='ast'&&F.doc&&F.doc.byCat,K=T9.j.cat.filter(z=>!l.k||CK[z.t]===l.k);
  const accL=b?b.accs:T9.j.accs||[],acc=(t,opt)=>accL.length>1||(!b&&accL.length)?`<div><label>${t}</label><select onchange="rtI(${i},'ba',this.value)"><option value="">${opt||'— اختر الحساب —'}</option>${accL.map(a=>`<option value="${esc(a[0])}"${a[0]===l.ba?' selected':''}>${esc(a[1])}</option>`).join('')}</select></div>`:accL.length?`<div><label>${t}</label><div class="kvv">${esc(accL[0][1])}</div></div>`:'';
  const io=z=>`<option value="${esc(z.id)}"${c&&z.id===c.id?' selected':''}>${esc(z.code)} · ${esc(z.name)}${z.t==='stk'?' — الرصيد '+q3(z.q):''}</option>`,grp=(n,U)=>U.length?`<optgroup data-g label="${n}">${U.map(io).join('')}</optgroup>`:'';
  const mine=l.k&&l.bi?K.filter(z=>z.bi===l.bi):[],rest=K.filter(z=>!mine.includes(z)),opts=grp('من نفس البند',mine)+CG.map(g=>grp(g[1],rest.filter(z=>z.t===g[0]))).join('');
  let r='';
  if(!l.k&&!l.all&&T9.j.cat.length*T9.L.length>9000)r=`<div class="prl-c"><label>أو</label><button type="button" class="b o" onclick="rtI(${i},'all',1)">ابحث في كل المكوّد</button></div>`; // دليل كبير وطلب طويل: القائمة الكاملة تُرسم عند طلبها
  else if(l.k!=='exp'){const nn={stk:'+ إنشاء صنف مخزني جديد',svc:'+ إنشاء خدمة جديدة',ast:'+ إنشاء أصل جديد'}[l.k];
    r=`<div class="prl-c"><label>${l.k==='svc'?'الخدمة في الدليل':l.k==='ast'?'الأصل في دليل الأصناف':l.k?'الصنف في الدليل':'أو ابحث في كل المكوّد'}</label><select onchange="rtI(${i},'code',this.value)"><option value="">— اختر —</option>${nn&&(l.k!=='svc'||T9.j.svcOn)?`<option value="+"${l.nw?' selected':''}>${nn}</option>`:''}${opts}</select></div>`;
    if(l.nw)r+=`<div><label>${l.k==='svc'?'اسم الخدمة الجديدة':'اسم الصنف الجديد'}</label><input value="${esc(l.nw.name)}" maxlength="150" oninput="rtN(${i},'name',this.value)"></div><div><label>الوحدة</label><input value="${esc(l.nw.unit)}" list="dl_units" oninput="rtN(${i},'unit',this.value)"></div>`+(l.k==='svc'?acc('حساب المصروف'):byCat&&b?`<div><label>فئة الأصل</label><select onchange="rtN(${i},'cat',this.value)">${optH(b.acats.map(z=>[z,z==='__none'?'بدون فئة':z]),l.nw.cat||b.acats[0])}</select></div>`:`<div><label>التصنيف (اختياري)</label><input value="${esc(l.nw.cat)}" oninput="rtN(${i},'cat',this.value)"></div>`)+(l.k==='ast'?`<div><label>العمر الإنتاجي (شهر)</label><input type="number" min="1" value="${esc(l.nw.life)}" oninput="rtN(${i},'life',this.value)"></div>`:'')}
  const bis=F.off||!l.k&&!l.bi?'':`<div><label>بند الموازنة</label><select onchange="rtI(${i},'bi',this.value)"><option value="">${F.has?'— اختر البند —':'— بدون بند —'}</option>${bOpts(F,l.bi,z=>!l.k||(z.kind==='ast')===(l.k==='ast'))}</select></div>`;
  let e='';if(l.k==='exp')e=acc('حساب المصروف',b||F.has?'':'— الحساب الافتراضي للمشتريات —');else if(b&&b.accs.length>1&&!byCat&&((l.nw&&l.k!=='svc')||(c&&!c.own)))e=acc(l.k==='ast'?'حساب الأصل':CR[(c||{}).t]==='exp'?'حساب المصروف':'حساب الصرف من المخزن');
  if(c&&l.bi&&c.bi&&c.bi!==l.bi&&(c.own||byCat))e+=`<div class="hint2">«${esc(c.name)}» محمّل على بند «${esc((rtB(c.bi)||{}).name||biN(c.bi)||'؟')}» لا على البند المختار. <button type="button" class="b s o" onclick="rtI(${i},'bi','${esc(c.bi)}')">استخدم بنده</button></div>`;
  const ks=Object.keys(KT).filter(k=>k!=='svc'||T9.j.svcOn||T9.j.cat.some(z=>z.t==='svi')||l.k==='svc');
  return `<div class="prl${m?' no':''}" data-l="${i}">${rtHead(x,i,l.why?`<span class="prl-s">مقترح ${esc(l.why)}</span>`:'',!T9.m&&T9.L.length>1?`<button type="button" class="b s o" title="اعتمد باقي الطلب بدون هذا السطر" onclick="rtNo(${i},1)">استبعاد</button>`:'')}
   <div class="prl-b"><div class="prl-k"><label>نوع السطر</label><div class="seg">${ks.map(k=>`<button type="button" class="${l.k===k?'on':''}" onclick="rtI(${i},'k','${k}')">${KT[k]}</button>`).join('')}</div></div>${r}${bis}${e}${m?`<div class="hint2">${esc(m)}</div>`:''}</div></div>`};
window.rtNo=(i,v)=>{T9.L[i].no=v;rtRe(T9.lite?undefined:i)};
const rtAmt=()=>{const m={};T9.L.forEach((l,i)=>{const v=T9.j.lines[i].amt;if(v>0&&!l.no&&!l.lk)m[l.bi||'']=r2((m[l.bi||'']||0)+v)});return m};
const rtTop=()=>{const a=rtAmt(),F=T9.j.form,ov=T9.m===1||T9.lite?[]:overs(F,a),nl=T9.L.length,left=T9.L.filter(rtMiss).length,rv=D.user.role==='admin'||['manager','officer'].includes(D.user.bud),fin=!T9.m&&T9.j.step.final;
  return (F.off?'':noDoc(F)+(T9.m===1?'':`<h4 style="margin:0 0 6px">الأثر على الموازنة ${F.doc?`<small class="mu">${esc(F.doc.no)} · ${esc(F.doc.name)}</small>`:''}</h4>${T9.lite?rtReal():impact(F,a,{oth:'أسطر لم تُوجَّه بعد'})}`))
   +(ov.length?`<div class="nt e"><span>${svg('warn',18)}</span><span>أكبر من المتاح في: ${ov.map(l=>esc(l.name)).join('، ')}. ${F.ctl==='block'?`لن يُقبل الاعتماد النهائي بهذا الشكل: ${nl>1?'استبعد السطر، أو ':''}اختر بندًا آخر، أو ${rv?'انقل إليه مبلغًا من بند آخر':'اطلب مناقلة إليه'}.`:'يمر الاعتماد مع تسجيل تنبيه بالتجاوز.'}</span>${rv&&F.doc?`<button type="button" class="b s o" data-a="rvn" data-i="T:${esc(F.doc.id)}">مناقلة</button>`:''}</div>`:'')
   +(T9.lite?'':`<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:14px 0 8px"><h4 style="margin:0;flex:1">توجيه الأسطر ${left?`<small style="color:var(--wn)">${left} من ${nl} يحتاج استكمالًا</small>`:`<small class="mu">مكتمل</small>`}</h4>${nl>1&&T9.L[0].k&&T9.L.some(l=>!l.k&&!l.no&&!l.lk)?`<button type="button" class="b s o" onclick="rtAll()">طبّق توجيه السطر الأول على الباقي</button>`:''}${rtEdB()}</div>`
   +(fin&&left&&!T9.j.coder?'<p class="mu" style="margin-top:0">إن لم تعرف الكود فاترك النافذة: تستطيع إدارة المشتريات أو الحسابات توجيه الأسطر من شاشة الطلب، ثم تعتمده أنت.</p>':''))};
// أثر الطلب للمصرح مما وُجّه فعلًا (لا من الاقتراحات)، وقبل أي توجيه: الطلب مقابل المتاح في الموازنة كلها
const rtReal=()=>{const m={},F=T9.j.form;T9.j.lines.forEach((l,i)=>{if(l.amt>0&&!T9.L[i].no)m[l.bi||'']=r2((m[l.bi||'']||0)+l.amt)});return Object.keys(m).some(Boolean)||!F.has||F.hide?impact(F,m,{oth:'أسطر لم تُوجَّه بعد'}):qBud(m['']||0,F)};
// المصرح يقرر الاحتياج: الجدول كما كتبه الطالب، والتوجيه لمن يعرف الأكواد
const rtLite=()=>{const R=T9.j.lines,c=R.some(l=>l.rtN);return `<div class="rwb" style="margin:14px 0 6px"><h4 style="margin:0">بنود الطلب</h4>${rtEdB()}</div>`+tbl(['م','البيان','الوحدة','الكمية','السعر','الإجمالي'].concat(c?['التوجيه']:[],['']),R.map((l,i)=>{const n=T9.L[i].no;return [i+1,n?`<s class="mu">${esc(l.d)}</s>`:esc(l.d),esc(l.u),q3(l.q),f(l.p),n?'<span class="mu">مستبعد</span>':`<b>${f(l.amt)}</b>`].concat(c?[esc([l.rtN,l.itN].filter(Boolean).join(' · ')||'—')]:[],[R.length>1?`<button type="button" class="b s o" onclick="rtNo(${i},${n?0:1})">${n?'إرجاع':'استبعاد'}</button>`:''])}))+`<p style="text-align:left"><b>الإجمالي: ${f(r2(R.reduce((s,l,i)=>s+(T9.L[i].no?0:l.amt),0)))}</b></p><div class="nt"><span>توجيه الأسطر على الأصناف والخدمات والبنود تتولاه إدارة المشتريات أو الحسابات أو المنفذ بعدك.</span><button type="button" class="b s o" onclick="rtFull()">أوجّهها الآن</button></div>`};
window.rtFull=()=>{T9.lite=false;rtRe()};
/* تعديل الطلب أثناء المراجعة: نفس جدول الطالب داخل نافذة المراجعة. يُحفظ وحده ثم تُكمل المراجعة على الطلب بعد تعديله، وما وُجّه من الأسطر يبقى كما هو */
const rtEdB=()=>T9.m||T9.ed?'':`<button type="button" class="b s o" onclick="rtEd(1)">تعديل الطلب</button>`;
const rtEdit=()=>{const p=T9.j.pr;return `<div class="rted"><div class="tb"><h3 style="margin:0">تعديل الطلب</h3></div><div class="fg2">${psl('المشروع / البرنامج',p.proj,'','— الإدارة العامة / دون مشروع —')}${dsl('الجهة / القسم الطالب',p.dept)}${fld('مطلوب قبل','need',p.need||'','date')}${sel('الأولوية','prio',priO,p.prio||'عادي')}</div><div id="pq">${qBody()}</div><div id="pqz"></div><div class="pq-a"><button type="button" class="b" onclick="rtSv()">حفظ التعديل</button><button type="button" class="b o" onclick="rtEd(0)">إلغاء التعديل</button></div><p class="mu">يُسجَّل ما غيّرته على الطلب باسمك، ويصل إشعار به لصاحب الطلب.</p></div>`};
const edLog=E=>(E||[]).length?`<details class="avb"${E.length<3?' open':''}><summary>تعديلات أثناء المراجعة <small class="mu">${E.length}</small></summary>${E.slice().reverse().map(e=>`<div class="edl"><b>${esc(e.by)}</b> <span class="mu">${esc(String(e.at).slice(0,16).replace('T',' '))}</span>${Math.abs(e.was-e.now)>0.004?` <span class="mu">الإجمالي ${f(e.was)} ← ${f(e.now)}</span>`:''}<ul>${e.ch.filter(c=>!/^الإجمالي:/.test(c)).map(c=>`<li>${esc(c)}</li>`).join('')}</ul></div>`).join('')}</details>`:'';
window.rtEd=on=>{const p=T9.j.pr;T9.ed=on;Q=on?{id:p.id,ver:p.ver,k:null,F:T9.j.form,L:T9.j.lines.map((z,n)=>({d:z.d,d0:z.d,it:z.it||'',bi:'',sn:z.sv?z.itN:'',u:z.u,q:z.q,p:z.p||'',pl:n}))}:null;rtRe();const s=$('#ms');if(s)s.style.display=on?'none':'';if(on){Q.k=[p.proj||'',today(),p.proj?'':p.dept||''].join('|');qSum()}};
window.rtSv=async()=>{const o=rd(),j=T9.j,id=j.pr.id,it=Q.L.filter(l=>String(l.d).trim()||+l.p).map(l=>({d:String(l.d).trim(),u:String(l.u||'').trim(),q:+l.q||0,p:+l.p||0,pl:l.pl}));
  if(!(o.dept||'').trim()){toast('اختر الجهة الطالبة',1);return}if(!it.length){toast('أضف سطرًا واحدًا على الأقل',1);return}
  for(const [n,z] of it.entries()){const bad=!z.d?'اكتب البيان':z.q<=0?'الكمية يجب أن تكون أكبر من صفر':'';if(bad){toast('السطر '+(n+1)+': '+bad,1);return}}
  const keep=T9.L,b=$('.rted .b');if(b)b.disabled=true;const r=await run('editPR',{id,ver:j.pr.ver,items:it,need:o.need,prio:o.prio,dept:o.dept,proj:o.proj},'حُفظ تعديل الطلب');if(b)b.disabled=false;if(!r)return;
  if(r.moved){toast('حُفظ التعديل، وانتقل الطلب بقيمته الجديدة إلى سلسلة أخرى عند صاحب الخطوة فيها');pgDirty=false;dlg.close();return}
  const mv=(o.proj||'')!==(j.pr.proj||'')||(o.dept||'')!==(j.pr.dept||'');await A.prok(id,0,{lite:T9.lite,L:it.map(z=>mv||z.pl===undefined||nz(j.lines[z.pl].d)!==nz(z.d)?null:keep[z.pl])})};
const rtBody=()=>T9.ed?rtEdit():`<div id="rth">${rtTop()}</div><datalist id="dl_units">${listOf('l_units').map(u=>`<option value="${esc(u)}">`).join('')}</datalist><div id="rtl">${T9.lite?rtLite():T9.L.map(rtLine).join('')}</div>`;
const rtRe=i=>{const e=$('#rtb');if(!e||!T9)return;const o=i===undefined?null:e.querySelector(`.prl[data-l="${i}"]`);if(!o){e.innerHTML=rtBody();return}$('#rth').innerHTML=rtTop();o.outerHTML=rtLine(T9.L[i],i)};
const newIt=i=>({name:T9.j.lines[i].d.slice(0,150),unit:T9.j.lines[i].u||'',cat:'',life:60});
window.rtN=(i,k,v)=>{const l=T9.L[i];if(l.nw)l.nw[k]=k==='life'?+v||0:v};
window.rtI=(i,k,v)=>{const l=T9.L[i],c0=rtC(l),auto=!l.bi||(c0&&c0.bi===l.bi);l.why='';
  if(k==='code'){const c=T9.C[v];l.nw=v==='+'?newIt(i):null;l.it=c&&c.t!=='svc'?v:'';l.sv=c&&c.t==='svc'?v:'';if(c){l.k=CK[c.t];if(auto)l.bi=c.bi||'';l.ba=''}else if(auto&&c0)l.bi=''}
  else if(k==='k'){l.k=v;const b=rtB(l.bi);if(b&&(b.kind==='ast')!==(v==='ast')||auto&&c0){l.bi='';l.ba=''}l.it=l.sv='';l.nw=null;const n=nz(T9.j.lines[i].d),z=v==='exp'?null:T9.j.cat.find(q=>CK[q.t]===v&&nz(q.name)===n);if(z){l[z.t==='svc'?'sv':'it']=z.id;if(!l.bi)l.bi=z.bi||''}}
  else if(k==='ba'){l.ba=v;if(v&&!l.bi){const b=T9.j.form.lines.find(z=>z.kind==='exp'&&z.accs.some(a=>a[0]===v));if(b)l.bi=b.bi}}
  else l[k]=v;
  rtSet(l);rtRe(i)};
window.rtAll=()=>{const a=T9.L[0];T9.L.forEach((l,i)=>{if(!i||l.no||l.lk||l.k)return;l.k=a.k;l.bi=a.bi;l.ba=a.ba;if(a.k==='svc'){l.sv=a.sv;l.it=a.it}if(a.nw)l.nw=Object.assign(newIt(i),{cat:a.nw.cat,life:a.nw.life});rtSet(l)});rtRe()};
/* m: 0 خطوة اعتماد، 1 تعديل التوجيه بعد الاعتماد، 2 توجيه بلا اعتماد (المشتريات أو الحسابات) */
A.prok=async(i,m,dr)=>{let j;m=m===1||m===2?m:0;try{toast('جارٍ التحميل…');j=await api('prInfo',{id:i,full:1})}catch(e){toast(e.message,1);return}
  if(m===1?!j.fix:m===2?!j.code:!j.step.can){toast('هذه الخطوة ليست لك أو سبق تنفيذها',1);return}
  // السطر غير الموجَّه يبدأ بالاقتراح (آخر طلب مماثل، أو مكوّد بنفس الاسم) ويغيّره من يوجّه إن لزم
  const fin=j.step.final,C={};j.cat=j.cat||[];j.cat.forEach(c=>C[c.id]=c);
  T9={j,m,C,lite:dr&&dr.lite===false?false:!m&&!fin&&!j.coder,L:j.lines.map((x,n)=>{if(dr&&dr.L[n])return dr.L[n];const g=!x.rt&&x.sg||{},z={rt:x.rt||g.rt||'',bi:x.bi||g.bi||'',ba:x.ba||g.ba||'',it:x.it||g.it||'',sv:x.sv||g.sv||'',nw:x.nw||null,why:g.why||'',no:x.xc&&m!==1?1:0,lk:m===1&&(x.done||x.spent>0)?1:0},c=C[z.sv||z.it];
    z.k=c?CK[c.t]:z.nw&&z.nw.k==='svc'||z.sv?'svc':z.rt;if(z.nw&&z.nw.acc)z.ba=z.nw.acc;if(!z.bi&&c)z.bi=c.bi||'';return z})};T9.L.forEach(l=>{if(!l.lk)rtSet(l)});
  const p=j.pr;
  mdl((m===1?'تعديل توجيه ':m===2?'توجيه أسطر ':fin?'توجيه واعتماد ':'مراجعة بنود ')+p.no,kv('الطالب',p.byName)+kv('المشروع',p.projName||'الإدارة العامة / دون مشروع')+kv('الجهة',dpl(p.dept))+kv('مطلوب قبل',p.need)+(p.note?`<div class="full"><label>ملاحظات الطالب</label><div>${esc(p.note)}</div></div>`:'')+(p.ed.length?`<div class="full">${edLog(p.ed)}</div>`:'')+`<div class="full" id="rtb">${rtBody()}</div>`+(m===1?(j.lines.some(l=>l.rt)?fld('سبب التعديل (إلزامي)','reason','','ta','full'):''):m===2?'<div class="full mu">يُحفظ التوجيه على الطلب دون اعتماده، ويمكن حفظه ناقصًا واستكماله لاحقًا. يصل للمعتمد الأخير جاهزًا.</div>':fin||T9.lite?'':'<div class="full mu">موافقتك تنقل الطلب للخطوة التالية بما حددته هنا. التوجيه اختياري في هذه الخطوة، ويستكمله المنفذ.</div>'),
   async()=>{if(T9.ed)return false;if(fin&&!m||m===1){const n=T9.L.findIndex(rtMiss);if(n>=0){toast('السطر '+(n+1)+' «'+j.lines[n].d+'»: '+rtMiss(T9.L[n]),1);const e=$('#rtb .prl[data-l="'+n+'"]');if(e)e.scrollIntoView({block:'center'});return false}}
    const nwO=l=>l.nw&&l.nw.name.trim()?(l.k==='svc'?{k:'svc',name:l.nw.name,unit:l.nw.unit,acc:l.ba}:l.nw):undefined;
    const route=T9.lite?T9.L.map((l,n)=>({i:n,no:l.no?1:0})):T9.L.map((l,n)=>({i:n,no:l.no?1:0,rt:l.rt,bi:l.bi,ba:l.ba,it:l.nw?'':l.it,sv:l.nw?'':l.sv,nw:nwO(l)})).filter((z,n)=>!T9.L[n].lk);
    if(m===1){const rs=((rd().reason)||'').trim();if($('#m [name=reason]')&&rs.length<3){toast('اكتب سبب التعديل',1);return false}return run('reroutePR',{id:i,ver:p.ver,reason:rs,route},'تم تعديل التوجيه')}
    if(m===2){const r=await run('routePR',{id:i,ver:p.ver,route},'حُفظ التوجيه');if(r&&r.left)toast('حُفظ التوجيه، وبقي '+r.left+' سطر بلا توجيه');return r}
    const r=await run('decidePR',{id:i,ver:p.ver,decision:'معتمد',route},'تم اعتماد الطلب');if(r&&r.bud)toast('✓ '+r.bud);return r},m?'حفظ التوجيه':fin?(j.on?'اعتماد وحجز المبلغ':'اعتماد الطلب'):'موافقة وتمرير')};
A.prfx=i=>A.prok(i,1);
A.prcd=i=>A.prok(i,2);
// من يوجّه الأسطر: المشتريات والحسابات ومدير النظام (مرآة شرط الخادم)
const coder=()=>is('admin','procurement','finance')||['admin','manager','accountant'].includes(D.user.acc);
/* ---------- متابعة الطلب بعد الاعتماد ---------- */
const prBox=async i=>{const e0=$('#prb');if(!e0)return;try{const j=await api('prInfo',{id:i}),e=$('#prb');if(!e||e!==e0)return;const p=j.pr,a={};j.rows.forEach(r=>a[r.bi]=r.amount);if(j.none)a['']=j.none;const ap=['معتمد','محوّل','منصرف','مغلق'].includes(p.st);
  const act=[];if(p.st==='جديد'&&j.step.can)act.push(btn('prok',p.id,j.step.final?'توجيه واعتماد':'مراجعة وتمرير'));if(j.code)act.push(btn('prcd',p.id,j.lines.every(l=>l.rt||l.xc)?'مراجعة التوجيه':'توجيه الأسطر',j.step.can?'o':''));
  if(p.st==='معتمد')act.push(...prActs(ver('pr',i)));
  if(j.fix&&j.lines.some(l=>!l.done&&!l.spent))act.push(btn('prfx',p.id,j.lines.some(l=>l.rt)?'تعديل التوجيه':'توجيه الأسطر','o'));
  const T1=k=>r2(j.lines.reduce((s,l)=>s+(k==='amt'&&l.xc?0:l[k]),0)),t0=$('#prt');if(ap&&t0)t0.hidden=true;
  e.innerHTML=edLog(p.ed)+(ap?`${tbl(['م','البيان','الكمية','السعر','المعتمد'].concat(j.form.off?[]:['بند الموازنة'],['التوجيه','صُرف مباشرة','الحالة']),j.lines.map((l,n)=>[n+1,esc(l.d)+(l.itN||l.baN?`<br><small class="mu">${esc(l.itN||l.baN)}</small>`:''),q3(l.q)+' '+esc(l.u),f(l.p),l.xc?`<s class="mu">${f(l.amt)}</s>`:f(l.amt)].concat(j.form.off?[]:[esc(l.biN||'—')],[l.rtN&&!l.xc?st(l.rtN,'nu'):'—',l.spent?f(l.spent):'—',esc(l.st||'—')])).concat([['','<b>الإجمالي</b>','','',`<b>${f(T1('amt'))}</b>`].concat(j.form.off?[]:[''],['',T1('spent')?`<b>${f(T1('spent'))}</b>`:'—',''])]))}`:j.on?`<h4>الأثر على الموازنة ${j.form.doc?`<small class="mu">${esc(j.form.doc.no)}</small>`:''}</h4>${noDoc(j.form)}${impact(j.form,a,{oth:'أسطر لم تُوجَّه بعد'})}`:'')
   +(j.pays.length?`<h4>سندات الصرف</h4>${tbl(['السند','التاريخ','المبلغ','البيان','بواسطة','الحالة',''],j.pays.map(x=>[esc(x.no),esc(x.date),f(x.amount),esc(x.memo),esc(x.by||''),st(x.st),x.st==='مرحّل'&&D.user.mods.acc&&['admin','manager'].includes(D.user.role==='admin'?'admin':D.user.acc)?btn('prun',x.id+'|'+x.no,'عكس','r'):'']))}`:'')
   +(act.length?`<div class="pq-a">${act.join('')}</div>`:'')}catch(x){const e=$('#prb');if(e)e.innerHTML='<p class="mu">'+esc(x.message)+'</p>'}};
const prActs=x=>{if(!x||x.st!=='معتمد')return [];const b=[];if(is('admin','procurement')){b.push(btn('cv',x.id,'أمر توريد','g'));if(A.nrfq)b.push(btn('rfpr',x.id,'طلب عروض أسعار','o'))}
  if(canSpend()&&x.items.some(z=>z.rt==='exp'&&!z.cl))b.push(btn('spr',x.id,'صرف مباشر','g'));
  if(is('admin','approver','procurement')&&(BON()||routed(x)))b.push(btn('clpr',x.id,'إقفال الباقي','o'));return b};
// أمر توريد من الطلب: كله، أو أسطر مختارة لمورد والباقي لمورد آخر
A.cv=async i=>{const x=ver('pr',i);if(!BON()&&!routed(x))return A.npo('',i);let j;try{j=await api('prInfo',{id:i})}catch(e){toast(e.message,1);return}
  const R=j.lines.map((l,n)=>({...l,n})).filter(l=>!l.done&&!l.spent);if(!R.length){toast('لا توجد أسطر متبقية لأمر توريد',1);return}if(R.length===1)return A.npo('',i,undefined,[R[0].n]);
  const mix=R.some(l=>l.rt!=='exp');
  const d=sheet('أسطر أمر التوريد',`<p class="mu">اختر ما يورّده هذا المورد. الباقي يظل محجوزًا على الطلب لأمر آخر${R.some(l=>l.rt==='exp')?' أو لصرف مباشر':''}.</p>${R.map(l=>`<label class="chk" style="display:flex;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--l)"><input type="checkbox" value="${l.n}"${!mix||l.rt!=='exp'?' checked':''}><span style="flex:1"><b>${esc(l.d)}</b><br><small class="mu">${esc([l.rtN,l.biN].filter(Boolean).join(' · '))}</small></span><b>${f(l.amt)}</b></label>`).join('')}`,{foot:'<button type="button" class="b" data-ok>متابعة</button><button type="button" class="b o" data-shx>رجوع</button>'});
  d.querySelector('[data-ok]').onclick=()=>{const ix=[...d.querySelectorAll('input:checked')].map(z=>+z.value);if(!ix.length){toast('اختر سطرًا واحدًا على الأقل',1);return}d.close();A.npo('',i,undefined,ix)}};
A.spr=async i=>{let j;try{j=await api('prInfo',{id:i})}catch(e){toast(e.message,1);return}
  const R=j.lines.map((l,n)=>({...l,n})).filter(l=>l.rt==='exp'&&l.left>0.004);if(!R.length){toast('لا توجد أسطر مصروفات متبقية للصرف',1);return}
  mdl('صرف مباشر على '+j.pr.no,kv('الطالب',j.pr.byName)+kv('المشروع',j.pr.projName||'الإدارة العامة / دون مشروع')+sel('الصرف من','cash',D.acc.payAccts.map(z=>[z.id,z.code+' · '+z.name+' (رصيد '+f(z.bal)+')']))+fld('التاريخ','date',today(),'date')+fld('المستلم','to',j.pr.byName)+fld('رقم الفاتورة / الإيصال','ref')
   +`<div class="full">${tbl(['السطر','البند','الحساب','المتبقي المعتمد','المبلغ المصروف'],R.map(l=>[esc(l.d),esc(l.biN||'—'),esc(l.baN||'—'),f(l.left),`<input type="number" class="spa" data-n="${l.n}" min="0" max="${l.left}" step="0.01" value="${l.left}" style="width:130px" aria-label="المبلغ">`]))}</div><div class="full"><label class="chk"><input type="checkbox" id="spc"> لن يُصرف باقٍ على هذه الأسطر: أعد الفرق إلى البند</label></div>`,
   ()=>{const o=rd(),lines=$$('#m .spa').map(z=>({i:+z.dataset.n,amount:+z.value||0})).filter(z=>z.amount>0);if(!lines.length){toast('أدخل مبلغًا لسطر واحد على الأقل',1);return false}return run('spendPR',{id:i,ver:j.pr.ver,date:o.date,cash:o.cash,to:o.to,ref:o.ref,close:$('#spc').checked,lines},'تم الصرف وترحيل السند')},'صرف وترحيل')};
A.clpr=i=>{const x=ver('pr',i);mdl('إقفال باقي '+x.no,'<div class="full mu">الأسطر التي لم تُنفَّذ تُقفل ويعود مبلغها المحجوز إلى بندها. ما صدر له أمر توريد أو صُرف يبقى كما هو.</div>'+fld('سبب الإقفال (إلزامي)','reason','','ta','full'),async()=>{const r=rd().reason.trim();if(!r){toast('اكتب سبب الإقفال',1);return false}const j=await run('closePR',{id:i,ver:x.ver,reason:r},'أُقفل الباقي');if(j&&j.free>0)toast('عاد '+f(j.free)+' إلى الموازنة');return j},'إقفال')};
A.prun=s=>{const [id,no]=String(s).split('|');mdl('عكس سند الصرف '+no,'<div class="full mu">يُنشأ قيد عكسي ويعود المبلغ محجوزًا على الطلب.</div>'+fld('سبب العكس (إلزامي)','reason','','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب السبب',1);return false}return run('unspendPR',{id,reason:r},'تم عكس السند')},'عكس السند')};

// عند من يقف الطلب الجديد الآن في سلسلة الاعتماد
const atN=x=>{const a=x.st==='جديد'&&D.ap&&D.ap.at&&D.ap.at[x.id];return a?`<br><small class="mu">عند ${esc(a[0]+(a[1].length?': '+a[1].join('، '):''))}</small>`:''};

/* ---------- لوحة التحكم ---------- */
V.p_dash=()=>{const me=D.user.username,all=is('admin','approver','procurement','finance'),NO=D.npo?D.po.concat(D.npo):D.po,NR=D.npr?D.pr.concat(D.npr):D.pr,nap=D.acc.nap,po=NO.filter(p=>p.st!='ملغي'),by={};po.forEach(p=>by[p.sup]=(by[p.sup]||0)+T(p));
const e=Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,6),mx=e[0]?e[0][1]:1,n=(l,s)=>l.filter(x=>x.st==s).length;
const apPay=(D.acc.ap||[]).filter(x=>x.o>0.004).length,todo=(is('admin','approver')?n(D.pr,'جديد')+n(D.po,'مسودة'):0)+(is('admin','procurement')?n(D.pr,'معتمد')+(S().invLink?0:n(D.po,'معتمد')):0)+(is('admin','finance')?(S().accLink?apPay:n(D.po,'مستلم')):0)+D.pr.filter(x=>x.by==me&&x.st=='مرفوض').length;
const cd=[['بانتظار إجراء منك',todo]];
if(all)cd.push(['طلبات شراء جديدة',n(NR,'جديد')],['أوامر قيد التنفيذ',n(NO,'مسودة')+n(NO,'معتمد')+n(NO,'مستلم جزئيًا')],['إجمالي المشتريات (ج.م)',f(po.reduce((s,p)=>s+T(p),0))],['مستحق السداد (ج.م)',S().accLink?f(nap?nap.o:(D.acc.ap||[]).reduce((s,x)=>s+x.o,0)):f(po.filter(p=>['معتمد','مستلم جزئيًا','مستلم'].includes(p.st)).reduce((s,p)=>s+T(p),0))]);
else cd.push(['إجمالي طلباتي',D.pr.length],['قيد الاعتماد',n(D.pr,'جديد')],['معتمدة',n(D.pr,'معتمد')+n(D.pr,'محوّل')+n(D.pr,'منصرف')],['مرفوضة',n(D.pr,'مرفوض')]);
const lt=all?D.po.filter(p=>lateD(p)):[],M=lastMonths(6),mv=M.map(m=>[m[1],po.filter(p=>!['مسودة','مرفوض'].includes(p.st)&&String(p.date).startsWith(m[0])).reduce((s,p)=>s+T(p),0)]);const ltN=NO.filter(lateD).length;if(all)cd.push(['توريدات متأخرة',ltN,ltN?'al':'','p_po']);
return cardsH(cd)+
(all?CH.grid([[2,CH.box({t:'cols',title:'قيمة المشتريات شهريًا',kpi:kfmt(mv.reduce((s,x)=>s+x[1],0)),ku:'ج.م في 6 أشهر',x:mv.map(x=>x[0]),s:[{n:'ج.م',v:mv.map(x=>x[1])}],by:'حسب المورد',more:i=>{const o={};po.filter(p=>!['مسودة','مرفوض'].includes(p.st)&&String(p.date).startsWith(M[i][0])).forEach(p=>{const k=supN(p.sup);o[k]=(o[k]||0)+T(p)});return Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,10)},go:'proc|p_po'})],[1,CH.box(CH.top(e.map(x=>[supN(x[0]),x[1]]),{title:'أعلى الموردين إنفاقًا',u:'ج.م',tot:e.reduce((s,x)=>s+x[1],0),pct:1,go:'proc|p_rep',none:'لا توجد أوامر توريد بعد'}))]])+(lt.length?`<div class="box"><h3>توريدات تجاوزت موعدها</h3>${tbl(['الأمر','المورد','موعد التسليم','التأخير','الاستلام',''],lt.sort((a,b)=>lateD(b)-lateD(a)).slice(0,8).map(p=>[p.no,esc(supN(p.sup)),p.dd,`<b style="color:var(--er)">${lateD(p)} يوم</b>`,recPct(p),btn('vpo',p.id,'عرض','o')]))}</div>`:''):'')+
`<div class="box"><h3>آخر طلبات الشراء</h3>${tbl(['الرقم','التاريخ','الجهة','المشروع','التقدير','الحالة'],D.pr.slice(0,5).map(p=>[p.no,p.date,esc(dpl(p.dept)),esc(pjl(p.proj)),f(sum(p.items)),st(p.st)]))}</div>`+
(all?`<div class="box"><h3>آخر أوامر التوريد</h3>${tbl(['الرقم','التاريخ','المورد','الإجمالي','الحالة'],D.po.slice(0,5).map(p=>[p.no,p.date,esc(supN(p.sup)),f(T(p)),st(p.st)]))}</div>`:'')};

/* ---------- طلبات الشراء ---------- */
V.p_pr=()=>{const me=D.user.username;return head('طلبات الشراء','npr','+ طلب شراء جديد')+`<div class="box">${tbl(['الرقم','التاريخ','مطلوب قبل','الطالب','الجهة','المشروع','التقدير (ج.م)'].concat(['التوجيه','الأولوية','الحالة','إجراءات']),D.pr.map(x=>{const own=x.by==me;let b=btn('vpr',x.id,'عرض','o')+btn('ppr',x.id,'طباعة','g')+btn('pprx',x.id,'Excel','g');
if(x.st=='جديد'&&wfOk('PR',x.id,is('admin','approver')&&(!own||is('admin'))))b+=btn('ok',x.id,D.ap&&D.ap.at&&D.ap.at[x.id]&&(D.ap.at[x.id][2]===0||D.ap.at[x.id][0]==='المصرح')?'مراجعة وتمرير':'توجيه واعتماد')+btn('rj',x.id,'رفض','r');
else if(x.st=='جديد'&&coder())b+=btn('prcd',x.id,'توجيه الأسطر');
if((own||is('admin'))&&['جديد','مرفوض'].includes(x.st))b+=btn('npr',x.id,x.st=='مرفوض'?'تعديل وإعادة إرسال':'تعديل','o');
b+=prActs(x).join('');
b+=btn('cpr',x.id,'نسخ','o');
if(!['محوّل','منصرف'].includes(x.st)&&(is('admin')||(own&&x.st=='جديد')))b+=btn('dpr',x.id,'حذف','r');
const lt=x.need&&x.need<today()&&['جديد','معتمد'].includes(x.st);
return[x.no,x.date,x.need?`<span${lt?' style="color:var(--er);font-weight:700"':''}>${esc(x.need)}</span>`:'—',esc(x.byName),esc(dpl(x.dept)),esc(pjl(x.proj)),f(sum(x.items))].concat([rtS(x),x.prio&&x.prio!=='عادي'?st(x.prio):'عادي',st(x.st)+atN(x)+(x.st=='مرفوض'&&x.reason?`<br><small class="mu">${esc(x.reason)}</small>`:''),b])}))}</div>`};
A.vpr=i=>{const x=ver('pr',i);mdl('طلب شراء '+x.no,kv('الرقم',x.no)+kv('الحالة',x.st)+kv('الطالب',x.byName)+kv('التاريخ',x.date)+kv('الجهة',dpl(x.dept))+kv('المشروع',pjl(x.proj))+kv('الأولوية',x.prio||'عادي')+kv('مطلوب قبل',x.need)+(x.reason?kv('سبب الرفض',x.reason):'')+(x.actBy?kv('آخر إجراء بواسطة',x.actBy):'')+'<div class="full" id="prt">'+itemsView(x.items)+'</div><div class="full" id="prb"><p class="mu">جارٍ تحميل موقف الطلب…</p></div>'+attBox('PR',x.id)+(x.note?`<div class="full"><label>ملاحظات</label>${esc(x.note)}</div>`:'')+`<div class="full">${btn('ppr',x.id,'طباعة','g')} ${btn('pprx',x.id,'Excel','g')}</div>`,null);prBox(i)};
A.cpr=i=>A.npr('',i);
A.rfpr=i=>{A.jump&&A.jump('proc|p_rfq');A.nrfq();const e=$('#m [name=prId]');if(e){e.value=i;e.dispatchEvent(new Event('change',{bubbles:true}))}};
A.npr=(i,cp)=>{const src=cp?ver('pr',cp):null,x=i?ver('pr',i):src?{items:src.items,dept:src.dept,proj:src.proj,note:src.note,prio:src.prio,date:today()}:{items:[],dept:D.user.dept||'',date:today()};nprF(i,x,i?'تعديل طلب شراء '+x.no:cp?'طلب شراء (نسخة من '+src.no+')':'طلب شراء جديد')};
A.ok=i=>A.prok(i);
A.rj=i=>mdl('رفض الطلب '+ver('pr',i).no,fld('سبب الرفض (إلزامي)','reason','','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب سبب الرفض',1);return false}return run('decidePR',{id:i,ver:ver('pr',i).ver,decision:'مرفوض',reason:r},'تم رفض الطلب')},'تأكيد الرفض');
A.dpr=async i=>{if(await ask('تأكيد حذف الطلب؟'))run('delPR',{id:i},'تم الحذف')};
/* طباعة طلب الشراء (A4 بنفس هوية أمر التوريد) / تصدير Excel */
A.ppr=(i,xl)=>{const x=ver('pr',i);if(!x)return;const sb=sum(x.items),P=(l,t)=>t?`<p><b>${l}:</b> ${esc(t)}</p>`:'',ap=['معتمد','محوّل','منصرف','مغلق'].includes(x.st)&&x.actBy,hb=x.items.some(z=>z.bi),hr=x.items.some(z=>z.rt);
docOut(printHead('طلب شراء')+`
<div class="g"><div><h4>بيانات الطلب</h4>${P('رقم الطلب',x.no)+P('التاريخ',x.date)+P('الحالة',x.st)+P('الأولوية',x.prio)+P('مطلوب قبل',x.need)}</div><div><h4>الجهة الطالبة</h4>${P('الجهة / القسم',dpl(x.dept))+P('مقدّم الطلب',x.byName)+P('المشروع / البرنامج',pjl(x.proj))}</div></div>
<table><thead><tr><th>م</th><th>البيان</th><th>الوحدة</th><th>الكمية</th><th>السعر التقديري</th><th>الإجمالي</th>${hb?'<th>بند الموازنة</th>':''}${hr?'<th>التوجيه</th>':''}</tr></thead><tbody>${x.items.map((z,n)=>`<tr><td>${n+1}</td><td>${esc(z.d)}</td><td>${esc(z.u)}</td><td>${z.q}</td><td>${f(z.p)}</td><td>${f(L(z))}</td>${hb?`<td>${esc(biN(z.bi)||'—')}</td>`:''}${hr?`<td>${esc([rtL(z),cdL(z)].filter(Boolean).join(' · ')||'—')}</td>`:''}</tr>`).join('')}</tbody></table>
<div class="tt"><p><span>الإجمالي التقديري (ج.م)</span><span>${f(sb)}</span></p></div>
${x.st=='مرفوض'&&x.reason?`<p><b>سبب الرفض:</b> ${esc(x.reason)}</p>`:''}${x.note?`<p><b>ملاحظات:</b> ${esc(x.note)}</p>`:''}<div class="sg"><div>مقدّم الطلب<br>${esc(x.byName)}</div><div>${ap?'المعتمد<br>'+esc(x.actBy):'مدير الإدارة / المعتمد'}</div><div>إدارة المشتريات</div></div>`+printFoot(),'طلب شراء '+x.no,xl)};
A.pprx=i=>A.ppr(i,1);

/* ---------- أوامر التوريد ---------- */
const recPct=p=>{if(!['معتمد','مستلم جزئيًا','مستلم','مدفوع'].includes(p.st))return '—';const tot=p.items.reduce((s,x)=>s+x.q*x.p,0)||1,got=p.items.reduce((s,x,i)=>s+Math.min(x.q,(p.rec||[])[i]||0)*x.p,0);return Math.round(got/tot*100)+'%'};
const nx=p=>{
  if(p.st=='مسودة')return['معتمد','اعتماد',['admin','approver']];
  if(p.st=='معتمد'&&!S().invLink)return['مستلم','تأكيد الاستلام',['admin','procurement']];
  if(p.st=='مستلم'&&!S().accLink)return['مدفوع','تسجيل السداد',['admin','finance']];
  return null;
};
let PF='';window.poF=v=>{PF=v;render()};
const POF=[['','كل الأوامر'],['open','المفتوحة'],['late','المتأخرة'],['draft','بانتظار الاعتماد'],['done','المستلمة والمسددة']];
const poOk=p=>!PF||(PF==='open'?['معتمد','مستلم جزئيًا'].includes(p.st):PF==='late'?lateD(p)>0:PF==='draft'?p.st==='مسودة':['مستلم','مدفوع'].includes(p.st));
V.p_po=()=>{const ac=S().accLink;return head('أوامر التوريد',is('admin','procurement')?'npo':'','+ أمر توريد جديد',`<select onchange="poF(this.value)">${POF.map(o=>`<option value="${o[0]}"${PF===o[0]?' selected':''}>${o[1]}</option>`).join('')}</select>`)+`<div class="box">${tbl(['الرقم','التاريخ','المورد','موعد التسليم','الإجمالي (ج.م)','الاستلام'].concat(ac?['المسدد','المتبقي للمورد']:[]).concat(['الحالة','إجراءات']),D.po.filter(poOk).map(p=>{const n=nx(p),a=apOf(p.id),ld=lateD(p);
return[esc(p.no)+(+p.rv?` <small class="mu">مراجعة ${+p.rv}</small>`:''),p.date,`<b>${esc(supN(p.sup))}</b>${p.prno?`<br><small class="mu">${esc(p.prno)}</small>`:''}`,p.dd?(ld?`<b style="color:var(--er)">${esc(p.dd)}</b><br><small style="color:var(--er)">متأخر ${ld} يوم</small>`:esc(p.dd)):'—',f(T(p)),recPct(p)].concat(ac?[a?f(a.p):'—',a?f(a.o):'—']:[]).concat([st(p.st),
btn('vpo',p.id,'عرض','o')+(n&&(n[0]==='معتمد'?wfOk('PO',p.id,is(...n[2])):is(...n[2]))?btn('adv',p.id+'|'+n[0],n[1]):'')+(canPayNow(p)?btn('pay',p.id,'سداد','g'):'')+(['معتمد','مستلم جزئيًا'].includes(p.st)&&is('admin','procurement')?btn('cls',p.id,'إغلاق الاستلام','o'):'')+btn('pp',p.id,'طباعة','g')+btn('ppx',p.id,'Excel','g')+(['مسودة','مرفوض'].includes(p.st)&&is('admin','procurement')?btn('npo',p.id,p.st=='مرفوض'?'تعديل وإعادة إرسال':'تعديل','o'):'')+(p.st=='مسودة'&&wfOk('PO',p.id,is('admin','approver')&&(p.by!==D.user.username||is('admin')))?btn('rpo',p.id,'رفض','r'):'')+(p.st=='معتمد'&&!(p.rec||[]).some(z=>+z>0)&&is('admin','procurement')?btn('opo',p.id,'إعادة فتح للتعديل','o'):'')+(is('admin','procurement')?btn('cpo',p.id,'نسخ','o'):'')+(['مسودة','معتمد'].includes(p.st)&&is('admin','procurement')?btn('adv',p.id+'|ملغي','إلغاء','o'):'')+(is('admin')&&['مسودة','ملغي'].includes(p.st)?btn('dpo',p.id,'حذف','r'):'')])}))}</div>`};
A.rpo=i=>{const p=ver('po',i);mdl('رفض أمر التوريد '+p.no,`<div class="full mu">يعود الأمر لمسؤول المشتريات مع السبب ليعدّله ويعيد إرساله.</div>`+fld('سبب الرفض (إلزامي)','reason','','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب سبب الرفض',1);return false}return run('rejectPO',{id:i,ver:p.ver,reason:r},'تم رفض أمر التوريد')},'تأكيد الرفض')};
A.opo=i=>{const p=ver('po',i);mdl('إعادة فتح '+p.no+' للتعديل',`<div class="full mu">يعود الأمر مسودة برقم مراجعة جديد ويحتاج اعتمادًا من جديد. لا يُعاد فتح أمر استُلم منه شيء.</div>`+fld('سبب التعديل (إلزامي)','reason','','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب سبب التعديل',1);return false}return run('reopenPO',{id:i,ver:p.ver,reason:r},'أُعيد فتح الأمر').then(z=>{if(z!==false)setTimeout(()=>A.npo(i),60);return z!==false})},'إعادة فتح')};
A.cpo=i=>A.npo('','',i);
A.vpo=i=>{const p=ver('po',i),s=D.sup.find(x=>x.id==p.sup)||{};mdl('أمر توريد '+p.no,kv('الرقم',p.no+(+p.rv?' (مراجعة '+p.rv+')':''))+kv('الحالة',p.st)+kv('المورد',s.name)+kv('التاريخ',p.date)+kv('طلب الشراء',p.prno)+kv('المشروع',pjl(p.proj))+kv('موقع التسليم',p.loc)+kv('تاريخ التسليم',p.dd?p.dd+(lateD(p)?' — متأخر '+lateD(p)+' يوم':''):'')+(p.rfq?kv('عروض الأسعار',p.rfq):'')+kv('نسبة الاستلام',recPct(p))+(Array.isArray(p.inv)&&p.inv.some(z=>+z)?kv('المفوتر (كميات)',p.inv.map((z,n)=>q3(z||0)+' / '+q3((p.items[n]||{}).q||0)).join(' ، ')):'')+(S().accLink&&apOf(p.id)?kv('المفوتر (شامل الضريبة)',f(apOf(p.id).b))+kv('المسدد',f(apOf(p.id).p))+kv('المتبقي للمورد',f(apOf(p.id).o)):'')+(p.actBy?kv('آخر إجراء بواسطة',p.actBy):'')+itemsView(p.items,p.vat,p.rec)+attBox('PO',p.id)+(p.note?`<div class="full"><label>ملاحظات</label>${esc(p.note)}</div>`:'')+`<div class="full">${btn('pp',p.id,'طباعة','g')} ${btn('ppx',p.id,'Excel','g')}</div>`,null)};
A.adv=async i=>{const[id,to]=i.split('|');if(await ask(to=='ملغي'?'تأكيد إلغاء أمر التوريد؟':'تأكيد الإجراء؟'))run('advancePO',{id,ver:ver('po',id).ver,to},'تم تحديث الحالة')};
A.cls=i=>{const p=ver('po',i);mdl('إغلاق استلام '+p.no,`<div class="full mu">يُستخدم للخدمات (بدون استلام مخزني) أو لإقفال أمر استلم جزئيًا ولن يُورَّد باقيه. بعد الإغلاق يصبح الأمر "مستلم" وجاهزًا للسداد.</div>`+fld('سبب الإغلاق (إلزامي)','reason','','ta','full'),()=>{const r=rd().reason.trim();if(!r){toast('اكتب سبب الإغلاق',1);return false}return run('closeReceipt',{id:i,ver:p.ver,reason:r},'تم إغلاق الاستلام')},'تأكيد الإغلاق')};
A.dpo=async i=>{if(await ask('تأكيد حذف أمر التوريد نهائيًا؟'))run('delPO',{id:i},'تم الحذف')};
A.npo=(i,prId,cp,ix)=>{const from=prId?ver('pr',prId):null,src=cp?ver('po',cp):null,act=D.sup.filter(z=>z.st!=='موقوف');if(!act.length){toast('أضف مورّدًا أولًا',1);return}
const guess=from?(from.items.map(z=>((D.inv&&D.inv.items)||[]).find(k=>k.id==z.it)).find(z=>z&&z.sup)||{}).sup||(from.items.map(z=>lastP(z.it)).find(z=>z&&z.s)||{}).s||'':'';
const x=i?ver('po',i):src?{...src,items:src.items.map(({pl,ba,rt,sv,sn,...z})=>z),date:today(),dd:'',prno:'',no:''}:{items:from?from.items.map((z,n)=>({...z,d:z.it&&catItem(z.it)&&!nz(z.d).includes(nz(catItem(z.it).name))?(catItem(z.it).name+' — '+z.d).slice(0,200):z.d,pl:n})).filter(z=>ix?ix.includes(z.pl):!z.cl):[],date:today(),vat:S().vat,pay:S().poPay||'تحويل بنكي',term:S().poTerm||'',note:S().poNote||'',proj:from?from.proj:'',prno:from?from.no:'',sup:guess,dd:from&&from.need?from.need:''};
const all=i&&!act.some(z=>z.id==x.sup)?act.concat(D.sup.filter(z=>z.id==x.sup)):act;
mdl(i?'تعديل أمر توريد '+x.no:src?'أمر توريد (نسخة من '+src.no+')':'أمر توريد جديد',sec('المورد والشروط')+sel('المورد','sup',[['','— اختر المورد —']].concat(all.map(z=>[z.id,(z.code?z.code+' · ':'')+z.name])),x.sup||'','full f1')+fld('التاريخ','date',x.date,'date')+fld('تاريخ التسليم','dd',x.dd,'date')+fld('موقع التسليم','loc',x.loc)+psl('المشروع / البرنامج',x.proj)+fld('رقم طلب الشراء','prno',x.prno)+fld('طريقة الدفع','pay',x.pay)+fld('مدة السداد','term',x.term)+fld('الضريبة %','vat',x.vat,'number')+sec('البنود')+ped(x.items,1)+fld('ملاحظات','note',x.note,'ta','full'),()=>{const o=rd(),it=pgi();if(!o.sup){toast('اختر المورد',1);return false}if(!it.length||it.some(z=>z.q<=0)){toast('أضف بندًا واحدًا على الأقل بكمية أكبر من صفر',1);return false}if(it.some(z=>!(z.p>0))){toast('أدخل سعرًا أكبر من صفر لكل بند',1);return false}return run('savePO',{...o,items:it,id:i||undefined,ver:i?x.ver:undefined,prId:from?from.id:undefined},'تم حفظ أمر التوريد')});
useList('pay','l_pay');useList('term','l_terms');useList('loc','l_loc',((D.inv&&D.inv.wh)||[]).map(w=>w.name));
if(from)$('#m [name=prno]').readOnly=true;
if(BON()){const go=async()=>{const p=$('#m [name=proj]'),d=$('#m [name=date]');if(!p||!$('#it'))return;const k=p.value+'|'+((d||{}).value||'');if(PB.k===k&&PB.F&&PB.v===D.v)return fill();PB={k,F:null,v:D.v};try{PB.F=await api('prBudForm',{proj:p.value,date:(d||{}).value});if(PB.k===k)fill()}catch(e){}},fill=()=>$$('#it select.bs').forEach(s=>{const v=s.value||(JSON.parse(s.closest('tr').dataset.k||'{}').bi||'');s.innerHTML=poBo(v);s.dispatchEvent(new Event('change',{bubbles:true}))});
$('#m [name=proj]').addEventListener('change',go);go()}
const ss=$('#m [name=sup]'),sy=ini=>{const z=D.sup.find(k=>k.id==ss.value);if(!z)return;const t=$('#m [name=term]');if(z.terms&&(!ini||!i))t.value=z.terms;const dd=$('#m [name=dd]');if(z.lead&&dd&&!dd.value){dd.value=new Date(Date.now()+z.lead*864e5).toISOString().slice(0,10);dd.dispatchEvent(new Event('change',{bubbles:true}))}};
ss.addEventListener('change',()=>sy());if(!i&&!src&&x.sup)sy(1)};
A.pp=(i,x)=>{const p=ver('po',i),s=D.sup.find(x=>x.id==p.sup)||{},sb=sum(p.items),v=VT(p),P=(l,t)=>`<p><b>${l}:</b> ${esc(t)}</p>`;
docOut(printHead('أمر توريد')+`
<div class="g"><div><h4>بيانات أمر التوريد</h4>${P('رقم الأمر',p.no+(+p.rv?' (مراجعة '+p.rv+')':''))+P('التاريخ',p.date)+P('رقم طلب الشراء',p.prno)+P('المشروع',pjl(p.proj))}</div><div><h4>بيانات المورد</h4>${P('الاسم',s.name)+(s.contact?P('المسؤول',s.contact):'')+P('العنوان',s.addr)+P('الهاتف',s.phone)+P('الرقم الضريبي',s.tax)}</div><div><h4>بيانات التسليم</h4>${P('الموقع',p.loc)+P('تاريخ التسليم',p.dd)}</div><div><h4>شروط الدفع</h4>${P('طريقة الدفع',p.pay)+P('مدة السداد',p.term)}</div></div>
<table><thead><tr><th>م</th><th>البيان</th><th>الوحدة</th><th>الكمية</th><th>سعر الوحدة</th>${p.items.some(x=>x.ds)?'<th>الخصم</th>':''}<th>الإجمالي</th></tr></thead><tbody>${p.items.map((x,n)=>`<tr><td>${n+1}</td><td>${esc(x.d)}</td><td>${esc(x.u)}</td><td>${q3(x.q)}</td><td>${f(x.g??x.p)}</td>${p.items.some(z=>z.ds)?`<td>${x.ds?x.ds+'%':'—'}</td>`:''}<td>${f(L(x))}</td></tr>`).join('')}</tbody></table>
<div class="tt"><p><span>الإجمالي قبل الضريبة</span><span>${f(sb)}</span></p><p><span>الضريبة (${p.vat}%)</span><span>${f(v)}</span></p><p><span>الإجمالي النهائي (ج.م)</span><span>${f(sb+v)}</span></p></div>
${p.note?`<p><b>ملاحظات:</b> ${esc(p.note)}</p>`:''}<div class="sg"><div>أعدّه<br>${esc(p.byName)}</div><div>المدير المالي</div><div>المدير التنفيذي / الختم</div></div>`+printFoot(),'أمر توريد '+p.no,x)};
A.ppx=i=>A.pp(i,1);

/* ---------- الموردون ---------- */
let SF='';window.suF=v=>{SF=v;render()};
const balH=b=>b==null?'—':Math.abs(b)<0.005?'0.00':`<span style="color:var(${b>0?'--er':'--ok'})" title="${b>0?'مستحق للمورد':'مستحق على المورد'}">${f(Math.abs(b))} ${b>0?'دائن':'مدين'}</span>`;
V.p_sup=()=>{const cs=[...new Set(D.sup.map(s=>s.cat).filter(Boolean))].sort(),L=D.sup.filter(s=>!SF||s.cat===SF);
 return head('الموردون','nsup','+ مورد جديد',cs.length>1?`<select onchange="suF(this.value)"><option value="">كل الأنشطة</option>${cs.map(c=>`<option${SF===c?' selected':''}>${esc(c)}</option>`).join('')}</select>`:'')+`<div class="box">${tbl(['الكود','المورد','النشاط','الهاتف','مدة السداد','الأوامر','إجمالي التعامل','الرصيد الختامي','الحالة','إجراءات'],L.map(s=>{const o=D.po.filter(p=>p.sup==s.id&&!['ملغي','مرفوض'].includes(p.st));return[esc(s.code||'—'),`<b>${esc(s.name)}</b>${s.contact?`<br><small class="mu">${esc(s.contact)}</small>`:''}`,esc(s.cat)||'—',esc(s.phone)||'—',esc(s.terms)||'—',o.length+(s.donN?' + '+s.donN+' تحصيل':''),f(o.reduce((a,p)=>a+T(p),0)+(s.donTot||0)),balH(s.bal),st(s.st==='موقوف'?'موقوف':'نشط'),btn('vsup',s.id,'عرض','o')+(typeof A.sst==='function'&&D.acc&&D.acc.linked&&D.user.mods.acc?btn('sst',s.id,'كشف حساب','g'):'')+btn('nsup',s.id,'تعديل','o')+btn('dsup',s.id,'حذف','r')]}))}</div>`};
A.vsup=i=>{const s=D.sup.find(z=>z.id==i),o=D.po.filter(p=>p.sup==i);if(!s)return;
 mdl('المورد '+s.name,kv('الكود',s.code)+kv('النشاط',s.cat)+kv('الحالة',s.st||'نشط')+kv('المسؤول',s.contact)+kv('الهاتف',[s.phone,s.phone2].filter(Boolean).join(' / '))+kv('البريد',s.email)+kv('العنوان',s.addr)+kv('الرقم الضريبي',s.tax)+kv('السجل التجاري',s.cr)+kv('مدة السداد',s.terms)+kv('مدة التوريد المعتادة',s.lead?s.lead+' يوم':'')+kv('الحساب البنكي',s.bank)+(s.note?`<div class="full"><label>ملاحظات</label>${esc(s.note)}</div>`:'')
 +`<div class="full"><h4>أوامر التوريد (${o.length})</h4>${tbl(['الرقم','التاريخ','موعد التسليم','الإجمالي','الاستلام','الحالة'],o.slice(0,60).map(p=>[esc(p.no),p.date,esc(p.dd)||'—',f(T(p)),recPct(p),st(p.st)]))}</div>`+attBox('SUP',i),null)};
A.nsup=i=>{const x=i?D.sup.find(s=>s.id==i):{st:'نشط'};mdl(i?'تعديل مورد '+(x.code||''):'مورد جديد',sec('بيانات المورد')+fld('اسم المورد','name',x.name,'text','full f1')+fld('النشاط','cat',x.cat)+sel('الحالة','st',[['نشط','نشط'],['موقوف','موقوف (لا يظهر في الأوامر الجديدة)']],x.st||'نشط')+sec('التواصل')+fld('المسؤول','contact',x.contact)+fld('الهاتف','phone',x.phone)+fld('هاتف آخر','phone2',x.phone2)+fld('البريد الإلكتروني','email',x.email)+fld('العنوان','addr',x.addr,'text','full f1')
 +sec('الشروط والبيانات المالية')+fld('مدة السداد المعتادة','terms',x.terms)+fld('مدة التوريد (أيام)','lead',x.lead||'','number')+fld('الرقم الضريبي','tax',x.tax)+fld('السجل التجاري','cr',x.cr)+fld('الحساب البنكي / المحفظة','bank',x.bank,'text','full f1')+fld('ملاحظات','note',x.note,'ta','full'),()=>{const o=rd();if(!o.name.trim()){toast('أدخل اسم المورد',1);return false}return run('saveSup',{...o,id:i||undefined},'تم حفظ المورد')});
 useList('cat','l_scat',[...new Set(D.sup.map(s=>s.cat).filter(Boolean))]);useList('terms','l_terms')};
A.dsup=async i=>{if(await ask('تأكيد حذف المورد؟'))run('delSup',{id:i},'تم الحذف')};
})();
