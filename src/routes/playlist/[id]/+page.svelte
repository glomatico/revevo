<script lang="ts">
  import { getAbortSignal } from 'svelte';
  import { page } from '$app/state';
  import { getPlaylistPage } from '#lib/api/vevo.ts';
  import { createPages } from '#lib/api/pages.ts';
  import { preferences } from '#lib/preferences.ts';
  import CollectionCards from '#lib/CollectionCards.svelte';
  import PageTail from '#lib/PageTail.svelte';

  const includeExplicit = $derived(!$preferences.hideExplicit);
  const pages = $derived.by(() => {
    const id = page.params.id!;
    const explicit = includeExplicit;
    return createPages((offset, signal) => getPlaylistPage(id, offset, explicit, signal), getAbortSignal(),
      page => page.playlist?.items ?? []);
  });
  const playlist = $derived($pages.firstPage?.playlist);
  $effect(() => { void pages.load(); });
</script>

<svelte:head><title>{playlist?.title ?? 'Playlist'} · Revevo</title></svelte:head>
{#if playlist}
  <header>
    {#if playlist.thumbnail}<img src={playlist.thumbnail} alt="" />{/if}
    <div>
      <h1>{playlist.title}</h1>
      <p class="supporting">{playlist.itemsCount.toLocaleString()} {playlist.type === 'video' ? 'video' : 'playlist'}{playlist.itemsCount === 1 ? '' : 's'}</p>
      {#if playlist.description}<p>{playlist.description}</p>{/if}
    </div>
  </header>
  <CollectionCards {playlist} items={$pages.items} />
  {#if $pages.complete && !$pages.items.length}<p>No items available in this playlist.</p>{/if}
{:else if $pages.complete}
  <h1>Playlist not found</h1>
{/if}
<PageTail {pages} loadingLabel="Loading playlist" errorLabel="Couldn’t load playlist" />

<style>
  header { display: flex; align-items: center; gap: 1.5rem; }
  img { width: min(32%, 16rem); aspect-ratio: 16/9; object-fit: cover; border-radius: var(--card-shape); }
  h1, p { margin: .35rem 0; overflow-wrap: anywhere; }
  @media (max-width: 34rem) { header { display: grid; gap: .5rem; } img { width: min(100%, 20rem); } }
</style>
