import type { Video } from './api/vevo';
import type { VideoSrc } from 'vidstack';

export function mp4QualitySources(video: Video, preferredUrl: string): VideoSrc[] {
  // Vevo labels qualities separately and embeds dimensions in most, but not all, MP4 filenames.
  const streams = (video.mp4 ?? []).filter(stream => stream.url);
  return streams.map(({ quality, url }) => {
    const dimensions = /_(\d+)x(\d+)_/i.exec(url.split(/[?#]/, 1)[0]);
    return {
      id: quality, src: url, type: 'video/mp4' as const,
      width: Number(dimensions?.[1] ?? 0), height: Number(dimensions?.[2] ?? 0)
    };
  }).sort((a, b) => Number(b.src === preferredUrl) - Number(a.src === preferredUrl));
}

export function streamUrls(video: Video, preference: string) {
  const mp4 = video.mp4?.filter(stream => stream.url) ?? [];
  const best = ['high', 'medium', 'low'].map(quality => mp4.find(stream => stream.quality === quality))
    .find(Boolean) ?? mp4[0];
  const sources = preference === 'mp4' ? [best?.url, video.hls] : [video.hls, best?.url];
  return sources.filter((url): url is string => Boolean(url));
}

export function videoHref(id: string, playlist?: string | null) {
  return `/video/${encodeURIComponent(id)}${playlist ? `?p=${encodeURIComponent(playlist)}` : ''}`;
}
