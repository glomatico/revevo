<script lang="ts">
  import { mdiPlaylistMusic } from '@mdi/js';
  import { Card } from 'm3-svelte';
  import type { Playlist, PlaylistItem } from './api/vevo';
  import VideoCards from './VideoCards.svelte';
  import Icon from './Icon.svelte';

  let { playlist, items }: { playlist: Playlist; items: PlaylistItem[] } = $props();
</script>

{#if playlist.type === 'video'}
  <VideoCards videos={items.flatMap(({ video }) => video ? [video] : [])} playlist={playlist.id} />
{:else}
  <ul>
    {#each items as { container }}
      {#if container}
        <li>
          <Card variant="filled" style="padding: 0; height: 100%">
            <a href={`/playlist/${encodeURIComponent(container.id)}`} title={container.title}>
              <span class="art">
                <Icon path={mdiPlaylistMusic} />
                {#if container.thumbnail}<img src={container.thumbnail} alt="" loading="lazy" onerror={event => event.currentTarget.setAttribute('hidden', '')} />{/if}
              </span>
              <span class="name"><strong>{container.title}</strong></span>
            </a>
          </Card>
        </li>
      {/if}
    {/each}
  </ul>
{/if}

<style>
  ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(15rem, 100%), 1fr)); gap: 1rem; list-style: none; padding: 0; }
  li { min-width: 0; }
  a { display: block; height: 100%; color: inherit; text-decoration: none; border-radius: inherit; overflow: hidden; }
  a:hover { background: color-mix(in srgb, var(--primary) 12%, transparent); }
  .art { display: grid; place-items: center; position: relative; aspect-ratio: 16/9; background: var(--container); color: var(--primary); }
  img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .name { display: grid; place-items: center; padding: 0 .875rem; height: 4em; line-height: 1.3; text-align: center; }
  strong { display: -webkit-box; line-clamp: 2; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
</style>
