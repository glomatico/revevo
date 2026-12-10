<script lang="ts">
  import { getAbortSignal } from 'svelte';
  import { getHomePage, getPlaylistPage, popularPlaylistId } from '#lib/api/vevo.ts';
  import { createPages } from '#lib/api/pages.ts';
  import { preferences } from '#lib/preferences.ts';
  import HomeShelf from '#lib/HomeShelf.svelte';
  import LoadingSpinner from '#lib/LoadingSpinner.svelte';
  import PageTail from '#lib/PageTail.svelte';

  const includeExplicit = $derived(!$preferences.hideExplicit);
  const popular = $derived(getPlaylistPage(popularPlaylistId, 0, includeExplicit, getAbortSignal()));
  const pages = $derived.by(() => {
    const explicit = includeExplicit;
    return createPages((offset, signal) => getHomePage(offset, explicit, signal), getAbortSignal(), page => page.sections);
  });
  $effect(() => { void pages.load(); });
</script>

<svelte:head><title>Discover · Revevo</title></svelte:head>
{#await popular}
  <div class="popular-loading"><LoadingSpinner label="Loading popular videos" /></div>
{:then result}
  {#if result.playlist?.items.length}
    <HomeShelf playlist={result.playlist} twoRows />
  {/if}
{:catch}
  <p class="supporting">Popular videos are unavailable.</p>
{/await}
{#each $pages.items as playlist (playlist.id)}
  <HomeShelf {playlist} />
{/each}
<PageTail {pages} loadingLabel="Loading featured sections" errorLabel="Couldn’t load featured sections" />
{#if $pages.complete && !$pages.items.length}<p>No featured sections available.</p>{/if}

<style>
  .popular-loading { display: grid; place-items: center; min-height: 6rem; }
</style>
