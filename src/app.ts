import { knowledgePanel } from './knowledge.js';
import { arithmetic } from './math.js';
import { describeIssue } from './issues.js';
import { reading } from './reading.js';
import { recoverInterrupted, showRecovery, startBackupReminder } from './backup.js';
import { reportPanel } from './extras.js';
import {
  compareEvents,
  revisionKeys,
  identity,
  progress,
  record,
  refreshProgress,
  sessionEvents,
  validEvent,
  validReview,
  warning,
} from './learning.js';
import { setupUpdates } from './update.js';
import { appendContent, pictureOptions, optionText } from './materials.js';
import { scatterFigure } from './figure.js';
import { t, restoreLanguage } from './i18n.js';
import {
  buildSession,
  questionKey,
  summary,
  validResults,
  isPartial,
  type Scope,
  type Mode,
} from './session.js';
import { createNavigation } from './navigation.js';
import { getBank, listBanks } from './bank-store.js';

import { recordReview, type ReviewState } from './adaptive.js';
import { paperPanel, paperUrls } from './pdf.js';
import { bundled, collection, loadDefault, loadQuestion, loadSolution } from './collection.js';
import { score, paperKey, sourceLabel, type Pack, type Question } from './core.js';
const root = document.querySelector<HTMLElement>('#app')!;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', cls = '') => {
  const e = document.createElement(tag);
  e.textContent = text;
  e.className = cls;
  return e;
};
const button = (text: string, fn: () => void, cls = '') => {
  const e = el('button', text, cls);
  e.type = 'button';
  e.onclick = fn;
  return e;
};
const link = (text: string, url: string) => {
  const a = el('a', text, 'source-link');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
};
type MJ = {
  startup?: { promise?: Promise<unknown> };
  typesetPromise?: (nodes: HTMLElement[]) => Promise<unknown>;
  typesetClear?: (nodes: HTMLElement[]) => void;
};
function mathJax() {
  return (window as unknown as { MathJax?: MJ }).MathJax;
}
const scripts = new Map<string, Promise<void>>();
function loadScript(src: string) {
  let pending = scripts.get(src);
  if (!pending) {
    pending = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      const fail = () => {
        clearTimeout(timer);
        script.remove();
        reject(Error(src));
      };
      const timer = window.setTimeout(fail, 20000);
      script.onload = () => {
        clearTimeout(timer);
        resolve();
      };
      script.onerror = fail;
      document.head.append(script);
    });
    scripts.set(src, pending);
    pending.catch(() => scripts.delete(src));
  }
  return pending;
}
let mathQueue = Promise.resolve();
function typeset(node: HTMLElement) {
  if (!/\$[^$]+\$|\\[([]/.test(node.textContent ?? '')) return;
  mathQueue = mathQueue
    .then(async () => {
      if (!node.isConnected) return;
      await loadScript('./vendor/tex-svg.js');
      const engine = mathJax();
      await engine?.startup?.promise;
      if (!engine?.typesetPromise) throw Error('MathJax');
      if (node.isConnected) await engine.typesetPromise([node]);
    })
    .catch(() => {
      if (!node.isConnected) return;
      const retry = button('公式暫以原文顯示，重試排版', () => {
        retry.remove();
        typeset(node);
      });
      node.append(retry);
    });
}
let readingController: AbortController | undefined;
function appendReviewNote(target: HTMLElement, bank: Pack, q: Question) {
  if (q.solutionStatus === 'answer-key') return;
  if (!bundled(bank.id)) {
    const message =
      q.solutionStatus === 'reviewed'
        ? '題庫作者標示已複核，LearnCore 未獨立複核。'
        : '自訂題庫解析，LearnCore 未獨立複核。';
    target.append(el('p', t(message), 'muted'));
  } else if (q.solutionStatus === 'draft') {
    target.append(el('p', t('解題過程尚待複核'), 'muted'));
  }
}
function readingSignal() {
  readingController?.abort();
  readingController = new AbortController();
  return readingController.signal;
}
function clear() {
  readingController?.abort();
  mathJax()?.typesetClear?.([root]);
  root.replaceChildren();
}
const key = 'learncore:attempts:v1';
function stored<T>(k: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(k) ?? 'null') ?? fallback;
  } catch {
    warning('無法讀取本機資料，原始紀錄已保留。');
    return fallback;
  }
}
function clearJournal(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    warning('作答已寫入，但未能清除暫存。請檢查網站儲存權限後重試。', () => clearJournal(key));
  }
}
let pendingSave: { key: string; notice: HTMLElement | null } | undefined;
function invalidateRetry(key: string | null) {
  if (!pendingSave || (key !== null && pendingSave.key !== key)) return;
  pendingSave.notice?.remove();
  pendingSave = undefined;
}
window.addEventListener('storage', (event) => {
  if (event.storageArea === localStorage) invalidateRetry(event.key);
});
type SessionSnapshot = { raw: string | null };
let sessionSnapshot: SessionSnapshot | undefined;
const sessionChanged = '練習進度已由其他分頁更新，請返回題庫後繼續練習。';
function save(k: string, v: unknown, allowRetry = true, expected?: SessionSnapshot) {
  invalidateRetry(k);
  let snapshot: string;
  try {
    snapshot = JSON.stringify(v);
  } catch {
    warning(describeIssue('LC-201'));
    return false;
  }
  // A failed checkpoint must not retain mutable results or overwrite a newer save.
  function write(): boolean {
    try {
      // Check the exact snapshot that was read, including on a delayed retry.
      if (expected && localStorage.getItem(k) !== expected.raw) {
        warning(sessionChanged);
        return false;
      }
      localStorage.setItem(k, snapshot);
      if (expected) expected.raw = snapshot;
      return true;
    } catch {
      if (!allowRetry) {
        warning(describeIssue('LC-201'));
        return false;
      }
      const pending: NonNullable<typeof pendingSave> = { key: k, notice: null };
      pendingSave = pending;
      warning(describeIssue('LC-201'), () => {
        if (pendingSave !== pending) return;
        pendingSave = undefined;
        write();
      });
      pending.notice = document.getElementById('storage-warning');
      return false;
    }
  }
  return write();
}
let attempts: Record<string, boolean> = {};
let reviews: ReviewState = {};
let attemptKeys = new Map<string, string>();
let reviewKeys = new Map<string, string>();

function loadLocalState() {
  attempts = stored<Record<string, boolean>>(key, {});
  if (typeof attempts !== 'object' || Array.isArray(attempts)) attempts = {};
  const reviewKey = 'learncore:review:v1';
  reviews = stored<ReviewState>(reviewKey, {});
  if (!reviews || typeof reviews !== 'object' || Array.isArray(reviews)) reviews = {};
  for (const [id, r] of Object.entries(reviews)) {
    if (!validReview(r)) delete reviews[id];
  }
  attemptKeys = revisionKeys(Object.keys(attempts));
  reviewKeys = revisionKeys(Object.keys(reviews));
  restoreLanguage();
  theme = stored<string>(themeKey, 'light');
  if (!['light', 'dark', 'system'].includes(theme)) theme = 'light';
  applyTheme();
}
let pack: Pack,
  builtin: Pack,
  queue: Question[] = [];
let pos = 0;
let partialCount = 0;
let sessionMode: Mode = 'exam',
  results: (boolean | null)[] = [];
let deadline = 0,
  timer: number | undefined;
const newSessionId = () =>
  crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
let sessionId = '';
const legacySession = 'learncore:session:v2';
const sessionKey = () => 'learncore:session:v3:' + pack.id;
let readyPapers: string[] = [];
async function refreshPapers() {
  try {
    readyPapers = await paperUrls();
  } catch {
    readyPapers = [];
    warning(describeIssue('LC-104'));
  }
}
const qkey = (q: Question) => pack.id + ':' + q.id + ':' + q.revision;
const oldKey = (bank: string, q: Question) =>
  reviewKeys.get(bank + ':' + q.id) ?? bank + ':' + questionKey(q);
const known = (q: Question, bank = pack.id) =>
  progress.get(identity(bank, q.id))?.ok ??
  attempts[attemptKeys.get(bank + ':' + q.id) ?? bank + ':' + questionKey(q)];
function review(q: Question, bank = pack.id) {
  const old = reviews[oldKey(bank, q)];
  const ok = known(q, bank);
  return (
    progress.get(identity(bank, q.id))?.review ??
    old ??
    (typeof ok === 'boolean' ? { ...recordReview(undefined, ok, 0), dueAt: 0 } : undefined)
  );
}
function selectBank(next: Pack) {
  stopTimer();
  pack = next;
  queue = [];
  results = [];
  partialCount = 0;
  pos = deadline = 0;
  const old = stored<{ pack: string } | null>(legacySession, null);
  if (old?.pack === pack.id && !stored(sessionKey() + ':migrated', false)) {
    // An explicit null records a finished session. Never resurrect the v2 copy.
    try {
      if (localStorage.getItem(sessionKey()) !== null || save(sessionKey(), old))
        save(sessionKey() + ':migrated', true);
    } catch {
      warning('無法讀取舊版練習，已保留原始進度。');
    }
  }
  restoreSession();
}
const themeKey = 'learncore:theme';
const preferred = () => (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
let theme = 'light';
function applyTheme() {
  const appearance = theme === 'system' ? preferred() : theme;
  document.documentElement.dataset.theme = appearance;
  document
    .querySelector('meta[name=theme-color]')
    ?.setAttribute('content', appearance === 'dark' ? '#1d2730' : '#f2f1ed');
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
function stopTimer() {
  if (timer !== undefined) {
    window.clearInterval(timer);
    timer = undefined;
  }
}
function writeSession(value: unknown, allowRetry = true) {
  if (!sessionSnapshot) {
    warning(describeIssue('LC-201'));
    return false;
  }
  return save(sessionKey(), value, allowRetry, sessionSnapshot);
}
function sessionSave(nextPos = pos, allowRetry = true) {
  return writeSession(
    {
      sessionId,
      pack: pack.id,
      version: pack.version,
      ids: queue.map(questionKey),
      pos: nextPos,
      results,
      partialCount,
      mode: sessionMode,
      deadline,
    },
    allowRetry,
  );
}
function sessionClear() {
  queue = [];
  pos = 0;
  results = [];
  partialCount = 0;
  deadline = 0;
  stopTimer();
  writeSession(null);
}
function restoreSession() {
  sessionSnapshot = undefined;
  let s: {
    sessionId?: string;
    pack: string;
    version: string;
    ids: string[];
    pos: number;
    results: (boolean | null)[];
    partialCount?: number;
    mode: Mode;
    deadline: number;
  } | null;
  try {
    const raw = localStorage.getItem(sessionKey());
    s = JSON.parse(raw ?? 'null');
    sessionSnapshot = { raw };
  } catch {
    warning('無法讀取本機資料，原始紀錄已保留。');
    return;
  }
  if (
    !s ||
    s.pack !== pack.id ||
    !Array.isArray(s.ids) ||
    !Array.isArray(s.results) ||
    !Number.isInteger(s.pos) ||
    s.pos < 0 ||
    s.pos >= s.ids.length ||
    s.results.length !== s.pos ||
    !validResults(s.results, s.partialCount) ||
    !Number.isFinite(s.deadline) ||
    !['exam', 'mixed', 'adaptive', 'wrong', 'timed', 'streak'].includes(s.mode)
  )
    return;
  const byId = new Map(pack.questions.map((q) => [questionKey(q), q]));
  const qs = s.ids.map((id) => byId.get(id));
  if (
    qs.some((q) => !q || (q.contentMode === 'pdf' && !readyPapers.includes(paperKey(q.source)))) ||
    new Set(s.ids).size !== s.ids.length
  )
    return;
  sessionId =
    typeof s.sessionId === 'string' && /^[a-f0-9-]{7,64}$/.test(s.sessionId) ? s.sessionId : '';
  queue = qs as Question[];
  pos = s.pos;
  results = s.results;
  partialCount = s.partialCount ?? 0;
  sessionMode = s.mode;
  deadline = s.deadline;
}
function home() {
  readingController?.abort();
  stopTimer();
  navigatorUI.render();
}
function activate(p: Pack | null) {
  selectBank(p ?? builtin);
  save('learncore:active-bank', pack.id);
}
function start(scope: Scope, mode: Mode, count: number) {
  const a: Record<string, boolean> = {},
    r: ReviewState = {};
  for (const q of pack.questions) {
    const k = questionKey(q);
    if (typeof known(q) === 'boolean') a[k] = known(q)!;
    const state = review(q);
    if (state) r[k] = state;
  }
  let grouped: number | undefined;
  const qs = buildSession(pack.questions, a, r, {
    onGroupLimit: (n) => {
      grouped = n;
    },
    scope: { ...scope, readyPapers },
    mode,
    count,
    now: Date.now(),
  });
  if (grouped === 0) {
    warning('題組超過指定題數，請增加練習題數或改選其他範圍。');
    return true;
  }
  if (
    grouped !== undefined &&
    !confirm('為保留完整題組，本次可練習 ' + grouped + ' 題。要開始嗎？')
  )
    return true;
  if (!qs.length) return false;
  if (queue[pos] && !confirm('已有未完成的練習。要以新練習取代嗎？')) return true;
  sessionId = newSessionId();
  queue = qs;
  pos = 0;
  results = [];
  partialCount = 0;
  sessionMode = mode;
  deadline = mode === 'timed' ? Date.now() + 15 * 60_000 : 0;
  navigatorUI.enterPractice();
  practice(true);
  return true;
}
function finish() {
  stopTimer();
  const s = summary(results, partialCount),
    total = queue.length;
  const review = results.length ? reviewButton(queue, results.length - 1, results, true) : null;
  sessionClear();
  clear();
  root.classList.remove('practice-screen');
  root.classList.add('browse-screen');
  const box = el('section', '', 'finish-panel');
  box.append(
    el('div', '✓', 'finish-icon'),
    el('h1', t('本次練習結束')),
    el('p', t('{done} / {total} 題已完成', { done: s.completed, total }), 'muted'),
  );
  const grid = el('div', '', 'stat-grid');
  for (const [n, label] of [
    [s.correct, '答對'],
    [s.partial, '部分得分'],
    [s.wrong, '答錯'],
    [s.skipped, '跳過'],
  ] as const) {
    if (label === '部分得分' && !n) continue;
    const d = el('div', '', 'stat-tile');
    d.append(el('strong', String(n)), el('span', t(label), 'muted'));
    grid.append(d);
  }
  if (total > s.total) box.append(el('p', t('尚未進入 {n} 題', { n: total - s.total }), 'muted'));
  box.append(grid);
  if (review) box.append(review);
  box.append(button(t('返回題庫'), home, 'primary big-action'));
  root.append(box);
}
function enterResumedPractice(needsSave: boolean) {
  // Do not start from an unpersisted session ID or an obsolete checkpoint.
  // Re-read storage so the next resume reconciles against the committed events.
  if (needsSave && !sessionSave(pos, false)) {
    selectBank(pack);
    home();
    return;
  }
  practice();
}
async function resumeSaved() {
  if (!sessionId) {
    sessionId = newSessionId();
    enterResumedPractice(true);
    return;
  }
  const pending = queue;
  const token = sessionId;
  clear();
  const status = el('p', '正在核對練習進度…', 'notice');
  root.append(status, button('返回', home, 'back-button'));
  try {
    const saved = await sessionEvents(token);
    if (!status.isConnected || pending !== queue || token !== sessionId) return;
    const byPosition = new Map<number, (typeof saved)[number]>();
    let last = pos - 1;
    for (const row of saved) {
      if (!validEvent(row)) throw Error('作答紀錄不一致');
      const index = Number(row.id.split(':')[1]);
      if (
        !Number.isSafeInteger(index) ||
        index < 0 ||
        row.bank !== pack.id ||
        row.question !== queue[index]?.id
      )
        throw Error('場次不符');
      const previous = byPosition.get(index);
      if (!previous || compareEvents(previous, row) < 0) byPosition.set(index, row);
      last = Math.max(last, index);
    }
    // A corrected grade can reach IndexedDB before the session checkpoint.
    let checkpointChanged = last >= pos;
    let recoveredPartial = 0;
    for (const [i, event] of byPosition) {
      if (i >= pos) continue;
      if (results[i] !== event.ok) checkpointChanged = true;
      results[i] = event.ok;
      if (isPartial(event.credit)) recoveredPartial++;
    }
    if (partialCount !== recoveredPartial) checkpointChanged = true;
    partialCount = recoveredPartial;
    attemptIds.set(results, new Map([...byPosition].map(([i, event]) => [i, event.id])));
    partialPositions.set(
      results,
      new Set([...byPosition].filter(([, event]) => isPartial(event.credit)).map(([i]) => i)),
    );
    // A later saved answer proves the intervening positions were passed.
    // Unrecorded positions carry no grade and must not count as incorrect.
    if (last >= pos) {
      while (pos <= last) {
        const event = byPosition.get(pos);
        const outcome = event?.ok ?? null;
        if (isPartial(event?.credit)) partialCount++;
        results.push(outcome);
        pos++;
        if (sessionMode === 'streak' && outcome === false) return finish();
      }
    }
    enterResumedPractice(checkpointChanged);
  } catch {
    if (!status.isConnected) return;
    status.textContent = '無法核對練習紀錄，請重試或返回題庫。';
    root.append(button('重試', () => void resumeSaved()));
  }
}
const navigatorUI = createNavigation({
  root,
  pack: () => pack,
  builtin: () => builtin,
  readyPapers: () => readyPapers,
  refreshPapers,
  known,
  credit: (q, bank) => progress.get(identity(bank, q.id))?.credit,
  attempts: (q, bank) => review(q, bank)?.attempts ?? 0,
  due: (q, bank) => (review(q, bank)?.dueAt ?? Infinity) <= Date.now(),
  start,
  resume: () => {
    if (!queue[pos]) return false;
    navigatorUI.enterPractice();
    void resumeSaved();
    return true;
  },
  canResume: () => !!queue[pos],
  activate,
  theme: () => theme,
  toggleTheme: () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    save(themeKey, theme);
    applyTheme();
  },
  clear,
});
type MathField = HTMLElement & {
  value: string;
  insert: (s: string, options?: Record<string, unknown>) => boolean;
  executeCommand: (s: string) => boolean;
  readOnly: boolean;
};
const keys: [string, string][] = [
  ['√', '\\sqrt{#?}'],
  ['分數', '\\frac{#?}{#?}'],
  ['平方', '^{2}'],
  ['次方', '^{#?}'],
  ['π', '\\pi'],
  ['−', '-'],
  ['×', '\\times'],
  ['÷', '\\div'],
  ['log', '\\log_{#?}#?'],
  ['sin', '\\sin\\left(#?\\right)'],
  ['cos', '\\cos\\left(#?\\right)'],
  ['tan', '\\tan\\left(#?\\right)'],
  ['向量', '\\vec{#?}'],
  ['矩陣', '\\begin{pmatrix}#?&#?\\\\#?&#?\\end{pmatrix}'],
  ['排列', 'P_{#?}^{#?}'],
  ['組合', '\\binom{#?}{#?}'],
];
function mathInput(label: string, initial = '') {
  const wrap = el('div', '', 'math-input');
  const input = document.createElement('math-field') as MathField;
  input.setAttribute('aria-label', label);
  input.setAttribute('math-virtual-keyboard-policy', 'manual');
  input.setAttribute('smart-fence', '');
  const kb = el('div', '', 'keyboard');
  for (const [label, token] of keys) {
    const k = button(t(label), () => {
      input.focus();
      input.insert(token, { selectionMode: 'placeholder' });
    });
    k.onpointerdown = (e) => e.preventDefault();
    kb.append(k);
  }
  for (const [label, cmd] of [
    ['←', 'moveToPreviousChar'],
    ['→', 'moveToNextChar'],
    ['退格', 'deleteBackward'],
    ['復原', 'undo'],
  ]) {
    const k = button(label, () => {
      input.focus();
      input.executeCommand(cmd);
    });
    k.onpointerdown = (e) => e.preventDefault();
    kb.append(k);
  }
  const nums = el('div', '', 'keyboard numeric');
  for (const v of [
    '7',
    '8',
    '9',
    '+',
    '4',
    '5',
    '6',
    '-',
    '1',
    '2',
    '3',
    '=',
    '0',
    '.',
    '(',
    ')',
    'x',
    'y',
    'a',
    'b',
  ]) {
    const k = button(v, () => {
      input.focus();
      input.insert(v);
    });
    k.onpointerdown = (e) => e.preventDefault();
    nums.append(k);
  }
  const status = el('p', '正在載入公式鍵盤…', 'muted');
  wrap.append(status);
  let field: MathField | HTMLInputElement = input;
  function mount(...children: HTMLElement[]) {
    wrap.replaceChildren(...children);
    field.value = initial;
    wrap.dispatchEvent(new Event('input'));
    if (wrap.dataset.locked) {
      field.readOnly = true;
      wrap.querySelectorAll('button').forEach((k) => (k.disabled = true));
    }
  }
  void loadScript('./vendor/mathlive/mathlive.min.js')
    .then(() => {
      if (!customElements.get('math-field')) throw Error('MathLive');
      if (!wrap.isConnected) return;
      mount(input, kb, nums);
    })
    .catch(() => {
      const plain = el('input');
      plain.setAttribute('aria-label', label);
      plain.placeholder = '輸入 LaTeX';
      field = plain;
      status.textContent = '公式鍵盤無法載入，請直接輸入 LaTeX。';
      mount(status, plain);
    });
  return {
    wrap,
    value: () => field.value ?? initial,
    reset: () => {
      field.value = '';
      field.dispatchEvent(new Event('input'));
    },
  };
}
function scratch(q: Question) {
  const box = el('section', '', 'scratch');
  box.hidden = true;
  const canvas = el('canvas');
  canvas.width = 800;
  canvas.height = 460;
  canvas.setAttribute('aria-label', t('手寫草稿'));
  const ctx = canvas.getContext('2d')!;
  const id = 'learncore:sketch:' + qkey(q);
  const fid = 'learncore:formulas:' + qkey(q);
  const prior = stored<string>(id, '');
  if (typeof prior === 'string' && prior.startsWith('data:image/png;base64,')) {
    const img = new Image();
    img.onload = () => ctx.drawImage(img, 0, 0);
    img.src = prior;
  }
  const history: ImageData[] = [];
  let active: number | null = null,
    erase = false;
  const remember = () => {
    if (history.length >= 8) history.shift();
    history.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
  };
  const persist = () => {
    save(id, canvas.toDataURL('image/png'));
  };
  const point = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return [
      ((e.clientX - r.left) * canvas.width) / r.width,
      ((e.clientY - r.top) * canvas.height) / r.height,
    ] as const;
  };
  canvas.onpointerdown = (e) => {
    if (active !== null) return;
    remember();
    active = e.pointerId;
    canvas.setPointerCapture(e.pointerId);
    ctx.globalCompositeOperation = erase ? 'destination-out' : 'source-over';
    ctx.strokeStyle = '#344c62';
    ctx.lineWidth = erase ? 24 : 4;
    ctx.lineCap = 'round';
    const [x, y] = point(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 0.1, y);
    ctx.stroke();
  };
  canvas.onpointermove = (e) => {
    if (active === e.pointerId) {
      ctx.lineTo(...point(e));
      ctx.stroke();
    }
  };
  const end = (e: PointerEvent) => {
    if (active === e.pointerId) {
      active = null;
      persist();
    }
  };
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = end;
  const toolbar = el('div', '', 'row');
  toolbar.append(
    button(t('筆'), () => (erase = false)),
    button(t('橡皮擦'), () => (erase = true)),
    button(t('復原'), () => {
      const last = history.pop();
      if (last) {
        ctx.putImageData(last, 0, 0);
        persist();
      }
    }),
    button(t('清除'), () => {
      remember();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      persist();
    }),
  );
  const { wrap, value, reset } = mathInput(t('草稿公式'));
  const formulas = el('div', '', 'formula-notes');
  let items = stored<string[]>(fid, []);
  if (!Array.isArray(items)) items = [];
  const renderNotes = () => {
    mathJax()?.typesetClear?.([formulas]);
    formulas.replaceChildren();
    items.forEach((v, i) => {
      const row = el('div', '', 'row');
      row.append(
        el('span', '$' + String(v).replace(/\$/g, '') + '$'),
        button(t('移除'), () => {
          items.splice(i, 1);
          save(fid, items);
          renderNotes();
        }),
      );
      formulas.append(row);
    });
    typeset(formulas);
  };
  renderNotes();
  box.append(
    el('h2', t('手寫草稿')),
    toolbar,
    canvas,
    el('p', t('公式筆記（不影響正式作答）'), 'muted'),
    wrap,
    button(t('加入公式筆記'), () => {
      const v = value().trim();
      if (v) {
        items.push(v.slice(0, 250));
        save(fid, items);
        reset();
        renderNotes();
      }
    }),
    formulas,
  );
  return box;
}
function appendOriginal(card: HTMLElement, pack: Pack, q: Question) {
  const pages = q.source.pageAssets;
  if (bundled(pack.id) && pages?.length) {
    const panel = el('details', '', 'original-pages');
    const image = el('img');
    const full = link('', '');
    full.append(image);
    let page = (q.source.page ?? 1) - 1;
    const prev = button(t('上一頁'), () => show(page - 1));
    const next = button(t('下一頁'), () => show(page + 1));
    const counter = el('span');
    const error = el('p', '', 'muted');
    function show(n: number) {
      if (!pages?.[n]) return;
      page = n;
      prev.disabled = n === 0;
      next.disabled = n === pages.length - 1;
      counter.textContent = n + 1 + ' / ' + pages.length;
      image.alt = t('查看原卷') + ' ' + (n + 1);
      error.textContent = '';
      image.onerror = () => {
        error.textContent = '原卷載入失敗，請收合後再展開重試。';
      };
      full.href = image.src = './packs/assets/' + pack.id + '/' + pages[n];
    }
    panel.ontoggle = () => {
      if (panel.open) show(page);
    };
    const bar = el('div');
    bar.append(prev, counter, next);
    panel.append(el('summary', t('查看原卷圖表')), bar, error, full);
    card.append(panel);
  }
  if (q.source.url) {
    const original = link(
      t('查看原卷'),
      q.source.url + (q.source.page ? '#page=' + String(q.source.page + 1) : ''),
    );
    original.className = 'source-link original-link';
    card.append(original);
  }
}

// Keep answers only for this in-memory queue. Looking back must never enter the scoring path.
const partialPositions = new WeakMap<typeof results, Set<number>>();
const attemptIds = new WeakMap<typeof results, Map<number, string>>();
const drafts = new WeakMap<typeof results, Map<number, string | string[]>>();
const submittedAnswers = new WeakMap<Question[], Map<number, string | string[]>>();
function reviewButton(
  items: Question[],
  last: number,
  outcomes: (boolean | null)[],
  finished = false,
) {
  const bank = pack;
  return button(
    t(finished ? '回看最後一題' : '上一題'),
    () => {
      const modal = el('dialog', '', 'review-dialog');
      const bar = el('div', '', 'review-toolbar');
      const body = el('section', '', 'review-content');
      const counter = el('strong');
      const close = button(t('關閉'), () => {
        if (modal.close) modal.close();
        else modal.remove();
      });
      let index = last;
      let task: AbortController | undefined;
      const prev = button(t('上一題'), () => void show(index - 1));
      const next = button(t('下一題'), () => void show(index + 1));
      bar.append(prev, counter, next, close);
      modal.setAttribute('aria-label', t('回看題目'));
      modal.append(bar, body);
      root.append(modal);
      modal.onclose = () => {
        task?.abort();
        mathJax()?.typesetClear?.([modal]);
        modal.remove();
      };
      if (modal.showModal) modal.showModal();
      else modal.open = true;
      close.focus();
      async function show(i: number) {
        if (i < 0 || i > last) return;
        index = i;
        task?.abort();
        task = new AbortController();
        const { signal } = task;
        prev.disabled = i === 0;
        next.disabled = i === last;
        counter.textContent = i + 1 + ' / ' + items.length;
        mathJax()?.typesetClear?.([body]);
        body.replaceChildren(el('p', '載入中…'));
        body.scrollTop = 0;
        try {
          const item = items[i];
          const q = item.response ? item : await loadQuestion(bank, item, signal);
          if (signal.aborted || !modal.isConnected) return;
          const outcome = outcomes[i];
          const answer = submittedAnswers.get(items)?.get(i);
          const partial = partialPositions.get(outcomes)?.has(i);
          body.replaceChildren(
            el('p', sourceLabel(q), 'muted'),
            el(
              'strong',
              t(outcome === null ? '已跳過' : outcome ? '答對了' : partial ? '部分得分' : '答錯了'),
            ),
          );
          if (q.contentMode === 'pdf') body.append(paperPanel(q));
          else appendContent(body, bank, q);
          if (q.figure) body.append(scatterFigure(q.figure));
          appendOriginal(body, bank, q);
          const r = q.response;

          const format = (value: string | string[] | number) =>
            Array.isArray(value)
              ? value
                  .map((id) =>
                    r.type === 'single' || r.type === 'multiple'
                      ? String.fromCharCode(65 + r.options.findIndex((o) => o.id === id))
                      : id,
                  )
                  .join(' / ')
              : String(value);
          if (r.type === 'single' || r.type === 'multiple')
            r.options.forEach((o, j) =>
              body.append(el('p', String.fromCharCode(65 + j) + ' · ' + o.text)),
            );
          if (answer !== undefined && format(answer))
            body.append(el('p', t('你的答案') + ' · ' + format(answer), 'answer-value'));
          if (r.type !== 'manual')
            body.append(el('p', t('正確答案') + ' · ' + format(r.answer), 'answer-value'));
          typeset(body);
          const solution = el('div', '載入解答中…', 'solution-body');
          body.append(solution);
          const { body: text } = await loadSolution(bank, q, signal);
          if (signal.aborted || !modal.isConnected) return;
          solution.replaceChildren(
            el('h3', t('解析')),
            reading(text, (name) => bank.images?.[name]),
          );
          appendReviewNote(solution, bank, q);
          typeset(solution);
        } catch {
          if (!signal.aborted && modal.isConnected)
            body.append(
              el('p', '回看載入失敗，請確認連線。'),
              button(t('重試'), () => void show(i)),
            );
        }
      }
      void show(last);
    },
    'review-previous',
  );
}
function practice(newSession = false, loaded?: Question) {
  stopTimer();
  const current = pack;
  const pending = queue;
  if (!loaded && queue[pos] && !queue[pos].response) {
    clear();
    const status = el('p', '正在載入題目…', 'notice');
    root.append(
      status,
      button(
        '返回',
        () => {
          selectBank(current);
          home();
        },
        'back-button',
      ),
    );
    const index = pos;
    if (!bundled(current.id)) {
      void getBank(current.id)
        .then((full) => {
          if (!status.isConnected || pending !== queue || index !== pos) return;
          if (!full || full.version !== current.version)
            throw Error('題庫已更新或移除，請返回重新選擇。');
          const byId = new Map(full.questions.map((item) => [questionKey(item), item]));
          const questions = pending.map((item) => byId.get(questionKey(item)));
          if (questions.some((item) => !item)) throw Error('題目版本已變更，請重新選擇題庫。');
          pack = full;
          queue = questions as Question[];
          practice(newSession, queue[index]);
        })
        .catch((error) => {
          if (status.isConnected) status.textContent = '無法讀取自訂題庫。' + String(error);
        });
      return;
    }
    void loadQuestion(current, pending[index], readingSignal())
      .then((question) => {
        if (!status.isConnected || pending !== queue || index !== pos) return;
        practice(newSession, question);
      })
      .catch(() => {
        if (!status.isConnected) return;
        status.textContent = '題庫尚未下載或版本不符，請連線後重試。';
        root.append(button('重試', () => practice(newSession)));
      });
    return;
  }
  if (newSession && !sessionSave(0, false)) {
    selectBank(current);
    home();
    return;
  }
  const q = loaded ?? queue[pos];
  if (!q || (sessionMode === 'timed' && Date.now() >= deadline)) {
    finish();
    return;
  }
  clear();
  window.scrollTo(0, 0);
  root.classList.remove('browse-screen');
  root.classList.add('practice-screen');
  const h = el('header', '', 'practice-header'),
    nav = el('div', '', 'practice-nav');
  let awaitingWrite = false;
  const back = button(
    '×',
    () => {
      if (committed) {
        if (!checkpointSaved && !checkpoint()) {
          if (
            !window.confirm(
              '無法保存目前題次。仍要退出嗎？下次將從最近儲存的位置繼續，已寫入的作答紀錄會保留。',
            )
          )
            return;
          invalidateRetry(sessionKey());
          document.getElementById('storage-warning')?.remove();
          selectBank(pack);
          home();
          return;
        }
        pos++;
        if (pos >= queue.length || (sessionMode === 'streak' && outcome === false)) sessionClear();
      }
      home();
    },
    'back-button',
  );
  back.setAttribute('aria-label', t('返回題庫'));
  const subject = pack.subjects.find((s) => s.id === q.subject);
  const topic =
    subject?.topics.find((t) => t.id === q.topics[0])?.name ?? subject?.name ?? q.subject;
  const title = el('div', '', 'practice-title');
  title.append(el('strong', topic), el('span', subject?.name ?? q.subject, 'muted'));
  nav.append(back, title);
  const revisiting = pos < results.length;
  function rememberDraft(answer: string | string[]) {
    const entries = drafts.get(results) ?? new Map();
    entries.set(pos, answer);
    drafts.set(results, entries);
  }
  function moveTo(target: number) {
    if (target === pos || !nav.isConnected || awaitingWrite) return;
    if (committed && !checkpointSaved && !checkpoint()) return;
    if (!submitted) rememberDraft(getAnswer());
    pos = target;
    practice();
  }
  const previous = button(t('上一題'), () => moveTo(pos - 1), 'review-previous');
  const count = button(
    pos + 1 + ' / ' + queue.length,
    () => {
      const picker = el('dialog', '', 'review-dialog question-picker');
      const bar = el('div', '', 'review-toolbar');
      const grid = el('div', '', 'question-grid');
      const dismiss = () => {
        if (picker.close) picker.close();
        picker.remove();
        count.focus();
      };
      picker.oncancel = dismiss;
      picker.setAttribute('aria-label', t('選擇題目'));
      bar.append(el('strong', t('選擇題目')), button(t('關閉'), dismiss));
      // Do not create gaps in the saved sequence of answers.
      const last = Math.min(results.length, queue.length - 1);
      for (let i = 0; i <= last; i++) {
        const item = button(String(i + 1), () => {
          dismiss();
          moveTo(i);
        });
        const state =
          i === pos
            ? '目前題目'
            : i === results.length
              ? '繼續作答'
              : results[i] === null
                ? '已跳過'
                : '已作答';
        item.append(el('small', t(state)));
        if (i === pos) item.setAttribute('aria-current', 'step');
        grid.append(item);
      }
      picker.append(bar, grid);
      root.append(picker);
      if (picker.showModal) picker.showModal();
      else picker.open = true;
      grid.querySelector<HTMLButtonElement>('[aria-current]')?.focus();
    },
    'session-count',
  );
  count.setAttribute('aria-haspopup', 'dialog');
  count.setAttribute('aria-label', t('選擇題目') + ' ' + count.textContent);
  if (pos > 0) nav.append(previous);
  nav.append(count);
  h.append(nav);
  if (sessionMode === 'timed') {
    const tick = () => {
      const secs = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      count.textContent =
        Math.floor(secs / 60) +
        ':' +
        String(secs % 60).padStart(2, '0') +
        ' · ' +
        (pos + 1) +
        '/' +
        queue.length;
      if (!secs && !awaitingWrite) finish();
    };
    timer = window.setInterval(tick, 1000);
  }
  const bar = el('progress');
  bar.max = queue.length;
  bar.value = pos + 1;
  bar.setAttribute('aria-label', t('練習進度'));
  h.append(bar);
  root.append(h);
  const card = el('section', '', 'question-sheet');
  const source = el('div', '', 'question-meta');
  source.append(el('p', sourceLabel(q), 'source'));
  const r = q.response;
  source.append(
    el(
      'span',
      t(
        r.type === 'single'
          ? '單選題'
          : r.type === 'multiple'
            ? '多選題'
            : r.type === 'manual'
              ? '非選擇題'
              : '選填題',
      ),
      'type-label',
    ),
  );
  card.append(source);
  const visual = pictureOptions(q);
  const images = q.contentMode === 'pdf' ? [] : appendContent(card, pack, q);
  if (q.figure) card.append(scatterFigure(q.figure));
  let available = q.contentMode !== 'pdf' && !images.length,
    submitted = false,
    committed = false;
  let outcome: boolean | null = null;
  let partial = false;
  if (q.contentMode === 'pdf') {
    const panel = paperPanel(q);
    panel.addEventListener('paper-state', (e) => {
      available = (e as CustomEvent<boolean>).detail;
      controls.hidden = !available;
      update();
    });
    card.append(panel);
  }
  appendOriginal(card, pack, q);
  let board: HTMLElement | undefined;
  const scratchToggle = button(
    t('草稿'),
    () => {
      if (!board) {
        board = scratch(q);
        toolbar.after(board);
      }
      board.hidden = !board.hidden;
      scratchToggle.setAttribute('aria-expanded', String(!board.hidden));
    },
    'scratch-toggle',
  );
  scratchToggle.setAttribute('aria-expanded', 'false');
  scratchToggle.setAttribute('aria-label', t('手寫草稿 / 公式'));
  if (q.hint) {
    const hint = el('details');
    hint.append(el('summary', t('查看提示')), el('p', q.hint));
    card.append(hint);
  }
  const toolbar = el('div', '', 'question-tools');
  toolbar.append(scratchToggle);
  card.append(toolbar);
  const controls = el('div', '', 'answer-controls');
  controls.hidden = !available;
  const initial = drafts.get(results)?.get(pos) ?? submittedAnswers.get(queue)?.get(pos);
  let chosen: string[] = Array.isArray(initial) ? initial : [];
  if (revisiting) {
    const last =
      results[pos] === null
        ? '已跳過'
        : results[pos]
          ? '答對了'
          : partialPositions.get(results)?.has(pos)
            ? '部分得分'
            : '答錯了';
    card.append(el('p', t('上次結果') + ' · ' + t(last), 'muted'));
  }
  let getAnswer: () => string | string[] = () => chosen;
  let ready = () => chosen.length > 0;
  const result = el('section', '', 'result');
  const letters = (id: string) =>
    r.type === 'single' || r.type === 'multiple'
      ? String.fromCharCode(65 + r.options.findIndex((o) => o.id === id))
      : id;
  const choiceButtons: HTMLButtonElement[] = [];
  const choiceText = (o: { id: string; text: string }) =>
    q.visualOptions ? optionText(o.text, o.id) : o.text;
  if (r.type === 'single' || r.type === 'multiple') {
    controls.append(
      el(
        'p',
        t(r.type === 'multiple' ? '選擇所有正確選項' : '選擇一個答案'),
        'answer-caption muted',
      ),
    );
    const choices = el('div', '', 'choices' + (visual ? ' source-choices' : ''));
    for (const o of r.options) {
      const b = button(
        '',
        () => {
          if (submitted) return;
          chosen =
            r.type === 'single'
              ? [o.id]
              : chosen.includes(o.id)
                ? chosen.filter((x) => x !== o.id)
                : [...chosen, o.id];
          for (const item of choiceButtons)
            item.setAttribute('aria-pressed', String(chosen.includes(item.dataset.id!)));
          update();
        },
        'choice',
      );
      const label = choiceText(o);
      const mark = el('span', letters(o.id), 'choice-mark');
      mark.setAttribute('aria-hidden', 'true');
      b.append(mark);
      if (!visual) b.append(el('span', label, 'choice-content'));
      else b.append(el('span', '(' + o.id + ')', 'choice-content'));
      b.setAttribute(
        'aria-label',
        visual ? t('原卷選項 {n}', { n: o.id }) : '(' + o.id + ') ' + label,
      );
      b.dataset.id = o.id;
      b.setAttribute('aria-pressed', String(chosen.includes(o.id)));
      choices.append(b);
      choiceButtons.push(b);
    }
    controls.append(choices);
  } else if (r.type === 'slots') {
    controls.append(el('p', t('依題目格式逐格填寫數字、負號或正負號。'), 'answer-caption muted'));
    const grid = el('div', '', 'slots');
    const inputs = r.answer.map((_, i) => {
      const d = el('label', q.source.number + '-' + (i + 1));
      const field = el('input');
      field.maxLength = 1;
      field.value = chosen[i] ?? '';
      field.inputMode = 'text';
      field.autocomplete = 'off';
      field.setAttribute('aria-label', t('答題格 {n}', { n: i + 1 }));
      field.oninput = () => {
        field.value = field.value.replace(/[^0-9±−-]/g, '').slice(0, 1);
        if (field.value) inputs[i + 1]?.focus();
        update();
      };
      d.append(field);
      grid.append(d);
      return field;
    });
    const keyboard = el('div', '', 'slot-keyboard');
    let active = 0;
    inputs.forEach(
      (x, i) =>
        (x.onfocus = () => {
          active = i;
        }),
    );
    for (const k of ['7', '8', '9', '4', '5', '6', '1', '2', '3', '−', '0', '⌫', '±']) {
      const b = button(k, () => {
        if (k === '⌫') {
          if (!inputs[active].value && active > 0) active--;
          inputs[active].value = '';
          inputs[active].focus();
        } else {
          inputs[active].value = k;
          inputs[active].focus();
          if (active < inputs.length - 1) inputs[++active].focus();
        }
        update();
      });
      b.onpointerdown = (e) => e.preventDefault();
      keyboard.append(b);
    }
    controls.append(grid, keyboard);
    getAnswer = () => inputs.map((x) => x.value);
    ready = () => inputs.every((x) => /^[-−±0-9]$/.test(x.value));
  } else if (r.type === 'manual') {
    controls.append(el('p', t('寫出解題過程，再自行評閱。'), 'muted'));
    const input = el('textarea');
    input.setAttribute('aria-label', t('解題過程'));
    input.rows = 5;
    const sk = 'learncore:written:' + qkey(q);
    input.value = typeof initial === 'string' ? initial : stored<string>(sk, '');
    input.oninput = () => save(sk, input.value);
    controls.append(input);
    getAnswer = () => input.value;
    ready = () => true;
  } else {
    const { wrap, value } = mathInput(t('答案'), typeof initial === 'string' ? initial : '');
    controls.append(wrap);
    getAnswer = value;
    ready = () => !!value().trim();
    wrap.addEventListener('input', () => update());
    controls.addEventListener('click', () => update());
  }
  card.append(controls, result);
  root.append(card);
  let checkpointSaved = false;
  const checkpoint = (): boolean => {
    const key = sessionKey();
    try {
      const current = localStorage.getItem(key);
      if (current !== sessionSnapshot?.raw) {
        invalidateRetry(key);
        warning(sessionChanged);
        return false;
      }
      checkpointSaved =
        sessionMode === 'streak' && outcome === false
          ? writeSession(null, false)
          : sessionSave(results.length, false);
      if (checkpointSaved) return true;
    } catch {
      warning(describeIssue('LC-201'));
      return false;
    }
    const pending: NonNullable<typeof pendingSave> = { key, notice: null };
    pendingSave = pending;
    warning(describeIssue('LC-201'), () => {
      if (pendingSave === pending && card.isConnected && !checkpointSaved) checkpoint();
    });
    pending.notice = document.getElementById('storage-warning');
    return false;
  };
  const commitOutcome = () => {
    if (committed) return;
    committed = true;
    results[pos] = outcome;
    if (partialPositions.get(results)?.delete(pos)) partialCount--;
    if (partial) {
      partialCount++;
      const positions = partialPositions.get(results) ?? new Set<number>();
      partialPositions.set(results, positions.add(pos));
    }
    checkpointSaved = checkpoint();
  };
  const next = () => {
    if (awaitingWrite) return;
    commitOutcome();
    if (!checkpointSaved && !checkpoint()) return;
    pos++;
    if (sessionMode === 'streak' && outcome === false) {
      finish();
      return;
    }
    practice();
  };
  const setResult = (ok: boolean, credit?: number | null) => {
    if (committed || awaitingWrite) return;
    if (r.type === 'manual') {
      drafts.get(results)?.delete(pos);
      const answers = submittedAnswers.get(queue) ?? new Map();
      submittedAnswers.set(queue, answers.set(pos, getAnswer()));
    }
    outcome = ok;
    const bank = pack.id;
    const prior = reviews[oldKey(bank, q)];
    const at = Date.now();
    const row = {
      id: sessionId + ':' + pos + ':' + newSessionId(),
      bank,
      question: q.id,
      revision: q.revision,
      ok,
      at,
      credit: credit ?? Number(ok),
    };
    const replaceId = attemptIds.get(results)?.get(pos);
    const pending = 'learncore:pending:' + row.id;
    const protect = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    const lockControls = (locked: boolean) => {
      awaitingWrite = locked;
      back.disabled = locked;
      count.disabled = previous.disabled =
        locked || (sessionMode === 'streak' && outcome === false);
      actions.querySelectorAll('button').forEach((control) => (control.disabled = locked));
      result
        .querySelectorAll<HTMLButtonElement>('.row button')
        .forEach((control) => (control.disabled = locked));
    };
    const status = el('div', '', 'notice');
    status.setAttribute('role', 'alert');
    lockControls(true);
    let journaled = false;
    try {
      localStorage.setItem(pending, JSON.stringify({ row, prior, replaceId }));
      journaled = true;
    } catch {
      window.addEventListener('beforeunload', protect);
      status.textContent = '正在儲存作答，請勿離開。';
      result.prepend(status);
    }
    const persist = () =>
      void record(row, prior, replaceId)
        .then((conflict) => {
          if (journaled) clearJournal(pending);
          window.removeEventListener('beforeunload', protect);
          if (conflict) {
            status.replaceChildren(
              '其他分頁已提交本題，已保留先送出的答案。',
              button('重新載入進度', () => location.reload()),
            );
            result.prepend(status);
            return;
          }
          status.remove();
          const ids = attemptIds.get(results) ?? new Map();
          attemptIds.set(results, ids.set(pos, row.id));
          lockControls(false);
          commitOutcome();
          if (q.response.type === 'manual') next();
        })
        .catch((error) => {
          const reason =
            error?.name === 'QuotaExceededError' ? '儲存空間不足。' : '作答資料庫寫入失敗。';
          // Keep recovery controls with this question even if another warning replaces the global alert.
          if (!status.isConnected) result.prepend(status);
          const retry = button('重試儲存', () => {
            retry.disabled = true;
            status.textContent = '正在儲存作答，請勿離開。';
            persist();
          });
          status.replaceChildren(
            reason +
              (journaled
                ? '已保留暫存，可重試或重新開啟後恢復。'
                : '本題尚未儲存，請勿關閉頁面。釋出空間或恢復儲存權限後再試。'),
            retry,
          );
          retry.focus();
        });
    persist();
  };
  const actions = el('footer', '', 'actions practice-footer');
  // Skipping must show the same review even while an image or PDF is loading.
  const skip = button(t('跳過'), () => reveal(true), 'skip-button');
  const confirm = button(
    t(r.type === 'manual' ? '查看參考答案與評分原則' : '確認答案'),
    () => {
      if (available && ready()) reveal(false);
    },
    'primary',
  );
  const keep = button(
    t('不修改，下一題'),
    () => {
      drafts.get(results)?.delete(pos);
      pos++;
      practice();
    },
    'skip-button',
  );
  const alternate = revisiting && results[pos] !== null ? keep : skip;
  actions.append(alternate, confirm);
  root.append(actions);
  function update() {
    confirm.disabled = submitted || !available || !ready();
  }
  function reveal(skipped: boolean) {
    if (submitted) return;
    try {
      if (localStorage.getItem(sessionKey()) !== sessionSnapshot?.raw) {
        result.replaceChildren(
          el('p', sessionChanged, 'notice'),
          button('重新載入進度', () => location.reload()),
        );
        result.scrollIntoView({ block: 'nearest' });
        return;
      }
    } catch {
      // IndexedDB can still preserve the answer if localStorage is unavailable.
    }
    if (!skipped && r.type === 'number' && arithmetic(String(getAnswer())) === null) {
      window.alert(t('無法判讀數值，請檢查括號、乘除符號與數值範圍。這次未計分。'));
      return;
    }
    submitted = true;
    update();
    controls
      .querySelectorAll<HTMLElement>('.math-input')
      .forEach((w) => (w.dataset.locked = 'true'));
    controls.querySelectorAll('math-field').forEach((x) => ((x as MathField).readOnly = true));
    controls
      .querySelectorAll('button,input,textarea')
      .forEach(
        (x) => ((x as HTMLButtonElement | HTMLInputElement | HTMLTextAreaElement).disabled = true),
      );
    const answer = getAnswer();
    // Viewing the reference or skipping self-assessment does not submit the written answer.
    if (r.type === 'manual') rememberDraft(answer);
    else drafts.get(results)?.delete(pos);
    if (!skipped && r.type !== 'manual') {
      const answers = submittedAnswers.get(queue) ?? new Map();
      answers.set(pos, answer);
      submittedAnswers.set(queue, answers);
    }
    const credit = skipped ? null : score(q, answer);
    const ok = credit === 1;
    partial = isPartial(credit);
    if (r.type === 'manual' && !skipped) {
      result.append(el('h2', t('自行評閱')));

      const row = el('div', '', 'row');
      row.append(
        button(t('已掌握'), () => {
          setResult(true);
          next();
        }),
        button(t('需要複習'), () => {
          setResult(false);
          next();
        }),
      );
      result.append(row);
      actions.replaceChildren(
        alternate === keep ? keep : button(t('略過自評並前往下一題'), next, 'primary'),
      );
    } else {
      if (skipped) commitOutcome();
      result.append(
        el(
          'h2',
          t(skipped ? '已跳過' : ok ? '答對了' : partial ? '部分得分' : '答錯了'),
          skipped || partial ? '' : ok ? 'correct' : 'incorrect',
        ),
      );
      if (credit !== null && credit > 0 && credit < 1)
        result.append(el('p', Math.round(credit * 100) + '%'));
      if (r.type === 'single' || r.type === 'multiple') {
        for (const b of choiceButtons) {
          const id = b.dataset.id!;
          if (r.answer.includes(id)) b.dataset.evaluation = 'correct';
          else if (chosen.includes(id)) b.dataset.evaluation = 'incorrect';
        }
        const list = (ids: string[]) =>
          ids
            .map(
              (id) =>
                letters(id) +
                ' · ' +
                (visual
                  ? t('原卷') + ' (' + id + ')'
                  : choiceText(r.options.find((o) => o.id === id) ?? { id, text: id })),
            )
            .join('\n');
        if (!skipped)
          result.append(el('p', t('你的答案'), 'muted'), el('p', list(chosen), 'answer-value'));
        result.append(el('p', t('正確答案'), 'muted'), el('p', list(r.answer), 'answer-value'));
      } else if (r.type !== 'manual') {
        const ans = Array.isArray(r.answer) ? r.answer.join(' / ') : String(r.answer);
        result.append(el('p', t('正確答案'), 'muted'), el('p', ans, 'answer-value'));
      }
      if (q.source.answerUrl) result.append(link(t('官方答案'), q.source.answerUrl));
      actions.replaceChildren(button(t('下一題 →'), next, 'primary'));
      actions.firstElementChild?.setAttribute('aria-label', t('下一題'));
      if (!skipped) setResult(ok, credit);
    }
    if (r.type === 'manual' && q.source.rubricUrl)
      result.append(link(t('官方評分原則'), q.source.rubricUrl));
    const keyOnly = q.solutionStatus === 'answer-key';
    const explanation = el('section', '載入解答中…', 'solution-body');
    const bank = pack;
    const solutionSignal = readingSignal();
    const showSolution = async () => {
      explanation.textContent = '載入解答中…';
      try {
        const { body, metadata } = await loadSolution(bank, q, solutionSignal);
        if (!explanation.isConnected) return;
        explanation.replaceChildren(
          el(
            'h3',
            keyOnly
              ? '答案核對'
              : r.type === 'manual' && bundled(bank.id)
                ? '參考作答與解析'
                : t('解析'),
          ),
          reading(body, (name) => bank.images?.[name]),
        );
        if (keyOnly) explanation.append(el('p', '此題尚無逐步詳解。', 'muted'));
        if (metadata) {
          const check = metadata.checked
            ? '答案已比對大考中心答案檔'
            : q.response.type === 'manual'
              ? '自評題，請參照評分原則'
              : '答案尚未核對';
          const details = el('details', '', 'muted');
          details.append(
            el('summary', '來源與版本'),
            el('p', metadata.origin + ' · 版本 ' + metadata.version.slice(0, 12)),
          );
          explanation.append(el('p', check, 'muted'), details);
        } else if (bundled(bank.id))
          explanation.append(el('p', '此瀏覽器無法驗證解答檔案的完整性。', 'muted'));
        appendReviewNote(explanation, bank, q);
        typeset(explanation);
      } catch {
        explanation.replaceChildren(
          el('p', navigator.onLine ? '解答載入失敗' : '離線時找不到本題解答'),
          button('重試載入解答', showSolution),
        );
      }
    };
    result.append(explanation);
    void showSolution();
    if (bundled(pack.id) && q.concepts?.length && readingController)
      result.append(knowledgePanel(pack, q, typeset, readingController.signal));
    result.append(
      reportPanel({ bank: pack.id, version: pack.version, question: q.id, revision: q.revision }),
    );
    typeset(result);
    result.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
  update();
  typeset(card);
  if (images.length) {
    const status = el('p', t('載入題目圖文…'), 'muted');
    card.insertBefore(status, controls);
    void Promise.all(images.map((image) => image.decode()))
      .then(() => {
        if (!card.isConnected) return;
        available = true;
        controls.hidden = false;
        status.remove();
        update();
      })
      .catch(() => {
        status.textContent = t('圖文載入失敗，請重新載入。');
      });
  }
}
const url = new URLSearchParams(location.search).get('pack');
loadDefault()
  .then(async (p) => {
    try {
      if (await recoverInterrupted()) {
        location.reload();
        return;
      }
    } catch (error) {
      showRecovery(error);
      return;
    }
    loadLocalState();
    startBackupReminder();
    builtin = p;
    pack = p;
    try {
      const active = stored<string>('learncore:active-bank', '');
      if (active && active !== p.id)
        pack =
          (await collection((e) => e.id === active))[0] ??
          (await listBanks()).find((bank) => bank.id === active) ??
          p;
    } catch (e) {
      warning('無法讀取上次使用的題庫，已改用內建題庫。');
    }
    await refreshPapers();
    const refresh = () =>
      refreshProgress().catch(() => warning('無法讀取作答資料庫，請檢查瀏覽器權限。'));
    try {
      for (const key of Object.keys(localStorage).filter((k) =>
        k.startsWith('learncore:pending:'),
      )) {
        try {
          const { row, prior, replaceId } = JSON.parse(localStorage.getItem(key)!);
          if (
            !validEvent(row) ||
            key !== 'learncore:pending:' + row.id ||
            (prior !== undefined && !validReview(prior))
          )
            throw Error();
          if (await record(row, prior, replaceId)) warning('本題已有作答，已保留先送出的答案。');
          clearJournal(key);
        } catch {
          warning('有未能恢復的作答，已保留暫存。');
        }
      }
    } catch {
      warning('瀏覽器禁止使用本機暫存。');
    }
    await refresh();
    window.addEventListener('focus', () => void refresh());
    selectBank(pack);
    if (url) navigatorUI.preview(url);
    else home();
  })
  .catch((e) => {
    clear();
    root.append(
      el('h1', t('無法載入題庫')),
      el('p', String(e.message)),
      button(t('重試'), () => location.reload(), 'primary'),
    );
  });
setupUpdates();
