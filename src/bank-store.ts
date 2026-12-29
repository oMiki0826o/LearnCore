import { sameData } from './same-data.js';
import { compactIndex, expandIndex } from './pack-index.js';
import { openDatabase } from './database.js';
import type { Pack } from './core.js';
import { validateStoredPack, validateReplacement } from './bank-import.js';
const NAME = 'learncore-bank-library-v1';

function database() {
  return openDatabase(NAME, 3, ['packs', 'previous', 'catalog']);
}
type Stores = { active: IDBObjectStore; previous: IDBObjectStore };
async function transact<T>(
  mode: IDBTransactionMode,
  work: (stores: Stores, finish: (value: T) => void, fail: (error: unknown) => void) => void,
): Promise<T> {
  const db = await database();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(['packs', 'previous', 'catalog'], mode);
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
  return validateStoredPack(value);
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
async function discardCatalog() {
  try {
    await transact<void>('readwrite', ({ active }, done) => {
      catalog(active).clear();
      done(undefined);
    });
  } finally {
    invalidate();
  }
}
export async function getBank(id: string): Promise<Pack | undefined> {
  const raw = await transact<unknown>('readonly', ({ active }, done) => {
    const request = active.get(id);
    request.onsuccess = () => done(request.result);
  });
  if (raw === undefined) return undefined;
  try {
    return validate(raw);
  } catch (error) {
    await discardCatalog();
    throw error;
  }
}
export async function listBanks(): Promise<Pack[]> {
  return (await bankListState()).banks;
}

export function bankListState(): Promise<BankList> {
  if (!changes) return readBanks();
  if (!cached) {
    const request = readBanks();
    cached = request;
    request.catch(() => {
      if (cached === request) cached = undefined;
    });
  }
  return cached;
}

// Derived data only. Keep the original pack untouched for backup and rollback.
function catalog(store: IDBObjectStore) {
  return store.transaction.objectStore('catalog');
}
function putSummary(store: IDBObjectStore, bank: Pack) {
  catalog(store).put({
    id: [store.name, bank.id],
    version: bank.version,
    subjects: bank.subjects,
    count: bank.questions.length,
    ...compactIndex(bank.questions),
  });
}
function removeSummary(store: IDBObjectStore, id: IDBValidKey) {
  catalog(store).delete([store.name, id]);
}
function savePack(store: IDBObjectStore, bank: Pack, insert = false) {
  if (insert) store.add(bank);
  else store.put(bank);
  putSummary(store, bank);
}
async function readBanks(store: keyof Stores = 'active', populate = true): Promise<BankList> {
  try {
    return await transact<BankList>(populate ? 'readwrite' : 'readonly', (stores, done, fail) => {
      const source = stores[store];
      const cursor = source.openKeyCursor();
      const banks: Pack[] = [],
        invalid: IDBValidKey[] = [];
      cursor.onsuccess = () => {
        const entry = cursor.result;
        if (!entry) return done({ banks, invalid });
        const id = entry.primaryKey;
        const index = catalog(source).get([source.name, id]);
        index.onsuccess = () => {
          try {
            if (
              index.result &&
              typeof id === 'string' &&
              typeof index.result.version === 'string'
            ) {
              const questions = expandIndex(index.result) as Pack['questions'];
              banks.push({
                schemaVersion: 1,
                id,
                version: index.result.version,
                subjects: index.result.subjects,
                questions,
              });
              return entry.continue();
            }
          } catch {
            /* Rebuild a damaged derived index from its source. */
          }
          // Pre-v3 stores lack summaries. Migrate one item at a time, never a getAll of bodies.
          const raw = source.get(id);
          raw.onsuccess = () => {
            let bank: Pack;
            try {
              bank = validate(raw.result);
            } catch {
              invalid.push(id);
              entry.continue();
              return;
            }
            try {
              if (populate) putSummary(source, bank);
              const { subjects, version, questions } = bank;
              banks.push({
                schemaVersion: 1,
                id: bank.id,
                subjects,
                version,
                questions: questions.map(
                  ({ id, revision, subject, topics, source, contentMode, solutionStatus }) => ({
                    id,
                    revision,
                    subject,
                    topics,
                    source,
                    contentMode,
                    solutionStatus,
                  }),
                ) as Pack['questions'],
              });
              entry.continue();
            } catch (error) {
              fail(error);
            }
          };
        };
      };
    });
  } catch (error) {
    if (populate && error instanceof DOMException && error.name === 'QuotaExceededError')
      return readBanks(store, false);
    throw error;
  }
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
                removeSummary(stores[store], id);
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
                      savePack(stores.active, old.result, true);
                      stores.previous.delete(id);
                      removeSummary(stores.previous, id);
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
  const next = validate(
    typeof structuredClone === 'function' ? structuredClone(p) : JSON.parse(JSON.stringify(p)),
  );
  return transact<void>('readwrite', ({ active, previous }, done, fail) => {
    // Check both IDs in the same transaction as the write. Neither tab may
    // silently convert an approved new install into an update or vice versa.
    const conflict = alternate && alternate !== next.id ? active.getKey(alternate) : undefined;
    const r = active.get(next.id);
    r.onsuccess = () => {
      try {
        const old = r.result === undefined ? undefined : validate(r.result);
        if (conflict?.result !== undefined || !sameData(old, expected))
          throw Error('題庫已變更，請重新匯入。');
        validateReplacement(next, old);
        if (old?.version === next.version) return done(undefined);
        if (old) savePack(previous, old);
        savePack(active, next);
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
export async function rollbackBank(id: string, onlyIfMissing = false): Promise<Pack> {
  return transact<Pack>('readwrite', ({ active, previous }, done, fail) => {
    const r = previous.get(id);
    r.onsuccess = () => {
      try {
        const restored = validate(r.result);
        if (restored.id !== id) throw Error('題庫 ID 不相符');
        savePack(active, restored, onlyIfMissing);
        previous.delete(id);
        removeSummary(previous, id);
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
    removeSummary(active, id);
    previous.delete(id);
    removeSummary(previous, id);
    done(undefined);
  }).then((result) => {
    invalidate();
    return result;
  });
}

// Only ever insert new IDs. An intervening install aborts the entire batch.
export async function restoreBanks(packs: Pack[], old: Pack[] = []) {
  if (!packs.length) return;
  await transact<void>('readwrite', ({ active, previous }, done) => {
    for (const pack of packs) savePack(active, pack, true);
    const added = new Set(packs.map((pack) => pack.id));
    for (const pack of old) if (added.has(pack.id)) savePack(previous, pack, true);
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
    await discardCatalog();
    throw Error('有自訂題庫或舊版本無法讀取。為避免遺漏資料，已停止備份或還原。請到題庫管理檢查。');
  }
}
export async function replaceBanks(banks: Pack[], old: Pack[]) {
  await transact<void>('readwrite', ({ active, previous }, done) => {
    catalog(active).clear();
    active.clear();
    previous.clear();
    for (const bank of banks) savePack(active, bank, true);
    for (const bank of old) savePack(previous, bank, true);
    done(undefined);
  });
  invalidate();
}
