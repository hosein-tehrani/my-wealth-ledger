/* Fundbox service worker (spec §76, §80, §102).
 *
 * Policy:
 *  - Navigations: network-first, cached HTML fallback, offline page as last resort.
 *  - Hashed build assets: cache-first.
 *  - GET /api reads: network-first with a read-only cache so the last known
 *    dashboard and prices remain viewable offline.
 *  - Mutations (POST/PATCH/DELETE): never cached, never queued. Cached data is
 *    NEVER authoritative for a mutation.
 */

const VERSION = "v1";
const SHELL_CACHE = `fundbox-shell-${VERSION}`;
const ASSET_CACHE = `fundbox-assets-${VERSION}`;
const DATA_CACHE = `fundbox-data-${VERSION}`;
const OFFLINE_URL = "/offline";

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL_CACHE);
      await cache.addAll(["/", OFFLINE_URL, "/manifest.webmanifest"]).catch(() => {});
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith("fundbox-") && !key.endsWith(VERSION))
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return; // mutations always hit the network

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, SHELL_CACHE, OFFLINE_URL));
    return;
  }

  if (url.pathname.startsWith("/api/")) {
    // Read-only API responses only; auth endpoints are never cached.
    if (url.pathname.startsWith("/api/auth/")) return;
    event.respondWith(networkFirst(request, DATA_CACHE));
    return;
  }

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(cacheFirst(request, ASSET_CACHE));
  }
});

async function networkFirst(request, cacheName, fallbackUrl) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    const cached = await cache.match(request);
    if (cached) return cached;
    if (fallbackUrl) {
      const fallback = await cache.match(fallbackUrl);
      if (fallback) return fallback;
    }
    return new Response(
      JSON.stringify({ ok: false, error: { code: "OFFLINE", message: "آفلاین هستی." } }),
      { status: 503, headers: { "Content-Type": "application/json" } },
    );
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}
