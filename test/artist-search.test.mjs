import assert from 'node:assert/strict';
import test from 'node:test';
import { get } from 'svelte/store';
import { createPages } from '../src/lib/api/pages.ts';
import { pageSize, searchArtists } from '../src/lib/api/vevo.ts';

test('artist search pages by offset and preserves the search term and explicit filter', async t => {
  const signal = new AbortController().signal;
  const offsets = [];
  t.mock.method(globalThis, 'fetch', async (_, request) => {
    const { variables } = JSON.parse(request.body);
    assert.equal(request.signal, signal);
    assert.equal(variables.query, 'ABBA');
    assert.equal(variables.explicit, false);
    offsets.push(variables.offset);
    const length = variables.offset === 0 ? pageSize : 2;
    const items = Array.from({ length }, (_, i) => ({ id: `artist-${variables.offset + i}`, name: 'Artist', thumbnail: null }));
    return Response.json({ data: { artistSearch: { itemsCount: pageSize + 2, items } } });
  });
  const pages = createPages((offset, signal) => searchArtists('ABBA', offset, false, signal), signal, page => page.items);
  await pages.load();
  await Promise.all([pages.load(), pages.load()]);
  await pages.load();
  assert.deepEqual(offsets, [0, pageSize]);
  assert.equal(get(pages).items.at(-1).id, `artist-${pageSize + 1}`);
  assert.equal(get(pages).complete, true);
});
