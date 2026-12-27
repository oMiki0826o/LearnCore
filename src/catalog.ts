import { indexTopics } from './curriculum.js';
import type { Source, Question, Subject } from './core.js';
export type Category = string;
export type ExamFamily = string;
export const categories: readonly {
  id: Category;
  label: string;
  subjects: readonly { id: string; label: string }[];
}[] = [
  {
    id: 'chinese',
    label: '國文',
    subjects: [
      { id: 'chinese', label: '國文' },
      { id: 'chinese-writing', label: '國寫' },
    ],
  },
  { id: 'english', label: '英文', subjects: [{ id: 'english', label: '英文' }] },
  {
    id: 'math',
    label: '數學',
    subjects: [
      { id: 'math-a', label: '數學 A' },
      { id: 'math-b', label: '數學 B' },
      { id: 'math-jia', label: '數學甲' },
      { id: 'math-yi', label: '數學乙' },
    ],
  },
  {
    id: 'science',
    label: '自然',
    subjects: [
      { id: 'science', label: '自然綜合' },
      { id: 'physics', label: '物理' },
      { id: 'chemistry', label: '化學' },
      { id: 'biology', label: '生物' },
      { id: 'earth-science', label: '地球科學' },
    ],
  },
  {
    id: 'social',
    label: '社會',
    subjects: [
      { id: 'social', label: '社會綜合' },
      { id: 'history', label: '歷史' },
      { id: 'geography', label: '地理' },
      { id: 'civics', label: '公民與社會' },
    ],
  },
  { id: 'custom', label: '自訂題組', subjects: [] },
];
export const families: readonly { id: ExamFamily; label: string }[] = [
  { id: 'gsat', label: '學測歷屆' },
  { id: 'ast', label: '分科測驗歷屆' },
  { id: 'mock', label: '模擬考歷屆' },
  { id: 'other', label: '其他考試' },
  { id: 'custom', label: '自訂題組' },
];
export const subjectIds = (category: Category) =>
  categories.find((c) => c.id === category)?.subjects.map((s) => s.id) ?? [];
export function examFamily(source: Source): ExamFamily {
  if (source.family) return source.family;
  if (source.kind === 'mock') return 'mock';
  if (source.kind === 'demo') return 'custom';
  if (/分科|指考|^AST$/i.test(source.exam)) return 'ast';
  if (/學測|^GSAT$/i.test(source.exam)) return 'gsat';
  return 'other';
}
export function examKey(s: Source): string {
  return JSON.stringify([
    examFamily(s),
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
    (a, b) => (b.year ?? 0) - (a.year ?? 0) || a.label.localeCompare(b.label) || a.key.localeCompare(b.key),
  );
}
export function categoryMatches(category: Category, id: string) {
  return category === 'custom' || subjectIds(category).some((x) => id === x || id.startsWith(x + '-'));
}

export type Course = {
  id: string;
  label: string;
  family: 'gsat' | 'ast';
  category: 'science' | 'social';
  integrated?: string;
  disciplines: readonly string[];
};
const integrated = (category: 'science' | 'social', label: string, disciplines: string[]): Course => ({
  id: 'gsat-' + category,
  label,
  family: 'gsat',
  category,
  integrated: category,
  disciplines,
});
const ast = (category: 'science' | 'social', id: string, label: string): Course => ({
  id: 'ast-' + id,
  label,
  family: 'ast',
  category,
  disciplines: [id],
});
const courseCatalog: readonly Course[] = [
  integrated('science', '學測自然', ['physics', 'chemistry', 'biology', 'earth-science']),
  ast('science', 'physics', '分科物理'),
  ast('science', 'chemistry', '分科化學'),
  ast('science', 'biology', '分科生物'),
  integrated('social', '學測社會', ['history', 'geography', 'civics']),
  ast('social', 'history', '分科歷史'),
  ast('social', 'geography', '分科地理'),
  ast('social', 'civics', '分科公民與社會'),
];
export const courses = (category: Category) => courseCatalog.filter((c) => c.category === category);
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
