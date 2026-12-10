<script lang="ts">
  import type { VideoCard } from './api/vevo';
  import { videoHref } from './playback';
  let { videos, playlist, current }: { videos: VideoCard[]; playlist?: string | null; current?: string } = $props();
</script>

<ul class:queue={!!current}>
  {#each videos as video}
    <li>
      <a href={videoHref(video.id, playlist)} aria-current={video.id === current ? 'page' : undefined}>
        {#if video.thumbnail}<img src={video.thumbnail} loading="lazy" alt="" />{/if}
        <span>
          {#if video.id === current}<small class="now-playing">Now playing</small>{/if}
          <strong>{video.title}</strong><small>{video.artists.map(({ artist }) => artist?.name).filter(Boolean).join(', ')}</small>
        </span>
      </a>
    </li>
  {/each}
</ul>

<style>
  ul { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fill, minmax(min(15rem, 100%), 1fr)); list-style: none; padding: 0; }
  a { display: flex; height: 100%; flex-direction: column; background: var(--container); border-radius: var(--card-shape); overflow: hidden; color: inherit; text-decoration: none; }
  a:hover, a[aria-current] { background: color-mix(in srgb, var(--primary) 16%, var(--container)); }
  img { width: 100%; aspect-ratio: 16/9; object-fit: cover; }
  span { padding: .85rem 1rem; }
  small { display: block; color: var(--muted); }
  .now-playing { color: var(--primary); font-weight: 600; }
  .queue { display: flex; flex-direction: column; gap: .5rem; }
  .queue a { flex-direction: row; align-items: center; }
  .queue img { width: 6rem; margin-left: .5rem; border-radius: .5rem; }
</style>
