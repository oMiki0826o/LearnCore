import type { Pack } from './core.js';
import { parseImport, validateReplacement } from './bank-import.js';
const NAME = 'learncore-bank-library-v1';

function database() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(NAME, 2);
    req.onupgradeneeded = () => {
      for (const name of ['packs', 'previous']) {
        if (!req.result.objectStoreNames.contains(name))
          req.result.createObjectStore(name, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => {
      req.result.onversionchange = () => req.result.close();
      resolve(req.result);
    };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(Error('題庫資料庫被其他分頁占用'));
  });
}
type Stores = { active: IDBObjectStore; previous: IDBObjectStore };
async function transact<T>(
  mode: IDBTransactionMode,
  work: (stores: Stores, finish: (value: T) => void, fail: (error: unknown) => void) => void,
): Promise<T> {
  const db = await database();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(['packs', 'previous'], mode);
      let value: T, err: unknown;
      tx.oncomplete = () => resolve(value);
      tx.onabort = () => reject(err ?? tx.error ?? Error('題庫儲存失敗'));
      const fail = (e: unknown) => {
        err = e;
        tx.abort();
      };
      try {
        work(
          { active: tx.objectStore('packs'), previous: tx.objectStore('previous') },
          (v) => {
            value = v;
          },
          fail,
        );
      } catch (e) {
        fail(e);
      }
    });
  } finally {
    db.close();
  }
}
function validate(value: unknown) {
  return parseImport(JSON.stringify(value));
}
export async function listBanks(): Promise<Pack[]> {
  return transact('readonly', ({ active }, done) => {
    const r = active.getAll();
    r.onsuccess = () =>
      done(
        r.result.flatMap((item) => {
          try {
            return [validate(item)];
          } catch {
            console.warn('Skipping invalid bank', item?.id);
            return [];
          }
        }),
      );
  });
}
export async function rollbackIds(): Promise<IDBValidKey[]> {
  return transact('readonly', ({ previous }, done) => {
    const r = previous.getAllKeys();
    r.onsuccess = () => done(r.result);
  });
}
export async function putBank(p: Pack): Promise<void> {
  const next = validate(p);
  return transact('readwrite', ({ active, previous }, done, fail) => {
    const r = active.get(next.id);
    r.onsuccess = () => {
      try {
        const old = r.result === undefined ? undefined : validate(r.result);
        validateReplacement(next, old);
        if (old?.version === next.version) return done(undefined);
        if (old) previous.put(old);
        active.put(next);
        done(undefined);
      } catch (e) {
        fail(e);
      }
    };
  });
}
export async function rollbackBank(id: string): Promise<Pack> {
  return transact('readwrite', ({ active, previous }, done, fail) => {
    const r = previous.get(id);
    r.onsuccess = () => {
      try {
        const restored = validate(r.result);
        if (restored.id !== id) throw Error('題庫 ID 不相符');
        active.put(restored);
        previous.delete(id);
        done(restored);
      } catch (e) {
        fail(e);
      }
    };
  });
}
export async function deleteBank(id: string): Promise<void> {
  return transact('readwrite', ({ active, previous }, done) => {
    active.delete(id);
    previous.delete(id);
    done(undefined);
  });
}
