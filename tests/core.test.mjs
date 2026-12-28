import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterQuestions, grade, sourceLabel, parsePack } from '../dist/src/core.js';
const source = { kind: 'official', exam: '學測', year: 114, number: '8' };
const q = {
  id: 'q1',
  revision: 1,
  subject: 'math-a',
  topics: ['trig', 'vectors'],
  source,
  content: 'test',
  response: {
    type: 'multiple',
    options: [
      { id: '1', text: 'a' },
      { id: '2', text: 'b' },
    ],
    answer: ['1', '2'],
  },
  solution: 'test',
};
const q2 = { ...q, id: 'q2', source: { ...source, year: 115 }, topics: ['trig'] };
const pack = {
  schemaVersion: 1,
  id: 'test',
  version: '1',
  subjects: [
    {
      id: 'math-a',
      name: '數學 A',
      topics: [
        { id: 'trig', name: '三角' },
        { id: 'vectors', name: '向量' },
      ],
    },
  ],
  questions: [q, q2],
};
test('year and topic filters intersect without duplication', () =>
  assert.deepEqual(
    filterQuestions([q, q2], { years: [114], topics: ['trig', 'vectors'] }).map((x) => x.id),
    ['q1'],
  ));
test('multiple choice ignores order but rejects extra or duplicate choices', () => {
  assert.equal(grade(q, ['2', '1']), true);
  assert.equal(grade(q, ['1', '2', '2']), false);
  assert.equal(grade(q, ['1']), false);
});
test('numeric grading rejects empty and nonnumeric input', () => {
  const n = { ...q, response: { type: 'number', answer: 0 } };
  assert.equal(grade(n, ''), false);
  assert.equal(grade(n, '0'), true);
  assert.equal(grade(n, '0x0'), false);
});
test('source distinguishes actual exam from example', () => {
  assert.equal(sourceLabel(q), '114 學測・第 8 題');
  assert.equal(
    sourceLabel({ ...q, source: { kind: 'demo', exam: '示範', number: '1' } }),
    '示範・第 1 題',
  );
});
test('pack rejects malformed or duplicate questions', () => {
  assert.equal(parsePack(pack).questions.length, 2);
  assert.throws(() => parsePack({ ...pack, questions: [q, q] }));
  assert.equal(
    parsePack({ ...pack, questions: [{ ...q, response: { type: 'bad' } }] }).questions[0].response
      .type,
    'manual',
  );
  assert.throws(() => parsePack({ ...pack, schemaVersion: 2 }));
});

test('structured numeric answers support fractions and multiplication without eval', () => {
  const n = { ...q, response: { type: 'number', answer: 0.5 } };
  assert.equal(grade(n, '\\frac{1}{2}'), true);
  assert.equal(grade(n, '2\\times\\frac{1}{4}'), true);
  for (const bad of ['1/0', 'sqrt(-1)', 'alert(1)', '0x10', 'x+1'])
    assert.equal(grade(n, bad), false);
});
test('optional source metadata and status must be valid', () => {
  for (const bad of [
    { ...q, source: { ...source, groupId: {} } },
    { ...q, source: { ...source, page: 0 } },
    { ...q, solutionStatus: 'unknown' },
  ])
    assert.throws(() => parsePack({ ...pack, questions: [bad] }));
});
