<script lang="ts">
  import 'vidstack/player';
  import 'vidstack/player/ui';
  import 'vidstack/player/styles/base.css';
  import 'vidstack/player/styles/default/captions.css';
  import 'vidstack/player/styles/default/poster.css';
  import { getAbortSignal } from 'svelte';
  import { isHLSProvider, TextTrack, type MediaProviderChangeEvent, type MediaTextTrackChangeRequestEvent, type MediaVolumeChangeEvent } from 'vidstack';
  import type { MediaPlayerElement } from 'vidstack/elements';
  import { mdiPlay, mdiPause, mdiVolumeHigh, mdiVolumeOff, mdiClosedCaptionOutline, mdiFullscreen, mdiFullscreenExit, mdiSkipNext, mdiTune, mdiRectangleOutline, mdiCast, mdiCastConnected, mdiPictureInPictureBottomRightOutline, mdiPictureInPictureBottomRight, mdiOpenInNew } from '@mdi/js';
  import { Button } from 'm3-svelte';
  import { mp4QualitySources, streamUrls, videoHref } from './playback';
  import { getCaptionText, type Video } from './api/vevo';
  import { preferences, playerStorage } from './preferences';
  import LoadingSpinner from './LoadingSpinner.svelte';
  import PlayerOptions from './PlayerOptions.svelte';
  import { trackMediaSession, setMediaSessionNext } from './media-session';
  import { webLink } from './video-metadata';

  let { video, canAdvance, playRequested, onnext, theater, ontoggleTheater, embedded = false }: {
    video: Video; canAdvance: boolean; playRequested: boolean; onnext: () => void; theater: boolean; ontoggleTheater?: () => void;
    embedded?: boolean;
  } = $props();
  let playbackMethod = $derived(embedded ? 'hls' : $preferences.playbackMethod);
  let artist = $derived([...new Set(video.artists.flatMap(({ artist }) => artist?.name ? [artist.name] : []))].join(', '));
  let artwork = $derived(webLink(video.thumbnail) ? [{ src: video.thumbnail }] : []);
  let sources = $derived(streamUrls(video, playbackMethod));
  let source = $derived<string | undefined>(sources[0]);
  let playerSource = $derived(source && source !== video.hls ? mp4QualitySources(video, source) : source);
  let player = $state<MediaPlayerElement>();
  let controlsHeight = $state(0);
  let pipReady = $state(false);
  let captionTrack = $state.raw<TextTrack>();
  let enableCaptions = $derived($preferences.enableCaptions);
  const volume = $derived($preferences.volume);
  const muted = $derived($preferences.muted);
  $effect(() => { if (player) return trackMediaSession(player); });
  $effect(() => { if (player) return setMediaSessionNext(canAdvance ? onnext : null); });
  $effect(() => {
    pipReady = false;
    if (!player) return;
    const element = player;
    const update = () => {
      const video = element.querySelector('video');
      pipReady = !!video && video.readyState >= HTMLMediaElement.HAVE_METADATA && video.videoWidth > 0;
    };
    // HLS can report can-play from its manifest before the native video has metadata.
    const events = ['loadedmetadata', 'loadeddata', 'emptied', 'loadstart'];
    for (const event of events) element.addEventListener(event, update, true);
    update();
    return () => { for (const event of events) element.removeEventListener(event, update, true); };
  });
  $effect(() => {
    const url = video.captions?.vtt?.url;
    captionTrack = undefined;
    if (!url) return;
    const signal = getAbortSignal();
    void getCaptionText(url, signal).then(content => {
      if (!content || signal.aborted) return;
      const track = new TextTrack({ kind: 'captions', language: 'en', label: 'English', type: 'vtt', content });
      track.addEventListener('load', () => {
        if (track.cues.length) captionTrack = track;
      }, { once: true, signal });
    });
  });
  $effect(() => {
    const tracks = player?.textTracks;
    const track = captionTrack;
    if (!tracks || !track) return;
    tracks.add(track);
    return () => { tracks.remove(track); };
  });
  $effect(() => {
    if (player && captionTrack) captionTrack.setMode(enableCaptions ? 'showing' : 'disabled');
  });
  function configureProvider(event: MediaProviderChangeEvent) {
    if (isHLSProvider(event.detail)) event.detail.library = () => import('hls.js');
  }
  function rememberCaptions(event: MediaTextTrackChangeRequestEvent) {
    const { index, mode } = event.detail;
    if (player?.textTracks[index]?.kind === 'captions') $preferences.enableCaptions = mode === 'showing';
  }

  function rememberVolume(event: MediaVolumeChangeEvent) {
    // Provider initialization also emits volume changes. Only persist control requests.
    if (!['media-volume-change-request', 'media-mute-request', 'media-unmute-request']
      .some(type => event.triggers.hasType(type))) return;
    const { volume, muted } = event.detail;
    if (volume !== $preferences.volume || muted !== $preferences.muted) {
      preferences.set({ ...$preferences, volume, muted });
    }
  }

  function closeOptions(event: MouseEvent | KeyboardEvent) {
    if (event instanceof KeyboardEvent && event.key !== 'Enter' && event.key !== ' ') return;
    const control = event.currentTarget as HTMLElement;
    if (control.getAttribute('aria-disabled') !== 'true') control.closest<HTMLElement>('[popover]')?.hidePopover();
  }
</script>

<svelte:head><title>{video.title} · Revevo</title></svelte:head>

{#snippet icon(path: string, state = '')}
  <svg class={state} width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d={path} /></svg>
{/snippet}

{#snippet remoteControls(inMenu = false)}
  <div class="group remote" class:menu-actions={inMenu}>
    <media-google-cast-button class="control" role="button" tabindex="0" aria-label="Cast to a device" title="Cast to a device"
      onclick={inMenu ? closeOptions : undefined} onkeydown={inMenu ? closeOptions : undefined}>
      {@render icon(mdiCast, 'off')}{@render icon(mdiCastConnected, 'on')}
      {#if inMenu}<span>Cast to a device</span>{/if}
    </media-google-cast-button>
    <media-pip-button class="control" role="button" tabindex="0" disabled={!pipReady} aria-label="Picture-in-picture" title="Picture-in-picture"
      onclick={inMenu ? closeOptions : undefined} onkeydown={inMenu ? closeOptions : undefined}>
      {@render icon(mdiPictureInPictureBottomRightOutline, 'off')}{@render icon(mdiPictureInPictureBottomRight, 'on')}
      {#if inMenu}<span>Picture-in-picture</span>{/if}
    </media-pip-button>
  </div>
{/snippet}

{#if source}
  {#key source}
    <media-player bind:this={player} class:embedded title={video.title} {artist} {artwork} poster={video.thumbnail ?? ''} src={playerSource} view-type="video" playsinline crossorigin="anonymous"
      style:--player-controls-height={`${controlsHeight}px`}
      autoplay={!embedded && (playRequested || !$preferences.disableAutoplay)} onprovider-change={configureProvider}
      storage={playerStorage} {volume} {muted} onvolume-change={rememberVolume}
      onmedia-text-track-change-request={rememberCaptions}
      onerror={() => { if (source) source = sources[sources.indexOf(source) + 1]; }}
      onended={() => { if (canAdvance && !$preferences.disableAutoplay) onnext(); }}>
      <media-provider>
        <media-poster class="vds-poster" alt={video.title}></media-poster>
        <media-gesture event="pointerup" action="toggle:paused"></media-gesture>
        <media-gesture event="dblpointerup" action="toggle:fullscreen"></media-gesture>
      </media-provider>
      <span class="buffering"><LoadingSpinner label="Buffering video" /></span>
      <media-captions class="vds-captions"></media-captions>
      {#if embedded}
        <header class="embed-header">
          <div class="embed-details">
            <h1 title={video.title}>{video.title}</h1>
            {#if artist}<p title={artist}>{artist}</p>{/if}
          </div>
          <Button variant="tonal" iconType="left" href={videoHref(video.id)} target="_blank" rel="noreferrer"
            aria-label="Open in Revevo (opens in a new tab)" title="Open in Revevo (opens in a new tab)">
            {@render icon(mdiOpenInNew)}<span><span class="open-label">Open in{' '}</span>Revevo</span>
          </Button>
        </header>
      {/if}
      <media-controls hide-on-mouse-leave bind:clientHeight={controlsHeight}>
        <div class="controls">
          <div class="progress">
            <media-time-slider aria-label="Seek" class="slider"><span class="rail"></span></media-time-slider>
            <span class="time"><media-time type="current"></media-time> / <media-time type="duration"></media-time></span>
          </div>
          <div class="row">
            <div class="group transport">
              <media-play-button class="control primary">{@render icon(mdiPlay, 'off')}{@render icon(mdiPause, 'on')}</media-play-button>
              {#if !embedded}<Button variant="text" iconType="full" aria-label="Next video" disabled={!canAdvance} onclick={onnext}>{@render icon(mdiSkipNext)}</Button>{/if}
            </div>
            <div class="group audio">
              <media-mute-button class="control">{@render icon(mdiVolumeHigh, 'on')}{@render icon(mdiVolumeOff, 'off')}</media-mute-button>
              <media-volume-slider aria-label="Volume" class="slider volume"><span class="rail"></span></media-volume-slider>
            </div>
            <div class="group view">
              {#if captionTrack}<media-caption-button class="control">{@render icon(mdiClosedCaptionOutline)}</media-caption-button>{/if}
              <Button variant="text" iconType="full" type="button" popovertarget="player-options" aria-label="Player settings">{@render icon(mdiTune)}</Button>
              <div popover="auto" id="player-options" ontoggle={event => {
                if (event.newState === 'open') player?.controls.pause();
                else player?.controls.resume();
              }}>
                {#if player}<PlayerOptions {player} />{/if}
                {@render remoteControls(true)}
              </div>
              {@render remoteControls()}
              {#if ontoggleTheater}
                <span class="theater-button"><Button variant="text" iconType="full" aria-label="Theater mode" aria-pressed={theater}
                  title={theater ? 'Exit theater mode' : 'Theater mode'} onclick={ontoggleTheater}>{@render icon(mdiRectangleOutline)}</Button></span>
              {/if}
              <media-fullscreen-button class="control">{@render icon(mdiFullscreen, 'off')}{@render icon(mdiFullscreenExit, 'on')}</media-fullscreen-button>
            </div>
          </div>
        </div>
      </media-controls>
    </media-player>
  {/key}
{:else}
  <p role="alert">{video.unavailable ? 'Vevo marks this video as unavailable.' : 'No playable stream is available.'}</p>
{/if}

<style>
  media-player {
    display: flex; width: 100%; max-height: var(--watch-player-max-height, none); aspect-ratio: 16 / 9; overflow: hidden;
    border-radius: var(--watch-player-radius, var(--card-shape)); background: #000;
    --media-cue-font-size: clamp(.75rem, min(var(--media-width, 0px) * .025, var(--media-height, 0px) * .045), 2rem);
  }
  media-player:global([data-fullscreen]) { width: 100%; height: 100%; max-height: none; aspect-ratio: auto; border-radius: 0; }
  media-provider { height: 100%; min-height: 0; }
  media-provider :global(video) { height: 100%; object-fit: contain; background: #000; }
  media-gesture { display: block; position: absolute; inset: 0; }
  .buffering { display: none; position: absolute; inset: 0; place-items: center; pointer-events: none; z-index: 1; color-scheme: dark; }
  media-player:not(:global([data-can-play])) .buffering, media-player:global([data-buffering]) .buffering { display: grid; }
  .vds-captions { bottom: .5rem; }
  media-player:global([data-controls]) .vds-captions,
  media-player:global([data-paused]) .vds-captions { bottom: calc(var(--player-controls-height, 88px) + .5rem); }
  media-controls { display: block; container-type: inline-size; position: absolute; inset: auto 0 0; z-index: 2; opacity: 0; visibility: hidden; transition: opacity .16s, visibility .16s; }
  media-controls:global([data-visible]), media-player:global([data-paused]) media-controls,
  media-controls:has(:popover-open) { opacity: 1; visibility: visible; }
  .embed-header {
    position: absolute; inset: 0 0 auto; z-index: 2; display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: .75rem;
    padding: .75rem clamp(.75rem, 2vw, 1.25rem) 1.5rem; color: #fff; color-scheme: dark;
    background: linear-gradient(#000d, #0009 70%, transparent); opacity: 0; visibility: hidden; transition: opacity .16s, visibility .16s;
  }
  media-player:global([data-controls]) .embed-header, media-player:global([data-paused]) .embed-header,
  media-player:not(:global([data-can-play])) .embed-header, .embed-header:focus-within { opacity: 1; visibility: visible; }
  .embed-details { min-width: 0; }
  .embed-details h1, .embed-details p { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .embed-details h1 { margin: 0; font-size: clamp(1rem, 2.5vw, 1.25rem); font-weight: 600; line-height: 1.3; }
  .embed-details p { margin: .125rem 0 0; font-size: .875rem; line-height: 1.4; color: #ddd; }
  .embed-header :global(a) { min-height: 44px; white-space: nowrap; }
  .controls { pointer-events: auto; padding: .15rem clamp(.5rem, 1.4vw, 1.25rem) .5rem; background: color-mix(in srgb, var(--container) 94%, transparent); color: var(--on-surface); cursor: auto; }
  .progress, .group { display: flex; align-items: center; gap: .35rem; }
  .progress { gap: 1rem; }
  .progress media-time-slider { flex: 1; min-width: 0; height: 36px; }
  .row { display: flex; gap: 1rem; align-items: center; }
  .view { margin-inline-start: auto; max-width: 100%; justify-content: flex-end; }
  .remote:not(:has(:global([data-supported]))), .remote .control:not(:global([data-supported])) { display: none; }
  .remote .control:global([aria-disabled="true"]) { opacity: .5; cursor: not-allowed; }
  .remote.menu-actions { display: none; gap: .25rem; margin-top: 1rem; padding-top: .75rem; border-top: 1px solid var(--outline); }
  .remote.menu-actions .control {
    grid-template-columns: 24px minmax(0, 1fr); gap: .75rem; justify-items: start; text-align: start;
    width: 100%; height: auto; padding: .5rem .75rem; border-radius: var(--m3-shape-medium); font-size: .875rem;
  }
  .row :global(button), .control { min-width: 44px; min-height: 44px; }
  .theater-button { display: inline-flex; }
  .audio { gap: 0; }
  .volume { width: 0; flex: none; margin-inline-start: 0; overflow: hidden; opacity: 0; pointer-events: none; }
  .audio:hover .volume, .audio:has(:focus-visible) .volume, .volume:global([data-dragging]) {
    width: clamp(3rem, 6vw, 6rem); margin-inline-start: .35rem; opacity: 1; pointer-events: auto;
  }
  .audio:has(:focus-visible) .volume { transition: none; }
  media-player:global([data-fullscreen]) .theater-button { display: none; }
  .control { border-radius: 50%; background: transparent; color: inherit; padding: 0; display: grid; place-items: center; cursor: pointer; width: 48px; height: 48px; flex: none; }
  .control:hover, media-caption-button:global([data-active]),
  .remote .control:global([data-active]) { background: color-mix(in srgb, var(--primary) 16%, var(--container)); }
  .primary { background: var(--primary); color: var(--on-primary); }
  .primary:hover { background: color-mix(in srgb, var(--primary) 90%, var(--on-primary)); }
  .time { font-variant-numeric: tabular-nums; font-size: .875rem; white-space: nowrap; }
  .slider { height: 48px; display: flex; align-items: center; cursor: pointer; touch-action: none; }
  #player-options {
    padding: 1rem; min-width: 12rem; max-width: calc(100vw - 2rem); max-height: calc(100dvh - 2rem); overflow: auto;
    border: 1px solid var(--outline); border-radius: var(--card-shape); background: var(--container); color: var(--on-surface);
  }
  @supports (position-area: top) {
    #player-options { position-area: top span-left; justify-self: end; margin: 0 0 .5rem; }
  }
  .rail { position: relative; width: 100%; height: .4rem; border-radius: 1rem; background: linear-gradient(to right, var(--primary) var(--slider-fill, 0%), var(--outline) 0); }
  .rail::after { content: ''; position: absolute; left: clamp(0px, var(--slider-fill, 0%), calc(100% - 4px)); top: 50%; translate: 0 -50%; width: 4px; height: 1.25rem; background: var(--primary); border-radius: 1rem; }
  media-play-button:global([data-paused]) .on, media-play-button:not(:global([data-paused])) .off,
  media-mute-button:global([data-muted]) .on, media-mute-button:not(:global([data-muted])) .off,
  media-fullscreen-button:global([data-active]) .off, media-fullscreen-button:not(:global([data-active])) .on,
  .remote .control:global([data-active]) .off, .remote .control:not(:global([data-active])) .on { display: none; }
  @media (max-width: 42rem) {
    .volume { display: none; }
    .control { width: 44px; height: 44px; }
    .row { gap: .2rem .5rem; }
    .group { gap: .15rem; }
    .audio { gap: 0; }
    .controls { padding: 0 .375rem .375rem; }
  }
  @media (max-width: 30rem) {
    .embed-header { padding: .5rem .5rem 1rem; gap: .5rem; }
    .open-label { display: none; }
  }
  @container (max-width: 26rem) {
    .remote:not(.menu-actions) { display: none; }
    .remote.menu-actions:has(:global([data-supported])) { display: grid; }
    .controls { padding: 0 .375rem .375rem; }
    .row { gap: .5rem; }
    .group { gap: .15rem; }
    .control { width: 44px; height: 44px; }
    .volume { display: none; }
  }
  @media (prefers-reduced-motion: no-preference) {
    .volume { transition: width .16s, margin-inline-start .16s, opacity .16s; }
    .control { transition: background-color .16s, scale .16s; }
    .control:active { scale: .93; }
    #player-options:popover-open { animation: open-options .18s ease-out; }
    @keyframes open-options { from { opacity: 0; translate: 0 .4rem; } }
  }
  @media (prefers-reduced-motion: reduce) { media-controls, .embed-header { transition: none; } }
</style>
