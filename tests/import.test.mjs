import { zipSync, strToU8 } from 'fflate';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseImport,
  validateReplacement,
  readBounded,
  parseArchive,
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
    { 'pack.json': new Uint8Array(12 * 1024 * 1024 + 1) },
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
