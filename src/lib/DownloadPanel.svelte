<script lang="ts">
  import { mdiDownloadOutline, mdiBroom } from '@mdi/js';
  import { Button } from 'm3-svelte';
  import { downloads } from './download-queue';
  import Icon from './Icon.svelte';
  import SidePanel from './SidePanel.svelte';

  const { visible, notice } = downloads;
  let panel = $state<ReturnType<typeof SidePanel>>();
  const active = $derived($downloads.some(item => item.status === 'downloading'));
  const labels = { queued: 'Queued', downloading: 'Downloading', completed: 'Completed', failed: 'Failed', cancelled: 'Cancelled' };
</script>

{#if $visible}
  <div class="manager">
    <Button variant="text" iconType="full" aria-label="Download manager" title="Downloads" aria-haspopup="dialog"
      onclick={() => { notice.set(''); panel?.show(); }}>
      <Icon path={mdiDownloadOutline} />
    </Button>
    {#if active}<span class="badge" role="img" aria-label="Download active"></span>{/if}
    <div class="notice" role="status" aria-atomic="true">{$notice}</div>
  </div>
  <SidePanel title="Downloads" bind:this={panel}>
    <Button variant="outlined" iconType="left" style="width: 100%" disabled={!$downloads.length} onclick={downloads.clear}>
      <Icon path={mdiBroom} /> Clear queue
    </Button>
    {#if active}<small>Clearing the queue cancels unfinished downloads.</small>{/if}
    {#if $downloads.length}
      <ul>
        {#each $downloads as item (item.id)}
          <li>
            <strong>{item.file.title}</strong>
            <small>{item.file.method === 'mp4' ? 'Raw MP4' : `HLS · ${item.file.container.toUpperCase()}`}</small>
            <small>{labels[item.status]}{item.error ? `: ${item.error}` : ''}</small>
            {#if item.status === 'downloading'}
              <progress value={item.percent} max={100} aria-label={`Downloading ${item.file.title}`}></progress>
              <small>{item.percent != null ? `${Math.min(100, Math.floor(item.percent))}% · ` : ''}{(item.received / 1048576).toFixed(1)} MiB received</small>
            {/if}
            {#if item.status === 'queued' || item.status === 'downloading'}
              <Button variant="text" onclick={() => downloads.cancel(item.id)}>Cancel</Button>
            {:else if item.status === 'failed' || item.status === 'cancelled'}
              <Button variant="text" onclick={() => downloads.retry(item.id)}>Retry</Button>
            {/if}
          </li>
        {/each}
      </ul>
    {:else}
      <p class="supporting">Your download queue is empty.</p>
    {/if}
  </SidePanel>
{/if}

<style>
  .manager { position: relative; }
  .badge { position: absolute; pointer-events: none; top: 3px; right: 3px; width: .75rem; height: .75rem; border: 2px solid var(--container); border-radius: 50%; background: #ffc107; }
  .notice {
    position: fixed; z-index: 5; top: 3.75rem;
    right: max(3.25rem, calc((100vw - 78rem) / 2 + 5.75rem), calc(clamp(1rem, 4vw, 3rem) + 2.75rem));
    max-width: min(22rem, calc(100vw - 5rem)); padding: .625rem 1rem; border-radius: .875rem;
    background: var(--m3c-inverse-surface); color: var(--m3c-inverse-on-surface); box-shadow: var(--m3-elevation-2);
    font-size: .875rem; overflow-wrap: anywhere; pointer-events: none;
  }
  .notice:empty { display: none; }
  .notice::before { content: ''; position: absolute; top: -.3rem; right: 1rem; width: .6rem; height: .6rem; background: inherit; transform: rotate(45deg); }
  ul { padding: 0; margin: 0 0 1.25rem; list-style: none; }
  li { display: grid; gap: .4rem; padding: .875rem 0; border-bottom: 1px solid var(--container); overflow-wrap: anywhere; }
  li :global(button) { justify-self: start; }
  small { display: block; color: var(--muted); }
  progress { width: 100%; height: .375rem; accent-color: var(--primary); }
</style>
