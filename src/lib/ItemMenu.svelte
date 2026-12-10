<script lang="ts">
  import { page } from '$app/state';
  import { Button, Menu, MenuItem } from 'm3-svelte';
  import { mdiDotsVertical, mdiDownloadOutline, mdiShareVariantOutline } from '@mdi/js';
  import { requestDownload } from './download-prompt';
  import { canDownload } from './download-options';
  import type { VideoCard } from './api/vevo';
  import { holdCardMenu } from './card-hold';
  import Icon from './Icon.svelte';
  import ShareDialog, { type ShareKind } from './ShareDialog.svelte';

  let { title, kind, href, video, inline = false }: {
    title: string; kind: ShareKind; href: string; video?: VideoCard; inline?: boolean;
  } = $props();
  const id = $props.id();
  let popover: HTMLDivElement;
  let shareOpen = $state(false);
</script>

<div class="trigger" class:inline {@attach inline ? undefined : holdCardMenu}>
  <Button variant="tonal" iconType="full" type="button" popovertarget={id}
    aria-label={`More options for ${title}`} title={`More options for ${title}`}>
    <Icon path={mdiDotsVertical} />
  </Button>
</div>
<div {id} popover="auto" class="options" bind:this={popover} role="group" aria-label={`Options for ${title}`}>
  <Menu>
    <MenuItem onclick={() => { popover.hidePopover(); shareOpen = true; }}>
      <Icon path={mdiShareVariantOutline} /> Share
    </MenuItem>
    {#if video && canDownload(video)}
      <MenuItem onclick={() => { popover.hidePopover(); requestDownload(video); }}>
        <Icon path={mdiDownloadOutline} /> Download
      </MenuItem>
    {/if}
  </Menu>
</div>
{#if shareOpen}<ShareDialog {kind} {title} url={new URL(href, page.url.href).href} bind:open={shareOpen} />{/if}

<style>
  .trigger { position: absolute; z-index: 2; inset-block-end: .25rem; inset-inline-end: .25rem; }
  .trigger.inline { position: static; }
  .trigger :global(button) { min-width: 44px; min-height: 44px; }
  .options { padding: 0; border: 0; border-radius: var(--m3-menu-shape); color: var(--on-surface); box-shadow: var(--m3-elevation-2); }
  @supports (position-area: bottom span-left) {
    .options { inset: auto; position-area: bottom span-left; justify-self: end; margin: .25rem 0; position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline; }
  }
  @media (hover: hover) and (pointer: fine) {
    :global(.action-target:not(:hover):not(:focus-within)) .trigger:not(:has(+ :popover-open)) { opacity: 0; pointer-events: none; }
  }
  @media (hover: none), (pointer: coarse) {
    .trigger:not(.inline):not(:has(:focus-visible)) { opacity: 0; pointer-events: none; }
    :global(li.action-target) { -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; }
  }
</style>
