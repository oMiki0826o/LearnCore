// Offline only. Compare independent drafts without writing to the published question bank.
import { readFileSync } from 'node:fs';
import { solutionTasks } from './solution-tasks.mjs';

import { numericEqual } from '../dist/src/math.js';
import { grade } from '../dist/src/responses.js';

export function answerMatches(question, submitted) {
  const type = question.response.type;
  if (type === 'manual') return null;
  if (type === 'number' || type === 'expression') {
    if (typeof submitted === 'number' && Number.isFinite(submitted)) {
      if (type === 'number') return numericEqual(submitted, question.response.answer);
      submitted = String(submitted);
    }
    if (typeof submitted !== 'string') return false;
  } else if (!Array.isArray(submitted)) return false;
  return grade(question, submitted);
}

export function checkSolutions(records) {
  const tasks = new Map();
  for (const mode of ['missing', 'review']) {
    for (const task of solutionTasks(mode)) tasks.set(task.packId + '/' + task.questionId, task);
  }
  const packs = JSON.parse(readFileSync('dist/packs/index.json', 'utf8'));
  const questions = new Map();
  for (const pack of packs) {
    const bank = JSON.parse(readFileSync('dist/packs/' + pack.file, 'utf8'));
    for (const q of bank.questions) questions.set(pack.id + '/' + q.id, q);
  }
  const seen = new Set();
  return records.map((row) => {
    const { packId, packVersion, questionId, revision, inputHash, answer, solution } = row;
    const key = packId + '/' + questionId;
    const task = tasks.get(key);
    if (
      !task ||
      task.packId !== packId ||
      task.questionId !== questionId ||
      task.inputHash !== inputHash ||
      task.packVersion !== packVersion ||
      task.revision !== revision
    )
      throw Error('題目不存在或版本不符 ' + key);
    if (seen.has(key)) throw Error('同批重複題目 ' + key);
    seen.add(key);
    if (typeof solution !== 'string' || !solution.trim()) throw Error('缺少詳解 ' + key);
    const match = answerMatches(questions.get(key), answer);
    return {
      schemaVersion: 1,
      packId,
      packVersion,
      questionId,
      revision,
      inputHash,
      answer,
      solution,
      status: match === false ? 'disputed' : 'draft',
      matchesBank: match,
      answerVerified: false,
    };
  });
}

if (import.meta.main) {
  const lines = readFileSync(0, 'utf8')
    .split(/\r?\n/)
    .filter((line) => line.trim());
  if (!lines.length) throw Error('缺少 JSONL 草稿');
  const checked = checkSolutions(lines.map((line) => JSON.parse(line)));
  for (const item of checked) console.log(JSON.stringify(item));
}
