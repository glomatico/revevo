import type { Video } from './api/vevo';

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
