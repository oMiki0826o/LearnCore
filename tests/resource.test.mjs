import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readResource } from '../dist/src/resource.js';

test('parallel text reads share work and completed reads do not pin stale data', async (t) => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => new Response(String(++calls)));
  const first = readResource('./question.json');
  const second = readResource('./question.json');
  assert.equal(first, second);
  assert.deepEqual(await Promise.all([first, second]), ['1', '1']);
  assert.equal(await readResource('./question.json'), '2');
});

test('text downloads cap retries and release failed entries for manual retry', async (t) => {
  let status = 503;
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response('test', { status }));
  await assert.rejects(readResource('./paper.json'), /503/);
  assert.equal(fetch.mock.callCount(), 2);
  status = 404;
  await assert.rejects(readResource('./paper.json'), /404/);
  assert.equal(fetch.mock.callCount(), 3);
  status = 200;
  assert.equal(await readResource('./paper.json'), 'test');
});

test('timeout aborts a stalled body, drops the pending request and permits another read', async (t) => {
  let expire;
  t.mock.method(globalThis, 'setTimeout', (callback, ms) => {
    assert.equal(ms, 15000);
    expire = callback;
    return 1;
  });
  t.mock.method(globalThis, 'clearTimeout', () => {});
  let started;
  const waiting = new Promise((resolve) => {
    started = resolve;
  });
  const fetch = t.mock.method(
    globalThis,
    'fetch',
    async (_url, { signal }) =>
      new Response(
        new ReadableStream({
          start(controller) {
            signal.addEventListener('abort', () => controller.error(signal.reason));
            started();
          },
        }),
      ),
  );
  const pending = readResource('./slow.json');
  await waiting;
  expire();
  await assert.rejects(pending, { name: 'AbortError' });
  assert.equal(fetch.mock.callCount(), 1);
  fetch.mock.mockImplementation(async () => new Response('ready'));
  assert.equal(await readResource('./slow.json'), 'ready');
});

test('one cancelled consumer does not abort the shared reader', async (t) => {
  let release;
  t.mock.method(
    globalThis,
    'fetch',
    async (_, options) =>
      new Promise((resolve, reject) => {
        release = () => resolve(new Response('done'));
        options.signal.addEventListener('abort', () => reject(options.signal.reason));
      }),
  );
  const first = new AbortController();
  const abandoned = readResource('./shared', first.signal);
  const kept = readResource('./shared');
  first.abort();
  await assert.rejects(abandoned, { name: 'AbortError' });
  release();
  assert.equal(await kept, 'done');
});
test('resource scheduler limits concurrent reads', async (t) => {
  let peak = 0,
    active = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    peak = Math.max(peak, ++active);
    await new Promise((resolve) => setImmediate(resolve));
    active--;
    return new Response('ok');
  });
  await Promise.all(Array.from({ length: 25 }, (_, i) => readResource('./batch/' + i)));
  assert.equal(peak, 6);
});
