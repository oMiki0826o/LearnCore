import { indexTopics, type Topic } from './curriculum.js';
import { validAssets, type Material } from './materials.js';
import { normalizeResponse } from './responses.js';
import { migrate } from './schema.js';
export { grade, score } from './responses.js';
export type PdfRegion = { page: number; x: number; y: number; width: number; height: number };
export function validRegion(v: unknown): v is PdfRegion {
  if (!v || typeof v !== 'object') return false;
  const r = v as PdfRegion;
  return (
    Number.isInteger(r.page) &&
    r.page >= 1 &&
    r.page <= 100 &&
    [r.x, r.y, r.width, r.height].every(Number.isFinite) &&
    r.x >= 0 &&
    r.y >= 0 &&
    r.width > 0 &&
    r.height > 0 &&
    r.x + r.width <= 1.000001 &&
    r.y + r.height <= 1.000001
  );
}
export type Source = {
  pageAssets?: string[];
  paperPages?: number;
  paperSha256?: string;
  objectiveOnly?: boolean;
  family?: string;
  examId?: string;
  examQuestionCount?: number;
  kind: 'official' | 'mock' | 'demo';
  exam: string;
  year?: number;
  number: string;
  url?: string;
  answerUrl?: string;
  rubricUrl?: string;
  page?: number;
  groupId?: string;
  regions?: PdfRegion[];
  groupRegions?: PdfRegion[];
};
export type Option = { id: string; text: string };
export type Response =
  | { type: 'single' | 'multiple'; options: Option[]; answer: string[] }
  | { type: 'number'; answer: number }
  | { type: 'expression'; answer: string; accepted?: string[] }
  | { type: 'slots'; answer: string[] }
  | { type: 'manual'; original?: unknown };
export type ScatterFigure = {
  kind: 'scatter';
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  xLabel: string;
  yLabel: string;
  alt: string;
  points: [number, number][];
};
export function validFigure(v: unknown): v is ScatterFigure {
  if (!v || typeof v !== 'object') return false;
  const f = v as ScatterFigure;
  return (
    f.kind === 'scatter' &&
    [f.xMin, f.xMax, f.yMin, f.yMax].every((n) => Number.isFinite(n) && Math.abs(n) <= 1000000) &&
    f.xMin < f.xMax &&
    f.yMin < f.yMax &&
    [f.xLabel, f.yLabel, f.alt].every(
      (x) => typeof x === 'string' && x.length > 0 && x.length <= 500,
    ) &&
    Array.isArray(f.points) &&
    f.points.length > 0 &&
    f.points.length <= 1000 &&
    f.points.every(
      (p) =>
        Array.isArray(p) &&
        p.length === 2 &&
        p.every(Number.isFinite) &&
        p[0] >= f.xMin &&
        p[0] <= f.xMax &&
        p[1] >= f.yMin &&
        p[1] <= f.yMax,
    )
  );
}
export type Question = {
  material?: Material;
  assets?: string[];
  visualOptions?: boolean;
  hint?: string;
  scoring?: 'partial' | 'exact';
  figure?: ScatterFigure;
  id: string;
  revision: number;
  subject: string;
  topics: string[];
  concepts?: string[];
  source: Source;
  content: string;
  response: Response;
  solution: string;
  contentMode?: 'inline' | 'reference' | 'pdf';
  transcription?: string;
  title?: string;
  solutionStatus?: 'draft' | 'reviewed' | 'answer-key';
};
export type Subject = { id: string; name: string; topics: Topic[]; category?: string };
export type Pack = {
  previousId?: string;
  images?: Record<string, string>;
  schemaVersion: 1;
  id: string;
  version: string;
  subjects: Subject[];
  questions: Question[];
};
export type Filter = { subjects?: string[]; years?: number[]; topics?: string[] };
export interface QuestionProvider {
  load(): Promise<Pack>;
}
export function filterQuestions(qs: Question[], f: Filter): Question[] {
  return qs.filter(
    (q) =>
      (!f.subjects?.length || f.subjects.includes(q.subject)) &&
      (!f.years?.length || (q.source.year !== undefined && f.years.includes(q.source.year))) &&
      (!f.topics?.length || q.topics.some((t) => f.topics!.includes(t))),
  );
}
export function sourceLabel(q: Question): string {
  const s = q.source;
  return `${s.year === undefined ? '' : s.year + ' '}${s.exam}・第 ${s.number} 題`;
}
const str = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;
const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every(str);
export function parsePack(value: unknown): Pack {
  const p = migrate(value) as Pack;
  const fail = () => {
    throw new Error('題庫格式無效或版本不相容');
  };
  if (
    !p ||
    p.schemaVersion !== 1 ||
    !str(p.id) ||
    !str(p.version) ||
    !Array.isArray(p.subjects) ||
    !Array.isArray(p.questions)
  )
    return fail();
  const subjects = new Map<string, Set<string>>();
  for (const s of p.subjects) {
    if (
      !s ||
      !str(s.id) ||
      !str(s.name) ||
      subjects.has(s.id) ||
      !Array.isArray(s.topics) ||
      !s.topics.every((t) => t && str(t.id) && str(t.name))
    )
      return fail();
    const topics = new Set(s.topics.map((t) => t.id));
    if (topics.size !== s.topics.length) return fail();
    indexTopics(s.topics);
    subjects.set(s.id, topics);
  }
  const ids = new Set<string>();
  const normalized: Question[] = [];
  const missing = new Set<string>();
  for (const original of p.questions) {
    const q = { ...original };
    if (q.solution === undefined || (typeof q.solution === 'string' && !q.solution.trim())) {
      q.solution = '';
      q.solutionStatus = 'answer-key';
    }
    if (
      !q ||
      !str(q.id) ||
      ids.has(q.id) ||
      !Number.isInteger(q.revision) ||
      q.revision < 1 ||
      !subjects.has(q.subject) ||
      !strings(q.topics) ||
      !str(q.content) ||
      typeof q.solution !== 'string'
    )
      return fail();
    const known = subjects.get(q.subject)!;
    if (!q.topics.length || q.topics.some((t) => !known.has(t))) {
      missing.add(q.subject);
      q.topics = [...new Set([...q.topics.filter((t) => known.has(t)), 'unclassified'])];
    }
    ids.add(q.id);
    if (q.figure !== undefined && !validFigure(q.figure)) return fail();
    const s = q.source;
    if (
      !s ||
      (s.family !== undefined &&
        (!str(s.family) || !/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,127}$/.test(s.family))) ||
      (s.examId !== undefined && !str(s.examId)) ||
      (s.examQuestionCount !== undefined &&
        (!Number.isInteger(s.examQuestionCount) ||
          s.examQuestionCount < 1 ||
          s.examQuestionCount > 500)) ||
      (s.groupId !== undefined && !str(s.groupId)) ||
      (s.page !== undefined && (!Number.isInteger(s.page) || s.page < 1 || s.page > 100)) ||
      !['official', 'mock', 'demo'].includes(s.kind) ||
      !str(s.exam) ||
      !str(s.number) ||
      (s.kind !== 'demo' && !Number.isInteger(s.year)) ||
      (s.year !== undefined && (!Number.isInteger(s.year) || s.year < 1))
    )
      return fail();
    if (
      s.paperPages !== undefined &&
      (!Number.isInteger(s.paperPages) || s.paperPages < 2 || s.paperPages > 101)
    )
      return fail();

    if (
      s.paperSha256 !== undefined &&
      (!str(s.paperSha256) || !/^[0-9a-f]{64}$/.test(s.paperSha256))
    )
      return fail();

    if (s.objectiveOnly !== undefined && typeof s.objectiveOnly !== 'boolean') return fail();

    q.response = normalizeResponse(q.response);
    if (
      s.pageAssets !== undefined &&
      (!validAssets(s.pageAssets) ||
        !s.page ||
        s.page > s.pageAssets.length ||
        s.pageAssets.length + 1 !== s.paperPages)
    )
      return fail();
    if (q.assets !== undefined && !validAssets(q.assets)) return fail();
    if (
      q.visualOptions !== undefined &&
      (typeof q.visualOptions !== 'boolean' || (q.visualOptions && !q.assets?.length))
    )
      return fail();
    if (
      q.material !== undefined &&
      (!q.material ||
        !str(q.material.content) ||
        q.material.content.length > 60000 ||
        (q.material.assets !== undefined && !validAssets(q.material.assets)))
    )
      return fail();
    if (q.hint !== undefined && !str(q.hint)) return fail();

    if (q.scoring !== undefined && !['partial', 'exact'].includes(q.scoring)) return fail();

    if (q.contentMode !== undefined && !['inline', 'reference', 'pdf'].includes(q.contentMode))
      return fail();
    if (
      (q.title !== undefined && !str(q.title)) ||
      (q.transcription !== undefined && !str(q.transcription)) ||
      (q.solutionStatus !== undefined &&
        !['draft', 'reviewed', 'answer-key'].includes(q.solutionStatus))
    )
      return fail();
    for (const rs of [s.regions, s.groupRegions])
      if (
        rs !== undefined &&
        (!Array.isArray(rs) ||
          !rs.length ||
          rs.length > 12 ||
          !rs.every(validRegion) ||
          rs.some((r) => r.page >= (s.paperPages ?? 101)))
      )
        return fail();
    if (q.contentMode === 'pdf' && (!s.regions?.length || !s.url)) return fail();
    for (const u of [s.url, s.answerUrl, s.rubricUrl])
      if (u !== undefined && (typeof u !== 'string' || !/^https:\/\//i.test(u))) return fail();

    normalized.push(q);
  }
  const canonical = p.subjects.map((s) =>
    missing.has(s.id) && !subjects.get(s.id)!.has('unclassified')
      ? { ...s, topics: [...s.topics, { id: 'unclassified', name: '未分類' }] }
      : s,
  );
  return { ...p, subjects: canonical, questions: normalized };
}
export class RemoteProvider implements QuestionProvider {
  constructor(private url: string) {}
  async load() {
    return (await import('./bank-import.js')).fetchImport(this.url);
  }
}

export function paperKey(s: Source) {
  return s.paperSha256 ? 'sha256:' + s.paperSha256 : (s.url ?? '');
}
