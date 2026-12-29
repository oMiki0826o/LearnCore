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
// Avoid allocating a temporary array of millions of characters per image.
function imageBytes(src: string) {
  const binary = atob(src.slice(src.indexOf(',') + 1));
  const data = new Uint8Array(binary.length);
  for (let i = 0; i < data.length; i++) data[i] = binary.charCodeAt(i);
  return data;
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
    const data = imageBytes(src);
    if (encodeImage(name, data) !== src) throw Error('圖檔編碼無效');
  }
}

// Inspect dimensions before asking the browser to allocate a decoded bitmap.
function dimensions(data: Uint8Array): [number, number] {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  if (data[0] === 137) return [view.getUint32(16), view.getUint32(20)];
  if (data[0] === 82) {
    const kind = String.fromCharCode(...data.subarray(12, 16));
    if (kind === 'VP8X')
      return [1 + (view.getUint32(24, true) & 0xffffff), 1 + (view.getUint32(27, true) & 0xffffff)];
    if (kind === 'VP8L') {
      const bits = view.getUint32(21, true);
      return [1 + (bits & 16383), 1 + ((bits >>> 14) & 16383)];
    }
    if (kind === 'VP8 ')
      return [view.getUint16(26, true) & 16383, view.getUint16(28, true) & 16383];
  }
  if (data[0] === 255) {
    let i = 2;
    while (i < data.length && data[i++] === 255) {
      while (data[i] === 255) i++;
      const marker = data[i++];
      if (marker === 218 || marker === 217) break;
      const size = view.getUint16(i);
      if (size < 2) break;
      if (marker >= 192 && marker <= 207 && ![196, 200, 204].includes(marker))
        return [view.getUint16(i + 5), view.getUint16(i + 3)];
      i += size;
    }
  }
  throw Error('無法辨識圖檔尺寸');
}
export async function checkImportedImages(pack: Pack) {
  for (const [name, src] of Object.entries(pack.images ?? {})) {
    try {
      const [width, height] = dimensions(imageBytes(src));
      if (!width || !height || width > 8192 || height > 8192 || width * height > 16000000)
        throw Error('圖片尺寸超出限制');
      if (typeof Image !== 'undefined') {
        const image = new Image();
        image.src = src;
        if (image.decode) await image.decode();
        else
          await new Promise<void>((resolve, reject) => {
            image.onload = () => resolve();
            image.onerror = () => reject(Error('解碼失敗'));
          });
        if (!image.naturalWidth || !image.naturalHeight) throw Error('無法顯示圖片');
        image.removeAttribute('src');
      }
    } catch {
      throw Error('圖片損壞或尺寸過大（單邊最多 8192 像素、總計最多 1600 萬像素）：' + name);
    }
  }
}
