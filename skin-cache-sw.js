const CACHE_NAME = "agarsu-skin-png-v1";
const PROXY_PREFIX = "/__agar_skin_cache__/skins/";
const SKIN_FILE_PATTERN = /^[A-Za-z0-9._-]+\.png$/i;
const CLIENT_CACHE_CONTROL = "public, max-age=31536000, immutable";

function responseForClient(response) {
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", CLIENT_CACHE_CONTROL);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

self.addEventListener("install", event => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const requestUrl = new URL(request.url);
  if (requestUrl.origin !== self.location.origin || !requestUrl.pathname.startsWith(PROXY_PREFIX)) return;

  const fileName = requestUrl.pathname.slice(PROXY_PREFIX.length);
  if (!SKIN_FILE_PATTERN.test(fileName)) return;

  const sourceUrl = `https://api.agar.su/skins/${fileName}`;
  const bypassCache = requestUrl.searchParams.has("_");
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    if (!bypassCache) {
      const cached = await cache.match(sourceUrl, { ignoreVary: true });
      if (cached) return responseForClient(cached);
    }

    try {
      const response = await fetch(sourceUrl, { mode: "cors", cache: "no-store" });
      if (!response.ok) return response;
      await cache.put(sourceUrl, response.clone());
      return responseForClient(response);
    } catch (error) {
      console.error("Skin image cache fetch failed:", sourceUrl, error);
      return new Response("Skin image unavailable", { status: 502 });
    }
  })());
});
