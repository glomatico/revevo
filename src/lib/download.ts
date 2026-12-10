export async function downloadMp4(url: string, title: string, signal: AbortSignal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Vevo returned HTTP ${response.status}.`);
  const blob = await response.blob();
  signal.throwIfAborted();
  if (!blob.size) throw new Error('Vevo returned an empty file.');

  const basename = title.replace(/[<>:"/\\|?*\p{Cc}]/gu, '_').trim() || 'video';
  const link = document.createElement('a');
  const objectUrl = URL.createObjectURL(blob);
  try {
    link.href = objectUrl;
    link.download = `${basename}.mp4`;
    link.click();
  } finally {
    // Give the browser a turn to take ownership of the download before releasing the blob.
    setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
  }
}
