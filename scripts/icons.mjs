import { deflateSync } from 'node:zlib';
import { writeFileSync, copyFileSync } from 'node:fs';
const crc32 = (b) => {
  let c = 0xffffffff;
  for (const x of b) {
    c ^= x;
    for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (name, data) => {
  const type = Buffer.from(name),
    length = Buffer.alloc(4),
    crc = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  crc.writeUInt32BE(crc32(Buffer.concat([type, data])));
  return Buffer.concat([length, type, data, crc]);
};
const lines = [
  [36, 51, 36, 129],
  [36, 51, 65, 49],
  [65, 49, 96, 62],
  [96, 62, 126, 49],
  [126, 49, 156, 51],
  [156, 51, 156, 129],
  [36, 129, 65, 127],
  [65, 127, 96, 142],
  [96, 142, 126, 127],
  [126, 127, 156, 129],
  [96, 62, 96, 142],
  [111, 92, 123, 104],
  [123, 104, 142, 80],
];
function distance(x, y, [a, b, c, d]) {
  const dx = c - a,
    dy = d - b,
    t = Math.min(1, Math.max(0, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - a - t * dx, y - b - t * dy);
}
for (const size of [180, 192, 512]) {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const xx = ((x + 0.5) * 192) / size,
        yy = ((y + 0.5) * 192) / size;
      const d = Math.min(...lines.map((l) => distance(xx, yy, l)));
      const a = Math.max(0, Math.min(1, ((5 - d) * size) / 192 + 0.5));
      const k = y * (size * 3 + 1) + 1 + x * 3;
      for (let j = 0; j < 3; j++)
        raw[k + j] = Math.round([78, 112, 136][j] * (1 - a) + [242, 241, 237][j] * a);
    }
  const h = Buffer.alloc(13);
  h.writeUInt32BE(size);
  h.writeUInt32BE(size, 4);
  h[8] = 8;
  h[9] = 2;
  writeFileSync(
    'dist/icon-' + size + '.png',
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk('IHDR', h),
      chunk('IDAT', deflateSync(raw)),
      chunk('IEND', Buffer.alloc(0)),
    ]),
  );
}

copyFileSync('dist/icon-180.png', 'dist/apple-touch-icon.png');
copyFileSync('dist/icon-180.png', 'dist/apple-touch-icon-v2.png');
