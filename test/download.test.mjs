import assert from 'node:assert/strict';
import test from 'node:test';
import { get } from 'svelte/store';
import { downloadMp4 } from '../src/lib/download.ts';
import { createDownloadQueue } from '../src/lib/download-queue.ts';

test('cancelling while the MP4 is arriving does not start a file save', async t => {
  const body = Promise.withResolvers();
  const controller = new AbortController();
  t.mock.method(globalThis, 'fetch', async (_url, { signal }) => {
    assert.equal(signal, controller.signal);
    return { ok: true, blob: () => body.promise };
  });
  const createUrl = t.mock.method(URL, 'createObjectURL');
  const pending = downloadMp4('https://example.com/video.mp4', 'Video', controller.signal);
  controller.abort();
  body.resolve(new Blob(['video']));
  await assert.rejects(pending, { name: 'AbortError' });
  assert.equal(createUrl.mock.callCount(), 0);
});

test('an HTTP error or empty MP4 is reported without saving a file', async t => {
  const responses = [new Response(null, { status: 404 }), new Response('')];
  t.mock.method(globalThis, 'fetch', async () => responses.shift());
  const download = () => downloadMp4('https://example.com/video.mp4', 'Video', new AbortController().signal);
  await assert.rejects(download, /HTTP 404/);
  await assert.rejects(download, /empty file/);
});

test('MP4 progress counts received bytes with and without a content length', async t => {
  let length;
  t.mock.method(globalThis, 'fetch', async () => new Response(new Uint8Array([1, 2, 3]), {
    headers: length ? { 'content-length': String(length) } : {}
  }));
  for (length of [3, 0]) {
    const controller = new AbortController();
    const updates = [];
    const pending = downloadMp4('video.mp4', 'Video', controller.signal, (received, total) => {
      updates.push([received, total]);
      if (received === 3) controller.abort();
    });
    await assert.rejects(pending, { name: 'AbortError' });
    assert.deepEqual(updates, [[0, length], [3, length]]);
  }
});

test('retry, cancel and clear ignore late progress and preserve first-use visibility', async () => {
  const attempts = [];
  const queue = createDownloadQueue(({ url }, signal, progress) => {
    const pending = Promise.withResolvers();
    attempts.push({ url, signal, progress, ...pending });
    return pending.promise;
  });
  queue.add({ method: 'mp4', url: 'first.mp4', title: 'First' });
  queue.add({ method: 'mp4', url: 'second.mp4', title: 'Second' });
  const [first, second] = get(queue);
  attempts[0].progress(20, 100);
  assert.equal(get(queue)[0].received, 20);
  assert.equal(second.status, 'queued');
  queue.cancel(first.id);
  queue.retry(first.id);
  assert.equal(attempts[0].signal.aborted, true);
  attempts[0].progress(95, 100);
  attempts[0].resolve();
  await attempts[0].promise;
  assert.equal(get(queue)[0].received, 0);
  assert.equal(attempts[1].url, 'first.mp4');
  attempts[1].reject(new Error('Offline'));
  await attempts[1].promise.catch(() => {});
  assert.equal(get(queue)[0].error, 'Offline');
  assert.equal(get(queue)[1].status, 'downloading');
  queue.retry(first.id);
  attempts[2].resolve();
  await attempts[2].promise;
  assert.equal(get(queue)[1].status, 'completed');
  queue.clear();
  assert.equal(attempts[3].signal.aborted, true);
  attempts[3].resolve();
  await attempts[3].promise;
  assert.deepEqual(get(queue), []);
  assert.equal(get(queue.visible), true);
});
