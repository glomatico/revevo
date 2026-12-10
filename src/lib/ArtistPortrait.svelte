<script lang="ts">
  import { mdiAccountMusicOutline } from '@mdi/js';
  import Icon from './Icon.svelte';

  let { thumbnail, loading }: { thumbnail: string | null; loading?: 'lazy' | 'eager' } = $props();
</script>

<span class="portrait" aria-hidden="true">
  <Icon path={mdiAccountMusicOutline} />
  {#key thumbnail}
    {#if thumbnail}
      <img src={thumbnail} alt="" {loading} onerror={event => event.currentTarget.setAttribute('hidden', '')} />
    {/if}
  {/key}
</span>

<style>
  .portrait { position: relative; display: grid; place-items: center; flex: none; width: var(--portrait-size, min(7rem, 100%)); aspect-ratio: 1; overflow: hidden; border-radius: 50%; background: var(--container); color: var(--primary); }
  img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
</style>
