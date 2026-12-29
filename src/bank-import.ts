import { sameData } from './same-data.js';
import { safeId } from './identifiers.js';
import { parseMarkdown } from './markdown.js';
import { checkImportedImages, encodeImage, validateAssets } from './asset-library.js';
import { unzip } from 'fflate';
import { parsePack, type Pack } from './core.js';
const MiB = 1024 * 1024;
export const MAX_BYTES = 64 * MiB;
// Images stored as data URLs grow by roughly one third. Leave room for JSON metadata.
export const MAX_PACK_BYTES = 88 * MiB;
const MAX_ENTRIES = 25001;

const reserved = new Set(['tw-gsat-math-a', 'demo']);
export function parseImport(raw: string, bundled = false): Pack {
  if (raw.length > MAX_PACK_BYTES || new Blob([raw]).size > MAX_PACK_BYTES)
    throw Error('題庫 JSON 超過 88 MiB');
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw Error('不是有效的 JSON 題庫');
  }
  return validateData(data, bundled);
}
export function validateStoredPack(value: unknown): Pack {
  const text = JSON.stringify(value);
  if (!text || text.length > MAX_PACK_BYTES || new Blob([text]).size > MAX_PACK_BYTES)
    throw Error('題庫 JSON 超過 88 MiB');
  return validateData(value, false);
}
function validateData(data: unknown, bundled: boolean): Pack {
  let p: Pack;
  try {
    p = parsePack(data);
  } catch {
    throw Error('題庫結構無效：請檢查 schemaVersion、科目、章節、題號與答案');
  }
  if (
    !safeId(p.id) ||
    (p.previousId !== undefined && (typeof p.previousId !== 'string' || !safeId(p.previousId))) ||
    !p.subjects.length ||
    !p.questions.length ||
    p.questions.length > 20000 ||
    p.subjects.length > 100
  )
    throw Error('題庫識別碼或數量不符規格');
  for (const s of p.subjects) {
    if (
      (s.category !== undefined && (typeof s.category !== 'string' || !safeId(s.category))) ||
      !safeId(s.id) ||
      s.name.length > 120 ||
      s.topics.length > 1000 ||
      s.topics.some(
        (t) =>
          !safeId(t.id) ||
          t.name.length > 120 ||
          (t.icon !== undefined && (typeof t.icon !== 'string' || t.icon.length > 128)),
      )
    )
      throw Error('科目或章節識別碼不符規格');
  }
  for (const q of p.questions) {
    if (
      !safeId(q.id) ||
      !q.topics.length ||
      q.content.length > 30000 ||
      q.solution.length > 60000 ||
      !q.content.trim()
    )
      throw Error('題目格式不符：' + q.id);
    const r = q.response;
    const texts = [
      q.content,
      q.solution,
      q.material?.content ?? '',
      q.hint ?? '',
      ...(r.type === 'single' || r.type === 'multiple' ? r.options.map((o) => o.text) : []),
    ];
    if (
      texts.some((t) =>
        /\\(?:href|url|html\w*|require|includegraphics|style|class|cssId|unicode)\b/i.test(t),
      )
    )
      throw Error('題庫含不支援的 TeX 指令：' + q.id);
    if (r.type === 'single' || r.type === 'multiple') {
      if (
        r.options.length < 2 ||
        r.options.length > 26 ||
        r.options.some((o) => !safeId(o.id) || !o.text.trim() || o.text.length > 10000)
      )
        throw Error('選項格式不符：' + q.id);
      if (
        (q.contentMode ?? 'inline') === 'inline' &&
        r.options.some((o) => /^選項\s*\d+$/.test(o.text.trim()))
      )
        throw Error('選項不可為占位文字：' + q.id);
    }
    if ((q.contentMode ?? 'inline') === 'inline' && q.content.includes('從官方原卷顯示'))
      throw Error('題幹不可為占位文字：' + q.id);
    for (const u of [q.source.url, q.source.answerUrl, q.source.rubricUrl])
      if (u) {
        const parsed = new URL(u);
        if (parsed.protocol !== 'https:' || parsed.username || parsed.password)
          throw Error('不安全的來源連結：' + q.id);
      }
  }
  validateAssets(p, bundled);
  return p;
}
export function validateReplacement(next: Pack, previous?: Pack) {
  if (reserved.has(next.id)) throw Error('不可覆蓋內建題庫，請使用不同 ID');
  if (!previous) return;
  if (previous.id !== next.id) throw Error('題庫 ID 不相符');
  const old = new Map(previous.questions.map((q) => [q.id, q]));
  // Shared material may change in place. Compare its bytes once per filename.
  const changedImages = new Set(
    Object.keys(previous.images ?? {}).filter(
      (name) => previous.images?.[name] !== next.images?.[name],
    ),
  );
  for (const q of next.questions) {
    const before = old.get(q.id);
    if (!before) continue;
    if (q.revision < before.revision) throw Error('題目 revision 不可倒退：' + q.id);
    const imageChanged =
      before.assets?.some((name) => changedImages.has(name)) ||
      before.material?.assets?.some((name) => changedImages.has(name));
    if (q.revision === before.revision && (imageChanged || !sameData(q, before)))
      throw Error('題目變更時必須提高 revision：' + q.id);
  }
  if (next.version === previous.version && !sameData(next, previous))
    throw Error('題庫內容變更時必須更新 version');
}
async function readBytesBounded(response: Response, max = MAX_BYTES): Promise<Uint8Array> {
  if (!response.ok) throw Error('載入失敗 (' + response.status + ')');
  const declared = Number(response.headers.get('content-length') ?? 0);
  if (declared > max) throw Error('檔案過大');
  if (!response.body) throw Error('空白回應');
  const reader = response.body.getReader();
  let total = 0;
  const chunks: Uint8Array[] = [];
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > max) throw Error('檔案過大');
      chunks.push(value);
    }
    const result = new Uint8Array(total);
    let offset = 0;
    for (const c of chunks) {
      result.set(c, offset);
      offset += c.length;
    }
    return result;
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
const decode = (bytes: Uint8Array) => new TextDecoder('utf-8', { fatal: true }).decode(bytes);
export async function readBounded(response: Response, max = 12 * MiB): Promise<string> {
  return decode(await readBytesBounded(response, max));
}
function validEntry(name: string) {
  return /^(?:assets\/[A-Za-z0-9_-]{1,120}\.(?:webp|jpg|png)|pack\.json|manifest\.json|questions\/[A-Za-z0-9][A-Za-z0-9._-]{0,127}\.(?:md|json))$/.test(
    name,
  );
}

export async function folderImport(selection: ArrayLike<File>): Promise<Pack> {
  if (!selection.length || selection.length > MAX_ENTRIES)
    throw Error('請選擇含有題庫的資料夾，最多 25,001 個檔案。');
  const entries = new Map<string, File>();
  let root: string | undefined,
    total = 0;
  for (const file of Array.from(selection)) {
    const path = file.webkitRelativePath;
    const split = path.indexOf('/');
    const folder = path.slice(0, split);
    if (
      split < 1 ||
      folder === '.' ||
      folder === '..' ||
      folder.includes('\\') ||
      (root !== undefined && root !== folder)
    )
      throw Error('請一次選擇一個題庫資料夾。');
    root = folder;
    const name = path.slice(split + 1);
    if (/^(?:(?:questions|assets)\/)?(?:\.DS_Store|Thumbs\.db|desktop\.ini)$/i.test(name)) continue;
    if (!validEntry(name) || entries.has(name)) throw Error('題庫含不支援或重複的路徑：' + name);
    total += file.size;
    if (total > MAX_BYTES) throw Error('題庫資料夾超過 64 MiB');
    entries.set(name, file);
  }
  if (!entries.has('pack.json') && !entries.has('manifest.json'))
    throw Error('請選擇直接包含 pack.json 或 manifest.json 的資料夾。');
  const files: Record<string, Uint8Array> = Object.create(null);
  for (const [name, file] of entries) {
    const data = new Uint8Array(await file.arrayBuffer());
    if (data.length !== file.size) throw Error('檔案大小已變更：' + name);
    files[name] = data;
  }
  const pack = parseEntries(files);
  await checkImportedImages(pack);
  return pack;
}
export async function parseArchive(data: Uint8Array): Promise<Pack> {
  if (data.byteLength > MAX_BYTES) throw Error('ZIP 超過 64 MiB');
  const seen = new Map<string, number>();
  let total = 0,
    entries = 0;
  const files = await new Promise<Record<string, Uint8Array>>((resolve, reject) => {
    try {
      unzip(
        data,
        {
          filter(file) {
            if (++entries > MAX_ENTRIES) throw Error('ZIP 檔案數超過上限');
            const name = file.name;
            if ((name === 'questions/' || name === 'assets/') && file.originalSize === 0)
              return false;
            if (!validEntry(name) || seen.has(name))
              throw Error('ZIP 含不支援或重複的路徑：' + name);
            if (
              !Number.isSafeInteger(file.originalSize) ||
              file.originalSize < 0 ||
              !Number.isSafeInteger(file.size) ||
              file.size < 0 ||
              ![0, 8].includes(file.compression)
            )
              throw Error('ZIP 中央目錄無效');
            total += file.originalSize;
            if (total > MAX_BYTES) throw Error('ZIP 解壓縮大小超過 64 MiB');
            seen.set(name, file.originalSize);
            return true;
          },
        },
        (err, result) => (err ? reject(err) : resolve(result)),
      );
    } catch (e) {
      reject(e);
    }
  });
  for (const [name, size] of seen) {
    if (!Object.hasOwn(files, name) || files[name].length !== size)
      throw Error('ZIP 檔案大小不符：' + name);
  }
  return parseEntries(files);
}
function parseEntries(files: Record<string, Uint8Array>): Pack {
  const images = Object.entries(files).filter(([path]) => path.startsWith('assets/'));
  function withImages(pack: Record<string, unknown>) {
    if (!images.length) return validateStoredPack(pack);
    if (Object.hasOwn(pack, 'images')) throw Error('題庫圖片不可重複定義');
    return validateStoredPack({
      ...pack,
      images: Object.fromEntries(
        images.map(([path, data]) => {
          const name = path.slice(7);
          return [name, encodeImage(name, data)];
        }),
      ),
    });
  }
  if (Object.hasOwn(files, 'pack.json')) {
    if (Object.keys(files).length !== images.length + 1)
      throw Error('pack.json 不可與其他題庫檔混用');
    return withImages(JSON.parse(decode(files['pack.json'])));
  }
  if (!Object.hasOwn(files, 'manifest.json')) throw Error('ZIP 需要 pack.json 或 manifest.json');
  const manifest = JSON.parse(decode(files['manifest.json']));
  if (
    !manifest ||
    typeof manifest !== 'object' ||
    Array.isArray(manifest) ||
    Object.hasOwn(manifest, 'questions')
  )
    throw Error('manifest.json 不可包含 questions');
  const questions = Object.keys(files)
    .filter((n) => n.startsWith('questions/'))
    .sort()
    .map((path) =>
      path.endsWith('.md')
        ? parseMarkdown(decode(files[path]), path)
        : JSON.parse(decode(files[path])),
    );
  return withImages({ ...manifest, questions });
}
export async function parseBytes(bytes: Uint8Array): Promise<Pack> {
  if (bytes.byteLength > MAX_PACK_BYTES) throw Error('題庫檔案超過 88 MiB');
  const pack =
    bytes[0] === 0x50 && bytes[1] === 0x4b ? await parseArchive(bytes) : parseImport(decode(bytes));
  await checkImportedImages(pack);
  return pack;
}
export async function fetchImport(url: string): Promise<Pack> {
  const u = new URL(url);
  if (u.protocol !== 'https:' || u.username || u.password) throw Error('請輸入 HTTPS 題庫網址');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 120000);
  try {
    return await parseBytes(
      await readBytesBounded(
        await fetch(u.href, {
          signal: controller.signal,
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
          cache: 'no-store',
        }),
        MAX_PACK_BYTES,
      ),
    );
  } finally {
    clearTimeout(timer);
  }
}
export async function fileImport(file: File): Promise<Pack> {
  if (file.name?.toLowerCase().endsWith('.zip') && file.size > MAX_BYTES)
    throw Error('ZIP 超過 64 MiB');
  if (file.size > MAX_PACK_BYTES) throw Error('題庫檔案超過 88 MiB');
  return parseBytes(new Uint8Array(await file.arrayBuffer()));
}
