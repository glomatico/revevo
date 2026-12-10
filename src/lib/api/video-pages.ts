import { derived } from 'svelte/store';
import { createPages } from './pages.ts';
import type { VideoPage } from './vevo';

export function createVideoPages<Page extends VideoPage>(fetchPage: (offset: number, signal: AbortSignal) => Promise<Page>, signal: AbortSignal) {
  const pages = createPages(fetchPage, signal, page => page.videos);
  const state = derived(pages, ({ items, ...status }) => ({ ...status, videos: items }));
  return { subscribe: state.subscribe, load: pages.load };
}
