import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  examFamily,
  examKey,
  belongs,
  courses,
  courseMatches,
  disciplineTopics,
} from '../dist/src/catalog.js';
import { scoped } from '../dist/src/session.js';
test('science and social separate integrated GSAT from individual AST courses', () => {
  assert.deepEqual(
    courses('science').map((c) => c.id),
    ['gsat-science', 'ast-physics', 'ast-chemistry', 'ast-biology'],
  );
  assert.deepEqual(
    courses('social').map((c) => c.id),
    ['gsat-social', 'ast-history', 'ast-geography', 'ast-civics'],
  );
  const gs = courses('science')[0],
    ast = courses('science')[1];
  const q = (subject, family) => ({
    id: subject + family,
    revision: 1,
    subject,
    topics: ['physics-motion'],
    source: { kind: 'official', family, exam: 'test' },
  });
  assert.equal(courseMatches(gs, q('physics', 'gsat')), true);
  assert.equal(courseMatches(gs, q('physics', 'ast')), false);
  assert.equal(courseMatches(ast, q('physics', 'ast')), true);
  assert.equal(courseMatches(ast, q('science', 'ast')), false);
  assert.deepEqual(
    disciplineTopics(
      {
        id: 'science',
        topics: [{ id: 'physics-motion' }, { id: 'chemistry-atom' }, { id: 'physics-wave' }],
      },
      'physics',
    ),
    ['physics-motion', 'physics-wave'],
  );
});

test('mock banks share a history category while preserving independent exam identities', () => {
  for (const subject of ['science', 'social']) {
    const source = { family: 'gsat-mock', kind: 'mock', exam: '模考', year: 115, number: '1' };
    const q = { id: 'q', revision: 1, subject, topics: [], source };
    assert.equal(examFamily(source), 'mock');
    assert.notEqual(examKey(source), examKey({ ...source, family: 'mock' }));
    assert.ok(belongs(subject, { id: subject }));
    assert.ok(!courses(subject).some((course) => courseMatches(course, q)));
    assert.deepEqual(scoped([q], { subject, family: 'mock' }), [q]);
    assert.deepEqual(scoped([q], { subject, family: 'gsat' }), []);
  }
});
