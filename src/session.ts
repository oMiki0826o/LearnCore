import { examFamily, examKey, type ExamFamily } from './catalog.js';
import { planPractice, type ReviewState } from './adaptive.js';
import { paperKey, type Question, type Subject } from './core.js';
export type Mode = 'exam' | 'mixed' | 'adaptive' | 'wrong' | 'timed' | 'streak';
export type Scope = {
  questionId?: string;
  subject: string;
  subjects?: readonly string[];
  family?: ExamFamily;
  examKey?: string;
  complete?: boolean;
  topics?: string[];
  year?: number;
  paper?: boolean;
  readyPapers?: readonly string[];
};
export type SessionOptions = {
  mode: Mode;
  scope: Scope;
  count: number;
  now: number;
  random?: () => number;
  onGroupLimit?: (actual: number) => void;
};
export const questionKey = (q: Question) => q.id + ':' + q.revision;
export function scoped(questions: Question[], scope: Scope): Question[] {
  const topics = new Set(scope.topics);
  return [
    ...new Map(
      questions
        .filter(
          (q) =>
            (!scope.questionId || q.id === scope.questionId) &&
            (scope.subjects?.length
              ? scope.subjects.includes(q.subject)
              : q.subject === scope.subject) &&
            (!scope.family || examFamily(q.source) === scope.family) &&
            (!scope.examKey || examKey(q.source) === scope.examKey) &&
            (!scope.year || q.source.year === scope.year) &&
            (!topics.size || q.topics.some((t) => topics.has(t))),
        )
        .map((q) => [questionKey(q), q]),
    ).values(),
  ];
}
export function eligible(questions: Question[], scope: Scope): Question[] {
  return scoped(questions, scope).filter((q) => available(q, scope));
}
function available(q: Question, scope: Scope) {
  return scope.paper
    ? q.contentMode === 'pdf'
    : (q.contentMode ?? 'inline') === 'inline' ||
        (q.contentMode === 'pdf' &&
          !!q.source.url &&
          !!scope.readyPapers?.includes(paperKey(q.source)));
}
export function scopeCounts(questions: Question[], scope: Scope) {
  const all = scoped(questions, scope);
  return { total: all.length, available: all.reduce((n, q) => n + Number(available(q, scope)), 0) };
}
export function completePaper(questions: Question[], scope: Scope): boolean {
  if (!scope.examKey) return false;
  const all = scoped(questions, scope),
    ready = all.filter((q) => available(q, scope));
  const expected = all[0]?.source.examQuestionCount;
  return (
    Number.isInteger(expected) &&
    expected === all.length &&
    all.length === ready.length &&
    all.every((q) => q.source.examQuestionCount === expected) &&
    new Set(all.map((q) => q.source.number)).size === all.length
  );
}
export function buildSession(
  questions: Question[],
  attempts: Record<string, boolean>,
  reviews: ReviewState,
  opts: SessionOptions,
): Question[] {
  const limit = Number.isFinite(opts.count)
    ? Math.max(0, Math.min(500, Math.floor(opts.count)))
    : 20;
  let qs = eligible(questions, opts.scope);
  if (
    opts.scope.complete &&
    (!completePaper(questions, opts.scope) || qs.length > limit || opts.mode !== 'exam')
  )
    return [];
  if (opts.mode === 'wrong') qs = qs.filter((q) => attempts[questionKey(q)] === false);
  if (opts.mode === 'adaptive') return planPractice(qs, reviews, questionKey, opts.now, limit);
  if (opts.mode === 'exam')
    return qs
      .sort(
        (a, b) =>
          (a.source.year ?? 0) - (b.source.year ?? 0) ||
          a.source.number.localeCompare(b.source.number, undefined, { numeric: true }),
      )
      .slice(0, limit);
  // Group records remain adjacent when randomizing; never reorder within a shared passage.
  const groups = new Map<string, Question[]>();
  for (const q of qs) {
    // Review individual mistakes even when the requested count is smaller than the passage.
    const k =
      opts.mode !== 'wrong' && q.source.groupId
        ? 'group:' + examKey(q.source) + ':' + q.source.groupId
        : 'q:' + questionKey(q);
    const a = groups.get(k) ?? [];
    a.push(q);
    groups.set(k, a);
  }
  const blocks = [...groups.values()];
  const rng = opts.random ?? Math.random;
  for (let i = blocks.length - 1; i > 0; i--) {
    const j = Math.max(0, Math.min(i, Math.floor(rng() * (i + 1))));
    [blocks[i], blocks[j]] = [blocks[j], blocks[i]];
  }
  // Descending totals keep a passage from being reused. The first way to
  // reach each total preserves the shuffled order without storing whole paths.
  if (!limit) return [];
  const selected = new Int32Array(limit + 1).fill(-1);
  selected[0] = 0;
  let best = 0;
  for (let i = 0; i < blocks.length && best < limit; i++) {
    const length = blocks[i].length;
    for (let n = Math.min(limit, best + length); n >= length; n--) {
      if (selected[n] === -1 && selected[n - length] !== -1) {
        selected[n] = i;
        best = Math.max(best, n);
      }
    }
  }
  if (best < Math.min(limit, qs.length)) opts.onGroupLimit?.(best);
  const chosen: Question[][] = [];
  for (let n = best; n > 0; ) {
    const block = blocks[selected[n]];
    chosen.push(block);
    n -= block.length;
  }
  return chosen
    .reverse()
    .flatMap((block) =>
      block.sort((a, b) =>
        a.source.number.localeCompare(b.source.number, undefined, { numeric: true }),
      ),
    );
}
export function isPartial(credit?: number | null) {
  return credit != null && credit > 0 && credit < 1;
}
export function validResults(results: unknown, partial = 0): results is (boolean | null)[] {
  return (
    Array.isArray(results) &&
    results.every((x) => x === null || typeof x === 'boolean') &&
    Number.isSafeInteger(partial) &&
    partial >= 0 &&
    partial <= results.filter((x) => x === false).length
  );
}
export function summary(results: (boolean | null)[], partial = 0) {
  if (!validResults(results, partial)) throw Error('場次評分無效');
  const skipped = results.filter((x) => x === null).length;
  return {
    correct: results.filter((x) => x === true).length,
    wrong: results.filter((x) => x === false).length - partial,
    partial,
    skipped,
    completed: results.length - skipped,
    total: results.length,
  };
}
export type TopicGroup = { id: string; name: string; symbol: string; topics: string[] };
export function topicGroups(subject: Subject): TopicGroup[] {
  const ids = subject.topics.map((t) => t.id);
  return ids.length ? [{ id: 'other', name: '所有章節', symbol: '≡', topics: ids }] : [];
}
