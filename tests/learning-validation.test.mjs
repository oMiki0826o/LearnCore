import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validEvent, validReview } from '../dist/src/learning.js';

test('pending and backup events accept legacy and session IDs but require valid grades and references', () => {
  const row = {
    id: 'old-id',
    bank: 'test',
    question: 'q',
    revision: 1,
    at: 100,
    credit: 0.5,
    ok: false,
  };
  assert.ok(validEvent(row));
  assert.ok(validEvent({ ...row, id: 'session:1' }));
  for (const change of [
    { bank: '' },
    { question: null },
    { revision: 0 },
    { revision: 1.1 },
    { at: Infinity },
    { credit: -1 },
    { credit: 1.1 },
    { ok: 0 },
    { ok: true },
    { credit: 1 },
  ])
    assert.ok(!validEvent({ ...row, ...change }));
});

test('review baselines cannot carry impossible counters into resumed attempts', () => {
  const valid = { attempts: 2, correct: 1, streak: 0, lastAt: 100, dueAt: 200 };
  assert.ok(validReview(valid));
  for (const change of [
    { attempts: 1.5 },
    { attempts: 0 },
    { correct: 3 },
    { streak: -1 },
    { streak: 2 },
    { dueAt: NaN },
  ])
    assert.ok(!validReview({ ...valid, ...change }));
});
