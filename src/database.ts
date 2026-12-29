// A blocked open request cannot be cancelled. Abort any late upgrade and close
// any connection delivered after the caller has already been told to retry.
export function openDatabase(
  name: string,
  version: number,
  stores: string[],
  upgrade?: (tx: IDBTransaction) => void,
) {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(name, version);
    let abandoned = false;
    const fail = (reason: unknown) => {
      abandoned = true;
      clearTimeout(timer);
      reject(reason);
    };
    const timer = setTimeout(
      () => fail(Error('開啟本機資料庫逾時，請關閉其他分頁並重試。')),
      15000,
    );
    request.onblocked = () => fail(Error('資料庫升級受阻，請關閉其他 LearnCore 分頁後重新開啟。'));
    request.onerror = () => fail(request.error);
    request.onupgradeneeded = () => {
      const tx = request.transaction!;
      if (abandoned) return tx.abort();
      for (const store of stores)
        if (!request.result.objectStoreNames.contains(store))
          request.result.createObjectStore(store, { keyPath: 'id' });
      upgrade?.(tx);
    };
    request.onsuccess = () => {
      clearTimeout(timer);
      const db = request.result;
      if (abandoned) return db.close();
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}
