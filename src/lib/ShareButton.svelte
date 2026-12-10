<script lang="ts">
  import { page } from '$app/state';
  import { mdiShareVariantOutline } from '@mdi/js';
  import { Button } from 'm3-svelte';
  import Icon from './Icon.svelte';
  import ShareDialog, { type ShareKind } from './ShareDialog.svelte';

  let { title, kind }: { title: string; kind: ShareKind } = $props();
  let open = $state(false);
</script>

<Button variant="tonal" iconType="left" aria-haspopup="dialog" onclick={() => { open = true; }}>
  <Icon path={mdiShareVariantOutline} /> Share
</Button>
{#if open}<ShareDialog {title} {kind} url={page.url.href} bind:open />{/if}
