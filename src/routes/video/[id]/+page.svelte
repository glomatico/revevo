<script lang="ts">
  import { getAbortSignal, onDestroy } from 'svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import { LinearProgress } from 'm3-svelte';
  import { page } from '$app/state';
  import { afterNavigate, goto } from '$app/navigation';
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
  let requestedVideo = $state<string>();
  afterNavigate(({ type }) => { requestedVideo = type === 'goto' ? page.state.playVideo : undefined; });
  let playlist = $derived(page.url.searchParams.get('p'));
  let details = $derived(getVideo(id, getAbortSignal()));
  let pages = $derived(queue.open(id, playlist));
  let position = $derived($pages.videos.findIndex(video => video.id === id));
  const queueTotal = $derived($pages.complete ? $pages.videos.length : $pages.firstPage?.itemsCount);
  let canAdvance = $derived((position >= 0 && position + 1 < $pages.videos.length) || (!$pages.complete && !$pages.error));
  let active = true;
  const desktop = new MediaQuery('(min-width: 960px)');
  let desktopTheater = $state(false);
  const theater = $derived(!desktop.current || desktopTheater);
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

<div class="watch" class:theater>
  <section class="video-column" aria-label="Video">
    {#await details}
      <div class="stage player-placeholder"><LoadingSpinner label="Loading video" /></div>
    {:then video}
      {#if video && !(video.explicit && $preferences.hideExplicit)}
        {#key video.id}
          <div class="stage">
            <VideoPlayer {video} {canAdvance} playRequested={requestedVideo === video.id} onnext={advance} {theater}
              ontoggleTheater={desktop.current ? () => { desktopTheater = !desktopTheater; } : undefined} />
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
    <p class="eyebrow">Up next</p>
    {#if $pages.firstPage?.title}
      <h2>
        {#if playlist}<a href={`/playlist/${encodeURIComponent(playlist)}`}>{$pages.firstPage.title}</a>
        {:else}{$pages.firstPage.title}{/if}
      </h2>
      {#if playlist && position >= 0}
        {@const current = position + 1}
        {@const positionLabel = `Video ${current.toLocaleString()}${queueTotal != null ? ` of ${queueTotal.toLocaleString()}` : ''}`}
        <div class="queue-position">
          <span>{positionLabel}</span>
          {#if queueTotal != null && queueTotal >= current}
            <div aria-hidden="true">
              <LinearProgress height={3} percent={100 * current / queueTotal} aria-label={positionLabel} />
            </div>
          {/if}
        </div>
      {/if}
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
  aside h2 { margin: .2rem 0; }
  aside h2 a { color: inherit; }
  .queue-position { display: grid; gap: .375rem; margin: 0 0 1rem; color: var(--muted); font-variant-numeric: tabular-nums; }
  @media (prefers-reduced-motion: reduce) { .queue-position { --m3-easing-fast: 0s; } }
  .player-placeholder {
    display: grid; place-items: center; width: 100%; max-height: var(--watch-player-max-height, none);
    aspect-ratio: 16 / 9; background: #000; color-scheme: dark; border-radius: var(--watch-player-radius, var(--card-shape));
  }
  :global(main:has(.watch.theater)) { max-width: none; padding-inline: 0; padding-top: 0; }
  .watch.theater { --watch-player-max-height: 77dvh; --watch-player-radius: 0px; gap: 1rem 0; }
  .theater .video-column { display: contents; }
  .theater .stage { grid-column: 1 / -1; }
  @media (min-width: 960px) {
    .watch.theater {
      grid-template-columns: minmax(1rem, 1fr) minmax(0, 52rem) minmax(16rem, 24rem) minmax(1rem, 1fr);
    }
    .theater .metadata { grid-column: 2; padding-right: 2rem; }
    .theater aside { grid-column: 3; }
  }
  @media (width < 960px) {
    .watch { grid-template-columns: minmax(0, 1fr); }
    .metadata, aside { min-width: 0; margin-inline: clamp(1rem, 4vw, 3rem); }
  }
</style>
