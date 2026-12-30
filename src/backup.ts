import { checkImportedImages } from './asset-library.js';
import { sameData } from './same-data.js';
import { validResults } from './session.js';
import { backupText, compressBackup, maxBytes } from './backup-archive.js';
import {
  historyRows,
  mergeEvents,
  safetyCopy,
  clearRecovery,
  recoveryPending,
  validEvent,
  validReview,
} from './learning.js';
import { bankSnapshot, replaceBanks, restoreBanks } from './bank-store.js';
import { validateStoredPack } from './bank-import.js';
import type { Pack } from './core.js';
import { bundled } from './collection.js';

const localKey =
  /^learncore:(?:locale$|theme$|active-bank$|(?:attempts:v1|review:v1)$|session:v[23](?:$|:)|(?:written|sketch|formulas):)/;

async function digest(body: string) {
  const data = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(body));
  return Array.from(new Uint8Array(data), (n) => n.toString(16).padStart(2, '0')).join('');
}

function localSnapshot() {
  if (Object.keys(localStorage).some((k) => k.startsWith('learncore:pending:')))
    throw Error('仍有作答未完成儲存，請完成寫入後重試。');
  return Object.fromEntries(
    Object.keys(localStorage)
      .filter((k) => localKey.test(k))
      .sort()
      .map((k) => [k, localStorage.getItem(k)]),
  );
}
async function snapshot() {
  const local = localSnapshot();
  const events = await historyRows();
  const { banks, previous } = await bankSnapshot();
  // Bound the serialized payload before creating the envelope and digest.
  let bytes = 0;
  const encoder = new TextEncoder();
  for (const collection of [events, banks, previous, Object.entries(local)]) {
    for (const row of collection) {
      bytes += encoder.encode(JSON.stringify(row)).length;
      if (bytes > maxBytes) throw Error('備份超過 192 MiB，請先個別匯出大型題庫。');
    }
  }
  if (
    !sameData(events, await historyRows()) ||
    !sameData({ banks, previous }, await bankSnapshot()) ||
    !sameData(local, localSnapshot())
  )
    throw Error('備份期間資料有變動，請停止其他分頁的操作再重試。');
  const body = JSON.stringify({ events, banks, previous, local });
  const file = new Blob([JSON.stringify({ version: 1, sha256: await digest(body), body })], {
    type: 'application/json',
  });
  if (file.size > maxBytes) throw Error('備份超過 192 MiB，請先個別匯出大型題庫。');
  return file;
}

function filename(file: Blob, prefix: string) {
  return (
    prefix +
    '-' +
    new Date().toISOString().slice(0, 10) +
    (file.type === 'application/zip' ? '.zip' : '.json')
  );
}

async function exportBackup(blob: Blob) {
  if (navigator.maxTouchPoints && navigator.share && typeof File === 'function') {
    try {
      const file = new File([blob], filename(blob, 'LearnCore'), { type: blob.type });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        return 'shared';
      }
    } catch (error) {
      if ((error as Error)?.name === 'AbortError') return 'cancelled';
      // Large archives can outlive the transient user gesture. Keep download available.
    }
  }
  download(blob, 'LearnCore');
  return 'requested';
}

function download(file: Blob, prefix: string) {
  const href = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = href;
  a.download = filename(file, prefix);
  a.click();
  setTimeout(() => URL.revokeObjectURL(href), 30000);
}

async function preview(file: Blob) {
  const data = JSON.parse(await backupText(file));
  if (
    data?.version !== 1 ||
    typeof data.body !== 'string' ||
    (await digest(data.body)) !== data.sha256
  )
    throw Error('版本不相容或檔案完整性檢查失敗');
  const { events, banks, previous = [], local } = JSON.parse(data.body);
  if (
    !Array.isArray(events) ||
    !events.every(validEvent) ||
    !Array.isArray(banks) ||
    !local ||
    typeof local !== 'object'
  )
    throw Error('備份資料格式錯誤');
  if (
    Array.isArray(local) ||
    !Array.isArray(previous) ||
    new Set(events.map((row) => row.id)).size !== events.length
  )
    throw Error('備份結構或作答識別碼錯誤');
  const old: Pack[] = previous.map((value) => validateStoredPack(value));
  const packs: Pack[] = banks.map((value) => validateStoredPack(value));
  if (new Set(packs.map((p) => p.id)).size !== packs.length) throw Error('重複題庫 ID');
  if (packs.some((p) => bundled(p.id))) throw Error('自訂題庫與內建 ID 衝突');
  if (
    new Set(old.map((p) => p.id)).size !== old.length ||
    old.some((p) => !packs.some((b) => b.id === p.id))
  )
    throw Error('舊版題庫與現有題庫無法配對');
  for (const pack of [...packs, ...old]) await checkImportedImages(pack);
  const entries = Object.entries(local);
  for (const [key, value] of entries) {
    if (!localKey.test(key) || typeof value !== 'string') throw Error('無效的本機資料');
    if (key === 'learncore:locale' && !['zh-Hant', 'en'].includes(value))
      throw Error('語言設定無效');
    if (key !== 'learncore:locale') {
      const parsed = JSON.parse(value);
      if (key === 'learncore:theme' && !['light', 'dark', 'system'].includes(parsed))
        throw Error('主題設定無效');
      if (
        (key === 'learncore:active-bank' || key.startsWith('learncore:written:')) &&
        typeof parsed !== 'string'
      )
        throw Error('文字資料格式錯誤');
      if (
        key.startsWith('learncore:sketch:') &&
        (typeof parsed !== 'string' || !parsed.startsWith('data:image/png;base64,'))
      )
        throw Error('手寫圖檔格式錯誤');
      if (
        key.startsWith('learncore:session:') &&
        !key.endsWith(':migrated') &&
        parsed !== null &&
        (!parsed ||
          typeof parsed.pack !== 'string' ||
          !Array.isArray(parsed.ids) ||
          !parsed.ids.every((id: unknown) => typeof id === 'string') ||
          !validResults(parsed.results, parsed.partialCount) ||
          !Number.isInteger(parsed.pos) ||
          parsed.pos !== parsed.results.length ||
          parsed.pos > parsed.ids.length)
      )
        throw Error('練習進度格式錯誤');
      if (key === 'learncore:attempts:v1' || key === 'learncore:review:v1') {
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
          throw Error('舊版紀錄格式錯誤');
        for (const row of Object.values(parsed) as any[]) {
          if (key === 'learncore:attempts:v1' ? typeof row !== 'boolean' : !validReview(row))
            throw Error('舊版紀錄數值錯誤');
        }
      }
      if (
        key.startsWith('learncore:formulas:') &&
        (!Array.isArray(parsed) || !parsed.every((s) => typeof s === 'string'))
      )
        throw Error('公式格式錯誤');
    }
  }
  return {
    events,
    packs,
    old,
    entries: entries as [string, string][],
    bodyBytes: new Blob([data.body]).size,
  };
}

function replaceLocal(entries: [string, string][]) {
  for (const key of Object.keys(localStorage)) if (localKey.test(key)) localStorage.removeItem(key);
  for (const [key, value] of entries) localStorage.setItem(key, value);
}

// Only the internally saved snapshot may contain malformed legacy strings.
// Preserve their exact bytes so a broken preference cannot prevent recovery.
async function rollback() {
  const file = await safetyCopy();
  if (!file) throw Error('缺少還原前快照');
  const saved = JSON.parse(await file.text());
  if ((await digest(saved.body)) !== saved.sha256) throw Error('快照完整性檢查失敗');
  const { banks, previous, local } = JSON.parse(saved.body);
  await replaceBanks(banks, previous);
  replaceLocal(Object.entries(local).filter(([k]) => localKey.test(k)) as [string, string][]);
  await clearRecovery();
}

async function exclusive<T>(work: () => Promise<T>) {
  if (typeof navigator.locks?.request === 'function')
    return navigator.locks.request('learncore-restore', work);
  return work();
}

// Keep a shared lease while a tab can mutate local state. Startup and restore
// both take the short exclusive lock, so no new tab can enter during replacement.
async function registerTab() {
  if (typeof navigator.locks?.request !== 'function') return;
  await new Promise<void>((ready, reject) => {
    void navigator.locks
      .request(
        'learncore-active-tab',
        { mode: 'shared' },
        () =>
          new Promise<void>((release) => {
            window.addEventListener('pagehide', () => release(), { once: true });
            window.addEventListener('pageshow', (event) => {
              if (event.persisted) location.reload();
            });
            ready();
          }),
      )
      .catch(reject);
  });
}
async function requireSingleTab() {
  if (typeof navigator.locks?.request !== 'function' || typeof navigator.locks.query !== 'function')
    throw Error(
      '瀏覽器無法確認其他分頁是否仍在使用，已停用合併與覆蓋還原。請下載安全快照並在支援 Web Locks 的瀏覽器還原。',
    );
  const { held } = await navigator.locks.query();
  const tabs = held?.filter((lock) => lock.name === 'learncore-active-tab');
  if (!tabs?.length) throw Error('無法確認目前分頁狀態，請重新開啟 LearnCore。');
  if (tabs.length > 1) throw Error('請先關閉其他 LearnCore 分頁，再還原備份。');
}
export async function recoverInterrupted() {
  return exclusive(async () => {
    await registerTab();
    if (!(await recoveryPending())) return false;
    await requireSingleTab();
    await rollback();
    return true;
  });
}

async function overwrite(data: Awaited<ReturnType<typeof preview>>) {
  replaceLocal(data.entries);
  await replaceBanks(data.packs, data.old);
  await mergeEvents(
    data.events,
    JSON.parse(localStorage.getItem('learncore:review:v1') ?? '{}'),
    true,
  );
}

function snapshotButton(status: HTMLElement) {
  const rescue = document.createElement('button');
  rescue.textContent = '下載上次還原前快照';
  rescue.onclick = async () => {
    try {
      const copy = await safetyCopy();
      if (copy) download(copy, 'LearnCore-recovery');
      else status.textContent = '尚無還原前快照。';
    } catch {
      status.textContent = '快照讀取失敗。';
    }
  };
  return rescue;
}

export function showRecovery(error: unknown) {
  const main = document.querySelector('main');
  main?.setAttribute('inert', '');
  if (main) main.hidden = true;
  const alert = document.createElement('aside');
  alert.className = 'notice';
  alert.setAttribute('role', 'alert');
  const heading = document.createElement('h1');
  heading.textContent = '回復尚未完成';
  const detail = document.createElement('p');
  detail.textContent = '請關閉其他分頁並確認可用空間，切勿清除網站資料。' + String(error);
  const status = document.createElement('p');
  const retry = document.createElement('button');
  retry.textContent = '重新開啟並回復';
  retry.onclick = () => location.reload();
  alert.append(heading, detail, snapshotButton(status), retry, status);
  document.body.append(alert);
}

// The estimate covers the entire origin. Existing records may be reused, and
// localStorage has a separate limit, so never treat this as a reservation.
async function prepareRestore(bodyBytes: number) {
  const before = await snapshot();
  let estimate: StorageEstimate | undefined;
  try {
    estimate = await navigator.storage?.estimate?.();
  } catch {
    // Some browsers restrict estimates. The snapshot and rollback still apply.
  }
  const { quota, usage } = estimate ?? {};
  if (
    typeof quota === 'number' &&
    typeof usage === 'number' &&
    Number.isFinite(quota) &&
    Number.isFinite(usage) &&
    quota >= 0 &&
    usage >= 0
  ) {
    const available = Math.max(0, quota - usage);
    const required = before.size + bodyBytes;
    if (available < required) {
      const size = (bytes: number) => Math.ceil(bytes / 1024).toLocaleString() + ' KiB';
      const proceed = confirm(
        '儲存空間可能不足。還原前副本與解開後的資料共約 ' +
          size(required) +
          '，網站可用空間估計為 ' +
          size(available) +
          '。建議先取消，到題庫管理移除不需要的離線內容。仍要繼續嗎？',
      );
      if (!proceed) return;
    }
  }
  await safetyCopy(before);
  return before;
}

const reminderStart = 'learncore:backup-reminder-start';

export function startBackupReminder() {
  try {
    const now = Date.now();
    const current = Number(localStorage.getItem(reminderStart));
    if (current > 0 && current <= now) return;
    // Only migrate unambiguous year-first dates from the previous locale string.
    const old = localStorage.getItem('learncore:last-export') ?? '';
    const date = /^上次點選下載 (\d{4})[/-](\d{1,2})[/-](\d{1,2})\b/.exec(old);
    const since = date ? new Date(+date[1], +date[2] - 1, +date[3]).getTime() : now;
    localStorage.setItem(reminderStart, String(since > 0 && since <= now ? since : now));
  } catch {
    // Storage may be unavailable. The panel reports this when opened.
  }
}

export function backupPanel(panel: HTMLElement) {
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  const last = document.createElement('p');
  const reminder = document.createElement('p');
  reminder.className = 'notice';
  reminder.textContent = '建議每 30 天備份一次。若尚未保存最近的紀錄，請下載新備份。';
  reminder.hidden = true;
  panel.querySelector('summary')?.after(reminder);
  const summary = panel.querySelector('summary');
  const due = document.createElement('small');
  due.textContent = ' · 建議備份';
  due.hidden = true;

  function refreshReminder() {
    try {
      const start = Number(localStorage.getItem(reminderStart));
      const overdue = start > 0 && Date.now() - start >= 30 * 86400000;
      reminder.hidden = !overdue;
      due.hidden = !overdue;
      if (overdue && !due.isConnected) summary?.append(due);
      last.textContent = localStorage.getItem('learncore:last-export') ?? '尚無備份匯出紀錄';
    } catch {
      last.textContent = '無法讀取上次匯出時間。';
    }
  }
  refreshReminder();
  panel.addEventListener('toggle', refreshReminder);
  const confirmed = document.createElement('button');
  confirmed.textContent = '我已確認檔案存好了';
  confirmed.hidden = true;
  confirmed.onclick = () => {
    try {
      localStorage.setItem(reminderStart, String(Date.now()));
      refreshReminder();
      confirmed.hidden = true;
      status.textContent = '30 天後會再次提醒你備份。';
    } catch {
      status.textContent = '無法儲存提醒時間，請確認瀏覽器允許儲存網站資料。';
    }
  };
  const save = document.createElement('button');
  save.textContent = '下載備份';
  save.className = 'primary backup-save';
  save.onclick = async () => {
    save.disabled = open.disabled = overwriteButton.disabled = true;
    confirmed.hidden = true;
    status.textContent = '正在建立備份…';
    try {
      const file = await exclusive(async () => {
        if (await recoveryPending()) throw Error('上次還原未完成，請重新開啟 LearnCore。');
        return snapshot();
      });
      const result = await exportBackup(await compressBackup(file).catch(() => file));
      if (result === 'cancelled') {
        status.textContent = '已取消分享。';
        return;
      }
      last.textContent =
        (result === 'shared' ? '上次分享備份 ' : '上次點選下載 ') + new Date().toLocaleString();
      try {
        localStorage.setItem('learncore:last-export', last.textContent);
        confirmed.hidden = false;
      } catch {
        last.textContent += '（無法記住此次時間）';
      }
      status.textContent =
        result === 'shared'
          ? '已交給分享目標，請確認檔案已保存。'
          : '已要求下載，請確認檔案已存至裝置。';
    } catch (error) {
      status.textContent = '匯出失敗 · ' + String(error);
    } finally {
      save.disabled = open.disabled = overwriteButton.disabled = false;
    }
  };
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,.zip';
  input.hidden = true;
  const open = document.createElement('button');
  open.textContent = '從備份檔還原';
  let replace = false;
  open.onclick = () => {
    replace = false;
    input.click();
  };
  const overwriteButton = document.createElement('button');
  overwriteButton.textContent = '覆蓋目前資料';
  overwriteButton.onclick = () => {
    replace = true;
    input.click();
  };
  const rescue = snapshotButton(status);
  input.onchange = async () => {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const replacing = replace;
    open.disabled = overwriteButton.disabled = save.disabled = true;
    let started = false;
    let keepDisabled = false;
    const main = document.querySelector('main');
    main?.setAttribute('inert', '');
    // reload() starts navigation asynchronously. Never re-enable the old state.
    const requireReload = (message: string) => {
      keepDisabled = true;
      const result = document.createElement('aside');
      result.className = 'notice';
      result.setAttribute('role', 'alert');
      result.textContent = message;
      const reload = document.createElement('button');
      reload.textContent = '重新整理';
      reload.onclick = () => location.reload();
      result.append(reload);
      document.body.append(result);
      if (main) main.hidden = true;
      reload.focus();
    };
    const restore = async () => {
      try {
        await requireSingleTab();
        if (await recoveryPending()) throw Error('上次還原未完成，請重新開啟 LearnCore。');
        const data = await preview(file);
        const { events, packs, entries } = data;
        const installed = new Map((await bankSnapshot()).banks.map((p) => [p.id, p]));
        if (replacing) {
          if (
            !confirm(
              '覆蓋還原將以備份中的 ' +
                events.length +
                ' 筆作答、' +
                packs.length +
                ' 個自訂題庫及設定取代目前紀錄。請先關閉其他 LearnCore 分頁。是否繼續？',
            )
          )
            return;
          if (!confirm('確定覆蓋本機資料？還原前會保留一份安全快照。')) return;
          if (!(await prepareRestore(data.bodyBytes))) {
            status.textContent = '已取消覆蓋，原有資料未變更。';
            return;
          }
          started = true;
          await overwrite(data);
          started = false;
          requireReload('已覆蓋還原。若畫面未自動更新，請按重新整理。');
          location.reload();
          return;
        }
        for (const pack of packs) {
          if (installed.has(pack.id) && !sameData(installed.get(pack.id), pack))
            throw Error('題庫內容衝突，請先確認版本：' + pack.id);
        }
        const add = packs.filter((p) => !installed.has(p.id));
        if (
          !confirm(
            '合併 ' +
              events.length +
              ' 筆作答、' +
              add.length +
              ' 個新題庫及其舊版？已安裝的題庫保留本機舊版。相同場次同一題位保留本機作答，保留現有設定與題庫。將先下載還原前快照。',
          )
        )
          return;
        const before = await prepareRestore(data.bodyBytes);
        if (!before) {
          status.textContent = '已取消合併，原有資料未變更。';
          return;
        }
        started = true;
        download(before, 'LearnCore-before-restore');
        for (const [key, value] of entries) {
          const before = localStorage.getItem(key);
          const merge = key === 'learncore:attempts:v1' || key === 'learncore:review:v1';
          if (before !== null && !merge) continue;
          localStorage.setItem(
            key,
            before === null
              ? value
              : JSON.stringify({ ...JSON.parse(value), ...JSON.parse(before) }),
          );
        }
        await restoreBanks(add, data.old);
        const baseline = JSON.parse(localStorage.getItem('learncore:review:v1') ?? '{}');
        const count = await mergeEvents(events, baseline);
        started = false;
        requireReload('已新增 ' + count + ' 筆作答，請重新整理以讀取最新資料。');
      } catch (error) {
        const message =
          error instanceof DOMException && error.name === 'QuotaExceededError'
            ? '儲存空間不足，請釋出空間後重試。'
            : String(error);
        status.textContent = (replacing ? '覆蓋還原失敗。' : '合併失敗。') + message;
        if (started) {
          try {
            await rollback();
            status.textContent += ' 已恢復還原前狀態。';
          } catch (recoveryError) {
            keepDisabled = true;
            showRecovery(recoveryError);
          }
        }
      }
    };
    try {
      await exclusive(restore);
    } catch (error) {
      status.textContent = '無法取得還原鎖。' + String(error);
    } finally {
      if (!keepDisabled) {
        main?.removeAttribute('inert');
        open.disabled = overwriteButton.disabled = save.disabled = false;
      }
    }
  };
  const hint = document.createElement('p');
  hint.textContent =
    '換裝置時，選擇先前下載的備份檔即可合併紀錄。現有資料會保留，重複的作答只算一次。';
  const advanced = document.createElement('details');
  const title = document.createElement('summary');
  title.textContent = '進階還原選項';
  const caution = document.createElement('p');
  caution.textContent =
    '「覆蓋」會用備份取代目前的紀錄、設定與自訂題庫。若想復原，可下載上次還原前的副本，再用它覆蓋目前資料。';
  advanced.append(title, caution, overwriteButton, rescue);
  panel.append(save, last, status, confirmed, open, hint, advanced, input);
}
