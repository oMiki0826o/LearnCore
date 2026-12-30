import { safeId } from './identifiers.js';
import { expandIndex } from './pack-index.js';
import { warning } from './learning.js';
import { parseImport } from './bank-import.js';
import { readResource } from './resource.js';
import type { Pack } from './core.js';

type Entry = {
  families?: string[];
  id: string;
  file: string;
  version: string;
  count: number;
  bytes: number;
  checked: number;
  answerProof: Record<string, string>;
  subjects: Pack['subjects'];
  primary?: boolean;
  questions: ReturnType<typeof expandIndex>;
};

let entries: Entry[] = [];
export const bundled = (id: string) => entries.some((e) => e.id === id);
export async function loadQuestion(
  bank: Pack,
  expected: Pack['questions'][number],
  signal?: AbortSignal,
) {
  const path = './packs/content/' + bank.id + '/question-' + expected.id + '.json';
  const { id, version, question } = JSON.parse(await readResource(path, signal));
  if (
    id !== bank.id ||
    version !== bank.version ||
    question.id !== expected.id ||
    question.revision !== expected.revision ||
    question.subject !== expected.subject ||
    !Array.isArray(question.topics) ||
    question.topics.length !== expected.topics.length ||
    expected.topics.some((topic, i) => question.topics[i] !== topic) ||
    question.contentMode !== expected.contentMode ||
    (expected.source.kind !== undefined && question.source.kind !== expected.source.kind) ||
    (['exam', 'family', 'examId', 'examQuestionCount', 'objectiveOnly', 'groupId'] as const).some(
      (key) => question.source[key] !== expected.source[key],
    ) ||
    (expected.contentMode === 'pdf' && question.source.url !== expected.source.url) ||
    question.source.year !== expected.source.year ||
    question.source.number !== expected.source.number ||
    question.solutionStatus !== expected.solutionStatus
  )
    throw Error(path);
  // Validate one record against the shared subject tree, without cloning the question index.
  const single = { ...bank, questions: [{ ...question, solution: '詳解另載' }] };
  return parseImport(JSON.stringify(single), true).questions[0];
}
export function checkedAnswers(id: string) {
  return entries.find((e) => e.id === id)?.checked ?? 0;
}
export async function loadSolution(bank: Pack, q: Pack['questions'][number], signal?: AbortSignal) {
  if (!bundled(bank.id)) return { body: q.solution, metadata: null };
  const path = './packs/content/' + bank.id + '/solution-' + q.id + '.json';
  const data = JSON.parse(await readResource(path, signal));
  const index = entries.find((e) => e.id === bank.id);
  const proof =
    q.response.type === 'manual' ? null : (index?.answerProof?.[String(q.source.year)] ?? null);
  if (
    data.schemaVersion !== 1 ||
    data.bank !== bank.id ||
    data.questionId !== q.id ||
    data.id !== q.id ||
    data.revision !== q.revision ||
    data.status !== q.solutionStatus ||
    data.source?.version !== bank.version ||
    typeof data.source.origin !== 'string' ||
    typeof data.solution !== 'string' ||
    !data.solution.trim() ||
    data.answerVerified !== !!proof ||
    data.answerPdfSha256 !== proof ||
    data.answerUrl !== (q.response.type === 'manual' ? null : (q.source.answerUrl ?? null)) ||
    (data.answerVerified &&
      (q.response.type === 'manual' || !/^[a-f0-9]{64}$/.test(data.answerPdfSha256)))
  )
    throw Error(path);
  if (!globalThis.crypto?.subtle) return { body: String(data.solution), metadata: null };
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(data.solution));
  const version = Array.from(new Uint8Array(hash), (v) => v.toString(16).padStart(2, '0')).join('');
  if (version !== data.solutionVersion) throw Error(path);
  return {
    body: String(data.solution),
    metadata: {
      version,
      origin: String(data.source.origin),
      license: data.source.license as string | null,
      checked: data.answerVerified as boolean,
    },
  };
}
export function bankBytes(id: string) {
  return entries.find((e) => e.id === id)?.bytes ?? 0;
}
export async function loadDefault() {
  const data: unknown = JSON.parse(await readResource('./packs/index.json'));
  if (!Array.isArray(data)) throw Error('index.json');
  entries = [];
  const ids = new Set<string>();
  for (const entry of data) {
    try {
      if (
        !safeId(entry?.id) ||
        ids.has(entry.id) ||
        (entry.families !== undefined &&
          (!Array.isArray(entry.families) || !entry.families.every(safeId))) ||
        typeof entry.file !== 'string' ||
        !/^[a-zA-Z0-9_-]+\.json$/.test(entry.file) ||
        typeof entry.version !== 'string' ||
        !Number.isSafeInteger(entry.bytes) ||
        entry.bytes < 0 ||
        !Number.isSafeInteger(entry.checked) ||
        entry.checked < 0 ||
        entry.checked > entry.count ||
        (entry.primary !== undefined && typeof entry.primary !== 'boolean') ||
        !entry.answerProof ||
        typeof entry.answerProof !== 'object' ||
        Array.isArray(entry.answerProof) ||
        Object.entries(entry.answerProof).some(
          ([year, hash]) =>
            !(/^[1-9]\d*$/.test(year) && typeof hash === 'string' && /^[0-9a-f]{64}$/.test(hash)),
        ) ||
        !Array.isArray(entry.subjects)
      )
        continue;
      const questions = expandIndex(entry);
      // Navigation sees summaries. Only loadQuestion may supply the grading payload.
      const { id, file, version, count, bytes, checked, answerProof, subjects, primary, families } =
        entry;
      entries.push({
        id,
        file,
        version,
        count,
        bytes,
        checked,
        answerProof,
        subjects,
        primary,
        families,
        questions,
      });
      ids.add(entry.id);
    } catch {
      continue;
    }
  }
  if (entries.length !== data.length) warning('部分題庫索引損壞，已略過。其他題庫仍可使用。');
  entries.sort((a, b) => Number(!!b.primary) - Number(!!a.primary));
  if (!entries.length) throw Error('沒有可用的題庫');
  return summary(entries[0]);
}
function summary(entry: Entry): Pack {
  return {
    schemaVersion: 1,
    id: entry.id,
    version: entry.version,
    subjects: entry.subjects,
    questions: entry.questions as Pack['questions'],
  };
}
export async function collection(accept: (entry: Entry) => boolean = () => true) {
  return entries.filter(accept).map(summary);
}
export function bundledSubjects() {
  return entries.flatMap((e) => e.subjects);
}
export function bundledFamilies() {
  return entries.flatMap((e) => e.families ?? []);
}
export function offlineControls(id: string) {
  const panel = document.createElement('section');
  const status = document.createElement('p');
  status.className = 'muted';
  status.setAttribute('role', 'status');
  const download = document.createElement('button');
  download.textContent = '下載此科供離線練習';
  const remove = document.createElement('button');
  remove.textContent = '清除此科離線內容';
  remove.hidden = true;
  panel.className = 'offline-controls';
  const meter = document.createElement('progress');
  meter.max = 100;
  meter.setAttribute('aria-label', '離線下載進度');
  meter.hidden = true;
  const actions = document.createElement('div');
  actions.append(download, remove);
  panel.append(status, meter, actions);
  function progress(done: number, total: number, complete = false) {
    const percent = complete ? 100 : total ? Math.min(99, Math.floor((done * 100) / total)) : 0;
    meter.hidden = false;
    meter.value = percent;
    status.textContent =
      '下載中 ' + percent + '%' + (total ? ' · ' + done + ' / ' + total + ' 個檔案' : '');
    download.disabled = remove.disabled = true;
  }

  let generation = 0;
  function run(type: 'status' | 'download' | 'remove') {
    const worker = navigator.serviceWorker?.controller;
    if (!worker) {
      status.textContent = '離線服務尚未就緒，請稍後重試';
      return;
    }
    const token = ++generation;
    const channel = new MessageChannel();
    if (type === 'download') progress(0, 0);
    if (type === 'remove') download.disabled = remove.disabled = true;
    const close = () => {
      clearTimeout(timer);
      channel.port1.close();
      if (token === generation) download.disabled = remove.disabled = false;
    };
    const timeout = () =>
      window.setTimeout(() => {
        close();
        if (token === generation) status.textContent = '操作逾時，請重新查看下載狀態。';
      }, 60000);
    let timer = timeout();
    channel.port1.onmessage = ({ data }) => {
      if (token !== generation) return close();
      if (typeof data.done === 'number') {
        clearTimeout(timer);
        timer = timeout();
        progress(data.done, data.total);
        return;
      }
      close();
      if (data.updating) {
        status.textContent = '版本更新中，請完成更新或重新開啟 LearnCore 後再管理離線內容。';
        window.dispatchEvent(new Event('learncore-update'));
        return;
      }
      if (data.busy || data.error) {
        if (!meter.hidden && !data.busy) remove.hidden = false;
        status.textContent = data.busy
          ? '正在整理離線內容，請稍後重試。'
          : data.quota
            ? '儲存空間不足，請清除不需要的離線內容後重試。已下載的檔案可以續用。'
            : '操作失敗，請檢查連線與可用空間後重試。';
        return;
      }
      if (!data.state) return;
      remove.hidden = !data.hasStored;
      const complete = data.mathReady && data.total > 0 && data.ready === data.total;
      meter.hidden = !complete && !data.ready;
      meter.value = complete
        ? 100
        : data.total
          ? Math.min(99, Math.floor((data.ready * 100) / data.total))
          : 0;
      const size = (bytes: number) =>
        bytes < 1024
          ? bytes + ' B'
          : bytes < 1048576
            ? (bytes / 1024).toFixed(1) + ' KiB'
            : (bytes / 1048576).toFixed(1) + ' MiB';
      const missing = data.missing;
      const label = complete
        ? '已下載，可離線練習'
        : data.legacy
          ? '已保留舊版完整題庫'
          : data.ready
            ? '部分可用'
            : '尚未下載';
      status.replaceChildren();
      const title = document.createElement('strong');
      title.textContent = label;
      status.append(
        title,
        ' · ' +
          meter.value +
          '% · 已儲存約 ' +
          size(data.bytes) +
          ' · ' +
          data.ready +
          ' / ' +
          data.total +
          ' 個檔案',
      );
      if (!complete)
        status.append(
          '，尚缺 ' +
            missing.papers +
            ' 道題目、' +
            missing.solutions +
            ' 份解答、' +
            missing.images +
            ' 張圖片' +
            (missing.knowledge ? '、' + missing.knowledge + ' 篇考點' : ''),
        );
      if (data.mathBytes > 0) {
        const shared = document.createElement('div');
        shared.className = 'muted';
        shared.textContent =
          '各科共用公式工具 · 約 ' +
          size(data.mathBytes) +
          (data.mathReady
            ? '（已下載，清除單科時保留）'
            : '（尚需下載 ' + size(data.mathBytes - data.mathStored) + '）');
        status.append(shared);
      } else if (!data.mathReady && data.ready) status.append('，尚缺共用公式工具');
      download.textContent = complete ? '檢查並補齊下載' : '下載此科供離線練習';
    };
    worker.postMessage({ type, id }, [channel.port2]);
  }
  download.onclick = () => run('download');
  remove.onclick = () => {
    if (confirm('清除此科離線內容？會保留學習紀錄、練習進度與個人筆記。再次練習時需要連線。'))
      run('remove');
  };
  run('status');
  return panel;
}
