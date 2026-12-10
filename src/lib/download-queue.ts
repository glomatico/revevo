import { get, writable } from 'svelte/store';
import { downloadMp4 } from './download.ts';
import type { DownloadFile } from './download-options.ts';

type Progress = (bytes: number, total: number, percent?: number) => void;
async function transferFile(file: DownloadFile, signal: AbortSignal, progress: Progress) {
  if (file.method === 'mp4') return downloadMp4(file.url, file.title, signal, progress);
  const { downloadHls } = await import('./hls-export.ts');
  signal.throwIfAborted();
  return downloadHls(file, signal, progress);
}

type Status = 'queued' | 'downloading' | 'completed' | 'failed' | 'cancelled';
interface DownloadItem {
  id: number; file: DownloadFile; status: Status;
  received: number; percent?: number; error: string;
}

export function createDownloadQueue(transfer = transferFile) {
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
      await transfer(item.file, controller.signal, (received, total, percent) => {
        if (!controller.signal.aborted) update(item.id, { received, percent: percent ?? (total ? 100 * received / total : undefined) });
      });
      if (!controller.signal.aborted) update(item.id, { status: 'completed' });
    } catch (error) {
      if (!controller.signal.aborted) update(item.id, {
        status: 'failed', error: error instanceof Error ? error.message : String(error || 'Download failed.')
      });
    } finally {
      active = undefined;
      void runNext();
    }
  }

  function add(file: DownloadFile) {
    if (!get(visible)) {
      visible.set(true);
      try { window.localStorage.setItem(storageKey, 'true'); } catch { /* Keep it visible for this session. */ }
    }
    if (get(items).some(item => (item.status === 'queued' || item.status === 'downloading')
      && JSON.stringify(item.file) === JSON.stringify(file))) {
      notify(`Already in the download queue: ${file.title}`);
      return;
    }
    const item: DownloadItem = { id: ++nextId, file, status: 'queued', received: 0, error: '' };
    items.update(list => [...list, item]);
    notify(`${active ? 'Download queued' : 'Download started'}: ${file.title}`);
    void runNext();
  }

  function retry(id: number) {
    const item = get(items).find(entry => entry.id === id);
    if (!item || (item.status !== 'failed' && item.status !== 'cancelled')) return;
    update(id, { status: 'queued', received: 0, percent: undefined, error: '' });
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
