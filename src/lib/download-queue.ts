import { get, writable } from 'svelte/store';
import { downloadMp4 } from './download.ts';

type Status = 'queued' | 'downloading' | 'completed' | 'failed' | 'cancelled';
interface DownloadItem {
  id: number; title: string; url: string; status: Status;
  received: number; total: number; error: string;
}

export function createDownloadQueue(transfer = downloadMp4) {
  const items = writable<DownloadItem[]>([]);
  const notice = writable('');
  const storageKey = 'download-manager-used';
  let used = false;
  try { used = window.localStorage.getItem(storageKey) === 'true'; } catch { /* Storage is optional. */ }
  const visible = writable(used);
  let nextId = 0;
  let active: { id: number; controller: AbortController } | undefined;
  let timer: ReturnType<typeof setTimeout>;

  function notify(message: string) {
    clearTimeout(timer);
    notice.set(message);
    if (message) timer = setTimeout(() => notice.set(''), 3500);
  }

  function update(id: number, changes: Partial<DownloadItem>) {
    items.update(list => list.map(item => item.id === id ? { ...item, ...changes } : item));
  }

  async function runNext() {
    if (active) return;
    const item = get(items).find(entry => entry.status === 'queued');
    if (!item) return;
    const controller = new AbortController();
    active = { id: item.id, controller };
    update(item.id, { status: 'downloading' });
    try {
      await transfer(item.url, item.title, controller.signal, (received, total) => {
        if (!controller.signal.aborted) update(item.id, { received, total });
      });
      if (!controller.signal.aborted) update(item.id, { status: 'completed' });
    } catch (error) {
      if (!controller.signal.aborted) update(item.id, {
        status: 'failed', error: error instanceof Error ? error.message : 'Download failed.'
      });
    } finally {
      active = undefined;
      void runNext();
    }
  }

  function add(url: string, title: string) {
    if (!get(visible)) {
      visible.set(true);
      try { window.localStorage.setItem(storageKey, 'true'); } catch { /* Keep it visible for this session. */ }
    }
    if (get(items).some(item => item.url === url && (item.status === 'queued' || item.status === 'downloading'))) {
      notify(`Already in the download queue: ${title}`);
      return;
    }
    const item: DownloadItem = { id: ++nextId, title, url, status: 'queued', received: 0, total: 0, error: '' };
    items.update(list => [...list, item]);
    notify(`${active ? 'Download queued' : 'Download started'}: ${title}`);
    void runNext();
  }

  function retry(id: number) {
    const item = get(items).find(entry => entry.id === id);
    if (!item || (item.status !== 'failed' && item.status !== 'cancelled')) return;
    update(id, { status: 'queued', received: 0, total: 0, error: '' });
    void runNext();
  }

  function cancel(id: number) {
    const item = get(items).find(entry => entry.id === id);
    if (!item || (item.status !== 'downloading' && item.status !== 'queued')) return;
    if (active?.id === id) active.controller.abort();
    update(id, { status: 'cancelled' });
  }

  function clear() {
    active?.controller.abort();
    items.set([]);
    notify('');
  }

  return { subscribe: items.subscribe, visible, notice, add, retry, cancel, clear };
}

export const downloads = createDownloadQueue();
