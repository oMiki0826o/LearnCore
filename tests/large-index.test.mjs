import { test } from 'node:test';
import assert from 'node:assert/strict';
import { indexQuestions, indexTopics } from '../dist/src/curriculum.js';
import { scopeCounts, scoped } from '../dist/src/session.js';

for (const size of [10_000, 100_000]) {
  test('multi-tag index and scope counts at ' + size + ' questions', (t) => {
    const topics = [
      { id: 'root' },
      { id: 'left', parentId: 'root' },
      { id: 'right', parentId: 'root' },
    ];
    const rows = Array.from({ length: size }, (_, i) => ({
      id: String(i),
      revision: 1,
      subject: i % 2 ? 'a' : 'b',
      topics: ['left', 'right', 'left'],
      source: { year: 111 + (i % 5) },
      contentMode: i % 10 === 1 ? 'reference' : 'inline',
    }));
    const start = performance.now();
    const tree = indexTopics(topics);
    const scope = { subject: 'a', topics: tree.descendants('root') };
    const selected = scoped(rows, scope);
    const map = indexQuestions({ topics }, selected);
    const counts = scopeCounts(rows, scope);
    t.diagnostic(
      'Scope selection, hierarchy and counts: ' + (performance.now() - start).toFixed(1) + ' ms',
    );
    assert.deepEqual(counts, { total: size / 2, available: size * 0.4 });
    for (const topic of topics) assert.equal(map.get(topic.id).length, size / 2);
    assert.equal(scoped(rows, { ...scope, questionId: '7' }).length, 1);
  });
}
