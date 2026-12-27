/* سوقي — service worker */
const CACHE = "souqi-v4";
const SHELL = ["./icon-customer-192.png", "./icon-admin-192.png", "./icon-owner-192.png"];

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

/* ===== إشعارات سوقي ===== */
self.addEventListener("push", event => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (error) {
    data = {};
  }
  const title = data.title || "سوقي";
  const target = data.url || "./index.html";
  const icon = data.icon || (target.indexOf("admin") !== -1 ? "./icon-admin-192.png" : target.indexOf("owner") !== -1 ? "./icon-owner-192.png" : "./icon-192.png");
  const options = {
    body: data.body || "",
    icon: icon,
    badge: icon,
    dir: "rtl",
    lang: "ar",
    tag: data.tag || undefined,
    data: { url: target }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || "./index.html";
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
      for (const client of list) {
        if (client.url.indexOf(location.origin) === 0 && "focus" in client) {
          if ("navigate" in client) client.navigate(target);
          return client.focus();
        }
      }
      return clients.openWindow(target);
    })
  );
});
