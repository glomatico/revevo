<script lang="ts">
  import { getAbortSignal } from 'svelte';
  import { page } from '$app/state';
  import { searchVideos } from '#lib/api/vevo.ts';
  import { createVideoPages } from '#lib/api/video-pages.ts';
  import { preferences } from '#lib/preferences.ts';
  import VideoCards from '#lib/VideoCards.svelte';

  const includeExplicit = $derived(!$preferences.hideExplicit);
  const results = $derived.by(() => {
    const query = page.params.query!;
    const explicit = includeExplicit;
    return createVideoPages((offset, signal) => searchVideos(query, offset, explicit, signal), getAbortSignal());
  });
  $effect(() => { void results.load(); });
</script>

<svelte:head><title>{page.params.query} · Revevo</title></svelte:head>
<h1>Videos for “{page.params.query}”</h1>
<VideoCards videos={$results.videos} />
{#if $results.error}<p role="alert">Search failed: {$results.error}</p>{/if}
{#if $results.loading}
  <p role="status">Searching…</p>
{:else if !$results.complete}
  <button onclick={() => results.load()}>{$results.error ? 'Retry' : 'Load more videos'}</button>
{:else if !$results.videos.length}
  <p>No videos found.</p>
{/if}
