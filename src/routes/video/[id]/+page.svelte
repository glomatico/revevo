<script lang="ts">
  import { getAbortSignal, onDestroy } from 'svelte';
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { getVideo } from '#lib/api/vevo.ts';
  import { createPlayQueue } from '#lib/play-queue.ts';
  import { preferences } from '#lib/preferences.ts';
  import { videoHref } from '#lib/playback.ts';
  import VideoCards from '#lib/VideoCards.svelte';
  import VideoPlayer from '#lib/VideoPlayer.svelte';
  import VideoDetails from '#lib/VideoDetails.svelte';
  import LoadingSpinner from '#lib/LoadingSpinner.svelte';
  import { Button } from 'm3-svelte';

  const includeExplicit = $derived(!$preferences.hideExplicit);
  const queue = $derived(createPlayQueue(includeExplicit));
  let id = $derived(page.params.id!);
  let playlist = $derived(page.url.searchParams.get('p'));
  let details = $derived(getVideo(id, getAbortSignal()));
  let pages = $derived(queue.open(id, playlist));
  let position = $derived($pages.videos.findIndex(video => video.id === id));
  let canAdvance = $derived((position >= 0 && position + 1 < $pages.videos.length) || (!$pages.complete && !$pages.error));
  let active = true;
  $effect(() => {
    const session = queue;
    return () => session.dispose();
  });
  onDestroy(() => { active = false; });

  async function advance() {
    const from = page.url.href;
    const session = queue;
    const next = await session.next(id);
    if (active && next && session === queue && page.url.href === from) await goto(videoHref(next.id, playlist));
  }
</script>

<div class="watch">
  <section aria-label="Video">
    {#await details}
      <div class="loading player-placeholder"><LoadingSpinner label="Loading video" /></div>
    {:then video}
      {#if video && !(video.explicit && $preferences.hideExplicit)}
        {#key video.id}
          <VideoPlayer {video} {canAdvance} onnext={advance} />
          <VideoDetails {video} />
        {/key}
      {:else}
        <h1>Video unavailable</h1>
      {/if}
    {:catch error}
      <p role="alert">Couldn’t load video: {error.message}</p>
    {/await}
  </section>
  <aside aria-label="Play queue">
    <p class="eyebrow">Up text</p>
    {#if $pages.title}
      <h2>{$pages.title}</h2>
    {:else if $pages.loading}
      <LoadingSpinner label="Loading queue" />
    {/if}
    <VideoCards videos={$pages.videos} {playlist} current={id} />
    {#if $pages.error}<p role="alert">Couldn’t load queue: {$pages.error}</p>{/if}
    {#if $pages.loading && $pages.title}
      <div class="loading"><LoadingSpinner label="Loading queue" /></div>
    {:else if !$pages.loading && !$pages.complete}
      <Button onclick={() => pages.load()}>{$pages.error ? 'Retry' : 'Load more'}</Button>
    {:else if $pages.complete && !$pages.videos.length}
      <p>No videos in this queue.</p>
    {/if}
  </aside>
</div>

<style>
  .watch { display: grid; grid-template-columns: minmax(0, 2.2fr) minmax(16rem, 1fr); gap: 2rem; }
  .eyebrow { margin: 0; font-size: .8125rem; font-weight: 600; letter-spacing: .04em; color: var(--primary); }
  aside h2 { margin: .2rem 0 1rem; }
  .loading { display: grid; place-items: center; min-height: 64px; }
  .player-placeholder { aspect-ratio: 16 / 9; background: var(--container); border-radius: var(--card-shape); }
  @media (max-width: 52rem) { .watch { grid-template-columns: minmax(0, 1fr); } }
</style>
