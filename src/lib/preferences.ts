import { writable } from 'svelte/store';

export interface Preferences {
  playbackMethod: 'hls' | 'mp4';
  enableCaptions: boolean;
  hideExplicit: boolean;
  disableAutoplay: boolean;
}

const storageKey = 'app-settings';
const defaults: Preferences = { playbackMethod: 'hls', enableCaptions: false, hideExplicit: false, disableAutoplay: false };

function readPreferences(): Preferences {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
    return {
      enableCaptions: saved.enableCaptions === true,
      disableAutoplay: saved.disableAutoplay === true,
      hideExplicit: saved.hideExplicit === true,
      playbackMethod: saved.playbackMethod === 'mp4' ? 'mp4' : 'hls'
    };
  } catch {
    return { ...defaults };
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

export const preferences = { subscribe: store.subscribe, set, reset: () => set({ ...defaults }) };
