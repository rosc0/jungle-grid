/*
 * Keeps a copy of the whole app, sounds included, so it works without a connection.
 * The build fills in the two values below. See plugin.ts.
 */
const VERSION = '__VERSION__';
const FILES = ['__FILES__'];

// Every project on the same github.io account shares one cache store, so only touch our own.
const PREFIX = 'jungle-grid-';
const CACHE = PREFIX + VERSION;
/** How long to wait for a newer page before opening the saved one. */
const PATIENCE_MS = 3000;

self.addEventListener('install', (event) => {
  const save = async () => {
    const cache = await caches.open(CACHE);
    // "reload" skips the browser's own cache, which could hold files from an older version.
    await cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })));
    await self.skipWaiting();
  };
  event.waitUntil(save());
});

self.addEventListener('activate', (event) => {
  const tidy = async () => {
    const names = await caches.keys();
    const old = names.filter((name) => name.startsWith(PREFIX) && name !== CACHE);
    await Promise.all(old.map((name) => caches.delete(name)));
    await self.clients.claim();
  };
  event.waitUntil(tidy());
});

const fromCache = async (request) => (await caches.open(CACHE)).match(request);

/** The newest page if the connection is good, otherwise the saved one. */
const openPage = async (request) => {
  const fresh = fetch(request);
  // Handled below. This stops a late failure from being reported as an error.
  fresh.catch(() => {});
  const tooSlow = new Promise((_, reject) => setTimeout(reject, PATIENCE_MS));
  try {
    return await Promise.race([fresh, tooSlow]);
  } catch {
    return (await fromCache('./')) ?? fresh;
  }
};

const openFile = async (request) => (await fromCache(request)) ?? fetch(request);

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(request.mode === 'navigate' ? openPage(request) : openFile(request));
});
