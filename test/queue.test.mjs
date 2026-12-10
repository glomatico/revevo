import assert from 'node:assert/strict';
import test from 'node:test';
import { get } from 'svelte/store';
import { createVideoPages } from '../src/lib/api/video-pages.ts';
import { createPlayQueue } from '../src/lib/play-queue.ts';
import { mp4QualitySources, streamUrls } from '../src/lib/playback.ts';

test('a response arriving after cancellation cannot publish stale videos', async () => {
  const controller = new AbortController();
  const response = Promise.withResolvers();
  const pages = createVideoPages(() => response.promise, controller.signal);
  const pending = pages.load();
  controller.abort();
  response.resolve({ videos: [{ id: 'old' }], nextOffset: null });
  await pending;
  assert.deepEqual(get(pages).videos, []);
});

test('retry uses the same offset after an error', async () => {
  const offsets = [];
  const pages = createVideoPages(async offset => {
    offsets.push(offset);
    if (offsets.length === 1) throw new Error('Offline');
    return { videos: [], nextOffset: null };
  }, new AbortController().signal);
  await pages.load();
  assert.equal(get(pages).error, 'Offline');
  await pages.load();
  await pages.load();
  assert.deepEqual(offsets, [0, 0]);
  assert.equal(get(pages).complete, true);
});

test('Next at a page boundary waits for the same request as Load more', async t => {
  const pending = Promise.withResolvers();
  const offsets = [];
  const response = ids => Response.json({ data: { queue: {
    title: 'Queue', items: ids.map(id => ({ video: { id } }))
  } } });
  t.mock.method(globalThis, 'fetch', async (_url, { body }) => {
    const { offset } = JSON.parse(body).variables;
    offsets.push(offset);
    return offset ? pending.promise : response(Array.from({ length: 24 }, (_, i) => String(i)));
  });
  const queue = createPlayQueue(true);
  const pages = queue.open('0', null);
  await pages.load();
  const paging = pages.load();
  const next = queue.next('23');
  pending.resolve(response(['24']));
  await paging;
  assert.equal((await next).id, '24');
  assert.equal(queue.open('24', null), pages);
  assert.equal(await queue.next('24'), undefined);
  assert.deepEqual(offsets, [0, 24]);
  queue.dispose();
});

test('a playlist deep link finds its position across pages and resumes from a failed offset', async t => {
  const offsets = [];
  t.mock.method(globalThis, 'fetch', async (_, { body }) => {
    const { offset } = JSON.parse(body).variables;
    offsets.push(offset);
    if (offset === 24 && offsets.length === 2) throw new Error('Offline');
    const items = Array.from({ length: 24 }, (_, i) => ({ video: { id: String(offset + i) } }));
    return Response.json({ data: { queue: { title: 'Playlist', itemsCount: 100, items } } });
  });
  const queue = createPlayQueue(true);
  const pages = queue.open('51', 'playlist');
  await pages.load();
  assert.equal(get(pages).error, 'Offline');
  await pages.load();
  const { videos, firstPage, complete } = get(pages);
  assert.equal(videos.findIndex(video => video.id === '51') + 1, 52);
  assert.equal(firstPage.itemsCount, 100);
  assert.equal(complete, false);
  assert.deepEqual(offsets, [0, 24, 24, 48]);
  assert.equal((await queue.next('51')).id, '52');
  queue.dispose();
});

test('playback falls back to the other format and keeps unfamiliar MP4 qualities usable', () => {
  const mp4 = [{ quality: 'mobile', url: 'mobile.mp4' }, { quality: 'high', url: 'high.mp4' }];
  assert.deepEqual(streamUrls({ hls: 'video.m3u8', mp4 }, 'mp4'), ['high.mp4', 'video.m3u8']);
  assert.deepEqual(streamUrls({ hls: null, mp4: mp4.slice(0, 1) }, 'hls'), ['mobile.mp4']);
  assert.deepEqual(streamUrls({ hls: 'video.m3u8', mp4: [] }, 'mp4'), ['video.m3u8']);
});

test('MP4 quality selection keeps every usable stream, even without dimensions', () => {
  const preferred = 'https://example.com/video_1280x720_h264.mp4?token=token';
  const mp4 = [
    { quality: 'mobile', url: 'https://example.com/mobile.mp4' },
    { quality: 'high', url: preferred },
    { quality: 'empty', url: '' }
  ];
  assert.deepEqual(mp4QualitySources({ mp4 }, preferred), [
    { id: 'high', src: preferred, type: 'video/mp4', width: 1280, height: 720 },
    { id: 'mobile', src: mp4[0].url, type: 'video/mp4', width: 0, height: 0 }
  ]);
});
