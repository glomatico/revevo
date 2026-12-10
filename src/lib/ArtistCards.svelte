<script lang="ts">
  import { mdiAccountMusicOutline } from '@mdi/js';
  import { Card } from 'm3-svelte';
  import type { ArtistCard } from './api/vevo';
  import Icon from './Icon.svelte';

  let { artists }: { artists: ArtistCard[] } = $props();
</script>

<ul>
  {#each artists as artist (artist)}
    <li>
      <Card variant="filled" style="padding: 0; height: 100%">
        <a href={`/artist/${encodeURIComponent(artist.id)}`}>
          <span class="portrait">
            <Icon path={mdiAccountMusicOutline} />
            {#if artist.thumbnail}
              <img src={artist.thumbnail} alt="" loading="lazy" onerror={event => event.currentTarget.setAttribute('hidden', '')} />
            {/if}
          </span>
          <span class="name"><strong title={artist.name}>{artist.name}</strong></span>
        </a>
      </Card>
    </li>
  {/each}
</ul>

<style>
  ul { list-style: none; padding: 0; display: grid; gap: 1rem; grid-template-columns: repeat(auto-fill, minmax(min(11rem, 100%), 1fr)); }
  li { min-width: 0; }
  a { display: grid; height: 100%; align-content: start; justify-items: center; gap: .75rem; padding: 1rem; color: inherit; text-decoration: none; text-align: center; border-radius: inherit; }
  a:hover { background: color-mix(in srgb, var(--primary) 12%, transparent); }
  .portrait { position: relative; display: grid; place-items: center; width: min(7rem, 100%); aspect-ratio: 1; border-radius: 50%; overflow: hidden; background: var(--container); color: var(--primary); }
  img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .name { display: grid; place-items: center; width: 100%; min-width: 0; height: 2.6em; line-height: 1.3; }
  strong { display: -webkit-box; line-clamp: 2; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
</style>
