// sw.js — the Lorahworld service worker.
//
// It makes the game a PWA that opens and plays with no connection: on
// install it downloads everything the offline game needs — every built
// asset, the files in public/, and the HTML of the pages that work offline —
// from the list `scripts/write-offline-precache-manifest.ts` writes into the
// build (`src/lib/offline-precache/precache-manifest.ts` says what is on it).
// The game server itself needs nothing from the network: offline it runs in
// a Web Worker of the page (`src/offline/`).
//
// Online it changes nothing a player would notice: pages always come from
// the network first, and only built assets (whose names carry their
// content's hash) are answered from the cache.
//
// Registered as `/sw.js?build=<build id>` (see
// `components/service-worker/ServiceWorkerRegistration.tsx`): a new build is
// a new URL, so the browser installs a fresh worker with fresh caches. It
// takes over once every tab of the old build has closed, so a page is never
// handed assets from a build other than its own.

const MANIFEST_URL = "/_next/static/lorahworld-precache.json";
const CACHE_PREFIX = "lorahworld-";
const BUILD = new URL(self.location.href).searchParams.get("build") || "unversioned";
/** The build's immutable assets. */
const STATIC_CACHE = `${CACHE_PREFIX}static-${BUILD}`;
/** The build's offline pages (HTML), its manifest and the generated extras. */
const PAGE_CACHE = `${CACHE_PREFIX}pages-${BUILD}`;
/** How many assets are downloaded at once while installing. */
const PRECACHE_CONCURRENCY = 12;
/** How long a navigation to a page kept offline waits on a slow network. */
const NAVIGATION_TIMEOUT_MS = 5000;

/** Put one immutable asset in the build's cache, from an older build's cache when it has it. */
async function precacheAsset(cache, url) {
  const kept = await caches.match(url, { ignoreSearch: true });
  if (kept) {
    await cache.put(url, kept);
    return;
  }
  const response = await fetch(url, { credentials: "same-origin" });
  if (!response.ok) {
    throw new Error(`Could not download '${url}' (${response.status}).`);
  }
  await cache.put(url, response);
}

/** Keep a page or generated file if it can be fetched; report whether it was. */
async function precacheOptional(cache, url) {
  try {
    const response = await fetch(url, { cache: "reload", credentials: "same-origin" });
    // A redirect would be replayed for the wrong visitor: only the page itself is kept
    if (!response.ok || response.redirected) {
      return false;
    }
    await cache.put(url, response);
    return true;
  } catch {
    return false;
  }
}

async function precache() {
  const manifestResponse = await fetch(MANIFEST_URL, { cache: "reload" });
  if (!manifestResponse.ok) {
    throw new Error(`No offline precache manifest (${manifestResponse.status}).`);
  }
  const manifest = await manifestResponse.clone().json();

  const staticCache = await caches.open(STATIC_CACHE);
  const queue = [...manifest.assets];
  const download = async () => {
    for (let url = queue.pop(); url !== undefined; url = queue.pop()) {
      await precacheAsset(staticCache, url);
    }
  };
  // Every asset, or the install fails and is retried on the next visit
  await Promise.all(Array.from({ length: PRECACHE_CONCURRENCY }, download));

  const pageCache = await caches.open(PAGE_CACHE);
  await pageCache.put(MANIFEST_URL, manifestResponse);
  const [fallbackKept] = await Promise.all([
    precacheOptional(pageCache, manifest.fallback_page),
    ...manifest.pages
      .filter((page) => page !== manifest.fallback_page)
      .map((page) => precacheOptional(pageCache, page)),
    ...manifest.extras.map((extra) => precacheOptional(pageCache, extra)),
  ]);
  if (!fallbackKept) {
    throw new Error(`Could not keep the offline page '${manifest.fallback_page}'.`);
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(precache());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // Older builds' caches: nothing uses them any more
      for (const name of await caches.keys()) {
        if (name.startsWith(CACHE_PREFIX) && name !== STATIC_CACHE && name !== PAGE_CACHE) {
          await caches.delete(name);
        }
      }
      // Pages already open (the visit that installed the worker) are served too
      await self.clients.claim();
    })(),
  );
});

/**
 * A kept response, as an answer to this very request. A response taken from
 * the cache remembers the URL it was downloaded from, and a Web Worker (or
 * module) started from it would take that for its own address — losing the
 * query and fragment it was requested with, where the bundler passes a
 * worker its bootstrap config. A copy made here has no URL of its own, so
 * the request's is used.
 */
function answerFromCache(cached) {
  return new Response(cached.body, {
    status: cached.status,
    statusText: cached.statusText,
    headers: cached.headers,
  });
}

/** Built assets never change under their name: the cache first, the network to fill it. */
async function fromCacheFirst(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) {
    return answerFromCache(cached);
  }
  const response = await fetch(request);
  if (response.ok) {
    await cache.put(request, response.clone());
  }
  return response;
}

/** Everything else on this origin: the network, or what was kept of it when there is none. */
async function fromNetworkFirst(request) {
  try {
    return await fetch(request);
  } catch (error) {
    const cached =
      (await caches.match(request, { cacheName: PAGE_CACHE })) ??
      (await caches.match(request, { cacheName: STATIC_CACHE }));
    if (cached) {
      return cached;
    }
    throw error;
  }
}

function fetchWithin(request, timeoutMs) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Navigation timed out.")), timeoutMs);
    fetch(request).then(
      (response) => {
        clearTimeout(timer);
        resolve(response);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

/**
 * A page: always the network's while it answers. With no connection, the
 * kept copy of a page that works offline — and for any other page, the
 * offline game.
 */
async function navigate(request) {
  const pageCache = await caches.open(PAGE_CACHE);
  const kept = await pageCache.match(request, { ignoreSearch: true });
  try {
    // Only a page that can be served from the device gives up on a slow network
    return await (kept ? fetchWithin(request, NAVIGATION_TIMEOUT_MS) : fetch(request));
  } catch (error) {
    if (kept) {
      return kept;
    }
    const manifestResponse = await pageCache.match(MANIFEST_URL);
    const manifest = manifestResponse ? await manifestResponse.json() : null;
    if (manifest && (await pageCache.match(manifest.fallback_page))) {
      return Response.redirect(manifest.fallback_page, 302);
    }
    throw error;
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") {
    return;
  }
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }
  if (request.mode === "navigate") {
    event.respondWith(navigate(request));
    return;
  }
  // The router's own requests (server component payloads) and the session's
  // are the network's alone: a failure is theirs to handle
  if (request.headers.has("RSC") || url.searchParams.has("_rsc") || url.pathname.startsWith("/auth/")) {
    return;
  }
  if (url.pathname.startsWith("/_next/static/")) {
    if (url.pathname === MANIFEST_URL) {
      return;
    }
    event.respondWith(fromCacheFirst(request));
    return;
  }
  event.respondWith(fromNetworkFirst(request));
});
