import { zipSync, strToU8 } from 'fflate';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compactIndex, expandIndex } from '../dist/src/pack-index.js';
import { examCollections } from '../dist/src/catalog.js';
import { grade } from '../dist/src/responses.js';
import { scopeCounts } from '../dist/src/session.js';
import {
  parseImport,
  MAX_BYTES,
  MAX_PACK_BYTES,
  fileImport,
  validateReplacement,
  readBounded,
  parseArchive,
  folderImport,
  parseBytes,
} from '../dist/src/bank-import.js';
const pack = {
  schemaVersion: 1,
  id: 'custom',
  version: '1',
  subjects: [{ id: 's', name: '測試', topics: [{ id: 't', name: '章節' }] }],
  questions: [
    {
      id: 'q',
      revision: 1,
      subject: 's',
      topics: ['t'],
      source: { kind: 'demo', exam: '自製', number: '1' },
      content: '1+1?',
      response: {
        type: 'single',
        options: [
          { id: 'a', text: '1' },
          { id: 'b', text: '2' },
        ],
        answer: ['b'],
      },
      solution: '2',
    },
  ],
};
test('import rejects broken JSON, empty bank, duplicate IDs and placeholders', () => {
  assert.equal(parseImport(JSON.stringify(pack)).id, 'custom');
  for (const x of [
    '{',
    JSON.stringify({ ...pack, questions: [] }),
    JSON.stringify({ ...pack, questions: [pack.questions[0], pack.questions[0]] }),
    JSON.stringify({
      ...pack,
      questions: [{ ...pack.questions[0], content: '從官方原卷顯示完整題目、選項及附圖。' }],
    }),
  ])
    assert.throws(() => parseImport(x));
});
test('replacement requires revision bump for changed question and cannot shadow bundled bank', () => {
  const a = parseImport(JSON.stringify(pack));
  assert.throws(() => validateReplacement({ ...a, id: 'tw-gsat-math-a' }));
  assert.throws(() =>
    validateReplacement(
      { ...a, version: '2', questions: [{ ...a.questions[0], content: 'changed' }] },
      a,
    ),
  );
  assert.doesNotThrow(() =>
    validateReplacement(
      { ...a, version: '2', questions: [{ ...a.questions[0], content: 'changed', revision: 2 }] },
      a,
    ),
  );
});
test('bounded response rejects oversized stream even without content-length', async () => {
  assert.equal(await readBounded(new Response('abc'), 3), 'abc');
  await assert.rejects(readBounded(new Response('abcd'), 3));
});

test('ZIP accepts compiled JSON and independent Markdown sources', async () => {
  const data = zipSync({ 'pack.json': strToU8(JSON.stringify(pack)) });
  assert.deepEqual(await parseBytes(data), pack);
  const { questions, ...manifest } = pack;
  const { content, solution, ...meta } = questions[0];
  const md =
    '---\n' + JSON.stringify(meta) + '\n---\n# 題目\n\n' + content + '\n\n# 解析\n\n' + solution;
  assert.deepEqual(
    await parseArchive(
      zipSync({
        'manifest.json': strToU8(JSON.stringify(manifest)),
        'questions/q.md': strToU8(md),
      }),
    ),
    pack,
  );
});
test('ZIP rejects unsafe paths, mixed formats, and over-limit expansion', async () => {
  for (const files of [
    { '../pack.json': strToU8(JSON.stringify(pack)) },
    { 'pack.json': strToU8(JSON.stringify(pack)), 'malicious.js': strToU8('alert(1)') },
    { 'pack.json': strToU8(JSON.stringify(pack)), 'manifest.json': strToU8('{}') },
  ])
    await assert.rejects(parseArchive(zipSync(files)));
});
test('unsafe TeX is rejected', () =>
  assert.throws(() =>
    parseImport(
      JSON.stringify({
        ...pack,
        questions: [{ ...pack.questions[0], content: '$\\href{javascript:alert(1)}{x}$' }],
      }),
    ),
  ));

test('portable ZIP verifies and installs referenced images only', async () => {
  const png = Uint8Array.from(
    Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
      'base64',
    ),
  );
  const question = { ...pack.questions[0], assets: ['chart.png'] };
  const raw = JSON.stringify({ ...pack, questions: [question] });
  assert.throws(() => parseImport(raw));
  const withImage = (bytes) => zipSync({ 'pack.json': strToU8(raw), 'assets/chart.png': bytes });
  const saved = await parseArchive(withImage(png));
  assert.match(saved.images['chart.png'], /^data:image\/png;base64,/);
  assert.deepEqual(parseImport(JSON.stringify(saved)), saved);
  await assert.rejects(() => parseArchive(withImage(strToU8('<svg/>'))));
  await assert.rejects(() =>
    parseArchive(zipSync({ 'pack.json': strToU8(raw), 'assets/../chart.png': png })),
  );
});

test('replacing an image requires revisions on every dependent question', () => {
  const [base] = pack.questions;
  const previous = {
    ...pack,
    images: { 'chart.png': 'original' },
    questions: [
      { ...base, assets: ['chart.png'] },
      { ...base, id: 'shared', material: { content: 'group', assets: ['chart.png'] } },
      { ...base, id: 'unrelated' },
    ],
  };
  const next = { ...previous, version: '2', images: { 'chart.png': 'updated' } };
  assert.throws(() => validateReplacement(next, previous), /revision/);
  next.questions = previous.questions.map((q) => ({ ...q, revision: q.id === 'q' ? 2 : 1 }));
  assert.throws(() => validateReplacement(next, previous), /shared/);
  next.questions[1].revision = 2;
  assert.doesNotThrow(() => validateReplacement(next, previous));
});

import { parseMarkdown } from '../dist/src/markdown.js';
test('Markdown aliases honor fences, multiline options and missing explanations', () => {
  const parse = (body) => parseMarkdown('---\n{}\n---\n' + body, 'sample.md');
  const q = parse(
    '# Question\nExample\n```md\n## 解析\n```\n# Options\n- A. line one\n  line two\n- B. next\n# Hint\nthink\n# Explanation\nreal',
  );
  assert.match(q.content, /## 解析/);
  assert.equal(q.options[0].text, 'line one\n  line two');
  assert.equal(q.solution, 'real');
  assert.equal(q.hint, 'think');
  assert.throws(() => parse('# Question\ntext\n# 題目\nagain'), /重複/);
  assert.equal(parse('# Question\npractice').solutionStatus, 'answer-key');
  const source = structuredClone(pack);
  delete source.questions[0].solution;
  assert.equal(parseImport(JSON.stringify(source)).questions[0].solutionStatus, 'answer-key');
});

test('reject oversized PNG before decoding and ignore JSON key order', async () => {
  const { checkImportedImages } = await import('../dist/src/asset-library.js');
  const data = Buffer.alloc(24);
  data[0] = 137;
  data.writeUInt32BE(10000, 16);
  data.writeUInt32BE(10000, 20);
  await assert.rejects(
    checkImportedImages({
      images: { 'large.png': 'data:image/png;base64,' + data.toString('base64') },
    }),
    /large.png/,
  );
  const { sameData } = await import('../dist/src/same-data.js');
  assert.ok(sameData({ a: 1, b: [2] }, { b: [2], a: 1 }));
  assert.ok(!sameData([1, 2], [2, 1]));
});

test('folder imports match ZIP and validate the selection before reading', async () => {
  const entry = (path, body) =>
    Object.assign(new File([body], path.split('/').pop()), { webkitRelativePath: path });
  const raw = JSON.stringify(pack);
  const main = entry('題庫/pack.json', raw);
  assert.deepEqual(await folderImport([main, entry('題庫/.DS_Store', '')]), parseImport(raw));
  const { questions, ...manifest } = pack;
  const files = {
    'manifest.json': strToU8(JSON.stringify(manifest)),
    'questions/q.json': strToU8(JSON.stringify(questions[0])),
  };
  assert.deepEqual(
    await folderImport(Object.entries(files).map(([n, data]) => entry('example/' + n, data))),
    await parseArchive(zipSync(files)),
  );
  for (const selection of [
    [],
    [main, main],
    [entry('bad/../pack.json', raw)],
    [entry('題庫/questions/q.json', '{}')],
    [main, entry('other/assets/chart.png', '')],
    [main, entry('題庫/manifest.json', '{}')],
  ]) {
    await assert.rejects(folderImport(selection));
  }
  const tooLarge = { webkitRelativePath: '題庫/pack.json', size: MAX_BYTES + 1 };
  await assert.rejects(folderImport([tooLarge]), /64 MiB/);
  await assert.rejects(folderImport(Array(25002).fill(main)), /25,001/);
});

test('large banks above 12 MiB work with JSON, stored ZIP and folder inputs', async () => {
  const questions = Array.from({ length: 450 }, (_, i) => ({
    ...pack.questions[0],
    id: 'q' + i,
    content: '甲'.repeat(10000),
  }));
  const raw = JSON.stringify({ ...pack, questions });
  const data = strToU8(raw);
  assert.ok(data.length > 12 * 1024 * 1024);
  const file = Object.assign(new File([data], 'pack.json'), {
    webkitRelativePath: 'example/pack.json',
  });
  assert.equal((await fileImport(file)).questions.length, 450);
  assert.equal((await folderImport([file])).questions.length, 450);
  const zip = zipSync({ 'pack.json': data }, { level: 0 });
  assert.equal((await parseBytes(zip)).questions.length, 450);
  const view = new DataView(zip.buffer, zip.byteOffset, zip.length);
  const central = view.getUint32(zip.length - 6, true);
  view.setUint32(central + 24, MAX_BYTES + 1, true);
  await assert.rejects(parseArchive(zip), /64 MiB/);
  await assert.rejects(fileImport({ size: MAX_PACK_BYTES + 1 }), /88 MiB/);
});

for (const [subject, exam, year, family, expected] of [
  ['physics', '分科測驗物理', 115, undefined, 'ast'],
  ['cap', '國中教育會考', 115, undefined, 'other'],
  ['vocab', '英文單字', undefined, 'vocabulary', 'vocabulary'],
  ['japanese', '大学入学共通テスト', 2026, 'jp-test', 'jp-test'],
  ['certificate', '證照', 2026, 'cert', 'cert'],
  ['personal', '無年份自訂題庫', undefined, undefined, 'custom'],
]) {
  test('ARCH-005 import, index and grade: ' + exam, () => {
    const data = structuredClone(pack);
    data.subjects[0].id = subject;
    data.questions[0].subject = subject;
    data.questions[0].source = {
      kind: year ? 'official' : 'demo',
      exam,
      number: '1',
      year,
      family,
    };
    const { subjects, questions } = parseImport(JSON.stringify(data));
    const index = JSON.parse(JSON.stringify({ ...compactIndex(questions), subjects, count: 1 }));
    const rows = expandIndex(index);
    assert.deepEqual(scopeCounts(rows, { subject }), { total: 1, available: 1 });
    const exams = examCollections(rows);
    assert.equal(exams.length, 1);
    assert.equal(exams[0].family, expected);
    assert.equal(exams[0].label, exam);
    assert.equal(exams[0].year, year);
    assert.equal(grade(questions[0], ['b']), true);
    assert.equal(grade(questions[0], ['a']), false);
  });
}

test('ZIP rejects excess output and mismatched local file names before accepting JSON', async () => {
  const raw = JSON.stringify(pack);
  const zip = zipSync({ 'pack.json': strToU8(raw + ' '.repeat(32768)) });
  const view = new DataView(zip.buffer, zip.byteOffset, zip.length);
  const central = view.getUint32(zip.length - 6, true);
  const renamed = zip.slice();
  renamed[30] = 120;
  await assert.rejects(parseArchive(renamed), /資訊不符/);
  view.setUint32(22, strToU8(raw).length, true);
  view.setUint32(central + 24, strToU8(raw).length, true);
  await assert.rejects(parseArchive(zip), /大小不符/);
});
