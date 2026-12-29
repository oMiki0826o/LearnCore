import { t } from './i18n.js';
import { paperKey, type PdfRegion, type Question } from './core.js';
type PdfPage = {
  getViewport(p: { scale: number }): { width: number; height: number };
  render(p: { canvasContext: CanvasRenderingContext2D; viewport: unknown }): {
    promise: Promise<unknown>;
  };
  getTextContent(): Promise<{ items: { str?: string }[] }>;
  cleanup(): void;
};
type PdfDoc = { numPages: number; getPage(n: number): Promise<PdfPage>; destroy(): Promise<void> };
type PdfLib = {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument(o: Record<string, unknown>): { promise: Promise<PdfDoc> };
};
let modulePromise: Promise<PdfLib> | undefined;
const asset = (p: string) => new URL('../vendor/pdfjs/' + p, import.meta.url).href;
async function lib() {
  return (modulePromise ??= (import(asset('pdf.mjs')) as Promise<PdfLib>)
    .then((m) => {
      m.GlobalWorkerOptions.workerSrc = asset('pdf.worker.mjs');
      return m;
    })
    .catch((error) => {
      modulePromise = undefined;
      throw error;
    }));
}
const dbName = 'learncore-papers-v1';
async function db() {
  return new Promise<IDBDatabase>((res, rej) => {
    const r = indexedDB.open(dbName, 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('papers');
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function access<T>(key: string, mode: IDBTransactionMode, value?: ArrayBuffer): Promise<T> {
  const d = await db();
  return new Promise((res, rej) => {
    const tx = d.transaction('papers', mode),
      s = tx.objectStore('papers');
    const r = mode === 'readonly' ? s.get(key) : value ? s.put(value, key) : s.delete(key);
    let result: T;
    r.onsuccess = () => {
      result = r.result as T;
    };
    tx.oncomplete = () => {
      d.close();
      res(result);
    };
    tx.onerror = tx.onabort = () => {
      d.close();
      rej(tx.error);
    };
  });
}
export async function localPaper(url: string) {
  try {
    return await access<ArrayBuffer | undefined>(url, 'readonly');
  } catch {
    throw Error('無法讀取本機原卷，請檢查瀏覽器儲存權限後重試。');
  }
}
export async function removePaper(url: string) {
  await access(url, 'readwrite');
}
async function open(data: ArrayBuffer) {
  const m = await lib();
  return m.getDocument({
    data: new Uint8Array(data),
    isEvalSupported: false,
    cMapUrl: asset('cmaps/'),
    cMapPacked: true,
    standardFontDataUrl: asset('standard_fonts/'),
  }).promise;
}
export async function storePaper(
  url: string,
  data: ArrayBuffer,
  year?: number,
  pages?: number,
  sha256?: string,
) {
  if (data.byteLength > 30_000_000) throw Error('PDF 超過 30 MB');
  if (sha256) {
    const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
    if (Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('') !== sha256)
      throw Error(t('原卷檔案不符'));
  }
  const doc = await open(data.slice(0));
  try {
    if (doc.numPages < 2 || doc.numPages > 101 || (pages && doc.numPages !== pages))
      throw Error(t('原卷頁數不符'));
    if (year && !sha256) {
      const p = await doc.getPage(1);
      const text = (await p.getTextContent()).items
        .map((i) => i.str ?? '')
        .join('')
        .replace(/\s/g, '');
      if (!text.includes(String(year))) throw Error('PDF 封面年份不符，請確認檔案');
    }
  } finally {
    await doc.destroy();
  }
  await access(url, 'readwrite', data);
}
async function paint(doc: PdfDoc, r: PdfRegion) {
  const page = await doc.getPage(r.page + 1);
  const initial = page.getViewport({ scale: 1 });
  const { width, height } = initial;
  if (!(width > 0 && height > 0 && Number.isFinite(width * height))) throw Error('原卷尺寸異常');
  const vp = page.getViewport({
    scale: Math.min(2.8, 1600 / width, 4096 / height, Math.sqrt(4000000 / (width * height))),
  });
  if (vp.width < 1 || vp.height < 1) throw Error('原卷比例異常');
  const full = document.createElement('canvas');
  full.width = Math.ceil(vp.width);
  full.height = Math.ceil(vp.height);
  await page.render({ canvasContext: full.getContext('2d', { alpha: false })!, viewport: vp })
    .promise;
  const out = document.createElement('canvas');
  out.className = 'paper-crop';
  out.setAttribute('aria-label', '官方原卷第 ' + r.page + ' 頁裁切圖');
  out.width = Math.max(1, Math.round(r.width * full.width));
  out.height = Math.max(1, Math.round(r.height * full.height));
  out
    .getContext('2d', { alpha: false })!
    .drawImage(
      full,
      Math.round(r.x * full.width),
      Math.round(r.y * full.height),
      out.width,
      out.height,
      0,
      0,
      out.width,
      out.height,
    );
  full.width = 1;
  full.height = 1;
  page.cleanup();
  return out;
}
export async function paperUrls(): Promise<string[]> {
  const d = await db();
  return new Promise((resolve, reject) => {
    const tx = d.transaction('papers', 'readonly');
    const r = tx.objectStore('papers').getAllKeys();
    tx.oncomplete = () => {
      d.close();
      resolve(r.result.filter((k): k is string => typeof k === 'string'));
    };
    tx.onabort = tx.onerror = () => {
      d.close();
      reject(tx.error);
    };
  });
}
export function paperPanel(q: Question) {
  const s = q.source;
  const box = document.createElement('section');
  box.className = 'paper-panel';
  if (!s.url || !s.regions?.length) return box;
  const status = document.createElement('p');
  status.className = 'muted';
  status.setAttribute('role', 'status');
  const content = document.createElement('div');
  box.append(status, content);
  requestAnimationFrame(async () => {
    let data;
    try {
      data = await localPaper(paperKey(s));
    } catch (error) {
      status.textContent = String(error);
      return;
    }
    if (!box.isConnected) return;
    if (!data) {
      status.textContent = t('原卷尚未準備完成') + ' · ' + t('請於設定的原卷管理準備試卷。');
      return;
    }
    status.textContent = t('載入原卷題目…');
    let doc: PdfDoc | undefined;
    try {
      doc = await open(data);
      for (const region of [...(s.groupRegions ?? []), ...s.regions!]) {
        const canvas = await paint(doc, region);
        if (!box.isConnected) return;
        content.append(canvas);
      }
      status.textContent = '';
      const nav = document.createElement('div');
      nav.className = 'paper-row';
      let page = s.page ?? s.regions![0].page;
      const label = document.createElement('span');
      const previous = document.createElement('button'),
        next = document.createElement('button');
      previous.textContent = t('上一頁');
      next.textContent = t('下一頁');
      const last = doc.numPages - 1;
      function refresh() {
        label.textContent = page + ' / ' + last;
        previous.disabled = page <= 1;
        next.disabled = page >= last;
      }
      async function move(delta: number) {
        previous.disabled = next.disabled = true;
        let pdf: PdfDoc | undefined;
        try {
          const bytes = await localPaper(paperKey(s));
          if (!bytes) throw Error(t('原卷尚未準備完成'));
          pdf = await open(bytes);
          const canvas = await paint(pdf, { page: page + delta, x: 0, y: 0, width: 1, height: 1 });
          page += delta;
          content.replaceChildren(canvas);
          status.textContent = '';
        } catch (error) {
          status.textContent = String(error);
        } finally {
          await pdf?.destroy();
          refresh();
        }
      }
      previous.onclick = () => void move(-1);
      next.onclick = () => void move(1);
      nav.append(previous, label, next);
      box.prepend(nav);
      refresh();
      box.dispatchEvent(new CustomEvent('paper-state', { detail: true }));
    } catch (e) {
      content.replaceChildren();
      status.textContent = t('無法顯示原卷') + ': ' + String((e as Error).message);
    } finally {
      await doc?.destroy();
    }
  });
  return box;
}
