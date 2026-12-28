import type { Question, Pack } from './core.js';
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
export function renderMaterial(
  container: HTMLElement,
  pack: Pack,
  material: Material,
  heading: boolean,
) {
  const wrap = document.createElement('section');
  wrap.className = heading ? 'question' : 'reading-material';
  const images: HTMLImageElement[] = [];
  if (material.assets?.length) {
    for (const name of material.assets) {
      const image = document.createElement('img');
      image.src =
        pack.images?.[name] ??
        './packs/assets/' + encodeURIComponent(pack.id) + '/' + encodeURIComponent(name);
      image.alt = heading ? t('題目圖文') : t('共用題幹');
      image.className = 'exam-illustration';
      image.decoding = 'async';
      const link = document.createElement('a');
      link.href = image.src;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.append(image);
      wrap.append(link);
      images.push(image);
    }
    const details = document.createElement('details'),
      summary = document.createElement('summary');
    summary.textContent = t('文字轉錄（以圖為準）');
    const text = document.createElement('p');
    text.textContent = material.content;
    details.append(summary, text);
    wrap.append(details);
  } else {
    const block = document.createElement(heading ? 'h1' : 'p');
    block.textContent = material.content;
    wrap.append(block);
  }
  container.append(wrap);
  return images;
}
export function appendContent(container: HTMLElement, pack: Pack, q: Question) {
  const images: HTMLImageElement[] = [];
  if (q.material) images.push(...renderMaterial(container, pack, q.material, false));
  if (!q.assets?.length) {
    const title = document.createElement('h1');
    title.className = 'question';
    title.textContent = q.content;
    container.append(title);
  } else images.push(...renderMaterial(container, pack, q, true));
  return images;
}
