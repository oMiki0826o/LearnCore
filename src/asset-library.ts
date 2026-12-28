import type { Pack } from './core.js';
import { validAssets } from './materials.js';

export type ImageLibrary = Record<string, string>;
const formats: Record<string, [string, number[]]> = {
  png: ['image/png', [137, 80, 78, 71, 13, 10, 26, 10]],
  jpg: ['image/jpeg', [255, 216, 255]],
  webp: ['image/webp', [82, 73, 70, 70]],
};

export function encodeImage(name: string, data: Uint8Array) {
  if (!validAssets([name]) || !data.length || data.length > 5000000)
    throw Error('圖檔名稱或大小無效');
  const [mime, signature] = formats[name.split('.')[1]];
  if (
    signature.some((byte, i) => data[i] !== byte) ||
    (mime === 'image/webp' && String.fromCharCode(...data.subarray(8, 12)) !== 'WEBP')
  )
    throw Error('圖檔格式無效');
  let binary = '';
  for (let i = 0; i < data.length; i += 8192)
    binary += String.fromCharCode(...data.subarray(i, i + 8192));
  return 'data:' + mime + ';base64,' + btoa(binary);
}
export function validateAssets(pack: Pack, bundled: boolean) {
  const refs = new Set(
    pack.questions.flatMap((q) => [...(q.assets ?? []), ...(q.material?.assets ?? [])]),
  );
  const library = pack.images;
  if (library === undefined && bundled) return;
  if (library !== undefined && (!library || typeof library !== 'object' || Array.isArray(library)))
    throw Error('圖庫格式錯誤');
  if (refs.size !== Object.keys(library ?? {}).length) throw Error('題庫圖檔數量不符');
  for (const name of refs) {
    const src = library?.[name];
    if (typeof src !== 'string' || src.length > 7000000) throw Error('題庫缺少圖檔：' + name);
    const data = Uint8Array.from(atob(src.slice(src.indexOf(',') + 1)), (c) => c.charCodeAt(0));
    if (encodeImage(name, data) !== src) throw Error('圖檔編碼無效');
  }
}
