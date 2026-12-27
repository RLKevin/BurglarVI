const CACHE = 'leonida-house-log-shell-v3';
const POSTER = 'https://www.rockstargames.com/VI/_next/static/media/Leonida_Map_Poster.08ir77j-.26ny.jpg';
const ART = 'leonida-house-log-atlas-v1';
const FILES = ['./','./index.html','./style.css','./app.js','./model.js','./atlas.svg','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k=>k.startsWith('leonida-house-log-shell-') && k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
async function poster(request = new Request(POSTER, {mode:'no-cors',credentials:'omit'})) {
  const cache=await caches.open(ART);
  const cached=await cache.match(POSTER);
  if (cached) return cached;
  const response=await fetch(request);
  if (response.ok || response.type==='opaque') await cache.put(POSTER,response.clone()).catch(()=>{});
  return response;
}
self.addEventListener('message', event => {
  if (event.data?.type==='cache-poster') event.waitUntil(poster().catch(()=>{}));
});
self.addEventListener('fetch', event => {
  const req=event.request;
  if (req.method!=='GET') return;
  if (req.url===POSTER && req.mode==='no-cors') { event.respondWith(poster(req)); return; }
  const url=new URL(req.url);
  if (url.origin!==self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  if (req.mode==='navigate') {
    event.respondWith(fetch(req).catch(async ()=> (await caches.open(CACHE)).match('./index.html')));
  } else if (FILES.some(path=>new URL(path,self.registration.scope).href===url.href)) {
    event.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(req))||fetch(req)));
  }
});
