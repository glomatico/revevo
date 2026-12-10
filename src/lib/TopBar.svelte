<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import { tick } from 'svelte';
  import { MediaQuery } from 'svelte/reactivity';
  import { mdiArrowLeft, mdiMagnify } from '@mdi/js';
  import Icon from './Icon.svelte';
  import SettingsPanel from './SettingsPanel.svelte';
  import DownloadPanel from './DownloadPanel.svelte';
  import { searchTab } from './search';
  import { Button, TextFieldOutlined } from 'm3-svelte';

  const compact = new MediaQuery('(width < 960px)');
  let expanded = $state(false);
  let query = $state('');
  let form = $state<HTMLFormElement>();
  let actions = $state<HTMLDivElement>();

  $effect(() => { if (!compact.current) expanded = false; });
  $effect(() => { query = page.params.query ?? ''; });

  async function openSearch() {
    expanded = true;
    await tick();
    form?.querySelector('input')?.focus();
  }

  async function closeSearch() {
    expanded = false;
    await tick();
    actions?.querySelector('button')?.focus();
  }

  async function search(event: SubmitEvent) {
    event.preventDefault();
    const term = query.trim();
    if (!term) { form?.querySelector('input')?.focus(); return; }
    const tab = page.route.id === '/search/[query]' ? searchTab(page.url.searchParams.get('t')) : 'videos';
    await goto(`/search/${encodeURIComponent(term)}${tab === 'videos' ? '' : `?t=${tab}`}`);
    expanded = false;
  }
</script>

<svelte:window onkeydown={event => {
  if (expanded && event.key === 'Escape') { event.preventDefault(); void closeSearch(); }
}} />
<header>
  <nav aria-label="Main" class:compact={compact.current} class:expanded>
    {#if compact.current && expanded}
      <Button variant="text" iconType="full" aria-label="Close search" onclick={closeSearch}><Icon path={mdiArrowLeft} /></Button>
    {:else}
      <a class="brand" href="/">Revevo</a>
    {/if}

    {#if !compact.current || expanded}
      <form role="search" bind:this={form} onsubmit={search}>
        <TextFieldOutlined type="search" label="Search" aria-label="Search" placeholder="Search" bind:value={query} required />
        <Button variant="text" iconType="full" type="submit" aria-label="Search"><Icon path={mdiMagnify} /></Button>
      </form>
    {/if}

    {#if !compact.current || !expanded}
      <div class="actions" bind:this={actions}>
        {#if compact.current}
          <Button variant="text" iconType="full" aria-label="Open search" onclick={openSearch}><Icon path={mdiMagnify} /></Button>
        {/if}
        <DownloadPanel />
        <SettingsPanel />
      </div>
    {/if}
  </nav>
</header>

<style>
  header { position: sticky; top: 0; z-index: 5; background: var(--container); }
  nav {
    display: grid; grid-template-columns: 1fr minmax(0, 36rem) 1fr; gap: 1rem; align-items: center;
    max-width: 78rem; min-height: 72px; margin: auto; padding: .5rem clamp(1rem, 4vw, 3rem);
  }
  nav.compact { grid-template-columns: 1fr auto; gap: .5rem; min-height: max(64px, 4rem); padding-block: .25rem; }
  nav.compact.expanded { grid-template-columns: auto minmax(0, 1fr); }
  .brand { justify-self: start; display: inline-flex; align-items: center; min-height: 48px; font-size: 1.6rem; font-weight: 700; text-decoration: none; letter-spacing: -.04em; }
  .actions { justify-self: end; display: flex; gap: .25rem; }
  form { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: .25rem; --m3-field-outlined-shape: var(--m3-shape-full); }
  form > :global(:first-child) { min-width: 0; }
  form :global(label) { display: none; }
  form :global(input::placeholder) { color: var(--muted); opacity: 1; }
  @media (prefers-reduced-motion: no-preference) {
    .compact.expanded form { animation: reveal-search .2s ease-out; }
    @keyframes reveal-search { from { opacity: 0; translate: .5rem 0; } }
  }
</style>
