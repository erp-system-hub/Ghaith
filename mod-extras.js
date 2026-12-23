/* =====================================================================
   خدمات مشتركة في الواجهة: الإشعارات (الجرس) + المرفقات
   ===================================================================== */
(()=>{
/* ---------- الإشعارات ---------- */
const NT={pr:['proc','p_pr'],po:['proc','p_po'],req:['inv','i_req'],je:['acc','c_je'],don:['don','d_don'],dpn:['acc','c_dpn'],budget:['bud','c_bud'],budrev:['bud','bg_rev'],aid:['ben','b_aid'],pay:['hr','h_pay'],lv:['hr','h_lv'],mo:['mfg','m_mo'],ct:['proc','p_ct'],wf:['ap','ap_in'],exp:['exp','c_exp']};
const goTo=n=>{const t=NT[n.kind];if(t&&MODS[t[0]]&&MODS[t[0]].has()){A.mod(t[0]);A.go(t[1])}};
A.bell=()=>{const L=D.notifs||[];
  mdl('الإشعارات'+(D.unread?' ('+D.unread+' غير مقروءة)':''),(L.length?L.map(n=>`<div class="full ai" style="padding:6px 0;border-bottom:1px solid var(--l);${n.read?'opacity:.6':''}"><div style="flex:1"><b>${esc(n.title)}</b><br><small class="mu">${esc(n.body)} — ${new Date(n.at).toLocaleString('en-GB')}</small></div><button class="b s o" data-a="nt" data-i="${esc(n.id)}">${NT[n.kind]?'فتح':'تمت القراءة'}</button></div>`).join(''):'<div class="full mu">لا توجد إشعارات.</div>')+(D.unread?'<div class="full"><button class="b s" data-a="ntall">تعليم الكل كمقروء</button></div>':''),null)};
A.nt=async i=>{const n=(D.notifs||[]).find(x=>x.id==i);dlg.close();try{if(n&&!n.read)await api('readNotif',{id:i});await load(1)}catch(e){toast(e.message,1)}if(n)goTo(n)};
A.ntall=async()=>{dlg.close();try{await api('readNotif',{all:true});await load(1)}catch(e){toast(e.message,1)}};
A.nmsave=()=>{const v=$('#nml').checked;run('saveNotifCfg',{notifMail:v},'تم حفظ إعدادات الإشعارات')};
// إعدادات الإرسال في مديول الإعدادات (الإعدادات العامة) وليست ضمن نافذة الإشعارات
{const o=V.a_set;V.a_set=()=>o()+`<div class="box"><h3>إعدادات الإشعارات</h3><label class="chk"><input type="checkbox" id="nml"${(D.extra||{}).notifMail?' checked':''}> إرسال الإشعارات أيضًا بالبريد الإلكتروني (للمستخدمين الذين لهم بريد)</label><div class="mu">تظهر الإشعارات داخل النظام دائمًا من أيقونة الجرس.</div><button class="b" data-a="nmsave">حفظ</button></div>`}

/* ---------- المرفقات ---------- */
window.attBox=(k,r)=>`<div class="full att" data-k="${k}" data-r="${esc(r)}"><label>المرفقات</label><div class="al mu">جارٍ التحميل…</div>${tl(view)==='r'?'':'<div><input type="file" class="af" accept=".pdf,.png,.jpg,.jpeg,.gif,.webp,.doc,.docx,.xls,.xlsx,.csv,.txt,.ppt,.pptx"><small class="mu"> الحد الأقصى 2.5 ميجابايت للملف</small></div>'}</div>`;
const attList=async()=>{const b=$('#mb .att');if(!b)return;try{const j=await api('attList',{kind:b.dataset.k,ref:b.dataset.r});$('#mb .att .al').innerHTML=j.files.length?j.files.map(x=>`<div class="ai"><span style="flex:1">${esc(x.name)} <small class="mu">(${Math.round(x.size/1024)||1} ك.ب — ${esc(x.byName)})</small></span><button class="b s o" data-a="attGet" data-i="${esc(x.id)}">تنزيل</button>${tl(view)==='r'?'':`<button class="b s r" data-a="attRm" data-i="${esc(x.id)}">حذف</button>`}</div>`).join(''):'<span class="mu">لا توجد مرفقات.</span>'}catch(e){const a=$('#mb .att .al');if(a)a.textContent=e.message}};
window.attInit=attList;
A.attGet=async i=>{try{const j=await api('getFile',{id:i});const bin=atob(j.b64),u=new Uint8Array(bin.length);for(let k=0;k<bin.length;k++)u[k]=bin.charCodeAt(k);const url=URL.createObjectURL(new Blob([u],{type:j.mime||'application/octet-stream'}));const a=document.createElement('a');a.href=url;a.download=j.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000)}catch(e){toast(e.message,1)}};
A.attRm=async i=>{if(!confirm('حذف المرفق؟'))return;try{await api('delAttach',{id:i});toast('تم الحذف');attList()}catch(e){toast(e.message,1)}};
dlg.addEventListener('change',e=>{const el=e.target;if(!el||!el.classList||!el.classList.contains('af')||!el.files[0])return;const b=el.closest('.att'),fl=el.files[0];
  if(fl.size>2500000){toast('الملف أكبر من 2.5 ميجابايت',1);el.value='';return}
  const r=new FileReader();r.onload=async()=>{try{await api('attach',{kind:b.dataset.k,ref:b.dataset.r,name:fl.name,mime:fl.type,b64:String(r.result)});toast('تم رفع المرفق');el.value='';attList()}catch(x){toast(x.message,1);el.value=''}};r.readAsDataURL(fl)});

/* ---------- فحص سلامة الدفاتر (تاب في الحسابات) — الموازنات انتقلت إلى mod-budget.js (مديول مستقل) ---------- */
NAVX.acc.push(['c_chk','فحص سلامة الدفاتر']);
})();
