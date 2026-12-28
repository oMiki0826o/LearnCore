import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recordReview, planPractice, topicStats } from '../dist/src/adaptive.js';
const DAY = 86400000,
  now = Date.UTC(2026, 11, 26);
const a = { id: 'a', revision: 1, topics: ['trig'] },
  b = { id: 'b', revision: 1, topics: ['matrix'] },
  c = { id: 'c', revision: 1, topics: ['trig'] },
  d = { id: 'd', revision: 1, topics: ['matrix'] };
const key = (q) => q.id + ':' + q.revision;
test('wrong answers return soon; successive correct answers extend interval', () => {
  const fail = recordReview(undefined, false, now);
  assert.equal(fail.dueAt, now + 600000);
  const first = recordReview(fail, true, now + 600000);
  assert.equal(first.dueAt, now + 600000 + DAY);
  const second = recordReview(first, true, first.dueAt);
  assert.ok(second.dueAt - second.lastAt > DAY);
  assert.equal(second.correct, 2);
  assert.equal(second.attempts, 3);
});
test('due items precede new questions from weaker topics; not-due items are excluded', () => {
  const state = {
    [key(a)]: recordReview(undefined, false, now - 1000000),
    [key(b)]: recordReview(undefined, true, now),
  };
  assert.deepEqual(
    planPractice([d, b, c, a], state, key, now, 20).map((q) => q.id),
    ['a', 'c', 'd'],
  );
  assert.deepEqual(planPractice([b], state, key, now, 20), []);
});
test('no repeats and revision isolated; limit respected', () => {
  const state = { [key(a)]: recordReview(undefined, true, now) };
  const revised = { ...a, revision: 2 };
  assert.deepEqual(planPractice([revised, revised, b], state, key, now, 1), [revised]);
});
test('chapter summary distinguishes unseen from observed and due', () => {
  const state = {
    [key(a)]: recordReview(undefined, false, now - 1000000),
    [key(b)]: recordReview(undefined, true, now),
  };
  const stats = topicStats([a, b, c], state, key, now);
  assert.deepEqual(stats.trig, { total: 2, seen: 1, due: 1, attempts: 1, correct: 0, accuracy: 0 });
  assert.equal(stats.matrix.accuracy, 1);
});
