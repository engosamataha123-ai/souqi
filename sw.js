/* سوقي — service worker */
const CACHE = "souqi-v1";
const SHELL = ["./icon-192.png", "./icon-512.png"];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  // صفحات التطبيق: من الشبكة أولاً حتى لا تظهر نسخة قديمة
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(response => {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request).then(hit => hit || caches.match("./index.html")))
    );
    return;
  }

  // الأصول الثابتة: من الكاش أولاً
  const isAsset = /\.(png|jpe?g|svg|webp|gif|woff2?|css|js)$/i.test(url.pathname);
  const isFont = url.hostname.indexOf("fonts.g") !== -1;
  if (isAsset || isFont) {
    event.respondWith(
      caches.match(request).then(hit => {
        if (hit) return hit;
        return fetch(request)
          .then(response => {
            const copy = response.clone();
            caches.open(CACHE).then(cache => cache.put(request, copy));
            return response;
          })
          .catch(() => hit);
      })
    );
  }
});
