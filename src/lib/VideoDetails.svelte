<script lang="ts">
  import { mdiAccountMusicOutline, mdiChevronDown, mdiDownloadOutline } from '@mdi/js';
  import { Button, Card } from 'm3-svelte';
  import type { Video } from './api/vevo';
  import Icon from './Icon.svelte';
  import VideoFacts from './VideoFacts.svelte';
  import ShareButton from './ShareButton.svelte';
  import DownloadDialog from './DownloadDialog.svelte';
  import { bestMp4Url } from './playback';
  import { dateLabel, durationLabel, webLink, type Fact } from './video-metadata';

  let { video }: { video: Video } = $props();
  let streamsOpen = $state(false);
  let downloadOpen = $state(false);
  const mp4 = $derived(video.unavailable ? undefined : bestMp4Url(video));
  const streamsId = $props.id();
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
  ].filter((link): link is { label: string; url: string } => webLink(link.url)));
</script>

<div class="info">
  <h1>{video.title}</h1>
  {#if video.artists.length}
    <ul class="artists" aria-label="Artists">
      {#each video.artists as { artist, role }}
        {#if artist}
          <li><a href={`/artist/${encodeURIComponent(artist.id)}`} aria-label={`Videos by ${artist.name}`}>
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

  <div class="actions">
    <ShareButton title={video.title} kind="video" />
    {#if mp4}
      <Button variant="outlined" iconType="left" aria-haspopup="dialog" onclick={() => { downloadOpen = true; }}>
        <Icon path={mdiDownloadOutline} /> Download
      </Button>
      {#if downloadOpen}<DownloadDialog title={video.title} url={mp4} bind:open={downloadOpen} />{/if}
    {/if}
  </div>
  <Card variant="filled">
    <section>
      <h2 class="section-label">Video details</h2>
      <VideoFacts rows={facts} />
    </section>
  </Card>

  {#if views.some(([, value]) => value != null)}
    <Card variant="filled">
      <section>
        <h2 class="section-label">Views</h2>
        <VideoFacts rows={views} />
      </section>
    </Card>
  {/if}

  {#if media.length}
    <Card variant="filled">
      <Button variant="text" style="width: 100%; min-height: 48px; justify-content: space-between"
        aria-expanded={streamsOpen} aria-controls={streamsId} onclick={() => { streamsOpen = !streamsOpen; }}>
        Streams and captions
        <span class="chevron" class:open={streamsOpen}><Icon path={mdiChevronDown} /></span>
      </Button>
      <div class="streams-panel" class:open={streamsOpen} id={streamsId} inert={!streamsOpen}>
        <div class="clip">
          <ul>
            {#each media as link}
              <li><Button variant="outlined" href={link.url} target="_blank" rel="noreferrer">{link.label}</Button></li>
            {/each}
          </ul>
        </div>
      </div>
    </Card>
  {/if}
</div>

<style>
  .info { display: grid; gap: .75rem; }
  .actions { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; }
  h1 { margin: 1rem 0 0; font-size: clamp(1.55rem, 3vw, 2.25rem); overflow-wrap: anywhere; }
  ul { list-style: none; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: .5rem; }
  .artists a { display: inline-flex; align-items: center; gap: .65rem; padding: .25rem 1rem .25rem .25rem; color: inherit; text-decoration: none; background: var(--container); border-radius: 2rem; }
  .artists a:hover { background: color-mix(in srgb, var(--primary) 12%, var(--container)); }
  .artist-name small { display: block; text-transform: capitalize; color: var(--muted); font-size: .75rem; }
  .portrait { display: grid; place-items: center; position: relative; width: 44px; height: 44px; flex: none; overflow: hidden; background: var(--surface); color: var(--primary); border-radius: 50%; }
  .portrait img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .chevron { display: inline-flex; }
  .chevron.open { transform: rotate(180deg); }
  .streams-panel { display: grid; grid-template-rows: 0fr; }
  .streams-panel.open { grid-template-rows: 1fr; }
  .clip { min-height: 0; overflow: hidden; }
  .clip ul { padding: .5rem; }
  @media (prefers-reduced-motion: no-preference) {
    .chevron { transition: transform .2s ease; }
    .streams-panel { transition: grid-template-rows .2s ease; }
  }
  section { padding-inline: 1rem; }
  h2 { display: flex; align-items: center; min-height: 48px; margin: 0; color: var(--primary); }
</style>
