/** A subject-agnostic, deterministic interval scheduler; not FSRS. */
export type Review = {
  attempts: number;
  correct: number;
  streak: number;
  lastAt: number;
  dueAt: number;
};
export type ReviewState = Record<string, Review>;
export type Tagged = { id: string; revision: number; topics: string[] };
export type TopicStat = {
  total: number;
  seen: number;
  due: number;
  attempts: number;
  correct: number;
  accuracy: number | null;
};
const DAY = 86_400_000;
const INTERVALS = [1, 3, 7, 14, 30, 60, 90];
export function recordReview(old: Review | undefined, ok: boolean, now: number): Review {
  const streak = ok ? (old?.streak ?? 0) + 1 : 0;
  const interval = ok ? INTERVALS[Math.min(streak - 1, INTERVALS.length - 1)] * DAY : 600_000;
  return {
    attempts: (old?.attempts ?? 0) + 1,
    correct: (old?.correct ?? 0) + Number(ok),
    streak,
    lastAt: now,
    dueAt: now + interval,
  };
}
export function topicStats<T extends Tagged>(
  questions: T[],
  state: ReviewState,
  key: (q: T) => string,
  now: number,
): Record<string, TopicStat> {
  const result: Record<string, TopicStat> = Object.create(null);
  const seen = new Set<string>();
  for (const q of questions) {
    const id = key(q);
    if (seen.has(id)) continue;
    seen.add(id);
    const r = state[id];
    for (const t of new Set(q.topics)) {
      const s = (result[t] ??= {
        total: 0,
        seen: 0,
        due: 0,
        attempts: 0,
        correct: 0,
        accuracy: null,
      });
      s.total++;
      if (r) {
        s.seen++;
        s.due += Number(r.dueAt <= now);
        s.attempts += r.attempts;
        s.correct += r.correct;
      }
    }
  }
  for (const s of Object.values(result)) s.accuracy = s.attempts ? s.correct / s.attempts : null;
  return result;
}
export function planPractice<T extends Tagged>(
  questions: T[],
  state: ReviewState,
  key: (q: T) => string,
  now: number,
  limit = 20,
): T[] {
  const items = [...new Map(questions.map((q) => [key(q), q])).values()];
  const stats = topicStats(items, state, key, now);
  const weakness = (q: T) =>
    Math.min(
      1,
      ...q.topics.map((t) => {
        const s = stats[t];
        return (s.correct + 1) / (s.attempts + 2);
      }),
    );
  return items
    .filter((q) => !state[key(q)] || state[key(q)].dueAt <= now)
    .sort((a, b) => {
      const x = state[key(a)],
        y = state[key(b)];
      if (x && y) return x.dueAt - y.dueAt || weakness(a) - weakness(b);
      if (x) return -1;
      if (y) return 1;
      return weakness(a) - weakness(b);
    })
    .slice(0, Math.max(0, Math.floor(limit)));
}
