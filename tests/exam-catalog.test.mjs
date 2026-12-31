import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  categories,
  subjectIds,
  examFamily,
  examKey,
  examCollections,
  examLabels,
} from '../dist/src/catalog.js';
import { buildSession, scoped, completePaper } from '../dist/src/session.js';
const q = (id, subject, exam, kind = 'official', examId = undefined) => ({
  id,
  revision: 1,
  subject,
  topics: ['t'],
  contentMode: 'inline',
  source: { kind, exam, year: 115, number: id, examId },
});
test('catalog has six categories and separates the four math subjects', () => {
  assert.deepEqual(
    categories.map((c) => c.id),
    ['chinese', 'english', 'math', 'science', 'social', 'custom'],
  );
  assert.deepEqual(subjectIds('math'), ['math-a', 'math-b', 'math-jia', 'math-yi']);
  assert.ok(subjectIds('science').includes('earth-science'));
  assert.ok(subjectIds('social').includes('civics'));
});
test('same year does not combine unrelated exam types or mock sessions', () => {
  const a = q('1', 'math-a', '學測'),
    b = q('2', 'math-a', '分科測驗'),
    c = q('3', 'math-a', '北模', 'mock', 'north-1'),
    d = q('4', 'math-a', '北模', 'mock', 'north-2');
  assert.equal(examFamily(a.source), 'gsat');
  assert.equal(examFamily(b.source), 'ast');
  assert.equal(examFamily(c.source), 'mock');
  assert.notEqual(examKey(c.source), examKey(d.source));
  assert.equal(examCollections([a, b, c, d]).length, 4);
  assert.deepEqual(
    scoped([a, b, c, d], { subject: 'math-a', family: 'mock', examKey: examKey(c.source) }),
    [c],
  );
});
test('multi-discipline sessions deduplicate and full-paper selection rejects missing content', () => {
  const a = q('1', 'physics', '學測', 'official', 'science-115'),
    b = q('2', 'chemistry', '學測', 'official', 'science-115'),
    c = q('3', 'history', '學測', 'official', 'social-115');
  a.source.examQuestionCount = 2;
  b.source.examQuestionCount = 2;
  c.source.examQuestionCount = 1;
  const scope = { subject: 'physics', subjects: ['physics', 'chemistry'], family: 'gsat' };
  assert.deepEqual(scoped([a, b, b, c], scope), [a, b]);
  const opts = {
    mode: 'exam',
    scope: { ...scope, complete: true, examKey: examKey(a.source) },
    count: 500,
    now: 0,
  };
  assert.deepEqual(buildSession([a, { ...b, contentMode: 'pdf' }, c], {}, {}, opts), []);
  assert.deepEqual(buildSession([a, b, c], {}, {}, opts), [a, b]);
});

test('complete-paper guard requires consistent declared count and unique question numbers', () => {
  const a = q('1', 'physics', '學測', 'official', 'science'),
    b = q('2', 'chemistry', '學測', 'official', 'science');
  const scope = {
    subject: 'physics',
    subjects: ['physics', 'chemistry'],
    examKey: examKey(a.source),
  };
  assert.equal(completePaper([a, b], scope), false);
  a.source.examQuestionCount = 2;
  b.source.examQuestionCount = 2;
  assert.equal(completePaper([a, b], scope), true);
  assert.equal(completePaper([a], scope), false);
  assert.equal(completePaper([a, { ...b, source: { ...b.source, number: '1' } }], scope), false);
});

test('yearless titles appear once and same-name papers remain distinguishable', () => {
  const papers = [
    { label: '英文單字' },
    { label: '英文片語' },
    { year: 115, label: '北模' },
    { year: 115, label: '北模' },
    { year: 115, label: '南模' },
    { year: 114, label: '學測' },
  ];
  const labels = examLabels(papers, (year) => year + ' 學年度');
  assert.deepEqual(
    labels.map((entry) => entry.card),
    [
      '英文單字',
      '英文片語',
      '115 學年度 · 北模 (1)',
      '115 學年度 · 北模 (2)',
      '115 學年度 · 南模',
      '114 學年度',
    ],
  );
  assert.equal(labels[0].detail, '英文單字');
  assert.equal(labels[3].detail, '115 北模 (2)');
  assert.equal(labels[5].detail, '114 學測');
});
