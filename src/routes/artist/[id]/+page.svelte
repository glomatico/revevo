<script lang="ts">
  import { getAbortSignal } from 'svelte';
  import { page } from '$app/state';
  import { getArtistPage } from '#lib/api/vevo.ts';
  import { createVideoPages } from '#lib/api/video-pages.ts';
  import { preferences } from '#lib/preferences.ts';
  import PageTail from '#lib/PageTail.svelte';
  import VideoCards from '#lib/VideoCards.svelte';

  const includeExplicit = $derived(!$preferences.hideExplicit);
  const pages = $derived.by(() => {
    const id = page.params.id!;
    const explicit = includeExplicit;
    return createVideoPages((offset, signal) => getArtistPage(id, offset, explicit, signal), getAbortSignal());
  });
  const artist = $derived($pages.firstPage?.artist);
  $effect(() => { void pages.load(); });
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
  <h2>Music videos</h2>
  <VideoCards videos={$pages.videos} />
  {#if $pages.complete && !$pages.videos.length}<p>No videos available.</p>{/if}
{:else if $pages.complete}
  <h1>Artist not found</h1>
{/if}
<PageTail {pages} loadingLabel="Loading artist videos" errorLabel="Couldn’t load artist videos" />

<style>
  header { display: flex; align-items: center; gap: 1.25rem; }
  img { width: clamp(5rem, 14vw, 8rem); height: auto; aspect-ratio: 1; object-fit: cover; border-radius: 50%; }
  h1, p { margin: .25rem 0; overflow-wrap: anywhere; }
  p { color: var(--muted); }
</style>
