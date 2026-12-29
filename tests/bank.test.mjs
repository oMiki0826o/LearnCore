import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compileBank } from '../scripts/compile-bank.mjs';
import { parsePack, filterQuestions, grade } from '../dist/src/core.js';
import { arithmetic, equivalent } from '../dist/src/math.js';
const bank = compileBank('database/packs/gsat-math-a');
test('all five official years contain 20 unique references each', () => {
  assert.equal(parsePack(bank).questions.length, 100);
  assert.equal(new Set(bank.questions.map((q) => q.id)).size, 100);
  for (let y = 111; y <= 115; y++)
    assert.equal(filterQuestions(bank.questions, { years: [y] }).length, 20);
  assert.equal(bank.questions.filter((q) => q.response.type === 'manual').length, 10);
  assert.equal(bank.questions.filter((q) => q.contentMode === 'inline').length, 100);
});
test('runtime pack equals independent authoring database', () =>
  assert.deepEqual(JSON.parse(readFileSync('dist/packs/gsat-math-a.json', 'utf8')), bank));
test('actual source, chapter and official answer are joined', () => {
  const q = bank.questions.find((q) => q.id === 'tw-gsat-math-a-115-q01');
  assert.equal(q.source.year, 115);
  assert.equal(q.source.number, '1');
  assert.equal(q.source.page, 1);
  assert.equal(grade(q, ['2']), true);
  assert.equal(grade(q, ['1']), false);
  assert.ok(filterQuestions(bank.questions, { years: [115], topics: ['probability'] }).includes(q));
  assert.ok(bank.questions.every((q) => q.topics.length && !q.topics.includes('unclassified')));
});
test('slot answers preserve official positions, including minus signs', () => {
  const q = bank.questions.find((q) => q.id === 'tw-gsat-math-a-114-q13');
  assert.equal(grade(q, ['-', '6', '3']), true);
  assert.equal(grade(q, ['6', '-', '3']), false);
  assert.equal(grade(q, ['−', '6', '3']), true);
});
test('constant arithmetic equivalence and malformed input', () => {
  assert.ok(equivalent('1/sqrt(3)', 'sqrt(3)/3'));
  assert.ok(equivalent('-2sqrt(3)/3', '-2/sqrt(3)'));
  assert.ok(equivalent('\\frac{1}{2}', '0.5'));
  assert.equal(arithmetic('-2^2'), -4);
  assert.equal(arithmetic('2^3^2'), 512);
  for (const s of ['', '1/0', 'sqrt(-1)', 'alert(1)', '0x10', '2+', '1 2 3abc'])
    assert.equal(arithmetic(s), null, s);
  assert.equal(equivalent('0', '0.1'), false);
});

test('every question has independent source regions and a worked solution', () => {
  assert.equal(bank.questions.filter((q) => q.contentMode === 'pdf').length, 0);
  assert.ok(
    bank.questions.every(
      (q) =>
        q.source.regions?.length &&
        q.title &&
        q.solution.length > 20 &&
        q.solutionStatus ===
          (q.source.year === 115 || q.id === 'tw-gsat-math-a-111-q01' ? 'reviewed' : 'draft'),
    ),
  );
  assert.ok(
    bank.questions
      .filter((q) => Number(q.source.number) >= 18)
      .every((q) => q.source.groupRegions?.length),
  );
  const q = bank.questions[0];
  assert.throws(() =>
    parsePack({
      ...bank,
      questions: [
        {
          ...q,
          source: { ...q.source, regions: [{ page: 1, x: 0, y: 0, width: 2, height: 0.3 }] },
        },
      ],
    }),
  );
});

test('inline choices are actual content; reported 111 Q7 is directly answerable', () => {
  const direct = bank.questions.filter((q) => q.contentMode === 'inline');
  assert.ok(direct.every((q) => !q.content.includes('從官方原卷顯示')));
  for (const q of direct)
    if (['single', 'multiple'].includes(q.response.type))
      assert.ok(q.response.options.every((o) => o.text.trim() && !/^選項\s*\d+$/.test(o.text)));
  const q = direct.find((q) => q.id === 'tw-gsat-math-a-111-q07');
  assert.ok(q.content.includes('5n-21'));
  assert.equal(q.response.options.length, 5);
  assert.equal(grade(q, ['2', '4']), true);
  assert.equal(grade(q, ['2']), false);
});

test('all official questions work without an imported PDF; scatter data is structured and bounded', () => {
  for (let year = 111; year <= 115; year++) {
    const qs = bank.questions.filter((q) => q.source.year === year);
    assert.equal(qs.length, 20);
    assert.ok(qs.every((q) => q.contentMode === 'inline'));
  }
  const charts = bank.questions.filter((q) => q.figure);
  assert.equal(charts.length, 2);
  for (const q of charts) {
    assert.equal(q.figure.kind, 'scatter');
    assert.ok(q.figure.points.length > 10);
  }
  const q = charts[0];
  assert.throws(() =>
    parsePack({ ...bank, questions: [{ ...q, figure: { ...q.figure, points: [[Infinity, 0]] } }] }),
  );
});

test('invalid intermediate values and ambiguous division cannot score', () => {
  for (const input of ['1/(1/0)', '(1/0)^0', 'sqrt(-1)^0', '6/2(1+2)', '9007199254740993'])
    assert.equal(arithmetic(input), null, input);
  assert.equal(arithmetic('6/(2(1+2))'), 1);
  assert.equal(equivalent('0', '0.00000000001'), false);
  assert.equal(equivalent('10^12', '10^12+50'), false);
  assert.ok(equivalent('0.1+0.2', '0.3'));
});
