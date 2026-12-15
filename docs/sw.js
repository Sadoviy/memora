'use strict';
const CACHE='memora-shell-memora-alpha-1.5.21';
const BASE=new URL('./',self.location).pathname;
const SHELL=[BASE,BASE+'index.html',BASE+'style.css?v=memora-alpha-1.5.21',BASE+'reading.css?v=memora-alpha-1.5.21',BASE+'server-config.js?v=memora-alpha-1.5.21',BASE+'tutors.css?v=memora-alpha-1.5.21',BASE+'ocr/tesseract.min.js?v=memora-alpha-1.5.21',BASE+'biology-2024.js?v=memora-alpha-1.5.21',BASE+'popups.css?v=memora-alpha-1.5.21',BASE+'popups.js?v=memora-alpha-1.5.21',BASE+'book-cuts.js?v=memora-alpha-1.5.21',BASE+'courses.js?v=memora-alpha-1.5.21',BASE+'tutors.js?v=memora-alpha-1.5.21',BASE+'security.js?v=memora-alpha-1.5.21',BASE+'tour-motion.js?v=memora-alpha-1.5.21',BASE+'daily.css?v=memora-alpha-1.5.21',BASE+'daily.js?v=memora-alpha-1.5.21',BASE+'app.js?v=memora-alpha-1.5.21',BASE+'reading.js?v=memora-alpha-1.5.21',BASE+'site-tour.js?v=memora-alpha-1.5.21',BASE+'manifest.webmanifest',BASE+'assets/cover-ecosystems.png',BASE+'assets/cover-genetics.png',BASE+'assets/cover-human-body.png',BASE+'assets/role-student.png',BASE+'assets/role-teacher.png',BASE+'assets/style-matte-paint.png',BASE+'assets/set-art/ecosystems.png',BASE+'assets/set-art/english.png',BASE+'assets/set-art/living.png',BASE+'assets/set-art/methods.png',BASE+'assets/set-art/cellwork.png',BASE+'assets/set-art/cell.png',BASE+'assets/set-art/division.png',BASE+'assets/set-art/fungi.png',BASE+'assets/set-art/kingdoms.png',BASE+'assets/set-art/protists.png',BASE+'assets/set-art/bacteria.png',BASE+'assets/set-art/plants.png',BASE+'assets/set-art/math.png',BASE+'assets/set-art/genetics.png',BASE+'assets/set-art/human.png',BASE+'assets/set-art/photosynthesis.svg'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('memora-shell-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin||!url.pathname.startsWith(BASE)||url.pathname.includes('/api/'))return;
  event.respondWith(fetch(request).then(response=>{if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(request,copy));}return response;}).catch(async()=>await caches.match(request)||await caches.match(BASE+'index.html')));
});




















