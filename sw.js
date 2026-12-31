/* =====================================================================
   sw.js — نسخة ملفات النظام على الجهاز
   • الفتح دائمًا من النسخة المحفوظة (فوري حتى مع إنترنت ضعيف أو مقطوع)، ويُفحص الجديد في الخلفية
   • التحديث «كله أو لا شيء»: لا تُستبدل النسخة إلا بعد نجاح جلب كل الملفات، فلا تختلط ملفات قديمة بجديدة
   • لا يُخزَّن هنا أي بيانات: طلبات الخادم (script.google.com) لا تمر من هذا الملف
   ===================================================================== */
const PRE='ghaith-files-';
const live=async()=>{const k=(await caches.keys()).filter(x=>x.startsWith(PRE)).sort();return k.length?k[k.length-1]:null};
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
const norm=u=>{const x=new URL(u,self.registration.scope);x.search='';x.hash='';if(x.pathname.endsWith('/index.html'))x.pathname=x.pathname.slice(0,-10);return x.href};
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||/maintenance\.json$|\/sw\.js$|\/api$/.test(u.pathname))return;
  if(r.cache==='no-store'||r.cache==='reload')return;
  e.respondWith((async()=>{const n=await live();if(n){const hit=await (await caches.open(n)).match(norm(r.url));if(hit)return hit}return fetch(r)})())});
const say=async m=>(await self.clients.matchAll({includeUncontrolled:true})).forEach(w=>w.postMessage(m));
let busy=false;
// بصمة النشر من ترويسة الصفحة الرئيسية: فحص سريع بطلب واحد (quick)، ولا تُراجع كل الملفات إلا إن تغيّرت
const tag=r=>r?(r.headers.get('etag')||'')+'|'+(r.headers.get('last-modified')||''):'';
async function check(list,quick){if(busy)return;busy=true;
  try{const cur=await live(),old=cur?await caches.open(cur):null,urls=[...new Set(list.map(norm))],home=norm('./');let diff=!old;
    if(quick&&old){const o=await old.match(home),r=await fetch(home,{cache:'no-cache'});if(!r.ok)throw new Error(r.status);if(o&&(tag(r)!=='|'?tag(r)===tag(o):await r.text()===await o.text())){await say({t:'checked'});return}}
    const got=await Promise.all(urls.map(async u=>{const r=await fetch(u,{cache:'no-cache'});if(!r.ok)throw new Error(u+' '+r.status);const b=await r.clone().arrayBuffer();
      if(old&&!diff){const o=await old.match(u);if(!o)diff=true;else{const a=new Uint8Array(await o.arrayBuffer()),c=new Uint8Array(b);if(a.length!==c.length||a.some((x,i)=>x!==c[i]))diff=true}}return [u,r]}));
    if(!diff){const h=got.find(x=>x[0]===home);if(h)await old.put(home,h[1]);await say({t:'checked'});return}
    const name=PRE+String(Date.now()).padStart(15,'0'),c=await caches.open(name);for(const [u,r] of got)await c.put(u,r);
    for(const k of await caches.keys())if(k.startsWith(PRE)&&k!==name)await caches.delete(k);
    if(old)await say({t:'updated'});await say({t:'checked'});
  }catch(x){/* شبكة ضعيفة: تبقى النسخة الحالية كاملة ونحاول لاحقًا */}finally{busy=false}}
self.addEventListener('message',e=>{if(e.data&&e.data.t==='check'&&Array.isArray(e.data.list))e.waitUntil(check(e.data.list,e.data.quick))});
