import { streamArchive } from './archive.js';

export const maxBytes = 192 * 1024 * 1024;
// Include space for ZIP metadata and incompressible DEFLATE blocks.
const maxArchive = maxBytes + 1024 * 1024;

export async function compressBackup(file: Blob): Promise<Blob> {
  if (file.size > maxBytes) throw Error('備份超過 192 MiB');
  const buffer = await file.arrayBuffer();
  const worker = new Worker('./backup-worker.js', { type: 'module' });
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await new Promise<Blob>((resolve, reject) => {
      timer = setTimeout(() => reject(Error('備份壓縮逾時')), 60000);
      worker.onmessageerror = () => reject(Error('無法讀取壓縮結果'));
      worker.onerror = () => reject(Error('無法壓縮，請改用 JSON 備份。'));
      worker.onmessage = ({ data }) => {
        if (!(data instanceof Uint8Array) || data.length > maxArchive)
          return reject(Error('壓縮檔大小異常，請改用 JSON 備份。'));
        resolve(new Blob([data], { type: 'application/zip' }));
      };
      worker.postMessage(buffer, [buffer]);
    });
  } finally {
    clearTimeout(timer);
    worker.terminate();
  }
}

export async function backupText(file: Blob): Promise<string> {
  if (file.size > maxArchive) throw Error('備份過大');
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let text = '';
  function append(chunk?: Uint8Array) {
    try {
      text += decoder.decode(chunk, { stream: chunk !== undefined });
    } catch {
      throw Error('備份文字編碼錯誤');
    }
  }
  if ((await file.slice(0, 2).text()) !== 'PK') {
    if (file.size > maxBytes) throw Error('備份超過 192 MiB');
    const step = 1024 * 1024;
    for (let start = 0; start < file.size; start += step) {
      append(new Uint8Array(await file.slice(start, start + step).arrayBuffer()));
    }
  } else {
    const data = new Uint8Array(await file.arrayBuffer());
    let size = 0;
    await streamArchive(
      data,
      (entry) => {
        if (
          size ||
          entry.name !== 'LearnCore.json' ||
          ![0, 8].includes(entry.compression) ||
          !Number.isSafeInteger(entry.originalSize) ||
          entry.originalSize <= 0 ||
          entry.originalSize > maxBytes ||
          !Number.isSafeInteger(entry.size) ||
          entry.size <= 0 ||
          entry.size > data.length
        )
          throw Error('ZIP 備份須只含一份 192 MiB 以內的 LearnCore.json');
        size = entry.originalSize;
      },
      () => append,
    );
  }
  // Flush buffered UTF-8 bytes so a truncated final character fails validation.
  append();
  return text;
}
