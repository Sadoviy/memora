'use strict'
const scope = self.registration.scope
const prefix = 'memora-shell-' + scope
const cacheName = prefix + 'pulse-1.5.36'
const files = [
  "index.html",
  "pdf.min.mjs?v=6.5.438",
  "pdf.worker.min.mjs?v=6.5.438",
  "ocr/worker.min.js",
  "ocr/tesseract-core-simd-lstm.wasm.js",
  "ocr/rus.traineddata.gz",
  "wasm/openjpeg.wasm",
  "wasm/qcms_bg.wasm",
  "wasm/jbig2.wasm",
  "studio.js?v=memora-alpha-1.5.36",
  "studio.css?v=memora-alpha-1.5.36",
  "scenes.js?v=memora-alpha-1.5.36",
  "assets/manrope-latin-wght-normal.woff2",
  "assets/manrope-cyrillic-wght-normal.woff2",
  "assets/literata-latin-wght-normal.woff2",
  "assets/literata-cyrillic-wght-normal.woff2",
  "pet.css?v=memora-alpha-1.5.36",
  "pet-art.js?v=memora-alpha-1.5.36",
  "school.css?v=memora-alpha-1.5.36",
  "school-art.js?v=memora-alpha-1.5.36",
  "school.js?v=memora-alpha-1.5.36",
  "pet.js?v=memora-alpha-1.5.36",
  "manifest.webmanifest",
  "style.css?v=memora-alpha-1.5.36",
  "reading.css?v=memora-alpha-1.5.36",
  "daily.css?v=memora-alpha-1.5.36",
  "assets/memora-180.png",
  "ios.css?v=memora-alpha-1.5.36",
  "assets/memora-512.png",
  "server-config.js?v=memora-alpha-1.5.36",
  "tutors.css?v=memora-alpha-1.5.36",
  "ocr/tesseract.min.js?v=memora-alpha-1.5.36",
  "biology-2024.js?v=memora-alpha-1.5.36",
  "popups.css?v=memora-alpha-1.5.36",
  "popups.js?v=memora-alpha-1.5.36",
  "book-cuts.js?v=memora-alpha-1.5.36",
  "courses.js?v=memora-alpha-1.5.36",
  "tutors.js?v=memora-alpha-1.5.36",
  "security.js?v=memora-alpha-1.5.36",
  "tour-motion.js?v=memora-alpha-1.5.36",
  "daily.js?v=memora-alpha-1.5.36",
  "app.js?v=memora-alpha-1.5.36",
  "reading.js?v=memora-alpha-1.5.36",
  "site-tour.js?v=memora-alpha-1.5.36",
  "ios.js?v=memora-alpha-1.5.36",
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
  if (!home && !urls.has(url.href)) return
  const key = home ? scope+'index.html' : request.url
  if (home) {
    event.respondWith(fetch(request).catch(async () => (await caches.open(cacheName)).match(key)))
    return
  }
  event.respondWith(caches.open(cacheName).then(cache => cache.match(key)).then(hit => hit || fetch(request)))
})
