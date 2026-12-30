import { openDatabase } from './database.js';
import { recordReview, type Review } from './adaptive.js';
export type EventRow = {
  id: string;
  bank: string;
  question: string;
  revision: number;
  ok: boolean;
  at: number;
  credit: number;
};
export function validEvent(row: EventRow) {
  return (
    row &&
    [row.id, row.bank, row.question].every(
      (s) => typeof s === 'string' && s.length > 0 && s.length <= 512,
    ) &&
    Number.isSafeInteger(row.revision) &&
    row.revision > 0 &&
    typeof row.ok === 'boolean' &&
    Number.isSafeInteger(row.at) &&
    row.at > 0 &&
    row.at < 8.64e15 &&
    Number.isFinite(row.credit) &&
    row.credit >= 0 &&
    row.credit <= 1 &&
    row.ok === (row.credit === 1)
  );
}

export function validReview(row: Review) {
  return (
    !!row &&
    [row.attempts, row.correct, row.streak].every(Number.isSafeInteger) &&
    [row.lastAt, row.dueAt].every(Number.isFinite) &&
    row.attempts >= 1 &&
    row.streak >= 0 &&
    row.streak <= row.correct &&
    row.correct <= row.attempts
  );
}
type Progress = { id: string; ok: boolean; credit?: number; review: Review; baseline?: Review };
export const identity = (bank: string, question: string) => JSON.stringify([bank, question]);
export const progress = new Map<string, Progress>();
export function warning(message: string, retry?: () => void) {
  document.getElementById('storage-warning')?.remove();
  const box = document.createElement('aside');
  box.id = 'storage-warning';
  box.setAttribute('role', 'alert');
  box.textContent = message;
  const button = document.createElement('button');
  button.textContent = retry ? '重試' : '知道了';
  button.onclick = () => {
    box.remove();
    retry?.();
  };
  box.append(button);
  document.body.append(box);
}
function database() {
  return openDatabase('learncore-learning', 3, ['events', 'progress', 'recovery'], (tx) => {
    const events = tx.objectStore('events');
    if (!events.indexNames.contains('byQuestion'))
      events.createIndex('byQuestion', ['bank', 'question']);
  });
}
async function transaction<T>(mode: IDBTransactionMode, work: (tx: IDBTransaction) => () => T) {
  const db = await database();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(['events', 'progress', 'recovery'], mode);
      tx.onabort = () => reject(tx.error ?? Error('作答資料交易中止，請重試。'));
      try {
        const result = work(tx);
        tx.oncomplete = () => resolve(result());
      } catch (error) {
        tx.abort();
        reject(error);
      }
    });
  } finally {
    db.close();
  }
}
export function compareEvents(a: EventRow, b: EventRow) {
  return a.at - b.at || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}
export async function refreshProgress() {
  const rows: Progress[] = await transaction('readonly', (tx) => {
    const req = tx.objectStore('progress').getAll();
    return () => req.result;
  });
  progress.clear();
  for (const row of rows) progress.set(row.id, row);
}
function sessionSlot(row: EventRow) {
  return /^([a-f0-9-]{7,64}:[0-9]+)(?::[a-f0-9-]+)?$/.exec(row.id)?.[1];
}
function mergeKey(row: EventRow) {
  const slot = sessionSlot(row);
  return slot ? JSON.stringify([row.bank, row.question, slot]) : null;
}
export async function record(row: EventRow, legacy?: Review, replaceId?: string) {
  const id = identity(row.bank, row.question);
  const result = await transaction('readwrite', (tx) => {
    const events = tx.objectStore('events'),
      summaries = tx.objectStore('progress');
    // Serialize retries and simultaneous tabs by session position, keeping unique journal IDs.
    const slot = sessionSlot(row);
    const exact = events.get(row.id);
    const legacySlot = slot && row.id !== slot ? events.get(slot) : undefined;
    const siblings = slot
      ? events.getAll(IDBKeyRange.bound(slot + ':', slot + ':\uffff'))
      : undefined;
    const prior = summaries.get(id);
    let conflict = false;
    let next: Progress;
    prior.onsuccess = () => {
      next = prior.result;
      const saved: EventRow | undefined =
        exact.result ??
        [legacySlot?.result, ...(siblings?.result ?? [])].find(
          (e) => e && mergeKey(e) === mergeKey(row),
        );
      // Only replace the exact attempt the user saw. A competing edit wins over a stale tab.
      if (replaceId !== undefined && !exact.result) {
        if (!slot || !saved || saved.id !== replaceId || saved.revision !== row.revision) {
          conflict = true;
          return;
        }
        events.delete(saved.id);
      } else if (saved) {
        conflict =
          saved.id !== row.id || saved.bank !== row.bank || saved.question !== row.question;
        return;
      }
      const baseline = next?.baseline ?? legacy;
      if (replaceId !== undefined || (next && next.review.lastAt >= row.at)) {
        // Issue the read before add(), so the new row participates exactly once.
        const request = events.index('byQuestion').getAll([row.bank, row.question]);
        request.onsuccess = () => {
          const rows: EventRow[] = [...request.result, row].sort(compareEvents);
          let review = baseline;
          for (const item of rows) review = recordReview(review, item.ok, item.at);
          const latest = rows[rows.length - 1];
          next = { id, ok: latest.ok, credit: latest.credit, review: review!, baseline };
          summaries.put(next);
        };
      } else {
        next = {
          id,
          ok: row.ok,
          credit: row.credit,
          review: recordReview(next?.review ?? baseline, row.ok, row.at),
          baseline,
        };
        summaries.put(next);
      }
      events.add(row);
    };
    return () => ({ next, conflict });
  });
  if (result.next) progress.set(id, result.next);
  return result.conflict;
}
// Only read the saved session's events, even when the full history is large.
export function sessionEvents(session: string) {
  return transaction('readonly', (tx) => {
    const prefix = session + ':';
    const req = tx.objectStore('events').getAll(IDBKeyRange.bound(prefix, prefix + '\uffff'));
    return () => req.result as EventRow[];
  });
}
export async function questionHistory(bank: string, question: string): Promise<EventRow[]> {
  return transaction('readonly', (tx) => {
    const rows = tx.objectStore('events').index('byQuestion').getAll([bank, question]);
    return () => rows.result;
  });
}
export async function historyRows(): Promise<EventRow[]> {
  return transaction('readonly', (tx) => {
    const req = tx.objectStore('events').getAll();
    return () => req.result;
  });
}

export function revisionKeys(keys: string[]) {
  const legacyKeys = new Map<string, string>();
  for (const k of keys) {
    const base = k.slice(0, k.lastIndexOf(':'));
    const last = legacyKeys.get(base);
    if (!last || Number(k.slice(base.length + 1)) > Number(last.slice(base.length + 1)))
      legacyKeys.set(base, k);
  }
  return legacyKeys;
}

// A unique marker protects the last good snapshot from a second interrupted import.
export function recoveryPending() {
  return transaction('readonly', (tx) => {
    const req = tx.objectStore('recovery').getKey('in-progress');
    return () => req.result !== undefined;
  });
}
export function clearRecovery() {
  return transaction('readwrite', (tx) => {
    tx.objectStore('recovery').delete('in-progress');
    return () => undefined;
  });
}
export async function safetyCopy(file?: Blob): Promise<Blob | undefined> {
  return transaction(file ? 'readwrite' : 'readonly', (tx) => {
    const store = tx.objectStore('recovery');
    if (file) {
      store.add({ id: 'in-progress' });
      store.put({ id: 'before-restore', file });
    }
    const read = store.get('before-restore');
    return () => read.result?.file;
  });
}

export async function mergeEvents(
  incoming: EventRow[],
  baseline: Record<string, Review>,
  replace = false,
) {
  const keys = revisionKeys(Object.keys(baseline));
  return transaction('readwrite', (tx) => {
    const events = tx.objectStore('events');
    const summaries = tx.objectStore('progress');
    tx.objectStore('recovery').delete('in-progress');
    if (replace) {
      events.clear();
      summaries.clear();
    }
    const existing = events.getAll();
    let added = 0;
    existing.onsuccess = () => {
      const all: EventRow[] = existing.result;
      const ids = new Set(all.map((row) => row.id));
      // Exact restore must preserve every historical event. Merge prefers local submissions.
      const slots = new Set(replace ? [] : all.map(mergeKey));
      const changed = new Set<string>();
      for (const row of [...incoming].sort(compareEvents)) {
        const key = replace ? null : mergeKey(row);
        if (ids.has(row.id) || (key && slots.has(key))) continue;
        if (key) slots.add(key);
        ids.add(row.id);
        changed.add(identity(row.bank, row.question));
        events.add(row);
        all.push(row);
        added++;
      }
      const updates = new Map<string, Progress>();
      for (const row of all.sort(compareEvents)) {
        const id = identity(row.bank, row.question);
        if (!changed.has(id)) continue;
        const prior = baseline[keys.get(row.bank + ':' + row.question) ?? ''];
        const review = recordReview(updates.get(id)?.review ?? prior, row.ok, row.at);
        updates.set(id, {
          id,
          review,
          ok: row.ok,
          credit: row.credit,
          baseline: updates.get(id)?.baseline ?? prior,
        });
      }
      for (const summary of updates.values()) summaries.put(summary);
    };
    return () => added;
  });
}
