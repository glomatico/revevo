<script lang="ts">
  import { getAbortSignal, onDestroy } from 'svelte';
  import { goto } from '$app/navigation';
  import { mdiPlay, mdiYoutube } from '@mdi/js';
  import { Button } from 'm3-svelte';
  import { getArtistMixStart, getArtistYoutubeChannel } from './api/vevo';
  import { videoHref } from './playback';
  import Icon from './Icon.svelte';
  import ShareButton from './ShareButton.svelte';

  let { artistId, title, explicit }: { artistId: string; title: string; explicit: boolean } = $props();
  const youtubeChannel = $derived(getArtistYoutubeChannel(title, getAbortSignal()));
  const controller = new AbortController();
  onDestroy(() => controller.abort());
  let loading = $state(false);
  let message = $state('');

  async function playMix() {
    if (loading) return;
    loading = true;
    message = '';
    try {
      const start = await getArtistMixStart(artistId, explicit, controller.signal);
      if (controller.signal.aborted) return;
      if (start) {
        await goto(videoHref(start.videoId, start.playlistId), { state: { playVideo: start.videoId } });
      } else {
        message = 'No videos available in this mix.';
      }
    } catch {
      if (!controller.signal.aborted) message = 'Couldn’t start the mix. Try again.';
    } finally {
      loading = false;
    }
  }
</script>

<div class="actions">
  <Button iconType="left" disabled={loading} onclick={playMix}>
    <Icon path={mdiPlay} /> {loading ? 'Loading mix…' : 'Play mix'}
  </Button>
  <ShareButton {title} kind="artist" />
  {#await youtubeChannel then channelId}
    {#if channelId}
      <Button variant="outlined" iconType="left" href={`https://www.youtube.com/channel/${encodeURIComponent(channelId)}`}
        target="_blank" rel="noreferrer" aria-label={`${title} on YouTube (opens in a new tab)`}>
        <Icon path={mdiYoutube} /> YouTube
      </Button>
    {/if}
  {:catch}
    <!-- A missing or unreachable channel must not interrupt the artist page. -->
  {/await}
</div>
{#if message}<p role="status">{message}</p>{/if}

<style>
  .actions { display: flex; flex-wrap: wrap; gap: .5rem; margin-block: .75rem; }
</style>
