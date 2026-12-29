// Keep this pure: the build also embeds it in the worker for old offline packs.
export function solutionRecord(pack, q, proof, solutionVersion) {
  const keyOnly = q.solutionStatus === 'answer-key';
  const reviewed = q.solutionStatus === 'reviewed';
  const manual = q.response.type === 'manual';
  const answerPdfSha256 = manual ? null : (proof[pack.id]?.[q.source.year] ?? null);
  return {
    schemaVersion: 1,
    bank: pack.id,
    id: q.id,
    questionId: q.id,
    revision: q.revision,
    solutionVersion,
    status: q.solutionStatus,
    solution: q.solution,
    answerVerified: !!answerPdfSha256,
    answerPdfSha256,
    answerUrl: manual ? null : (q.source.answerUrl ?? null),
    source: {
      kind: keyOnly
        ? 'answer-key'
        : reviewed
          ? 'local-reviewed'
          : answerPdfSha256
            ? 'answer-checked'
            : 'local-draft',
      origin: keyOnly
        ? '大考中心答案整理'
        : reviewed
          ? 'LearnCore 詳解（AI 複核）'
          : answerPdfSha256
            ? 'LearnCore 詳解（答案已核對，推導待複核）'
            : manual
              ? 'LearnCore 自評參考解答（待複核）'
              : 'LearnCore 參考解答（待核對）',
      version: pack.version,
      author: null,
      license: null,
      reviewedAt: null,
    },
  };
}

export function answerProof(pack, compiledHash, audit) {
  const proof = {};
  if (audit.schemaVersion !== 1 || !Array.isArray(audit.papers)) return proof;
  for (const item of audit.papers) {
    if (
      item.pack !== pack.id ||
      item.version !== pack.version ||
      item.compiledPackSha256 !== compiledHash ||
      !/^[a-f0-9]{64}$/.test(item.answerPdfSha256)
    )
      continue;
    const rows = pack.questions.filter((q) => q.source.year === item.year);
    if (
      !rows.length ||
      rows.filter((q) => q.response.type !== 'manual').length !== item.objective ||
      rows.length !== item.objective + item.manual
    )
      continue;
    if (Object.hasOwn(proof, item.year))
      throw Error('重複答案核對紀錄 ' + pack.id + ' ' + item.year);
    proof[item.year] = item.answerPdfSha256;
  }
  return proof;
}
