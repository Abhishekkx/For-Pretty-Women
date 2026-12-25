// Pages come from the network first, so new pieces show up straight away.
// Images and built files come from the cache first, so repeat visits open instantly.
const CACHE = 'hand-picked-1'
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/', '/satin/cherry.webp'])).then(() => self.skipWaiting())) })
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())) })
self.addEventListener('fetch', (e) => {
  const { request: r } = e, u = new URL(r.url)
  if (r.method !== 'GET' || u.origin !== location.origin) return
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('/', copy)) } return res }).catch(() => caches.match('/')))
  } else if (/^\/(assets|garments|satin|icons)\//.test(u.pathname)) {
    e.respondWith(caches.match(r).then((hit) => hit || fetch(r).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(r, copy)) } return res })))
  }
})
