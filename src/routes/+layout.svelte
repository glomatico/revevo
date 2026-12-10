<script lang="ts">
  import './app.css';
  import TopBar from '#lib/TopBar.svelte';
  let { children } = $props();
</script>

<svelte:head><title>Revevo</title></svelte:head>
<a href="#main" class="skip">Skip to content</a>
<TopBar />
<main id="main">{@render children()}</main>
<footer>Revevo · Not affiliated with Vevo.</footer>
