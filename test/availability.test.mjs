import assert from 'node:assert/strict';
import test from 'node:test';
import { getVevoAvailability, getHomePage, getVideo, searchVideos } from '../src/lib/api/vevo.ts';

const restricted = () => ({ catalog: { itemsCount: 0 } });

test('a single unfiltered catalog count detects a regional empty response', async t => {
  const controller = new AbortController();
  let requests = 0;
  t.mock.method(globalThis, 'fetch', async (url, { body, headers, signal }) => {
    requests++;
    assert.equal(url, 'https://api.vevo.com/graphql');
    assert.equal(signal, controller.signal);
    assert.equal(headers['country-code'], undefined);
    const { query } = JSON.parse(body);
    assert.match(query, /videoSearch\(query: "", offset: 0, limit: 1, explicit: true\)/);
    assert.doesNotMatch(query, /\b(me|home|video|reference|items)\s*[({]/);
    return Response.json({ data: restricted() });
  });
  assert.deepEqual(await getVevoAvailability(controller.signal), { status: 'restricted' });
  assert.equal(requests, 1);
});

test('any positive catalog count makes the app available', async t => {
  const examples = [
    { catalog: { itemsCount: 1 } },
    { catalog: { itemsCount: 576 } }
  ];
  let data;
  t.mock.method(globalThis, 'fetch', async () => Response.json({ data }));
  for (data of examples) {
    assert.equal((await getVevoAvailability(new AbortController().signal)).status, 'available');
  }
});

test('missing or invalid catalog counts stay inconclusive', async t => {
  const examples = [
    {},
    { catalog: null },
    { catalog: {} },
    ...[null, '0', false, -1, 0.5].map(itemsCount => ({ catalog: { itemsCount } }))
  ];
  let data;
  t.mock.method(globalThis, 'fetch', async () => Response.json({ data }));
  for (data of examples) {
    assert.equal((await getVevoAvailability(new AbortController().signal)).status, 'unknown');
  }
});

test('network, HTTP, malformed, and GraphQL failures do not become country restrictions', async t => {
  const failures = [
    () => { throw new TypeError('Failed to fetch'); },
    () => new Response('', { status: 403 }),
    () => new Response('', { status: 503 }),
    () => new Response(''),
    () => Response.json({ errors: [{ message: 'Unavailable' }] })
  ];
  let response;
  t.mock.method(globalThis, 'fetch', async () => response());
  for (response of failures) {
    await assert.rejects(getVevoAvailability(new AbortController().signal));
  }
});

test('availability can recover after a network change without a persistent country cache', async t => {
  let data = restricted();
  t.mock.method(globalThis, 'fetch', async () => Response.json({ data }));
  assert.equal((await getVevoAvailability(new AbortController().signal)).status, 'restricted');
  data = { catalog: { itemsCount: 576 } };
  assert.deepEqual(await getVevoAvailability(new AbortController().signal), { status: 'available' });
});

test('ordinary empty search results and unavailable videos retain their existing behavior', async t => {
  t.mock.method(globalThis, 'fetch', async (_, { body }) => {
    const { query } = JSON.parse(body);
    if (query.includes('videoSearch(')) return Response.json({ data: { videoSearch: { itemsCount: 0, items: [] } } });
    if (query.includes('home {')) return Response.json({ data: { home: { itemsCount: 0, items: [] } } });
    return Response.json({ data: { video: { id: 'unavailable', unavailable: true } } });
  });
  const signal = new AbortController().signal;
  assert.deepEqual((await searchVideos('no matches', 0, false, signal)).videos, []);
  assert.deepEqual((await getHomePage(0, false, signal)).sections, []);
  assert.equal((await getVideo('unavailable', signal)).unavailable, true);
});

test('availability requests forward cancellation instead of interpreting it as a regional block', async t => {
  const controller = new AbortController();
  t.mock.method(globalThis, 'fetch', (_, { signal }) => new Promise((_, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true });
  }));
  const pending = getVevoAvailability(controller.signal);
  controller.abort();
  await assert.rejects(pending, { name: 'AbortError' });
});
