/* =====================================================================
   mod-touch.js — كل ما يخص الهاتف والشاشات اللمسية، ولوحات العرض المشتركة:
   • sheet()  لوحة منبثقة: من أسفل الشاشة على الهاتف، وفي الوسط على الكمبيوتر
   • popMenu() قائمة صغيرة تحت زر على الكمبيوتر، ولوحة سفلية على الهاتف
   • قوائم الاختيار الطويلة والاقتراحات بلوحة كاملة لا تغطيها لوحة المفاتيح
   • معاينة قبل الطباعة وحفظ/مشاركة الملفات على الهاتف
   • لوحة المفاتيح: يرتفع زر الحفظ فوقها، ويظهر الحقل الذي تكتب فيه، والأرقام العربية تُقبل في خانات الأرقام
   طبقة عرض فقط: لا تغيّر البيانات ولا الصلاحيات.
   ===================================================================== */
(()=>{
const mq=matchMedia('(pointer:coarse)'),root=document.documentElement;
window.TCH=()=>mq.matches;
const mark=()=>root.classList.toggle('tch',mq.matches);mark();try{mq.addEventListener('change',mark)}catch(e){}

/* ---------- لوحة منبثقة عامة ---------- */
window.sheet=(title,inner,o={})=>{const d=document.createElement('dialog');d.className='sht '+(o.cls||'');d.setAttribute('aria-label',String(title).replace(/<[^>]+>/g,''));
  d.innerHTML=`<div class="shh"><b>${title}</b>${o.head||''}<button type="button" class="shx" aria-label="إغلاق"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3l10 10M13 3L3 13"/></svg></button></div>${o.bar||''}<div class="shb">${inner}</div>${o.foot?`<div class="shf">${o.foot}</div>`:''}`;
  d.addEventListener('click',e=>{if(e.target===d||e.target.closest('.shx,[data-shx]'))d.close()});
  d.addEventListener('close',()=>{d.remove();if(o.onClose)o.onClose()},{once:true});
  document.body.append(d);d.showModal();const h=d.querySelector('.shh');h.tabIndex=-1;if(!o.focus)h.focus({preventScroll:true});return d};

/* ---------- قائمة منسدلة: [{t,s,ic,on,fn,sep,bad}] ---------- */
let pop=null;
const popClose=()=>{if(pop){const p=pop;pop=null;if(p.close)p.close();else p.remove()}};
window.popClose=popClose;
window.popMenu=(anchor,items,o={})=>{popClose();const big=TCH()||innerWidth<=760,find=items.filter(x=>x.fn).length>(o.findOver||9);
  const row=(x,i)=>x.sep?`<div class="pms">${esc(x.sep)}</div>`:`<button type="button" class="pmi${x.on?' on':''}${x.bad?' bad':''}" data-pm="${i}">${x.ic?svg(x.ic,big?19:17):''}<span>${esc(x.t)}${x.s?`<small>${esc(x.s)}</small>`:''}</span>${x.n?`<em>${x.n}</em>`:''}${x.on?svg('ok',15):''}</button>`;
  const body=`${find?`<input type="search" class="pmq" placeholder="ابحث…" aria-label="بحث في القائمة" enterkeyhint="search">`:''}<div class="pml">${items.map(row).join('')}</div>`;
  let d;
  if(big)d=sheet(o.title||'اختر',body,{cls:'pmx',onClose:()=>{pop=null}});
  else{d=document.createElement('div');d.className='pm0';d.setAttribute('role','menu');d.innerHTML=body;(anchor.closest('dialog[open]')||document.body).append(d);
    const r=anchor.getBoundingClientRect(),w=d.offsetWidth,h=d.offsetHeight;d.style.left=Math.max(8,Math.min(innerWidth-w-8,r.right-w))+'px';d.style.top=(r.bottom+6+h>innerHeight-8&&r.top>h+14?r.top-h-6:Math.min(r.bottom+6,Math.max(8,innerHeight-h-8)))+'px';
    const q=d.querySelector('.pmq');if(q)q.focus({preventScroll:true})}
  pop=d;
  d.addEventListener('click',e=>{const b=e.target.closest('[data-pm]');if(!b)return;e.stopPropagation();const x=items[+b.dataset.pm];popClose();if(x&&x.fn)x.fn()});
  const q=d.querySelector('.pmq');if(q)q.addEventListener('input',()=>{const s=nz(q.value);d.querySelectorAll('.pmi').forEach(b=>{b.hidden=!!s&&!nz(b.textContent).includes(s)});d.querySelectorAll('.pms').forEach(x=>x.hidden=!!s)});
  d.addEventListener('keydown',e=>{const L=[...d.querySelectorAll('.pmi:not([hidden])')],i=L.indexOf(document.activeElement);
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const n=L[(i+(e.key==='ArrowDown'?1:-1)+L.length)%L.length];if(n)n.focus()}
    else if(e.key==='Enter'&&i<0&&L[0]){e.preventDefault();L[0].click()}
    else if(e.key==='Escape'&&!big){e.preventDefault();e.stopPropagation();popClose();anchor.focus&&anchor.focus()}});
  return d};
document.addEventListener('pointerdown',e=>{if(pop&&!pop.close&&!pop.contains(e.target))popClose()},true);
addEventListener('scroll',e=>{if(pop&&!pop.close&&!(e.target.nodeType===1&&pop.contains(e.target)))popClose()},true);
addEventListener('resize',()=>{if(pop&&!pop.close)popClose()});

/* ---------- قائمة اختيار طويلة على شاشة لمس ---------- */
const titleOf=e=>{const w=e.closest('.ss,.rf,td,div'),l=w&&(w.querySelector(':scope>label')||(w.parentElement&&w.parentElement.querySelector(':scope>label')));let t=l?l.textContent:'';if(!t){const td=e.closest('td');t=td&&td.dataset.l||e.getAttribute('aria-label')||''}return t.replace(/[*؟]/g,'').trim()||'اختر'};
const MAXR=150;
window.ssTap=(sel,inp,pick)=>{if(!TCH()||sel.disabled)return false;
  let all=[...sel.options].filter(o=>!o.disabled),cur=sel.selectedIndex;const find=all.length>8;
  const list=q=>{const s=nz(q||''),bc=s&&window.itemByBar?itemByBar(String(q).trim()):null,L=all.filter(o=>!s||nz(o.textContent+' '+ssG(o)).includes(s)||(bc&&(o.value===bc.id||o.value==='i:'+bc.id)));
    return (L.slice(0,MAXR).map(o=>`<button type="button" class="pmi${o.index===cur?' on':''}" data-o="${o.index}"><span>${esc(o.textContent.trim())||'—'}${ssG(o)?`<small>${esc(ssG(o))}</small>`:''}</span>${o.index===cur?svg('ok',17):''}</button>`).join('')||'<div class="empty">لا توجد نتائج</div>')+(L.length>MAXR?`<div class="mu shn">يظهر أول ${MAXR} من ${L.length}. اكتب جزءًا من الاسم أو الكود للوصول أسرع.</div>`:'')};
  const d=sheet(esc(titleOf(inp)),`<div class="pml">${list('')}</div>`,{cls:'pmx',bar:find?'<div class="shq"><input type="search" placeholder="ابحث بالاسم أو الكود…" aria-label="بحث" enterkeyhint="search"></div>':''});
  const q=d.querySelector('.shq input'),box=d.querySelector('.pml');if(q)q.oninput=()=>{box.innerHTML=list(q.value);d.querySelector('.shb').scrollTop=0};
  const on=box.querySelector('.on');if(on)on.scrollIntoView({block:'center'});
  const re=()=>{all=[...sel.options].filter(o=>!o.disabled);cur=sel.selectedIndex;box.innerHTML=list(q?q.value:'')};sel.addEventListener('lv',re);d.addEventListener('close',()=>sel.removeEventListener('lv',re)); // تكويد جديد والقائمة مفتوحة
  d.addEventListener('click',e=>{const b=e.target.closest('[data-o]');if(!b)return;const i=+b.dataset.o;d.close();if(i!==sel.selectedIndex)pick(i)});return true};

/* ---------- الاقتراحات أثناء الكتابة (datalist): قائمتها الأصلية لا تظهر في كثير من الهواتف ---------- */
let DL=null;
const dlClose=()=>{if(!DL)return;const {inp,id,box}=DL;DL=null;box.remove();if(inp.isConnected&&!inp.getAttribute('list'))inp.setAttribute('list',id)};
const vvb=()=>{const v=visualViewport;return v?{t:v.offsetTop,b:v.offsetTop+v.height}:{t:0,b:innerHeight}};
const dlPaint=()=>{if(!DL)return;const {inp,box,opts}=DL,q=nz(inp.value),L=opts.filter(x=>!q||nz(x).includes(q)).filter(x=>x!==inp.value).slice(0,40);
  if(!L.length){box.hidden=true;return}box.hidden=false;box.innerHTML=L.map(x=>`<div data-v="${esc(x)}">${esc(x)}</div>`).join('');
  const r=inp.getBoundingClientRect(),w=vvb(),dn=w.b-r.bottom-8,up=r.top-w.t-8;box.style.maxHeight=Math.max(96,Math.min(230,Math.max(dn,up)))+'px';box.style.minWidth=r.width+'px';box.style.right=Math.max(4,innerWidth-r.right)+'px';
  box.style.top=(dn>=Math.min(box.offsetHeight,130)||dn>=up?r.bottom+3:r.top-box.offsetHeight-3)+'px'};
document.addEventListener('focusin',e=>{const i=e.target;if(DL&&DL.inp!==i)dlClose();if(!TCH()||!i.matches||!i.matches('input[list]')||i.readOnly||i.disabled)return;
  const id=i.getAttribute('list'),l=document.getElementById(id);if(!l||!l.children.length)return;i.removeAttribute('list');
  const box=document.createElement('div');box.className='ssl dls';(i.closest('dialog[open]')||document.body).append(box);DL={inp:i,id,box,opts:[...l.children].map(o=>o.value||o.textContent)};
  box.addEventListener('mousedown',x=>x.preventDefault());box.addEventListener('click',x=>{const b=x.target.closest('[data-v]');if(!b)return;const t=DL.inp;t.value=b.dataset.v;dlClose();['input','change'].forEach(n=>t.dispatchEvent(new Event(n,{bubbles:true})))});setTimeout(dlPaint,60)});
document.addEventListener('input',e=>{if(DL&&e.target===DL.inp)dlPaint()});
document.addEventListener('focusout',e=>{if(DL&&e.target===DL.inp)setTimeout(()=>{if(DL&&document.activeElement!==DL.inp)dlClose()},260)});
addEventListener('scroll',e=>{if(DL&&!(e.target.nodeType===1&&DL.box.contains(e.target)))dlPaint()},true);

/* ---------- لوحة المفاتيح ---------- */
const vv=window.visualViewport;
const kb=()=>{if(!vv)return;const k=Math.max(0,Math.round(innerHeight-vv.height-vv.offsetTop)),z=vv.scale>1.05;root.style.setProperty('--kb',(k>90&&!z?k:0)+'px');dlPaint()};
if(vv){vv.addEventListener('resize',kb);vv.addEventListener('scroll',kb)}
const seen=()=>{const a=document.activeElement;if(!a||!/^(INPUT|TEXTAREA)$/.test(a.tagName)||a.readOnly||/^(checkbox|radio|file|date|month|time|color|range)$/.test(a.type))return;
  const r=a.getBoundingClientRect(),w=vvb(),bar=a.closest('dialog#m')?$('#m .df').offsetHeight:0,top=w.t+(a.closest('dialog')?56:110);
  if(r.bottom>w.b-bar-10||r.top<top)a.scrollIntoView({block:'center',behavior:'smooth'})};
document.addEventListener('focusin',()=>{if(TCH())setTimeout(seen,340)});
/* الأرقام: لوحة أرقام على الهاتف، وقبول الأرقام العربية، ومنع تغيّر الرقم بالخطأ عند تحريك عجلة الماوس فوقه */
document.addEventListener('focusin',e=>{const t=e.target;if(t.matches&&t.matches('input[type=number]')&&!t.inputMode&&!(+t.min<0))t.inputMode='decimal'});
document.addEventListener('beforeinput',e=>{const t=e.target;if(!e.data||!t.matches||!t.matches('input[type=number],input[type=tel],input[inputmode=numeric],input[inputmode=decimal]')||!/[٠-٩۰-۹٫]/.test(e.data)||!e.cancelable)return;e.preventDefault();try{document.execCommand('insertText',false,arDig(e.data))}catch(x){}});
document.addEventListener('wheel',()=>{const a=document.activeElement;if(a&&a.type==='number')a.blur()},{passive:true});
/* اختيار الملفات: بعض الهواتف لا تتعرف على الامتداد وحده فتظهر ملفات Excel رمادية */
const MIME={'.xlsx':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','.xls':'application/vnd.ms-excel','.csv':'text/csv,text/comma-separated-values','.txt':'text/plain','.pdf':'application/pdf','.doc':'application/msword','.docx':'application/vnd.openxmlformats-officedocument.wordprocessingml.document','.ppt':'application/vnd.ms-powerpoint','.pptx':'application/vnd.openxmlformats-officedocument.presentationml.presentation','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.gif':'image/gif','.webp':'image/webp'};
document.addEventListener('click',e=>{const i=e.target.closest&&e.target.closest('input[type=file],label');const f=i&&(i.matches('input')?i:i.querySelector('input[type=file]'));if(!f||f.dataset.mm||!f.accept||f.accept.includes('/'))return;f.dataset.mm=1;const x=f.accept.split(',').map(s=>s.trim());f.accept=x.concat(x.map(s=>MIME[s]).filter(Boolean)).join(',')},true);

/* ---------- علامة «!» التوضيحية: باللمس تظهر رسالتها (كانت تظهر بمرور الماوس فقط) ---------- */
document.addEventListener('click',e=>{const h=e.target.closest&&e.target.closest('.hint[data-h]');if(h&&TCH()){e.preventDefault();sheet('توضيح',`<p class="shp">${esc(h.dataset.h)}</p>`,{cls:'mini'})}});

/* ---------- الملفات على الهاتف: تنزيل أو مشاركة بضغطة من المستخدم نفسه ---------- */
const ksz=n=>n>1048576?(n/1048576).toFixed(1)+' ميجا':Math.max(1,Math.round(n/1024))+' ك.ب';
window.fileSheet=(blob,name)=>{if(!TCH())return false;
  let file=null,can=false;try{file=new File([blob],name,{type:blob.type});can=!!(navigator.canShare&&navigator.canShare({files:[file]}))}catch(e){}
  const d=sheet('الملف جاهز',`<div class="fsn">${svg('xls',26)}<span><b>${esc(name)}</b><small>${ksz(blob.size)}</small></span></div>`,{cls:'mini',foot:`<button type="button" class="b" data-f="d">تنزيل</button>${can?'<button type="button" class="b o" data-f="s">مشاركة أو فتح في تطبيق</button>':''}`});
  d.querySelector('.shf').onclick=e=>{const b=e.target.closest('[data-f]');if(!b)return;if(b.dataset.f==='s'){navigator.share({files:[file],title:name}).then(()=>d.close()).catch(x=>{if(x&&x.name!=='AbortError')toast('تعذّرت المشاركة، جرّب التنزيل',1)});return}saveFile(blob,name,true);d.close()};return true};

/* ---------- معاينة قبل الطباعة على الهاتف ---------- */
window.prn=()=>{if(!TCH()){window.print();return}
  const ps=$('#ps'),home=document.body,d=sheet('معاينة الطباعة','<div class="prw"></div>',{cls:'prv',foot:'<button type="button" class="b" data-p="1">طباعة أو حفظ PDF</button><button type="button" class="b o" data-p="2">مشاركة كملف</button>',onClose:()=>home.append(ps)});
  const w=d.querySelector('.prw');w.append(ps);
  const fit=()=>{const b=d.querySelector('.shb'),W=794,k=Math.min(1,(b.clientWidth-20)/W);ps.style.cssText=`width:${W}px;transform:scale(${k});transform-origin:top right`;w.style.height=ps.offsetHeight*k+'px';w.style.width=W*k+'px'};fit();setTimeout(fit,200);
  const back=()=>{ps.style.cssText='';home.append(ps)};
  d.querySelector('.shf').onclick=e=>{const b=e.target.closest('[data-p]');if(!b)return;
    if(b.dataset.p==='1'){if(typeof window.print!=='function'){toast('هذا المتصفح لا يدعم الطباعة، افتح السيستم من كروم أو سفاري',1);return}back();d.close();window.print();return}
    const css=[...document.styleSheets].flatMap(s=>{try{return [...s.cssRules]}catch(x){return []}}).filter(r=>r.type===1&&/#ps/.test(r.selectorText)).map(r=>r.cssText).join('\n').replace(/#ps\s*\{\s*display:\s*none;?\s*\}/g,'');
    const st=getComputedStyle(root),v=['--p','--a','--pi'].map(k=>k+':'+st.getPropertyValue(k)).join(';'),t=(ps.querySelector('.t')||{}).textContent||'مستند';
    const html=`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(t)}</title><style>:root{${v}}*{box-sizing:border-box}body{margin:12px;font:14px/1.6 'Segoe UI',Tahoma,Arial,sans-serif}table{width:100%}${css}#ps{display:block!important}</style></head><body><div id="ps">${ps.innerHTML}</div></body></html>`;
    const n=(t+' '+today()).replace(/[\\/:*?"<>|]+/g,' ').trim()+'.html',bl=new Blob([html],{type:'text/html'});back();d.close();if(!fileSheet(bl,n))saveFile(bl,n,true)}};
})();

/* ---------- التاب «اطلاع فقط»: محتوى يُحمَّل بعد الرسم تُزال منه أزرار الكتابة أيضًا (الخادم يرفضها على أي حال) ---------- */
(()=>{const ro=()=>D.user&&API_URL&&!(window.UX&&UX.home)&&mod!=='adm'&&typeof view==='string'&&view&&tl(view)==='r';let q=0;
const go=()=>{q=0;if(ro())roStrip('#v')};new MutationObserver(()=>{if(!q&&ro())q=requestAnimationFrame(go)}).observe($('#v'),{childList:true,subtree:true})})();
