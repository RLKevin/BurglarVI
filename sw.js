const key = 'leonida-house-log-shell-fc303757424bca22';
const base = new URL(self.registration.scope);
const url = file => new URL(file,base).href;
const files = new Set(["assets/index-B7AZ754U.js","assets/index-Bedgb0mO.css","index.html","andrea-192.png","andrea-512.png","andrea-icon.svg","atlas.svg","manifest.webmanifest"].map(url));
const entry = url('index.html');
const poster='https://www.rockstargames.com/VI/_next/static/media/Leonida_Map_Poster.08ir77j-.26ny.jpg';
const artCache='leonida-official-map-v1';
self.addEventListener('install', event => event.waitUntil(
  caches.open(key).then(cache => cache.addAll([...files].map(path=>new Request(path,{cache:'reload'})))).then(()=>self.skipWaiting())
));
self.addEventListener('activate', event => event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k!==key && (k.startsWith('leonida-house-log-shell-') || k==='leonida-house-log-atlas-v1')).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('message', event=>{
  // Only store artwork once the page confirms it decoded as the intended map.
  if(event.data?.type!=='save-official-map')return;
  event.waitUntil((async()=>{
    const cache=await caches.open(artCache);
    if(await cache.match(poster))return;
    const request=new Request(poster,{mode:'no-cors',credentials:'omit',referrerPolicy:'no-referrer'});
    const response=await fetch(request);
    if(response.ok||response.type==='opaque')await cache.put(poster,response);
  })().catch(()=>{}));
});
self.addEventListener('fetch', event=>{
  const req=event.request;
  if(req.url===poster && req.destination==='image' && req.mode==='no-cors'){
    event.respondWith((async()=> (await (await caches.open(artCache)).match(poster)) || fetch(req))());
    return;
  }
  if(req.method!=='GET'||!req.url.startsWith(base.href))return;
  if(req.mode==='navigate'){
    event.respondWith(fetch(req).catch(async()=> (await caches.open(key)).match(entry)));
  }else if(files.has(req.url)){
    event.respondWith((async()=> (await (await caches.open(key)).match(req)) || fetch(req))());
  }
});
