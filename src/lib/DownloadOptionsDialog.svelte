<script lang="ts">
  import { getAbortSignal, untrack } from 'svelte';
  import { Button, Dialog } from 'm3-svelte';
  import type { VideoCard } from './api/vevo';
  import DownloadFields from './DownloadFields.svelte';
  import { downloadFile, type DownloadOptions } from './download-options';
  import { downloads } from './download-queue';
  import { downloadPrompt } from './download-prompt';
  import { bestMp4Url } from './playback';
  import { preferences } from './preferences';

  let { video, initial }: { video: VideoCard; initial: DownloadOptions } = $props();
  let options = $state<DownloadOptions>(untrack(() => ({ ...initial })));
  const method = $derived(options.method);
  let heights = $state<number[]>([]);
  let loading = $state(false);
  let error = $state('');
  let retryCount = $state(0);
  let open = $state(true);
  $effect(() => {
    const url = video.hls;
    if (method !== 'hls' || !url) return;
    const signal = getAbortSignal();
    retryCount;
    loading = true;
    error = '';
    async function load(url: string) {
      try {
        const { getRenditions, chooseRendition } = await import('./hls-download');
        const variants = await getRenditions(url, signal);
        if (signal.aborted) return;
        heights = variants.map(v => v.height);
        if (options.resolution) options.resolution = chooseRendition(variants, options.resolution).height;
      } catch (reason) {
        if (!signal.aborted) error = reason instanceof Error ? reason.message : 'Couldn’t load resolutions.';
      } finally {
        if (!signal.aborted) loading = false;
      }
    }
    void load(url);
  });

  function start(remember: boolean) {
    if (method === 'hls' && (loading || error)) return;
    if (remember) $preferences = { ...$preferences, askBeforeDownload: false, download: { ...options } };
    downloads.add(downloadFile(video, options));
    downloadPrompt.set(null);
  }
</script>

<Dialog headline="Download video" role="dialog" aria-label="Download video" bind:open onclose={() => downloadPrompt.set(null)}>
  <p>{video.title}</p>
  <DownloadFields {options} onchange={value => { options = value; }} {heights}
    hls={!!video.hls} mp4={!!bestMp4Url(video)} captions={!!video.captions?.vtt?.url} />
  {#if method === 'hls' && loading}<p role="status">Loading available resolutions…</p>{/if}
  {#if method === 'hls' && error}
    <p role="alert">{error}</p>
    <Button variant="text" onclick={() => retryCount++}>Retry</Button>
  {/if}
  {#snippet buttons()}
    <div class="choices">
      <Button variant="text">Cancel</Button>
      <Button variant="tonal" disabled={method === 'hls' && (loading || !!error)} onclick={() => start(true)}>Download and don’t ask me again</Button>
      <Button disabled={method === 'hls' && (loading || !!error)} onclick={() => start(false)}>Download</Button>
    </div>
  {/snippet}
</Dialog>

<style>
  p { overflow-wrap: anywhere; }
  .choices { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: .5rem; }
</style>
