<script lang="ts">
  import { getAbortSignal } from 'svelte';
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { mdiPlay } from '@mdi/js';
  import { Button } from 'm3-svelte';
  import { collectionHref } from './collection';
  import { videoHref } from './playback';
  import Icon from './Icon.svelte';
  import ShareButton from './ShareButton.svelte';
  import { getPlaylistPage } from '#lib/api/vevo.ts';
  import { createPages } from '#lib/api/pages.ts';
  import { preferences } from '#lib/preferences.ts';
  import CollectionCards from '#lib/CollectionCards.svelte';
  import PageTail from '#lib/PageTail.svelte';

  let { kind }: { kind: 'playlist' | 'section' } = $props();
  const label = $derived(kind === 'section' ? 'Section' : 'Playlist');
  const includeExplicit = $derived(!$preferences.hideExplicit);
  const pages = $derived.by(() => {
    const id = page.params.id!;
    const explicit = includeExplicit;
    return createPages((offset, signal) => getPlaylistPage(id, offset, explicit, signal), getAbortSignal(),
      page => page.playlist?.items ?? []);
  });
  const playlist = $derived($pages.firstPage?.playlist);
  const correctRoute = $derived(kind === (playlist?.type === 'playlist' ? 'section' : 'playlist'));
  const firstVideo = $derived($pages.items[0]?.video);
  $effect(() => { void pages.load(); });
  $effect(() => {
    if (playlist && !correctRoute) {
      void goto(collectionHref(playlist) + page.url.search + page.url.hash, { replaceState: true });
    }
  });
</script>

<svelte:head><title>{playlist?.title ?? label} · Revevo</title></svelte:head>
{#if playlist && correctRoute}
  <header>
    {#if playlist.thumbnail}<img src={playlist.thumbnail} alt="" />{/if}
    <div>
      <h1>{playlist.title}</h1>
      <p class="supporting">{playlist.itemsCount.toLocaleString()} {playlist.type === 'video' ? 'video' : 'playlist'}{playlist.itemsCount === 1 ? '' : 's'}</p>
      {#if kind === 'playlist'}
        <div class="actions">
          <Button iconType="left" disabled={!firstVideo} onclick={() => {
            if (firstVideo) void goto(videoHref(firstVideo.id, playlist.id), { state: { playVideo: firstVideo.id } });
          }}><Icon path={mdiPlay} /> Play</Button>
          <ShareButton title={playlist.title} kind="playlist" />
        </div>
      {/if}
      {#if playlist.description}<p>{playlist.description}</p>{/if}
    </div>
  </header>
  <CollectionCards {playlist} items={$pages.items} />
  {#if $pages.complete && !$pages.items.length}<p>No items available in this {kind}.</p>{/if}
{:else if $pages.complete && !playlist}
  <h1>{label} not found</h1>
{/if}
<PageTail {pages} loadingLabel={`Loading ${kind}`} errorLabel={`Couldn’t load ${kind}`} />

<style>
  header { display: flex; align-items: center; gap: 1.5rem; }
  .actions { display: flex; flex-wrap: wrap; gap: .5rem; margin-block: .75rem; }
  img { width: min(32%, 16rem); aspect-ratio: 16/9; object-fit: cover; border-radius: var(--card-shape); }
  h1, p { margin: .35rem 0; overflow-wrap: anywhere; }
  @media (max-width: 34rem) { header { display: grid; gap: .5rem; } img { width: min(100%, 20rem); } }
</style>
