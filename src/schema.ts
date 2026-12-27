type RecordData = Record<string, unknown>;
const record = (v: unknown): v is RecordData => !!v && typeof v === 'object' && !Array.isArray(v);
export function migrate(value: unknown): unknown {
  if (!record(value) || value.schemaVersion !== 2) return value;
  // Version 2 separates publication metadata from the subject and question collections.
  const { manifest, subjects, questions, ...extensions } = value;
  if (!record(manifest) || !Array.isArray(subjects) || !Array.isArray(questions))
    throw Error('無效的第二版題庫');
  return {
    ...extensions,
    ...manifest,
    schemaVersion: 1,
    subjects,
    questions: questions.map((q) => {
      if (!record(q) || !record(q.response)) return q;
      const r = q.response;
      const type =
        r.type === 'single-choice'
          ? 'single'
          : r.type === 'multiple-choice'
            ? 'multiple'
            : r.type === 'numeric'
              ? 'number'
              : r.type;
      const answer = type === 'single' && typeof r.answer === 'string' ? [r.answer] : r.answer;
      return { ...q, response: { ...r, type, answer } };
    }),
  };
}
