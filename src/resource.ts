import { readBounded } from './bank-import.js';

type RequestJob = { controller: AbortController; promise: Promise<string>; readers: number };
const requests = new Map<string, RequestJob>();
const queue: Array<() => void> = [];
let active = 0;
function schedule(path: string, signal: AbortSignal) {
  return new Promise<string>((resolve, reject) => {
    function start() {
      if (signal.aborted) {
        reject(new DOMException('Cancelled', 'AbortError'));
        queue.shift()?.();
        return;
      }
      active++;
      fetchText(path, signal)
        .then(resolve, reject)
        .finally(() => {
          active--;
          queue.shift()?.();
        });
    }
    if (active < 6) start();
    else queue.push(start);
  });
}

async function fetchText(path: string, signal: AbortSignal) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const control = new AbortController();
    const cancel = () => control.abort();
    signal.addEventListener('abort', cancel, { once: true });
    if (signal.aborted) cancel();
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
      signal.removeEventListener('abort', cancel);
      clearTimeout(timer);
    }
  }
  throw Error('讀取失敗');
}

// Only coalesce simultaneous reads. The worker owns the persistent cache.
export function readResource(path: string, signal?: AbortSignal): Promise<string> {
  if (signal?.aborted) return Promise.reject(new DOMException('Cancelled', 'AbortError'));
  let pending = requests.get(path);
  if (!pending) {
    const controller = new AbortController();
    const promise = schedule(path, controller.signal).finally(() => {
      if (requests.get(path)?.controller === controller) requests.delete(path);
    });
    pending = { controller, promise, readers: 0 };
    requests.set(path, pending);
  }
  const job = pending;
  job.readers++;
  if (!signal) return job.promise;
  return new Promise((resolve, reject) => {
    const cancel = () => {
      if (--job.readers === 0) {
        if (requests.get(path) === job) requests.delete(path);
        job.controller.abort();
      }
      reject(new DOMException('Cancelled', 'AbortError'));
    };
    signal.addEventListener('abort', cancel, { once: true });
    job.promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', cancel));
  });
}
