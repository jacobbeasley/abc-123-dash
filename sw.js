const CACHE_PREFIX = "abc-pwa-";
const CACHE_NAME = `${CACHE_PREFIX}__SW_VERSION__`;
const PRECACHE_URLS = __PRECACHE_URLS__;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => Promise.all(PRECACHE_URLS.map((u) => cache.add(u).catch(() => {})))).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin) return;
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request).then((resp) => {
        if (resp && resp.ok) { const c = resp.clone(); caches.open(CACHE_NAME).then((ca) => ca.put("./index.html", c)).catch(() => {}); }
        return resp;
      }).catch(() => caches.match("./index.html").then((r) => r || caches.match("./")))
    );
    return;
  }
  if (reqUrl.searchParams.has("v")) {
    event.respondWith(
      caches.match(event.request).then((cached) => cached || fetch(event.request).then((resp) => {
        if (resp && resp.ok) { const c = resp.clone(); caches.open(CACHE_NAME).then((ca) => ca.put(event.request, c)).catch(() => {}); }
        return resp;
      }))
    );
    return;
  }
  event.respondWith(
    fetch(event.request).then((resp) => {
      if (resp && resp.ok && resp.type === "basic") { const c = resp.clone(); caches.open(CACHE_NAME).then((ca) => ca.put(event.request, c)).catch(() => {}); }
      return resp;
    }).catch(() => caches.match(event.request))
  );
});
