import { solutionRecord, answerProof } from './solution-record.mjs';
import { zipSync, strToU8 } from 'fflate';
import { execFileSync } from 'node:child_process';
import {
  cpSync,
  rmSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
  existsSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
const require = createRequire(import.meta.url);
rmSync('dist', { recursive: true, force: true });
execFileSync(process.platform === 'win32' ? 'tsc.cmd' : 'tsc', ['-p', 'tsconfig.json'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
cpSync('public', 'dist', { recursive: true });
execFileSync(process.execPath, ['scripts/icons.mjs'], { stdio: 'inherit' });
execFileSync(process.execPath, ['scripts/compile-bank.mjs'], { stdio: 'inherit' });
mkdirSync('dist/vendor', { recursive: true });
cpSync('node_modules/fflate/esm/browser.js', 'dist/vendor/fflate.js');
cpSync('node_modules/fflate/LICENSE', 'dist/vendor/fflate-LICENSE.txt');
const sample = JSON.parse(readFileSync('public/packs/import-example.json', 'utf8'));
const { questions, ...manifest } = sample;
const { content, solution, ...meta } = questions[0];
writeFileSync(
  'dist/packs/import-example.zip',
  zipSync({
    'manifest.json': strToU8(JSON.stringify(manifest, null, 2)),
    'questions/example-01.md': strToU8(
      '---\n' +
        JSON.stringify(meta, null, 2) +
        '\n---\n# 題目\n\n' +
        content +
        '\n\n# 解析\n\n' +
        solution +
        '\n',
    ),
  }),
);
cpSync(require.resolve('mathjax-full/es5/tex-svg.js'), 'dist/vendor/tex-svg.js');
// Copy browser distributions without CDN dependencies; preserve font and worker paths.
mkdirSync('dist/vendor/mathlive', { recursive: true });
for (const p of ['mathlive.min.js', 'fonts', 'LICENSE.txt']) {
  const from = join('node_modules/mathlive', p);
  if (existsSync(from)) cpSync(from, join('dist/vendor/mathlive', p), { recursive: true });
}
mkdirSync('dist/vendor/pdfjs', { recursive: true });
for (const p of ['pdf.mjs', 'pdf.worker.mjs'])
  cpSync(join('node_modules/pdfjs-dist/legacy/build', p), join('dist/vendor/pdfjs', p));
for (const p of ['cmaps', 'standard_fonts', 'wasm', 'LICENSE']) {
  const from = join('node_modules/pdfjs-dist', p);
  if (existsSync(from)) cpSync(from, join('dist/vendor/pdfjs', p), { recursive: true });
}
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
// Navigation needs identity and scope, never the question or solution text.
const registry = JSON.parse(readFileSync('dist/packs/registry.json', 'utf8'));
const audit = JSON.parse(readFileSync('docs/answer-audit.json', 'utf8'));
const proof = {};
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const { compactIndex, expandIndex } = await import('../dist/src/pack-index.js');
const markdownTools = await import('../dist/src/markdown.js');
const summaries = registry.map((entry) => {
  const bytes = readFileSync('dist/packs/' + entry.file);
  const pack = JSON.parse(bytes);
  proof[pack.id] = answerProof(pack, sha256(bytes), audit);
  let checked = 0;
  const dir = 'dist/packs/content/' + entry.id;
  mkdirSync(dir, { recursive: true });
  const files = [];
  function describe(path) {
    const bytes = readFileSync(path);
    files.push({
      path: './' + path.slice(5).replaceAll('\\', '/'),
      size: bytes.length,
      integrity: 'sha256-' + createHash('sha256').update(bytes).digest('base64'),
    });
  }
  function write(name, value) {
    const path = dir + '/' + name + '.json';
    writeFileSync(path, JSON.stringify(value));
    describe(path);
  }
  for (const { solution, ...q } of pack.questions) {
    write('question-' + q.id, { id: pack.id, version: pack.version, question: q });
    const record = solutionRecord(pack, { ...q, solution }, proof, sha256(solution));
    if (record.answerVerified) checked++;
    write('solution-' + q.id, record);
  }
  const knowledgeRoot = join('database/packs', entry.file.slice(0, -5), 'knowledge');
  if (pack.questions.some((q) => q.concepts?.length) || existsSync(knowledgeRoot)) {
    const { frontMatter } = markdownTools;
    const index = JSON.parse(readFileSync(join(knowledgeRoot, 'index.json'), 'utf8'));
    const ids = new Set(index.concepts.map((c) => c.id));
    if (
      index.packId !== pack.id ||
      index.questionCount !== pack.questions.length ||
      index.conceptCount !== ids.size ||
      ids.size !== index.concepts.length ||
      Object.keys(index.questionToConcepts).length !== pack.questions.length
    )
      throw Error('Invalid knowledge index ' + pack.id);
    for (const q of pack.questions) {
      if (
        !q.concepts?.length ||
        new Set(q.concepts).size !== q.concepts.length ||
        q.concepts.some((k) => !ids.has(k)) ||
        JSON.stringify(q.concepts) !== JSON.stringify(index.questionToConcepts[q.id])
      )
        throw Error('Invalid concepts ' + q.id);
    }
    for (const c of index.concepts) {
      if (!/^[A-Za-z0-9_-]+$/.test(c.id)) throw Error('Invalid concept ID');
      const file = join(knowledgeRoot, c.id + '.md');
      const { meta, body } = frontMatter(readFileSync(file, 'utf8'), file);
      const related = pack.questions.filter((q) => q.concepts.includes(c.id)).map((q) => q.id);
      for (const record of [meta, c]) {
        if (
          record.packId !== pack.id ||
          record.id !== c.id ||
          record.title !== c.title ||
          record.questionCount !== related.length ||
          record.relatedQuestions.length !== related.length ||
          new Set(record.relatedQuestions.map((q) => q.id)).size !== related.length ||
          record.relatedQuestions.some((q) => !related.includes(q.id))
        )
          throw Error('Broken knowledge link ' + file);
      }
      write('knowledge-' + c.id, {
        id: c.id,
        bank: pack.id,
        title: c.title,
        body: body.split('## 相關歷屆試題')[0].trim(),
        related,
      });
    }
  }
  const images = 'dist/packs/assets/' + entry.id;
  if (existsSync(images)) for (const path of walk(images).sort()) describe(path);
  writeFileSync(
    dir + '/manifest.json',
    JSON.stringify({ id: entry.id, version: entry.version, files }),
  );
  const summary = {
    ...entry,
    checked,
    answerProof: proof[pack.id],
    bytes: files.reduce((n, f) => n + f.size, 0),
    ...compactIndex(pack.questions),
  };
  expandIndex(summary);
  return summary;
});
writeFileSync('dist/packs/index.json', JSON.stringify(summaries));
mkdirSync('dist/announcements', { recursive: true });
const news = [];
for (const file of readdirSync('database/announcements')
  .filter((n) => n.endsWith('.md'))
  .sort()) {
  const source = readFileSync('database/announcements/' + file, 'utf8').replaceAll('\r', '');
  const [, front, body] = source.match(/^---\n(.+?)\n---\n([\s\S]+)$/) ?? [];
  if (!front) throw Error('Invalid announcement: ' + file);
  const meta = JSON.parse(front);
  if (!meta.id || !meta.title || !meta.date || news.some((item) => item.id === meta.id))
    throw Error(file);
  news.push({ ...meta, file, hash: createHash('sha256').update(source).digest('hex') });
  writeFileSync('dist/announcements/' + file, body);
}
// For the same date, numbered follow-ups come after the unsuffixed original.
const sequence = (file) => Number(file.match(/^(?:\d{4}-\d{2}-\d{2})-(\d+)\.md$/)?.[1] ?? -1);
news.sort(
  (a, b) =>
    b.date.localeCompare(a.date) ||
    sequence(b.file) - sequence(a.file) ||
    b.file.localeCompare(a.file),
);
writeFileSync('dist/announcements/index.json', JSON.stringify(news));
// HTML normalizes line endings before checking the exact inline script text.
const indexPath = 'dist/index.html';
const source = readFileSync(indexPath, 'utf8').replace(/\r\n?/g, '\n');
const importMap = source.match(/<script type="importmap">([\s\S]*?)<\/script>/)?.[1];
if (!importMap || !source.includes('__IMPORT_MAP_HASH__')) {
  throw Error('Missing import map or CSP hash placeholder in public/index.html');
}
const mapHash = createHash('sha256').update(importMap).digest('base64');
const html = source.replace('__IMPORT_MAP_HASH__', 'sha256-' + mapHash);
writeFileSync(indexPath, html);

const assets = walk('dist')
  .filter((p) => !p.endsWith('sw.js') && !p.endsWith('version.json'))
  .sort();
const template =
  solutionRecord.toString() +
  '\nconst PROOF=' +
  JSON.stringify(proof) +
  ';\n' +
  readFileSync('scripts/sw-template.js', 'utf8');
const h = createHash('sha256');
h.update(template);
for (const p of assets) {
  h.update(p);
  h.update(readFileSync(p));
}
let commit = 'local';
try {
  commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();
} catch {}
h.update(commit);
const version = 'learncore-' + h.digest('hex').slice(0, 16);
const metadata = [
  '    <meta name="learncore-commit" content="' + commit + '">',
  '    <meta name="learncore-version" content="' + version + '">',
  '  </head>',
].join('\n');
writeFileSync(indexPath, html.replace('  </head>', metadata));
writeFileSync('dist/version.json', JSON.stringify({ version }) + '\n');
const urls = assets.map((p) => './' + p.slice(5).replaceAll('\\', '/'));
const sizes = assets.map((p) => readFileSync(p).length);
const integrity = Object.fromEntries(
  assets.map((p, i) => [
    urls[i],
    'sha256-' + createHash('sha256').update(readFileSync(p)).digest('base64'),
  ]),
);
writeFileSync(
  'dist/sw.js',
  'const CACHE=' +
    JSON.stringify(version) +
    ';const ASSETS=' +
    JSON.stringify(urls) +
    ';const SIZES=' +
    JSON.stringify(sizes) +
    ';const INTEGRITY=' +
    JSON.stringify(integrity) +
    ';\n' +
    template,
);
