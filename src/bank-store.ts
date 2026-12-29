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
type BankList = { banks: Pack[]; invalid: IDBValidKey[] };
let cached: Promise<BankList> | undefined;
const changes =
  typeof BroadcastChannel === 'function' ? new BroadcastChannel('learncore-bank-changes') : null;
if (changes)
  changes.onmessage = () => {
    cached = undefined;
  };
function invalidate() {
  cached = undefined;
  changes?.postMessage('refresh');
}
export function getBank(id: string): Promise<Pack | undefined> {
  return transact('readonly', ({ active }, done, fail) => {
    const request = active.get(id);
    request.onsuccess = () => {
      try {
        done(request.result === undefined ? undefined : validate(request.result));
      } catch (error) {
        fail(error);
      }
    };
  });
}
export async function listBanks(): Promise<Pack[]> {
  return (await bankListState()).banks;
}

export function bankListState(): Promise<BankList> {
  if (!cached) {
    const request = readBanks();
    cached = request;
    request.catch(() => {
      if (cached === request) cached = undefined;
    });
  }
  return cached;
}

async function readBanks(store: keyof Stores = 'active'): Promise<BankList> {
  return transact('readonly', (stores, done) => {
    const request = stores[store].getAll();
    request.onsuccess = () => {
      const banks: Pack[] = [];
      const invalid: IDBValidKey[] = [];
      for (const item of request.result) {
        try {
          banks.push(validate(item));
        } catch {
          invalid.push(item.id);
        }
      }
      done({ banks, invalid });
    };
  });
}

// Read a fresh copy so invalid records never have to stay in the catalogue cache.
export async function recoveryFile(id: IDBValidKey, store: keyof Stores) {
  const raw = await transact<unknown>('readonly', (stores, done) => {
    const request = stores[store].get(id);
    request.onsuccess = () => done(request.result);
  });
  if (raw === undefined) throw Error('找不到原始資料，請重新開啟題庫管理。');
  const saved = JSON.stringify(raw);
  return {
    file: new Blob([saved], { type: 'application/json' }),
    async remove() {
      await transact<void>('readwrite', (stores, done, fail) => {
        const request = stores[store].get(id);
        request.onsuccess = () => {
          try {
            if (JSON.stringify(request.result) === saved) {
              try {
                validate(request.result);
              } catch {
                stores[store].delete(id);
                if (store === 'active') {
                  const old = stores.previous.get(id);
                  old.onsuccess = () => {
                    if (old.result === undefined) return done(undefined);
                    // A damaged previous version remains available for separate recovery.
                    try {
                      validate(old.result);
                    } catch {
                      return done(undefined);
                    }
                    try {
                      stores.active.add(old.result);
                      stores.previous.delete(id);
                      done(undefined);
                    } catch (error) {
                      fail(error);
                    }
                  };
                  return;
                }
                return done(undefined);
              }
            }
            fail(Error('題庫已變更，請重新開啟題庫管理。'));
          } catch (error) {
            fail(error);
          }
        };
      });
      invalidate();
    },
  };
}
export async function rollbackState() {
  const { banks, invalid } = await readBanks('previous');
  return { ids: banks.map((bank) => bank.id), invalid };
}
export async function putBank(
  p: Pack,
  expected: Pack | undefined,
  alternate?: string,
): Promise<void> {
  const next = validate(p);
  return transact<void>('readwrite', ({ active, previous }, done, fail) => {
    // Check both IDs in the same transaction as the write. Neither tab may
    // silently convert an approved new install into an update or vice versa.
    const conflict = alternate && alternate !== next.id ? active.getKey(alternate) : undefined;
    const r = active.get(next.id);
    r.onsuccess = () => {
      try {
        const old = r.result === undefined ? undefined : validate(r.result);
        if (conflict?.result !== undefined || JSON.stringify(old) !== JSON.stringify(expected))
          throw Error('題庫已變更，請重新匯入。');
        validateReplacement(next, old);
        if (old?.version === next.version) return done(undefined);
        if (old) previous.put(old);
        active.put(next);
        done(undefined);
      } catch (e) {
        fail(e);
      }
    };
  }).then((result) => {
    invalidate();
    return result;
  });
}
export async function rollbackBank(id: string): Promise<Pack> {
  return transact<Pack>('readwrite', ({ active, previous }, done, fail) => {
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
  }).then((result) => {
    invalidate();
    return result;
  });
}
export async function deleteBank(id: string): Promise<void> {
  return transact<void>('readwrite', ({ active, previous }, done) => {
    active.delete(id);
    previous.delete(id);
    done(undefined);
  }).then((result) => {
    invalidate();
    return result;
  });
}

// Only ever insert new IDs. An intervening install aborts the entire batch.
export async function restoreBanks(packs: Pack[]) {
  if (!packs.length) return;
  await transact<void>('readwrite', ({ active }, done) => {
    for (const pack of packs) active.add(pack);
    done(undefined);
  });
  invalidate();
}

// Backups must fail closed if a stored pack cannot be read. The normal list
// intentionally hides invalid entries and cannot safely be used for replacement.
export async function bankSnapshot() {
  const rows = await transact<{ banks: unknown[]; previous: unknown[] }>(
    'readonly',
    ({ active, previous }, done) => {
      const a = active.getAll(),
        b = previous.getAll();
      b.onsuccess = () => done({ banks: a.result, previous: b.result });
    },
  );
  try {
    const banks = rows.banks.map(validate);
    const previous = rows.previous.map(validate);
    const activeIds = new Set(banks.map((bank) => bank.id));
    if (previous.some((bank) => !activeIds.has(bank.id))) throw Error('舊版題庫缺少對應版本');
    return { banks, previous };
  } catch {
    throw Error('有自訂題庫或舊版本無法讀取。為避免遺漏資料，已停止備份或還原。請到題庫管理檢查。');
  }
}
export async function replaceBanks(banks: Pack[], old: Pack[]) {
  await transact<void>('readwrite', ({ active, previous }, done) => {
    active.clear();
    previous.clear();
    for (const bank of banks) active.add(bank);
    for (const bank of old) previous.add(bank);
    done(undefined);
  });
  invalidate();
}
