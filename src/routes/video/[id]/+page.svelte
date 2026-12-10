<script lang="ts">
  import { getAbortSignal, onDestroy } from 'svelte';
  import { MediaQuery } from 'svelte/reactivity';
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
  import PageTail from '#lib/PageTail.svelte';

  const includeExplicit = $derived(!$preferences.hideExplicit);
  const queue = $derived(createPlayQueue(includeExplicit));
  let id = $derived(page.params.id!);
  let playlist = $derived(page.url.searchParams.get('p'));
  let details = $derived(getVideo(id, getAbortSignal()));
  let pages = $derived(queue.open(id, playlist));
  let position = $derived($pages.videos.findIndex(video => video.id === id));
  let canAdvance = $derived((position >= 0 && position + 1 < $pages.videos.length) || (!$pages.complete && !$pages.error));
  let active = true;
  const desktop = new MediaQuery('(min-width: 960px)');
  let theater = $state(false);
  $effect(() => { if (!desktop.current) theater = false; });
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

<div class="watch" class:theater={desktop.current && theater}>
  <section class="video-column" aria-label="Video">
    {#await details}
      <div class="stage player-placeholder"><LoadingSpinner label="Loading video" /></div>
    {:then video}
      {#if video && !(video.explicit && $preferences.hideExplicit)}
        {#key video.id}
          <div class="stage">
            <VideoPlayer {video} {canAdvance} onnext={advance} theater={desktop.current && theater}
              ontoggleTheater={desktop.current ? () => { theater = !theater; } : undefined} />
          </div>
          <div class="metadata"><VideoDetails {video} /></div>
        {/key}
      {:else}
        <h1 class="stage">Video unavailable</h1>
      {/if}
    {:catch error}
      <p class="stage" role="alert">Couldn’t load video: {error.message}</p>
    {/await}
  </section>
  <aside aria-label="Play queue">
    <p class="eyebrow">Up text</p>
    {#if $pages.firstPage?.title}
      <h2>{$pages.firstPage.title}</h2>
    {:else if $pages.loading}
      <LoadingSpinner label="Loading queue" />
    {/if}
    <VideoCards videos={$pages.videos} {playlist} current={id} />
    <PageTail {pages} loadingLabel="Loading queue" errorLabel="Couldn’t load queue" showSpinner={!!$pages.firstPage?.title} />
    {#if $pages.complete && !$pages.videos.length}<p>No videos in this queue.</p>{/if}
  </aside>
</div>

<style>
  .watch { display: grid; grid-template-columns: minmax(0, 2.2fr) minmax(16rem, 1fr); gap: 2rem; }
  .eyebrow { margin: 0; font-size: .8125rem; font-weight: 600; letter-spacing: .04em; color: var(--primary); }
  aside h2 { margin: .2rem 0 1rem; }
  .player-placeholder {
    display: grid; place-items: center; width: 100%; height: var(--watch-player-height, auto);
    aspect-ratio: 16 / 9; background: #080809; border-radius: var(--watch-player-radius, var(--card-shape));
  }
  @media (min-width: 960px) {
    :global(main:has(.watch.theater)) { max-width: none; padding-inline: 0; padding-top: 0; }
    .watch.theater {
      --watch-player-height: min(77dvh, 56.25vw); --watch-player-radius: 0px;
      grid-template-columns: minmax(1rem, 1fr) minmax(0, 52rem) minmax(16rem, 24rem) minmax(1rem, 1fr); column-gap: 0; row-gap: 1rem;
    }
    .theater .video-column { display: contents; }
    .theater .stage { grid-column: 1 / -1; }
    .theater .metadata { grid-column: 2; padding-right: 2rem; }
    .theater aside { grid-column: 3; }
  }
  @media (max-width: 52rem) { .watch { grid-template-columns: minmax(0, 1fr); } }
</style>
