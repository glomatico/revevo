import assert from 'node:assert/strict';
import test from 'node:test';
import { getArtistMixStart, getHomePage, getPlaylistPage, getQueue, pageSize } from '../src/lib/api/vevo.ts';

test('the Popular playlist and playback queue use the same paginated empty search', async t => {
  const signal = new AbortController().signal;
  const total = pageSize + 2;
  t.mock.method(globalThis, 'fetch', async (_, request) => {
    const { query, variables } = JSON.parse(request.body);
    assert.match(query, /videoSearch\(/);
    assert.equal(variables.query, '');
    assert.equal(variables.explicit, false);
    assert.equal(request.signal, signal);
    const items = Array.from({ length: Math.min(pageSize, total - variables.offset) }, (_, i) => ({
      id: String(variables.offset + i), explicit: i === 1
    }));
    return Response.json({ data: { videoSearch: { itemsCount: total, items } } });
  });
  for (const offset of [0, pageSize]) {
    const { playlist, nextOffset } = await getPlaylistPage('popular', offset, false, signal);
    const queue = await getQueue('0', 'popular', offset, false, signal);
    const videos = playlist.items.map(item => item.video);
    assert.equal(playlist.title, 'Popular');
    assert.equal(playlist.itemsCount, total);
    assert.equal(queue.title, playlist.title);
    assert.deepEqual(queue.videos, videos);
    assert.equal(videos[0].id, String(offset));
    assert.ok(videos.every(video => !video.explicit));
    assert.equal(nextOffset, offset === 0 ? pageSize : null);
    assert.equal(queue.nextOffset, nextOffset);
  }
});

test('home keeps both shelf types and advances past empty or unsupported sections', async t => {
  const video = { id: 'video', explicit: false };
  const playlist = { id: 'playlist', title: 'Playlist' };
  const sections = [
    { type: 'playlist', items: [{ container: playlist }] },
    { type: 'video', items: [{ video: { id: 'explicit', explicit: true } }, { video }] },
    null, { type: 'other', items: [{ video }] }, { type: 'video', items: [] },
    { type: 'playlist', items: [{ container: null }] }
  ];
  const signal = new AbortController().signal;
  t.mock.method(globalThis, 'fetch', async (_, request) => {
    assert.equal(request.signal, signal);
    assert.deepEqual(JSON.parse(request.body).variables, { offset: 6, explicit: false });
    return Response.json({ data: { home: { itemsCount: 18, items: sections.map(container => ({ container })) } } });
  });
  const result = await getHomePage(6, false, signal);
  assert.deepEqual(result.sections.map(section => section.items), [[{ container: playlist }], [{ video }]]);
  assert.equal(result.nextOffset, 12);
});

test('playlist pagination uses the number of entries returned by Vevo, including missing videos', async t => {
  const items = Array.from({ length: pageSize }, (_, i) => ({ video: i ? { id: String(i) } : null }));
  t.mock.method(globalThis, 'fetch', async (_, request) => {
    const { id, offset } = JSON.parse(request.body).variables;
    return Response.json({ data: { container: { id, type: 'video', itemsCount: 100, items: offset ? [] : items } } });
  });
  const signal = new AbortController().signal;
  const first = await getPlaylistPage('playlist', 0, true, signal);
  assert.equal(first.playlist.items.length, pageSize - 1);
  assert.equal(first.nextOffset, pageSize);
  const last = await getPlaylistPage('playlist', first.nextOffset, true, signal);
  assert.equal(last.nextOffset, null);
});

test('an artist mix starts on its first eligible video and its ID opens a video playlist', async t => {
  const signal = new AbortController().signal;
  const blocked = [{ video: null }, { video: { id: 'offline', unavailable: true } }, { video: { id: 'explicit', explicit: true } }];
  const firstPage = Array.from({ length: pageSize }, (_, index) => blocked[index % blocked.length]);
  const playable = { video: { id: 'first' }, container: null };
  const offsets = [];
  t.mock.method(globalThis, 'fetch', async (_, request) => {
    const { query, variables } = JSON.parse(request.body);
    assert.equal(request.signal, signal);
    assert.equal(variables.explicit, false);
    const mix = { id: 'mix-id', type: 'playlist', title: 'Artist mix', itemsCount: pageSize + 1 };
    if (query.includes('continuousPlay')) {
      assert.match(query, /continuousPlay\(artistId: \$artistId\)/);
      assert.equal(variables.artistId, 'artist');
      offsets.push(variables.offset);
      return Response.json({ data: { mix: { ...mix, items: variables.offset ? [playable] : firstPage } } });
    }
    assert.equal(variables.id, mix.id);
    return Response.json({ data: { container: { ...mix, items: [playable] } } });
  });
  const start = await getArtistMixStart('artist', false, signal);
  assert.deepEqual(offsets, [0, pageSize]);
  assert.deepEqual(start, { playlistId: 'mix-id', videoId: 'first' });
  const { playlist } = await getPlaylistPage(start.playlistId, 0, false, signal);
  assert.equal(playlist.type, 'video');
  assert.deepEqual(playlist.items, [playable]);
});

test('leaving the artist page discards a late mix start', async t => {
  const controller = new AbortController();
  const response = Promise.withResolvers();
  t.mock.method(globalThis, 'fetch', () => response.promise);
  const start = getArtistMixStart('artist', true, controller.signal);
  controller.abort();
  response.resolve(Response.json({ data: { mix: { id: 'old-mix', items: [{ video: { id: 'old-video' } }] } } }));
  assert.equal(await start, null);
});
