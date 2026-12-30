const imageCacheName = "taluo-images";
const assetsBase = new URL("assets/", self.registration.scope);

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

async function imageResponse(request) {
  let cache;
  try {
    cache = await caches.open(imageCacheName);
    const cached = await cache.match(request);
    if (cached) return cached;
  } catch {
    // Image loading can still use the network when browser storage is unavailable.
  }

  const response = await fetch(request);
  if (cache && response.ok) {
    try {
      await cache.put(request, response.clone());
    } catch {
      // A full cache should not prevent the current image from being displayed.
    }
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || request.destination !== "image") return;
  const url = new URL(request.url);
  if (url.origin !== assetsBase.origin || !url.pathname.startsWith(assetsBase.pathname)) return;
  event.respondWith(imageResponse(request));
});
