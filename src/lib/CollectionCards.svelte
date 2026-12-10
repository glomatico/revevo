<script lang="ts">
  import type { Playlist, PlaylistItem } from './api/vevo';
  import PlaylistCards from './PlaylistCards.svelte';
  import VideoCards from './VideoCards.svelte';

  let { playlist, items }: { playlist: Playlist; items: PlaylistItem[] } = $props();
</script>

{#if playlist.type === 'video'}
  <VideoCards videos={items.flatMap(({ video }) => video ? [video] : [])} playlist={playlist.id} />
{:else}
  <PlaylistCards playlists={items.flatMap(({ container }) => container ? [container] : [])} />
{/if}
