import { writable } from 'svelte/store';
interface PageState<Item, Page> {
  items: Item[];
  firstPage?: Page;
  loading: boolean;
  error: string;
  complete: boolean;
}

export function createPages<Page extends { nextOffset: number | null }, Item>(
  fetchPage: (offset: number, signal: AbortSignal) => Promise<Page>,
  signal: AbortSignal,
  itemsOf: (page: Page) => Item[]
) {
  const store = writable<PageState<Item, Page>>({ items: [], loading: false, error: '', complete: false });
  let offset: number | null = 0;
  let pending: Promise<void> | undefined;

  async function append(start: number) {
    store.update(state => ({ ...state, error: '', loading: true }));
    try {
      const page = await fetchPage(start, signal);
      if (signal.aborted) return;
      offset = page.nextOffset;
      store.update(state => ({
        items: [...state.items, ...itemsOf(page)],
        firstPage: state.firstPage ?? page, loading: false, error: '', complete: offset === null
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
