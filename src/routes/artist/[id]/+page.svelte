<script lang="ts">
  import { getAbortSignal } from 'svelte';
  import { page } from '$app/state';
  import { SelectOutlined } from 'm3-svelte';
  import { createArtistVideos, sortArtistVideos, type ArtistSort } from '#lib/artist-videos.ts';
  import { preferences } from '#lib/preferences.ts';
  import ArtistActions from '#lib/ArtistActions.svelte';
  import ArtistPortrait from '#lib/ArtistPortrait.svelte';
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
    <ArtistPortrait thumbnail={artist.thumbnail} />
    <div>
      <h1>{artist.name}</h1>
      <p>{artist.count.toLocaleString()} {artist.count === 1 ? 'video' : 'videos'}{artist.views == null ? '' : ` · ${artist.views.toLocaleString()} views`}</p>
      {#key pages}
        <ArtistActions artistId={page.params.id!} title={artist.name} explicit={includeExplicit} />
      {/key}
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
<PageTail {pages} loadingLabel="Loading artist videos" errorLabel="Couldn’t load artist videos" />

<style>
  header { display: flex; align-items: center; gap: 1.25rem; --portrait-size: clamp(5rem, 14vw, 8rem); }
  h1, p { margin: .25rem 0; overflow-wrap: anywhere; }
  p { color: var(--muted); }
  .video-heading { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: .75rem; margin-top: 1.25rem; }
</style>
