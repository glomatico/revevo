import assert from 'node:assert/strict';
import test from 'node:test';
import { getHomePage, getPlaylistPage, pageSize } from '../src/lib/api/vevo.ts';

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
