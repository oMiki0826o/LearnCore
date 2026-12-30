const PREFIX = 'learncore:' + self.registration.scope + ':';
const NAME = PREFIX + CACHE;
const contentName = 'learncore-content:' + self.registration.scope;
const absolute = (path) => new URL(path, self.registration.scope).href;
const paths = new Map(ASSETS.map((path) => [absolute(path), path]));
const isMathAsset = (path) =>
  path === './vendor/tex-svg.js' || path.startsWith('./vendor/mathlive/');
const mathAssets = ASSETS.filter(isMathAsset);
const shell = ASSETS.filter(
  (path) =>
    !isMathAsset(path) &&
    (path === './packs/index.json' ||
      (!path.startsWith('./packs/') &&
        !path.startsWith('./vendor/pdfjs/') &&
        !path.endsWith('.md'))),
);
const request = (path) =>
  new Request(absolute(path), { cache: 'reload', integrity: INTEGRITY[path] });
async function matchesIntegrity(path, bytes) {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return 'sha256-' + btoa(String.fromCharCode(...new Uint8Array(digest))) === INTEGRITY[path];
}
const key = (path) => absolute(path) + '?hash=' + encodeURIComponent(INTEGRITY[path]);

// A failed legacy copy must reject installation before the old worker is retired.
async function migrateDownloads(content) {
  for (const name of await caches.keys()) {
    if (!name.startsWith(PREFIX) || name === NAME) continue;
    const old = await caches.open(name);
    // Preserve matching downloads during migration from the all-in-one cache.
    for (const req of await old.keys()) {
      const path = paths.get(req.url);
      if (!path || shell.includes(path) || (!path.startsWith('./packs/') && !isMathAsset(path)))
        continue;
      if (await content.match(key(path))) continue;
      const response = await old.match(req);
      if (!response) continue;
      if (await matchesIntegrity(path, await response.clone().arrayBuffer()))
        await content.put(key(path), response);
    }
  }
}
function withReleaseLock(mode, work) {
  return self.navigator.locks?.request
    ? self.navigator.locks.request(PREFIX + 'offline-release', { mode }, work)
    : work();
}
self.addEventListener('install', (event) =>
  event.waitUntil(
    withReleaseLock('exclusive', async () => {
      const existing = await caches.has(NAME);
      const cache = await caches.open(NAME);
      try {
        await cache.addAll(shell.map(request));
        // Do not replace the active shell until previously selected packs are ready.
        const content = await caches.open(contentName);
        await migrateDownloads(content);
        for (const path of ASSETS.filter(
          (p) => p.endsWith('/manifest.json') && p.startsWith('./packs/content/'),
        )) {
          if (await content.match(absolute(path))) await download(path);
        }
      } catch (error) {
        if (!existing) await caches.delete(NAME);
        throw error;
      }
    }),
  ),
);

self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      const content = await caches.open(contentName);
      for (const name of await caches.keys()) {
        if (name.startsWith(PREFIX) && name !== NAME) await caches.delete(name);
      }
      // Keep the active release usable while the replacement is only waiting.
      // This scope owns hashed resources and unversioned offline manifest markers.
      for (const req of await content.keys()) {
        const url = new URL(req.url);
        if (!url.href.startsWith(self.registration.scope)) continue;
        const hashed = url.search.startsWith('?hash=');
        url.search = '';
        const path = paths.get(url.href);
        const retiredMarker =
          !path &&
          url.href.startsWith(absolute('./packs/content/')) &&
          url.href.endsWith('/manifest.json') &&
          req.url === url.href;
        if (retiredMarker || (hashed && (!path || key(path) !== req.url)))
          await content.delete(req);
      }
      oldPaths = undefined;
      await self.clients.claim();
    })(),
  ),
);

// During the transition from complete packs, reuse only an integrity-matched
// local copy. Never fetch the old full pack just to serve a single resource.
let oldPaths;
async function legacyResource(content, path) {
  if (!path.startsWith('./packs/content/') || path.endsWith('/manifest.json')) return;
  const [, , , id, file] = path.split('/');
  if (!oldPaths) {
    oldPaths = (async () => {
      const cache = await caches.open(NAME);
      const entries = await (await cache.match(absolute('./packs/index.json'))).json();
      const old = new Map();
      for (const entry of entries) {
        const url = key('./packs/' + entry.file);
        if (await content.match(url)) old.set(entry.id, url);
      }
      return old;
    })();
  }
  const url = (await oldPaths).get(id);
  if (!url) return;
  const previous = await content.match(url);
  if (!previous) return;
  const pack = await previous.json();
  let body;
  if (file.startsWith('solution-')) {
    const q = pack.questions.find((item) => 'solution-' + item.id + '.json' === file);
    if (!q) return;
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(q.solution));
    body = solutionRecord(
      pack,
      q,
      PROOF,
      Array.from(new Uint8Array(hash), (v) => v.toString(16).padStart(2, '0')).join(''),
    );
  } else {
    const item = pack.questions.find((q) => 'question-' + q.id + '.json' === file);
    if (!item) return;
    const { solution, ...question } = item;
    body = { id: pack.id, version: pack.version, question };
  }
  const bytes = new TextEncoder().encode(JSON.stringify(body));
  if (await matchesIntegrity(path, bytes))
    return new Response(bytes, { headers: { 'Content-Type': 'application/json' } });
}
const pending = new Map();
const removing = new Set();
async function serve(path, persist = false, size) {
  const cached = await (await caches.open(NAME)).match(absolute(path));
  if (cached) return cached;
  const content = await caches.open(contentName);
  if ([...removing].some((matches) => matches(path))) return fetch(request(path));
  if (!pending.has(path)) {
    pending.set(
      path,
      (async () => {
        // Verify just the requested resource. Share verification and repair across readers.
        const hit = await content.match(key(path));
        if (hit) {
          const bytes = hit.ok
            ? await hit
                .clone()
                .arrayBuffer()
                .catch(() => null)
            : null;
          if (bytes && (await matchesIntegrity(path, bytes))) return { response: hit };
          await content.delete(key(path));
        }
        const response = (await legacyResource(content, path)) ?? (await fetch(request(path)));
        if (!response.ok) throw Error(path);
        if (size !== undefined && (await response.clone().arrayBuffer()).byteLength !== size)
          throw Error(path);
        let storageError;
        try {
          await content.put(key(path), response.clone());
        } catch (error) {
          storageError = error;
        }
        return { response, storageError };
      })().finally(() => pending.delete(path)),
    );
  }
  const { response, storageError } = await pending.get(path);
  if (persist && storageError) throw storageError;
  return response.clone();
}
async function download(path, port) {
  if (!paths.has(absolute(path))) throw Error('missing');
  const manifest = await serve(path, true);
  const data = await manifest.clone().json();
  // A user-selected offline pack includes the shared math engine and input fonts.
  for (const asset of mathAssets) data.files.push({ path: asset, integrity: INTEGRITY[asset] });
  let done = 0;
  port?.postMessage({ done, total: data.files.length });
  for (let i = 0; i < data.files.length; i += 3) {
    const batch = await Promise.allSettled(
      data.files.slice(i, i + 3).map(async (file) => {
        if (!INTEGRITY[file.path] || INTEGRITY[file.path] !== file.integrity)
          throw Error(file.path);
        await serve(file.path, true, file.size);
        port?.postMessage({ done: ++done, total: data.files.length });
      }),
    );
    const failure = batch.find((result) => result.status === 'rejected');
    if (failure) throw failure.reason;
  }
  const content = await caches.open(contentName);
  await content.put(absolute(path), manifest);
}
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const path =
    event.request.mode === 'navigate' && url.origin + url.pathname === self.registration.scope
      ? './index.html'
      : paths.get(url.href);
  if (path) event.respondWith(serve(path));
});
const busy = new Map();
async function manageBank(id, type, port) {
  const shellCache = await caches.open(NAME);
  const registry = await (await shellCache.match(absolute('./packs/index.json'))).json();
  const entry = registry.find((item) => item.id === id);
  if (!entry) throw Error('Unknown bank');
  const base = './packs/content/' + id + '/';
  const images = './packs/assets/' + id + '/';
  const manifest = base + 'manifest.json';
  const legacy = './packs/' + entry.file;
  const content = await caches.open(contentName);
  if (type === 'download') await download(manifest, port);

  const belongs = (path) => path === legacy || path.startsWith(base) || path.startsWith(images);
  const owns = (url) => {
    const clean = url.split('?')[0];
    return (
      clean === absolute(legacy) ||
      clean.startsWith(absolute(base)) ||
      clean.startsWith(absolute(images))
    );
  };
  if (type === 'remove') {
    removing.add(belongs);
    try {
      await Promise.allSettled(
        [...pending].filter(([p]) => belongs(p)).map(([, promise]) => promise),
      );
      for (const req of await content.keys()) if (owns(req.url)) await content.delete(req);
      oldPaths = undefined;
    } finally {
      removing.delete(belongs);
    }
  }
  const keys = new Set((await content.keys()).map((req) => req.url));
  const hasStored = [...keys].some(owns);
  let mathBytes = 0,
    mathStored = 0;
  let bytes = 0,
    total = 0,
    ready = 0;
  const missing = { papers: 0, solutions: 0, images: 0, knowledge: 0 };
  ASSETS.forEach((path, i) => {
    if (isMathAsset(path)) {
      mathBytes += SIZES[i];
      if (keys.has(key(path))) mathStored += SIZES[i];
      return;
    }
    if (path === manifest || !(path.startsWith(base) || path.startsWith(images))) return;
    total++;
    if (keys.has(key(path))) {
      ready++;
      bytes += SIZES[i];
    } else if (path.startsWith(images)) missing.images++;
    else if (path.startsWith(base + 'solution-')) missing.solutions++;
    else if (path.startsWith(base + 'knowledge-')) missing.knowledge++;
    else missing.papers++;
  });
  port.postMessage({
    state: true,
    mathBytes,
    mathStored,
    mathReady: mathAssets.every((path) => keys.has(key(path))),
    ready,
    total,
    bytes,
    missing,
    hasStored,
    pinned: keys.has(absolute(manifest)),
    legacy: keys.has(key(legacy)),
  });
}
self.addEventListener('message', (event) => {
  if (event.data === 'ACTIVATE_UPDATE')
    return event.waitUntil(
      (async () => {
        // The waiting worker has no controlled clients yet. Include windows on the old shell.
        const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        if (
          windows.some(
            (client) =>
              client.id !== event.source?.id && client.url.startsWith(self.registration.scope),
          )
        ) {
          event.ports[0]?.postMessage('other-window');
          return;
        }
        await self.skipWaiting();
      })(),
    );
  const type = event.data?.type;
  if (!['download', 'status', 'remove'].includes(type) || !event.ports[0]) return;
  const { id } = event.data;
  const port = event.ports[0];
  event.waitUntil(
    (async () => {
      // A returning view joins the live transfer, including after switching tabs.
      const active = busy.get(id);
      if (active) {
        if (type === 'remove' || active.type !== 'download')
          return port.postMessage({ busy: true });
        active.ports.add(port);
        port.postMessage(active.latest);
        return;
      }
      if (type === 'status') {
        try {
          await manageBank(id, type, port);
        } catch {
          port.postMessage({ error: true });
        }
        return;
      }
      const job = { type, ports: new Set([port]), latest: { done: 0, total: 0 } };
      busy.set(id, job);
      const notify = {
        postMessage(data) {
          job.latest = data;
          for (const client of job.ports) client.postMessage(data);
        },
      };
      try {
        await withReleaseLock('shared', async () => {
          if (self.registration.installing || self.registration.waiting) {
            notify.postMessage({ updating: true });
            return;
          }
          await manageBank(id, type, notify);
        });
      } catch (error) {
        notify.postMessage({ error: true, quota: error?.name === 'QuotaExceededError' });
      } finally {
        busy.delete(id);
      }
    })(),
  );
});
