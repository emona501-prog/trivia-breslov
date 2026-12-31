// שמירת המשחק במכשיר לעבודה בלי אינטרנט.
// דפים: קודם מהרשת (כדי שעדכונים ייכנסו מיד), ואם אין רשת או שהיא איטית – מהעותק השמור.
// version.json ו-Firebase לא נשמרים. אין צורך לשנות את הקובץ הזה בעדכון רגיל של המשחק.
const C='bt-offline-1', CORE=['./','snake.html','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'];
const FONT=/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, SDK=/^https:\/\/www\.gstatic\.com\/firebasejs\//;
const key=r=>{const u=new URL(r.url||r,self.location);if(u.origin===self.location.origin){u.search='';if(u.pathname.endsWith('/index.html'))u.pathname=u.pathname.slice(0,-10)}return u.href};
const put=async(k,res)=>{if(res&&(res.ok||res.type==='opaque')&&!res.redirected)await (await caches.open(C)).put(k,res);};
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(C);
  const get=async u=>{const r=await fetch(u,{cache:'no-cache'});if(!r.ok)throw Error(u);await c.put(key(u),r)};
  await get(CORE[0]); await Promise.allSettled(CORE.slice(1).map(get)); await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('bt-offline-')&&k!==C)await caches.delete(k);
  await self.clients.claim();
})()));
// הדף שולח את רשימת הגופנים שכבר טען, כדי שיישמרו כבר בפתיחה הראשונה
self.addEventListener('message',e=>{const l=(e.data&&e.data.keep)||[];e.waitUntil(Promise.allSettled(l.filter(u=>FONT.test(u)).map(async u=>{
  if(!await caches.match(u))await put(u,await fetch(u,{mode:u.includes('googleapis')?'no-cors':'cors'}))})))});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url); if(r.method!=='GET')return;
  if(FONT.test(u.href)||SDK.test(u.href)){e.respondWith((async()=>{const h=await caches.match(u.href);if(h)return h;const n=await fetch(r);await put(u.href,n.clone()).catch(()=>{});return n})());return}
  if(u.origin!==self.location.origin||!u.href.startsWith(self.registration.scope)||/version\.json$|\.apk$|sw\.js$/.test(u.pathname))return;
  const k=key(r);
  const net=(r.mode==='navigate'?fetch(r.url,{cache:'no-cache',credentials:'same-origin'}):fetch(r)).then(async n=>{if(n.ok)await put(k,n.clone()).catch(()=>{});return n});
  e.waitUntil(net.catch(()=>{}));
  e.respondWith((async()=>{const c=await caches.open(C),h=await c.match(k);if(!h)return net;
    return Promise.race([net.then(n=>n.ok?n:h).catch(()=>h),new Promise(y=>setTimeout(()=>y(h),4000))])})());
});
