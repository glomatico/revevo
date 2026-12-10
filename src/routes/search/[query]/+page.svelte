<script lang="ts">
  import { getAbortSignal } from 'svelte';
  import { get } from 'svelte/store';
  import { TabsLink } from 'm3-svelte';
  import { page } from '$app/state';
  import { searchArtists, searchVideos } from '#lib/api/vevo.ts';
  import { createPages } from '#lib/api/pages.ts';
  import { preferences } from '#lib/preferences.ts';
  import ArtistCards from '#lib/ArtistCards.svelte';
  import VideoCards from '#lib/VideoCards.svelte';
  import PageTail from '#lib/PageTail.svelte';

  const includeExplicit = $derived(!$preferences.hideExplicit);
  const query = $derived(page.params.query!);
  const tab = $derived(page.url.searchParams.get('t') === 'artists' ? 'artists' : 'videos');
  const tabs = $derived([
    { name: 'Videos', value: 'videos', href: page.url.pathname },
    { name: 'Artists', value: 'artists', href: `${page.url.pathname}?t=artists` }
  ]);
  const results = $derived.by(() => {
    const term = query;
    const explicit = includeExplicit;
    const signal = getAbortSignal();
    return {
      videos: createPages((offset, signal) => searchVideos(term, offset, explicit, signal), signal, page => page.videos),
      artists: createPages((offset, signal) => searchArtists(term, offset, explicit, signal), signal, page => page.items)
    };
  });
  const videos = $derived(results.videos);
  const artists = $derived(results.artists);
  $effect(() => {
    if (tab === 'artists') {
      if (!get(artists).firstPage) void artists.load();
    } else if (!get(videos).firstPage) void videos.load();
  });
</script>

<svelte:head><title>Search results for “{query}” · Revevo</title></svelte:head>
<h1>Search results for “{query}”</h1>
<nav aria-label="Search result types"><TabsLink items={tabs} {tab} data-sveltekit-noscroll /></nav>
{#if tab === 'artists'}
  <ArtistCards artists={$artists.items} />
  <PageTail pages={artists} loadingLabel="Searching artists" errorLabel="Artist search failed" />
  {#if $artists.complete && !$artists.items.length}<p>No artists found.</p>{/if}
{:else}
  <VideoCards videos={$videos.items} />
  <PageTail pages={videos} loadingLabel="Searching videos" errorLabel="Video search failed" />
  {#if $videos.complete && !$videos.items.length}<p>No videos found.</p>{/if}
{/if}
