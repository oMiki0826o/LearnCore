import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eligible, scopeCounts } from '../dist/src/session.js';
import { translate } from '../dist/src/i18n.js';
const q = (id, mode, url) => ({
  id,
  revision: 1,
  subject: 'math-a',
  topics: ['trig'],
  contentMode: mode,
  source: { year: 111, number: id, url },
});
test('total and playable counts differ until original paper is available', () => {
  const a = q('1', 'inline'),
    b = q('2', 'pdf', 'https://example.org/p.pdf'),
    c = q('3', 'pdf', 'https://example.org/p2.pdf');
  const scope = { subject: 'math-a', year: 111 };
  assert.deepEqual(scopeCounts([a, b, c, b], scope), { total: 3, available: 1 });
  assert.deepEqual(scopeCounts([a, b, c, b], { ...scope, readyPapers: [b.source.url] }), {
    total: 3,
    available: 2,
  });
  assert.deepEqual(
    eligible([a, b, c], { ...scope, readyPapers: [b.source.url] }).map((q) => q.id),
    ['1', '2'],
  );
});
test('locale is independent of question bank content', () => {
  assert.equal(translate('en', '選擇科目'), 'Choose a subject');
  assert.equal(translate('zh-Hant', '選擇科目'), '選擇科目');
  assert.equal(translate('en', '{n} 題', { n: 100 }), '100 questions');
  assert.equal(translate('en', '自訂內容保持原文'), '自訂內容保持原文');
});
