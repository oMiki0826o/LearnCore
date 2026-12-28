// Offline authoring only. Emit one JSON record per question, never write to the bank.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const read = (file) => JSON.parse(readFileSync('dist/packs/' + file, 'utf8'));
export function* solutionTasks(mode = 'missing', filter) {
  if (!['missing', 'review'].includes(mode)) throw Error('請選 missing 或 review');
  const registry = read('index.json');
  if (filter && !registry.some((entry) => entry.id === filter)) throw Error('找不到指定的題庫');
  for (const entry of registry) {
    if (filter && entry.id !== filter) continue;
    const pack = read(entry.file);
    for (const q of pack.questions) {
      if (q.solutionStatus !== (mode === 'missing' ? 'answer-key' : 'draft')) continue;
      const { id, revision, content, assets, material, figure, visualOptions, response, source } =
        q;
      const task = {
        schemaVersion: 1,
        packId: pack.id,
        packVersion: pack.version,
        questionId: id,
        revision,
        year: source.year,
        number: source.number,
        content,
        material,
        assets,
        figure,
        visualOptions,
        assetRoot: 'packs/assets/' + pack.id + '/',
        type: response.type,
        options: response.options,
      };
      const files = [...new Set([...(assets ?? []), ...(material?.assets ?? [])])];
      task.assetHashes = Object.fromEntries(
        files.map((name) => [
          name,
          createHash('sha256')
            .update(readFileSync('dist/' + task.assetRoot + name))
            .digest('hex'),
        ]),
      );
      task.inputHash = createHash('sha256').update(JSON.stringify(task)).digest('hex');
      task.instruction =
        '請獨立作答，提供結論及繁體中文 Markdown 詳解，說明觀念、計算或選項依據。圖文不全或有歧義請標記待查，勿猜測。結果僅供草稿審閱。';
      yield task;
    }
  }
}

if (import.meta.main)
  for (const task of solutionTasks(...process.argv.slice(2))) console.log(JSON.stringify(task));
