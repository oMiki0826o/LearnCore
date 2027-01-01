import { test } from 'node:test';
import assert from 'node:assert/strict';
import { zipSync, strToU8 } from 'fflate';
import { backupText, maxBytes } from '../dist/src/backup-archive.js';

test('plain and compressed backup inputs preserve identical UTF-8 JSON', async () => {
  const text = JSON.stringify({ body: '收藏筆記：測試' });
  assert.equal(await backupText(new Blob([text])), text);
  for (const level of [0, 6]) {
    const zipped = zipSync({ 'LearnCore.json': strToU8(text) }, { level });
    assert.equal(await backupText(new Blob([zipped])), text);
  }
});

test('backup reader rejects extra entries, unsupported paths and corrupt files', async () => {
  const data = strToU8('{}');
  for (const files of [
    {},
    { '../LearnCore.json': data },
    { 'LearnCore.json': data, extra: data },
    { 'LearnCore.json': new Uint8Array([255]) },
  ]) {
    await assert.rejects(backupText(new Blob([zipSync(files)])));
  }
  await assert.rejects(backupText(new Blob(['PK!'])));
});

test('oversized uncompressed backup metadata is rejected before decompression', async () => {
  const zip = zipSync({ 'LearnCore.json': strToU8('{}') }, { level: 0 });
  const view = new DataView(zip.buffer, zip.byteOffset, zip.length);
  const central = view.getUint32(zip.length - 6, true);
  view.setUint32(central + 24, maxBytes + 1, true);
  await assert.rejects(backupText(new Blob([zip])), /192 MiB/);
});

test('compressed backups cannot silently truncate output to a declared prefix', async () => {
  const zip = zipSync({ 'LearnCore.json': strToU8('{}' + ' '.repeat(32768)) });
  const view = new DataView(zip.buffer, zip.byteOffset, zip.length);
  const central = view.getUint32(zip.length - 6, true);
  view.setUint32(22, 2, true);
  view.setUint32(central + 24, 2, true);
  await assert.rejects(backupText(new Blob([zip])));
});

test('streamed backup preserves UTF-8 across multiple compressed chunks', async () => {
  const text = JSON.stringify(Array.from({ length: 24000 }, (_, i) => '練習' + i));
  const zip = zipSync({ 'LearnCore.json': strToU8(text) });
  assert.ok(zip.length > 8192);
  assert.equal(await backupText(new Blob([zip])), text);
});
