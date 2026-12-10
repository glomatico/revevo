import { writable } from 'svelte/store';
import type { VideoCard, VideoPage } from './vevo';

interface PageState {
  videos: VideoCard[];
  title?: string;
  loading: boolean;
  error: string;
  complete: boolean;
}

export function createVideoPages(fetchPage: (offset: number, signal: AbortSignal) => Promise<VideoPage>, signal: AbortSignal) {
  const store = writable<PageState>({ videos: [], loading: false, error: '', complete: false });
  let offset: number | null = 0;
  let pending: Promise<void> | undefined;

  async function append(start: number) {
    store.update(state => ({ ...state, error: '', loading: true }));
    try {
      const page = await fetchPage(start, signal);
      if (signal.aborted) return;
      offset = page.nextOffset;
      store.update(state => ({
        videos: [...state.videos, ...page.videos],
        title: page.title, loading: false, error: '', complete: offset === null
      }));
    } catch (error) {
      if (!signal.aborted) store.update(state => ({
        ...state, loading: false, error: error instanceof Error ? error.message : 'Request failed.'
      }));
    }
  }

  function load() {
    if (offset === null || signal.aborted) return Promise.resolve();
    pending ??= append(offset).finally(() => { pending = undefined; });
    return pending;
  }

  return { subscribe: store.subscribe, load };
}
