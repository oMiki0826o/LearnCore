import { safeId } from './identifiers.js';
import type { Question, Subject, Source } from './core.js';
import { indexTopics } from './curriculum.js';

type Header = Pick<Question, 'subject' | 'contentMode' | 'solutionStatus'> & {
  source: Pick<
    Source,
    'kind' | 'family' | 'examId' | 'examQuestionCount' | 'exam' | 'year' | 'objectiveOnly' | 'url'
  >;
};
type Row = [
  id: string,
  revision: number,
  header: number,
  number: string,
  topics: string[],
  groupId?: string,
];
type Summary = Pick<
  Question,
  'id' | 'revision' | 'subject' | 'topics' | 'source' | 'contentMode' | 'solutionStatus'
>;
type Index = {
  indexVersion?: number;
  headers?: Header[];
  questions: Row[] | Summary[];
  count: number;
  subjects: Subject[];
};

// Only the generated registry uses tuples. Pack authors still use ordinary questions.
export function compactIndex(questions: Question[]) {
  const headers: Header[] = [];
  const byHeader = new Map<string, number>();
  const rows = questions.map(
    ({ id, revision, subject, contentMode, solutionStatus, topics, source }) => {
      const {
        kind,
        family,
        examId,
        examQuestionCount,
        exam,
        year,
        number,
        groupId,
        objectiveOnly,
        url,
      } = source;
      const header = {
        subject,
        contentMode,
        solutionStatus,
        source: {
          kind,
          family,
          examId,
          examQuestionCount,
          exam,
          year,
          objectiveOnly,
          url: contentMode === 'pdf' ? url : undefined,
        },
      };
      const key = JSON.stringify(header);
      let slot = byHeader.get(key);
      if (slot === undefined) {
        slot = headers.push(header) - 1;
        byHeader.set(key, slot);
      }
      const row: Row = [id, revision, slot, number, topics];
      if (groupId !== undefined) row.push(groupId);
      return row;
    },
  );
  return { indexVersion: 2, headers, questions: rows };
}

export function expandIndex(entry: Index): Summary[] {
  if (!Array.isArray(entry.questions) || !entry.count || entry.questions.length !== entry.count)
    throw Error('索引題數不符');
  const subjects = new Map(
    entry.subjects.map((s) => {
      if (
        !safeId(s.id) ||
        typeof s.name !== 'string' ||
        !s.name ||
        (s.category !== undefined && !safeId(s.category)) ||
        !Array.isArray(s.topics) ||
        s.topics.some((topic) => !safeId(topic.id) || typeof topic.name !== 'string')
      )
        throw Error('無效的科目');
      return [s.id, indexTopics(s.topics).nodes] as const;
    }),
  );
  if (!subjects.size || subjects.size !== entry.subjects.length) throw Error('科目重複或缺漏');
  const seen = new Set<string>();
  // Never propagate content, answers or unknown properties from either index format.
  function summary(
    header: Header,
    id: string,
    revision: number,
    number: string,
    topics: string[],
    groupId?: string,
  ): Summary {
    const { subject, contentMode, solutionStatus } = header;
    const { kind, family, examId, examQuestionCount, exam, year, objectiveOnly, url } =
      header.source;
    const nodes = subjects.get(subject);
    if (
      !nodes ||
      !safeId(id) ||
      seen.has(id) ||
      !Number.isSafeInteger(revision) ||
      revision < 1 ||
      !Array.isArray(topics) ||
      !topics.length ||
      topics.some((t) => !nodes.has(t)) ||
      typeof number !== 'string' ||
      !number ||
      typeof exam !== 'string' ||
      ((entry.indexVersion !== undefined || kind !== undefined) &&
        !['official', 'mock', 'demo'].includes(kind)) ||
      (kind !== undefined && kind !== 'demo' && year === undefined) ||
      (year !== undefined && (!Number.isSafeInteger(year) || year < 1)) ||
      (family !== undefined && !safeId(family)) ||
      (examQuestionCount !== undefined &&
        (!Number.isSafeInteger(examQuestionCount) ||
          examQuestionCount < 1 ||
          examQuestionCount > 500)) ||
      (objectiveOnly !== undefined && typeof objectiveOnly !== 'boolean') ||
      (url !== undefined && !/^https:\/\//i.test(url)) ||
      !exam.trim() ||
      !number.trim() ||
      [family, examId, groupId, url].some((x) => x !== undefined && typeof x !== 'string') ||
      (contentMode !== undefined && !['inline', 'reference', 'pdf'].includes(contentMode)) ||
      (solutionStatus !== undefined &&
        !['draft', 'reviewed', 'answer-key'].includes(solutionStatus))
    )
      throw Error('題目索引格式錯誤');
    seen.add(id);
    return {
      id,
      revision,
      subject,
      topics,
      contentMode,
      solutionStatus,
      source: {
        kind,
        family,
        examId,
        examQuestionCount,
        exam,
        year,
        number,
        groupId,
        objectiveOnly,
        url: contentMode === 'pdf' ? url : undefined,
      },
    };
  }
  if (entry.indexVersion === undefined)
    return (entry.questions as Summary[]).map((q) =>
      summary(q, q.id, q.revision, q.source.number, q.topics, q.source.groupId),
    );
  if (entry.indexVersion !== 2 || !Array.isArray(entry.headers)) throw Error('不支援此索引版本');
  const headers = entry.headers;
  return (entry.questions as Row[]).map((row) => {
    if (!Array.isArray(row) || row.length < 5 || row.length > 6) throw Error('無效的索引列');
    const [id, revision, slot, number, topics, groupId] = row;
    const header = headers[slot];
    if (!Number.isInteger(slot) || !header?.source) throw Error('找不到試卷索引');
    return summary(header, id, revision, number, topics, groupId);
  });
}
