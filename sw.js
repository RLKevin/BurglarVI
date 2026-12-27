const key = 'leonida-house-log-shell-48125a74becc314a';
const base = new URL(self.registration.scope);
const url = file => new URL(file,base).href;
const files = new Set(["assets/index-BRknVxDk.css","assets/index-Bd1zZ8eN.js","index.html","atlas.svg","icon-192.png","icon-512.png","manifest.webmanifest"].map(url));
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
