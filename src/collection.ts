import { parseImport, readBounded } from './bank-import.js';
import type { Pack } from './core.js';

type Entry = {
  families?: string[];
  id: string;
  file: string;
  version: string;
  count: number;
  subjects: Pack['subjects'];
  primary?: boolean;
};
const cache = new Map<string, Promise<Pack>>();
let entries: Entry[] = [];
export const bundled = (id: string) => entries.some((e) => e.id === id);
async function load(entry: Entry) {
  let promise = cache.get(entry.id);
  if (!promise) {
    promise = (async () => {
      const response = await fetch('./packs/' + entry.file);
      if (!response.ok) throw Error(entry.file);
      const pack = parseImport(await readBounded(response), true);
      if (pack.id !== entry.id || pack.version !== entry.version || pack.questions.length !== entry.count)
        throw Error(entry.file);
      return pack;
    })();
    cache.set(entry.id, promise);
    promise.catch(() => cache.delete(entry.id));
  }
  return promise;
}
export async function loadDefault() {
  const response = await fetch('./packs/registry.json');
  if (!response.ok) throw Error('registry.json');
  const data: unknown = await response.json();
  if (!Array.isArray(data)) throw Error('registry.json');
  entries = data.filter(
    (e) =>
      e &&
      typeof e.id === 'string' &&
      typeof e.file === 'string' &&
      /^[a-zA-Z0-9_-]+\.json$/.test(e.file) &&
      Array.isArray(e.subjects),
  );
  entries.sort((a, b) => Number(!!b.primary) - Number(!!a.primary));
  for (const entry of entries) {
    try {
      return await load(entry);
    } catch (error) {
      console.warn(entry.id, error);
    }
  }
  throw Error('沒有可用的題庫');
}
export async function collection(accept: (entry: Entry) => boolean = () => true) {
  const results = await Promise.allSettled(entries.filter(accept).map(load));
  return results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
}

export function bundledSubjects() {
  return entries.flatMap((e) => e.subjects);
}
export function bundledFamilies() {
  return entries.flatMap((e) => e.families ?? []);
}
