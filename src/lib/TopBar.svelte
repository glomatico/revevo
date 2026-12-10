<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { tick } from 'svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import { mdiArrowLeft, mdiMagnify } from '@mdi/js';
  import Icon from './Icon.svelte';
  import SettingsPanel from './SettingsPanel.svelte';

  const compact = new MediaQuery('(width < 960px)');
  let expanded = $state(false);
  let query = $state('');
  let input = $state<HTMLInputElement>();
  let opener = $state<HTMLButtonElement>();

  $effect(() => { if (!compact.current) expanded = false; });
  $effect(() => { query = page.params.query ?? ''; });

  async function openSearch() {
    expanded = true;
    await tick();
    input?.focus();
  }

  async function closeSearch() {
    expanded = false;
    await tick();
    opener?.focus();
  }

  async function search(event: SubmitEvent) {
    event.preventDefault();
    const term = query.trim();
    if (!term) { input?.focus(); return; }
    await goto(`/search/${encodeURIComponent(term)}`);
    expanded = false;
  }
</script>

<svelte:window onkeydown={event => {
  if (expanded && event.key === 'Escape') { event.preventDefault(); void closeSearch(); }
}} />
<header>
  <nav aria-label="Main" class:compact={compact.current} class:expanded>
    {#if compact.current && expanded}
      <button class="icon-button" type="button" aria-label="Close search" onclick={closeSearch}><Icon path={mdiArrowLeft} /></button>
    {:else}
      <a class="brand" href="/">Revevo</a>
    {/if}

    {#if !compact.current || expanded}
      <form role="search" onsubmit={search}>
        <input type="search" bind:this={input} bind:value={query} aria-label="Search music videos" placeholder="Search music videos" required />
        <button class="icon-button" type="submit" aria-label="Search"><Icon path={mdiMagnify} /></button>
      </form>
    {/if}

    {#if !compact.current || !expanded}
      <div class="actions">
        {#if compact.current}
          <button class="icon-button" type="button" aria-label="Open search" bind:this={opener} onclick={openSearch}><Icon path={mdiMagnify} /></button>
        {/if}
        <SettingsPanel />
      </div>
    {/if}
  </nav>
</header>

<style>
  header { background: var(--container); }
  nav {
    display: grid; grid-template-columns: 1fr minmax(0, 36rem) 1fr; gap: 1rem; align-items: center;
    max-width: 78rem; min-height: 72px; margin: auto; padding: .5rem clamp(1rem, 4vw, 3rem);
  }
  nav.compact { grid-template-columns: 1fr auto; gap: .5rem; min-height: 64px; }
  nav.compact.expanded { grid-template-columns: auto minmax(0, 1fr); }
  .brand { justify-self: start; display: inline-flex; align-items: center; min-height: 48px; font-size: 1.6rem; font-weight: 700; text-decoration: none; letter-spacing: -.04em; }
  .actions { justify-self: end; display: flex; gap: .25rem; }
  form { display: flex; align-items: center; padding-inline: 1rem .125rem; background: var(--surface); border: 1px solid var(--outline); border-radius: 2rem; }
  form:focus-within { outline: 2px solid var(--primary); outline-offset: -2px; }
  input { min-width: 0; flex: 1; height: 48px; padding: 0; border: 0; outline: none; color: inherit; background: transparent; }
  input::placeholder { color: var(--muted); }
</style>
