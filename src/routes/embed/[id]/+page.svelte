<script lang="ts">
  import { getAbortSignal } from 'svelte';
  import { page } from '$app/state';
  import { getVideo } from '#lib/api/vevo.ts';
  import VideoPlayer from '#lib/VideoPlayer.svelte';
  import LoadingSpinner from '#lib/LoadingSpinner.svelte';

  const details = $derived(getVideo(page.params.id!, getAbortSignal()));
</script>

<div class="embed-player">
  {#await details}
    <LoadingSpinner label="Loading video" />
  {:then video}
    {#if video}
      {#key video.id}
        <VideoPlayer {video} embedded canAdvance={false} playRequested={false} onnext={() => {}} theater={false} />
      {/key}
    {:else}
      <p>Video unavailable.</p>
    {/if}
  {:catch}
    <p>Couldn’t load this video. <a href={`/video/${encodeURIComponent(page.params.id!)}`} target="_blank" rel="noreferrer">Watch on Revevo</a></p>
  {/await}
</div>

<style>
  .embed-player { display: grid; place-items: center; min-width: 0; --watch-player-radius: 0; --watch-player-max-height: 100dvh; }
  .embed-player :global(media-player) { height: 100dvh; aspect-ratio: auto; }
  p { padding: 1rem; }
  a { color: #fff; }
</style>
