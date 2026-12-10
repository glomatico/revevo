<script lang="ts">
  import { getAbortSignal } from 'svelte';
  import { page } from '$app/state';
  import { searchVideos } from '#lib/api/vevo.ts';
  import { createVideoPages } from '#lib/api/video-pages.ts';
  import { preferences } from '#lib/preferences.ts';
  import VideoCards from '#lib/VideoCards.svelte';
  import PageTail from '#lib/PageTail.svelte';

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
<PageTail pages={results} loadingLabel="Searching" errorLabel="Search failed" />
{#if $results.complete && !$results.videos.length}<p>No videos found.</p>{/if}
