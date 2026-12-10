<script lang="ts">
  import { onMount } from 'svelte';
  import { Button, Dialog } from 'm3-svelte';
  import { downloadMp4 } from './download';

  let { title, url, open = $bindable() }: { title: string; url: string; open: boolean } = $props();
  let error = $state('');

  onMount(() => {
    const controller = new AbortController();
    downloadMp4(url, title, controller.signal).then(() => {
      open = false;
    }).catch(reason => {
      if (!controller.signal.aborted) error = reason instanceof Error ? reason.message : 'Try again.';
    });
    return () => controller.abort();
  });
</script>

<Dialog headline="Download video" aria-label="Download video" role="dialog" bind:open>
  <p>{title}</p>
  {#if error}
    <p role="alert">Couldn’t download the MP4: {error}</p>
  {:else}
    <p role="status">Preparing MP4…</p>
  {/if}
  {#snippet buttons()}<Button variant="text">{error ? 'Close' : 'Cancel'}</Button>{/snippet}
</Dialog>
