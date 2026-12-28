/* =====================================================================
   التصدير إلى Excel (.xlsx حقيقي) بدون أي مكتبات خارجية:
   - مولّد xlsx (ZIP بدون ضغط) مع اتجاه يمين لليسار وتجميد الرأس وفلتر وأعمدة بعرض مناسب
   - تصدير أي شاشة (كل الجداول والبطاقات الظاهرة، مع احترام البحث/الفلتر)
   - تصدير أي مستند طباعة (أمر توريد/فاتورة، إذن استلام/صرف، تحويل، قيد، سند)
   - تصدير كل بيانات النظام (مدير النظام)
   ===================================================================== */
(()=>{
/* ---------- ZIP + XLSX ---------- */
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0};
const cat=a=>{let n=0;a.forEach(x=>n+=x.length);const o=new Uint8Array(n);let p=0;a.forEach(x=>{o.set(x,p);p+=x.length});return o};
function zip(files){
  const enc=new TextEncoder(),parts=[],cd=[];let off=0;
  files.forEach(f=>{
    const nb=enc.encode(f.name),d=enc.encode(f.text),c=crc32(d),sz=d.length;
    const lh=new Uint8Array(30+nb.length),v=new DataView(lh.buffer);
    v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x0800,true);v.setUint16(8,0,true);v.setUint16(10,0,true);v.setUint16(12,0x21,true);
    v.setUint32(14,c,true);v.setUint32(18,sz,true);v.setUint32(22,sz,true);v.setUint16(26,nb.length,true);lh.set(nb,30);
    parts.push(lh,d);
    const ch=new Uint8Array(46+nb.length),w=new DataView(ch.buffer);
    w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint16(8,0x0800,true);w.setUint16(12,0,true);w.setUint16(14,0x21,true);
    w.setUint32(16,c,true);w.setUint32(20,sz,true);w.setUint32(24,sz,true);w.setUint16(28,nb.length,true);w.setUint32(42,off,true);ch.set(nb,46);
    cd.push(ch);off+=lh.length+sz;
  });
  const cdb=cat(cd),end=new Uint8Array(22),e=new DataView(end.buffer);
  e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cdb.length,true);e.setUint32(16,off,true);
  return cat([...parts,cdb,end]);
}
const X=s=>String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const colL=i=>{let s='';i++;while(i>0){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s};
// أنماط الخلايا: 0 عادي، 1 رأس الجدول، 2 رقم بخانتين، 3 غامق، 4 رقم غامق بخانتين، 5 عنوان
const STYLES=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy\-mm\-dd"/></numFmts><fonts count="4"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Arial"/></font><font><b/><sz val="11"/><name val="Arial"/></font><font><b/><sz val="14"/><name val="Arial"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1B6B4A"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFC2570C"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="9"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="4" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyNumberFormat="1"/><xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="1" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

// خلية: نص | رقم | {v, m:true للمبلغ، b:true للغامق، h:true للرأس، t:true للعنوان}
function cellXml(c,r,ci){
  const ref=colL(ci)+r;
  let o=c;if(o===null||o===undefined||o==='')return'';
  if(typeof o!=='object')o={v:o};
  let s=0;
  if(o.s!==undefined)s=o.s;else if(o.t)s=5;else if(o.h)s=1;else if(typeof o.v==='number')s=o.m?(o.b?4:2):(o.b?3:0);else s=o.b?3:0;
  if(typeof o.v==='number'&&isFinite(o.v))return`<c r="${ref}"${s?` s="${s}"`:''}><v>${o.v}</v></c>`;
  return`<c r="${ref}"${s?` s="${s}"`:''} t="inlineStr"><is><t xml:space="preserve">${X(o.v)}</t></is></c>`;
}
function dvXml(dv){
  if(!dv||!dv.length)return'';
  return`<dataValidations count="${dv.length}">${dv.map(d=>`<dataValidation type="${d.type}"${d.op?` operator="${d.op}"`:''} allowBlank="1" showInputMessage="1" showErrorMessage="1" errorStyle="${d.warn?'warning':'stop'}"${d.err?` errorTitle="${X((d.errT||'قيمة غير صحيحة').slice(0,32))}" error="${X(d.err.slice(0,255))}"`:''}${d.prompt?` promptTitle="${X((d.promptT||'').slice(0,32))}" prompt="${X(d.prompt.slice(0,255))}"`:''} sqref="${d.sqref}"><formula1>${X(d.f1)}</formula1>${d.f2!==undefined?`<formula2>${X(d.f2)}</formula2>`:''}</dataValidation>`).join('')}</dataValidations>`;
}
function sheetXml(sh){
  const rows=sh.rows,hr=sh.headerRow||0; // headerRow: رقم صف الرأس (1-based) لتجميده وتفعيل الفلتر
  let maxC=0;rows.forEach(r=>{if(r.length>maxC)maxC=r.length});
  const w=[];for(let c=0;c<maxC;c++){if(sh.widths&&sh.widths[c]){w.push(sh.widths[c]);continue}let m=0;rows.forEach((r,i)=>{const x=r[c];if(x===undefined||x===null)return;const t=String(typeof x==='object'?x.v:x);const isTitle=x&&x.t;if(isTitle)return;m=Math.max(m,t.length)});w.push(Math.min(60,Math.max(9,Math.round(m*1.25)+2)))}
  const data=rows.map((r,i)=>`<row r="${i+1}">${r.map((c,ci)=>cellXml(c,i+1,ci)).join('')}</row>`).join('');
  const pane=hr?`<pane ySplit="${hr}" topLeftCell="A${hr+1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${hr+1}" sqref="A${hr+1}"/>`:'';
  const af=hr&&maxC&&rows.length>hr?`<autoFilter ref="A${hr}:${colL(maxC-1)}${rows.length}"/>`:'';
  return`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView rightToLeft="1" workbookViewId="0">${pane}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${w.map((x,i)=>`<col min="${i+1}" max="${i+1}" width="${x}" customWidth="1"${sh.colStyle&&sh.colStyle[i]?` style="${sh.colStyle[i]}"`:''}/>`).join('')}</cols><sheetData>${data}</sheetData>${af}${dvXml(sh.dv)}</worksheet>`;
}
function safeName(n,used){
  let s=String(n||'ورقة').replace(/[\[\]:*?\/\\]/g,' ').replace(/\s+/g,' ').trim().slice(0,31)||'ورقة';
  let k=s,i=2;while(used.includes(k.toLowerCase())){const suf=' '+i++;k=s.slice(0,31-suf.length)+suf}
  used.push(k.toLowerCase());return k;
}
function buildXlsx(sheets){
  const used=[],names=sheets.map(s=>safeName(s.name,used));
  const files=[
    {name:'[Content_Types].xml',text:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`},
    {name:'_rels/.rels',text:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`},
    {name:'xl/workbook.xml',text:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>${names.map((n,i)=>`<sheet name="${X(n)}" sheetId="${i+1}"${sheets[i].hidden?' state="hidden"':''} r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`},
    {name:'xl/_rels/workbook.xml.rels',text:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`},
    {name:'xl/styles.xml',text:STYLES}
  ].concat(sheets.map((s,i)=>({name:`xl/worksheets/sheet${i+1}.xml`,text:sheetXml(s)})));
  return zip(files);
}
function download(name,bytes){
  const b=new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  saveFile(b,name.replace(/[\\\/:*?"<>|]+/g,' ').trim()+'.xlsx');
}
/* حفظ أي ملف: على الكمبيوتر ينزل مباشرة، وعلى الهاتف تظهر لوحة «تنزيل / مشاركة» (mod-touch.js) لأن بعض المتصفحات والتطبيق المثبت يمنعان التنزيل التلقائي */
window.saveFile=(blob,name,direct)=>{if(!direct&&window.fileSheet&&fileSheet(blob,name))return;
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),20000)};
window.XL={build:buildXlsx,download:download};

/* ---------- تحويل نص معروض إلى خلية ---------- */
const BLANK=/^[—–-]$/;
const NUM=/^-?\d[\d,]*(\.\d+)?$/;
const NOTNUM=/هاتف|الهاتف|كود|الكود|رقم|الرقم|تاريخ|التاريخ|الرقم الضريبي/;
const txt=(el,sep)=>{const c=el.cloneNode(true);c.querySelectorAll('br').forEach(b=>b.replaceWith(sep||' — '));c.querySelectorAll('button,script,style,datalist,.ram,.hint').forEach(b=>b.remove());return c.textContent.replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'').replace(/\u00a0/g,' ').replace(/\s+/g,' ').trim()};
const toNum=s=>+String(s).replace(/[,\u200e\u200f]/g,'');
/* ما هو «ظاهر على الشاشة»: صف مخفيّ بأي وسيلة (خاصية hidden، أو فلتر التاريخ data-dr، أو CSS display:none) لا يُصدَّر */
const rowOff=r=>r.hidden||r.dataset.dr==='1'||(r.isConnected&&getComputedStyle(r).display==='none');
/* عنصر داخل حاوية مخفية (تبويب غير نشط مثلًا). إخفاء العنصر نفسه لا يُحسب لأن «عرض البطاقات» يُخفي الجدول مؤقتًا وبياناته هي نفسها */
const inOff=el=>{if(!el.isConnected)return false;for(let e=el.parentElement;e&&e!==document.body;e=e.parentElement){if(e.hidden||getComputedStyle(e).display==='none')return true}return false};
/* تاريخ ISO ← يوم/شهر/سنة (مثل عرضه في الجداول) */
const dmy=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')?v.slice(8)+'/'+v.slice(5,7)+'/'+v.slice(0,4):v;
/* ---------- الكود في عمود والاسم في عمود ----------
   الشاشة تعرض «PRJ-1 · مطبخ غيث» في خانة واحدة (أو الاسم وتحته الكود) لتوفير المساحة؛ في Excel كل منهما عمود مستقل ليصلح للفلترة والبحث والربط بملفات أخرى.
   يُطبَّق على كل الجداول من مكان واحد، فأي تقرير جديد يستفيد منه تلقائيًا. يُعرف الكود من: أدلة النظام المحمَّلة (D)، أو بادئته، أو شكل «كود · اسم».
   رقم المستند المكتوب بجوار نص (مثل: المورد وتحته رقم طلب الشراء) ينفصل بنفس الطريقة. النصوص الحرة (البيان، الملاحظات…) لا تُقطَّع. */
const ENT={PRJ:'المشروع',DEP:'الإدارة',ITM:'الصنف',WH:'المخزن',SUP:'المورد',CUS:'العميل',DNR:'المتبرع',EMP:'الموظف',VOL:'المتطوع',CMP:'الحملة',CHN:'القناة',EVT:'الفعالية',BEN:'المستفيد',PRG:'البرنامج',CC:'مركز التكلفة',CT:'العقد',BK:'الحساب البنكي',FA:'الأصل',BI:'بند الموازنة',DC:'تصنيف التبرع',PRD:'المنتج',WC:'مركز العمل',CE:'عنصر التكلفة',SVS:'الخدمة',ISP:'نوع الصرف'};
const DOC={PR:'طلب الشراء',PO:'أمر التوريد',RFQ:'طلب عرض السعر',QUO:'عرض السعر',GRN:'إذن الاستلام',ISS:'إذن الصرف',REQ:'طلب الصرف',TRF:'التحويل',CNT:'الجرد',OPN:'الرصيد الافتتاحي',DNI:'استلام التبرع',PRT:'مرتجع المورد',PGR:'استلام الشراء',SRT:'مرتجع المبيعات',PINV:'فاتورة المورد',SINV:'فاتورة البيع',RCT:'التحصيل',RCP:'الإيصال',PAY:'السداد',JE:'القيد',ADV:'العهدة / السلفة',CHQ:'الشيك',TRN:'الحركة',BUD:'الموازنة',BREV:'تعديل الموازنة',AID:'المساعدة',DON:'التبرع',PLG:'التعهد',MO:'أمر الإنتاج',MEX:'مصروف الإنتاج',MIS:'صرف الإنتاج',MRT:'مرتجع الإنتاج',MFR:'استلام الإنتاج',QC:'فحص الجودة',LV:'طلب الإجازة',INK:'الصرف العيني'};
const KEYL={projects:'المشروع',depts:'الإدارة',catalog:'الصنف',items:'الصنف',wh:'المخزن',whs:'المخزن',sup:'المورد',sups:'المورد',donors:'المتبرع',accounts:'الحساب',groups:'الحساب',payAccts:'الحساب',cash:'الحساب',cashAccts:'الحساب',revs:'الحساب',emps:'الموظف',custs:'العميل',campaigns:'الحملة',progs:'البرنامج',cc:'مركز التكلفة',boms:'المنتج',dcats:'تصنيف التبرع',events:'الفعالية'};
const BR_='\u0001',nrm=v=>String(v==null?'':v).replace(/\s+/g,' ').trim(),low=v=>nrm(v).toLowerCase(),letter=/^[(«"]?[A-Za-z\u0621-\u064A]/;
const NARR=/^(البيان|بيان|الملاحظات|ملاحظات|ملاحظة|التفاصيل|الوصف|السبب|الغرض|النص|المستند أو التفاصيل|سبب.*)$/;   // نص حر: لا يُفصل منه إلا سطر مستقل كله «كود · اسم»
const CODEH=/^(ال)?(كود|رقم|مستند|مرجع|قيد|سند)(\s|$)/;   // عمود هو أصلًا كود أو رقم
let KN=null;   // أدلة النظام وقت التصدير: كود ← الاسم ونوعه
const known=()=>{if(KN)return KN;const by=new Map(),pn=new Map(),pc=new Map(),id=new Map(),sp=[];
  const add=(x,l)=>{const c=nrm(x.code),n=nrm(x.name);if(!c||!n)return;const k=c.toLowerCase(),e={c,n,l:l||ENT[(/^([A-Za-z]+)-\d/.exec(c)||[])[1]]||''};
    const o=by.get(k);if(!o)by.set(k,[e]);else if(!o.some(z=>z.n===n))e.l?o.unshift(e):o.push(e);if(l==='المشروع'){pn.set(low(n),e);pc.set(k,e);if(x.id)id.set(String(x.id),e)}if(/\s/.test(c)||l==='المشروع'||l==='الإدارة')sp.push(e)};
  const walk=(x,key,d)=>{if(!x||typeof x!=='object'||d>3)return;if(Array.isArray(x)){if(x.length&&x[0]&&typeof x[0]==='object'&&x[0].code!==undefined&&x[0].name!==undefined)x.forEach(y=>y&&add(y,KEYL[key]));return}Object.keys(x).forEach(k=>walk(x[k],k,d+1))};
  walk(D,'',0);sp.sort((a,b)=>b.c.length-a.c.length);return KN={by,pn,pc,id,sp}};
// هل النص كود؟ يرجع {c الكود، n الاسم من الأدلة، l نوعه، d مستند}. نفس الكود قد يكون لأكثر من دليل (مشروع 12 وحساب 12): nm الاسم المكتوب بجواره، want النوع المتوقع
const codeOf=(t,nm,want)=>{const L=known().by.get(low(t)),k=L&&((nm&&L.find(e=>low(nm).startsWith(low(e.n))))||(want&&L.find(e=>e.l===want))||L[0]);if(k)return{c:nrm(t),n:k.n,l:k.l};const m=/^([A-Za-z]{2,5})-\d[\w\/-]*$/.exec(t),p=m&&m[1].toUpperCase();return p&&(ENT[p]||DOC[p])?{c:t,n:'',l:ENT[p]||DOC[p],d:!ENT[p]}:null};
const isN=t=>/^\d+$/.test(t);
/* سطر واحد من الخانة ← {c, l, d, n: الاسم المكتوب بجوار الكود، kn: الاسم من الأدلة، pre: نص قبل الكود} أو null */
const pair=(c,l,d,n,kn)=>({c,l,d,n:nrm(n),kn:kn||''});
function segCode(g,nar,want){
  g=nrm(g);if(!g)return null;let m,k;
  // الخانة كلها كود
  k=codeOf(g,'',want);if(k&&(!isN(g)||k.l===want))return pair(g,k.l,k.d,'',k.n);
  // «كود · اسم»
  const i=g.indexOf(' · ');
  if(i>0){const a=nrm(g.slice(0,i)),b=nrm(g.slice(i+3));k=codeOf(a,b,want);
    if(k&&(!isN(a)||low(b).startsWith(low(k.n))||a.length>3))return pair(a,k.l,k.d,b,k.n);
    if(letter.test(b)){if(/^[1-9]\d{3,9}$/.test(a))return pair(a,'الحساب',false,b);if(/^(?=.*[A-Za-z])(?=.*\d)[\w\/.-]{2,24}$/.test(a))return pair(a,'',false,b)}
    // «نص كود · اسم» مثل: حركة مباشرة على 11201 · المخزون
    if(!nar&&(m=/^(.+)\s(\S+)$/.exec(a))&&(k=codeOf(m[2],b))&&low(b).startsWith(low(k.n||'\u0002')))return pair(m[2],k.l,k.d,m[1]+' '+b)}
  // «كود اسم» بمسافة: لا يُقبل إلا لو الاسم هو اسم الكود فعلًا في الأدلة، أو كانت بادئة الكود معروفة
  if((m=/^(\S+)\s+(?:[—–-]\s+)?(.+)$/.exec(g))&&(k=codeOf(m[1],m[2]))){if(k.n?low(m[2]).startsWith(low(k.n)):!nar&&!isN(m[1])&&letter.test(m[2]))return pair(m[1],k.l,k.d,m[2],k.n)}
  if((k=known().sp.find(e=>low(g)===low(e.c+' '+e.n))))return pair(k.c,k.l,false,k.n,k.n);
  if(nar)return null;
  // «نص — كود» أو «نص: كود» أو «نص كود»
  if((m=/^(.+?)\s*(?:\s[—–-]|:|\s)\s*\(?([A-Za-z]{2,5}-\d[\w\/-]*)\)?$/.exec(g))&&(k=codeOf(m[2])))return Object.assign(pair(m[2],k.l,k.d,'',k.n),{pre:/:/.test(g.slice(m[1].length,m[1].length+2))&&!k.d?'':nrm(m[1])});
  return null;
}
const wantOf=h=>/حساب/.test(h)?'الحساب':/مشروع|قافلة/.test(h)?'المشروع':/إدارة|قسم|جهة/.test(h)?'الإدارة':'';
function cellParts(v,h){
  const nar=NARR.test(h),want=wantOf(h),o={x:[],k:[],first:''};
  String(v).split(BR_).map(nrm).filter(Boolean).forEach(g=>{
    // أكثر من كود في نفس السطر: «كود · اسم، كود · اسم»
    const L=/[،,]\s/.test(g)?g.split(/[،,]\s+/).map(t=>segCode(t,true,want)):[];
    const e=L.length>1&&L.every(z=>z&&z.l===L[0].l)?pair(L.map(z=>z.c).join('، '),L[0].l,L[0].d,L.map(z=>z.n||z.kn).join('، ')):segCode(g,nar,want);
    if(!e||(nar&&!e.n)){o.first=o.first||'x';o.x.push(g);return}
    if(e.pre){o.first=o.first||'x';o.x.push(e.pre)}o.first=o.first||'k';o.k.push(e)});
  return o;
}
/* head: عناوين، rows: صفوف (نص قد يحوي فاصل سطر BR_، أو رقم/خلية جاهزة تمر كما هي) ← نفس الشكل بعد الفصل */
function splitCols(head,rows){
  const H=[],C=[],flat=v=>typeof v==='string'?v.split(BR_).map(nrm).filter(Boolean).join(' — '):v,taken=new Set(head.map(nrm));
  const put=(h,vals)=>{H.push(h);C.push(vals)},name=(want,h)=>{let n=want;if(taken.has(n)||H.includes(n))n=want+' ('+h+')';return n};
  head.forEach((h0,ci)=>{
    const h=nrm(h0),col=rows.map(r=>r[ci]),same=()=>put(h0,col.map(flat));
    if(/^(م|#)?$/.test(h)||/تاريخ|الوقت|هاتف|قومي/.test(h))return same();
    const isP=/^(ال)?مشروع$/.test(h),K=known();
    const P=col.map(v=>{if(typeof v!=='string'||!v||BLANK.test(v))return null;
      // عمود المشروع: كوده واسمه معًا دائمًا، حتى لو الشاشة تعرض أحدهما فقط
      if(isP){const e=K.pc.get(low(v))||K.pn.get(low(v))||K.id.get(nrm(v));if(e)return{x:[],k:[pair(e.c,'المشروع',false,'',e.n)],first:'k'}}
      return cellParts(v,h)});
    const all=P.flatMap(p=>p?p.k:[]);if(!all.length)return same();
    const txtAny=P.some(p=>p&&p.x.length),named=e=>e.n||e.kn,mixed=P.some(p=>p&&p.k.length&&(p.x.length||p.k.some(e=>e.n)));
    // عمود كله أكواد أو أرقام مستندات: يبقى كما هو (إلا كودًا نعرف اسمه في عمود عنوانه ليس «كود»)
    if(!mixed&&(CODEH.test(h)||!all.some(e=>e.kn)))return same();
    // الاسم له عموده في الجدول أصلًا («اسم المشروع»): هذا عمود الكود وحده
    if(!mixed&&P.every((p,i)=>!p||(!p.x.length&&p.k.length===1&&p.k[0].l===all[0].l))&&taken.has('اسم '+all[0].l)){put('كود '+all[0].l,P.map((p,i)=>p&&p.k[0]?p.k[0].c:flat(col[i]??'')));return}
    // كود المشروع له عموده في الجدول أصلًا
    if(isP&&(taken.has('كود المشروع')||head.some((_,c)=>c!==ci&&P.every((p,i)=>!p||!p.k[0]||nrm(rows[i][c])===p.k[0].c))))return same();
    // خانات بها أكثر من كيان مكوَّد: لكل نوع عموداه، وإلا عمود كود واحد
    const many=P.some(p=>p&&p.k.length>1),slot=e=>many?(e.d?'#':'')+e.l:e.d?'#':'',keys=[];P.forEach(p=>p&&p.k.forEach(e=>{const s=slot(e);if(!keys.includes(s))keys.push(s)}));
    const codeH=(L)=>{const ls=[...new Set(L.map(e=>e.l))],d=L.every(e=>e.d);return ls.length===1&&ls[0]?(d?'رقم ':'كود ')+ls[0]:d?'رقم المستند':'كود '+h};
    // النص المكتوب مع الكود هو اسمه نفسه (اسم وتحته كوده)، أو شيء آخر له عموده (جهة وتحتها المشروع)
    const own=(p,e)=>!e.n||(e.kn&&low(p.x[0]).startsWith(low(e.kn)));
    const apart=keys.length>1||P.some(p=>p&&p.x.length&&p.k.length&&p.first==='x'&&!own(p,p.k[0]));
    if(!apart){
      const L=all,ent=L.some(e=>!e.d),cv=P.map(p=>p&&p.k[0]?p.k.map(e=>e.c).join('، '):''),nv=P.map((p,i)=>!p?flat(col[i]??''):p.x.length&&p.k[0]&&p.k[0].n&&p.first==='k'?[p.k[0].n].concat(p.x).join(' — '):p.x.length?p.x.concat(p.k[0]&&p.k[0].n&&!low(p.x[0]).startsWith(low(p.k[0].n))?[p.k[0].n]:[]).join(' — '):p.k[0]?named(p.k[0]):'');
      if(CODEH.test(h)){put(h0,cv);put(name(ent?L[0].l||'الاسم':'البيان',h),nv);return}
      const ch=name(codeH(L),h);if(ent){put(ch,cv);put(h0,nv)}else if(P.some(p=>p&&p.first==='k'&&p.k[0].n)){put(ch,cv);put(h0,nv)}else{put(h0,nv);put(ch,cv)}
      return}
    if(txtAny)put(h0,P.map((p,i)=>!p?flat(col[i]??''):p.x.concat(p.k.filter(e=>e.kn&&e.n&&e.n!==e.kn&&low(e.n).startsWith(low(e.kn))).map(e=>nrm(e.n.slice(e.kn.length).replace(/^\s*[—–·|-]+\s*/,'')))).filter(Boolean).join(' — ')));
    keys.forEach((s,si)=>{const E=P.map(p=>p&&p.k.find(e=>slot(e)===s)||null),L=E.filter(Boolean);
      put(name(codeH(L),h),E.map(e=>e?e.c:''));
      if(L.some(named))put(!txtAny&&!si?h0:name(L[0].l||h,h),E.map(e=>!e?'':e.kn&&low(e.n).startsWith(low(e.kn))?e.kn:named(e)))});
  });
  return{head:H,rows:rows.map((_,i)=>C.map(c=>c[i]))};
}
function typeCols(head,body){
  // body: مصفوفة صفوف نصية. تُعتبر العمود رقميًا إن كانت كل خلاياه الممتلئة أرقامًا وعنوانه ليس كودًا/تاريخًا/هاتفًا
  return head.map((h,c)=>{
    const vals=body.map(r=>r.t[c]).filter(v=>v!==''&&!BLANK.test(v));
    if(!vals.length||NOTNUM.test(h))return null;
    if(!vals.every(v=>NUM.test(v)&&!/^0\d/.test(v)))return null;
    return vals.every(v=>/\.\d{2}$/.test(v))?'m':'n';
  });
}
function tableSheet(t,title,meta){
  const ths=[...t.querySelectorAll('thead th')];
  const keep=[];ths.forEach((th,i)=>{const h=txt(th);if(h&&h!=='إجراءات')keep.push(i)});
  const head0=keep.map(i=>txt(ths[i]));
  const trs=[...t.querySelectorAll('tbody tr')].filter(r=>!rowOff(r)&&r.children.length===ths.length);
  let sn=0;const kb=keep.find(i=>!ths[i].classList.contains('sq'));
  const body=trs.map(r=>{const sq=r.querySelector('td.sq');if(sq)sn++;return{t:keep.map(i=>ths[i].classList.contains('sq')?(sq?String(sn):''):txt(r.children[i],BR_)),b:(()=>{const c=r.children[kb],b=c&&c.querySelector('b');return !!(b&&txt(b)===txt(c))})()}});
  const sp=splitCols(head0,body.map(r=>r.t)),head=sp.head;body.forEach((r,i)=>{r.t=sp.rows[i]});
  const ty=typeCols(head,body);
  const rows=[];
  rows.push([{v:title,t:true}]);
  (meta||[]).forEach(m=>rows.push([m]));
  rows.push([]);
  rows.push(head.map(h=>({v:h,h:true})));
  const hr=rows.length;
  body.forEach(r=>rows.push(r.t.map((v,c)=>{if(v===''||BLANK.test(v))return'';if(ty[c])return{v:toNum(v),m:ty[c]=='m',b:r.b};return r.b?{v,b:true}:v})));
  if(!body.length)rows.push(['لا توجد بيانات']);
  return{name:title,rows,headerRow:hr};
}
const orgLine=()=>{const d=new Date();return (S().org||'')+' — تاريخ التصدير: '+today()+' '+d.toTimeString().slice(0,5)+' — '+(D.user?D.user.name:'')};
function filterMeta(){
  const m=[];
  $$('#v .tb').forEach(bar=>{
    [...bar.children].forEach((el,i,a)=>{
      if(el.tagName==='LABEL'){const n=a[i+1];if(n&&n.tagName==='INPUT'&&n.value)m.push(el.textContent.trim()+': '+dmy(n.value))}
      else if(el.tagName==='SELECT'&&el.selectedIndex>0&&!el.name){m.push(el.options[el.selectedIndex].textContent.trim())}
    });
  });
  // شريط فلتر التاريخ (من/إلى) الظاهر فوق الجداول
  $$('#v .dfb').forEach(b=>{
    const a=(b.querySelector('.dff')||{}).value,z=(b.querySelector('.dft')||{}).value;
    if(a||z)m.push(((b.querySelector('.dfl')||{}).textContent||'التاريخ').replace(/[:：]\s*$/,'').trim()+(a?' من '+dmy(a):'')+(z?' إلى '+dmy(z):''));
  });
  const q=$('#v input[placeholder="بحث..."]');if(q&&q.value)m.push('بحث: '+q.value);
  return m.length?['الفلتر: '+m.join(' | ')]:[];
}
/* o (اختياري): {title: عنوان للجداول التي بلا عنوان h3، meta: أسطر معايير إضافية} — يمرّرها مزوّد الشاشة XLV[view] */
function viewSheets(o){
  o=o||{};KN=null;tblAll($('#v')); // الجداول الطويلة تُكمَل قبل التصدير
  const sheets=[],mt=(($('#mods .on')||{}).textContent||'').trim(),vt=(($('#nav .on')||{}).textContent||'').trim(),tt=o.title||vt;
  const meta=[orgLine()].concat(filterMeta(),o.meta||[]);
  // التصدير يشمل ما هو ظاهر على الشاشة فقط: لا بطاقات ولا جداول داخل تبويب/حاوية مخفية
  const cards=$$('#v .cards .card').filter(c=>!c.hidden&&!inOff(c)&&getComputedStyle(c).display!=='none');
  if(cards.length){
    const rows=[[{v:tt+' — ملخص',t:true}]].concat(meta.map(x=>[x]),[[],[{v:'البند',h:true},{v:'القيمة',h:true}]]);
    const hr=rows.length;
    cards.forEach(c=>{
      // عنوان البطاقة في small أو .mu وقيمتها في h2 أو h3 أو b (تختلف بين المديولات)
      const le=c.querySelector('small,.mu'),ve=c.querySelector('h2,h3,b'),l=le?txt(le):'',v=ve?txt(ve):txt(c).replace(l,'').trim();
      rows.push([l,NUM.test(v)&&!/^0\d/.test(v)?{v:toNum(v),m:/\.\d{2}$/.test(v)}:v]);
    });
    sheets.push({name:'ملخص',rows,headerRow:hr});
  }
  const tabs=$$('#v table').filter(t=>!inOff(t));
  tabs.forEach((t,i)=>{
    const box=t.closest('.box')||t.parentElement;let h=box&&box.querySelector('h3');
    let title=h?txt(h):(tt||'جدول');
    if(!h&&tabs.length>1)title=tt+' '+(i+1);
    sheets.push(tableSheet(t,title,meta));
  });
  return{sheets,name:[S().org,mt,tt,today()].filter(Boolean).join(' - ')};
}
/* شاشة لها مزوّد خاص (مثل تقارير التبرعات) تُسجّله في window.XLV[اسم_الشاشة]=async()=>({title,meta}|{cancel:true})
   ليجهّز الشاشة بمعاييرها الظاهرة قبل التصدير ويحدد عنوان التقرير ومعاييره */
A.xl=async()=>{
  try{
    let o={};const p=window.XLV&&window.XLV[view];
    if(p){o=(await p())||{};if(o.cancel)return}
    const{sheets,name}=viewSheets(o);
    if(!sheets.length){toast('لا توجد جداول في هذه الشاشة للتصدير',1);return}
    download(name,buildXlsx(sheets));if(!document.querySelector('dialog.sht'))toast('تم تصدير الشاشة إلى Excel');
  }catch(e){toast('تعذر التصدير: '+e.message,1)}
};

/* ---------- تصدير مستند طباعة (فاتورة/إذن/قيد) ---------- */
function docSheet(html,title){
  KN=null;const box=document.createElement('div');box.innerHTML=html;tblAll(box);
  const rows=[],T=(el)=>txt(el);
  const t=box.querySelector('.h .t'),org=box.querySelector('.h h1');
  rows.push([{v:title||(t?T(t):'مستند'),t:true}]);
  rows.push([(org?T(org):S().org)+' — تاريخ التصدير: '+today()]);
  rows.push([]);
  const val=(l,v)=>{v=nrm(v);const e=v&&!/تاريخ|هاتف|الفترة/.test(l)?segCode(v,true,wantOf(l)):null,n=e&&(e.n||e.kn);rows.push(e&&n&&!CODEH.test(l)?[{v:l,b:true},e.c,n]:[{v:l,b:true},v])};
  const prs=p=>{const B=[...p.querySelectorAll('b')].filter(b=>/[:：]\s*$/.test(T(b)));
    // فقرة فيها أكثر من «عنوان: قيمة»: لكل واحد صفه
    if(B.length>1){const c=p.cloneNode(true);[...c.querySelectorAll('b')].filter(b=>/[:：]\s*$/.test(T(b))).forEach(b=>b.replaceWith('\u0003'+T(b)+'\u0004'));T(c).split('\u0003').forEach((x,i)=>{x=x.replace(/^\s*[|—]\s*|\s*[|—]\s*$/g,'').trim();if(!x)return;const k=x.indexOf('\u0004');if(k<0)rows.push([x]);else val(x.slice(0,k).replace(/[:：]\s*$/,'').trim(),x.slice(k+1).replace(/\s*[|—]\s*$/,''))});return}
    const b=p.querySelector('b');if(b){const c=p.cloneNode(true);c.querySelector('b').remove();val(T(b).replace(/[:：]\s*$/,''),T(c))}else if(T(p))rows.push([T(p)])};
  [...box.children].forEach(el=>{
    if(el.classList.contains('h')||el.classList.contains('sg')||el.classList.contains('ft'))return;
    if(el.classList.contains('g')){
      [...el.children].forEach(g=>{const h=g.querySelector('h4');if(h)rows.push([{v:T(h),b:true}]);g.querySelectorAll('p').forEach(prs)});rows.push([]);return}
    if(el.tagName==='TABLE'){
      const s=tableSheet(el,'');rows.push(...s.rows.slice(s.headerRow-1));rows.push([]);return}
    if(el.classList.contains('tt')){
      el.querySelectorAll('p').forEach(p=>{const sp=p.querySelectorAll('span');if(sp.length>=2){const v=T(sp[1]);rows.push([{v:T(sp[0]),b:true},NUM.test(v)?{v:toNum(v),m:true,b:true}:v])}else prs(p)});rows.push([]);return}
    if(el.tagName==='P')prs(el);
    else if(T(el))rows.push([T(el)]);
  });
  return{name:(title||'مستند').slice(0,31),rows,headerRow:0};
}
window.docOut=(html,title,x)=>{
  if(!x){printHtml(html);return}
  try{
    const sh=docSheet(html,title);
    // الصف الأول (رأس الجدول) قد يكون ضمن البيانات؛ لا تجميد/فلتر للمستندات
    download(title+' - '+today(),buildXlsx([sh]));if(!document.querySelector('dialog.sht'))toast('تم تصدير المستند إلى Excel');
  }catch(e){toast('تعذر التصدير: '+e.message,1)}
};

/* ---------- تصدير كل البيانات (مدير النظام) ---------- */
window.xlTables=(j,label)=>{
  KN=null;const sheets=j.tables.map(t=>{const x=splitCols(t.cols,t.rows);
    const rows=[[{v:t.name,t:true}],[orgLine()],[],x.head.map(c=>({v:c,h:true}))];
    x.rows.forEach(r=>rows.push(r.map(v=>{
      if(typeof v==='number')return{v,m:false};
      if(typeof v==='string'&&/^-?\d+(\.\d+)?$/.test(v)&&!/^0\d/.test(v)&&v.length<16)return{v:+v};
      return v===undefined||v===null?'':v;
    })));
    return{name:t.name,rows,headerRow:4};
  });
  download((S().org||'نظام')+' - '+label,buildXlsx(sheets));if(!document.querySelector('dialog.sht'))toast('تم التصدير ('+sheets.length+' أوراق)');
};
A.xall=async()=>{
  try{
    const j=await api('exportAll');
    KN=null;const sheets=j.tables.map(t=>{const x=splitCols(t.cols,t.rows);
      const rows=[[{v:t.name,t:true}],[orgLine()],[],x.head.map(c=>({v:c,h:true}))];
      x.rows.forEach(r=>rows.push(r.map(v=>{
        if(typeof v==='number')return{v,m:false};
        if(typeof v==='string'&&/^-?\d+(\.\d+)?$/.test(v)&&!/^0\d/.test(v)&&v.length<16)return{v:+v};
        return v===undefined||v===null?'':v;
      })));
      return{name:t.name,rows,headerRow:4};
    });
    download((S().org||'نظام')+' - كل البيانات - '+today(),buildXlsx(sheets));toast('تم تصدير كل البيانات ('+sheets.length+' ورقة)');
  }catch(e){toast(e.message,1)}
};
})();
