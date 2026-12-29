/* =====================================================================
   مديول الاستيراد: البيانات ← الملف ← مطابقة الأعمدة ← المراجعة ← النتيجة
   قارئ xlsx مدمج بلا مكتبات، ويقبل CSV واللصق المباشر من Excel. كل صف يُحفظ في الخادم بنفس دوال الحفظ العادية (Import.gs / ImportDefs.gs).
   الفحص تجربة حفظ كاملة على الخادم يُتراجع عنها، فما يظهر سليمًا هنا يُحفظ فعلًا.
   ===================================================================== */
(()=>{
/* ---------- قراءة الملفات ---------- */
const dec=new TextDecoder('utf-8');
const unesc=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,(m,n)=>String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi,(m,n)=>String.fromCodePoint(parseInt(n,16))).replace(/&amp;/g,'&');
/* فك الضغط على المتصفحات التي لا تدعم DecompressionStream (آيفون أقدم من 16.4) */
function inflateJs(src){let p=0,bb=0,bn=0,out=new Uint8Array(src.length*6+1024),o=0;
  const bits=n=>{while(bn<n){bb|=src[p++]<<bn;bn+=8}const v=bb&((1<<n)-1);bb>>>=n;bn-=n;return v},room=n=>{if(o+n>out.length){const t=new Uint8Array(Math.max(out.length*2,o+n));t.set(out);out=t}};
  const tree=L=>{const c=new Uint16Array(16),f=new Uint16Array(16),s=new Uint16Array(L.length);L.forEach(l=>c[l]++);c[0]=0;for(let i=1;i<16;i++)f[i]=f[i-1]+c[i-1];L.forEach((l,i)=>{if(l)s[f[l]++]=i});return{c,s}};
  const sym=t=>{let code=0,first=0,idx=0;for(let l=1;l<16;l++){code|=bits(1);const n=t.c[l];if(code-first<n)return t.s[idx+code-first];idx+=n;first=(first+n)<<1;code<<=1}throw new Error('ملف تالف')};
  const LB=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],LE=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],DB=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],DE=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13],OR=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
  let fin;do{fin=bits(1);const ty=bits(2);if(ty===0){bb=bn=0;const n=src[p]|src[p+1]<<8;p+=4;room(n);out.set(src.subarray(p,p+n),o);o+=n;p+=n;continue}
    let lt,dt;if(ty===1){const l=[];for(let i=0;i<288;i++)l.push(i<144?8:i<256?9:i<280?7:8);lt=tree(l);dt=tree(Array(30).fill(5))}
    else{const hl=bits(5)+257,hd=bits(5)+1,hc=bits(4)+4,cl=Array(19).fill(0);for(let i=0;i<hc;i++)cl[OR[i]]=bits(3);const ct=tree(cl),l=[];while(l.length<hl+hd){const y=sym(ct);if(y<16)l.push(y);else{const v=y===16?l[l.length-1]:0,n=y===16?3+bits(2):y===17?3+bits(3):11+bits(7);for(let i=0;i<n;i++)l.push(v)}}lt=tree(l.slice(0,hl));dt=tree(l.slice(hl))}
    for(;;){const y=sym(lt);if(y<256){room(1);out[o++]=y}else if(y===256)break;else{const n=LB[y-257]+bits(LE[y-257]),d=sym(dt),w=DB[d]+bits(DE[d]);room(n);for(let i=0;i<n;i++,o++)out[o]=out[o-w]}}}while(!fin);
  return out.subarray(0,o)}
async function inflate(bytes){
  if(typeof DecompressionStream!=='function'||window.__noDS)return inflateJs(bytes);
  const ds=new DecompressionStream('deflate-raw');
  const w=ds.writable.getWriter();w.write(bytes);w.close();
  return new Uint8Array(await new Response(ds.readable).arrayBuffer());
}
async function unzip(buf){
  const b=new Uint8Array(buf),v=new DataView(b.buffer,b.byteOffset,b.byteLength);
  let e=-1;for(let i=b.length-22;i>=Math.max(0,b.length-70000);i--){if(v.getUint32(i,true)===0x06054b50){e=i;break}}
  if(e<0)throw new Error(b[0]===0xD0&&b[1]===0xCF?'هذا ملف Excel قديم (xls). افتحه واحفظه بصيغة xlsx ثم أعد رفعه':'الملف ليس xlsx صحيحًا');
  const n=v.getUint16(e+10,true);let p=v.getUint32(e+16,true);const out={};
  for(let i=0;i<n;i++){
    if(v.getUint32(p,true)!==0x02014b50)throw new Error('ملف xlsx تالف');
    const method=v.getUint16(p+10,true),csz=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),el=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),off=v.getUint32(p+42,true);
    const name=dec.decode(b.subarray(p+46,p+46+nl));
    p+=46+nl+el+cl;
    if(!/\.(xml|rels)$/i.test(name))continue;
    const ln=v.getUint16(off+26,true),le=v.getUint16(off+28,true),st=off+30+ln+le;
    const data=b.subarray(st,st+csz);
    out[name]=dec.decode(method===0?data:await inflate(data));
  }
  return out;
}
const colIdx=r=>{let n=0;for(const ch of r.replace(/[^A-Z]/gi,'').toUpperCase())n=n*26+ch.charCodeAt(0)-64;return n-1};
function sheetRows(xml,sst){
  const rows=[];
  const rre=/<row\b[^>]*?(?:\sr="(\d+)")?[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g;let m,auto=0;
  while((m=rre.exec(xml))){
    auto++;const rn=m[1]?+m[1]:auto;auto=rn;const cells=[];
    if(m[2]){
      const cre=/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;let c,ci=0;
      while((c=cre.exec(m[2]))){
        const at=c[1],ref=/\sr="([A-Z]+\d+)"/.exec(' '+at),t=/\st="(\w+)"/.exec(' '+at);
        const idx=ref?colIdx(ref[1]):ci;ci=idx+1;
        const body=c[2]||'';let val=null;
        const vv=/<v>([\s\S]*?)<\/v>/.exec(body);
        const ty=t?t[1]:'n';
        if(ty==='s'&&vv)val=sst[+vv[1]];
        else if(ty==='inlineStr'){val=[...body.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(x=>unesc(x[1])).join('')}
        else if(ty==='str'||ty==='e')val=vv?unesc(vv[1]):null;
        else if(ty==='b')val=vv?(vv[1]==='1'?'نعم':'لا'):null;
        else if(vv&&vv[1]!==''){const x=Number(vv[1]);val=isFinite(x)?x:unesc(vv[1])}
        cells[idx]=val;
      }
    }
    rows[rn-1]=cells;
  }
  for(let i=0;i<rows.length;i++)if(!rows[i])rows[i]=[];
  return rows;
}
async function readXlsx(buf){
  const f=await unzip(buf);
  if(!f['xl/workbook.xml'])throw new Error('الملف ليس xlsx صحيحًا');
  const sst=[];
  if(f['xl/sharedStrings.xml'])for(const m of f['xl/sharedStrings.xml'].matchAll(/<si\b[^>]*?(?:\/>|>([\s\S]*?)<\/si>)/g))sst.push([...(m[1]||'').matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(x=>unesc(x[1])).join(''));
  const rels={};
  for(const m of (f['xl/_rels/workbook.xml.rels']||'').matchAll(/<Relationship\b[^>]*>/g)){const id=/\sId="([^"]+)"/.exec(m[0]),tg=/\sTarget="([^"]+)"/.exec(m[0]);if(id&&tg)rels[id[1]]=tg[1].replace(/^\/?(xl\/)?/,'xl/')}
  const sheets=[];
  for(const m of f['xl/workbook.xml'].matchAll(/<sheet\b[^>]*>/g)){
    const nm=/\sname="([^"]*)"/.exec(m[0]),rid=/r:id="([^"]+)"/.exec(m[0]),hid=/state="(hidden|veryHidden)"/.test(m[0]);
    const path=rid&&rels[rid[1]];if(!nm||!path||!f[path])continue;
    sheets.push({name:unesc(nm[1]),hidden:hid,rows:sheetRows(f[path],sst)});
  }
  return sheets;
}
function parseCsv(text){
  text=text.replace(/^﻿/,'');
  const first=text.split('\n')[0]||'',sep=(first.match(/;/g)||[]).length>(first.match(/,/g)||[]).length?';':(first.includes('\t')?'\t':',');
  const rows=[];let row=[],cur='',q=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(q){if(c==='"'){if(text[i+1]==='"'){cur+='"';i++}else q=false}else cur+=c}
    else if(c==='"')q=true;
    else if(c===sep){row.push(cur);cur=''}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cur);rows.push(row);row=[];cur=''}
    else cur+=c;
  }
  if(cur!==''||row.length){row.push(cur);rows.push(row)}
  return [{name:'CSV',hidden:false,rows:rows.map(r=>r.map(x=>x===''?null:x))}];
}
async function readFile(file){
  const buf=await file.arrayBuffer();
  if(/\.csv$|\.txt$/i.test(file.name))return {buf,sheets:parseCsv(dec.decode(buf))};
  return {buf,sheets:await readXlsx(buf)};
}
async function sha(buf,extra){
  const d=new Uint8Array(buf.byteLength+extra.length);d.set(new Uint8Array(buf));d.set(new TextEncoder().encode(extra),buf.byteLength);
  const h=new Uint8Array(await crypto.subtle.digest('SHA-256',d));
  return [...h].map(x=>x.toString(16).padStart(2,'0')).join('');
}

/* ---------- الحالة ---------- */
const blankV=v=>v===null||v===undefined||(typeof v==='string'&&v.trim()==='');
const NEW=()=>({step:1,ent:'',file:'',buf:null,sheets:null,si:0,hr:0,map:{},fix:{},vmap:{},pk:{},edits:{},mode:'add',opts:{},force:false,skipDup:true,units:null,checks:null,run:null,busy:false,exact:false,f:'all'});
let ST=NEW(),META=null,LISTS={},LOG=null,q1='';
const ent=()=>META&&META.ents.find(e=>e.key===ST.ent)||null;
const hasEnts=()=>!!(D.imp&&D.imp.ents&&D.imp.ents.length);
MODS.imp={title:'الاستيراد',has:()=>D.user.mods.imp&&hasEnts(),nav:()=>[['i_imp','استيراد البيانات'],['i_log','سجل الاستيراد']]};
const here=()=>(view==='i_imp'||view==='i_log')&&!UX.home;
const draw=()=>{if(here()){const h=V[view]();$('#v').innerHTML=h;VH=mod+'/'+view+'|'+h.replace(/ data-lz="\d+"/g,'');if(window.viewDone)try{viewDone($('#v'))}catch(e){}if(window.PTH)PTH.paint()}};
const loadMeta=async(k,force)=>{const c=LISTS[k||''];if(!force&&META&&c&&Date.now()-c.t<60000)return META;const j=await api('impMeta',{ent:k||undefined});META=j;LISTS[k||'']={t:Date.now(),l:j.lists};return META};
const lists=()=>(LISTS[ST.ent]||{l:{}}).l||{};
const SCR={projs:'adm|a_proj',depts:'adm|a_dept',accounts:'acc|c_coa',ccs:'acc|c_cc',banks:'acc|c_bk',je:'acc|c_je',advs:'acc|c_adv',assets:'acc|c_fa',cheques:'acc|c_chq',transfers:'acc|c_trn',grants:'acc|c_grn',whs:'inv|i_wh',items:'inv|i_items',opn:'inv|i_stock',reqs:'inv|i_req',cnts:'inv|i_cnt',suppliers:'proc|p_sup',prs:'proc|p_pr',pos:'proc|p_po',contracts:'proc|p_ct',svcp:'proc|p_svc',ces:'mfg|m_cost',wcs:'mfg|m_wc',boms:'mfg|m_bom',mos:'mfg|m_mo',mexps:'mfg|m_exp',campaigns:'don|d_cmp',channels:'don|d_chn',events:'don|d_evt',donors:'don|d_donors',donations:'don|d_don',pledges:'don|d_plg',comms:'don|d_com',progs:'ben|b_prog',beneficiaries:'ben|b_ben',aids:'ben|b_aid',customers:'sal|s_cus',svcs:'sal|s_svc',sinvs:'sal|s_inv',employees:'hr|h_emp',volunteers:'hr|h_vol',attend:'hr|h_att',leaves:'hr|h_lv',buditems:'bud|bg_item',budget:'bud|c_bud'};
const scrOf=k=>{const s=SCR[k];if(!s)return '';const [m,v]=s.split('|');return canGo(m,v)?s:''};

/* ---------- الخطوات ---------- */
const STEPS=['البيانات','الملف','مطابقة الأعمدة','المراجعة','النتيجة'];
const rail=()=>`<ol class="im-rail">${STEPS.map((t,i)=>{const n=i+1,ok=n<ST.step,can=ok&&!ST.busy&&!ST.run&&!(n===3&&!ST.sheets);return `<li class="${n===ST.step?'on':ok?'ok':''}">${can?`<button type="button" data-a="impStep" data-i="${n}">`:'<span>'}<i>${ok?svg('ok',13):n}</i><b>${t}</b>${can?'</button>':'</span>'}</li>`}).join('')}</ol>`;
SUB.i_imp=()=>{const e=ent();return ST.step>1&&e?{t:e.label,out:async()=>{if(ST.busy)return false;if(ST.checks&&!ST.run&&!await ask('ترك هذا الاستيراد؟\nلم يُحفظ شيء بعد.',{ok:'ترك',no:'البقاء'}))return false;ST=NEW()}}:null};
A.impStep=n=>{if(ST.busy)return;ST.step=+n;if(ST.step<4)ST.checks=null;draw();scrollTo(0,0)};
V.i_imp=()=>{if(!META){loadMeta('').then(draw).catch(e=>toast(e.message,1));return '<div class="tb"><h2>استيراد البيانات</h2></div><div class="sk" style="height:300px"></div>'}
  const e=ent();if(ST.step>1&&!e)ST=NEW();
  const H=`<div class="tb"><h2>${ST.step>1?'استيراد: '+esc(e.label):'استيراد البيانات'}</h2>${ST.step===1?`<input type="search" placeholder="بحث..." value="${esc(q1)}" oninput="impQ(this)" aria-label="بحث في أنواع البيانات">`:`<button class="b o" data-a="impNew"${ST.busy?' disabled':''}>استيراد نوع آخر</button>`}</div>${rail()}`;
  return H+(ST.step===1?s1():ST.step===2?s2(e):ST.step===3?s3(e):ST.step===4?s4(e):s5(e))};
window.impQ=i=>{q1=i.value;const b=$('#imk');if(b)b.innerHTML=kinds()};
A.impNew=async()=>{if(ST.busy)return;if(ST.checks&&!ST.run&&!await ask('ترك هذا الاستيراد؟\nلم يُحفظ شيء بعد.',{ok:'ترك',no:'البقاء'}))return;ST=NEW();META=null;draw()};

/* 1) البيانات */
const kinds=()=>{const q=nz(q1),M=META.mods,g={};META.ents.forEach(e=>{if(!q||nz(e.label+' '+M[e.g]).includes(q))(g[e.g]=g[e.g]||[]).push(e)});
  const ks=Object.keys(M).filter(k=>g[k]);return ks.length?ks.map(k=>`<section class="im-m" data-m="${k}"><h3>${svg(k,19)} ${esc(M[k])}</h3><div class="im-g">${g[k].sort((a,b)=>a.n-b.n).map(e=>`<button type="button" data-a="impPick" data-i="${e.key}"><b>${esc(e.label)}</b><small>${e.cnt?e.cnt.toLocaleString('en-US')+' سجل حاليًا':'لا سجلات بعد'}${e.upd?' · إضافة وتحديث':''}</small></button>`).join('')}</div></section>`).join(''):'<div class="box empty"><b>لا نتائج</b>جرّب اسمًا آخر.</div>'};
const s1=()=>`<p class="mu im-tip">لو تبدأ من الصفر: البيانات الأساسية أولًا، ثم الحسابات والمخازن والأصناف، ثم الأرصدة والمستندات. الترتيب داخل كل مديول هو نفس ترتيب الاعتماد بينها.</p><div id="imk">${kinds()}</div>`;
A.impPick=async k=>{const e=META&&META.ents.find(x=>x.key===k);if(!e)return;ST=NEW();ST.ent=k;ST.step=2;draw();scrollTo(0,0);try{await loadMeta(k);draw()}catch(x){toast(x.message,1)}};
A.impOpen=async k=>{A.jump('imp|i_imp');try{if(!META)await loadMeta('');await A.impPick(k)}catch(x){toast(x.message,1)}};

/* 2) الملف */
const TYL={text:'نص',num:'رقم',int:'عدد صحيح',date:'تاريخ',phone:'هاتف',code:'نص أو رقم',time:'وقت',enum:'من القائمة',ref:'من بيانات النظام',yn:'نعم / لا'};
const s2=e=>`<div class="im-2"><div class="box"><h3>ارفع ملفك</h3><p class="mu">أي ملف Excel أو CSV، حتى لو أسماء أعمدته مختلفة: الخطوة التالية تطابقها مع أعمدة النظام.</p>
   <label class="im-dz" id="imdz"><input type="file" accept=".xlsx,.csv,.txt" onchange="A.impFile(this.files[0],this)"${ST.busy?' disabled':''}>${svg('imp',30)}<b>اختر ملفًا${TCH()?'':' أو اسحبه هنا'}</b><small>حتى ${META.max.toLocaleString('en-US')} صف و8 ميجابايت</small></label>
   <details class="im-ps"><summary>أو الصق من Excel مباشرة</summary><textarea id="impst" rows="5" placeholder="انسخ الجدول من Excel مع صف العناوين والصقه هنا" dir="auto"></textarea><button type="button" class="b s" data-a="impPaste">متابعة</button></details><div class="mu" id="impProg"></div></div>
  <div class="box"><h3>أو ابدأ من القالب</h3><p class="mu">${esc(e.note||'القالب فيه الأعمدة والقوائم المنسدلة من بيانات النظام الحالية.')}</p><div class="rpa"><button class="b o" data-a="impTpl">تنزيل القالب</button>${e.data&&e.cnt?`<button class="b o" data-a="impCur">تنزيل البيانات الحالية للتعديل (${e.cnt.toLocaleString('en-US')})</button>`:''}</div>${e.data?'<p class="mu">لتعديل سجلات كثيرة مرة واحدة: نزّل البيانات الحالية، عدّلها في Excel، ثم ارفعها بوضع «تحديث». الخانة الفارغة لا تغيّر القيمة الموجودة.</p>':''}
   <details${innerWidth>900?' open':''}><summary>الأعمدة (${e.cols.length})</summary>${tbl(['العمود','النوع','ملاحظات'],e.cols.map(c=>[`${esc(c.l)}${c.req?' <span class="er" title="إلزامي">*</span>':''}`,TYL[c.t]||'',esc(c.hint||'—')]))}</details></div></div>`;
document.addEventListener('dragover',e=>{const z=$('#imdz');if(!z)return;e.preventDefault();z.classList.toggle('dr',z.contains(e.target))});
document.addEventListener('drop',e=>{const z=$('#imdz');if(!z)return;e.preventDefault();z.classList.remove('dr');const f=e.dataTransfer&&e.dataTransfer.files[0];if(f&&z.contains(e.target))A.impFile(f)});
const isoSer=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s);return m?Math.round((Date.UTC(+m[1],m[2]-1,+m[3])-Date.UTC(1899,11,30))/864e5):s};
function buildTemplate(ent,lists,rowsIn){
  const N=5001,lk=[...new Set(ent.cols.filter(c=>c.list).map(c=>c.list))],col=i=>{let s='';i++;while(i>0){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s},lcol={};lk.forEach((k,i)=>lcol[k]=col(i));
  const hdr=ent.cols.map(c=>({v:c.l+(c.req?' *':''),s:c.req?7:1})),dv=[];
  ent.cols.forEach((c,i)=>{const L=col(i),sq=`${L}2:${L}${N}`,P={sqref:sq,prompt:c.hint||'',promptT:c.l};
    if(c.list){const n=Math.max(2,(lists[c.list]||[]).length+1);dv.push({...P,type:'list',f1:`Lists!$${lcol[c.list]}$2:$${lcol[c.list]}$${n}`,warn:!!c.free||c.t==='ref',err:c.free?'القيمة ليست في القائمة (مسموح بقيمة جديدة)':'الأفضل الاختيار من القائمة المنسدلة'})}
    else if(c.t==='yn')dv.push({...P,type:'list',f1:'"نعم,لا"',err:'اختر نعم أو لا'});
    else if(c.t==='num')dv.push({...P,type:'decimal',op:'greaterThanOrEqual',f1:'0',err:'أدخل رقمًا (0 أو أكبر)'});
    else if(c.t==='int')dv.push({...P,type:'whole',op:'greaterThanOrEqual',f1:'0',err:'أدخل عددًا صحيحًا'});
    else if(c.t==='date')dv.push({...P,type:'date',op:'greaterThan',f1:'7306',err:'أدخل تاريخًا صحيحًا',prompt:(c.hint?c.hint+' — ':'')+'يوم/شهر/سنة'});
    else if(c.hint)dv.push({...P,type:'custom',f1:'TRUE',err:''})});
  const tx=c=>c.t==='date'?8:['num','int','yn'].includes(c.t)?0:6;
  const body=(rowsIn||[]).map(r=>r.map((v,i)=>v===''||v===null||v===undefined?null:ent.cols[i]&&ent.cols[i].t==='date'&&/^\d{4}-/.test(v)?isoSer(v):v));
  const data={name:'البيانات',rows:[hdr].concat(body),headerRow:1,dv,widths:ent.cols.map(c=>Math.max(14,Math.min(34,c.l.length*1.6+4))),colStyle:ent.cols.map(tx)};
  const ins=[[{v:'تعليمات استيراد: '+ent.label,t:true}],[],['1) املأ ورقة «البيانات» من الصف الثاني. الأعمدة ذات النجمة (*) إلزامية.'],['2) الأعمدة المنسدلة من بيانات النظام وقت تنزيل القالب. لو أضفت بيانات جديدة نزّله مرة أخرى.'],['3) التواريخ: يوم/شهر/سنة. المبالغ أرقام بلا رمز عملة. الأرقام الطويلة (رقم قومي، حساب) تُكتب كنص.'],ent.upd?['4) للتحديث: لا تغيّر كود السجل، والخانة الفارغة لا تغيّر القيمة الموجودة في النظام.']:[],ent.note?[{v:'ملاحظة: '+ent.note,b:true}]:[],[],
    [{v:'العمود',h:true},{v:'إلزامي؟',h:true},{v:'النوع',h:true},{v:'ملاحظات / القيم المسموحة',h:true}]].concat(ent.cols.map(c=>[{v:c.l,b:true},c.req?'نعم':'لا',TYL[c.t]||'',[c.hint,c.t==='enum'?(lists[c.list]||[]).slice(0,40).join(' / '):''].filter(Boolean).join(' — ')]));
  const ml=Math.max(1,...lk.map(k=>(lists[k]||[]).length)),lrows=[lk.map(k=>({v:k,b:true}))];for(let i=0;i<ml;i++)lrows.push(lk.map(k=>(lists[k]||[])[i]));
  return XL.build([data,{name:'التعليمات',rows:ins,widths:[30,10,22,90]}].concat(lk.length?[{name:'Lists',rows:lrows,hidden:true,widths:lk.map(()=>38)}]:[]))}
A.impTpl=async()=>{await loadMeta(ST.ent,1);const e=ent();XL.download('قالب استيراد - '+e.label,buildTemplate(e,lists()))};
A.impCur=async()=>{const e=ent(),j=await api('impData',{ent:e.key});await loadMeta(ST.ent);XL.download(e.label+' - للتعديل '+today(),buildTemplate(e,lists(),j.rows))};
const pickSheet=sheets=>Math.max(0,(i=>i>=0?i:sheets.findIndex(s=>!s.hidden&&s.name!=='التعليمات'&&s.name!=='Lists'))(sheets.findIndex(s=>s.name==='البيانات')));
const nH=s=>nz(String(s==null?'':s).replace(/[*＊:]/g,'').replace(/[()؟?_\-/]+/g,' '));
/* مطابقة عناوين الملف مع أعمدة النظام: الاسم نفسه، ثم الأسماء البديلة، ثم التشابه */
const autoMap=(e,row)=>{const H=Array.from(row||[],nH),M={},used=new Set();let exact=0;
  const put=(c,i)=>{if(i>=0&&!used.has(i)&&M[c.k]===undefined){M[c.k]=i;used.add(i);return 1}return 0};
  e.cols.forEach(c=>{exact+=put(c,H.indexOf(nH(c.l)))});
  e.cols.forEach(c=>{if(M[c.k]===undefined)String(c.alt||'').split('|').filter(Boolean).some(a=>put(c,H.indexOf(nH(a))))});
  e.cols.forEach(c=>{if(M[c.k]===undefined){const n=nH(c.l);put(c,H.findIndex((h,i)=>!used.has(i)&&h.length>3&&n.length>3&&(h.startsWith(n)||n.startsWith(h))))}});
  return {M,n:used.size,exact}};
const SAVE='gh_impmap',memo=()=>{try{return JSON.parse(localStorage.getItem(SAVE)||'{}')}catch(e){return {}}};
const setSheet=i=>{const e=ent(),rows=ST.sheets[i].rows;ST.si=i;let best={n:-1};for(let r=0;r<Math.min(rows.length,12);r++){if(!(rows[r]||[]).some(x=>!blankV(x)))continue;const a=autoMap(e,rows[r]);if(a.n>best.n)best={...a,r}}
  if(best.n<0)throw new Error('الملف فارغ');ST.hr=best.r;ST.map=best.M;ST.fix={};ST.exact=best.exact===e.cols.length||(best.exact>=2&&e.cols.every(c=>!c.req||best.M[c.k]!==undefined)&&(rows[best.r]||[]).filter(x=>!blankV(x)).length===best.exact);
  const sig=Array.from(rows[ST.hr]||[],nH).join('|'),m=memo()[e.key];if(m&&m.sig===sig){ST.map=m.map;ST.fix=m.fix||{};ST.mode=e.upd?m.mode||'add':'add'}};
const openData=(sheets,name,buf)=>{ST.sheets=sheets;ST.file=name;ST.buf=buf;ST.vmap={};ST.edits={};ST.checks=ST.run=null;setSheet(pickSheet(sheets));const e=ent();if(e.many&&e.upd&&ST.map.code!==undefined&&sheets[ST.si].rows.slice(ST.hr+1).some(r=>r&&!blankV(r[ST.map.code])))ST.mode='both';if(e.upd&&ST.map._code!==undefined){const c=ST.map._code,rs=sheets[ST.si].rows.slice(ST.hr+1),f=rs.filter(r=>r&&!blankV(r[c])).length,t=rs.filter(r=>r&&r.some(x=>!blankV(x))).length;if(f)ST.mode=f===t?'upd':'both'}};
A.impFile=async(f,inp)=>{if(!f||ST.busy)return;ST.busy=true;const p=$('#impProg');if(p)p.textContent='جارٍ قراءة الملف…';
  try{await loadMeta(ST.ent);if(f.size>8*1024*1024)throw new Error('الملف أكبر من 8 ميجابايت');const {buf,sheets}=await readFile(f);openData(sheets,f.name,buf);ST.busy=false;const n=dataRows().length;if(!n)throw new Error('لا توجد صفوف بيانات بعد صف العناوين');if(n>META.max)throw new Error('عدد الصفوف ('+n+') أكبر من الحد ('+META.max+')؛ قسّم الملف');
    if(ST.exact&&!ent().opts.some(o=>!o.upd)&&ST.mode==='add'){ST.step=3;return check()}ST.step=3;draw();scrollTo(0,0)}
  catch(x){ST.busy=false;ST.sheets=null;toast(x.message,1);if(p)p.textContent='';if(inp)inp.value=''}};
A.impPaste=async()=>{const t=$('#impst').value;if(!t.trim()){toast('الصق البيانات أولًا',1);return}try{await loadMeta(ST.ent);const buf=new TextEncoder().encode(t).buffer;openData(parseCsv(t),'لصق من Excel',buf);if(!dataRows().length)throw new Error('الصق صف العناوين وتحته صفوف البيانات');ST.step=3;draw();scrollTo(0,0)}catch(x){ST.sheets=null;toast(x.message,1)}};

/* 3) مطابقة الأعمدة */
const dataRows=()=>{const rows=ST.sheets[ST.si].rows,o=[];for(let r=ST.hr+1;r<rows.length;r++)if((rows[r]||[]).some(x=>!blankV(x)))o.push(r);return o};
const shw=(v,c)=>v===null||v===undefined?'':c&&c.t==='date'&&typeof v==='number'&&v>20000?new Date(Date.UTC(1899,11,30)+Math.floor(v)*864e5).toISOString().slice(0,10):String(v);
const s3=e=>{const rows=ST.sheets[ST.si].rows,H=rows[ST.hr]||[],w=Math.max(H.length,...rows.slice(ST.hr,ST.hr+6).map(r=>(r||[]).length)),R=dataRows(),sm=R.slice(0,3),vis=ST.sheets.map((s,i)=>[i,s]).filter(x=>!x[1].hidden&&x[1].rows.length);
  const opt=k=>`<option value="">— غير موجود في الملف —</option><option value="=" ${ST.fix[k]!==undefined?'selected':''}>قيمة واحدة لكل الصفوف…</option>`+Array.from({length:w},(_,i)=>`<option value="${i}"${ST.fix[k]===undefined&&ST.map[k]===i?' selected':''}>${esc(blankV(H[i])?'عمود '+(i+1):String(H[i]))}</option>`).join('');
  const miss=e.cols.filter(c=>c.req&&ST.map[c.k]===undefined&&(ST.fix[c.k]===undefined||ST.fix[c.k]==='')),un=H.map((h,i)=>[h,i]).filter(x=>!blankV(x[0])&&!Object.keys(ST.map).some(k=>ST.map[k]===x[1]&&ST.fix[k]===undefined)&&!/سبب الرفض/.test(x[0]));
  return `<div class="box"><div class="im-bar"><span><bdi><b>${esc(ST.file)}</b></bdi> <small class="mu">${R.length.toLocaleString('en-US')} صف</small></span>${vis.length>1?`<label>الورقة <select onchange="impSh(+this.value)">${vis.map(x=>`<option value="${x[0]}"${x[0]===ST.si?' selected':''}>${esc(x[1].name)}</option>`).join('')}</select></label>`:''}<label>صف العناوين <input type="number" min="1" max="50" value="${ST.hr+1}" onchange="impHr(+this.value)" style="width:76px"></label></div>
   ${e.upd?`<div class="im-md"><b>ماذا نفعل بالصفوف؟</b><div class="seg">${[['add','إضافة جديد'],['upd','تحديث الموجود'],['both','تحديث الموجود وإضافة الجديد']].map(x=>`<button type="button" class="${ST.mode===x[0]?'on':''}" data-a="impMode" data-i="${x[0]}">${x[1]}</button>`).join('')}</div>${ST.mode!=='add'?`<small class="mu">يُطابَق السجل بـ ${e.by.map(b=>b==='code'?'الكود':(e.cols.find(c=>c.k===b)||{l:b}).l).join('، ثم ')}. الخانة الفارغة لا تغيّر شيئًا.</small>`:''}</div>`:''}
   ${e.opts.filter(o=>!o.upd||ST.mode!=='add').map(o=>`<label class="chk"><input type="checkbox"${ST.opts[o.k]?' checked':''} onchange="A.impOpt('${o.k}',this.checked)"> ${esc(o.l)}</label>`).join('')}</div>
  <div class="box"><h3>أعمدة النظام وما يقابلها في ملفك</h3>${miss.length&&ST.mode!=='upd'?`<div class="wf-w">أعمدة إلزامية لم تُطابَق: ${miss.map(c=>esc(c.l)).join('، ')}. اختر عمودها من الملف أو اكتب قيمة واحدة لكل الصفوف.</div>`:''}
   <div class="im-map">${e.cols.map(c=>{const f=ST.fix[c.k]!==undefined,i=ST.map[c.k],on=f||i!==undefined;return `<div class="${on?'':'no'}${c.req&&!on&&ST.mode!=='upd'?' rq':''}"><div><b>${esc(c.l)}${c.req?' <span class="er">*</span>':''}</b><small>${TYL[c.t]}${c.hint?' · '+esc(c.hint):''}</small></div><div><select data-mk="${c.k}" aria-label="عمود ${esc(c.l)}">${opt(c.k)}</select>${f?(c.list?`<input data-fk="${c.k}" list="imx_${c.list}" value="${esc(ST.fix[c.k])}" placeholder="القيمة">`:`<input data-fk="${c.k}" type="${c.t==='date'?'date':'text'}" value="${esc(ST.fix[c.k])}" placeholder="القيمة">`):''}</div><div class="im-sm">${f?'':i!==undefined?sm.map(r=>esc(shw((rows[r]||[])[i],c))||'—').join(' <i>|</i> '):''}</div></div>`}).join('')}</div>
   ${[...new Set(e.cols.filter(c=>c.list&&ST.fix[c.k]!==undefined).map(c=>c.list))].map(k=>`<datalist id="imx_${k}">${(lists()[k]||[]).map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`).join('')}
   ${un.length?`<p class="mu">أعمدة في ملفك لن تُستخدم: ${un.map(x=>esc(x[0])).join('، ')}</p>`:''}</div>
  <div class="sgf"><button class="b" data-a="impChk"${ST.busy?' disabled':''}>فحص الملف</button><button class="b o" data-a="impStep" data-i="2">رجوع</button><span class="mu" id="impProg"></span></div>`};
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||!ST.sheets)return;if(t.dataset.mk){const k=t.dataset.mk;delete ST.fix[k];delete ST.map[k];if(t.value==='=')ST.fix[k]='';else if(t.value!=='')ST.map[k]=+t.value;draw()}else if(t.dataset.fk)ST.fix[t.dataset.fk]=t.value;else if(t.dataset.vk)ST.pk[t.dataset.vk+'|'+t.dataset.vv]=t.value});
window.impSh=i=>{try{setSheet(i)}catch(e){toast(e.message,1)}draw()};window.impHr=n=>{const rows=ST.sheets[ST.si].rows;if(!(n>=1&&n<=rows.length)){toast('رقم صف غير صحيح',1);return draw()}ST.hr=n-1;ST.map=autoMap(ent(),rows[ST.hr]).M;ST.fix={};draw()};
A.impMode=m=>{ST.mode=m;draw()};A.impOpt=(k,v)=>{ST.opts[k]=v};

/* تحويل الصفوف إلى وحدات: صف واحد، أو مستند من عدة أسطر */
const dg=s=>String(s||'').replace(/\D/g,'');
const makeUnits=e=>{const rows=ST.sheets[ST.si].rows,items=dataRows().map(r=>{const o={_r:r+1};e.cols.forEach(c=>{let v=ST.fix[c.k]!==undefined?ST.fix[c.k]:ST.map[c.k]!==undefined?(rows[r]||[])[ST.map[c.k]]:'';if(blankV(v))v='';const m=ST.vmap[c.k];if(m&&v!==''){const z=nz(v);if(m[z]!==undefined)v=m[z]}o[c.k]=v});return Object.assign(o,ST.edits[r+1]||{})});
  const U=[];if(e.many){ // سجل واحد على عدة أسطر، كل سطر يضيف قيمة (حسابات بند الموازنة). الاسم الفارغ يتبع السطر السابق (خلايا مدمجة)
    const g={};let last=null;items.forEach(o=>{const id=nz(o[e.gcols[0]])||(blankV(o.code)?'':'#'+nz(o.code)),sub=nz(o[e.sub]);if(!id){if(last)last.rows.push(o);else U.push({rows:[o]});return}
      const G=g[id]=g[id]||[];let x=!sub&&G.includes(last)?last:G.find(y=>!sub||!y.sub||y.sub===sub);if(!x){x={rows:[],sub};G.push(x);U.push(x)}x.sub=x.sub||sub;x.rows.push(o);last=x})}
  else if(e.group){const g={};let last=null;items.forEach(o=>{const vs=e.gcols.map(k=>o[k]),b=vs.some(blankV);if(b&&vs.every(blankV)&&last){e.gcols.forEach(k=>o[k]=last[0][k]);last.push(o);return}const k=vs.map(x=>String(x).trim()).join('|');if(!b&&g[k]){g[k].push(o);last=g[k]}else{const a=[o];U.push({rows:a});last=a;if(!b)g[k]=a}})}
  else{const S={},K={};items.forEach(o=>{const u={rows:[o]};U.push(u);if(e.txn)return;const s=JSON.stringify(e.cols.map(c=>o[c.k]));if(S[s]){u.pre='صف مكرر داخل الملف (مطابق للصف '+S[s]+')';return}S[s]=o._r;
    e.by.filter(b=>b!=='name'&&b!=='code').concat(['_code']).forEach(b=>{const v=b==='phone'?dg(o[b]).replace(/^(00)?20(?=1)/,'0').replace(/^1(?=\d{9}$)/,'01'):nz(o[b]);if(!v||u.pre)return;if(K[b+v])u.pre='«'+((e.cols.find(c=>c.k===b)||{}).l||b)+'» مكرر داخل الملف (الصف '+K[b+v]+')';else K[b+v]=o._r})})}
  return U};
const chunks=(a,n)=>{const o=[];for(let i=0;i<a.length;i+=n)o.push(a.slice(i,i+n));return o};
async function check(only){if(ST.busy)return;const e=ent();if(!only){const ms=e.cols.filter(c=>c.req&&ST.map[c.k]===undefined&&blankV(ST.fix[c.k]));if(ms.length&&ST.mode!=='upd'){toast('طابق الأعمدة الإلزامية أولًا: '+ms.map(c=>c.l).join('، '),1);return}
    if(e.group&&!e.many&&e.gcols.some(k=>ST.map[k]===undefined&&blankV(ST.fix[k]))){toast('طابق عمود «'+e.cols.find(c=>c.k===e.gcols[0]).l+'» لتجميع أسطر المستند',1);return}
    const r=ST.sheets[ST.si].rows[ST.hr]||[],m=memo();m[e.key]={sig:Array.from(r,nH).join('|'),map:ST.map,fix:ST.fix,mode:ST.mode};try{localStorage.setItem(SAVE,JSON.stringify(m))}catch(x){}}
  ST.busy=true;ST.run=null;const H=ldrHold('جارٍ فحص الصفوف');
  try{ST.units=makeUnits(e);const old=ST.checks,rk=u=>u.rows.map(r=>r._r).join();if(only&&(!old||old.length!==ST.units.length||ST.units.some((u,i)=>rk(u)!==rk(old[i]))))only=()=>true;const C=ST.units.map(u=>u.pre?{rows:u.rows,ok:false,msg:u.pre}:null),todo=ST.units.map((u,i)=>i).filter(i=>!C[i]&&(!only||only(ST.units[i],old&&old[i])));if(only)ST.units.forEach((u,i)=>{if(!C[i]&&!todo.includes(i)&&old&&old[i])C[i]={...old[i],rows:u.rows}});
    let done=0;for(const ch of chunks(todo,e.group?25:50)){H.set(done,todo.length,'جارٍ فحص الصفوف');const j=await api('impCheck',{ent:e.key,mode:ST.mode,opts:ST.opts,units:ch.map(i=>({rows:ST.units[i].rows}))});j.results.forEach((r,k)=>{C[ch[k]]={rows:ST.units[ch[k]].rows,ok:r.ok,msg:r.msg,warn:r.warn,bad:r.bad,act:r.act,note:r.note}});done+=ch.length}
    H.set(todo.length,todo.length);ST.checks=C;ST.step=4;ST.f=C.some(c=>!c.ok)?'bad':'all'}catch(x){toast(x.message,1)}finally{H.end();ST.busy=false}draw();if(!only)scrollTo(0,0)}
A.impChk=()=>check();

/* 4) المراجعة */
const rTx=c=>c.rows.length>1?c.rows[0]._r+'–'+c.rows[c.rows.length-1]._r:c.rows[0]._r;
const sumC=()=>{const C=ST.checks,ok=C.filter(c=>c.ok&&!(c.warn&&ST.skipDup)),bad=C.filter(c=>!c.ok),dup=C.filter(c=>c.ok&&c.warn);return {ok,bad,dup}};
const MAKE={donors:'donors',items:'items',sups:'suppliers',custs:'customers',bens:'beneficiaries',emps:'employees',projs:'projs',projl:'projs',projr:'projs',depts:'depts',whs:'whs',camps:'campaigns',progs:'progs',ccs:'ccs',ces:'ces',boms:'boms',budItems:'buditems',chns:'channels'};
const unOf=e=>e.un||(e.group?'مستند':'صف');
const badVals=e=>{const m={};ST.checks.forEach(c=>{if(c.ok||!c.bad||!c.bad.v)return;const col=e.cols.find(x=>x.k===c.bad.k);if(!col||!col.list)return;[c.bad.v].concat(c.bad.more||[]).forEach(v=>{const k=c.bad.k+'|'+nz(v);(m[k]=m[k]||{c:col,v,n:0}).n++})});return Object.values(m).sort((a,b)=>b.n-a.n)};
const s4=e=>{const S=sumC(),B=badVals(e),un=unOf(e),L=(ST.f==='bad'?S.bad:ST.f==='dup'?S.dup:ST.f==='ok'?S.ok:ST.checks),add=S.ok.filter(c=>c.act!=='upd').length,up=S.ok.length-add,mk=[...new Set(B.map(b=>b.c.list))].filter(l=>MAKE[l]&&META.ents.some(x=>x.key===MAKE[l]));
  return `<div class="im-s">${[['ok',S.ok.length,'جاهز للحفظ',up?(add?add+' إضافة، '+up+' تحديث':'تحديث'):''],['bad',S.bad.length,'يحتاج تصحيحًا',''],['dup',S.dup.length,'يبدو مكررًا','']].filter(x=>x[0]!=='dup'||x[1]).map(x=>`<button type="button" class="${x[0]}${ST.f===x[0]?' on':''}" data-a="impF" data-i="${x[0]}"><b>${x[1].toLocaleString('en-US')}</b><span>${x[2]}</span>${x[3]?`<small>${x[3]}</small>`:''}</button>`).join('')}</div>
  ${B.length?`<div class="box"><h3>قيم في ملفك لا يعرفها النظام</h3><p class="mu">اختر المقابل مرة واحدة ويُطبَّق على كل الصفوف.</p><div class="im-v">${B.slice(0,40).map((b,i)=>`<div><span><b>${esc(b.v)}</b><small>${esc(b.c.l)} · ${b.n} ${un}</small></span><select data-vk="${esc(b.c.k)}" data-vv="${esc(nz(b.v))}" aria-label="مقابل ${esc(b.v)}"><option value="">— اختر المقابل —</option>${b.c.req?'':`<option value="#"${ST.pk[b.c.k+'|'+nz(b.v)]==='#'?' selected':''}>اتركها فارغة</option>`}${(lists()[b.c.list]||[]).map(x=>`<option value="${esc(x)}"${ST.pk[b.c.k+'|'+nz(b.v)]===x?' selected':''}>${esc(x)}</option>`).join('')}</select></div>`).join('')}</div>${B.length>40?`<p class="mu">و${B.length-40} قيمة أخرى تظهر بعد تطبيق هذه.</p>`:''}
   <div class="rpa"><button class="b" data-a="impVal">تطبيق وإعادة الفحص</button>${mk.map(l=>`<button class="b o" data-a="impMiss" data-i="${l}">تنزيل الناقص كقالب «${esc(META.ents.find(x=>x.key===MAKE[l]).label)}»</button>`).join('')}</div></div>`:''}
  <div class="box">${S.dup.length?`<label class="chk"><input type="checkbox"${ST.skipDup?' checked':''} onchange="impDup(this.checked)"> استبعاد ما يبدو مكررًا (${S.dup.length})</label>`:''}
   ${L.length?tbl(['الصف',e.many?[e.gcols[0],e.many].map(k=>e.cols.find(x=>x.k===k).l).join(' / '):e.group?'المستند':'البيانات','النتيجة',''],L.slice(0,300).map(c=>{const o=c.rows[0],mv=e.many?[...new Set(c.rows.map(x=>shw(x[e.many])).filter(Boolean))]:[],t=e.many?`<b>${esc(shw(o[e.gcols[0]])||shw(o.code))}</b>: ${esc(mv.slice(0,8).join('، '))||'—'}${mv.length>8?' و'+(mv.length-8)+' غيرها':''}`:e.cols.filter(x=>x.k!=='_code'&&!blankV(o[x.k])).slice(0,3).map(x=>esc(shw(o[x.k],x))).join('، '),i=ST.checks.indexOf(c);return [rTx(c),t+(c.rows.length>1?` <small class="mu">(${c.rows.length} أسطر)</small>`:''),(c.ok?(c.warn?st(c.warn,'wn'):st(c.act==='upd'?'سليم: تحديث':'سليم',e.many&&c.note?'wn':'ok')):`<span class="er">${esc(c.msg)}</span>`)+(c.note?` <small${e.many?'':' class="mu"'}>${esc(c.note)}</small>`:''),btn('impEd',i,'تعديل','o')]})):`<div class="empty"><b>${ST.f==='bad'?'لا أخطاء':'لا صفوف هنا'}</b></div>`}${L.length>300?`<p class="mu">يظهر أول 300 من ${L.length}.</p>`:''}</div>
  ${ST.dupFile?`<label class="chk"><input type="checkbox"${ST.force?' checked':''} onchange="A.impForce(this.checked)"> إعادة استيراد ملف سبق استيراده</label>`:''}
  <div class="sgf">${S.ok.length?`<button class="b" data-a="impGo"${ST.busy?' disabled':''}>حفظ ${S.ok.length.toLocaleString('en-US')} ${un} في النظام</button>`:''}${S.bad.length?`<button class="b o" data-a="impErr">تنزيل المرفوض مع الأسباب</button>`:''}<button class="b o" data-a="impStep" data-i="3">رجوع للمطابقة</button></div>`};
A.impF=k=>{ST.f=ST.f===k?'all':k;draw()};window.impDup=v=>{ST.skipDup=v;draw()};A.impForce=v=>{ST.force=v};
A.impVal=()=>{let n=0;const T=new Set();$$('.im-v select').forEach(s=>{if(!s.value)return;n++;const k=s.dataset.vk,v=s.dataset.vv;(ST.vmap[k]=ST.vmap[k]||{})[v]=s.value==='#'?'':s.value;T.add(k+'|'+v)});if(!n){toast('اختر المقابل لقيمة واحدة على الأقل',1);return}return check((u,c)=>!c||(!c.ok&&c.bad))};
A.impMiss=async l=>{const e=ent(),k=MAKE[l],vals=[...new Set(badVals(e).filter(b=>b.c.list===l).map(b=>b.v))],m=await api('impMeta',{ent:k}),t=m.ents.find(x=>x.key===k),i=t.cols.findIndex(c=>c.k==='name');XL.download('ناقص - '+t.label,buildTemplate(t,m.lists,vals.map(v=>{const r=t.cols.map(()=>'');r[i]=v;return r})));toast('أكمل الملف واستورده أولًا، ثم أعد فحص هذا الملف')};
/* تعديل صف من شاشة المراجعة دون الرجوع لملف Excel */
A.impEd=i=>{const c=ST.checks[+i],e=ent();if(!c)return;const f=(o,x)=>{const v=shw(o[x.k],x),bad=c.bad&&c.bad.k===x.k,n=`${o._r}|${x.k}`;return `<div class="${bad?'im-bd':''}"><label>${esc(x.l)}${x.req?' <span class="er">*</span>':''}</label>${x.list&&!x.free?`<select data-ek="${n}"><option value="${esc(v)}">${esc(v)||'—'}${v&&!(lists()[x.list]||[]).includes(v)?' (كما في الملف)':''}</option>${(lists()[x.list]||[]).filter(y=>y!==v).map(y=>`<option value="${esc(y)}">${esc(y)}</option>`).join('')}</select>`:`<input data-ek="${n}" value="${esc(v)}"${['num','int'].includes(x.t)?' inputmode="decimal"':''}${x.t==='date'?' placeholder="يوم/شهر/سنة"':''}>`}</div>`};
  const d=sheet('الصف '+rTx(c),`${c.ok?'':`<div class="wf-w">${esc(c.msg)}</div>`}${c.rows.map((o,k)=>(c.rows.length>1?`<h4>السطر ${o._r}</h4>`:'')+`<div class="db im-ef">${e.cols.filter(x=>x.k!=='_code').map(x=>f(o,x)).join('')}</div>`).join('')}`,{cls:'wide',foot:'<button type="button" class="b" data-ok>حفظ التعديل وإعادة الفحص</button><button type="button" class="b o" data-shx>رجوع</button>'});
  d.querySelector('[data-ok]').onclick=()=>{const T=new Set();d.querySelectorAll('[data-ek]').forEach(x=>{const [r,k]=x.dataset.ek.split('|'),o=c.rows.find(y=>y._r==r),col=e.cols.find(y=>y.k===k);if(shw(o[k],col)===x.value)return;(ST.edits[r]=ST.edits[r]||{})[k]=x.value;T.add(+r)});d.close();if(T.size)return check(u=>u.rows.some(o=>T.has(o._r)))}};
const errFile=L=>{const e=ent(),rows=[e.cols.map(c=>({v:c.l+(c.req?' *':''),s:c.req?7:1})).concat([{v:'سبب الرفض',s:1}])];L.forEach(c=>c.rows.forEach(o=>rows.push(e.cols.map(k=>blankV(o[k.k])?null:o[k.k]).concat([c.msg]))));
  XL.download('مرفوض - '+e.label,XL.build([{name:'البيانات',rows,headerRow:1,widths:e.cols.map(()=>20).concat([60]),colStyle:e.cols.map(c=>c.t==='date'?8:['num','int','yn'].includes(c.t)?0:6)}]))};
A.impErr=()=>errFile(ST.checks.filter(c=>!c.ok));A.impErr2=()=>errFile(ST.run.res.filter(r=>!r.ok));

/* 5) الحفظ والنتيجة */
async function sha(buf,extra){const x=new TextEncoder().encode(extra),d=new Uint8Array(buf.byteLength+x.length);d.set(new Uint8Array(buf));d.set(x,buf.byteLength);
  if(!(window.crypto&&crypto.subtle)){let a=2166136261,b=5381;for(const y of d){a=Math.imul(a^y,16777619)>>>0;b=(Math.imul(b,33)+y)>>>0}return (a.toString(16).padStart(8,'0')+b.toString(16).padStart(8,'0')).repeat(2)}
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256',d))].map(x=>x.toString(16).padStart(2,'0')).join('')}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// إعادة المحاولة بنفس معرّف الطلب (rid): لو نُفِّذ الطلب فعلًا ثم انقطع الرد يُرجِع الخادم نفس النتيجة ولا يُكرِّر الحفظ
async function callRetry(a,d){const rid=newRid();let err;for(let i=0;i<4;i++){try{return await api(a,d,rid)}catch(x){err=x;if(!/تعذر الاتصال|تعذّر الاتصال|مشغول|timeout|Lock|ينفّذ عملية/i.test(x.message))throw x;await sleep(2000*(i+1))}}throw err}
const save=async(U,log)=>{const e=ent(),lbl=unOf(e),H=ldrHold('جارٍ حفظ الاستيراد'),R=ST.run;ST.busy=true;let done=0;R.cut='';
  try{for(const ch of chunks(U,e.group?10:25)){H.set(done,U.length,'جارٍ حفظ الاستيراد ('+lbl+')');let j;try{j=await callRetry('impRun',{ent:e.key,mode:ST.mode,opts:ST.opts,log,units:ch.map(u=>({rows:u.rows}))})}catch(x){R.cut=x.message;break}j.results.forEach((r,k)=>R.res.push({rows:ch[k].rows,...r}));done+=ch.length}
    R.left=U.slice(done);if(!R.left.length)try{const z=await api('impEnd',{id:log});R.st=z.st}catch(x){}H.set(U.length,U.length,'جارٍ تحديث البيانات');try{await load(1)}catch(x){}}finally{H.end();ST.busy=false;LOG=null;META=null}
  try{await loadMeta(ST.ent,1)}catch(x){}draw();scrollTo(0,0);if(R.cut)toast('انقطع الحفظ بعد '+done+' من '+U.length+'؛ اضغط «استكمال الباقي»',1)};
A.impGo=async()=>{if(ST.busy||!ST.checks)return;const e=ent(),S=sumC();if(!S.ok.length)return;const n=S.ok.length,un=unOf(e);
  if(!await ask('حفظ '+n+' '+un+' في النظام؟'+(S.bad.length?'\nسيُترك '+S.bad.length+' يحتاج تصحيحًا، ويمكنك تنزيله لاحقًا.':''),{ok:'حفظ'}))return;
  let b;try{b=await api('impBegin',{ent:e.key,mode:ST.mode,hash:await sha(ST.buf,'|'+e.key+'|'+ST.mode),file:ST.file,total:S.ok.reduce((s,c)=>s+c.rows.length,0),force:ST.force})}catch(x){if(/استُورد من قبل/.test(x.message)&&!ST.force){if(await ask('هذا الملف استُورد من قبل.\n'+x.message.replace(/ فعّل.*$/,''),{ok:'استيراد مرة أخرى',no:'رجوع',bad:true})){ST.force=true;ST.busy=false;b=await api('impBegin',{ent:e.key,mode:ST.mode,hash:await sha(ST.buf,'|'+e.key+'|'+ST.mode),file:ST.file,total:S.ok.reduce((s,c)=>s+c.rows.length,0),force:true})}else return}else throw x}
  ST.run={id:b.id,res:[],cut:'',left:[]};ST.step=5;draw();return save(S.ok,b.id)};
A.impMore=()=>save(ST.run.left,ST.run.id);
const s5=e=>{const R=ST.run;if(!R)return '';if(ST.busy)return '<div class="box mu">جارٍ الحفظ…</div>';const ok=R.res.filter(x=>x.ok),bad=R.res.filter(x=>!x.ok),up=ok.filter(x=>x.act==='upd').length,nt=ok.filter(x=>x.note),sc=scrOf(e.key);
  return `<div class="box im-res ${bad.length||R.cut?'w':'k'}"><i>${svg(bad.length||R.cut?'warn':'ok',30)}</i><div><h3>${R.cut?'توقف الحفظ قبل أن يكتمل':ok.length?'اكتمل الاستيراد':'لم يُحفظ شيء'}</h3><p>${ok.length-up?`أُضيف ${(ok.length-up).toLocaleString('en-US')}`:''}${up?`${ok.length-up?'، و':''}تحدّث ${up.toLocaleString('en-US')}`:''}${bad.length?`${ok.length?'، و':''}رُفض ${bad.length.toLocaleString('en-US')}`:''}${R.left.length?`، وبقي ${R.left.length.toLocaleString('en-US')} لم تُرسل`:''}.</p>${R.cut?`<p class="er">${esc(R.cut)}</p>`:''}</div></div>
  <div class="sgf im-ac">${R.left.length?'<button class="b" data-a="impMore">استكمال الباقي</button>':sc&&ok.length?`<button class="b" data-a="jump" data-i="${sc}">فتح ${esc(e.label)}</button>`:''}${bad.length?'<button class="b o" data-a="impErr2">تنزيل المرفوض للتصحيح</button>':''}<button class="b o" data-a="impNew">استيراد ملف آخر</button>${e.undo&&ok.length>up?`<button class="b o" data-a="impUn" data-i="${R.id}">تراجع عن هذه العملية</button>`:''}</div>
  ${bad.length||nt.length?`<div class="box">${tbl(['الصف','النتيجة','التفاصيل'],bad.concat(nt).slice(0,300).map(x=>[rTx(x),st(x.ok?'تم':'مرفوض',x.ok?'ok':'er'),esc((x.ref?x.ref+' — ':'')+(x.ok?x.note:x.msg))]))}</div>`:''}`};

/* ---------- التراجع والسجل ---------- */
A.impUn=async id=>{if(!await ask('التراجع عن هذه العملية؟\nتُحذف السجلات التي أضافتها ما لم تُستخدم في مستندات أخرى. السجلات التي حدّثتها تبقى كما هي.',{ok:'تراجع',bad:true}))return;
  const H=ldrHold('جارٍ التراجع');let n=0,bad=[];try{for(;;){const j=await api('impUndo',{id,skip:bad.map(b=>b.id)});n+=j.done;bad=bad.concat(j.bad);H.set(n,n+j.more);if(!j.more)break}}catch(e){toast(e.message,1)}finally{H.end()}
  LOG=null;META=null;if(ST.run&&ST.run.id===id)ST=NEW();try{await load(1)}catch(e){}draw();
  if(bad.length)sheet('نتيجة التراجع',`<p>حُذف ${n}، وبقي ${bad.length} لأنه مستخدم:</p><div class="wa-r">${bad.slice(0,100).map(b=>`<div><b>${esc(b.no)}</b><span>${esc(b.msg)}</span></div>`).join('')}</div>`);else toast('تم التراجع: حُذف '+n+' سجل')};
A.impLogRef=()=>{LOG=null;if(view==='i_log')render()}; // إعادة قراءة السجل عند الرجوع إليه بعد استيراد جديد
V.i_log=()=>{if(LOG===null){LOG=false;api('impLog').then(j=>{LOG=j.rows;draw()}).catch(e=>{LOG=[];toast(e.message,1)})}
  if(!LOG)return '<div class="tb"><h2>سجل الاستيراد</h2></div><div class="sk" style="height:260px"></div>';
  const MD={add:'إضافة',upd:'تحديث',both:'إضافة وتحديث'},T=x=>/تراجع/.test(x)?'nu':x==='مكتمل'?'ok':x==='فشل'?'er':'wn';
  return head('سجل الاستيراد')+`<div class="box">${tbl(['التاريخ','المستخدم','البيانات','الملف','الوضع','الصفوف','تم','مرفوض','الحالة',''],LOG.map(x=>[esc(new Date(x.at).toLocaleString('en-GB').slice(0,17)),esc(x.byName),`<b>${esc(x.label)}</b>`,esc(x.file),MD[x.mode]||'—',x.total,x.ok+(x.upd?` <small class="mu">(${x.upd} تحديث)</small>`:''),x.fail||'—',st(x.st,T(x.st)),x.undo?btn('impUn',x.id,'تراجع','o'):x.why&&x.ok?`<small class="mu">${esc(x.why)}</small>`:'']))}</div>`};
{const o=A.go;A.go=v=>{if(v==='i_log'&&view===v)LOG=null;if(v==='i_imp'&&ST.step===1)META=null;o(v)}}

/* ---------- زر «استيراد» في شاشات بقية المديولات ---------- */
const BYV={};Object.keys(SCR).forEach(k=>{const v=SCR[k].split('|')[1];if(!BYV[v])BYV[v]=k});
{const o=window.render;window.render=function(){const r=o.apply(this,arguments);try{if(D.user&&!UX.home&&!D.__core&&MODS.imp.has()){const k=BYV[view],t=$('#v>.tb');if(k&&t&&D.imp.ents.includes(k)&&canV('c')&&tl(view)!=='r'&&tl('i_imp')!=='x'&&!t.querySelector('[data-a=impOpen]')){const b=document.createElement('button');b.className='b o';b.dataset.a='impOpen';b.dataset.i=k;b.innerHTML=svg('imp',16)+' استيراد';b.title='استيراد من Excel';t.append(b)}}}catch(e){}return r}}
window.IMPX={readXlsx,parseCsv,buildTemplate,inflateJs};
})();
