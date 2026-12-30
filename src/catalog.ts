import data from './catalog-data.js';
import { indexTopics } from './curriculum.js';
import type { Source, Question, Subject } from './core.js';
export type Category = string;
export type ExamFamily = string;
export const { categories, families, outlines } = data;
export const subjectIds = (category: Category) =>
  categories.find((c) => c.id === category)?.subjects.map((s) => s.id) ?? [];
export function examFamily(source: Source): ExamFamily {
  if (source.family === 'gsat-mock' || source.family === 'ast-mock') return 'mock';
  if (source.family) return source.family;
  if (source.kind === 'mock') return 'mock';
  if (source.kind === 'demo') return 'custom';
  if (/分科|指考|^AST$/i.test(source.exam)) return 'ast';
  if (/學測|^GSAT$/i.test(source.exam)) return 'gsat';
  return 'other';
}
function questionTitle(source: Source, name: string) {
  return [source.year, name].filter(Boolean).join(' ') + '・第 ' + source.number + ' 題';
}
function gsatTitle(source: Source) {
  return questionTitle(source, '學測');
}
function astTitle(source: Source) {
  return questionTitle(source, '分科測驗');
}
export function relatedTitle(other: Pick<Question, 'source'>) {
  switch (examFamily(other.source)) {
    case 'gsat':
      return gsatTitle(other.source);
    case 'ast':
      return astTitle(other.source);
    default:
      return questionTitle(other.source, other.source.exam);
  }
}
export function examKey(s: Source): string {
  return JSON.stringify([
    s.family ?? examFamily(s),
    s.year ?? null,
    s.examId ?? s.exam,
    s.examId ? null : (s.url ?? null),
  ]);
}
export function examCollections(qs: Question[]) {
  const m = new Map<
    string,
    { key: string; label: string; year?: number; family: ExamFamily; questions: Question[] }
  >();
  for (const q of qs) {
    const s = q.source,
      key = examKey(s);
    let e = m.get(key);
    if (!e) {
      e = { key, label: s.exam, year: s.year, family: examFamily(s), questions: [] };
      m.set(key, e);
    }
    e.questions.push(q);
  }
  return [...m.values()].sort(
    (a, b) =>
      (b.year ?? 0) - (a.year ?? 0) || a.label.localeCompare(b.label) || a.key.localeCompare(b.key),
  );
}
export function categoryMatches(category: Category, id: string) {
  return (
    category === 'custom' || subjectIds(category).some((x) => id === x || id.startsWith(x + '-'))
  );
}

export type Course = {
  id: string;
  label: string;
  family: ExamFamily;
  category: Category;
  integrated?: string;
  disciplines: readonly string[];
};
export const courses = (category: Category) => data.courses.filter((c) => c.category === category);
export const disciplineTopics = (subject: Subject, id: string) =>
  subject.topics.some((t) => t.parentId)
    ? indexTopics(subject.topics).descendants(id)
    : subject.topics.filter((t) => t.id === id || t.id.startsWith(id + '-')).map((t) => t.id);
export function courseMatches(course: Course, q: Question): boolean {
  return (
    examFamily(q.source) === course.family &&
    (q.subject === course.integrated ||
      course.disciplines.some((d) => q.subject === d || q.subject.startsWith(d + '-')))
  );
}

export function belongs(category: string, subject: Subject) {
  return (
    category === 'custom' ||
    (subject.category
      ? category === subject.category
      : categoryMatches(category, subject.id) || category === subject.id)
  );
}
export function additionalCategories(subjects: Subject[]) {
  const extra = new Map<string, string>();
  for (const subject of subjects) {
    if (categories.some((c) => c.id !== 'custom' && belongs(c.id, subject))) continue;
    const id = subject.category ?? subject.id;
    if (id !== 'custom') extra.set(id, subject.category ?? subject.name);
  }
  return [...extra].map(([id, label]) => ({ id, label }));
}
