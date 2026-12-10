<script lang="ts">
  import { CircularProgress, LoadingIndicator } from 'm3-svelte';
  import { MediaQuery } from 'svelte/reactivity';
  let { label }: { label: string } = $props();
  const reduceMotion = new MediaQuery('(prefers-reduced-motion: reduce)');
</script>

{#if reduceMotion.current}
  <CircularProgress size={36} percent={70} role="img" aria-label={label} />
{:else}
  <LoadingIndicator size={36} center={false} aria-label={label} />
{/if}
