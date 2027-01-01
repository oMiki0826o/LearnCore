import { unzip, Unzip, UnzipInflate, type UnzipFileInfo } from 'fflate';

// Validate the complete directory before allocating any output. fflate's
// one-shot unzip can truncate a longer DEFLATE stream to originalSize.
export async function streamArchive(
  data: Uint8Array,
  validate: (entry: UnzipFileInfo) => void,
  open: (entry: UnzipFileInfo) => (chunk: Uint8Array, offset: number) => void,
) {
  const entries = new Map<string, UnzipFileInfo>();
  await new Promise<void>((resolve, reject) => {
    unzip(
      data,
      {
        filter(entry) {
          validate(entry);
          if (entries.has(entry.name)) throw Error('ZIP 重複路徑：' + entry.name);
          entries.set(entry.name, entry);
          return false;
        },
      },
      (error) => (error ? reject(error) : resolve()),
    );
  });
  if (!entries.size) throw Error('ZIP 檔案不完整');
  let step = 4096;
  const stream = new Unzip((file) => {
    const entry = entries.get(file.name);
    if (
      !entry ||
      entry.compression !== file.compression ||
      (file.size !== undefined && file.size !== entry.size) ||
      (file.originalSize !== undefined && file.originalSize !== entry.originalSize)
    )
      throw Error('ZIP 檔案資訊不符：' + file.name);
    entries.delete(file.name);
    // Smaller feeds curb rolling-buffer growth for very compressible entries.
    // The output length check below still applies regardless of this hint.
    step = entry.originalSize > 128 * entry.size ? 256 : 4096;
    const write = open(entry);
    let offset = 0;
    file.ondata = (error, chunk, final) => {
      if (error) throw error;
      if (
        chunk.length > entry.originalSize - offset ||
        (final && offset + chunk.length !== entry.originalSize)
      )
        throw Error('ZIP 檔案大小不符：' + file.name);
      write(chunk, offset);
      offset += chunk.length;
      if (final) remaining--;
    };
    file.start();
  });
  stream.register(UnzipInflate);
  let remaining = entries.size;
  // Limit transient output even for highly compressible input. Yield between
  // batches so a large local import does not monopolize the UI thread.
  let lastYield = Date.now();
  for (let pos = 0; pos < data.length && remaining; ) {
    const end = Math.min(pos + step, data.length);
    stream.push(data.subarray(pos, end), end === data.length);
    pos = end;
    if (Date.now() - lastYield >= 16) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      lastYield = Date.now();
    }
  }
  if (remaining || entries.size) throw Error('ZIP 檔案不完整');
}

export async function readArchive(data: Uint8Array, validate: (entry: UnzipFileInfo) => void) {
  const files: Record<string, Uint8Array> = Object.create(null);
  await streamArchive(data, validate, (entry) => {
    const bytes = new Uint8Array(entry.originalSize);
    if (!entry.name.endsWith('/')) files[entry.name] = bytes;
    return (chunk, offset) => bytes.set(chunk, offset);
  });
  if (!Object.keys(files).length) throw Error('ZIP 檔案不完整');
  return files;
}
