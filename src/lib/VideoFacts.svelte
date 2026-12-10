<script lang="ts">
  import type { Fact } from './video-metadata';
  let { rows }: { rows: Fact[] } = $props();
  const present = $derived(rows.filter(([, value]) => value != null && value !== ''));
</script>

{#if present.length}
  <dl>
    {#each present as [label, value]}
      <div>
        <dt>{label}</dt>
        <dd>
          {#if typeof value === 'number'}{value.toLocaleString()}
          {:else if typeof value === 'boolean'}{value ? 'Yes' : 'No'}
          {:else}{value}{/if}
        </dd>
      </div>
    {/each}
  </dl>
{/if}

<style>
  dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(11rem, 100%), 1fr)); gap: .875rem 1.25rem; margin: .75rem 0; }
  dt { color: var(--muted); font-size: .8125rem; }
  dd { margin: .15rem 0 0; overflow-wrap: anywhere; font-variant-numeric: tabular-nums; }
</style>
