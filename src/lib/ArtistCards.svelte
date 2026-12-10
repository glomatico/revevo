<script lang="ts">
  import { Card } from 'm3-svelte';
  import type { ArtistCard } from './api/vevo';
  import ArtistPortrait from './ArtistPortrait.svelte';
  import ItemMenu from './ItemMenu.svelte';

  let { artists }: { artists: ArtistCard[] } = $props();
</script>

<ul>
  {#each artists as artist (artist)}
    {@const href = `/artist/${encodeURIComponent(artist.id)}`}
    <li class="action-target">
      <Card variant="filled" style="padding: 0; height: 100%">
        <a {href}>
          <ArtistPortrait thumbnail={artist.thumbnail} loading="lazy" />
          <span class="name"><strong title={artist.name}>{artist.name}</strong></span>
        </a>
      </Card>
      <ItemMenu title={artist.name} kind="artist" {href} />
    </li>
  {/each}
</ul>

<style>
  ul { list-style: none; padding: 0; display: grid; gap: 1rem; grid-template-columns: repeat(auto-fill, minmax(min(11rem, 100%), 1fr)); }
  li { position: relative; min-width: 0; }
  a { display: grid; height: 100%; align-content: start; justify-items: center; gap: .75rem; padding: 1rem; color: inherit; text-decoration: none; text-align: center; border-radius: inherit; }
  a:hover { background: color-mix(in srgb, var(--primary) 12%, transparent); }
  .name { display: grid; place-items: center; width: 100%; min-width: 0; height: 2.6em; line-height: 1.3; }
  @media (hover: hover) and (pointer: fine) { .name { padding-inline: 1.75rem; } }
  strong { display: -webkit-box; line-clamp: 2; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
</style>
