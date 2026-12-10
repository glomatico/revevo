import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { linkPreviewResponse as videoPreviewResponse } from '../src/lib/server/link-preview.ts';

const shell = readFileSync(new URL('../src/app.html', import.meta.url), 'utf8')
  .replace('%sveltekit.head%', '<script type="module" src="/app.js"></script>');
const id = 'GB1101300280';
const video = {
  id, title: 'Somebody to Die For', duration: 230144, unavailable: false, mp4: null,
  thumbnail: 'https://img.vevo.com/thumbnail.jpg?width=1200&height=675',
  artists: [{ artist: { name: 'Hurts' } }]
};
const request = (path = `/video/${id}`, options) => new Request(`https://revevo.example${path}`, options);

test('video URLs return crawler-readable metadata and preserve the SPA shell', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const body = JSON.parse(options.body);
    calls.push(body);
    assert.equal(url, 'https://api.vevo.com/graphql');
    assert.deepEqual(body.variables, { id });
    assert.ok(options.signal instanceof AbortSignal);
    assert.doesNotMatch(body.query, /\bhls\b|\bdash\b/);
    assert.match(body.query, /mp4\s*\{\s*quality url\s*\}/);
    return Response.json({ data: { video } });
  });
  const response = await videoPreviewResponse(request(`/video/${id.toLowerCase()}?p=playlist&title=spoofed`), shell);
  const html = await response.text();
  assert.equal(calls.length, 1);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^text\/html/);
  assert.match(response.headers.get('cache-control'), /s-maxage=3600/);
  assert.match(html, /<title>Hurts — Somebody to Die For · Revevo<\/title>/);
  assert.match(html, /property="og:url" content="https:\/\/revevo.example\/video\/GB1101300280"/);
  assert.match(html, /property="og:image" content="https:\/\/img.vevo.com\/thumbnail.jpg\?width=1200&amp;height=675"/);
  assert.match(html, /name="twitter:card" content="summary_large_image"/);
  assert.match(html, /property="video:duration" content="230"/);
  assert.match(html, /<script type="module" src="\/app.js"><\/script>/);
  assert.equal((html.match(/property="og:title"/g) ?? []).length, 1);
  assert.doesNotMatch(html, /spoofed|og:title" content="Revevo"|revevo-preview:/);
});

test('available MP4s advertise native video and iframe player cards; missing streams keep image cards', async t => {
  const mp4 = [
    { quality: 'low', url: 'https://cdn.example/video_640x360_low.mp4' },
    { quality: 'high', url: 'https://cdn.example/video_1920x1080_high.mp4' }
  ];
  for (const unavailable of [false, true]) {
    t.mock.method(globalThis, 'fetch', async () => Response.json({ data: { video: { ...video, mp4, unavailable } } }));
    const html = await (await videoPreviewResponse(request(), shell)).text();
    if (unavailable) {
      assert.match(html, /name="twitter:card" content="summary_large_image"/);
      assert.doesNotMatch(html, /property="og:video"|name="twitter:player"/);
    } else {
      assert.match(html, /property="og:video" content="https:\/\/cdn.example\/video_1920x1080_high.mp4"/);
      assert.match(html, /property="og:video:type" content="video\/mp4"/);
      assert.match(html, /property="og:video:width" content="1920"/);
      assert.match(html, /name="twitter:card" content="player"/);
      assert.match(html, /name="twitter:player" content="https:\/\/revevo.example\/embed\/GB1101300280"/);
      assert.match(html, /name="twitter:player:stream:content_type" content="video\/mp4"/);
    }
  }
});

test('preview HTML escapes catalog text and rejects non-web thumbnails', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ data: { video: {
    ...video, title: '</title><script>alert("x")</script> $&',
    thumbnail: 'javascript:alert(1)', artists: [{ artist: { name: 'A & "B"' } }, { artist: null }]
  } } }));
  const html = await (await videoPreviewResponse(request(), shell)).text();
  assert.match(html, /&lt;\/title&gt;&lt;script&gt;alert\(&quot;x&quot;\)&lt;\/script&gt; \$&amp;/);
  assert.match(html, /A &amp; &quot;B&quot;/);
  assert.doesNotMatch(html, /javascript:|<script>alert|revevo-preview:/);
  assert.match(html, /og:image" content="https:\/\/img.vevo.com\/images\/defaultbackstageassets/);
});

test('HEAD and rewritten function URLs retain the same preview headers', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ data: { video } }));
  const response = await videoPreviewResponse(request(`/api/video/${id}/`, { method: 'HEAD' }), shell);
  assert.equal(response.status, 200);
  assert.equal(await response.text(), '');
  assert.match(response.headers.get('cache-control'), /s-maxage=3600/);
});

test('invalid IDs and unsupported methods never trigger a Vevo request', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', () => { throw new Error('Unexpected request'); });
  for (const path of ['/video/invalid', '/video/../../secret', '/api/video/https://example.com']) {
    const response = await videoPreviewResponse(request(path), shell);
    assert.equal(response.status, 404);
    assert.equal(response.headers.get('cache-control'), 'no-store');
  }
  const response = await videoPreviewResponse(request(undefined, { method: 'POST' }), shell);
  assert.equal(response.status, 405);
  assert.equal(response.headers.get('allow'), 'GET, HEAD');
  assert.equal(fetch.mock.callCount(), 0);
});

test('missing videos and upstream failures keep a usable shell without caching a generic card', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ data: { video: null } }));
  const missing = await videoPreviewResponse(request(), shell);
  assert.equal(missing.status, 404);
  assert.equal(await missing.text(), shell);
  assert.equal(missing.headers.get('cache-control'), 'no-store');

  for (const response of [
    new Response('', { status: 503 }),
    Response.json({ errors: [{ message: 'Unavailable' }] })
  ]) {
    t.mock.method(globalThis, 'fetch', async () => response);
    const fallback = await videoPreviewResponse(request(), shell);
    assert.equal(fallback.status, 200);
    assert.equal(await fallback.text(), shell);
    assert.equal(fallback.headers.get('cache-control'), 'no-store');
  }
});

test('cancelled metadata fetches receive the request abort signal', async t => {
  const controller = new AbortController();
  let ready;
  const started = new Promise(resolve => { ready = resolve; });
  t.mock.method(globalThis, 'fetch', (_, { signal }) => new Promise((_, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    ready();
  }));
  const pending = videoPreviewResponse(request(undefined, { signal: controller.signal }), shell);
  await started;
  controller.abort();
  const fallback = await pending;
  assert.equal(fallback.headers.get('cache-control'), 'no-store');
  assert.equal(await fallback.text(), shell);
});
