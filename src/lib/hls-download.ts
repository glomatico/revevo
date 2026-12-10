import { parse, type types } from 'hls-parser';

export interface Rendition { height: number; bandwidth: number; url: string; audio?: string }

async function manifest(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Couldn’t load the HLS playlist (HTTP ${response.status}).`);
  const text = await response.text();
  if (!text.trimStart().startsWith('#EXTM3U')) throw new Error('Invalid HLS playlist.');
  return { playlist: parse(text), base: response.url || url };
}

export async function getRenditions(url: string, signal: AbortSignal): Promise<Rendition[]> {
  const { playlist, base } = await manifest(url, signal);
  if (!playlist.isMasterPlaylist) return [{ height: 0, bandwidth: 0, url: base }];
  const variants = playlist.variants.filter(v => !v.isIFrameOnly).map(v => {
    const audio = v.audio.find(track => track.isDefault) ?? v.audio[0];
    return { height: v.resolution?.height ?? 0, bandwidth: v.bandwidth, url: new URL(v.uri, base).href,
      audio: audio?.uri ? new URL(audio.uri, base).href : undefined };
  });
  if (!variants.length) throw new Error('No HLS renditions are available.');
  return variants.sort((a, b) => b.height - a.height || b.bandwidth - a.bandwidth);
}

// The setting is a ceiling: if it isn't offered, keep the best resolution below it.
export function chooseRendition(variants: Rendition[], resolution: number) {
  if (!resolution) return variants[0];
  const height = variants.find(v => v.height <= resolution)?.height ?? variants[variants.length - 1].height;
  return variants.find(v => v.height === height)!;
}

export async function getMediaPlaylist(url: string, signal: AbortSignal) {
  const { playlist, base } = await manifest(url, signal);
  if (playlist.isMasterPlaylist || !playlist.endlist || !playlist.segments.length) {
    throw new Error('This is not a complete on-demand HLS playlist.');
  }
  return { playlist, base };
}

/** Stage a local playlist for FFmpeg's offline filesystem, retaining segment boundaries and initialization maps. */
export async function stagePlaylist(track: Awaited<ReturnType<typeof getMediaPlaylist>>, name: string,
  signal: AbortSignal, onSegment: (bytes: number) => void) {
  const { playlist, base } = track;
  const files: File[] = [];
  const lines = ['#EXTM3U', '#EXT-X-VERSION:7', `#EXT-X-TARGETDURATION:${playlist.targetDuration}`];
  let previousMap: types.MediaInitializationSection | undefined;

  async function stage(uri: string, range?: types.Byterange) {
    const url = new URL(uri, base);
    const headers = range ? { Range: `bytes=${range.offset}-${range.offset + range.length - 1}` } : undefined;
    const response = await fetch(url, { signal, headers });
    if (!response.ok) throw new Error(`Couldn’t fetch an HLS segment (HTTP ${response.status}).`);
    let blob = await response.blob();
    if (range && response.status === 200) blob = blob.slice(range.offset, range.offset + range.length);
    if (!blob.size || (range && blob.size !== range.length)) throw new Error('An HLS segment was incomplete.');
    const extension = url.pathname.match(/\.(\w{1,6})$/)?.[1] ?? 'ts';
    const file = new File([blob], `${name}-${files.length}.${extension}`);
    files.push(file);
    return file;
  }

  for (const segment of playlist.segments) {
    signal.throwIfAborted();
    if (segment.key && segment.key.method !== 'NONE') throw new Error('Encrypted HLS downloads are not supported.');
    if (segment.gap) throw new Error('This HLS playlist has missing segments.');
    if (segment.discontinuity) lines.push('#EXT-X-DISCONTINUITY');
    let bytes = 0;
    if (segment.map && segment.map !== previousMap) {
      const init = await stage(segment.map.uri, segment.map.byterange);
      lines.push(`#EXT-X-MAP:URI="${init.name}"`);
      previousMap = segment.map;
      bytes += init.size;
    }
    const file = await stage(segment.uri, segment.byterange);
    lines.push(`#EXTINF:${segment.duration},`, file.name);
    onSegment(bytes + file.size);
  }
  lines.push('#EXT-X-ENDLIST');
  files.push(new File([lines.join('\n') + '\n'], `${name}.m3u8`));
  return files;
}
