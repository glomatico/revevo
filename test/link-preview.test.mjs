import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { linkPreviewResponse } from '../src/lib/server/link-preview.ts';

const shell = readFileSync(new URL('../src/app.html', import.meta.url), 'utf8')
  .replace('%sveltekit.head%', '<script type="module" src="/app.js"></script>');
const request = (path, options) => new Request(`https://revevo.example${path}`, options);
const artist = { id: 'hurts', name: 'Hurts', thumbnail: 'https://img.example/avatar.jpg' };
const collection = {
  id: 'collection', title: 'New Releases', description: 'The latest music videos.',
  thumbnail: 'https://img.example/partner_portrait.jpg?size=large&v=1', type: 'video', items: []
};

test('artist links include their name and avatar in crawler-readable profile cards', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
    const { query, variables } = JSON.parse(options.body);
    assert.equal(url, 'https://api.vevo.com/graphql');
    assert.deepEqual(variables, { id: 'beyoncé' });
    assert.match(query, /artist\(id: \$id\) \{ id name thumbnail \}/);
    assert.doesNotMatch(query, /youtubeChannel|videos|mp4/);
    return Response.json({ data: { artist: { ...artist, id: 'beyoncé', name: 'Beyoncé & JAY-Z' } } });
  });
  const response = await linkPreviewResponse(request('/artist/beyonc%C3%A9?title=spoofed'), shell);
  const html = await response.text();
  assert.equal(fetch.mock.callCount(), 1);
  assert.equal(response.status, 200);
  assert.match(html, /<title>Beyoncé &amp; JAY-Z · Revevo<\/title>/);
  assert.match(html, /property="og:type" content="profile"/);
  assert.match(html, /property="og:image" content="https:\/\/img.example\/avatar.jpg"/);
  assert.match(html, /name="twitter:image" content="https:\/\/img.example\/avatar.jpg"/);
  assert.match(html, /name="twitter:card" content="summary"/);
  assert.match(html, /Watch music videos by Beyoncé &amp; JAY-Z on Revevo/);
  assert.match(html, /rel="canonical" href="https:\/\/revevo.example\/artist\/beyonc%C3%A9"/);
  assert.match(html, /<script type="module" src="\/app.js"><\/script>/);
  assert.equal((html.match(/property="og:title"/g) ?? []).length, 1);
  assert.doesNotMatch(html, /spoofed|revevo-preview:|og:video|twitter:player/);
});

test('playlists, sections, and artist mixes use collection artwork and the correct canonical route', async t => {
  const cases = [
    { path: '/playlist/collection', data: collection, canonical: '/playlist/collection',
      image: 'https://img.example/partner_landscape.jpg?size=large&amp;v=1', description: 'The latest music videos.' },
    { path: '/playlist/section', data: { ...collection, title: 'Vevo Originals', type: 'playlist', description: ' ',
      thumbnail: null, items: [{ video: null, container: { id: 'child', thumbnail: 'https://img.example/child/partner_portrait.jpg' } }] },
      canonical: '/section/section', image: 'https://img.example/child/partner_landscape.jpg',
      description: 'Explore the Vevo Originals section on Revevo.' },
    { path: '/section/mix', data: { ...collection, title: 'Artist Mix', type: 'playlist', description: null,
      thumbnail: null, items: [{ container: null, video: { id: 'GB1101300280', thumbnail: 'https://img.example/video.jpg' } }] },
      canonical: '/playlist/mix', image: 'https://img.example/video.jpg', description: 'Watch the Artist Mix playlist on Revevo.' }
  ];
  let current;
  t.mock.method(globalThis, 'fetch', async (_, { body }) => {
    const { query, variables } = JSON.parse(body);
    assert.equal(variables.id, current.path.split('/').at(-1));
    assert.match(query, /items\(offset: 0, limit: 4, explicit: true\)/);
    assert.doesNotMatch(query, /mp4|hls|captions|youtubeChannel/);
    return Response.json({ data: { container: current.data } });
  });
  for (current of cases) {
    const response = await linkPreviewResponse(request(current.path), shell);
    const html = await response.text();
    assert.equal(response.status, 200);
    assert.match(response.headers.get('cache-control'), /s-maxage=3600/);
    assert.ok(html.includes(`property="og:title" content="${current.data.title}"`));
    assert.ok(html.includes(`property="og:image" content="${current.image}"`));
    assert.ok(html.includes(`property="og:description" content="${current.description}"`));
    assert.ok(html.includes(`rel="canonical" href="https://revevo.example${current.canonical}"`));
    assert.match(html, /name="twitter:card" content="summary_large_image"/);
    assert.doesNotMatch(html, /og:video|twitter:player/);
  }
});

test('Popular links use a small popular-catalog query and the first usable artwork', async t => {
  let items = [{ id: 'missing', thumbnail: null }, { id: 'available', thumbnail: 'https://img.example/popular.jpg' }];
  const fetch = t.mock.method(globalThis, 'fetch', async (_, { body }) => {
    const { query, variables } = JSON.parse(body);
    assert.deepEqual(variables, {});
    assert.match(query, /videoSearch\(query: "", offset: 0, limit: 4, explicit: true\)/);
    assert.doesNotMatch(query, /container\(|mp4|hls/);
    return Response.json({ data: { videoSearch: { items } } });
  });
  const html = await (await linkPreviewResponse(request('/playlist/popular'), shell)).text();
  assert.match(html, /property="og:title" content="Popular"/);
  assert.match(html, /property="og:image" content="https:\/\/img.example\/popular.jpg"/);
  assert.match(html, /Discover popular music videos on Revevo/);
  assert.equal(fetch.mock.callCount(), 1);
  items = [];
  const empty = await linkPreviewResponse(request('/playlist/popular'), shell);
  assert.equal(empty.status, 200);
  assert.match(await empty.text(), /defaultbackstageassets\/vevo.png/);
});

test('missing or unsafe artwork falls back without injecting catalog markup', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ data: { artist: {
    ...artist, name: '</title><script>alert("x")</script> $&', thumbnail: 'javascript:alert(1)'
  } } }));
  const profile = await (await linkPreviewResponse(request('/artist/hurts'), shell)).text();
  assert.match(profile, /&lt;\/title&gt;&lt;script&gt;alert\(&quot;x&quot;\)&lt;\/script&gt; \$&amp;/);
  assert.match(profile, /defaultbackstageassets\/vevo.png/);
  assert.doesNotMatch(profile, /javascript:|<script>alert/);
  t.mock.method(globalThis, 'fetch', async () => Response.json({ data: { container: {
    ...collection, thumbnail: 'data:image/svg+xml,unsafe', description: 'A & "B" <C> $&',
    items: [{ video: { id: 'valid', thumbnail: 'https://img.example/fallback.jpg' }, container: null }]
  } } }));
  const playlist = await (await linkPreviewResponse(request('/playlist/collection'), shell)).text();
  assert.match(playlist, /property="og:image" content="https:\/\/img.example\/fallback.jpg"/);
  assert.match(playlist, /A &amp; &quot;B&quot; &lt;C&gt; \$&amp;/);
  assert.doesNotMatch(playlist, /data:image|revevo-preview:/);
});

test('search previews describe the query and selected tab without fetching a catalog', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', () => { throw new Error('Unexpected request'); });
  const query = 'Beyoncé / "live" & <rare>';
  const path = `/search/${encodeURIComponent(query)}`;
  for (const tab of ['artists', 'playlists', 'videos', 'invalid']) {
    const html = await (await linkPreviewResponse(request(`${path}?t=${tab}&title=spoofed`), shell)).text();
    const kind = tab === 'artists' || tab === 'playlists' ? tab : 'music videos';
    const canonical = `${path}${kind === 'music videos' ? '' : `?t=${tab}`}`;
    assert.ok(html.includes(`rel="canonical" href="https://revevo.example${canonical}"`));
    assert.match(html, /Search results for “Beyoncé \/ &quot;live&quot; &amp; &lt;rare&gt;”/);
    assert.ok(html.includes(`Search ${kind} for`));
    assert.match(html, /name="twitter:card" content="summary"/);
    assert.doesNotMatch(html, /spoofed|<rare>|og:video/);
  }
  assert.equal(fetch.mock.callCount(), 0);
});

test('direct embed links share the video card and canonical watch URL', async t => {
  t.mock.method(globalThis, 'fetch', async (_, { body }) => {
    assert.deepEqual(JSON.parse(body).variables, { id: 'GB1101300280' });
    return Response.json({ data: { video: {
      id: 'GB1101300280', title: 'Somebody to Die For', thumbnail: artist.thumbnail, artists: [{ artist }],
      duration: 230000, unavailable: false, mp4: [{ quality: 'high', url: 'https://cdn.example/video.mp4' }]
    } } });
  });
  const html = await (await linkPreviewResponse(request('/embed/gb1101300280'), shell)).text();
  assert.match(html, /property="og:title" content="Hurts — Somebody to Die For"/);
  assert.match(html, /rel="canonical" href="https:\/\/revevo.example\/video\/GB1101300280"/);
  assert.match(html, /name="twitter:player" content="https:\/\/revevo.example\/embed\/GB1101300280"/);
  assert.match(html, /<script type="module" src="\/app.js"><\/script>/);
});

test('rewritten artist and collection URLs support HEAD with the same cache headers', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ data: { artist, container: collection } }));
  for (const path of ['/api/artist/hurts/', '/api/playlist/collection', '/api/section/collection', '/api/search/hurts?t=artists']) {
    const response = await linkPreviewResponse(request(path, { method: 'HEAD' }), shell);
    assert.equal(response.status, 200);
    assert.equal(await response.text(), '');
    assert.match(response.headers.get('cache-control'), /s-maxage=3600/);
    assert.match(response.headers.get('content-type'), /^text\/html/);
  }
});

test('invalid paths and unsupported methods do not trigger metadata requests', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', () => { throw new Error('Unexpected request'); });
  for (const path of ['/artist/%', '/artist/a%2Fb', '/section/%5Cescape', '/artist/%00',
    '/search/%0A', '/api/unknown/foo', '/playlist/%20', '/artist/', `/artist/${'a'.repeat(513)}`]) {
    const response = await linkPreviewResponse(request(path), shell);
    assert.equal(response.status, 404, path);
    assert.equal(response.headers.get('cache-control'), 'no-store');
  }
  const response = await linkPreviewResponse(request('/artist/hurts', { method: 'POST' }), shell);
  assert.equal(response.status, 405);
  assert.equal(response.headers.get('allow'), 'GET, HEAD');
  assert.equal(fetch.mock.callCount(), 0);
});

test('missing entities and upstream failures preserve the SPA without caching generic previews', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ data: { artist: null, container: null } }));
  for (const path of ['/artist/missing', '/playlist/missing', '/section/missing']) {
    const response = await linkPreviewResponse(request(path), shell);
    assert.equal(response.status, 404);
    assert.equal(await response.text(), shell);
    assert.equal(response.headers.get('cache-control'), 'no-store');
  }
  t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 503 }));
  const response = await linkPreviewResponse(request('/artist/hurts'), shell);
  assert.equal(response.status, 200);
  assert.equal(await response.text(), shell);
  assert.equal(response.headers.get('cache-control'), 'no-store');
});

test('late metadata after cancellation cannot produce a cached card', async t => {
  const controller = new AbortController();
  const pendingFetch = Promise.withResolvers();
  t.mock.method(globalThis, 'fetch', () => pendingFetch.promise);
  const pending = linkPreviewResponse(request('/artist/hurts', { signal: controller.signal }), shell);
  controller.abort();
  pendingFetch.resolve(Response.json({ data: { artist } }));
  const response = await pending;
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(await response.text(), shell);
});

test('all shared content routes reach the metadata function before the SPA fallback', () => {
  const { rewrites } = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  const fallback = rewrites.findIndex(rewrite => rewrite.destination === '/index.html');
  for (const kind of ['video', 'artist', 'playlist', 'section', 'embed', 'search']) {
    const index = rewrites.findIndex(rewrite => rewrite.source === `/${kind}/:id`);
    assert.ok(index >= 0 && index < fallback, `${kind} rewrite must precede the SPA fallback`);
    assert.equal(rewrites[index].destination, `/api/${kind}/:id`);
  }
  assert.ok(existsSync(new URL('../api/[kind]/[id].ts', import.meta.url)));
});
