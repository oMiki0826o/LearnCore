import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validVersion, needsUpdate } from '../dist/src/update.js';
test('only valid and different release hashes indicate an update', () => {
  const a = 'learncore-0123456789abcdef',
    b = 'learncore-fedcba9876543210';
  assert.equal(validVersion(a), true);
  assert.equal(needsUpdate(a, b), true);
  for (const bad of [null, {}, '1.0', 'learncore-xxx', a]) assert.equal(needsUpdate(a, bad), false);
});
