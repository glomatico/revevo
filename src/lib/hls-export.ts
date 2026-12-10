import { FFmpeg, FFFSType } from '@ffmpeg/ffmpeg';
import workerURL from '@ffmpeg/ffmpeg/worker?worker&url';
import coreURL from '@ffmpeg/core?url';
import wasmURL from '@ffmpeg/core/wasm?url';
import { getCaptionText } from './api/vevo.ts';
import { chooseRendition, getMediaPlaylist, getRenditions, stagePlaylist } from './hls-download.ts';
import type { DownloadFile } from './download-options.ts';
import { saveDownload } from './download.ts';

export async function downloadHls(file: Extract<DownloadFile, { method: 'hls' }>, signal: AbortSignal,
  progress: (bytes: number, total: number, percent: number) => void) {
  const variants = await getRenditions(file.url, signal);
  const variant = chooseRendition(variants, file.resolution);
  const video = await getMediaPlaylist(variant.url, signal);
  const audio = variant.audio ? await getMediaPlaylist(variant.audio, signal) : undefined;
  const count = video.playlist.segments.length + (audio?.playlist.segments.length ?? 0);
  let bytes = 0;
  let segments = 0;
  function received(size: number) {
    bytes += size;
    progress(bytes, 0, 90 * ++segments / count);
  }

  const files = await stagePlaylist(video, 'video', signal, received);
  if (audio) files.push(...await stagePlaylist(audio, 'audio', signal, received));
  const captions = file.captionUrl ? await getCaptionText(file.captionUrl, signal) : undefined;
  const withCaptions = Boolean(captions?.includes('-->'));
  if (withCaptions) files.push(new File([captions!], 'captions.vtt'));
  signal.throwIfAborted();

  const ffmpeg = new FFmpeg();
  const terminate = () => ffmpeg.terminate();
  signal.addEventListener('abort', terminate, { once: true });
  try {
    await ffmpeg.load({ classWorkerURL: workerURL, coreURL, wasmURL });
    await ffmpeg.createDir('/input');
    if (!await ffmpeg.mount(FFFSType.WORKERFS, { files }, '/input')) throw new Error('Couldn’t open the downloaded segments.');
    const input = (name: string) => ['-protocol_whitelist', 'file', '-allowed_extensions', 'ALL', '-i', `/input/${name}.m3u8`];
    const args = ['-loglevel', 'error', ...input('video')];
    if (audio) args.push(...input('audio'));
    if (withCaptions) args.push('-i', '/input/captions.vtt');
    args.push('-map', '0:v:0', '-map', audio ? '1:a:0' : '0:a:0?', '-c:v', 'copy', '-c:a', 'copy');
    if (withCaptions) args.push('-map', audio ? '2:s:0' : '1:s:0', '-c:s', file.container === 'mp4' ? 'mov_text' : 'srt');
    args.push('-map_metadata', '-1');
    for (const [key, value] of Object.entries(file.metadata ?? {})) {
      if (value) args.push('-metadata', `${key}=${value}`);
    }
    if (file.container === 'mp4') args.push('-movflags', '+faststart+use_metadata_tags');
    const out = `video.${file.container}`;
    ffmpeg.on('progress', event => progress(bytes, 0, 90 + 9 * Math.max(0, Math.min(1, event.progress))));
    let error = '';
    ffmpeg.on('log', ({ message }) => { if (message.trim()) error = message.trim(); });
    if (await ffmpeg.exec([...args, out]) !== 0) throw new Error(error || 'Couldn’t package the HLS stream.');
    const data = await ffmpeg.readFile(out);
    signal.throwIfAborted();
    if (typeof data === 'string' || !data.byteLength) throw new Error('FFmpeg returned an empty file.');
    saveDownload(new Blob([data as Uint8Array<ArrayBuffer>], {
      type: file.container === 'mp4' ? 'video/mp4' : 'video/x-matroska'
    }), file.title, file.container);
    progress(bytes, 0, 100);
  } finally {
    signal.removeEventListener('abort', terminate);
    terminate();
  }
}
