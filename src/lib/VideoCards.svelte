<script lang="ts">
  import type { VideoCard } from './api/vevo';
  import { bestMp4Url, videoHref } from './playback';
  import { durationLabel, isNewRelease } from './video-metadata';
  import { Card } from 'm3-svelte';
  import { mdiAlphaEBox, mdiNewBox } from '@mdi/js';
  import Icon from './Icon.svelte';
  import ItemMenu from './ItemMenu.svelte';
  let { videos, playlist, current }: { videos: VideoCard[]; playlist?: string | null; current?: string } = $props();
</script>

<ul class:queue={!!current}>
  {#each videos as video (video)}
    {@const duration = durationLabel(video.duration)}
    {@const href = videoHref(video.id, playlist)}
    <li class="action-target" class:current={video.id === current}>
      <Card variant="filled" style="padding: 0; height: 100%">
        <div class="card-content">
          <div class="art">
            {#if video.thumbnail}<img src={video.thumbnail} loading="lazy" alt="" />{/if}
            {#if duration}<small class="duration">{duration}</small>{/if}
            {#if video.id === current}<small class="now-playing">Now playing</small>{/if}
          </div>
          <div class="caption">
            <div class="title-slot">
              <a class="title" {href} title={video.title} aria-current={video.id === current ? 'page' : undefined}>
                {#if isNewRelease(video.created)}<span class="badge new" role="img" aria-label="New release" title="Added in the last 14 days"><Icon path={mdiNewBox} /></span>{/if}
                {#if video.explicit}<span class="badge" role="img" aria-label="Explicit" title="Explicit"><Icon path={mdiAlphaEBox} /></span>{/if}
                {video.title}
              </a>
            </div>
            <div class="artists">
              {#each video.artists.flatMap(({ artist }) => artist?.name ? [artist] : []) as artist, index}
                {index === 0 ? '' : ', '}<a href={`/artist/${encodeURIComponent(artist.id)}`}>{artist.name}</a>
              {/each}
            </div>
          </div>
        </div>
      </Card>
      <ItemMenu title={video.title} kind="video" {href} mp4={video.unavailable ? undefined : bestMp4Url(video)} />
    </li>
  {/each}
</ul>

<style>
  ul { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fill, minmax(min(15rem, 100%), 1fr)); list-style: none; padding: 0; }
  li { position: relative; min-width: 0; }
  .card-content { height: 100%; position: relative; overflow: hidden; border-radius: inherit; }
  .card-content:hover, .current .card-content { background: color-mix(in srgb, var(--primary) 12%, transparent); }
  li:has(.title:focus-visible) { outline: 3px solid var(--primary); outline-offset: 2px; border-radius: var(--m3-card-shape); }
  .art { position: relative; width: 100%; aspect-ratio: 16/9; background: var(--container); overflow: hidden; }
  img { display: block; width: 100%; height: 100%; object-fit: cover; }
  .art small { padding: .1rem .3rem; border-radius: .3rem; background: #161616e6; color: white; font-size: .7rem; font-weight: 600; }
  .badge { display: inline-flex; vertical-align: -.2em; color: var(--muted); }
  .badge.new { color: var(--primary); }
  .badge :global(svg) { width: 1.2em; height: 1.2em; }
  .duration { position: absolute; bottom: .25rem; right: .25rem; font-variant-numeric: tabular-nums; }
  .art .now-playing { position: absolute; bottom: .25rem; left: .25rem; background: var(--primary); color: var(--on-primary); }
  .caption { min-width: 0; padding: .65rem .875rem; }
  a { color: inherit; text-decoration: none; }
  .title-slot { display: flex; align-items: center; height: 2.6em; line-height: 1.3; }
  .title { display: -webkit-box; line-clamp: 2; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; font-weight: 650; }
  .title::after { content: ''; position: absolute; inset: 0; }
  .artists { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--muted); font-size: .875rem; min-height: 1.5em; }
  .artists a { position: relative; z-index: 1; }
  .artists a:hover, .artists a:focus-visible { text-decoration: underline; color: var(--primary); }
  .queue { display: flex; flex-direction: column; gap: .5rem; }
  .queue .card-content { display: grid; grid-template-columns: clamp(7.5rem, 38%, 10rem) minmax(0, 1fr); align-items: center; padding: .25rem 0 .25rem .5rem; }
  .queue .art { border-radius: .5rem; }
  @media (hover: hover) and (pointer: fine) {
    .caption { padding-inline-end: 3.25rem; }
  }
  @media (orientation: landscape) {
    ul:not(.queue) { grid-template-columns: repeat(auto-fill, minmax(min(17rem, 100%), 1fr)); }
  }
  @media (prefers-reduced-motion: no-preference) {
    li { animation: appear .24s ease-out backwards; }
    .card-content { transition: background-color .18s; }
    @keyframes appear { from { opacity: 0; translate: 0 .35rem; } }
  }
</style>
