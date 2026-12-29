'use strict'
const scope = self.registration.scope
const prefix = 'memora-shell-' + scope
const cacheName = prefix + 'pulse-1.5.38'
const files = [
  "index.html",
  "trainer.html",
  "trainer.js?v=1.5.41",
  "trainer-model.mjs?v=1.5.41",
  "trainer-shapes.mjs?v=1.5.41",
  "trainer-muscle.mjs?v=1.5.41",
  "trainers/diagrams.bin?v=1.5.41",
  "trainer.css?v=1.5.41",
  "trainers/biology.json?v=1.5.41",
  "trainers/myology.json?v=1.5.41",
  "trainers/biology.webp?v=1.5.40",
  "trainers/myology.webp?v=1.5.40",
  "pdf.min.mjs?v=6.5.438",
  "pdf.worker.min.mjs?v=6.5.438",
  "ocr/worker.min.js",
  "ocr/tesseract-core-simd-lstm.wasm.js",
  "ocr/rus.traineddata.gz",
  "wasm/openjpeg.wasm",
  "wasm/qcms_bg.wasm",
  "wasm/jbig2.wasm",
  "studio.js?v=memora-alpha-1.5.38",
  "studio.css?v=memora-alpha-1.5.40",
  "scenes.js?v=memora-alpha-1.5.38",
  "assets/manrope-latin-wght-normal.woff2",
  "assets/manrope-cyrillic-wght-normal.woff2",
  "assets/literata-latin-wght-normal.woff2",
  "assets/literata-cyrillic-wght-normal.woff2",
  "pet.css?v=memora-alpha-1.5.38",
  "pet-art.js?v=memora-alpha-1.5.38",
  "school.css?v=memora-alpha-1.5.38",
  "school-art.js?v=memora-alpha-1.5.38",
  "school.js?v=memora-alpha-1.5.38",
  "pet.js?v=memora-alpha-1.5.38",
  "manifest.webmanifest",
  "style.css?v=memora-alpha-1.5.38",
  "reading.css?v=memora-alpha-1.5.38",
  "daily.css?v=memora-alpha-1.5.38",
  "assets/memora-180.png",
  "ios.css?v=memora-alpha-1.5.38",
  "assets/memora-512.png",
  // Refresh the atlas UI in place while preserving downloaded 1.5.38 models.
  "assets/anatomy/atlas.mjs",
  "assets/anatomy/atlas.css",
  "assets/anatomy/routes.mjs",
  "assets/anatomy/routes.css",
  "assets/anatomy/offline.json",
  "server-config.js?v=memora-alpha-1.5.38",
  "tutors.css?v=memora-alpha-1.5.38",
  "ocr/tesseract.min.js?v=memora-alpha-1.5.38",
  "biology-2024.js?v=memora-alpha-1.5.38",
  "popups.css?v=memora-alpha-1.5.38",
  "popups.js?v=memora-alpha-1.5.38",
  "book-cuts.js?v=memora-alpha-1.5.38",
  "courses.js?v=memora-alpha-1.5.38",
  "tutors.js?v=memora-alpha-1.5.38",
  "security.js?v=memora-alpha-1.5.38",
  "tour-motion.js?v=memora-alpha-1.5.38",
  "daily.js?v=memora-alpha-1.5.38",
  "app.js?v=memora-alpha-1.5.41",
  "reading.js?v=memora-alpha-1.5.38",
  "site-tour.js?v=memora-alpha-1.5.38",
  "ios.js?v=memora-alpha-1.5.38",
  "assets/cover-ecosystems.png",
  "assets/cover-genetics.png",
  "assets/cover-human-body.png",
  "assets/memora-192.png",
  "assets/role-student.png",
  "assets/role-teacher.png",
  "assets/style-matte-paint.png",
  "assets/set-art/bacteria.png",
  "assets/set-art/cell.png",
  "assets/set-art/cellwork.png",
  "assets/set-art/division.png",
  "assets/set-art/ecosystems.png",
  "assets/set-art/english.png",
  "assets/set-art/fungi.png",
  "assets/set-art/genetics.png",
  "assets/set-art/hist-agriculture.svg",
  "assets/set-art/hist-church-east.svg",
  "assets/set-art/hist-civil-war.svg",
  "assets/set-art/hist-crusades.svg",
  "assets/set-art/hist-farm-town.svg",
  "assets/set-art/hist-feudal.svg",
  "assets/set-art/hist-grand-duchy.svg",
  "assets/set-art/hist-pagan-christian.svg",
  "assets/set-art/hist-parliament.svg",
  "assets/set-art/hist-peasant.svg",
  "assets/set-art/hist-polotsk-turov.svg",
  "assets/set-art/hist-state.svg",
  "assets/set-art/hist-town-rights.svg",
  "assets/set-art/hist-trade.svg",
  "assets/set-art/hist-union.svg",
  "assets/set-art/hist-writing.svg",
  "assets/set-art/human.png",
  "assets/set-art/kingdoms.png",
  "assets/set-art/living.png",
  "assets/set-art/math.png",
  "assets/set-art/methods.png",
  "assets/set-art/photosynthesis.svg",
  "assets/set-art/plants.png",
  "assets/set-art/protists.png"
]
const urls = new Set(files.map(file => new URL(file, scope).href))
// Video players seek using byte ranges, including when the full clip was
// explicitly saved from the anatomy menu for offline use.
async function clipRange(hit,range) {
  const m=/^bytes=(\d*)-(\d*)$/.exec(range)
  if(!m||!(m[1]||m[2]))return hit
  const video=await hit.blob(),length=video.size
  const first=m[1]?Number(m[1]):Math.max(0,length-Number(m[2]))
  const last=m[1]&&m[2]?Math.min(Number(m[2]),length-1):length-1
  if(first>last)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+length}})
  return new Response(video.slice(first,last+1),{status:206,headers:{
    'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Length':String(last-first+1),
    'Content-Range':'bytes '+first+'-'+last+'/'+length
  }})
}
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(files.map(file => new Request(new URL(file,scope), {cache:'reload'})))).then(() => self.skipWaiting()))
})
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(prefix) && key !== cacheName)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()))
})
self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  const home = request.mode === 'navigate' && [scope,scope+'index.html'].includes(url.origin+url.pathname)
  const anatomy=scope+'assets/anatomy/'
  if (url.href.startsWith(anatomy) && !url.search && /^(?:[a-z0-9-]+\.(mjs|css|json|bin|webp|txt)|overview\.mp4|guide\.html)$/.test(url.href.slice(anatomy.length))) {
    event.respondWith(caches.open(cacheName).then(async cache => {
      const video=url.href===anatomy+'overview.mp4'
      const hit = await cache.match(url.href)
      if (hit && video && request.headers.has('range')) return clipRange(hit,request.headers.get('range'))
      if (hit) return hit
      const response = await fetch(request)
      const page=response.headers.get('content-type')?.includes('text/html')
      if (response.status===200 && !request.headers.has('range') && (!page || url.href===anatomy+'guide.html')){
        await cache.put(url.href,response.clone()).catch(()=>{})
      }
      return response
    }))
    return
  }
  // Detailed models are kept for offline review after the first visit.
  const trainerModel=url.href.startsWith(scope+'trainers/models/')&&/^[a-z]+\.bin\?v=1\.5\.40$/.test(url.href.slice((scope+'trainers/models/').length))
  if(trainerModel||url.href===scope+'assets/anatomy/three.mjs'){
    event.respondWith(caches.open(cacheName).then(async cache=>{
      const hit=await cache.match(request)
      if(hit)return hit
      const response=await fetch(request)
      if(response.ok&&!response.headers.get('content-type')?.includes('text/html'))await cache.put(request,response.clone()).catch(()=>{})
      return response
    }))
    return
  }
  const trainer = request.mode === 'navigate' && url.origin+url.pathname === scope+'trainer.html'
  if (!home && !trainer && !urls.has(url.href)) return
  const key = home ? scope+'index.html' : trainer ? scope+'trainer.html' : request.url
  if (home) {
    event.respondWith(fetch(request).catch(async () => (await caches.open(cacheName)).match(key)))
    return
  }
  event.respondWith(caches.open(cacheName).then(cache => cache.match(key)).then(hit => hit || fetch(request)))
})
