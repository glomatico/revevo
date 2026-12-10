<script lang="ts">
  import { mdiChevronLeft, mdiChevronRight } from '@mdi/js';
  import { Button } from 'm3-svelte';
  import type { Playlist } from './api/vevo';
  import CollectionCards from './CollectionCards.svelte';
  import Icon from './Icon.svelte';

  let { playlist, title = playlist.title }: { playlist: Playlist; title?: string } = $props();
  let rail: HTMLDivElement;
  let previous = $state(false);
  let next = $state(false);

  function observe(node: HTMLDivElement) {
    const measure = () => {
      previous = node.scrollLeft > 1;
      next = node.scrollLeft + node.clientWidth < node.scrollWidth - 1;
    };
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    node.addEventListener('scroll', measure, { passive: true });
    return () => { observer.disconnect(); node.removeEventListener('scroll', measure); };
  }
</script>

<section aria-label={title}>
  <header>
    <h2>{title}</h2>
    <div class="actions">
      <Button variant="text" href={`/playlist/${encodeURIComponent(playlist.id)}`} aria-label={`View all: ${title}`}>View all</Button>
      {#if previous || next}
        <Button variant="text" iconType="full" aria-label={`Scroll ${title} left`} disabled={!previous}
          onclick={() => rail.scrollBy({ left: -rail.clientWidth })}><Icon path={mdiChevronLeft} /></Button>
        <Button variant="text" iconType="full" aria-label={`Scroll ${title} right`} disabled={!next}
          onclick={() => rail.scrollBy({ left: rail.clientWidth })}><Icon path={mdiChevronRight} /></Button>
      {/if}
    </div>
  </header>
  <div class="rail" bind:this={rail} {@attach observe}>
    <CollectionCards {playlist} items={playlist.items} />
  </div>
</section>

<style>
  section { min-width: 0; margin-block: 1.25rem 2rem; }
  header, .actions { display: flex; align-items: center; }
  header { justify-content: space-between; flex-wrap: wrap; gap: .25rem 1rem; }
  h2 { margin: 0; overflow-wrap: anywhere; }
  .actions { margin-inline-start: auto; }
  .rail { overflow-x: auto; overscroll-behavior-x: contain; scroll-snap-type: x proximity; }
  .rail > :global(ul) { display: flex; gap: 1rem; margin: 0; padding: .5rem .375rem; }
  .rail > :global(ul > li) { flex: 0 0 min(17rem, 78%); scroll-snap-align: start; }
  @media (prefers-reduced-motion: no-preference) { .rail { scroll-behavior: smooth; } }
</style>
