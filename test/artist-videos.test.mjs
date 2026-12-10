import assert from 'node:assert/strict';
import test from 'node:test';
import { get } from 'svelte/store';
import { createArtistVideos, sortArtistVideos } from '../src/lib/artist-videos.ts';
import { pageSize } from '../src/lib/api/vevo.ts';

const count = pageSize * 6 + 2;
function response(offset) {
  const items = Array.from({ length: Math.min(pageSize, count - offset) }, (_, i) => ({ id: offset + i }));
  return Response.json({ data: { artist: { name: 'Artist', videos: { itemsCount: count, items } } } });
}

test('artist metadata and channel share the first request, and pagination retains the channel', async t => {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (_, { body }) => {
    const { query, variables } = JSON.parse(body);
    requests.push(variables);
    assert.match(query, /artist\(id: \$id\)/);
    assert.match(query, /youtubeChannel\(name: \$channelName\) @include\(if: \$includeChannel\)/);
    assert.equal(variables.channelName, 'theweekndVEVO');
    const result = await response(variables.offset).json();
    if (variables.includeChannel) result.data.youtubeChannel = { id: 'verified-channel' };
    return Response.json(result);
  });
  const pages = createArtistVideos('the-weeknd', true, new AbortController().signal);
  await pages.load();
  assert.equal(requests.length, 1);
  assert.equal(requests[0].includeChannel, true);
  assert.equal(get(pages).firstPage.artist.youtubeChannelId, 'verified-channel');
  await pages.load();
  assert.equal(requests.length, 2);
  assert.equal(requests[1].includeChannel, false);
  assert.equal(get(pages).firstPage.artist.youtubeChannelId, 'verified-channel');
});

test('optional channel errors preserve artist data, while artist errors still allow retry', async t => {
  let errorPath = ['youtubeChannel'];
  t.mock.method(globalThis, 'fetch', async () => {
    const result = await response(0).json();
    result.data.youtubeChannel = null;
    return Response.json({ ...result, errors: [{ message: 'Unavailable', path: errorPath }] });
  });
  const pages = createArtistVideos('artist', true, new AbortController().signal);
  await pages.load();
  assert.equal(get(pages).error, '');
  assert.equal(get(pages).videos.length, pageSize);
  assert.equal(get(pages).firstPage.artist.youtubeChannelId, null);

  errorPath = ['artist', 'videos'];
  const failed = createArtistVideos('artist', true, new AbortController().signal);
  await failed.load();
  assert.equal(get(failed).error, 'Unavailable');
  assert.equal(get(failed).firstPage, undefined);
  errorPath = ['youtubeChannel'];
  await failed.load();
  assert.equal(get(failed).error, '');
  assert.equal(get(failed).videos.length, pageSize);
});

test('leaving an artist discards late initial metadata and channel information', async t => {
  const pending = Promise.withResolvers();
  const controller = new AbortController();
  t.mock.method(globalThis, 'fetch', (_, { signal }) => {
    assert.equal(signal, controller.signal);
    return pending.promise;
  });
  const pages = createArtistVideos('artist', true, controller.signal);
  const load = pages.load();
  controller.abort();
  const result = await response(0).json();
  result.data.youtubeChannel = { id: 'old-channel' };
  pending.resolve(Response.json(result));
  await load;
  assert.equal(get(pages).firstPage, undefined);
  assert.deepEqual(get(pages).videos, []);
});

test('artist sorting shares scroll requests, bounds parallel loads and retries only failed pages', async t => {
  const requests = [];
  const pending = new Map();
  t.mock.method(globalThis, 'fetch', async (_, { body }) => {
    const { offset } = JSON.parse(body).variables;
    requests.push(offset);
    if (offset === 0) return response(0);
    const deferred = Promise.withResolvers();
    pending.set(offset, deferred);
    return deferred.promise;
  });
  const pages = createArtistVideos('artist', true, new AbortController().signal);
  await pages.load();
  const scrolling = pages.load();
  pages.setLoadAll(true);
  pending.get(24).resolve(response(24));
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(requests, [0, 24, 48, 72, 96, 120]);
  for (const offset of [120, 96, 48]) pending.get(offset).resolve(response(offset));
  pending.get(72).reject(new Error('Offline'));
  await scrolling;
  assert.equal(get(pages).videos.length, 48);
  assert.equal(get(pages).error, 'Offline');
  const retry = pages.load();
  pending.get(72).resolve(response(72));
  await new Promise(resolve => setImmediate(resolve));
  pending.get(144).resolve(response(144));
  await retry;
  assert.deepEqual(requests, [0, 24, 48, 72, 96, 120, 72, 144]);
  assert.deepEqual(get(pages).videos.map(video => video.id), Array.from({ length: count }, (_, i) => i));
  assert.equal(get(pages).complete, true);
});

test('leaving an artist discards an outstanding sort batch', async t => {
  const gate = Promise.withResolvers();
  const controller = new AbortController();
  t.mock.method(globalThis, 'fetch', async (_, { body, signal }) => {
    assert.equal(signal, controller.signal);
    const { offset } = JSON.parse(body).variables;
    if (offset) await gate.promise;
    return response(offset);
  });
  const pages = createArtistVideos('artist', true, controller.signal);
  await pages.load();
  pages.setLoadAll(true);
  const pending = pages.load();
  controller.abort();
  gate.resolve();
  await pending;
  assert.equal(get(pages).videos.length, pageSize);
});

test('views, release date and title sort independently of the original order', () => {
  const videos = [
    { title: 'Z', created: '2025-01-01', viewCounts: { total: 3 } },
    { title: 'A', created: null, viewCounts: { total: 42 } },
    { title: 'B', created: '2026-01-01', viewCounts: null }
  ];
  const titles = sort => sortArtistVideos(videos, sort).map(video => video.title).join('');
  assert.equal(titles('views'), 'AZB');
  assert.equal(titles('date'), 'BZA');
  assert.equal(titles('a-z'), 'ABZ');
  assert.equal(titles('original'), 'ZAB');
});
