<script lang="ts">
  import { mdiPlaylistMusic } from '@mdi/js';
  import { Card } from 'm3-svelte';
  import type { PlaylistCard } from './api/vevo';
  import { collectionHref } from './collection';
  import Icon from './Icon.svelte';
  import ItemMenu from './ItemMenu.svelte';

  let { playlists }: { playlists: PlaylistCard[] } = $props();
</script>

<ul>
  {#each playlists as playlist (playlist)}
    {@const href = collectionHref(playlist)}
    <li class="action-target">
      <Card variant="filled" style="padding: 0; height: 100%">
        <a {href} title={playlist.title}>
          <span class="art">
            <Icon path={mdiPlaylistMusic} />
            {#if playlist.thumbnail}<img src={playlist.thumbnail.replace('/partner_portrait.jpg', '/partner_landscape.jpg')} alt="" loading="lazy" onerror={event => event.currentTarget.setAttribute('hidden', '')} />{/if}
          </span>
          <span class="name"><strong>{playlist.title}</strong></span>
        </a>
      </Card>
      <ItemMenu title={playlist.title} kind={playlist.type === 'playlist' ? 'section' : 'playlist'} {href} />
    </li>
  {/each}
</ul>

<style>
  ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(15rem, 100%), 1fr)); gap: 1rem; list-style: none; padding: 0; }
  li { position: relative; min-width: 0; }
  a { display: block; height: 100%; color: inherit; text-decoration: none; border-radius: inherit; overflow: hidden; }
  a:hover { background: color-mix(in srgb, var(--primary) 12%, transparent); }
  .art { display: grid; place-items: center; position: relative; aspect-ratio: 16/9; background: var(--container); color: var(--primary); }
  img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .name { display: grid; place-items: center; padding: 0 .875rem; height: 4em; line-height: 1.3; text-align: center; }
  @media (hover: hover) and (pointer: fine) { .name { padding-inline: 3.25rem; } }
  strong { display: -webkit-box; line-clamp: 2; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
</style>
