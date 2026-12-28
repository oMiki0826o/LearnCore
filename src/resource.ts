import { readBounded } from './bank-import.js';

const requests = new Map<string, Promise<string>>();

async function fetchText(path: string) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const control = new AbortController();
    const timer = setTimeout(() => control.abort(), 15000);
    try {
      const response = await fetch(path, { signal: control.signal });
      if (!attempt && response.status >= 500) {
        await response.body?.cancel();
        continue;
      }
      return await readBounded(response);
    } catch (error) {
      if (attempt || !(error instanceof TypeError) || !navigator.onLine) throw error;
    } finally {
      clearTimeout(timer);
    }
  }
  throw Error('讀取失敗');
}

// Only coalesce simultaneous reads. The worker owns the persistent cache.
export function readResource(path: string) {
  let pending = requests.get(path);
  if (!pending) {
    pending = fetchText(path).finally(() => requests.delete(path));
    requests.set(path, pending);
  }
  return pending;
}
