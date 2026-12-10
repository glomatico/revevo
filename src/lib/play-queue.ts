import { get } from 'svelte/store';
import { createVideoPages } from './api/video-pages.ts';
import { getQueue } from './api/vevo.ts';

export function createPlayQueue(explicit: boolean) {
  let controller: AbortController;
  let pages: ReturnType<typeof createVideoPages>;
  let seed: string;
  let currentId: string;
  let playlist: string | null;

  function open(id: string, list: string | null) {
    currentId = id;
    if (pages && playlist === list && (list || seed === id || get(pages).videos.some(video => video.id === id))) {
      if (list && !get(pages).videos.some(video => video.id === id)) void pages.load();
      return pages;
    }
    controller?.abort();
    controller = new AbortController();
    seed = id;
    playlist = list;
    const signal = controller.signal;
    const session = createVideoPages((offset, signal) => getQueue(id, list, offset, explicit, signal), signal);
    // A playlist link can start on a video beyond the first page. Resolve its position
    // in playlist order, including when the user retries a failed page.
    async function load() {
      do {
        await session.load();
        const { videos, complete, error } = get(session);
        if (!list || complete || error || videos.some(video => video.id === currentId)) return;
      } while (!signal.aborted);
    }
    pages = { subscribe: session.subscribe, load };
    void pages.load();
    return pages;
  }

  async function next(id: string) {
    const session = pages;
    const signal = controller.signal;
    while (!signal.aborted) {
      const { videos, error, complete } = get(session);
      const index = videos.findIndex(video => video.id === id);
      if (index >= 0 && videos[index + 1]) return videos[index + 1];
      if (error || complete) return;
      await session.load();
    }
  }

  return { open, next, dispose: () => controller?.abort() };
}
