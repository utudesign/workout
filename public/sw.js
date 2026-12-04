// gum-app service worker: offline app, picture cache, reminders.
const VERSION = "v1";
const PAGES = `gum-pages-${VERSION}`;
const STATIC = `gum-static-${VERSION}`;
const PICS = "gum-pictures"; // kept across versions

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(PAGES).then((c) => c.addAll(["/", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png"]).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => ![PAGES, STATIC, PICS].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isPicture(url) {
  return (url.pathname.includes("/storage/v1/object/public/exercise-images/") || url.hostname === "raw.githubusercontent.com") && url.pathname.endsWith(".jpg");
}

async function cacheFirst(cacheName, request) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok || res.type === "opaque") cache.put(request, res.clone());
  return res;
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (isPicture(url)) {
    event.respondWith(cacheFirst(PICS, req));
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  if (req.mode === "navigate") {
    // Network first. No internet? Show the saved app.
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && url.pathname === "/") caches.open(PAGES).then((c) => c.put("/", res.clone()));
          return res;
        })
        .catch(async () => (await caches.match("/", { cacheName: PAGES })) || (await caches.match(req)) || Response.error())
    );
    return;
  }
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(STATIC, req));
    return;
  }
  // other files: use the network, fall back to the cache
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) caches.open(STATIC).then((c) => c.put(req, res.clone()));
        return res;
      })
      .catch(() => caches.match(req).then((r) => r || Response.error()))
  );
});

// Save all exercise pictures on the phone, so they work without internet.
self.addEventListener("message", (event) => {
  if (event.data?.type !== "cache-pictures") return;
  const urls = event.data.urls || [];
  event.waitUntil(
    caches.open(PICS).then(async (cache) => {
      for (const u of urls) {
        if (await cache.match(u)) continue;
        try {
          const res = await fetch(u, { mode: "cors" });
          if (res.ok) await cache.put(u, res);
        } catch {}
      }
    })
  );
});

self.addEventListener("push", (event) => {
  let data = { title: "gum-app", body: "Time to train!" };
  try { data = event.data ? event.data.json() : data; } catch {}
  event.waitUntil(
    self.registration.showNotification(data.title || "gum-app", {
      body: data.body,
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      data: { url: data.url || "/" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) if ("focus" in c) return c.focus();
      return self.clients.openWindow(url);
    })
  );
});
