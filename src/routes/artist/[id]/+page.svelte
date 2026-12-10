<script lang="ts">
  import { getAbortSignal } from 'svelte';
  import { page } from '$app/state';
  import { SelectOutlined } from 'm3-svelte';
  import { createArtistVideos, sortArtistVideos, type ArtistSort } from '#lib/artist-videos.ts';
  import { preferences } from '#lib/preferences.ts';
  import PageTail from '#lib/PageTail.svelte';
  import VideoCards from '#lib/VideoCards.svelte';

  const includeExplicit = $derived(!$preferences.hideExplicit);
  const pages = $derived(createArtistVideos(page.params.id!, includeExplicit, getAbortSignal()));
  const options = [
    { value: 'original', text: 'Original order' }, { value: 'views', text: 'Views' },
    { value: 'date', text: 'Release date' }, { value: 'a-z', text: 'A–Z' }
  ];
  let sort = $state<ArtistSort>('original');
  const fullList = $derived(sort !== 'original');
  const videos = $derived(fullList && !$pages.complete ? [] : sortArtistVideos($pages.videos, sort));
  const artist = $derived($pages.firstPage?.artist);
  $effect(() => { pages.setLoadAll(fullList); });
</script>

<svelte:head><title>{artist?.name ?? 'Artist'} · Revevo</title></svelte:head>
{#if artist}
  <header>
    {#if artist.thumbnail}<img src={artist.thumbnail} width="128" height="128" alt="" />{/if}
    <div>
      <h1>{artist.name}</h1>
      <p>{artist.count.toLocaleString()} {artist.count === 1 ? 'video' : 'videos'}{#if artist.views != null} · {artist.views.toLocaleString()} views{/if}</p>
    </div>
  </header>
  <div class="video-heading">
    <h2>Music videos</h2>
    <SelectOutlined label="Sort by" {options} bind:value={sort} />
  </div>
  <VideoCards {videos} />
  {#if $pages.complete && !$pages.videos.length}<p>No videos available.</p>{/if}
{:else if $pages.complete}
  <h1>Artist not found</h1>
{/if}
{#if fullList && artist && !$pages.complete && !$pages.error}
  <p role="status">Loading videos to sort: {$pages.videos.length.toLocaleString()} of {artist.count.toLocaleString()}</p>
{/if}
<PageTail {pages} loadingLabel="Loading artist videos" errorLabel="Couldn’t load artist videos" />

<style>
  header { display: flex; align-items: center; gap: 1.25rem; }
  img { width: clamp(5rem, 14vw, 8rem); height: auto; aspect-ratio: 1; object-fit: cover; border-radius: 50%; }
  h1, p { margin: .25rem 0; overflow-wrap: anywhere; }
  p { color: var(--muted); }
  .video-heading { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: .75rem; margin-top: 1.25rem; }
</style>
