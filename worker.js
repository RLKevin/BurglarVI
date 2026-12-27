const key = 'leonida-house-log-shell-__BUILD_ID__';
const base = new URL(self.registration.scope);
const url = file => new URL(file,base).href;
const files = new Set(__FILES__.map(url));
const entry = url('index.html');
self.addEventListener('install', event => event.waitUntil(
  caches.open(key).then(cache => cache.addAll([...files].map(path=>new Request(path,{cache:'reload'})))).then(()=>self.skipWaiting())
));
self.addEventListener('activate', event => event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k!==key && (k.startsWith('leonida-house-log-shell-') || k==='leonida-house-log-atlas-v1')).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch', event=>{
  const req=event.request;
  if(req.method!=='GET'||!req.url.startsWith(base.href))return;
  if(req.mode==='navigate'){
    event.respondWith(fetch(req).catch(async()=> (await caches.open(key)).match(entry)));
  }else if(files.has(req.url)){
    event.respondWith((async()=> (await (await caches.open(key)).match(req)) || fetch(req))());
  }
});
