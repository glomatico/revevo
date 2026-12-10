import assert from 'node:assert/strict';
import test from 'node:test';
import { downloadMp4 } from '../src/lib/download.ts';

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
