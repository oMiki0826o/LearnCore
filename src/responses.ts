import { arithmetic, equivalent } from './math.js';
import type { Question, Response } from './core.js';

type Input = string | string[];
type Handler = {
  valid: (r: Response) => boolean;
  score: (r: Response, a: Input, partial: boolean) => number | null;
};
const text = (x: unknown): x is string => typeof x === 'string' && !!x.trim();
const texts = (xs: unknown): xs is string[] => Array.isArray(xs) && xs.every(text);
const choice: Handler = {
  valid(r) {
    if (r.type !== 'single' && r.type !== 'multiple') return false;
    if (
      !Array.isArray(r.options) ||
      r.options.length < 2 ||
      !r.options.every((o) => o && text(o.id) && text(o.text))
    )
      return false;
    const ids = new Set(r.options.map((o) => o.id));
    return (
      ids.size === r.options.length &&
      texts(r.answer) &&
      !!r.answer.length &&
      (r.type === 'multiple' || r.answer.length === 1) &&
      new Set(r.answer).size === r.answer.length &&
      r.answer.every((x) => ids.has(x))
    );
  },
  score(r, a, partial) {
    if (r.type !== 'single' && r.type !== 'multiple') return null;
    if (
      !texts(a) ||
      !a.length ||
      new Set(a).size !== a.length ||
      a.some((x) => !r.options.some((o) => o.id === x))
    )
      return 0;
    const errors = r.options.filter((o) => r.answer.includes(o.id) !== a.includes(o.id)).length;
    return partial && r.type === 'multiple'
      ? Math.max(0, 1 - (2 * errors) / r.options.length)
      : Number(errors === 0);
  },
};
// Only handlers compiled into the app can execute. Packs only supply data.
const registry = new Map<string, Handler>([
  ['single', choice],
  ['multiple', choice],
  ['manual', { valid: () => true, score: () => null }],
  [
    'slots',
    {
      valid: (r) =>
        r.type === 'slots' &&
        texts(r.answer) &&
        !!r.answer.length &&
        r.answer.every((x) => /^[-0-9]$/.test(x)),
      score: (r, a) =>
        Number(
          r.type === 'slots' &&
            texts(a) &&
            a.length === r.answer.length &&
            a.every((x, i) => x.replace('−', '-') === r.answer[i]),
        ),
    },
  ],
  [
    'number',
    {
      valid: (r) => r.type === 'number' && Number.isFinite(r.answer),
      score(r, a) {
        if (r.type !== 'number' || !text(a)) return 0;
        const value = arithmetic(a);
        return Number(
          value !== null &&
            Math.abs(value - r.answer) <= 1e-10 * Math.max(1, Math.abs(value), Math.abs(r.answer)),
        );
      },
    },
  ],
  [
    'expression',
    {
      valid: (r) =>
        r.type === 'expression' &&
        text(r.answer) &&
        (r.accepted === undefined || texts(r.accepted)),
      score(r, a) {
        if (r.type !== 'expression' || !text(a)) return 0;
        const normalize = (s: string) => s.replace(/\s/g, '');
        return Number(
          [r.answer, ...(r.accepted ?? [])].some(
            (x) => normalize(x) === normalize(a) || equivalent(x, a),
          ),
        );
      },
    },
  ],
]);
export function normalizeResponse(r: Response): Response {
  if (!r || !text(r.type)) throw Error('無效題型');
  const handler = registry.get(r.type);
  if (!handler) return { type: 'manual', original: r };
  if (!handler.valid(r)) throw Error('無效答案或選項');
  return r;
}
export function score(q: Question, answer: Input) {
  const r = q.response;
  return (
    registry
      .get(r.type)
      ?.score(
        r,
        answer,
        q.scoring === 'partial' || (q.scoring === undefined && q.source?.family === 'gsat'),
      ) ?? null
  );
}
export function grade(q: Question, answer: Input) {
  return score(q, answer) === 1;
}
