<script module lang="ts">
  const linkLabels = { artist: 'Artist link', video: 'Video link', playlist: 'Playlist link', section: 'Section link' };
  export type ShareKind = keyof typeof linkLabels;
</script>

<script lang="ts">
  import { Button, Dialog, TextFieldOutlined } from 'm3-svelte';
  import { mdiContentCopy, mdiEmailOutline, mdiShareVariantOutline } from '@mdi/js';
  import Icon from './Icon.svelte';

  let { title, kind, url, open = $bindable() }: { title: string; kind: ShareKind; url: string; open: boolean } = $props();
  let message = $state('');
  const embedCode = $derived.by(() => {
    if (kind !== 'video') return '';
    const link = new URL(url);
    const match = /^\/video\/([a-z0-9]{12})\/?$/i.exec(link.pathname);
    if (!match) return '';
    const source = new URL(`/embed/${match[1]}`, link.origin).href;
    return `<iframe src="${source}" title="Revevo video player" width="560" height="315" style="width:100%;aspect-ratio:16/9;height:auto;border:0" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe>`;
  });

  async function copyEmbed() {
    try {
      await navigator.clipboard.writeText(embedCode);
      message = 'Embed code copied.';
    } catch {
      message = 'Select the embed code below and copy it manually.';
    }
  }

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
    {#if embedCode}
      <TextFieldOutlined label="Embed code" readonly value={embedCode} onfocus={event => event.currentTarget.select()} />
      <Button variant="outlined" iconType="left" onclick={copyEmbed}><Icon path={mdiContentCopy} /> Copy embed code</Button>
    {/if}
    <span role="status">{message}</span>
  </div>
  {#snippet buttons()}<Button variant="text">Close</Button>{/snippet}
</Dialog>

<style>
  .actions { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; }
  .share-content { display: grid; gap: .75rem; }
  .share-content > :global(*) { min-width: 0; }
  [role="status"]:empty { display: none; }
</style>
