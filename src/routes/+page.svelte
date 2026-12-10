<script lang="ts">
  import { getAbortSignal } from 'svelte';
  import { getFeatured } from '#lib/api/vevo.ts';
  import { preferences } from '#lib/preferences.ts';
  import VideoCards from '#lib/VideoCards.svelte';
  let explicit = $derived(!$preferences.hideExplicit);
  let featured = $derived(getFeatured(explicit, getAbortSignal()));
</script>

<svelte:head><title>Discover · Revevo</title></svelte:head>
<h1>Discover music videos</h1>
{#await featured}
  <p role="status">Loading featured videos…</p>
{:then sections}
  {#each sections as section}
    <section><h2>{section.title}</h2><VideoCards videos={section.videos} /></section>
  {:else}
    <p>No featured videos available. Search for a video above.</p>
  {/each}
{:catch error}
  <p role="alert">Couldn’t load featured videos: {error.message}</p>
{/await}
