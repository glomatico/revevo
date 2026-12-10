<script lang="ts">
  import { mdiAccountMusicOutline } from '@mdi/js';
  import type { Video } from './api/vevo';
  import CatalogDetails from './CatalogDetails.svelte';
  import Icon from './Icon.svelte';
  import VideoFacts from './VideoFacts.svelte';
  import { dateLabel, durationLabel, webLink, type Fact } from './video-metadata';

  let { video }: { video: Video } = $props();
  const facts = $derived<Fact[]>([
    ['Duration', durationLabel(video.duration)], ['Genre', video.genre], ['Label', video.label],
    ['Added to Vevo', dateLabel(video.created)], ['ISRC', video.id],
    ['Explicit', video.explicit], ['Lyric video', video.lyricVideo], ['Copyright', video.copyright],
    ['Copyright year', video.copyrightYear?.toString()]
  ]);
  const views = $derived<Fact[]>([
    ['Total', video.viewCounts?.total], ['Last month', video.viewCounts?.month],
    ['Last week', video.viewCounts?.week], ['Last day', video.viewCounts?.day]
  ]);
  const media = $derived([
    { label: 'HLS', url: video.hls }, { label: 'DASH', url: video.dash },
    ...(video.mp4 ?? []).map(stream => ({ label: `MP4 · ${stream.quality}`, url: stream.url })),
    ...Object.entries(video.captions ?? {}).map(([format, track]) => ({
      label: `Captions · ${format.toUpperCase()}`, url: track?.url
    }))
  ].filter(link => webLink(link.url)));
</script>

<div class="info">
  <h1>{video.title}</h1>
  {#if video.artists.length}
    <ul class="artists" aria-label="Artists">
      {#each video.artists as { artist, role }}
        {#if artist}
          <li><a href={`/search/${encodeURIComponent(artist.name)}`} aria-label={`Find videos by ${artist.name}`}>
            <span class="portrait">
              <Icon path={mdiAccountMusicOutline} />
              {#if artist.thumbnail}
                <img src={artist.thumbnail} alt="" width="44" height="44" onerror={event => event.currentTarget.setAttribute('hidden', '')} />
              {/if}
            </span>
            <span class="artist-name"><strong>{artist.name}</strong>{#if role}<small>{role} artist</small>{/if}</span>
          </a></li>
        {/if}
      {/each}
    </ul>
  {/if}

  <section class="info-panel">
    <h2>Video details</h2>
    <VideoFacts rows={facts} />
    {#if video.viewCounts}
      <h3>Views</h3>
      <VideoFacts rows={views} />
    {/if}
  </section>

  <CatalogDetails id={video.id} />
  {#if media.length}
    <details class="info-panel">
      <summary>Streams and captions</summary>
      <ul class="links">
        {#each media as link}
          <li><a href={link.url} target="_blank" rel="noreferrer">{link.label}</a></li>
        {/each}
      </ul>
    </details>
  {/if}
</div>

<style>
  .info { display: grid; gap: .75rem; }
  h1 { margin: 1rem 0 0; font-size: clamp(1.55rem, 3vw, 2.25rem); overflow-wrap: anywhere; }
  ul { list-style: none; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: .5rem; }
  .artists a { display: inline-flex; align-items: center; gap: .65rem; padding: .25rem 1rem .25rem .25rem; color: inherit; text-decoration: none; background: var(--container); border-radius: 2rem; }
  .artists a:hover { background: color-mix(in srgb, var(--primary) 12%, var(--container)); }
  .artist-name small { display: block; text-transform: capitalize; color: var(--muted); font-size: .75rem; }
  .portrait { display: grid; place-items: center; position: relative; width: 44px; height: 44px; flex: none; overflow: hidden; background: var(--surface); color: var(--primary); border-radius: 50%; }
  .portrait img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .info :global(.info-panel) { padding: .75rem 1.125rem; background: var(--container); border-radius: var(--card-shape); min-width: 0; }
  .info :global(summary) { cursor: pointer; padding: .75rem 0; font-weight: 600; }
  h2 { margin: .3rem 0 .75rem; font-size: 1.25rem; }
  .info :global(h3) { font-size: 1rem; margin: 1rem 0 0; border-top: 1px solid var(--outline); padding-top: .875rem; }
  .links a { display: inline-flex; align-items: center; min-height: 48px; padding-inline: .9rem; background: var(--surface); border-radius: 2rem; }
</style>
