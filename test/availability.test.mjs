import assert from 'node:assert/strict';
import test from 'node:test';
import { getVevoAvailability, getHomePage, getVideo, searchVideos } from '../src/lib/api/vevo.ts';

const restricted = () => ({
  me: { country: 'SG' },
  home: { itemsCount: 0 },
  catalog: { itemsCount: 0, items: [] },
  reference: { unavailable: true }
});

test('regional empty responses are detected with a small, unfiltered browser-side probe', async t => {
  const controller = new AbortController();
  let requests = 0;
  t.mock.method(globalThis, 'fetch', async (url, { body, headers, signal }) => {
    requests++;
    assert.equal(url, 'https://api.vevo.com/graphql');
    assert.equal(signal, controller.signal);
    assert.equal(headers['country-code'], undefined);
    const { query, variables } = JSON.parse(body);
    assert.match(query, /me \{ country \}/);
    assert.match(query, /videoSearch\(query: "", offset: 0, limit: 1, explicit: true\)/);
    assert.equal(variables.referenceId, 'GB1101300280');
    return Response.json({ data: restricted() });
  });
  assert.deepEqual(await getVevoAvailability(controller.signal), { status: 'restricted', country: 'SG' });
  assert.equal(requests, 1);
});

test('an empty homepage, empty popular list, or removed reference video alone cannot block a country', async t => {
  const examples = [
    { ...restricted(), home: { itemsCount: 27 } },
    { ...restricted(), catalog: { itemsCount: 576, items: [{ id: 'available' }] } },
    { ...restricted(), reference: { unavailable: false } }
  ];
  let data;
  t.mock.method(globalThis, 'fetch', async () => Response.json({ data }));
  for (data of examples) {
    assert.equal((await getVevoAvailability(new AbortController().signal)).status, 'available');
  }
});

test('missing, inconsistent, or unknown-country data stays inconclusive', async t => {
  const examples = [
    {},
    { ...restricted(), me: null },
    { ...restricted(), me: { country: 'ZZ' } },
    { ...restricted(), me: { country: 'unknown' } },
    { ...restricted(), home: null },
    { ...restricted(), catalog: { itemsCount: 0 } },
    { ...restricted(), catalog: { itemsCount: 0, items: [{ id: 'available' }] } },
    { ...restricted(), reference: null }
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
  data = { ...restricted(), me: { country: 'BR' }, home: { itemsCount: 27 } };
  assert.deepEqual(await getVevoAvailability(new AbortController().signal), { status: 'available', country: 'BR' });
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
