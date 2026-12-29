import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { compileCollection } from '../scripts/compile-bank.mjs';
import { parseImport } from '../dist/src/bank-import.js';
import { indexQuestions, indexTopics } from '../dist/src/curriculum.js';
import { score, paperKey } from '../dist/src/core.js';
import { buildSession, eligible } from '../dist/src/session.js';
import { examCollections } from '../dist/src/catalog.js';
const read = (name) => JSON.parse(readFileSync('dist/packs/' + name, 'utf8'));
const fixture = read('gsat-english.json');
test('six collections cover the five GSAT years, including every objective key', () => {
  const expected = {
    'math-a': [20, 20, 20, 20, 20],
    'math-b': [18, 18, 18, 18, 18],
    english: [47, 47, 47, 47, 47],
    science: [52, 52, 48, 48, 48],
    social: [57, 56, 54, 54, 54],
    chinese: [34, 34, 33, 33, 33],
  };
  const entries = read('registry.json');
  assert.equal(entries.filter((e) => e.primary).length, 1);
  for (const [subject, counts] of Object.entries(expected)) {
    const entry = entries.find((e) => e.id === 'tw-gsat-' + subject);
    const pack = parseImport(JSON.stringify(read(entry.file)), true);
    assert.equal(pack.questions.length, entry.count);
    const exams = examCollections(pack.questions);
    assert.equal(exams.length, 5);
    for (const exam of exams) {
      const qs = exam.questions;
      const manualCounts = {
        'math-a': [2, 2, 2, 2, 2],
        'math-b': [2, 2, 2, 2, 2],
        english: [4, 5, 5, 5, 5],
        science: [8, 8, 8, 9, 8],
        social: [10, 10, 10, 10, 11],
        chinese: [3, 3, 3, 3, 3],
      };
      assert.equal(
        qs.filter((q) => q.response.type === 'manual').length,
        manualCounts[subject][exam.year - 111],
      );
      assert.equal(
        qs.filter((q) => q.response.type !== 'manual').length,
        counts[exam.year - 111] - (subject === 'math-a' ? 2 : 0),
      );
      const scope = {
        subject,
        examKey: exam.key,
        complete: true,
        readyPapers: [paperKey(qs[0].source)],
      };
      assert.equal(
        buildSession(pack.questions, {}, {}, { scope, count: 500, mode: 'exam', now: 0 }).length,
        qs.length,
      );
      for (const q of qs) {
        if (subject !== 'math-a') {
          assert.equal(q.contentMode, 'inline');
          assert.ok(!q.content.includes('原卷第'));
          if (q.response.options?.every((o) => o.id === o.text))
            assert.ok(q.assets?.length && q.visualOptions, q.id);
          assert.ok(!q.source.objectiveOnly);
          assert.match(q.source.paperSha256, /^[a-f0-9]{64}$/);
          assert.equal(new URL(q.source.url).hostname, 'www.ceec.edu.tw');
          if (q.response.type !== 'manual')
            assert.ok(q.source.regions.some((region) => region.page === q.source.page));
        }
        if (q.response.type !== 'manual') assert.equal(score(q, q.response.answer), 1);
      }
    }
  }
});
test('discover a new 21-question pack with 4 options and a custom exam family', (t) => {
  const root = mkdtempSync('dist/collection-');
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const pack = root + '/packs/new',
    folder = pack + '/exams/2050';
  mkdirSync(folder, { recursive: true });
  const md = (name, meta, body = '') =>
    writeFileSync(name, '---\n' + JSON.stringify(meta) + '\n---\n' + body);
  md(pack + '/pack.md', {
    schemaVersion: 1,
    id: 'trial',
    subject: 'literature',
    name: 'Literature',
    version: '1',
    examType: 'qualifier',
  });
  writeFileSync(pack + '/curriculum.md', '# A {#a}\n## B {#b}\n### C {#c}');
  md(folder + '/exam.md', { exam: 'New', year: 2050, kind: 'mock', questionCount: 21 });
  for (let i = 1; i <= 21; i++)
    md(
      folder + '/' + i + '.md',
      {
        revision: 1,
        number: i,
        topics: ['b', 'c'],
        custom: i,
        response: { type: 'single', answer: ['B'] },
      },
      '# 題目\nQuestion\n## 選項\n- A. one\n- B. two\n- C. three\n- D. four\n## 解析\nSolution',
    );
  const [entry] = compileCollection(root + '/packs', root + '/out');
  assert.equal(entry.count, 21);
  assert.deepEqual(entry.families, ['qualifier']);
  const compiled = JSON.parse(readFileSync(root + '/out/' + entry.file));
  assert.equal(compiled.questions[0].custom, 1);
  assert.equal(indexQuestions(compiled.subjects[0], compiled.questions).get('a').length, 21);
});
test('reject orphan and cyclic topics and isolate unknown responses', () => {
  assert.throws(() => indexTopics([{ id: 'a', parentId: 'b' }]));
  assert.throws(() =>
    indexTopics([
      { id: 'a', parentId: 'b' },
      { id: 'b', parentId: 'a' },
    ]),
  );
  const { subjects, questions, id, version } = fixture;
  const pack = parseImport(
    JSON.stringify({
      schemaVersion: 2,
      manifest: { id, version },
      subjects,
      questions: [{ ...questions[0], response: { type: 'future' } }, questions[1]],
    }),
  );
  assert.equal(score(pack.questions[0], ['B']), null);
  assert.equal(score(pack.questions[1], questions[1].response.answer), 1);
  const q = questions[0];
  assert.deepEqual(
    eligible([{ ...q, contentMode: 'pdf' }], { subject: q.subject, readyPapers: [q.source.url] }),
    [],
  );
});
test('partial credit excludes blank, repeated and nonexistent responses', () => {
  const q = read('gsat-math-a.json').questions[6];
  assert.equal(score(q, ['2']), 0.6);
  for (const a of [[], ['2', '2'], ['2', 'x']]) assert.equal(score(q, a), 0);
});

test('unrecognized topics stay playable under a stable fallback', () => {
  const q = fixture.questions[0];
  const pack = parseImport(
    JSON.stringify({ ...fixture, questions: [{ ...q, topics: ['unmapped'] }] }),
  );
  assert.deepEqual(pack.questions[0].topics, ['unclassified']);
  assert.equal(pack.subjects[0].topics.at(-1).id, 'unclassified');
});
test('map question preserves the required illustration and all assets resolve', () => {
  const map = fixture.questions.find((q) => q.id === 'tw-gsat-english-112-q44');
  assert.ok(map.assets.length && map.visualOptions);
  for (const entry of read('registry.json')) {
    const pack = read(entry.file);
    const refs = new Set();
    for (const q of pack.questions) {
      for (const image of [...(q.assets ?? []), ...(q.material?.assets ?? [])]) refs.add(image);
      for (const option of q.response.options ?? [])
        assert.doesNotMatch(option.text, /(?:背面[尚還]有試題| - \d+ -$)/);
    }
    for (const image of refs)
      assert.ok(readFileSync('dist/packs/assets/' + entry.id + '/' + image).length);
  }
});

test('uninstalled AST subjects expose independent, browsable chapter trees', async () => {
  const { outlines } = await import('../dist/src/catalog.js');
  for (const name of [
    'physics',
    'biology',
    'chemistry',
    'civics',
    'history',
    'geography',
    'math-jia',
    'math-yi',
  ]) {
    const tree = indexTopics(outlines[name]);
    assert.ok(tree.children.get(undefined).length >= 5);
    assert.ok(
      tree.children.get(undefined).every((node) => tree.children.get(node.id)?.length >= 2),
    );
  }
});
