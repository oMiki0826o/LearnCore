import { setupUpdates } from './update.js';
import { appendContent } from './materials.js';
import { scatterFigure } from './figure.js';
import { t } from './i18n.js';
import { buildSession, questionKey, summary, type Scope, type Mode } from './session.js';
import { createNavigation } from './navigation.js';
import { listBanks } from './bank-store.js';

import { recordReview, type ReviewState } from './adaptive.js';
import { paperPanel, paperUrls } from './pdf.js';
import { collection, loadDefault } from './collection.js';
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
function typeset(node: HTMLElement) {
  const run = () => {
    if (node.isConnected)
      void mathJax()
        ?.typesetPromise?.([node])
        .catch(() => {});
  };
  const m = mathJax();
  if (m?.startup?.promise) void m.startup.promise.then(run).catch(() => {});
  else if (m?.typesetPromise) run();
  else window.addEventListener('load', run, { once: true });
}
function clear() {
  mathJax()?.typesetClear?.([root]);
  root.replaceChildren();
}
const key = 'learncore:attempts:v1';
function stored<T>(k: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(k) ?? 'null') ?? fallback;
  } catch {
    return fallback;
  }
}
function save(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
}
let attempts = stored<Record<string, boolean>>(key, {});
if (typeof attempts !== 'object' || Array.isArray(attempts)) attempts = {};
const reviewKey = 'learncore:review:v1';
let reviews = stored<ReviewState>(reviewKey, {});
if (!reviews || typeof reviews !== 'object' || Array.isArray(reviews)) reviews = {};
for (const [id, r] of Object.entries(reviews)) {
  if (
    !r ||
    ![r.attempts, r.correct, r.streak, r.lastAt, r.dueAt].every(Number.isFinite) ||
    r.attempts < 1 ||
    r.correct < 0 ||
    r.correct > r.attempts ||
    r.streak < 0 ||
    r.streak > r.correct
  )
    delete reviews[id];
}
let pack: Pack,
  builtin: Pack,
  queue: Question[] = [];
let pos = 0;
let sessionMode: Mode = 'exam',
  results: (boolean | null)[] = [];
let deadline = 0,
  timer: number | undefined;
const sessionKey = 'learncore:session:v2';
let readyPapers: string[] = [];
async function refreshPapers() {
  try {
    readyPapers = await paperUrls();
  } catch {
    readyPapers = [];
  }
}
const qkey = (q: Question) => pack.id + ':' + q.id + ':' + q.revision;
const known = (q: Question) => attempts[qkey(q)];
const themeKey = 'learncore:theme';
const preferred = () => (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
let theme = stored<string>(themeKey, 'light');
if (!['light', 'dark'].includes(theme)) theme = 'light';
function applyTheme() {
  const appearance = theme === 'system' ? preferred() : theme;
  document.documentElement.dataset.theme = appearance;
  document
    .querySelector('meta[name=theme-color]')
    ?.setAttribute('content', appearance === 'dark' ? '#1d2730' : '#f2f1ed');
}
applyTheme();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
function stopTimer() {
  if (timer !== undefined) {
    window.clearInterval(timer);
    timer = undefined;
  }
}
function sessionSave(nextPos = pos) {
  save(sessionKey, {
    pack: pack.id,
    version: pack.version,
    ids: queue.map(questionKey),
    pos: nextPos,
    results,
    mode: sessionMode,
    deadline,
  });
}
function sessionClear() {
  queue = [];
  pos = 0;
  results = [];
  deadline = 0;
  stopTimer();
  save(sessionKey, null);
}
function restoreSession() {
  const s = stored<{
    pack: string;
    version: string;
    ids: string[];
    pos: number;
    results: (boolean | null)[];
    mode: Mode;
    deadline: number;
  } | null>(sessionKey, null);
  if (
    !s ||
    s.pack !== pack.id ||
    s.version !== pack.version ||
    !Array.isArray(s.ids) ||
    !Array.isArray(s.results) ||
    !Number.isInteger(s.pos) ||
    s.pos < 0 ||
    s.pos >= s.ids.length ||
    s.results.length !== s.pos ||
    !s.results.every((x) => x === null || typeof x === 'boolean') ||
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
  queue = qs as Question[];
  pos = s.pos;
  results = s.results;
  sessionMode = s.mode;
  deadline = s.deadline;
}
function home() {
  stopTimer();
  navigatorUI.render();
}
function activate(p: Pack | null) {
  sessionClear();
  pack = p ?? builtin;
  save('learncore:active-bank', pack.id);
  navigatorUI.reset();
}
function start(scope: Scope, mode: Mode, count: number) {
  const a: Record<string, boolean> = {},
    r: ReviewState = {};
  for (const q of pack.questions) {
    const k = questionKey(q);
    if (typeof known(q) === 'boolean') a[k] = known(q)!;
    if (reviews[qkey(q)]) r[k] = reviews[qkey(q)];
  }
  const qs = buildSession(pack.questions, a, r, {
    scope: { ...scope, readyPapers },
    mode,
    count,
    now: Date.now(),
  });
  if (!qs.length) return false;
  queue = qs;
  pos = 0;
  results = [];
  sessionMode = mode;
  deadline = mode === 'timed' ? Date.now() + 15 * 60_000 : 0;
  sessionSave();
  practice();
  return true;
}
function finish() {
  stopTimer();
  const s = summary(results),
    total = queue.length;
  sessionClear();
  clear();
  root.classList.remove('practice-screen');
  root.classList.add('browse-screen');
  const box = el('section', '', 'finish-panel');
  box.append(
    el('div', '✓', 'finish-icon'),
    el('h1', t('本次練習結束')),
    el('p', t('{done} / {total} 題已完成', { done: s.total, total }), 'muted'),
  );
  const grid = el('div', '', 'stat-grid');
  for (const [n, label] of [
    [s.correct, '答對'],
    [s.wrong, '答錯'],
    [s.skipped, '跳過'],
  ] as const) {
    const d = el('div', '', 'stat-tile');
    d.append(el('strong', String(n)), el('span', t(label), 'muted'));
    grid.append(d);
  }
  box.append(grid, button(t('返回題庫'), home, 'primary big-action'));
  root.append(box);
}
const navigatorUI = createNavigation({
  root,
  pack: () => pack,
  builtin: () => builtin,
  readyPapers: () => readyPapers,
  refreshPapers,
  known,
  due: (q) => !!reviews[qkey(q)] && reviews[qkey(q)].dueAt <= Date.now(),
  start,
  resume: () => {
    if (!queue[pos]) return false;
    practice();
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
function mathInput(label: string) {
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
  wrap.append(input, kb, nums);
  return { wrap, input };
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
  const { wrap, input } = mathInput(t('草稿公式'));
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
      const v = input.value.trim();
      if (v) {
        items.push(v.slice(0, 250));
        save(fid, items);
        input.value = '';
        input.dispatchEvent(new Event('input'));
        renderNotes();
      }
    }),
    formulas,
  );
  return box;
}
function practice() {
  stopTimer();
  const q = queue[pos];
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
  const back = button(
    '×',
    () => {
      if (committed) {
        pos++;
        if (pos >= queue.length || (sessionMode === 'streak' && outcome === false)) sessionClear();
        else sessionSave();
      }
      home();
    },
    'back-button',
  );
  back.setAttribute('aria-label', t('返回題庫'));
  const subject = pack.subjects.find((s) => s.id === q.subject);
  const topic = subject?.topics.find((t) => t.id === q.topics[0])?.name ?? subject?.name ?? q.subject;
  const title = el('div', '', 'practice-title');
  title.append(el('strong', topic), el('span', subject?.name ?? q.subject, 'muted'));
  const count = el('span', pos + 1 + ' / ' + queue.length, 'session-count');
  nav.append(back, title, count);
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
      if (!secs) finish();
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
  const visual = q.contentMode === 'pdf' || q.visualOptions;
  const images = q.contentMode === 'pdf' ? [] : appendContent(card, pack, q);
  if (q.figure) card.append(scatterFigure(q.figure));
  let available = q.contentMode !== 'pdf' && !images.length,
    submitted = false,
    committed = false;
  let outcome: boolean | null = null;
  if (q.contentMode === 'pdf') {
    const panel = paperPanel(q);
    panel.addEventListener('paper-state', (e) => {
      available = (e as CustomEvent<boolean>).detail;
      controls.hidden = !available;
      update();
    });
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
  const board = scratch(q),
    scratchToggle = button(
      t('草稿'),
      () => {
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
  card.append(toolbar, board);
  const controls = el('div', '', 'answer-controls');
  controls.hidden = !available;
  let chosen: string[] = [];
  let getAnswer: () => string | string[] = () => chosen;
  let ready = () => chosen.length > 0;
  const result = el('section', '', 'result');
  const letters = (id: string) =>
    r.type === 'single' || r.type === 'multiple'
      ? String.fromCharCode(65 + r.options.findIndex((o) => o.id === id))
      : id;
  const choiceButtons: HTMLButtonElement[] = [];
  if (r.type === 'single' || r.type === 'multiple') {
    controls.append(
      el('p', t(r.type === 'multiple' ? '選擇所有正確選項' : '選擇一個答案'), 'answer-caption muted'),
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
      const mark = el('span', letters(o.id), 'choice-mark');
      mark.setAttribute('aria-hidden', 'true');
      b.append(mark);
      if (!visual) b.append(el('span', o.text, 'choice-content'));
      else b.append(el('span', '(' + o.id + ')', 'choice-content'));
      b.setAttribute('aria-label', visual ? t('原卷選項 {n}', { n: o.id }) : '(' + o.id + ') ' + o.text);
      b.dataset.id = o.id;
      b.setAttribute('aria-pressed', 'false');
      choices.append(b);
      choiceButtons.push(b);
    }
    controls.append(choices);
  } else if (r.type === 'slots') {
    controls.append(el('p', t('依題目格式逐格填寫數字或負號。'), 'answer-caption muted'));
    const grid = el('div', '', 'slots');
    const inputs = r.answer.map((_, i) => {
      const d = el('label', q.source.number + '-' + (i + 1));
      const field = el('input');
      field.maxLength = 1;
      field.inputMode = 'text';
      field.autocomplete = 'off';
      field.setAttribute('aria-label', t('答題格 {n}', { n: i + 1 }));
      field.oninput = () => {
        field.value = field.value.replace(/[^0-9−-]/g, '').slice(0, 1);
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
    for (const k of ['7', '8', '9', '4', '5', '6', '1', '2', '3', '−', '0', '⌫']) {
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
    ready = () => inputs.every((x) => /^[-−0-9]$/.test(x.value));
  } else if (r.type === 'manual') {
    controls.append(el('p', t('寫出解題過程，再自行評閱。'), 'muted'));
    const input = el('textarea');
    input.setAttribute('aria-label', t('解題過程'));
    input.rows = 5;
    const sk = 'learncore:written:' + qkey(q);
    input.value = stored<string>(sk, '');
    input.oninput = () => save(sk, input.value);
    controls.append(input);
    ready = () => true;
  } else {
    const { wrap, input } = mathInput(t('答案'));
    controls.append(wrap);
    getAnswer = () => input.value;
    ready = () => !!input.value.trim();
    input.addEventListener('input', () => update());
    controls.addEventListener('click', () => update());
  }
  card.append(controls, result);
  root.append(card);
  const commitOutcome = () => {
    if (committed) return;
    committed = true;
    results.push(outcome);
    if (sessionMode === 'streak' && outcome === false) save(sessionKey, null);
    else sessionSave(pos + 1);
  };
  const next = () => {
    commitOutcome();
    pos++;
    if (sessionMode === 'streak' && outcome === false) {
      finish();
      return;
    }
    practice();
  };
  const setResult = (ok: boolean) => {
    outcome = ok;
    attempts[qkey(q)] = ok;
    save(key, attempts);
    reviews[qkey(q)] = recordReview(reviews[qkey(q)], ok, Date.now());
    save(reviewKey, reviews);
    commitOutcome();
  };
  const actions = el('footer', '', 'actions practice-footer');
  const skip = button(
    t('跳過'),
    () => {
      if (!available) {
        next();
        return;
      }
      reveal(true);
    },
    'skip-button',
  );
  const confirm = button(
    t(r.type === 'manual' ? '查看評分原則' : '確認答案'),
    () => {
      if (available && ready()) reveal(false);
    },
    'primary',
  );
  actions.append(skip, confirm);
  root.append(actions);
  function update() {
    confirm.disabled = submitted || !available || !ready();
  }
  function reveal(skipped: boolean) {
    if (submitted) return;
    submitted = true;
    update();
    controls.querySelectorAll('math-field').forEach((x) => ((x as MathField).readOnly = true));
    controls
      .querySelectorAll('button,input,textarea')
      .forEach((x) => ((x as HTMLButtonElement | HTMLInputElement | HTMLTextAreaElement).disabled = true));
    const credit = skipped ? null : score(q, getAnswer());
    const ok = credit === 1;
    if (r.type === 'manual' && !skipped) {
      result.append(el('h2', t('自行評閱')));
      if (q.source.rubricUrl) result.append(link(t('官方評分原則'), q.source.rubricUrl));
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
      actions.replaceChildren(button(t('下一題'), next, 'primary'));
    } else {
      if (!skipped) setResult(ok);
      else commitOutcome();
      result.append(
        el(
          'h2',
          t(skipped ? '已跳過' : ok ? '答對了' : '答錯了'),
          skipped ? '' : ok ? 'correct' : 'incorrect',
        ),
      );
      if (credit !== null && credit > 0 && credit < 1)
        result.append(el('p', t('部分得分') + ' · ' + Math.round(credit * 100) + '%'));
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
                (visual ? t('原卷') + ' (' + id + ')' : (r.options.find((o) => o.id === id)?.text ?? id)),
            )
            .join('\n');
        if (!skipped) result.append(el('p', t('你的答案'), 'muted'), el('p', list(chosen), 'answer-value'));
        result.append(el('p', t('正確答案'), 'muted'), el('p', list(r.answer), 'answer-value'));
      } else if (r.type !== 'manual') {
        const ans = Array.isArray(r.answer) ? r.answer.join(' / ') : String(r.answer);
        result.append(el('p', t('正確答案'), 'muted'), el('p', ans, 'answer-value'));
      }
      if (q.source.answerUrl) result.append(link(t('官方答案'), q.source.answerUrl));
      actions.replaceChildren(button(t('下一題 →'), next, 'primary'));
      actions.firstElementChild?.setAttribute('aria-label', t('下一題'));
    }
    const keyOnly = q.solutionStatus === 'answer-key';
    result.append(el('h3', t(keyOnly ? '答案核對' : '解析')), el('p', q.solution));
    if (!keyOnly && q.solutionStatus === 'draft') result.append(el('p', t('解析尚待複核'), 'muted'));
    typeset(result);
    result.scrollIntoView({ block: 'start', behavior: 'smooth' });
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
    builtin = p;
    pack = p;
    try {
      const active = stored<string>('learncore:active-bank', '');
      if (active && active !== p.id)
        pack =
          (await collection((e) => e.id === active))[0] ??
          (await listBanks()).find((b) => b.id === active) ??
          p;
    } catch (e) {
      console.warn('Using bundled bank', e);
    }
    await refreshPapers();
    restoreSession();
    const now = Date.now();
    for (const q of pack.questions) {
      const id = qkey(q);
      if (!reviews[id] && typeof attempts[id] === 'boolean') {
        reviews[id] = { ...recordReview(undefined, attempts[id], now), dueAt: now };
      }
    }
    save(reviewKey, reviews);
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
