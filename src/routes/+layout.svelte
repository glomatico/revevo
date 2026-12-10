<script lang="ts">
  import './app.css';
  import TopBar from '#lib/TopBar.svelte';
  import Icon from '#lib/Icon.svelte';
  import { mdiGithub } from '@mdi/js';
  import { Button } from 'm3-svelte';
  import { afterNavigate } from '$app/navigation';
  import DownloadOptionsDialog from '#lib/DownloadOptionsDialog.svelte';
  import { downloadPrompt } from '#lib/download-prompt.ts';
  import { preferences } from '#lib/preferences.ts';
  import { page } from '$app/state';
  import VevoAvailability from '#lib/VevoAvailability.svelte';
  import type { VevoAvailability as Availability } from '#lib/api/vevo.ts';
  let { children } = $props();
  let availability = $state<Availability>();
  const embedded = $derived(page.route.id === '/embed/[id]');
  $effect(() => { document.documentElement.dataset.theme = $preferences.theme; });
  afterNavigate(() => downloadPrompt.set(null));
</script>

<svelte:head><title>Revevo</title></svelte:head>
{#if embedded}
  <main id="main" class="embed"><VevoAvailability embedded bind:availability>{@render children()}</VevoAvailability></main>
{:else}
  <a href="#main" class="skip">Skip to content</a>
  {#if availability?.status !== 'restricted'}<TopBar />{/if}
  <main id="main"><VevoAvailability bind:availability>{@render children()}</VevoAvailability></main>
  {#if $downloadPrompt}
    {#key $downloadPrompt}<DownloadOptionsDialog video={$downloadPrompt.video} initial={$downloadPrompt.options} />{/key}
  {/if}
  <footer>
    <span>Revevo · Not affiliated with Vevo.</span>
    <Button variant="text" iconType="full" href="https://github.com/glomatico/revevo"
      target="_blank" rel="noreferrer" aria-label="Revevo on GitHub"><Icon path={mdiGithub} /></Button>
  </footer>
{/if}

<style>
  main.embed { display: grid; width: 100%; min-height: 100dvh; max-width: none; padding: 0; margin: 0; background: #000; color: #fff; }
  footer { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
</style>
