/* =====================================================================
   خدمات مشتركة في الواجهة: الإشعارات (الجرس) + المرفقات
   ===================================================================== */
(()=>{
/* ---------- الإشعارات ---------- */
const NT={pr:['proc','p_pr'],po:['proc','p_po'],rfq:['proc','p_rfq'],ct:['proc','p_ct'],req:['inv','i_req'],grn:['inv','i_grn'],lot:['inv','i_lot'],plan:['inv','i_plan'],je:['acc','c_je'],dpn:['acc','c_dpn'],cui:['acc','c_cui'],cua:['acc','c_cua'],cus:['acc','c_cus'],cur:['acc','c_cur'],don:['don','d_don'],budget:['bud','c_bud'],budrev:['bud','bg_rev'],aid:['ben','b_aid'],pay:['hr','h_pay'],lv:['hr','h_lv'],emp:['hr','h_emp'],mo:['mfg','m_mo'],qc:['mfg','m_qc'],wf:['ap','ap_in'],deleg:['ap','ap_dl']};
const ntOk=n=>{const t=NT[n.kind];return t&&MODS[t[0]]&&MODS[t[0]].has()&&canGo(t[0],t[1])?t:null};
const ago=t=>{const m=Math.max(0,(Date.now()-new Date(t))/6e4);return m<1?'الآن':m<60?'منذ '+Math.round(m)+' د':m<1440?'منذ '+Math.round(m/60)+' س':m<10080?'منذ '+Math.round(m/1440)+' يوم':new Date(t).toLocaleDateString('en-GB')};
/* لوحة الإشعارات: الضغط ينقلك لشاشة المستند فورًا، والتعليم كمقروء يتم في الخلفية */
let NB=null;
window.hdrBell=()=>{const n=D.unread||0,t=n>99?'99+':n,h=$('#hb [data-a=bell]'),m=$('#bnav [data-a=bell]');if(h){const b=h.querySelector('.bn');if(b)b.remove();if(n)h.insertAdjacentHTML('beforeend',`<b class="bn">${t}</b>`)}if(m){const e=m.querySelector('em');if(e)e.remove();if(n)m.insertAdjacentHTML('beforeend',`<em>${t}</em>`)}};
const ntRows=()=>{const L=D.notifs||[];return L.length?L.map(n=>{const t=ntOk(n);return `<button type="button" class="ntr${n.read?'':' un'}" data-a="nt" data-i="${esc(n.id)}"><i class="wa-ic" data-m="${t?t[0]:'adm'}">${svg(t?t[0]:'bell',18)}</i><span><b>${esc(n.title)}</b>${n.body?`<small>${esc(n.body)}</small>`:''}<em>${ago(n.at)}${t?' · '+esc(UX.title(t[0])):''}</em></span></button>`}).join(''):'<div class="nte">'+svg('bell',26)+'<p>لا توجد إشعارات</p></div>'};
const ntRead=d=>{(D.notifs||[]).forEach(n=>{if(d.all||n.id==d.id)n.read=true});D.unread=d.all?0:Math.max(0,(D.unread||0)-1);if(window.hdrBell)hdrBell();api('readNotif',d).catch(()=>{})};
A.bell=()=>{if(NB)NB.close();NB=sheet('الإشعارات',ntRows(),{cls:'ntp',head:D.unread?'<button type="button" class="b s o" data-a="ntall">تعليم الكل كمقروء</button>':'',onClose:()=>{NB=null}})};
A.nt=i=>{const n=(D.notifs||[]).find(x=>x.id==i);if(!n)return;if(!n.read)ntRead({id:i});const t=ntOk(n);if(!t){const b=NB&&NB.querySelector('.shb');if(b)b.innerHTML=ntRows();return}if(NB)NB.close();A.jump(t[0]+'|'+t[1])};
A.ntall=()=>{ntRead({all:true});if(NB){NB.querySelector('.shb').innerHTML=ntRows();const h=NB.querySelector('.shh [data-a=ntall]');if(h)h.remove()}};

/* ---------- المرفقات ---------- */
window.attBox=(k,r)=>`<div class="full att" data-k="${k}" data-r="${esc(r)}"><label>المرفقات</label><div class="al mu">جارٍ التحميل…</div>${tl(view)==='r'?'':'<div><input type="file" class="af" accept=".pdf,.png,.jpg,.jpeg,.gif,.webp,.doc,.docx,.xls,.xlsx,.csv,.txt,.ppt,.pptx"><small class="mu"> الحد الأقصى 2.5 ميجابايت للملف</small></div>'}</div>`;
const attList=async()=>{const b=$('#mb .att');if(!b)return;try{const j=await api('attList',{kind:b.dataset.k,ref:b.dataset.r});$('#mb .att .al').innerHTML=j.files.length?j.files.map(x=>`<div class="ai"><span style="flex:1">${esc(x.name)} <small class="mu">(${Math.round(x.size/1024)||1} ك.ب — ${esc(x.byName)})</small></span><button class="b s o" data-a="attGet" data-i="${esc(x.id)}">تنزيل</button>${tl(view)==='r'?'':`<button class="b s r" data-a="attRm" data-i="${esc(x.id)}">حذف</button>`}</div>`).join(''):'<span class="mu">لا توجد مرفقات.</span>'}catch(e){const a=$('#mb .att .al');if(a)a.textContent=e.message}};
window.attInit=attList;
A.attGet=async i=>{try{const j=await api('getFile',{id:i});const bin=atob(j.b64),u=new Uint8Array(bin.length);for(let k=0;k<bin.length;k++)u[k]=bin.charCodeAt(k);saveFile(new Blob([u],{type:j.mime||'application/octet-stream'}),j.name)}catch(e){toast(e.message,1)}};
A.attRm=async i=>{if(!await ask('حذف المرفق؟'))return;try{await api('delAttach',{id:i});toast('تم الحذف');attList()}catch(e){toast(e.message,1)}};
dlg.addEventListener('change',e=>{const el=e.target;if(!el||!el.classList||!el.classList.contains('af')||!el.files[0])return;const b=el.closest('.att'),fl=el.files[0];
  if(fl.size>2500000){toast('الملف أكبر من 2.5 ميجابايت',1);el.value='';return}
  const r=new FileReader();r.onload=async()=>{try{await api('attach',{kind:b.dataset.k,ref:b.dataset.r,name:fl.name,mime:fl.type,b64:String(r.result)});toast('تم رفع المرفق');el.value='';attList()}catch(x){toast(x.message,1);el.value=''}};r.readAsDataURL(fl)});

/* ---------- فحص سلامة الدفاتر (تاب في الحسابات) — الموازنات انتقلت إلى mod-budget.js (مديول مستقل) ---------- */
NAVX.acc.push(['c_chk','فحص سلامة الدفاتر']);
})();
