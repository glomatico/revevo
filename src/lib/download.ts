export async function downloadMp4(url: string, title: string, signal: AbortSignal, progress?: (received: number, total: number) => void) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Vevo returned HTTP ${response.status}.`);
  let blob: Blob;
  if (response.body && progress) {
    const total = Number(response.headers.get('content-length')) || 0;
    const reader = response.body.getReader();
    const chunks: BlobPart[] = [];
    let received = 0;
    let lastUpdate = 0;
    try {
      progress(0, total);
      while (true) {
        const { value, done } = await reader.read();
        signal.throwIfAborted();
        if (done) break;
        chunks.push(value);
        received += value.byteLength;
        if (performance.now() - lastUpdate >= 100 || chunks.length === 1) {
          progress(received, total);
          lastUpdate = performance.now();
        }
      }
    } finally {
      reader.releaseLock();
    }
    progress(received, total);
    blob = new Blob(chunks, { type: 'video/mp4' });
  } else {
    blob = await response.blob();
  }
  signal.throwIfAborted();
  if (!blob.size) throw new Error('Vevo returned an empty file.');

  saveDownload(blob, title, 'mp4');
}

export function saveDownload(blob: Blob, title: string, extension: 'mp4' | 'mkv') {
  const basename = title.replace(/[<>:"/\\|?*\p{Cc}]/gu, '_').trim() || 'video';
  const link = document.createElement('a');
  const objectUrl = URL.createObjectURL(blob);
  try {
    link.href = objectUrl;
    link.download = `${basename}.${extension}`;
    link.click();
  } finally {
    // Give the browser a turn to take ownership of the download before releasing the blob.
    setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
  }
}
