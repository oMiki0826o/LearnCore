import { examKey } from '../dist/src/catalog.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSession, summary, topicGroups } from '../dist/src/session.js';
const q = (id, topics, mode = 'inline', year = 115) => ({
  id,
  revision: 1,
  subject: 'math-a',
  topics,
  contentMode: mode,
  source: { year, number: id },
});
const a = q('1', ['trig']),
  b = q('2', ['line-circle']),
  c = q('3', ['trig', 'line-circle']),
  d = q('4', ['trig'], 'pdf'),
  e = q('5', ['trig'], 'inline', 114);
const options = {
  mode: 'exam',
  scope: { subject: 'math-a' },
  count: 20,
  now: 1000,
  random: () => 0.5,
};
test('scope intersects year and chapters; skips unreadable questions and deduplicates', () =>
  assert.deepEqual(
    buildSession(
      [a, b, c, d, e, c],
      {},
      {},
      { ...options, scope: { subject: 'math-a', year: 115, topics: ['trig'] } },
    ).map((x) => x.id),
    ['1', '3'],
  ));
test('PDF is opt-in; wrong and adaptive modes honor limits and due dates', () => {
  assert.deepEqual(
    buildSession([d], {}, {}, { ...options, scope: { subject: 'math-a', paper: true } }),
    [d],
  );
  assert.deepEqual(buildSession([a, b], { '1:1': false }, {}, { ...options, mode: 'wrong' }), [a]);
  assert.deepEqual(
    buildSession(
      [a, b],
      {},
      { '1:1': { attempts: 1, correct: 1, streak: 1, lastAt: 1, dueAt: 2000 } },
      { ...options, mode: 'adaptive' },
    ),
    [b],
  );
  assert.equal(buildSession([a, b, c], {}, {}, { ...options, mode: 'mixed', count: 2 }).length, 2);
});
test('summary counts skips separately and groups do not duplicate topics', () => {
  assert.deepEqual(summary([true, false, null]), {
    correct: 1,
    wrong: 1,
    partial: 0,
    skipped: 1,
    completed: 2,
    total: 3,
  });
  const s = {
    id: 'math-a',
    name: '數學 A',
    topics: [
      { id: 'trig', name: '三角' },
      { id: 'new', name: '自訂' },
    ],
  };
  assert.deepEqual(
    topicGroups(s)
      .flatMap((g) => g.topics)
      .sort(),
    ['new', 'trig'],
  );
});

test('partial credit counts once as completed while skips remain ungraded', () => {
  assert.deepEqual(summary([null, true, false, false], 1), {
    correct: 1,
    partial: 1,
    wrong: 1,
    skipped: 1,
    completed: 3,
    total: 4,
  });
  assert.equal(summary([null, null]).completed, 0);
  for (const count of [-1, 0.5, 2]) assert.throws(() => summary([true, false, null], count));
});

test('whole passages maximize the requested count without splitting oversized groups', () => {
  const groups = [6, 5, 5].flatMap((size, g) =>
    Array.from({ length: size }, (_, i) => ({
      ...q(g + '-' + i, ['topic']),
      source: { year: 115, number: String(i), groupId: 'g' + g },
    })),
  );
  let actual;
  const select = (count) =>
    buildSession(
      groups,
      {},
      {},
      {
        ...options,
        mode: 'mixed',
        count,
        random: () => 0.99,
        onGroupLimit: (n) => {
          actual = n;
        },
      },
    );
  assert.deepEqual(
    select(10).map((q) => q.source.groupId),
    [...Array(5).fill('g1'), ...Array(5).fill('g2')],
  );
  assert.equal(select(9).length, 6);
  assert.equal(actual, 6);
  assert.deepEqual(select(4), []);
  assert.equal(actual, 0);
});

test('review keeps each selected question’s shared material while timed and full papers keep groups', () => {
  const material = { content: '共同閱讀資料', assets: ['chart.png'] };
  const group = [a, b].map((item) => ({
    ...item,
    material,
    source: {
      ...item.source,
      exam: '試卷',
      family: 'gsat',
      examQuestionCount: 2,
      groupId: 'reading',
    },
  }));
  for (const mode of ['wrong', 'adaptive']) {
    const selected = buildSession(
      group,
      { '1:1': false, '2:1': false },
      {},
      { ...options, mode, count: 1 },
    );
    assert.equal(selected.length, 1);
    assert.deepEqual(selected[0].material, material);
  }
  assert.deepEqual(buildSession(group, {}, {}, { ...options, mode: 'timed', count: 1 }), []);
  assert.deepEqual(buildSession(group, {}, {}, { ...options, mode: 'timed', count: 2 }), group);
  const scope = { ...options.scope, complete: true, examKey: examKey(group[0].source) };
  assert.deepEqual(buildSession(group, {}, {}, { ...options, scope, count: 1 }), []);
  assert.deepEqual(buildSession(group, {}, {}, { ...options, scope, count: 2 }), group);
});
