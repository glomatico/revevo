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
    <div class="portrait"><ArtistPortrait thumbnail={artist.thumbnail} /></div>
    <div class="identity">
      <h1>{artist.name}</h1>
      <p>
        <span>{artist.count.toLocaleString()} {artist.count === 1 ? 'video' : 'videos'}</span>
        {#if artist.views != null}<span>{artist.views.toLocaleString()} views</span>{/if}
      </p>
    </div>
    <div class="artist-actions">
      {#key pages}
        <ArtistActions artistId={page.params.id!} title={artist.name} explicit={includeExplicit}
          youtubeChannelId={artist.youtubeChannelId} />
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
  header { display: grid; grid-template-columns: auto minmax(0, 1fr); grid-template-areas: "portrait identity" "portrait actions"; align-items: center; gap: .75rem 1.25rem; --portrait-size: clamp(5rem, 14vw, 8rem); }
  .portrait { grid-area: portrait; }
  .identity { grid-area: identity; min-width: 0; }
  .artist-actions { grid-area: actions; min-width: 0; }
  h1, p { margin: 0; overflow-wrap: anywhere; }
  p { display: flex; flex-wrap: wrap; gap: .15rem .75rem; margin-top: .35rem; color: var(--muted); }
  .video-heading { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: .75rem; margin-top: 1.25rem; }
  @media (max-width: 40rem) {
    header { grid-template-columns: minmax(0, 1fr); grid-template-areas: "portrait" "identity" "actions"; row-gap: 1rem; text-align: center; --portrait-size: min(11.25rem, 60vw); }
    .portrait { justify-self: center; }
    h1 { font-size: clamp(1.5rem, 6vw, 2rem); }
    p { justify-content: center; }
  }
</style>
