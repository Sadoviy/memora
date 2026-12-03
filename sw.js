'use strict';
const CACHE='memora-shell-v20';
const BASE=new URL('./',self.location).pathname;
const SHELL=[BASE,BASE+'index.html',BASE+'style.css?v=20',BASE+'app.js?v=20',BASE+'manifest.webmanifest',BASE+'assets/cover-ecosystems.png',BASE+'assets/cover-genetics.png',BASE+'assets/cover-human-body.png',BASE+'assets/role-student.png',BASE+'assets/role-teacher.png',BASE+'assets/style-matte-paint.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('memora-shell-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin||!url.pathname.startsWith(BASE)||url.pathname.includes('/api/'))return;
  event.respondWith(fetch(request).then(response=>{if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(request,copy));}return response;}).catch(async()=>await caches.match(request)||await caches.match(BASE+'index.html')));
});
