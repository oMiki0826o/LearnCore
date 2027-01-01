import { describeIssue, issues } from './issues.js';
import { pageHistory, swipeBack } from './page-history.js';
import { announcements } from './announcements.js';
import { chapterBrowser } from './chapter-browser.js';
import { installGuide, information, shareFile } from './extras.js';
import { offlineControls, bankBytes, checkedAnswers } from './collection.js';
import { compareEvents, questionHistory, warning } from './learning.js';
import {
  additionalCategories,
  outlines,
  belongs,
  categories,
  families,
  categoryMatches,
  examFamily,
  examCollections,
  examLabels,
  courses,
  courseMatches,
  disciplineTopics,
  type Course,
  type Category,
  type ExamFamily,
} from './catalog.js';
import { t, language, setLanguage } from './i18n.js';
import { storePaper, removePaper } from './pdf.js';
import { paperKey, type Pack, type Question, type Subject } from './core.js';
import {
  isPartial,
  eligible,
  scoped,
  scopeCounts,
  completePaper,
  topicGroups,
  type Scope,
  type Mode,
  type TopicGroup,
} from './session.js';
import { fileImport, folderImport, fetchImport, validateReplacement } from './bank-import.js';
import { collection, bundled, bundledFamilies, bundledSubjects } from './collection.js';
import { indexTopics, indexQuestions } from './curriculum.js';
import {
  bankListState,
  recoveryFile,
  getBank,
  listBanks,
  putBank,
  deleteBank,
  rollbackState,
  rollbackBank,
} from './bank-store.js';
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', cls = '') => {
  const e = document.createElement(tag);
  e.textContent = text;
  e.className = cls;
  return e;
};
const btn = (text: string, fn: () => void, cls = '') => {
  const b = el('button', text, cls);
  b.type = 'button';
  b.onclick = fn;
  return b;
};
type Tab = 'study' | 'years' | 'stats' | 'settings';
type Route = {
  tab: Tab;
  details?: Pack;
  restorable?: boolean;
  news?: boolean;
  outline?: { subject: string; title: string; parent?: string };
  expandedNews?: boolean;
  subject?: string;
  group?: string;
  topic?: string;
  year?: number;
  paper?: boolean;
  category?: Category;
  course?: string;
  family?: ExamFamily;
  examKey?: string;
  subjects?: string[];
};
type Ports = {
  root: HTMLElement;
  pack: () => Pack;
  builtin: () => Pack;
  readyPapers: () => readonly string[];
  refreshPapers: () => Promise<void>;
  credit: (q: Question, bank: string) => number | undefined;
  attempts: (q: Question, bank: string) => number;
  known: (q: Question, bank?: string) => boolean | undefined;
  due: (q: Question, bank?: string) => boolean;
  start: (scope: Scope, mode: Mode, count: number) => boolean;
  resume: () => boolean;
  canResume: () => boolean;
  activate: (p: Pack | null) => void;
  theme: () => string;
  toggleTheme: () => void;
  clear: () => void;
};
const icons: Record<string, string> = {
  algebra: 'M7 20c4 0 4-6 6-12 1-4 2-5 5-5 M8 11h10',
  geometry: 'M3 20L12 4l9 16z M9 20a5 5 0 0 0-3-4',
  data: 'M3 20h18 M5 17V9h3v8 M11 17V4h3v13 M17 17v-6h3v6',
  matrix: 'M5 3H3v18h2 M19 3h2v18h-2 M8 7h2 M14 7h2 M8 12h2 M14 12h2 M8 17h2 M14 17h2',
  study: 'M3 5h7v14H3z M10 5h7v14h-7 M17 6l4-1 3 14-4 1z',
  years: 'M4 6h16v15H4z M4 10h16 M8 3v5 M16 3v5',
  stats: 'M4 20h16 M5 16v-5 M11 16V5 M17 16V8',
  settings: 'M4 7h16 M4 12h16 M4 17h16 M8 4v6 M16 9v6 M10 14v6',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  mixed: 'M3 6h3c5 0 7 12 12 12h3 M17 14l4 4-4 4 M3 18h3c5 0 7-12 12-12h3 M17 2l4 4-4 4',
  timed: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 7v5l4 2',
  streak: 'M13 2c2 5-4 6-2 10 2 1 4-1 4-3 4 4 5 8 1 11-4 3-11 1-11-5 0-4 4-7 8-13z',
  adaptive: 'M4 8a8 8 0 1 1 0 8 M4 3v5h5 M12 8v4l3 2',
  wrong: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 7v6 M12 16v1',
  exam: 'M5 3h10l4 4v14H5z M14 3v5h5 M8 12h8 M8 16h8',
  search: 'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14 M15 15l5 5',
};
function icon(name: string) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.65');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(svg.namespaceURI, 'path');
  p.setAttribute('d', icons[name] ?? icons.exam);
  svg.append(p);
  return svg;
}
const topicIcons: Record<string, string> = {
  numbers: 'numbers',
  polynomial: 'algebra',
  exponents: 'exponents',
  sequence: 'sequence',
  'line-circle': 'geometry',
  inequality: 'inequality',
  combinatorics: 'combinatorics',
  probability: 'probability',
  statistics: 'data',
  trig: 'trig',
  'plane-vector': 'vector',
  'space-vector': 'vector',
  'space-geometry': 'cube',
  matrix: 'matrix',
  equations: 'equations',
};
Object.assign(icons, {
  chinese: 'M4 4h16v16H4z M7 9h10 M12 6v11 M8 10c1 4 4 6 8 7 M16 10c-1 4-4 6-8 7',
  english: 'M3 19L9 5l6 14 M5 14h8 M17 11h4 M17 15h4 M17 19h4',
  math: 'M4 6h16 M4 12h16 M4 18h16 M8 3v6 M16 15v6',
  custom: 'M3 7h18v13H3z M3 7l3-4h12l3 4 M10 13h4 M12 11v4',
  numbers: 'M4 8h16 M4 16h16 M9 4L7 20 M17 4l-2 16',
  exponents: 'M3 10l10 10 M13 10L3 20 M15 4h4v3h-4v4h4',
  sequence: 'M4 16h2 M10 12h2 M16 8h2 M4 20L20 4',
  inequality: 'M16 5L5 11l11 6 M5 21h14',
  combinatorics: 'M4 4h4v4H4z M16 4h4v4h-4z M10 16h4v4h-4z M6 8l6 8 6-8',
  probability: 'M5 3h14l2 2v14l-2 2H5l-2-2V5z M7 7h.1 M12 12h.1 M17 17h.1',
  trig: 'M2 12c4-13 6-13 10 0s6 13 10 0',
  vector: 'M4 20L20 4 M12 4h8v8',
  cube: 'M12 3l9 5v9l-9 5-9-5V8z M3 8l9 5 9-5 M12 13v9',
  equations: 'M4 9h16 M4 15h16',
  done: 'M5 12l4 4L19 6',
  resume: 'M7 4l13 8-13 8z',
  folder: 'M3 6h7l2 2h9v12H3z',
});
Object.assign(icons, {
  science: 'M9 3h6 M10 3v7l-6 9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2l-6-9V3 M7 15h10',
  social: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M3 12h18 M12 3c-5 5-5 13 0 18 M12 3c5 5 5 13 0 18',
  physics: 'M12 2v20 M2 12h20 M5 5l14 14 M19 5L5 19',
  chemistry: 'M9 3h6 M10 3v7l-6 9h16l-6-9V3 M7 15h10',
  biology: 'M5 20c0-10 3-15 15-16 0 12-6 16-15 16 M5 20l9-9',
  'earth-science':
    'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M3 12h18 M12 3c-5 5-5 13 0 18 M12 3c5 5 5 13 0 18',
  history: 'M3 9l9-6 9 6H3 M6 10v9 M12 10v9 M18 10v9 M3 21h18',
  geography: 'M4 20l5-16 6 16 5-16 M4 20l5-3 6 3 5-3',
  civics: 'M12 3v18 M4 7h16 M6 7l-4 8h8z M18 7l-4 8h8z',
  'math-a': icons.math,
  'math-b': icons.math,
  'math-jia': icons.math,
  'math-yi': icons.math,
  'chinese-writing': icons.chinese,
});
function iconBox(name: string) {
  const i = el('span', '', 'icon-box');
  i.append(icon(name));
  return i;
}
export function createNavigation(p: Ports) {
  async function availableBanks(category?: Category) {
    const local = await listBanks().catch(() => {
      warning(describeIssue('LC-101'));
      return [];
    });
    if (category === 'custom') return local.filter((b) => !bundled(b.id));
    const included = await collection(
      (e) => !category || e.subjects.some((s) => belongs(category, s)),
    );
    return [...included, ...local.filter((b) => !bundled(b.id))];
  }
  let route: Route = { tab: 'study' };
  let renderId = 0;
  let notice = '';
  let displayed = p.pack();
  let inPractice = false;
  let restoring = false;
  const pages = pageHistory(
    p.root,
    () => render(),
    () => (inPractice ? undefined : capture()),
  );
  let clicked: HTMLElement | null = null;
  p.root.addEventListener(
    'click',
    (event) => {
      clicked =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>('button,a,summary')
          : null;
      const trigger = clicked;
      setTimeout(() => {
        if (clicked === trigger) clicked = null;
      }, 0);
    },
    true,
  );
  function capture() {
    const previous = route;
    const bank = displayed;
    const y = window.scrollY;
    const control = clicked ?? document.activeElement;
    const key = (element: Element) =>
      [
        element.tagName,
        element.getAttribute('aria-label') ??
          element.querySelector('strong')?.textContent ??
          element.textContent,
      ].join('|');
    const controls = () => Array.from(p.root.querySelectorAll<HTMLElement>('button,a,summary'));
    const focusKey = control && p.root.contains(control) ? key(control) : undefined;
    const occurrence = focusKey
      ? controls()
          .filter((item) => key(item) === focusKey)
          .indexOf(control as HTMLElement)
      : -1;
    const opened = [...p.root.querySelectorAll('details[open]>summary')].map(
      (el) => el.textContent,
    );
    return () => {
      if (inPractice) {
        restoring = true;
        p.root.querySelector<HTMLButtonElement>('.back-button')?.click();
        restoring = false;
        inPractice = false;
      }
      route = previous;
      if (bank && bank.id !== p.pack().id && (route.subject || route.course)) p.activate(bank);
      render();
      const token = renderId;
      // The announcement list and bank cards arrive independently. Do not let
      // browser scroll anchoring offset our saved position as either expands.
      const observer = new MutationObserver(resume);
      let frame = 0;
      let finished = false;
      function stop() {
        finished = true;
        cancelAnimationFrame(frame);
        observer.disconnect();
        for (const event of ['pointerdown', 'keydown', 'wheel', 'touchstart'])
          window.removeEventListener(event, stop, true);
      }
      function resume() {
        if (finished || renderId !== token) return stop();
        for (const summary of p.root.querySelectorAll('details>summary')) {
          if (opened.includes(summary.textContent))
            (summary.parentElement as HTMLDetailsElement).open = true;
        }
        const target = focusKey
          ? controls().filter((item) => key(item) === focusKey)[occurrence]
          : undefined;
        if (target && document.activeElement !== target) target.focus({ preventScroll: true });
        window.scrollTo(0, y);
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          if (renderId !== token) return stop();
          window.scrollTo(0, y);
          if (
            (!focusKey || target) &&
            Math.abs(window.scrollY - y) < 2 &&
            !p.root.querySelector('[aria-busy="true"]')
          )
            stop();
        });
      }
      for (const event of ['pointerdown', 'keydown', 'wheel', 'touchstart'])
        window.addEventListener(event, stop, true);
      observer.observe(p.root, { childList: true, subtree: true });
      setTimeout(stop, 3000);
      resume();
    };
  }
  function remember() {
    pages.push(capture());
  }
  swipeBack(p.root, () => {
    const button = p.root.querySelector<HTMLButtonElement>(
      '.page-head .icon-button,.back-button,.finish-panel .big-action',
    );
    if (button) button.click();
    else if (!inPractice) pages.back();
  });
  const go = (r: Route) => {
    if (
      !restoring &&
      !(r.tab === route.tab && Object.keys(r).length === 1 && Object.keys(route).length === 1)
    )
      remember();
    route = r;
    render();
  };
  const scopeOf = (subject: Subject, extra: Partial<Scope> = {}): Scope => ({
    subject: subject.id,
    family: route.family,
    ...extra,
  });
  const direct = (scope: Scope) =>
    eligible(p.pack().questions, { ...scope, readyPapers: p.readyPapers() });
  const all = (scope: Scope) => scoped(p.pack().questions, scope);
  const countLabel = (scope: Scope, bank = p.pack()) => {
    const { total, available } = scopeCounts(bank.questions, {
      ...scope,
      readyPapers: p.readyPapers(),
    });
    return t('{total} 題收錄 · {available} 題可練習', { total, available });
  };
  const bankSuffix = (bank: Pack) => (bundled(bank.id) ? '' : ' · ' + bank.id);
  const bankLabel = (scope: Scope, bank: Pack) => countLabel(scope, bank) + bankSuffix(bank);
  const counts = (qs: Question[]) => ({
    total: qs.length,
    seen: qs.filter((q) => typeof p.known(q) === 'boolean').length,
    correct: qs.filter((q) => p.known(q) === true).length,
    wrong: qs.filter((q) => p.known(q) === false).length,
  });
  function progress(qs: Question[]) {
    const c = counts(qs),
      pct = c.total ? Math.round((c.seen / c.total) * 100) : 0;
    const bar = el('progress');
    bar.max = 100;
    bar.value = pct;
    bar.setAttribute('aria-label', t('{n}% 完成率', { n: pct }));
    const row = el('div', '', 'progress-row');
    row.append(
      bar,
      el(
        'span',
        t('{n}% 完成率', { n: pct }) +
          (c.seen ? ' · ' + t('{n}% 正確率', { n: Math.round((100 * c.correct) / c.seen) }) : ''),
      ),
    );
    return row;
  }
  function top(title: string, back?: () => void, sub?: string) {
    const h = el('header', '', 'page-head');
    const row = el('div', '', 'page-title');
    if (back) {
      const b = btn(
        '',
        () => {
          if (!pages.back()) back();
        },
        'icon-button',
      );
      b.setAttribute('aria-label', t('返回'));
      b.append(icon('back'));
      row.append(b);
    }
    const copy = el('div');
    copy.append(el('h1', title));
    if (sub) copy.append(el('p', sub, 'muted'));
    row.append(copy);
    h.append(row);
    p.root.append(h);
  }
  function card(
    title: string,
    subtitle: string,
    action: () => void,
    symbol: string,
    qs?: Question[],
  ) {
    const b = btn('', action, 'browse-card');
    const row = el('div', '', 'browse-card-row'),
      badge = el('span', /^\d+$/.test(symbol) ? symbol : '', 'subject-icon');
    if (icons[symbol] || !/^\d+$/.test(symbol)) {
      badge.textContent = '';
      badge.append(icon(symbol));
    }
    const body = el('div', '', 'browse-card-text');
    body.append(el('strong', title), el('span', subtitle, 'muted'));
    row.append(badge, body, icon('next'));
    b.append(row);
    if (qs) b.append(progress(qs));
    return b;
  }
  function nav() {
    const n = el('nav', '', 'bottom-nav');
    n.setAttribute('aria-label', t('主要導覽'));
    for (const [tab, label] of [
      ['study', '練習'],
      ['years', '歷屆'],
      ['stats', '統計'],
      ['settings', '設定'],
    ] as const) {
      const b = btn('', () => go({ tab }));
      b.append(icon(tab), el('span', t(label)));
      b.setAttribute('aria-label', t(label));
      if (route.tab === tab) b.setAttribute('aria-current', 'page');
      n.append(b);
    }
    p.root.append(n);
  }
  function modes(scope: Scope) {
    const section = el('section', '', 'mode-section');
    section.append(el('h2', t('練習模式')));
    const row = el('div', '', 'mode-grid');
    for (const [m, label] of [
      ['mixed', '混合'],
      ['timed', '計時'],
      ['streak', '一錯即止'],
      ['adaptive', '適性'],
    ] as const) {
      const b = btn('', () => launch(scope, m, 20), 'mode-button');
      b.append(iconBox(m), el('span', t(label)));
      b.disabled = !direct(scope).length;
      row.append(b);
    }
    section.append(row);
    return section;
  }
  function launch(scope: Scope, mode: Mode, count: number) {
    if (!p.start(scope, mode, count)) {
      notice = mode === 'adaptive' ? '目前沒有到期複習或新題。' : '此範圍沒有可作答的題目。';
      render();
    }
  }
  function paperManager(items: Question[]) {
    const papers = new Map(
      items
        .filter((q) => q.contentMode === 'pdf' && q.source.url)
        .map((q) => [paperKey(q.source), q.source]),
    );
    if (!papers.size) return;
    const section = el('section', '', 'import-panel');
    section.append(
      el('h2', t('準備原卷')),
      el('p', t('從來源網站下載試卷 PDF，再選取檔案。原卷只儲存在此裝置。'), 'muted'),
    );
    for (const [key, s] of papers) {
      const url = s.url!;
      const row = el('div', '', 'paper-row'),
        link = el('a', String(s.year) + ' · ' + new URL(url).hostname, 'source-link');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      row.append(link);
      const status = el('p', '', 'muted');
      status.setAttribute('role', 'status');
      async function update(work: () => Promise<unknown>) {
        try {
          status.textContent = t('驗證中…');
          await work();
          await p.refreshPapers();
          render();
        } catch (error) {
          status.textContent = String(error);
        }
      }
      if (p.readyPapers().includes(key))
        row.append(btn(t('移除原卷'), () => void update(() => removePaper(key))));
      else {
        const file = el('input');
        file.type = 'file';
        file.accept = '.pdf,application/pdf';
        file.setAttribute('aria-label', t('匯入原卷') + ' ' + s.year);
        file.hidden = true;
        file.onchange = () => {
          const pdf = file.files?.[0];
          if (!pdf) return;
          void update(async () => {
            if (pdf.size > 30000000) throw Error(t('PDF 超過 30 MB'));
            await storePaper(key, await pdf.arrayBuffer(), s.year, s.paperPages, s.paperSha256);
          });
          file.value = '';
        };
        row.append(
          file,
          btn(t('選取 PDF'), () => file.click()),
        );
      }
      section.append(row, status);
    }
    p.root.append(section);
  }
  function scopePage(subject: Subject, scope: Scope, title: string, back: () => void) {
    top(title, back, subject.name);
    const qs = direct(scope),
      c = counts(all(scope));
    const box = el('section', '', 'overview-panel');
    box.append(
      el('div', countLabel(scope), 'overview-number'),
      el(
        'p',
        t('{correct} 題已答對 · {seen} 題已作答', { correct: c.correct, seen: c.seen }),
        'muted',
      ),
      progress(all(scope)),
    );
    p.root.append(box, modes(scope));
    if (p.canResume())
      p.root.append(
        card(
          t('繼續練習'),
          t('上一次的練習進度'),
          () => {
            p.resume();
          },
          'resume',
        ),
      );
    const start = btn(t('開始練習'), () => launch(scope, 'exam', 500), 'primary big-action');
    start.disabled = !qs.length;
    p.root.append(start);
    if (scope.examKey) {
      const full = btn(
        t(all(scope)[0]?.source.objectiveOnly ? '全部客觀題' : '完整試卷'),
        () => launch({ ...scope, complete: true }, 'exam', 500),
        'wide',
      );
      full.disabled = !completePaper(p.pack().questions, {
        ...scope,
        readyPapers: p.readyPapers(),
      });
      p.root.append(full);
      if (full.disabled) p.root.append(el('p', t('完整試卷尚未驗收'), 'muted'));
    }
    const wrong = card(
      t('複習錯題'),
      t('{n} 題', { n: counts(qs).wrong }),
      () => launch(scope, 'wrong', 20),
      'wrong',
    );
    wrong.disabled = !counts(qs).wrong;
    p.root.append(wrong);
    const years = [
      ...new Set(
        all(scope)
          .map((q) => q.source.year)
          .filter((y): y is number => typeof y === 'number'),
      ),
    ].sort((a, b) => b - a);
    if (!scope.year && years.length) {
      p.root.append(el('h2', t('按年份練習'), 'section-label'));
      for (const year of years) {
        const subset = { ...scope, year };
        p.root.append(
          card(
            t('{n} 學年度', { n: year }),
            countLabel(subset),
            () => launch(subset, 'exam', 500),
            String(year).slice(-2),
          ),
        );
      }
    }
    const pending =
      scopeCounts(p.pack().questions, { ...scope, readyPapers: p.readyPapers() }).total - qs.length;
    if (pending > 0) paperManager(all(scope));
  }
  function catalog() {
    top(t('選擇科目'), undefined, t('科目與題庫'));
    const grid = el('div', '', 'subject-grid');
    for (const c of [...categories, ...additionalCategories(bundledSubjects())]) {
      const b = btn('', () => go({ tab: 'study', category: c.id }), 'subject-tile');
      b.dataset.category = c.id;
      b.append(
        iconBox(c.id),
        el('strong', t(c.label)),
        el('span', t(c.id === 'custom' ? '瀏覽已匯入題庫' : '題庫'), 'muted'),
      );
      grid.append(b);
    }
    p.root.append(grid);
    installGuide(p.root, true);
  }
  function outline(subject: string, title: string, parent?: string) {
    const topics = outlines[subject];
    if (!Array.isArray(topics)) {
      go({ tab: 'settings' });
      return;
    }
    const tree = indexTopics(topics);
    top(
      parent ? tree.nodes.get(parent)!.name : title,
      () => go({ tab: 'study', category: route.category }),
      t('尚未安裝題庫'),
    );
    p.root.append(el('p', t('可瀏覽章節，安裝題庫後即可練習。'), 'muted'));
    for (const child of tree.children.get(parent) ?? []) {
      const button = card(
        child.name,
        t('尚未安裝題庫'),
        () => go({ ...route, outline: { subject, title, parent: child.id } }),
        'exam',
      );
      button.disabled = !tree.children.has(child.id);
      p.root.append(button);
    }
    p.root.append(btn(t('前往題庫管理'), () => go({ tab: 'settings' }), 'setting-row'));
  }
  function duplicateNames(names: string[]) {
    const seen = new Set<string>(),
      repeated = new Set<string>();
    for (const name of names) {
      if (seen.has(name)) repeated.add(name);
      seen.add(name);
    }
    return repeated;
  }
  function bankList(category: Category | undefined, family?: ExamFamily) {
    const list = el('div');
    p.root.append(list);
    const id = renderId,
      tab = route.tab;
    void availableBanks(category)
      .then((banks) => {
        if (id !== renderId) return;
        const candidates = banks.flatMap((bank) =>
          bank.subjects
            .filter(
              (s) =>
                (!category || belongs(category, s)) &&
                (!family ||
                  bank.questions.some(
                    (q) => q.subject === s.id && examFamily(q.source) === family,
                  )),
            )
            .map((subject) => ({ bank, subject })),
        );
        const repeated = duplicateNames(candidates.map(({ subject }) => subject.name));
        const subjectLabel = (bank: Pack, subject: Subject) =>
          countLabel({ subject: subject.id, family }, bank) +
          (repeated.has(subject.name) ? bankSuffix(bank) : '');
        const cfg = categories.find((c) => c.id === category);
        const launchSubject = (bank: Pack, s: Subject) => {
          if (p.pack().id !== bank.id) p.activate(bank.id === p.builtin().id ? null : bank);
          go({ tab, category, subject: s.id, family });
        };
        const presets = category && !family ? courses(category) : [];
        if (category && presets.length) {
          for (const { bank, subject } of candidates) {
            if (
              !bank.questions.some(
                (q) =>
                  q.subject === subject.id && !presets.some((course) => courseMatches(course, q)),
              )
            )
              continue;
            list.append(
              card(
                subject.name,
                subjectLabel(bank, subject),
                () => launchSubject(bank, subject),
                category,
              ),
            );
          }
          return;
        }
        if (cfg && category !== 'custom' && !family) {
          for (const s of cfg.subjects) {
            const matches = candidates.filter((x) => x.subject.id === s.id);
            if (!matches.length) {
              const row = card(
                t(s.label),
                t('尚未安裝題庫'),
                () => go({ ...route, outline: { subject: s.id, title: t(s.label) } }),
                s.id,
              );
              list.append(row);
            } else
              for (const { bank, subject } of matches)
                list.append(
                  card(
                    subject.name,
                    subjectLabel(bank, subject),
                    () => launchSubject(bank, subject),
                    s.id,
                  ),
                );
          }
          for (const { bank, subject } of candidates.filter(
            (x) => !cfg.subjects.some((s) => s.id === x.subject.id),
          ))
            list.append(
              card(
                subject.name,
                subjectLabel(bank, subject),
                () => launchSubject(bank, subject),
                category ?? 'exam',
              ),
            );
        } else
          for (const { bank, subject } of candidates.filter(
            (x) => category !== 'custom' || !bundled(x.bank.id),
          ))
            list.append(
              card(
                subject.name,
                subjectLabel(bank, subject),
                () => launchSubject(bank, subject),
                category ?? 'exam',
              ),
            );
        if (category === 'science' || category === 'social') {
          for (const bank of banks) {
            const subjects = candidates
              .filter((x) => x.bank.id === bank.id)
              .map((x) => x.subject.id);
            if (subjects.length > 1) {
              const scope: Scope = { subject: subjects[0], subjects, family };
              const count = scopeCounts(bank.questions, { ...scope, readyPapers: p.readyPapers() });
              if (count.available > 0)
                list.prepend(
                  card(
                    t('跨科混合練習'),
                    bank.subjects
                      .filter((s) => subjects.includes(s.id))
                      .map((s) => s.name)
                      .join(' · ') + bankSuffix(bank),
                    () => {
                      if (p.pack().id !== bank.id)
                        p.activate(bank.id === p.builtin().id ? null : bank);
                      launch(scope, 'mixed', 20);
                    },
                    'mixed',
                  ),
                );
            }
          }
        }
        if (category === 'science' || category === 'social' || (!category && family)) {
          for (const bank of banks) {
            for (const cat of category ? [category] : (['science', 'social'] as const)) {
              const ids = bank.subjects.filter((s) => categoryMatches(cat, s.id)).map((s) => s.id);
              if (ids.length < 2) continue;
              const scope: Scope = {
                subject: ids[0],
                subjects: ids,
                family,
                readyPapers: p.readyPapers(),
              };
              for (const exam of examCollections(scoped(bank.questions, scope))) {
                if (new Set(exam.questions.map((q) => q.subject)).size < 2) continue;
                const full = { ...scope, examKey: exam.key, complete: true };
                if (!completePaper(bank.questions, full)) continue;
                const label = [exam.year, exam.label, t('完整試卷')].filter(Boolean).join(' ');
                list.prepend(
                  card(
                    label,
                    bank.subjects
                      .filter((s) => exam.questions.some((q) => q.subject === s.id))
                      .map((s) => s.name)
                      .join(' · ') + bankSuffix(bank),
                    () => {
                      if (p.pack().id !== bank.id)
                        p.activate(bank.id === p.builtin().id ? null : bank);
                      launch(full, 'exam', 500);
                    },
                    'exam',
                  ),
                );
              }
            }
          }
        }
        if (!list.children.length) list.append(el('p', t('尚未安裝題庫'), 'notice'));
        list.append(btn(t('前往題庫管理'), () => go({ tab: 'settings' }), 'setting-row'));
      })
      .catch(() => {
        if (id === renderId) list.append(el('p', t(describeIssue('LC-101')), 'notice'));
      });
  }
  function coursePage(course: Course) {
    const category = course.category;
    top(t(course.label), () => go({ tab: 'study', category }));
    const list = el('div');
    p.root.append(list);
    const id = renderId;
    void availableBanks(category)
      .then((banks) => {
        if (id !== renderId) return;

        const matches = banks.flatMap((bank) =>
          bank.subjects
            .filter((s) =>
              bank.questions.some((q) => q.subject === s.id && courseMatches(course, q)),
            )
            .map((subject) => ({ bank, subject })),
        );
        const open = (bank: Pack, s: Subject, group?: string) => {
          if (p.pack().id !== bank.id) p.activate(bank.id === p.builtin().id ? null : bank);
          go({
            tab: 'study',
            category,
            course: course.id,
            family: course.family,
            subject: s.id,
            group,
          });
        };
        if (!course.integrated && !matches.length && course.disciplines.length === 1) {
          route = { ...route, outline: { subject: course.disciplines[0], title: t(course.label) } };
          render();
          return;
        }
        if (!course.integrated && matches.length === 1) {
          const { bank, subject } = matches[0];
          if (p.pack().id !== bank.id) p.activate(bank);
          route = {
            tab: 'study',
            category,
            course: course.id,
            family: course.family,
            subject: subject.id,
          };
          render();
          return;
        }
        if (course.integrated) {
          for (const { bank, subject } of matches.filter(
            (x) => x.subject.id === course.integrated,
          )) {
            const scope: Scope = { subject: subject.id, family: course.family };
            list.append(
              card(t('全部練習'), bankLabel(scope, bank), () => open(bank, subject), category),
            );
          }
          for (const bank of banks) {
            const ids = matches
              .filter((x) => x.bank.id === bank.id && x.subject.id !== course.integrated)
              .map((x) => x.subject.id);
            if (ids.length > 1) {
              const scope: Scope = { subject: ids[0], subjects: ids, family: course.family };
              list.append(
                card(
                  t('跨科混合練習'),
                  bankLabel(scope, bank),
                  () => {
                    if (p.pack().id !== bank.id)
                      p.activate(bank.id === p.builtin().id ? null : bank);
                    launch(scope, 'mixed', 20);
                  },
                  'mixed',
                ),
              );
            }
          }
        }
        for (const discipline of course.disciplines) {
          const label =
            categories.find((c) => c.id === category)?.subjects.find((s) => s.id === discipline)
              ?.label ?? discipline;
          const rows = matches.filter(
            (x) => x.subject.id === discipline || x.subject.id.startsWith(discipline + '-'),
          );
          let shown = false;
          if (course.integrated)
            for (const { bank, subject } of matches.filter(
              (x) => x.subject.id === course.integrated,
            )) {
              const topics = disciplineTopics(subject, discipline);
              if (!topics.length) continue;
              const scope: Scope = { subject: subject.id, family: course.family, topics };
              if (!scopeCounts(bank.questions, scope).total) continue;
              list.append(
                card(
                  t(label),
                  bankLabel(scope, bank),
                  () => open(bank, subject, discipline),
                  discipline,
                ),
              );
              shown = true;
            }
          for (const { bank, subject } of rows) {
            list.append(
              card(
                course.integrated ? t(label) : subject.name,
                bankLabel({ subject: subject.id, family: course.family }, bank),
                () => open(bank, subject),
                discipline,
              ),
            );
            shown = true;
          }
          if (!shown)
            list.append(
              card(t(label), t('尚未安裝題庫'), () => go({ tab: 'settings' }), discipline),
            );
        }
        list.append(btn(t('前往題庫管理'), () => go({ tab: 'settings' }), 'setting-row'));
      })
      .catch(() => {
        if (id === renderId) list.append(el('p', t(describeIssue('LC-101')), 'notice'));
      });
  }
  function study() {
    if (!route.subject && !route.category) {
      catalog();
      return;
    }
    const course = courses(route.category ?? 'custom').find((c) => c.id === route.course);
    if (!route.subject) {
      if (course) {
        coursePage(course);
        return;
      }
      const cfg = [...categories, ...additionalCategories(bundledSubjects())].find(
        (c) => c.id === route.category,
      );
      top(t(cfg?.label ?? '選擇科目'), () => go({ tab: 'study' }));
      const entries = courses(route.category ?? 'custom');
      if (entries.length) {
        for (const c of entries)
          p.root.append(
            card(
              t(c.label),
              t(c.family === 'gsat' ? '學測歷屆' : '分科測驗歷屆'),
              () => go({ tab: 'study', category: c.category, course: c.id, family: c.family }),
              c.integrated ?? c.disciplines[0],
            ),
          );
      }
      bankList(route.category);
      return;
    }
    const subjects = p.pack().subjects;
    const subject = subjects.find((s) => s.id === route.subject);
    if (!subject) {
      catalog();
      return;
    }
    const tree = indexTopics(subject.topics);
    const hierarchical = subject.topics.some((node) => node.parentId);
    const branches = (parent?: string) => {
      for (const child of tree.children.get(parent) ?? []) {
        const scope = scopeOf(subject, { topics: tree.descendants(child.id) });
        p.root.append(
          card(
            child.name,
            countLabel(scope),
            () => go({ ...route, topic: child.id, group: undefined }),
            child.icon ?? topicIcons[child.id] ?? 'exam',
            all(scope),
          ),
        );
      }
    };
    const selected = route.topic ?? route.group;
    if (hierarchical && selected) {
      const node = tree.nodes.get(selected);
      if (node) {
        scopePage(
          subject,
          scopeOf(subject, { topics: tree.descendants(selected) }),
          node.name,
          () =>
            go(
              course?.integrated && !node.parentId
                ? {
                    tab: 'study',
                    course: course.id,
                    category: route.category,
                    family: course.family,
                  }
                : { ...route, topic: node.parentId, group: undefined },
            ),
        );
        branches(selected);
        return;
      }
    }
    const groups = topicGroups(subject),
      group = groups.find((g) => g.id === route.group),
      topic = subject.topics.find((t) => t.id === route.topic);
    if (topic) {
      scopePage(subject, scopeOf(subject, { topics: [topic.id] }), topic.name, () =>
        go({
          tab: 'study',
          category: route.category,
          course: route.course,
          family: route.family,
          subject: subject.id,
          group: group?.id,
        }),
      );
      return;
    }
    if (group) {
      top(
        group.id === 'other' ? t(group.name) : group.name,
        () =>
          go(
            course?.integrated
              ? { tab: 'study', category: route.category, course: course.id, family: course.family }
              : {
                  tab: 'study',
                  category: route.category,
                  course: route.course,
                  family: route.family,
                  subject: subject.id,
                },
          ),
        subject.name,
      );
      const scope = scopeOf(subject, { topics: group.topics });
      p.root.append(modes(scope));
      if (p.canResume())
        p.root.append(
          card(
            t('繼續練習'),
            t('上一次的練習進度'),
            () => {
              p.resume();
            },
            'resume',
          ),
        );
      for (const id of group.topics) {
        const t = subject.topics.find((t) => t.id === id)!;
        const qs = all(scopeOf(subject, { topics: [id] })),
          c = counts(qs);
        p.root.append(
          card(
            t.name,
            countLabel(scopeOf(subject, { topics: [id] })),
            () =>
              go({
                tab: 'study',
                category: route.category,
                course: route.course,
                family: route.family,
                subject: subject.id,
                group: group.id,
                topic: id,
              }),
            c.total && c.correct === c.total ? 'done' : (topicIcons[id] ?? 'exam'),
            qs,
          ),
        );
      }
      return;
    }
    top(
      course && !course.integrated ? t(course.label) : subject.name,
      () =>
        go({
          tab: 'study',
          category: route.category,
          course: course?.integrated ? course.id : undefined,
          family: course?.integrated ? course.family : undefined,
        }),
      t(
        route.family === 'gsat' ||
          p
            .pack()
            .questions.some((q) => q.subject === subject.id && examFamily(q.source) === 'gsat')
          ? '學測練習'
          : route.family === 'ast'
            ? '分科測驗歷屆'
            : '題庫練習',
      ),
    );
    const scope = scopeOf(subject),
      qs = all(scope),
      c = counts(qs);
    const overview = el('section', '', 'overview-panel');
    overview.append(
      el('h2', t('總體進度')),
      progress(qs),
      el(
        'p',
        t('{correct} / {total} 題已答對', { correct: c.correct, total: c.total }) +
          ' · ' +
          countLabel(scope),
        'muted',
      ),
    );
    p.root.append(overview, modes(scope));
    paperManager(qs);
    if (p.canResume())
      p.root.append(
        card(
          t('繼續練習'),
          t('返回上次的練習進度'),
          () => {
            p.resume();
          },
          'resume',
        ),
      );
    const wrong = card(
      t('複習錯題'),
      t('{n} 題等待複習', { n: counts(direct(scope)).wrong }),
      () => launch(scope, 'wrong', 20),
      'wrong',
    );
    wrong.disabled = !counts(direct(scope)).wrong;
    p.root.append(wrong, el('h2', t('章節'), 'section-label'));
    if (hierarchical) {
      branches();
      return;
    }
    if (course && subject.id !== course.integrated) {
      for (const topic of subject.topics) {
        const scope = scopeOf(subject, { topics: [topic.id] });
        const qs = all(scope);
        if (qs.length)
          p.root.append(
            card(
              topic.name,
              countLabel(scope),
              () =>
                go({
                  tab: 'study',
                  category: route.category,
                  course: route.course,
                  family: route.family,
                  subject: subject.id,
                  topic: topic.id,
                }),
              topicIcons[topic.id] ?? 'exam',
              qs,
            ),
          );
      }
      return;
    }
    for (const g of groups) {
      const gq = all(scopeOf(subject, { topics: g.topics }));
      p.root.append(
        card(
          g.id === 'other' ? t(g.name) : g.name,
          t('{n} 個章節', { n: g.topics.length }) +
            ' · ' +
            countLabel(scopeOf(subject, { topics: g.topics })),
          () =>
            go({
              tab: 'study',
              category: route.category,
              course: route.course,
              family: route.family,
              subject: subject.id,
              group: g.id,
            }),
          g.id,
          gq,
        ),
      );
    }
  }
  function years() {
    if (!route.family) {
      top(t('歷屆試題'));
      const shown = new Set<string>(),
        id = renderId;
      function append(key: string, label: string) {
        if (shown.has(key) || id !== renderId) return;
        shown.add(key);
        p.root.append(
          card(label, t('按年份瀏覽'), () => go({ tab: 'years', family: key }), 'exam'),
        );
      }
      for (const f of families) append(f.id, t(f.label));
      for (const key of bundledFamilies()) if (key !== 'training') append(key, key);
      void listBanks()
        .then((banks) => {
          for (const bank of banks)
            for (const q of bank.questions) {
              const key = examFamily(q.source);
              append(key, key);
            }
        })
        .catch(() => {
          if (id === renderId)
            p.root.append(el('p', describeIssue('LC-101'), 'notice'), btn('重新讀取', render));
        });
      return;
    }
    if (!route.subject) {
      top(t(families.find((f) => f.id === route.family)?.label ?? '歷屆試題'), () =>
        go({ tab: 'years' }),
      );
      bankList(undefined, route.family);
      return;
    }
    const subject = p.pack().subjects.find((s) => s.id === route.subject);
    if (!subject) {
      route = { tab: 'years', family: route.family };
      render();
      return;
    }
    const family = route.family,
      selected = route.examKey;
    const scope = scopeOf(subject, { family });
    const exams = examCollections(all(scope));
    const labels = examLabels(exams, (year) => t('{n} 學年度', { n: year }));
    if (selected) {
      const position = exams.findIndex((e) => e.key === selected);
      const exam = exams[position];
      if (exam) {
        scopePage(
          subject,
          { ...scope, examKey: selected, year: exam.year },
          labels[position].detail,
          () => go({ tab: 'years', family, subject: subject.id }),
        );
        return;
      }
    }
    top(
      subject.name,
      () => go({ tab: 'years', family }),
      t(families.find((f) => f.id === family)?.label ?? '歷屆試題'),
    );
    for (const [index, exam] of exams.entries()) {
      const year = exam.year;
      const sub = { ...scope, examKey: exam.key };
      p.root.append(
        card(
          labels[index].card,
          countLabel(sub),
          () => go({ tab: 'years', family, subject: subject.id, examKey: exam.key }),
          year !== undefined ? String(year).slice(-2) : 'exam',
          all(sub),
        ),
      );
    }
    if (!exams.length) p.root.append(el('p', t('此題庫未提供年份資訊。'), 'muted'));
  }
  function bankDetails(bank: Pack) {
    const back = () => go({ tab: 'settings' });
    ++renderId;
    p.clear();
    window.scrollTo(0, 0);
    top(bank.subjects.map((s) => s.name).join('、'), back, bank.id + ' · v' + bank.version);
    const qs = bank.questions;
    const reviewed = qs.filter((q) => q.solutionStatus === 'reviewed').length;
    const draft = qs.filter((q) => q.solutionStatus === 'draft').length;
    if (!bundled(bank.id)) {
      p.root.append(
        el('p', t('{total} 題 · 作者標示已複核 {reviewed} 題', { total: qs.length, reviewed })),
        el('p', t('本機匯入，LearnCore 未獨立複核。授權依原作者說明。'), 'muted'),
      );
    } else {
      p.root.append(
        el(
          'p',
          t('{total} 題 · AI 複核 {reviewed} 題 · 推導待複核 {draft} 題', {
            total: qs.length,
            reviewed,
            draft,
          }),
        ),
        el(
          'p',
          t('AI 複核覆蓋率 {rate}%', { rate: ((100 * reviewed) / qs.length).toFixed(1) }) +
            ' · ' +
            (qs.every((q) => q.source.family === 'training')
              ? '專項練習，由講義改編，非歷屆試題。'
              : '試題來源：大考中心。素材依原來源條件使用。'),
          'muted',
        ),
      );
      p.root.append(
        el(
          'p',
          '已有詳解（含待複核） ' +
            (draft + reviewed) +
            ' / ' +
            qs.length +
            ' 題 · 已核對答案 ' +
            checkedAnswers(bank.id) +
            ' 題',
          'muted',
        ),
      );
      p.root.append(
        el('p', '含題圖及解答 · ' + (bankBytes(bank.id) / 1048576).toFixed(1) + ' MiB', 'muted'),
        offlineControls(bank.id),
      );
    }
    if (!bundled(bank.id)) {
      p.root.append(
        btn(
          t('匯出題庫'),
          async () => {
            const full = await getBank(bank.id).catch(() => undefined);
            if (!full || full.version !== bank.version) {
              window.alert('無法讀取這個版本的題庫，請重新開啟題庫管理後再試。');
              return;
            }
            const blob = new Blob([JSON.stringify(full)], { type: 'application/json' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = bank.id + '.json';
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 10000);
          },
          'bank-export',
        ),
      );
    }
    paperManager(qs);
    for (const subject of bank.subjects) {
      p.root.append(
        card(
          subject.name,
          '選擇章節與練習模式',
          () => {
            p.activate(bank);
            go({ tab: 'study', subject: subject.id });
          },
          subject.id,
        ),
      );
      p.root.append(
        chapterBrowser(
          subject,
          qs.filter((q) => q.subject === subject.id),
          (topic) => {
            p.activate(bank);
            go({ tab: 'study', subject: subject.id, topic });
          },
        ),
      );
    }
    if (!bundled(bank.id)) {
      const actions = el('div', '', 'bank-actions');
      const status = el('p', '', 'muted');
      status.setAttribute('role', 'alert');
      async function change(restore: boolean) {
        const prompt = restore
          ? t('還原上一版？目前版本會被取代，學習紀錄仍會保留。')
          : t('移除此題庫？學習紀錄仍會保留。');
        if (!confirm(prompt)) return;
        const buttons = actions.querySelectorAll('button');
        buttons.forEach((b) => (b.disabled = true));
        status.textContent = '';
        try {
          let replacement: Pack | null = null;
          if (restore) replacement = await rollbackBank(bank.id);
          else await deleteBank(bank.id);
          pages.invalidate();
          if (p.pack().id === bank.id) p.activate(replacement);
          if (actions.isConnected) {
            route = { tab: 'settings' };
            render();
          }
        } catch (error) {
          status.textContent = String(error);
          buttons.forEach((b) => (b.disabled = false));
        }
      }
      if (route.restorable) actions.append(btn(t('還原上一版'), () => void change(true)));
      actions.append(btn(t('移除'), () => void change(false), 'bank-remove'));
      p.root.append(actions, status);
    }
    nav();
  }
  async function stats() {
    const id = renderId;
    top(t('學習紀錄'));
    const pending = el('p', '讀取全科紀錄中…', 'muted');
    p.root.append(pending);
    const banks = await availableBanks();
    if (id !== renderId) return;
    pending.remove();
    const rows = banks.flatMap((bank) => bank.questions.map((q) => ({ bank, q })));
    const repeated = duplicateNames(
      banks.flatMap((bank) => bank.subjects.map((subject) => subject.name)),
    );
    const seen = rows.filter(({ bank, q }) => typeof p.known(q, bank.id) === 'boolean');
    const grid = el('div', '', 'stat-grid');
    const detail = el('section');
    function show(label: string, items: typeof rows) {
      detail.replaceChildren(el('h2', label + ' · ' + items.length + ' 題'));
      if (!items.length) detail.append(el('p', '目前沒有符合的紀錄', 'muted'));
      let offset = 0;
      const more = btn('顯示更多', append);
      function append() {
        more.remove();
        for (const { bank, q } of items.slice(offset, offset + 25)) {
          const subject = bank.subjects.find((s) => s.id === q.subject);
          const name =
            (subject?.name ?? q.subject) +
            (subject && repeated.has(subject.name) ? ' · ' + bank.id : '') +
            ' · ' +
            (q.source.year ?? '') +
            ' 第 ' +
            q.source.number +
            ' 題';
          const row = el('details', '', 'tree-row');
          const credit = p.credit(q, bank.id);
          const mark = p.known(q, bank.id)
            ? '答對'
            : isPartial(credit)
              ? '部分得分 ' + Math.round(100 * credit!) + '%'
              : credit === undefined
                ? '未全對'
                : '答錯';
          row.append(el('summary', name + ' · ' + mark));
          row.ontoggle = async () => {
            if (!row.open || row.childElementCount > 1) return;
            const info = el('p', '讀取中…', 'muted');
            row.append(
              info,
              btn('重新練習此題', () => {
                p.activate(bank);
                if (!p.start({ subject: q.subject, questionId: q.id }, 'exam', 1))
                  warning('此題需要先匯入原卷。');
              }),
            );
            try {
              const history = (await questionHistory(bank.id, q.id)).sort((a, b) =>
                compareEvents(b, a),
              );
              info.classList.add('solution-body');
              info.textContent =
                history
                  .map(
                    (e) =>
                      new Date(e.at).toLocaleString() + ' · ' + Math.round(100 * e.credit) + '%',
                  )
                  .join('\n') || '舊版紀錄僅保留摘要';
            } catch {
              info.textContent = '無法讀取歷史';
            }
          };
          detail.append(row);
        }
        offset += 25;
        if (offset < items.length) detail.append(more);
      }
      append();
      detail.scrollIntoView({ block: 'nearest' });
    }
    for (const [label, items] of [
      ['已作答', seen],
      ['已答對', seen.filter(({ bank, q }) => p.known(q, bank.id))],
      ['錯題', seen.filter(({ bank, q }) => !p.known(q, bank.id))],
      ['到期複習', rows.filter(({ bank, q }) => p.due(q, bank.id))],
    ] as const) {
      const tile = btn('', () => show(t(label), items), 'stat-tile');
      tile.append(el('strong', String(items.length)), el('span', t(label), 'muted'));
      grid.append(tile);
    }
    const partial = seen.filter(({ bank, q }) => isPartial(p.credit(q, bank.id))).length;
    if (partial) p.root.append(el('p', t('錯題含 {n} 題部分得分', { n: partial }), 'muted'));
    const totals = rows.reduce((n, { bank, q }) => n + p.attempts(q, bank.id), 0);
    p.root.append(
      el(
        'p',
        '累計作答 ' + totals + ' 次 · 已完成 ' + seen.length + ' / ' + rows.length + ' 題',
        'muted',
      ),
      grid,
      detail,
    );
    for (const bank of banks)
      for (const subject of bank.subjects) {
        const qs = bank.questions.filter((q) => q.subject === subject.id);
        const tree = indexTopics(subject.topics);
        const map = indexQuestions(subject, qs);
        function branch(name: string, items: Question[], parent?: string) {
          const node = el('details', '', 'tree-row');
          const done = items.filter((q) => typeof p.known(q, bank.id) === 'boolean');
          const correct = done.filter((q) => p.known(q, bank.id)).length;
          node.append(el('summary', name + ' · ' + done.length + ' / ' + items.length));
          node.ontoggle = () => {
            if (!node.open || node.childElementCount > 1) return;
            const total = items.reduce((n, q) => n + p.attempts(q, bank.id), 0);
            node.append(
              el(
                'p',
                '作答 ' +
                  total +
                  ' 次' +
                  (items.length
                    ? ' · 完成率 ' + Math.round((done.length * 100) / items.length) + '%'
                    : ''),
                'muted',
              ),
            );
            node.append(
              el(
                'p',
                done.length
                  ? '最近正確率 ' + Math.round((100 * correct) / done.length) + '%'
                  : '尚未練習',
                'muted',
              ),
              btn('查看紀錄', () =>
                show(
                  name,
                  done.map((q) => ({ bank, q })),
                ),
              ),
              btn('練習', () => {
                p.activate(bank);
                go({ tab: 'study', subject: subject.id, topic: parent });
              }),
            );
            for (const child of tree.children.get(parent) ?? [])
              node.append(branch(child.name, map.get(child.id) ?? [], child.id));
          };
          return node;
        }
        p.root.append(branch(subject.name + (bundled(bank.id) ? '' : ' · ' + bank.id), qs));
      }
  }
  function settings(id: number) {
    top(t('設定'));
    const info = information(
      p.root,
      () => {
        route = { ...route, expandedNews: true };
        go({ tab: 'settings', news: true });
      },
      !!route.expandedNews,
    );
    const theme = btn(
      t(p.theme() === 'dark' ? '切換淺色' : '切換深色'),
      () => {
        p.toggleTheme();
        render();
      },
      'setting-row',
    );
    theme.setAttribute('aria-label', t('切換黑白主題'));
    const langs = el('div', '', 'language-row');
    langs.append(el('span', t('語言')));
    for (const [id, label] of [
      ['zh-Hant', '繁體中文'],
      ['en', 'English'],
    ] as const) {
      const b = btn(label, () => {
        if (!setLanguage(id))
          warning(
            id === 'en'
              ? 'Language changed for this session only. Check browser storage permissions.'
              : '語言已切換，但無法儲存偏好設定。請檢查網站儲存權限。',
          );
        render();
      });
      b.setAttribute('aria-pressed', String(language() === id));
      langs.append(b);
    }
    p.root.append(
      theme,
      langs,
      info.data,
      info.backup,
      info.storage,
      el('h2', t('題庫管理'), 'section-label'),
    );
    const panel = el('details', '', 'import-panel');
    panel.append(
      el('summary', '＋ ' + t('匯入題庫')),
      el('p', t('支援 JSON 或 ZIP（含 Markdown 題目）。先驗證預覽，再確認儲存。'), 'muted'),
    );
    const file = el('input');
    file.type = 'file';
    file.accept = '.json,.zip,application/json,application/zip';
    file.setAttribute('aria-label', t('匯入 JSON 或 ZIP 題庫'));
    const url = el('input');
    url.type = 'url';
    url.placeholder = 'https://…/pack.json 或 pack.zip';
    url.setAttribute('aria-label', t('題庫網址'));
    const status = el('p', '', 'muted');
    status.setAttribute('role', 'status');
    const preview = el('div', '', 'import-preview');
    let request = 0;
    async function inspect(load: () => Promise<Pack>) {
      const seq = ++request;
      preview.replaceChildren();
      status.textContent = t('驗證中…');
      try {
        const incoming = await load();
        if (bundled(incoming.id)) throw Error(t('不可覆蓋內建題庫'));
        const current = await getBank(incoming.id);
        const original =
          incoming.previousId &&
          incoming.previousId !== incoming.id &&
          !bundled(incoming.previousId)
            ? await getBank(incoming.previousId)
            : undefined;
        if (original && current) throw Error('新舊題庫都已存在，請先備份並確認要保留的版本。');
        const previous = current ?? original;
        const candidate = original ? { ...incoming, id: original.id } : incoming;
        if (original) {
          const ids = new Set(original.questions.map((q) => q.id));
          if (!candidate.questions.some((q) => ids.has(q.id)))
            throw Error('新舊題庫沒有相同題號，無法沿用紀錄。');
        }
        validateReplacement(candidate, previous);
        if (seq !== request || id !== renderId) return;
        status.textContent = t('驗證通過');
        preview.append(
          el('strong', candidate.subjects.map((s) => s.name).join('、')),
          el(
            'p',
            t('{n} 題', { n: candidate.questions.length }) +
              ' · v' +
              candidate.version +
              ' · ' +
              t(previous ? '更新既有題庫' : '新題庫'),
            'muted',
          ),
        );
        if (original)
          preview.append(
            el(
              'p',
              '題庫已更名為 ' +
                incoming.id +
                '。確認後將更新 ' +
                original.id +
                '，沿用原本的本機識別碼與相同題號的學習紀錄。',
              'notice',
            ),
          );
        const confirm = btn(
          t('確認匯入'),
          () => {
            confirm.disabled = true;
            void putBank(candidate, previous, original ? incoming.id : incoming.previousId)
              .then(() => {
                if (id === renderId) {
                  pages.invalidate();
                  p.activate(candidate);
                  go({ tab: 'settings' });
                }
              })
              .catch((e) => {
                status.textContent = String(e.message ?? e);
                confirm.disabled = false;
              });
          },
          'primary',
        );
        if (candidate.questions.some((q) => q.topics.includes('unclassified')))
          preview.append(el('p', t('部分題目缺少章節，已列入未分類。'), 'muted'));
        if (candidate.questions.some((q) => q.response.type === 'manual' && q.response.original))
          preview.append(el('p', t('未知題型將改為自行核對。'), 'muted'));
        preview.append(
          confirm,
          btn(t('取消'), () => {
            request++;
            preview.replaceChildren();
            status.textContent = t('已取消');
          }),
        );
      } catch (e) {
        if (seq === request && id === renderId)
          status.textContent = describeIssue('LC-103') + ' ' + String((e as Error).message ?? e);
      }
    }
    file.onchange = () => {
      const x = file.files?.[0];
      if (x) void inspect(() => fileImport(x));
      file.value = '';
    };
    const pickers = el('div', '', 'bank-pickers');
    file.hidden = true;
    pickers.append(
      btn(t('選擇 ZIP 或 JSON'), () => file.click()),
      file,
    );
    const folder = el('input');
    folder.type = 'file';
    if ('webkitdirectory' in folder) {
      folder.hidden = true;
      folder.webkitdirectory = true;
      folder.setAttribute('aria-label', t('匯入題庫資料夾'));
      folder.onchange = () => {
        if (folder.files?.length) {
          const selection = folder.files;
          void inspect(() => folderImport(selection));
        }
        folder.value = '';
      };
      pickers.append(
        btn(t('選擇資料夾'), () => folder.click()),
        folder,
      );
      pickers.append(
        el('small', t('請選擇含有 pack.json 或 manifest.json 的題庫資料夾。'), 'muted'),
      );
    }
    const samples = el('div', '', 'sample-links');
    const notice = el('span', '', 'muted');
    notice.setAttribute('role', 'status');
    for (const ext of ['json', 'zip']) {
      const control = el(
        'button',
        ext === 'json' ? t('下載題庫格式範例') : t('下載 Markdown 題庫 ZIP 範例'),
        'source-link',
      );
      control.type = 'button';
      let example: File | undefined;
      // Prepare the file before the tap so iOS retains the share gesture.
      async function prepare() {
        if (example || control.disabled) return;
        control.disabled = true;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 15000);
        try {
          const response = await fetch('./packs/import-example.' + ext, {
            signal: controller.signal,
          });
          if (!response.ok) throw Error();
          example = new File([await response.blob()], 'learncore-example.' + ext, {
            type: ext === 'zip' ? 'application/zip' : 'application/json',
          });
        } catch {
          notice.textContent = '範例載入失敗，請點選範例重試。';
        } finally {
          clearTimeout(timer);
          control.disabled = false;
        }
      }
      panel.addEventListener('toggle', () => {
        if (panel.open) void prepare();
      });
      control.onclick = async () => {
        notice.textContent = '';
        if (!example) {
          await prepare();
          if (example) notice.textContent = '範例已準備好，請再點一次下載。';
          return;
        }
        control.disabled = true;
        try {
          await shareFile(example);
        } catch (error) {
          if ((error as Error)?.name !== 'AbortError')
            notice.textContent = '無法儲存範例，請重試。';
        } finally {
          control.disabled = false;
        }
      };
      samples.append(control);
    }
    samples.append(notice);
    panel.append(
      pickers,
      samples,
      url,
      btn(t('讀取網址'), () => void inspect(() => fetchImport(url.value))),
      status,
      preview,
    );
    p.root.append(panel);
    const list = el('section', '', 'bank-list');
    const builtins = el('div');
    const custom = el('div');
    const trouble = el('p', '', 'muted');
    trouble.setAttribute('role', 'status');
    list.append(el('h3', t('內建題庫')), builtins, el('h3', t('自訂題庫')), custom, trouble);
    const help = el('details');
    help.append(el('summary', '常見錯誤與處理方式'));
    for (const [code, [title, action]] of Object.entries(issues)) {
      help.append(el('strong', code + ' · ' + title), el('p', action, 'muted'));
    }
    p.root.append(list, info.other, help, info.feedback, info.about);
    void collection().then((banks) => {
      if (id !== renderId) return;
      const groups = new Map<string, HTMLDetailsElement>();
      const group = (family: string) => {
        let node = groups.get(family);
        if (!node) {
          node = el('details');
          node.open = family === 'gsat';
          node.append(
            el(
              'summary',
              family === 'training'
                ? '專項練習'
                : t(families.find((f) => f.id === family)?.label ?? family),
            ),
          );
          groups.set(family, node);
          builtins.append(node);
        }
        return node;
      };
      for (const bank of banks) {
        for (const family of new Set(bank.questions.map((q) => examFamily(q.source)))) {
          const container = group(family);
          for (const subject of bank.subjects) {
            const items = bank.questions.filter(
              (q) => q.subject === subject.id && examFamily(q.source) === family,
            );
            if (!items.length) continue;
            container.append(
              card(
                subject.name,
                t('內建題庫') + ' · ' + items.length + ' 題 · v' + bank.version,
                () => go({ tab: 'settings', details: bank }),
                subject.id,
              ),
            );
          }
        }
      }
      for (const family of families.filter((f) => f.id === 'ast')) {
        if (!groups.has(family.id)) group(family.id).append(el('p', '尚未安裝此考試題庫', 'muted'));
      }
    });
    void Promise.all([bankListState(), rollbackState()])
      .then(([{ banks, invalid }, { ids: restorable, invalid: oldInvalid }]) => {
        if (id !== renderId) return;
        for (const store of ['active', 'previous'] as const)
          for (const key of store === 'active' ? invalid : oldInvalid) {
            const label = String(key) + (store === 'previous' ? '（舊版）' : '');
            let recovery: Awaited<ReturnType<typeof recoveryFile>> | undefined;
            const remove = btn('移除此異常版本', async () => {
              if (
                !recovery ||
                !confirm(
                  '確定已保存「' + label + '」的原始資料？移除此版本後無法復原，學習紀錄會保留。',
                )
              )
                return;
              remove.disabled = true;
              try {
                await recovery.remove();
                pages.invalidate();
                if (store === 'active' && p.pack().id === key) p.activate(null);
                if (id === renderId) render();
              } catch (error) {
                trouble.textContent = String(error);
                remove.disabled = false;
              }
            });
            remove.hidden = true;
            const issue = el('section', '', 'notice');
            const exportRaw = btn('下載原始資料', async () => {
              exportRaw.disabled = true;
              try {
                recovery = await recoveryFile(key, store);
                const { file } = recovery;
                const anchor = el('a');
                anchor.href = URL.createObjectURL(file);
                anchor.download = 'LearnCore-recovery-' + store + '.json';
                remove.hidden = false;
                anchor.click();
                setTimeout(() => URL.revokeObjectURL(anchor.href), 30000);
              } catch {
                trouble.textContent = '無法下載原始資料。請勿清除網站資料，請重新開啟後再試。';
              } finally {
                exportRaw.disabled = false;
              }
            });
            issue.append(
              el('strong', 'LC-102 · ' + issues['LC-102'][0] + ' · ' + label),
              el(
                'p',
                '原始資料仍在本機。請先下載副本，確認保存後可移除此異常版本，再重新備份。' +
                  (store === 'active' ? '若有可用的舊版，會自動恢復。' : ''),
              ),
              exportRaw,
              remove,
            );
            custom.append(issue);
          }
        for (const key of restorable) {
          if (invalid.includes(key) || banks.some((bank) => bank.id === key)) continue;
          const row = el('details', '', 'bank-recovery');
          row.append(
            el('summary', key + ' 僅剩上一版。請先還原，再備份。'),
            btn('還原上一版', async () => {
              try {
                await rollbackBank(key, true);
                pages.invalidate();
                if (id === renderId) render();
              } catch (error) {
                trouble.textContent = String(error);
              }
            }),
          );
          custom.append(row);
        }
        if (!banks.length && !invalid.length && !oldInvalid.length && !restorable.length)
          custom.append(el('p', '尚無自訂題庫，請使用「＋ 匯入題庫」。', 'muted'));
        const bankTitle = (bank: Pack) => bank.subjects.map((s) => s.name).join('、');
        const repeated = duplicateNames(banks.map(bankTitle));
        for (const bank of banks) {
          const row = el('div', '', 'bank-row');
          row.append(
            card(
              bankTitle(bank),
              t('{n} 題', { n: bank.questions.length }) +
                ' · ' +
                bank.version +
                (repeated.has(bankTitle(bank)) ? ' · ' + bank.id : ''),
              () =>
                go({ tab: 'settings', details: bank, restorable: restorable.includes(bank.id) }),
              '▤',
            ),
          );
          custom.append(row);
        }
      })
      .catch((e) => {
        if (id === renderId) trouble.textContent = describeIssue('LC-101');
      });
  }
  function render() {
    displayed = p.pack();
    const id = ++renderId;
    p.clear();
    p.root.classList.remove('practice-screen');
    p.root.classList.add('browse-screen');
    window.scrollTo(0, 0);
    switch (route.tab) {
      case 'study':
        if (route.outline)
          outline(route.outline.subject, route.outline.title, route.outline.parent);
        else study();
        break;
      case 'years':
        years();
        break;
      case 'stats':
        void stats().catch(() => warning(describeIssue('LC-202')));
        break;
      case 'settings':
        if (route.details) return bankDetails(route.details);
        if (route.news) {
          top('所有公告', () => go({ tab: 'settings', expandedNews: true }));
          p.root.append(announcements());
        } else settings(id);
        break;
    }
    if (notice) {
      const msg = el('p', t(notice), 'notice');
      msg.setAttribute('role', 'status');
      p.root.prepend(msg);
      notice = '';
    }
    nav();
  }
  return {
    render: () => {
      if (restoring) return;
      if (inPractice) {
        inPractice = false;
        if (pages.back()) return;
      }
      render();
    },
    enterPractice: () => {
      if (!inPractice) remember();
      inPractice = true;
    },
    preview: (source: string) => {
      go({ tab: 'settings' });
      const field = p.root.querySelector<HTMLInputElement>('input[type=url]');
      if (field) {
        const panel = field.closest('details');
        if (panel) panel.open = true;
        field.value = source;
        field.focus();
      }
    },
    home: () => go({ tab: 'study' }),
  };
}
