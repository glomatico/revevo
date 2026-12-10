<script lang="ts">
  import './app.css';
  import { goto } from '$app/navigation';
  let { children } = $props();
  let query = $state('');

  function search(event: SubmitEvent) {
    event.preventDefault();
    if (query.trim()) void goto(`/search/${encodeURIComponent(query.trim())}`);
  }
</script>

<svelte:head><title>Revevo</title></svelte:head>
<a href="#main" class="skip">Skip to content</a>
<header><nav aria-label="Main">
  <a class="brand" href="/">Revevo</a>
  <form role="search" onsubmit={search}>
    <input type="search" aria-label="Search music videos" placeholder="Search music videos" bind:value={query} required />
    <button>Search</button>
  </form>
</nav></header>
<main id="main">{@render children()}</main>
<footer>Revevo · Not affiliated with Vevo.</footer>

<style>
  form { display: flex; gap: .5rem; flex: 1 1 15rem; max-width: 32rem; }
  input { min-width: 0; flex: 1; min-height: 48px; padding: .5rem 1rem; border-radius: 2rem; border: 1px solid var(--outline); color: inherit; background: var(--surface); }
</style>
