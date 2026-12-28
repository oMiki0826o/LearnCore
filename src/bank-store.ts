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
let cached:Promise<Pack[]> | undefined;
const changes=typeof BroadcastChannel==='function' ? new BroadcastChannel('learncore-bank-changes') : null;
if(changes) changes.onmessage=()=>{cached=undefined;};
function invalidate(){
  cached=undefined;
  changes?.postMessage('refresh');
}
export function getBank(id:string):Promise<Pack|undefined> {
  return transact('readonly',({active},done,fail)=>{
    const request=active.get(id);
    request.onsuccess=()=>{
      try { done(request.result===undefined ? undefined : validate(request.result)); }
      catch(error){ fail(error); }
    };
  });
}
export function listBanks(): Promise<Pack[]> {
  if(!cached) cached=readBanks().catch(error=>{cached=undefined;throw error;});
  return cached;
}
async function readBanks(): Promise<Pack[]> {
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
  return transact<void>('readwrite', ({ active, previous }, done, fail) => {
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
  }).then(result=>{invalidate();return result;});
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
  }).then(result=>{invalidate();return result;});
}
export async function deleteBank(id: string): Promise<void> {
  return transact<void>('readwrite', ({ active, previous }, done) => {
    active.delete(id);
    previous.delete(id);
    done(undefined);
  }).then(result=>{invalidate();return result;});
}

// Only ever insert new IDs. An intervening install aborts the entire batch.
export async function restoreBanks(packs:Pack[]) {
  if(!packs.length) return;
  await transact<void>('readwrite',({active},done)=>{
    for(const pack of packs) active.add(pack);
    done(undefined);
  });
  invalidate();
}

// Backups must fail closed if a stored pack cannot be read. The normal list
// intentionally hides invalid entries and cannot safely be used for replacement.
export async function bankSnapshot() {
  const rows = await transact<{banks:unknown[]; previous:unknown[]}>('readonly', ({active,previous},done)=>{
    const a=active.getAll(), b=previous.getAll();
    b.onsuccess=()=>done({banks:a.result,previous:b.result});
  });
  return {banks:rows.banks.map(validate),previous:rows.previous.map(validate)};
}
export async function replaceBanks(banks:Pack[], old:Pack[]) {
  await transact<void>('readwrite',({active,previous},done)=>{
    active.clear();
    previous.clear();
    for(const bank of banks) active.add(bank);
    for(const bank of old) previous.add(bank);
    done(undefined);
  });
  invalidate();
}
