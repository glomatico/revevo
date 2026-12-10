import assert from 'node:assert/strict';
import test from 'node:test';
import { getCaptionText } from '../src/lib/api/vevo.ts';

const url = 'https://example.test/captions.vtt';
const vtt = 'WEBVTT Kind: captions;\n\n00:00:01.000 --> 00:00:02.000\nHello\n';

test('only successful WebVTT responses reach the player', async t => {
  const signal = new AbortController().signal;
  const responses = [
    new Response(vtt, { status: 404 }),
    new Response('<html>Not found</html>'),
    new Response(vtt)
  ];
  t.mock.method(globalThis, 'fetch', async (target, options) => {
    assert.equal(target, url);
    assert.equal(options.signal, signal);
    return responses.shift();
  });
  assert.equal(await getCaptionText(url, signal), undefined);
  assert.equal(await getCaptionText(url, signal), undefined);
  assert.equal(await getCaptionText(url, signal), vtt);
});

test('a late caption response after navigation is discarded', async t => {
  const controller = new AbortController();
  let finish;
  t.mock.method(globalThis, 'fetch', () => new Promise(resolve => { finish = resolve; }));
  const result = getCaptionText(url, controller.signal);
  controller.abort();
  finish(new Response(vtt));
  assert.equal(await result, undefined);
});
