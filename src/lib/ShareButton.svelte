<script lang="ts">
  import { page } from '$app/state';
  import { Button, Dialog, TextFieldOutlined } from 'm3-svelte';
  import { mdiContentCopy, mdiEmailOutline, mdiShareVariantOutline } from '@mdi/js';
  import Icon from './Icon.svelte';

  const linkLabels = { artist: 'Artist link', video: 'Video link', playlist: 'Playlist link' };
  let { title, kind }: { title: string; kind: keyof typeof linkLabels } = $props();
  let open = $state(false);
  let message = $state('');
  const url = $derived(page.url.href);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      message = 'Link copied.';
    } catch {
      message = `Select the ${kind} link above and copy it manually.`;
    }
  }

  async function share() {
    try {
      await navigator.share({ title, url });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        message = 'Sharing is unavailable. You can copy the link instead.';
      }
    }
  }
</script>

<Button variant="tonal" iconType="left" aria-haspopup="dialog" onclick={() => { message = ''; open = true; }}>
  <Icon path={mdiShareVariantOutline} /> Share
</Button>

<Dialog headline={`Share ${kind}`} role="dialog" aria-label={`Share ${kind}`} bind:open>
  <div class="share-content">
    <TextFieldOutlined label={linkLabels[kind]} readonly value={url} onfocus={event => event.currentTarget.select()} />
    <div class="actions">
      <Button variant="tonal" iconType="left" onclick={copyLink}><Icon path={mdiContentCopy} /> Copy link</Button>
      <Button variant="outlined" iconType="left" href={`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url)}`}>
        <Icon path={mdiEmailOutline} /> Email
      </Button>
      {#if typeof navigator.share === 'function'}
        <Button variant="outlined" iconType="left" onclick={share}><Icon path={mdiShareVariantOutline} /> Share via device</Button>
      {/if}
    </div>
    <span role="status">{message}</span>
  </div>
  {#snippet buttons()}<Button variant="text">Close</Button>{/snippet}
</Dialog>

<style>
  .actions { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; }
  .share-content { display: grid; gap: .75rem; }
  .share-content > :global(:first-child) { min-width: 0; }
  [role="status"]:empty { display: none; }
</style>
