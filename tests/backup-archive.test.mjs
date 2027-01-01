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

test('backup text handles split UTF-8 and rejects unfinished characters in both formats', async () => {
  const prefix = ' '.repeat(4096 - 30 - 'LearnCore.json'.length - 1);
  const text = prefix + '學測';
  const bytes = strToU8(text);
  const truncated = bytes.subarray(0, bytes.length - 1);
  for (const wrap of [
    (data) => data,
    (data) => zipSync({ 'LearnCore.json': data }, { level: 0 }),
  ]) {
    assert.equal(await backupText(new Blob([wrap(bytes)])), text);
    await assert.rejects(backupText(new Blob([wrap(truncated)])), /編碼錯誤/);
  }
});

test('adaptive decompression preserves boundaries when ZIP entries switch ratios', async () => {
  const { readArchive } = await import('../dist/src/archive.js');
  const first = strToU8('測試'.repeat(1000000));
  const last = strToU8('second file'.repeat(1000));
  const zip = zipSync({ first, last: [last, { level: 0 }] });
  const files = await readArchive(zip, () => {});
  assert.deepEqual(files.first, first);
  assert.deepEqual(files.last, last);
});
