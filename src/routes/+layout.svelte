<script lang="ts">
  import './app.css';
  let { children } = $props();
</script>

<svelte:head><title>Revevo</title></svelte:head>
<a href="#main" class="skip">Skip to content</a>
<header><nav aria-label="Main"><a class="brand" href="/">Revevo</a></nav></header>
<main id="main">{@render children()}</main>
<footer>Revevo · Not affiliated with Vevo.</footer>
