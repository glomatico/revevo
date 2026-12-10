import assert from 'node:assert/strict';
import test from 'node:test';
import { chooseRendition, getMediaPlaylist, getRenditions, stagePlaylist } from '../src/lib/hls-download.ts';
import { downloadFile, readDownloadOptions } from '../src/lib/download-options.ts';

test('HLS resolution preferences pick an available variant and retain its audio group', async t => {
  const master = `#EXTM3U
#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="main",NAME="Original",DEFAULT=YES,AUTOSELECT=YES,URI="audio/list.m3u8"
#EXT-X-STREAM-INF:BANDWIDTH=200000,RESOLUTION=640x360,AUDIO="main"
low/index.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=2000000,RESOLUTION=1280x720,AUDIO="main"
medium.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=5000000,RESOLUTION=1920x1080,AUDIO="main"
high.m3u8
`;
  t.mock.method(globalThis, 'fetch', async () => new Response(master));
  const variants = await getRenditions('https://cdn.example/video/master.m3u8', new AbortController().signal);
  assert.equal(chooseRendition(variants, 0).height, 1080);
  assert.equal(chooseRendition(variants, 900).height, 720);
  const low = chooseRendition(variants, 240);
  assert.equal(low.url, 'https://cdn.example/video/low/index.m3u8');
  assert.equal(low.audio, 'https://cdn.example/video/audio/list.m3u8');
});

test('staged playlists retain maps, byte ranges and discontinuities when a CDN returns the whole file', async t => {
  const media = `#EXTM3U
#EXT-X-VERSION:7
#EXT-X-TARGETDURATION:2
#EXT-X-MAP:URI="init.mp4"
#EXTINF:2,
#EXT-X-BYTERANGE:4@0
chunk.m4s
#EXT-X-DISCONTINUITY
#EXTINF:2,
#EXT-X-BYTERANGE:3
chunk.m4s
#EXT-X-ENDLIST
`;
  const ranges = [];
  t.mock.method(globalThis, 'fetch', async (url, { headers }) => {
    if (String(url).endsWith('m3u8')) return new Response(media);
    if (String(url).endsWith('init.mp4')) return new Response('map');
    ranges.push(headers.Range);
    return new Response('abcdefg');
  });
  const signal = new AbortController().signal;
  const track = await getMediaPlaylist('https://cdn.example/media.m3u8', signal);
  const bytes = [];
  const files = await stagePlaylist(track, 'video', signal, size => bytes.push(size));
  assert.deepEqual(ranges, ['bytes=0-3', 'bytes=4-6']);
  assert.deepEqual(bytes, [7, 3]);
  assert.deepEqual(await Promise.all(files.slice(0, 3).map(f => f.text())), ['map', 'abcd', 'efg']);
  assert.match(await files[3].text(), /#EXT-X-MAP:URI="video-0.mp4"[\s\S]*video-1.m4s\n#EXT-X-DISCONTINUITY[\s\S]*video-2.m4s/);
});

test('raw MP4 requests ignore HLS settings; HLS jobs capture optional tracks and tags at enqueue time', () => {
  const video = { id: 'ISRC', title: 'Example', artists: [{ artist: { name: 'Artist' } }], created: '2023-08-01',
    hls: 'master.m3u8', mp4: [{ quality: 'high', url: 'raw.mp4' }], captions: { vtt: { url: 'caption.vtt' } } };
  const options = readDownloadOptions();
  const job = downloadFile(video, options);
  assert.equal(job.captionUrl, 'caption.vtt');
  assert.equal(job.metadata.artist, 'Artist');
  const plain = downloadFile(video, { ...options, tags: false, subtitles: false });
  assert.equal(plain.metadata, undefined);
  assert.equal(plain.captionUrl, undefined);
  assert.deepEqual(downloadFile(video, { ...options, method: 'mp4' }), { method: 'mp4', title: 'Example', url: 'raw.mp4' });
});
