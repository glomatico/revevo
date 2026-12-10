<script lang="ts">
  import 'vidstack/player';
  import 'vidstack/player/ui';
  import 'vidstack/player/styles/base.css';
  import 'vidstack/player/styles/default/captions.css';
  import { isHLSProvider, type MediaProviderChangeEvent, type MediaTextTrackChangeRequestEvent } from 'vidstack';
  import type { MediaPlayerElement } from 'vidstack/elements';
  import { mdiPlay, mdiPause, mdiVolumeHigh, mdiVolumeOff, mdiClosedCaptionOutline, mdiFullscreen, mdiFullscreenExit, mdiSkipNext, mdiTune } from '@mdi/js';
  import { streamUrls } from './playback';
  import type { Video } from './api/vevo';
  import { preferences } from './preferences';
  import LoadingSpinner from './LoadingSpinner.svelte';

  let { video, canAdvance, onnext }: {
    video: Video; canAdvance: boolean; onnext: () => void;
  } = $props();
  let playbackMethod = $derived($preferences.playbackMethod);
  let sources = $derived(streamUrls(video, playbackMethod));
  let source = $derived<string | undefined>(sources[0]);
  let player = $state<MediaPlayerElement>();
  let rate = $state(1);
  let enableCaptions = $derived($preferences.enableCaptions);
  $effect(() => {
    const mode = enableCaptions ? 'showing' : 'disabled';
    player?.textTracks.getByKind('captions')[0]?.setMode(mode);
  });
  function configureProvider(event: MediaProviderChangeEvent) {
    if (isHLSProvider(event.detail)) event.detail.library = () => import('hls.js');
  }
  function rememberCaptions(event: MediaTextTrackChangeRequestEvent) {
    const { index, mode } = event.detail;
    if (player?.textTracks[index]?.kind === 'captions') $preferences.enableCaptions = mode === 'showing';
  }
</script>

<svelte:head><title>{video.title} · Revevo</title></svelte:head>

{#snippet icon(path: string, state = '')}
  <svg class={state} width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d={path} /></svg>
{/snippet}

{#if source}
  {#key source}
    <media-player bind:this={player} title={video.title} src={source} view-type="video" playsinline crossorigin="anonymous"
      autoplay={!$preferences.disableAutoplay} onprovider-change={configureProvider}
      onmedia-text-track-change-request={rememberCaptions}
      onrate-change={() => { rate = player?.playbackRate ?? 1; }}
      onerror={() => { if (source) source = sources[sources.indexOf(source) + 1]; }}
      onended={() => { if (canAdvance && !$preferences.disableAutoplay) onnext(); }}>
      <media-provider>
        <span class="buffering"><LoadingSpinner label="Buffering video" /></span>
        {#if video.captions?.vtt?.url}
          <track kind="captions" src={video.captions.vtt.url} srclang="en" label="English" default={enableCaptions} />
        {/if}
      </media-provider>
      <media-captions class="vds-captions"></media-captions>
      <div class="controls">
        <media-time-slider aria-label="Seek" class="slider"><span class="rail"></span></media-time-slider>
        <div class="row">
          <media-play-button class="control primary">{@render icon(mdiPlay, 'off')}{@render icon(mdiPause, 'on')}</media-play-button>
          <button type="button" class="control" aria-label="Next video" disabled={!canAdvance} onclick={onnext}>{@render icon(mdiSkipNext)}</button>
          <media-mute-button class="control">{@render icon(mdiVolumeHigh, 'on')}{@render icon(mdiVolumeOff, 'off')}</media-mute-button>
          <span class="time"><media-time type="current"></media-time> / <media-time type="duration"></media-time></span>
          {#if video.captions?.vtt?.url}<media-caption-button class="control">{@render icon(mdiClosedCaptionOutline)}</media-caption-button>{/if}
          <button type="button" class="control" popovertarget="player-options" aria-label="Player settings">{@render icon(mdiTune)}</button>
          <div popover="auto" id="player-options">
            <label>Playback speed
              <select value={rate} onchange={event => { if (player) player.playbackRate = Number(event.currentTarget.value); }}>
                {#each [0.5, 0.75, 1, 1.25, 1.5, 2] as speed}<option value={speed}>{speed}×</option>{/each}
              </select>
            </label>
            <span>Volume</span>
            <media-volume-slider aria-label="Volume" class="slider"><span class="rail"></span></media-volume-slider>
          </div>
          <media-fullscreen-button class="control">{@render icon(mdiFullscreen, 'off')}{@render icon(mdiFullscreenExit, 'on')}</media-fullscreen-button>
        </div>
      </div>
    </media-player>
  {/key}
{:else}
  <p role="alert">{video.unavailable ? 'Vevo marks this video as unavailable.' : 'No playable stream is available.'}</p>
{/if}

<style>
  media-player {
    display: flex; flex-direction: column; aspect-ratio: unset; overflow: hidden;
    border-radius: var(--card-shape); background: #080809;
    --media-cue-font-size: clamp(.9rem, 2.5vw, 2rem);
  }
  media-provider { aspect-ratio: 16/9; flex: 1; min-height: 0; }
  .buffering { display: none; position: absolute; inset: 0; place-items: center; pointer-events: none; z-index: 1; }
  media-player:global([data-buffering]) .buffering { display: grid; }
  .vds-captions { bottom: 6rem; }
  .controls { width: 100%; padding: 0 .75rem .65rem; background: var(--container); color: var(--on-surface); cursor: auto; }
  .row { display: flex; gap: .25rem; align-items: center; }
  .control { border-radius: 50%; background: transparent; color: inherit; padding: 0; display: grid; place-items: center; cursor: pointer; width: 48px; height: 48px; flex: none; }
  .control:hover, media-caption-button:global([data-active]) { background: color-mix(in srgb, var(--primary) 16%, var(--container)); }
  .control:disabled { opacity: .4; cursor: default; }
  .primary { background: var(--primary); color: var(--on-primary); }
  .primary:hover { background: color-mix(in srgb, var(--primary) 90%, var(--on-primary)); }
  .time { flex: 1; font-variant-numeric: tabular-nums; font-size: .875rem; white-space: nowrap; }
  .slider { height: 48px; display: flex; align-items: center; cursor: pointer; touch-action: none; }
  #player-options { padding: 1rem; min-width: 12rem; border: 1px solid var(--outline); border-radius: var(--card-shape); background: var(--container); color: var(--on-surface); }
  @supports (position-area: top) {
    #player-options { position-area: top span-left; justify-self: end; margin: 0 0 .5rem; }
  }
  #player-options label { display: flex; gap: 1rem; align-items: center; margin-bottom: .5rem; }
  select { padding: .5rem; min-height: 48px; color: inherit; background: var(--surface); border: 1px solid var(--outline); border-radius: .5rem; }
  .rail { position: relative; width: 100%; height: .4rem; border-radius: 1rem; background: linear-gradient(to right, var(--primary) var(--slider-fill, 0%), var(--outline) 0); }
  .rail::after { content: ''; position: absolute; left: clamp(0px, var(--slider-fill, 0%), calc(100% - 4px)); top: 50%; translate: 0 -50%; width: 4px; height: 1.25rem; background: var(--primary); border-radius: 1rem; }
  media-play-button:global([data-paused]) .on, media-play-button:not(:global([data-paused])) .off,
  media-mute-button:global([data-muted]) .on, media-mute-button:not(:global([data-muted])) .off,
  media-fullscreen-button:global([data-active]) .off, media-fullscreen-button:not(:global([data-active])) .on { display: none; }
  @media (max-width: 42rem) {
    .row { flex-wrap: wrap; }
    .controls { padding-inline: .25rem; }
  }
</style>
