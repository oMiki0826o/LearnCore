import type { Question, Pack } from './core.js';
import { reading } from './reading.js';
import { t } from './i18n.js';
export type Material = { content: string; assets?: string[] };

export function validAssets(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= 12 &&
    value.every(
      (name) => typeof name === 'string' && /^[a-zA-Z0-9_-]{1,120}\.(?:webp|png|jpg)$/.test(name),
    )
  );
}
const damaged = /[\ue000-\uf8ff\ufffd]/u;
export function pictureOptions(q: Question) {
  if (q.contentMode === 'pdf') return true;
  if (!q.visualOptions) return false;
  const r = q.response;
  return (
    q.source.family !== 'gsat' ||
    ((r.type === 'single' || r.type === 'multiple') &&
      r.options.every((o) => o.text.trim() === o.id || damaged.test(o.text)))
  );
}
export function optionText(text: string, id: string) {
  return !text.trim() || text.trim() === id || damaged.test(text) ? t('請見原圖') : text;
}

export function renderMaterial(
  container: HTMLElement,
  pack: Pack,
  material: Material,
  heading: boolean,
  textFirst = false,
  needsPicture = false,
) {
  const wrap = document.createElement('section');
  wrap.className = heading ? 'question' : 'reading-material';
  const images: HTMLImageElement[] = [];
  const table = /^\|.+\|[ \t]*\n\|[ \t]*---/m.test(material.content);
  if (material.assets?.length) {
    const broken = damaged.test(material.content);
    const required =
      !textFirst ||
      broken ||
      needsPicture ||
      // A reconstructed table does not replace a separate diagram in the same passage.
      /(?:如|見|右|左|下|上|附|依|據|由)圖|圖\s*[0-9一二三四五六七八九]|照片|地圖|畫底線|底線處|框內|\b(?:picture|diagram|graph|chart|figure)s?\b/i.test(
        material.content,
      ) ||
      (!table && /(?:如|見|右|左|下|上|附|依|據|由)表|表\s*[0-9一二三四五六七八九]/.test(material.content));
    const original = document.createElement('details');
    original.className = 'source-crop';
    original.open = required;
    const summary = document.createElement('summary');
    summary.textContent = t(broken ? '轉錄符號不完整，請看原圖' : '查看原圖');
    original.append(summary);
    const transcript = document.createElement('div');
    transcript.className = 'transcript';
    if (table) transcript.append(reading(material.content));
    else {
      const text = document.createElement(heading ? 'h1' : 'p');
      text.textContent = material.content;
      transcript.append(text);
    }
    if (textFirst && !broken) wrap.append(transcript, original);
    else {
      const more = document.createElement('details');
      const label = document.createElement('summary');
      label.textContent = t('文字轉錄（以圖為準）');
      more.append(label, transcript);
      wrap.append(original, more);
    }
    for (const name of material.assets) {
      const image = document.createElement('img');
      const src =
        pack.images?.[name] ??
        './packs/assets/' + encodeURIComponent(pack.id) + '/' + encodeURIComponent(name);
      image.alt = heading ? t('題目圖文') : t('共用題幹');
      image.className = 'exam-illustration';
      image.decoding = 'async';
      const viewport = document.createElement('div');
      viewport.className = 'illustration-window';
      const zoom = document.createElement('button');
      zoom.type = 'button';
      zoom.setAttribute('aria-expanded', 'false');
      zoom.setAttribute('aria-label', t('放大原圖'));
      zoom.onclick = () => {
        const enlarged = zoom.getAttribute('aria-expanded') !== 'true';
        zoom.setAttribute('aria-expanded', String(enlarged));
        zoom.setAttribute('aria-label', t(enlarged ? '縮回原圖' : '放大原圖'));
        if (!enlarged) viewport.scrollLeft = 0;
      };
      zoom.append(image);
      viewport.append(zoom);
      original.append(viewport);
      if (required) image.src = src;
      else {
        image.onerror = () => {
          zoom.replaceWith(document.createTextNode(t('圖文載入失敗，請重新載入。')));
        };
        const load = () => {
          if (!original.open) return;
          original.removeEventListener('toggle', load);
          image.src = src;
        };
        original.addEventListener('toggle', load);
      }
      if (required) images.push(image);
    }
  } else if (table) {
    wrap.append(reading(material.content));
  } else if (heading) {
    const title = document.createElement('h1');
    title.className = 'question';
    title.textContent = material.content;
    container.append(title);
    return images;
  } else {
    const block = document.createElement('p');
    block.textContent = material.content;
    wrap.append(block);
  }
  container.append(wrap);
  return images;
}
export function appendContent(container: HTMLElement, pack: Pack, q: Question) {
  const images: HTMLImageElement[] = [];
  const textFirst = q.source.family === 'gsat';
  if (q.material) images.push(...renderMaterial(container, pack, q.material, false, textFirst));
  const r = q.response;
  const needsPicture =
    pictureOptions(q) ||
    (q.visualOptions &&
      (r.type === 'single' || r.type === 'multiple') &&
      r.options.some((o) => o.text.trim() === o.id || damaged.test(o.text)));
  images.push(...renderMaterial(container, pack, q, true, textFirst, needsPicture));
  return images;
}
