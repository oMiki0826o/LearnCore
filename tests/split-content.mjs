import { relatedTitle } from '../dist/src/catalog.js';
import { compactIndex, expandIndex } from '../dist/src/pack-index.js';
import { answerProof } from '../scripts/solution-record.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const read = (path) => JSON.parse(readFileSync('dist/' + path, 'utf8'));

// compile-bank creates the raw packs; the deployment build creates split files.
test('deployment manifests reproduce all original questions and solutions', () => {
  const entries = read('packs/index.json');
  let count = 0;
  for (const entry of entries) {
    const pack = read('packs/' + entry.file);
    let checked = 0;
    const root = 'packs/content/' + entry.id + '/';
    const manifest = read(root + 'manifest.json');
    const remaining = new Map(pack.questions.map((q) => [q.id, q]));
    assert.equal(manifest.version, entry.version);
    assert.equal(
      entry.bytes,
      manifest.files.reduce((n, f) => n + f.size, 0),
    );
    assert.equal(new Set(manifest.files.map((f) => f.path)).size, manifest.files.length);
    for (const file of manifest.files) {
      const bytes = readFileSync('dist/' + file.path);
      assert.equal(file.size, bytes.length);
      assert.equal(file.integrity, 'sha256-' + createHash('sha256').update(bytes).digest('base64'));
      if (!file.path.startsWith('./' + root + 'question-')) continue;
      {
        const { id, version, question: q } = JSON.parse(bytes);
        assert.equal(id, entry.id);
        assert.equal(version, entry.version);
        assert.equal(file.path, './' + root + 'question-' + q.id + '.json');
        assert.ok(!('solution' in q));
        const solution = read(root + 'solution-' + q.id + '.json');
        assert.equal(solution.schemaVersion, 1);
        assert.equal(solution.bank, entry.id);
        assert.equal(solution.questionId, q.id);
        assert.equal(
          solution.solutionVersion,
          createHash('sha256').update(solution.solution).digest('hex'),
        );
        assert.equal(solution.source.version, entry.version);
        assert.equal(
          solution.source.kind,
          q.solutionStatus === 'reviewed'
            ? 'local-reviewed'
            : q.response.type === 'manual' || q.source.family === 'training'
              ? 'local-draft'
              : 'answer-checked',
        );
        assert.equal(
          solution.answerVerified,
          q.response.type !== 'manual' && q.source.family !== 'training',
        );
        if (q.response.type === 'manual') {
          assert.match(solution.solution, /^參考答案[：:]\s*\S/u, q.id);
          assert.match(q.source.rubricUrl, /^https:\/\/www\.ceec\.edu\.tw\/.+\.pdf$/i, q.id);
        }
        if (solution.answerVerified) {
          assert.match(solution.answerPdfSha256, /^[0-9a-f]{64}$/);
          assert.equal(solution.answerPdfSha256, entry.answerProof[q.source.year]);
          assert.equal(solution.answerUrl, q.source.answerUrl);
          checked++;
        } else assert.equal(solution.answerPdfSha256, null);
        assert.equal(solution.id, q.id);
        assert.equal(solution.revision, q.revision);
        assert.equal(solution.status, q.solutionStatus);
        assert.deepEqual({ ...q, solution: solution.solution }, remaining.get(q.id));
        remaining.delete(q.id);
        count++;
      }
    }
    assert.equal(remaining.size, 0);
    assert.equal(entry.checked, checked);
  }
  assert.equal(count, 3869);
});

test('111–115 English vocabulary prompts retain blanks and matching draft explanations', () => {
  const { questions } = read('packs/gsat-english.json');
  for (let year = 111; year <= 115; year++) {
    for (let number = 1; number <= 10; number++) {
      const q = questions.find(
        (q) => Number(q.source.year) === year && Number(q.source.number) === number,
      );
      assert.ok(q, year + ' #' + number);
      assert.equal(q.content.match(/_{3,}/g)?.length, 1, q.id);
      const [answer] = q.response.answer;
      const word = q.response.options.find((o) => o.id === answer).text;
      assert.ok(q.solution.includes('選 ' + answer + '，填入「' + word + '」'), q.id);
      assert.ok(q.solution.split('\n\n')[1]?.length > 20, q.id);
      assert.notEqual(q.solutionStatus, 'answer-key', q.id);
    }
  }
});

import { solutionTasks } from '../scripts/solution-tasks.mjs';

test('independent solution batches omit answers and separate missing from draft', () => {
  const remaining = new Map();
  for (const entry of read('packs/index.json')) {
    for (const q of read('packs/' + entry.file).questions) remaining.set(entry.id + '/' + q.id, q);
  }
  for (const [mode, status] of [
    ['missing', 'answer-key'],
    ['review', 'draft'],
  ]) {
    for (const task of solutionTasks(mode)) {
      const line = JSON.stringify(task);
      const key = task.packId + '/' + task.questionId;
      const original = remaining.get(key);
      assert.equal(original.solutionStatus, status);
      for (const field of ['content', 'material', 'assets', 'figure', 'visualOptions'])
        assert.deepEqual(task[field], original[field], key + ' ' + field);
      assert.deepEqual(task.options, original.response.options);
      remaining.delete(key);
      assert.doesNotMatch(line, /"(?:answer|answerUrl|response|solution|solutionStatus)":/);
      assert.match(task.inputHash, /^[0-9a-f]{64}$/);
      for (const file of [...(task.assets ?? []), ...(task.material?.assets ?? [])])
        assert.ok(readFileSync('dist/' + task.assetRoot + file).length > 0);
    }
  }
  assert.ok([...remaining.values()].every((q) => q.solutionStatus === 'reviewed'));
});

test('answer evidence is invalidated by content, version or question-count changes', () => {
  const pack = read('packs/gsat-english.json');
  const audit = JSON.parse(readFileSync('docs/answer-audit.json', 'utf8'));
  const hash = createHash('sha256')
    .update(readFileSync('dist/packs/gsat-english.json'))
    .digest('hex');
  assert.equal(Object.keys(answerProof(pack, hash, audit)).length, 5);
  assert.deepEqual(answerProof(pack, 'stale', audit), {});
  assert.deepEqual(answerProof({ ...pack, version: 'changed' }, hash, audit), {});
  const year = pack.questions.pop().source.year;
  assert.equal(answerProof(pack, hash, audit)[year], undefined);
});

import { answerMatches, checkSolutions } from '../scripts/check-solutions.mjs';
test('draft comparison preserves slot order, ignores choice order and never promotes to verified', () => {
  const tasks = [...solutionTasks('missing'), ...solutionTasks('review')];
  const rows = [];
  for (const type of ['single', 'multiple', 'slots', 'manual']) {
    const task = tasks.find((t) => t.type === type);
    const path = 'packs/content/' + task.packId + '/question-' + task.questionId + '.json';
    const { answer } = read(path).question.response;
    rows.push({
      ...task,
      answer: type === 'multiple' ? [...answer].reverse() : answer,
      solution: '待複查',
    });
  }
  assert.deepEqual(
    checkSolutions(rows).map((r) => [r.status, r.matchesBank, r.answerVerified]),
    [
      ['draft', true, false],
      ['draft', true, false],
      ['draft', true, false],
      ['draft', null, false],
    ],
  );
  const slots = tasks.find(
    (t) =>
      t.type === 'slots' &&
      new Set(
        read('packs/content/' + t.packId + '/question-' + t.questionId + '.json').question.response
          .answer,
      ).size > 1,
  );
  const answer = read('packs/content/' + slots.packId + '/question-' + slots.questionId + '.json')
    .question.response.answer;
  const rotated = [...answer.slice(1), answer[0]];
  assert.equal(
    checkSolutions([{ ...slots, answer: rotated, solution: '結論有疑義' }])[0].status,
    'disputed',
  );
  assert.throws(() => checkSolutions([{ ...rows[0], inputHash: 'old' }]), /版本/);
  assert.throws(() => checkSolutions([rows[0], rows[0]]), /重複/);
});

test('compact registry preserves every question association and original paper order', () => {
  const entries = read('packs/index.json');
  const legacy = [];
  for (const entry of entries) {
    const { headers, indexVersion, ...meta } = entry;
    const { questions } = read('packs/' + entry.file);
    const expected = questions.map(
      ({ id, revision, subject, topics, contentMode, solutionStatus, source }) => {
        const {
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
        return {
          id,
          revision,
          subject,
          topics,
          contentMode,
          solutionStatus,
          source: {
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
      },
    );
    const original = JSON.parse(JSON.stringify({ ...meta, questions: expected }));
    legacy.push(original);
    assert.equal(indexVersion, 2);
    assert.deepEqual(JSON.parse(JSON.stringify(expandIndex(original))), original.questions);
    const decoded = expandIndex(entry);
    for (const [i, q] of decoded.entries()) {
      assert.equal(q.source.kind, questions[i].source.kind);
      delete q.source.kind;
    }
    assert.deepEqual(JSON.parse(JSON.stringify(decoded)), original.questions);
    const broken = structuredClone(entry);
    broken.questions[0][2] = headers.length;
    assert.throws(() => expandIndex(broken), /試卷索引/);
    broken.questions[0] = broken.questions[1];
    assert.throws(() => expandIndex(broken), /索引格式/);
  }
  const size = (value) => Buffer.byteLength(JSON.stringify(value));
  assert.ok(size(entries) < size(legacy) / 2);
});

test('compact index retains PDF URLs, mixed subjects and shuffled group members', () => {
  const base = read('packs/gsat-english.json').questions[0];
  const questions = ['x', 'y', 'x'].map((subject, i) => ({
    ...base,
    id: 'mixed-' + i,
    subject,
    topics: ['t'],
    contentMode: 'pdf',
    source: {
      ...base.source,
      number: String(3 - i),
      groupId: 'shared',
      url: 'https://example.org/paper.pdf',
    },
  }));
  const entry = {
    count: 3,
    subjects: ['x', 'y'].map((id) => ({ id, name: id, topics: [{ id: 't', name: 't' }] })),
    ...compactIndex(questions),
  };
  assert.equal(entry.headers.length, 2);
  const decoded = expandIndex(entry);
  assert.deepEqual(
    decoded.map((q) => q.source.number),
    ['3', '2', '1'],
  );
  assert.deepEqual(
    decoded.map((q) => q.subject),
    ['x', 'y', 'x'],
  );
  assert.ok(
    decoded.every(
      (q) => q.source.groupId === 'shared' && q.source.url === 'https://example.org/paper.pdf',
    ),
  );
});

test('neither registry format can supply answer data or malformed topic IDs', () => {
  const compact = read('packs/index.json')[0];
  const legacy = {
    questions: expandIndex(compact),
    subjects: compact.subjects,
    count: compact.count,
  };
  for (const entry of [compact, legacy]) {
    const target = entry.headers?.[entry.questions[0][2]] ?? entry.questions[0];
    Object.assign(target, { response: { answer: ['A'] }, solution: 'embedded', content: 'stale' });
    target.source.regions = [{}];
    const [q] = expandIndex(entry);
    for (const field of ['response', 'solution', 'content']) assert.ok(!(field in q));
    assert.ok(!('regions' in q.source));
    const broken = structuredClone(entry);
    broken.subjects[0].topics[0].id = 10;
    assert.throws(() => expandIndex(broken), /科目/);
  }
});

test('the shipped CSP permits the exact import map and preserves the release metadata', () => {
  const html = readFileSync('dist/index.html', 'utf8');
  const map = html.split('<script type="importmap">')[1].split('</script>')[0];
  const digest = createHash('sha256').update(map).digest('base64');
  assert.equal(html.match(/script-src\s+([^;]+)/)[1], "'self' 'sha256-" + digest + "'");
  assert.equal(JSON.parse(map).imports.fflate, './vendor/fflate.js');
  assert.ok(readFileSync('dist/vendor/fflate.js').length > 0);
  assert.match(html, /name="learncore-commit" content="(?:local|[a-f0-9]+)"/);
  assert.ok(
    html.includes('name="learncore-version" content="' + read('version.json').version + '"'),
  );
  assert.ok(!html.includes('__IMPORT_MAP_HASH__'));
});

test('published solutions have structured steps and consistent answer lines', () => {
  for (const entry of read('packs/index.json')) {
    for (const q of read('packs/' + entry.file).questions) {
      const solution = q.solution;
      assert.doesNotMatch(solution, /\uFFFD|[\ue000-\uf8ff]/u, q.id);
      if (q.source.family === 'training') {
        assert.ok(solution.trim().length > 5, q.id);
        assert.equal(q.solutionStatus, 'draft');
        assert.equal(q.source.kind, 'demo');
        const options = q.response.options;
        assert.equal(new Set(options.map((o) => o.text.trim())).size, options.length, q.id);
        for (const answer of q.response.answer) {
          const option = options.find((o) => o.id === answer);
          assert.ok(option, q.id);
          if (q.topics[0].startsWith('essay-'))
            assert.ok(solution.split('\n')[0].includes(option.text.replace(/。$/, '')), q.id);
        }
        continue;
      }
      for (const title of ['核心觀念', '詳細解析', '常見錯誤'])
        assert.ok(solution.includes('## ' + title), q.id);
      for (const line of solution.split('\n'))
        assert.equal((line.match(/\$/g) ?? []).length % 2, 0, q.id);
      const lead = solution.split('\n')[0].normalize('NFKC');
      if (q.response.type === 'manual') continue;
      const actual =
        q.response.type === 'slots' && q.source.family === 'ast'
          ? lead.includes('依序為')
            ? lead
                .split('依序為')
                .at(-1)
                .match(/[0-9±-]/g)
            : Array.from(lead.matchAll(/為 `?([0-9±-])/g), (m) => m[1])
          : q.response.type === 'slots'
            ? lead
                .split('(')
                .at(-1)
                .match(/[0-9-]/g)
            : lead.startsWith('第 ')
              ? [lead.match(/選 ([A-J])/)[1]]
              : lead
                  .replace(/^正確選項[為:] */, '')
                  .replace(/(?<=[A-J0-9])\(.*/, '')
                  .match(/[A-J0-9]/g);
      assert.deepEqual(actual, q.response.answer, q.id);
    }
  }
});

test('all knowledge links resolve in both directions and are available offline', () => {
  let articles = 0,
    multi = 0,
    objective = 0,
    manual = 0,
    reviewed = 0;
  const images = new Set();
  for (const entry of read('packs/index.json')) {
    const { questions } = read('packs/' + entry.file);
    const path = 'packs/content/' + entry.id + '/';
    if (entry.families.includes('training')) {
      assert.equal(questions.length, 1309);
      assert.equal(questions.filter((q) => q.topics[0].startsWith('essay-')).length, 1084);
      assert.equal(entry.subjects[0].topics.filter((t) => t.parentId === 'classic').length, 15);
      continue;
    }
    const files = new Set(read(path + 'manifest.json').files.map((f) => f.path));
    const topics = new Map();
    for (const q of questions) {
      if (q.response.type === 'manual') manual++;
      else objective++;
      if (q.solutionStatus === 'reviewed') reviewed++;
      assert.ok(q.concepts.length, q.id);
      if (q.concepts.length > 1) multi++;
      for (const concept of q.concepts) {
        if (!topics.has(concept)) topics.set(concept, []);
        topics.get(concept).push(q.id);
      }
      for (const name of [...(q.assets ?? []), ...(q.material?.assets ?? [])]) {
        const asset = './packs/assets/' + entry.id + '/' + name;
        assert.ok(files.has(asset), asset);
        images.add(asset);
      }
    }
    for (const [concept, ids] of topics) {
      const file = path + 'knowledge-' + concept + '.json';
      assert.ok(files.has('./' + file), file);
      const data = read(file);
      assert.equal(data.id, concept);
      assert.equal(data.bank, entry.id);
      assert.deepEqual(data.related, ids);
      assert.ok(data.body.includes('## 核心定義'), file);
      assert.ok(!data.body.includes('�'), file);
      articles++;
    }
  }
  assert.deepEqual(
    { articles, multi, objective, manual, reviewed, images: images.size },
    { articles: 217, multi: 1119, objective: 2159, manual: 401, reviewed: 21, images: 733 },
  );
});

test('related question titles follow the exam family and preserve other exam names', () => {
  const title = (family, exam, year) =>
    relatedTitle({ source: { family, exam, year, number: '2' } });
  assert.equal(title('gsat', 'GSAT', 115), '115 學測・第 2 題');
  assert.equal(title('ast', 'AST', 114), '114 分科測驗・第 2 題');
  assert.equal(title('other', '自訂練習'), '自訂練習・第 2 題');
});

test('draft comparison grades numeric and expression answers using the practice rules', () => {
  const matches = (type, answer, input) => answerMatches({ response: { type, answer } }, input);
  for (const type of ['number', 'expression']) {
    const key = type === 'number' ? 0.5 : '1/2';
    for (const value of [0.5, '2/4', 'sqrt(4)/4']) assert.equal(matches(type, key, value), true);
    for (const value of [0.6, '-1/2', '1/0', [], null, {}, NaN])
      assert.equal(matches(type, key, value), false);
  }
  assert.equal(matches('number', 0, '0.0000000000000001'), false);
  assert.equal(matches('number', 0, '0.1+0.2-0.3'), true);
  assert.equal(matches('number', 0.3, 0.1 + 0.2), true);
  assert.equal(matches('number', 0.3, '0.30000000000000004'), true);
  assert.equal(matches('manual', undefined, 42), null);
});

test('GSAT math B retains readable stems, groups, tables and formula options', () => {
  const bank = 'tw-gsat-math-b';
  const papers = Array.from({ length: 100 }, (_, i) => {
    const year = 111 + Math.floor(i / 20);
    const id = bank + '-' + year + '-q' + String((i % 20) + 1).padStart(2, '0');
    const { question } = read('packs/content/' + bank + '/question-' + id + '.json');
    const texts = [
      question.content,
      question.material?.content ?? '',
      ...(question.response.options ?? []).map((o) => o.text),
    ];
    for (const text of texts) assert.doesNotMatch(text, /[\ue000-\uf8ff\ufffd]/u, id);
    return question;
  });
  const table = papers[29].content
    .split('\n')
    .filter((line) => line.startsWith('|'))
    .map((line) => line.slice(1, -1).split('|').map((cell) => cell.trim()));
  assert.deepEqual(table.map((row) => row.length), [14, 14, 14, 14]);
  assert.deepEqual(table[2].slice(1, 6), ['X', '', '', '2X', '']);
  assert.deepEqual(table[3].slice(1, 6), ['Y', '', '2Y', '', '4Y']);
  assert.ok(papers[35].content.includes('\\frac{\\Box\\Box\\Box}{24}'));
  const questions = papers.slice(0, 20);
  assert.equal(questions[2].response.options[4].text, '35');
  assert.match(questions[15].content, /\\frac\{1\}\{15\}.*\\frac\{2\}\{9\}/);
  assert.deepEqual(
    questions[17].response.options.map((o) => o.text),
    [36, 18, 20, 10, 8].map((d) => '$\\frac{\\pi}{' + d + '}$'),
  );
  for (const q of questions.slice(17)) {
    assert.ok(q.material.content.includes('偏移距離'));
    assert.ok(q.material.assets.includes('111-group-18-20-0.webp'));
  }
});

test('science transcripts contain no broken glyphs in stems, shared passages or choices', () => {
  const { questions } = read('packs/gsat-science.json');
  assert.equal(questions.length, 289);
  for (const q of questions) {
    for (const value of [
      q.content,
      q.material?.content ?? '',
      ...(q.response.options ?? []).map((o) => o.text),
    ]) {
      assert.doesNotMatch(value, /[\ue000-\uf8ff\ufffd]/u, q.id);
    }
  }
});

import { reviewFingerprint } from '../scripts/review-fingerprint.mjs';

test('reviewed explanations remain bound to the assessed question, answer and images', () => {
  const hashes = JSON.parse(readFileSync('docs/review-baseline.json', 'utf8'));
  const seen = new Set();
  for (const entry of read('packs/index.json')) {
    for (const q of read('packs/' + entry.file).questions) {
      if (q.solutionStatus !== 'reviewed') continue;
      const key = entry.id + '/' + q.id;
      const expected = hashes[key];
      assert.ok(expected, key + ' lacks a review record');
      assert.equal(reviewFingerprint(entry.id, q), expected, key + ' changed since review');
      seen.add(key);
    }
  }
  assert.deepEqual(seen, new Set(Object.keys(hashes)));
});
