import { indexTopics } from '../dist/src/curriculum.js';
import {
  copyFileSync,
  lstatSync,
  readdirSync,
  readFileSync,
  mkdirSync,
  writeFileSync,
  existsSync,
} from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { frontMatter, parseMarkdown } from '../dist/src/markdown.js';
import { parseImport } from '../dist/src/bank-import.js';

const text = (path) => readFileSync(path, 'utf8');
const metadata = (root, name, legacy) => {
  const path = join(root, name + '.md');
  return existsSync(path)
    ? frontMatter(text(path), path).meta
    : JSON.parse(text(join(root, legacy + '.json')));
};
export function readOverride(path) {
  return path.endsWith('.json') ? JSON.parse(text(path)) : parseMarkdown(text(path), path);
}
function curriculum(path) {
  const stack = [],
    topics = [];
  for (const line of text(path).split(/\r?\n/)) {
    if (!line.startsWith('#')) continue;
    const match = line.match(/^(#+)\s+(.+?)\s+\{#([\w.-]+)\}\s*$/);
    if (!match || match[1].length > stack.length + 1) throw Error('Invalid curriculum: ' + line);
    stack.length = match[1].length - 1;
    topics.push({
      id: match[3],
      name: match[2],
      ...(stack.length ? { parentId: stack.at(-1) } : {}),
    });
    stack.push(match[3]);
  }
  return topics;
}
const directories = (root) =>
  readdirSync(root, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
export function compileBank(root) {
  const standalone = join(root, 'pack.json');
  if (existsSync(standalone)) {
    const pack = parseImport(text(standalone), true);
    if (
      pack.questions.some(
        (q) =>
          q.source.kind !== 'demo' ||
          q.source.family !== 'training' ||
          q.solutionStatus !== 'draft',
      )
    )
      throw Error('專項題庫必須標明練習來源與草稿狀態');
    return pack;
  }
  const manifest = metadata(root, 'pack', 'manifest');
  if (!manifest.subjects)
    manifest.subjects = [
      {
        id: manifest.subject,
        name: manifest.name,
        category: manifest.category,
        topics: curriculum(join(root, 'curriculum.md')),
      },
    ];
  const questions = [];
  const topicIds = new Map(
    manifest.subjects.map((s) => [s.id, new Set(s.topics.map((t) => t.id))]),
  );
  const exams = join(root, 'exams');
  const folders = directories(exams);
  if (
    manifest.years &&
    (manifest.years.length !== folders.length ||
      folders.some((y) => !manifest.years.includes(Number(y))))
  )
    throw Error('Exam inventory mismatch');
  for (const folder of folders) {
    const dir = join(exams, folder),
      e = metadata(dir, 'exam', 'exam');
    const year = e.year,
      subject = e.subject ?? manifest.subject;
    if (!Number.isSafeInteger(year) || (/^\d+$/.test(folder) && String(year) !== folder))
      throw Error('Invalid exam: ' + folder);
    const qdir = existsSync(join(dir, 'questions')) ? join(dir, 'questions') : dir;
    const records = new Map(),
      materials = new Map();
    for (const name of readdirSync(qdir).sort()) {
      if (!/\.(md|json)$/.test(name) || /^exam\.(md|json)$/.test(name)) continue;
      const o = readOverride(join(qdir, name));
      if (typeof o.material === 'string') {
        const key = o.material;
        if (!/^[A-Za-z0-9_-]{1,100}$/.test(key)) throw Error('Invalid material: ' + key);
        if (!materials.has(key)) {
          const path = join(dir, 'materials', key + '.md');
          if (!lstatSync(path).isFile()) throw Error('Invalid material: ' + key);
          const { meta, body } = frontMatter(text(path), path);
          materials.set(key, { ...meta, content: body });
        }
        const material = materials.get(key);
        o.groupRegions = material.regions;
        o.material = { content: material.content, assets: material.assets };
      }
      const number = String(o.number ?? o.source?.number ?? '');
      if (!number.trim() || records.has(number)) throw Error('Invalid question number: ' + name);
      records.set(number, o);
    }
    const keys = e.keys ?? Array.from(records.keys(), (number) => ({ number }));
    if (
      !Array.isArray(keys) ||
      !keys.length ||
      keys.length !== records.size ||
      keys.length !== (e.questionCount ?? keys.length)
    )
      throw Error('Invalid exam inventory: ' + folder);
    for (const k of keys) {
      const number = String(k.number),
        o = records.get(number);
      if (!o || !records.delete(number))
        throw Error('Missing or repeated record: ' + folder + '/' + number);
      if (e.keys && o.response) throw Error('Conflicting answer sources: ' + number);
      const type = k.type ?? o.type;
      const response = o.response ?? {
        type,
        ...(o.options ? { options: o.options } : {}),
        ...(type === 'manual' ? {} : { answer: k.answer ?? o.answer }),
      };
      const family = e.family ?? manifest.examType ?? 'gsat';
      const examId = e.id ?? [family, subject, folder].join('-');
      const source = {
        ...o.source,
        paperPages: e.paperPages,
        pageAssets: e.pageAssets,
        paperSha256: e.paperSha256,
        objectiveOnly: e.objectiveOnly,
        kind: e.kind ?? 'official',
        family,
        examId,
        examQuestionCount: keys.length,
        exam: e.exam,
        year,
        number,
        url: e.questionUrl ?? o.source?.url,
        answerUrl: e.answerUrl ?? o.source?.answerUrl,
        rubricUrl: e.rubricUrl ?? o.source?.rubricUrl,
        page: o.page ?? o.source?.page,
        ...(k.group ? { groupId: year + '-' + k.group } : {}),
        regions: o.sourceRegions ?? o.source?.regions,
        ...(o.groupRegions?.length ? { groupRegions: o.groupRegions } : {}),
      };
      if (!o.topics?.length || o.topics.some((key) => !topicIds.get(subject)?.has(key)))
        throw Error('Unknown topic: ' + folder + '/' + number);
      const id = o.id ?? manifest.id + '-' + folder + '-q' + number.padStart(2, '0');
      const {
        number: unused,
        options,
        type: kind,
        answer,
        sourceRegions,
        groupRegions,
        page,
        source: authorSource,
        ...extra
      } = o;
      questions.push({
        ...extra,
        id,
        revision: o.revision,
        subject,
        topics: o.topics,
        source,
        contentMode: o.contentMode ?? 'inline',
        solutionStatus: o.solutionStatus ?? 'draft',
        response,
      });
    }
  }
  const pack = parseImport(JSON.stringify({ ...manifest, questions }), true);
  for (const q of pack.questions) {
    if (q.response.type === 'manual' && q.response.original)
      throw Error('Unknown built-in response type: ' + q.id);
  }
  return pack;
}
export function compileCollection(root = 'database/packs', out = 'dist/packs') {
  const ids = new Set(),
    registry = [];
  mkdirSync(out, { recursive: true });
  for (const folder of directories(root)) {
    if (!/^[a-zA-Z0-9_-]+$/.test(folder) || folder === 'registry')
      throw Error('Invalid pack folder: ' + folder);
    const pack = compileBank(join(root, folder));
    if (ids.has(pack.id)) throw Error('Duplicate pack: ' + pack.id);
    ids.add(pack.id);
    const assets = new Set(
      pack.questions.flatMap((q) => [
        ...(q.assets ?? []),
        ...(q.material?.assets ?? []),
        ...(q.source.pageAssets ?? []),
      ]),
    );
    if (assets.size) {
      const src = join(root, folder, 'assets'),
        dest = join(out, 'assets', pack.id);
      if (!lstatSync(src).isDirectory()) throw Error('Invalid assets directory');
      mkdirSync(dest, { recursive: true });
      for (const asset of assets) {
        const path = join(src, asset),
          stat = lstatSync(path);
        if (!stat.isFile() || !stat.size || stat.size > 5000000)
          throw Error('Invalid image: ' + asset);
        copyFileSync(path, join(dest, asset));
      }
    }
    const file = folder + '.json';
    writeFileSync(join(out, file), JSON.stringify(pack, null, 2) + '\n');
    registry.push({
      primary: pack.primary === true,
      families: [...new Set(pack.questions.map((q) => q.source.family))],
      id: pack.id,
      version: pack.version,
      file,
      subjects: pack.subjects,
      count: pack.questions.length,
    });
  }
  if (!registry.length) throw Error('No packs');
  writeFileSync(join(out, 'registry.json'), JSON.stringify(registry, null, 2) + '\n');
  return registry;
}
function compileCatalog() {
  const path = 'database/catalog.md';
  const { meta } = frontMatter(text(path), path);
  const outlines = {};
  for (const file of readdirSync('database/outlines').sort()) {
    if (!/^[a-z0-9-]+\.md$/.test(file)) continue;
    const nodes = curriculum(join('database/outlines', file));
    indexTopics(nodes);
    outlines[file.slice(0, -3)] = nodes;
  }
  const json = JSON.stringify({ ...meta, outlines });
  mkdirSync('dist/src', { recursive: true });
  writeFileSync(
    'dist/src/catalog-data.js',
    'export default JSON.parse(' + JSON.stringify(json) + ');\n',
  );
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  compileCatalog();
  compileCollection(undefined, process.argv[2]);
}
