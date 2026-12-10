import { get, writable } from 'svelte/store';
import type { MediaStorage } from 'vidstack';
import { readDownloadOptions, type DownloadOptions } from './download-options.ts';

export interface Preferences {
  theme: 'system' | 'dark' | 'light';
  playbackMethod: 'hls' | 'mp4';
  enableCaptions: boolean;
  hideExplicit: boolean;
  disableAutoplay: boolean;
  volume: number;
  muted: boolean;
  quality: string;
  askBeforeDownload: boolean;
  download: DownloadOptions;
}

const storageKey = 'app-settings';
const defaults: Preferences = {
  theme: 'system',
  playbackMethod: 'hls', enableCaptions: false, hideExplicit: false, disableAutoplay: false,
  volume: 1, muted: false, quality: 'auto', askBeforeDownload: true, download: readDownloadOptions()
};

function readPreferences(): Preferences {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
    return {
      theme: saved.theme === 'dark' || saved.theme === 'light' ? saved.theme : 'system',
      enableCaptions: saved.enableCaptions === true,
      disableAutoplay: saved.disableAutoplay === true,
      hideExplicit: saved.hideExplicit === true,
      playbackMethod: saved.playbackMethod === 'mp4' ? 'mp4' : 'hls',
      volume: Number.isFinite(saved.volume) && saved.volume >= 0 && saved.volume <= 1 ? saved.volume : defaults.volume,
      muted: saved.muted === true,
      quality: typeof saved.quality === 'string' && saved.quality ? saved.quality : defaults.quality,
      askBeforeDownload: saved.askBeforeDownload !== false,
      download: readDownloadOptions(saved.download)
    };
  } catch {
    return { ...defaults, download: readDownloadOptions() };
  }
}

const store = writable(readPreferences());

function set(value: Preferences) {
  store.set(value);
  try {
    localStorage.setItem(storageKey, JSON.stringify(value));
  } catch {
    // Settings still apply for this session when browser storage is unavailable.
  }
}

export const preferences = { subscribe: store.subscribe, set, reset: () => set({ ...defaults, download: readDownloadOptions() }) };

// Vidstack reads these when a provider (including a new MP4 rendition) becomes ready.
// Keep its playback position, speed and track defaults independent of the saved volume.
export const playerStorage: MediaStorage = {
  getVolume: async () => get(store).volume,
  getMuted: async () => get(store).muted,
  getTime: async () => null,
  getLang: async () => null,
  getCaptions: async () => null,
  getPlaybackRate: async () => null,
  getVideoQuality: async () => null,
  getAudioGain: async () => null
};
