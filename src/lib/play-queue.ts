import { get } from 'svelte/store';
import { createVideoPages } from './api/video-pages.ts';
import { getQueue } from './api/vevo.ts';

export function createPlayQueue(explicit: boolean) {
  let controller: AbortController;
  let pages: ReturnType<typeof createVideoPages>;
  let seed: string;
  let playlist: string | null;

  function open(id: string, list: string | null) {
    if (pages && playlist === list && (list || seed === id || get(pages).videos.some(video => video.id === id))) {
      return pages;
    }
    controller?.abort();
    controller = new AbortController();
    seed = id;
    playlist = list;
    pages = createVideoPages((offset, signal) => getQueue(id, list, offset, explicit, signal), controller.signal);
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
