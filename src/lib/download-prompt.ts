import { get, writable } from 'svelte/store';
import type { VideoCard } from './api/vevo';
import { downloads } from './download-queue';
import { downloadFile, type DownloadOptions } from './download-options';
import { bestMp4Url } from './playback';
import { preferences } from './preferences';

export const downloadPrompt = writable<{ video: VideoCard; options: DownloadOptions } | null>(null);

export function requestDownload(video: VideoCard) {
  const { download, askBeforeDownload } = get(preferences);
  const mp4 = bestMp4Url(video);
  if (video.unavailable || (!mp4 && !video.hls)) return;
  const available = download.method === 'hls' ? video.hls : mp4;
  if (!askBeforeDownload && available) {
    downloads.add(downloadFile(video, download));
  } else {
    downloadPrompt.set({ video, options: { ...download, method: available ? download.method : video.hls ? 'hls' : 'mp4' } });
  }
}
