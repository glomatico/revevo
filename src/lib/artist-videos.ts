import { get } from 'svelte/store';
import { createVideoPages } from './api/video-pages.ts';
import { getArtistPage, pageSize, type VideoCard } from './api/vevo.ts';

export type ArtistSort = 'original' | 'views' | 'date' | 'a-z';

export function sortArtistVideos(videos: VideoCard[], order: ArtistSort) {
  switch (order) {
    case 'views': return [...videos].sort((a, b) => (b.viewCounts?.total ?? 0) - (a.viewCounts?.total ?? 0));
    case 'date': return [...videos].sort((a, b) => (Date.parse(b.created ?? '') || 0) - (Date.parse(a.created ?? '') || 0));
    case 'a-z': return [...videos].sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }));
    default: return videos;
  }
}

export function createArtistVideos(id: string, explicit: boolean, signal: AbortSignal) {
  let loadAll = false;
  let count = 0;
  // Keep successful siblings across a failed batch so Retry only requests missing pages.
  const requests = new Map<number, ReturnType<typeof getArtistPage>>();
  function fetchPage(offset: number) {
    const cached = requests.get(offset);
    if (cached) return cached;
    const promise = getArtistPage(id, offset, explicit, signal).catch(error => {
      requests.delete(offset);
      throw error;
    });
    requests.set(offset, promise);
    return promise;
  }

  const pages = createVideoPages(async start => {
    const offsets = [start];
    for (let next = start + pageSize; loadAll && offsets.length < 4 && next < count; next += pageSize) {
      offsets.push(next);
    }
    const batch = await Promise.all(offsets.map(fetchPage));
    offsets.forEach(offset => requests.delete(offset));
    const videos: VideoCard[] = [];
    let nextOffset: number | null = null;
    for (const page of batch) {
      count = page.artist?.count ?? 0;
      videos.push(...page.videos);
      nextOffset = page.nextOffset;
      if (nextOffset === null) break;
    }
    return { artist: batch[0].artist, videos, nextOffset };
  }, signal);

  async function load() {
    do {
      await pages.load();
      const state = get(pages);
      if (state.error || state.complete) return;
    } while (loadAll && !signal.aborted);
  }

  return {
    subscribe: pages.subscribe, load,
    setLoadAll(all: boolean) {
      loadAll = all;
      if (all || !get(pages).firstPage) void load();
    }
  };
}
