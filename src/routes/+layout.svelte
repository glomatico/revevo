<script lang="ts">
  import './app.css';
  import TopBar from '#lib/TopBar.svelte';
  import Icon from '#lib/Icon.svelte';
  import { mdiGithub } from '@mdi/js';
  import { Button } from 'm3-svelte';
  let { children } = $props();
</script>

<svelte:head><title>Revevo</title></svelte:head>
<a href="#main" class="skip">Skip to content</a>
<TopBar />
<main id="main">{@render children()}</main>
<footer>
  <span>Revevo · Not affiliated with Vevo.</span>
  <Button variant="text" iconType="full" href="https://github.com/glomatico/revevo"
    target="_blank" rel="noreferrer" aria-label="Revevo on GitHub"><Icon path={mdiGithub} /></Button>
</footer>

<style>
  footer { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
</style>
