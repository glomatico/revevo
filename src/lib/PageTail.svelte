<script lang="ts">
  import { Button } from 'm3-svelte';
  import type { createVideoPages } from './api/video-pages';
  import LoadingSpinner from './LoadingSpinner.svelte';

  let { pages, loadingLabel, errorLabel, showSpinner = true }: {
    pages: ReturnType<typeof createVideoPages>; loadingLabel: string; errorLabel: string; showSpinner?: boolean;
  } = $props();

  function observe(node: HTMLElement) {
    const session = pages;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) void session.load();
    }, { rootMargin: '0px 0px 300px' });
    observer.observe(node);
    return () => observer.disconnect();
  }
</script>

{#if $pages.error}
  <p role="alert">{errorLabel}: {$pages.error}</p>
  <Button onclick={pages.load}>Retry</Button>
{:else if $pages.loading}
  {#if showSpinner}<div class="loading"><LoadingSpinner label={loadingLabel} /></div>{/if}
{:else if !$pages.complete}
  <div class="sentinel" aria-hidden="true" {@attach observe}></div>
{/if}

<style>
  .loading { display: grid; place-items: center; min-height: 3rem; }
  .sentinel { height: 1px; }
</style>
