<script lang="ts">
  import { getAbortSignal } from 'svelte';
  import { getLegacyVideo, type LegacyVideo } from './api/legacy-video';
  import { dateLabel, webLink, type Fact } from './video-metadata';
  import LoadingSpinner from './LoadingSpinner.svelte';
  import VideoFacts from './VideoFacts.svelte';

  let { id }: { id: string } = $props();
  let attempts = $state(0);
  const catalog = $derived(attempts ? getLegacyVideo(id, getAbortSignal()) : null);

  function catalogFacts(info: LegacyVideo): Fact[] {
    return [
      ['Release date', dateLabel(info.releaseDate)], ['Content provider', info.contentProvider],
      ['Genres', info.genres?.join(', ')], ['Categories', info.categories?.join(', ')],
      ['URL-safe title', info.urlSafeTitle], ['Has lyrics', info.hasLyrics], ['Mobile allowed', info.allowMobile],
      ['Premiere', info.isPremiere], ['Unlisted', info.isUnlisted], ['Live', info.isLive], ['LIFT', info.isLift],
      ['Official', info.isOfficial], ['Certified', info.isCertified], ['Original content', info.isOriginalContent],
      ['Monetizable', info.isMonetizable]
    ];
  }

  function creditFacts(info: LegacyVideo): Fact[] {
    const groups = new Map<string, Set<string>>();
    function add(role: string, name: string) {
      if (!role || !name) return;
      if (!groups.has(role)) groups.set(role, new Set());
      groups.get(role)!.add(name);
    }
    for (const artist of info.artists ?? []) add(artist.role, artist.name);
    for (const credit of info.credits ?? []) add(credit.name, credit.value);
    return Array.from(groups, ([role, names]) => [role, [...names].join(', ')]);
  }
</script>

<details class="info-panel" ontoggle={event => { if (event.currentTarget.open && !attempts) attempts = 1; }}>
  <summary>Credits and catalog details</summary>
  {#if catalog}
    {#await catalog}
      <LoadingSpinner label="Loading credits and catalog details" />
    {:then info}
      {#if info}
        {@const credits = creditFacts(info)}
        <VideoFacts rows={catalogFacts(info)} />
        {#if credits.length}
          <h3>Credits</h3>
          <VideoFacts rows={credits} />
        {/if}
        {#if webLink(info.shortUrl)}<a href={info.shortUrl} target="_blank" rel="noreferrer">Vevo short link</a>{/if}
        {#if webLink(info.thumbnailUrl)}<a href={info.thumbnailUrl} target="_blank" rel="noreferrer">Catalog artwork</a>{/if}
      {:else}
        <p>No catalog entry available for this video.</p>
      {/if}
    {:catch}
      <p role="status">Vevo’s extended catalog is unavailable.</p>
      <button type="button" onclick={() => attempts += 1}>Retry</button>
    {/await}
  {/if}
</details>
