import type { VideoCard } from './api/vevo';
import { bestMp4Url } from './playback.ts';

export interface DownloadOptions {
  method: 'hls' | 'mp4';
  resolution: number; // Zero selects the highest available rendition.
  container: 'mkv' | 'mp4';
  subtitles: boolean;
  tags: boolean;
}

export function readDownloadOptions(saved?: Partial<DownloadOptions> | null): DownloadOptions {
  const resolution = saved?.resolution ?? 0;
  return {
    method: saved?.method === 'mp4' ? 'mp4' : 'hls',
    resolution: Number.isSafeInteger(resolution) && resolution > 0 ? resolution : 0,
    container: saved?.container === 'mp4' ? 'mp4' : 'mkv',
    subtitles: saved?.subtitles !== false,
    tags: saved?.tags !== false
  };
}

export type DownloadFile = { method: 'mp4'; url: string; title: string } | {
  method: 'hls'; url: string; title: string; resolution: number; container: 'mkv' | 'mp4';
  captionUrl?: string; metadata?: Record<string, string>;
};

export function canDownload(video: VideoCard) {
  return !video.unavailable && Boolean(video.hls || bestMp4Url(video));
}

export function downloadFile(video: VideoCard, options: DownloadOptions): DownloadFile {
  if (options.method === 'mp4') {
    const url = bestMp4Url(video);
    if (!url) throw new Error('No MP4 is available for this video.');
    return { method: 'mp4', url, title: video.title };
  }
  if (!video.hls) throw new Error('No HLS stream is available for this video.');
  const artist = video.artists.flatMap(({ artist }) => artist?.name ? [artist.name] : []).join(', ');
  return {
    method: 'hls', url: video.hls, title: video.title, resolution: options.resolution, container: options.container,
    captionUrl: options.subtitles ? video.captions?.vtt?.url : undefined,
    metadata: options.tags ? { title: video.title, artist, date: video.created?.slice(0, 10) ?? '', ISRC: video.id } : undefined
  };
}
