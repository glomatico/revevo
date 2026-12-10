<script lang="ts">
  let { label }: { label: string } = $props();
</script>

<span class="spinner" role="status">
  <svg width="36" height="36" viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <circle cx="20" cy="20" r="16" stroke="currentColor" stroke-width="4" opacity=".18" />
    <circle cx="20" cy="20" r="16" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-dasharray="65 101" />
  </svg>
  <span class="label">{label}</span>
</span>

<style>
  .spinner { position: relative; display: inline-flex; vertical-align: middle; color: var(--primary); }
  svg { animation: spin .9s linear infinite; }
  .label { position: absolute; width: 1px; height: 1px; clip-path: inset(50%); overflow: hidden; white-space: nowrap; }
  @keyframes spin { to { transform: rotate(1turn); } }
  @media (prefers-reduced-motion: reduce) { svg { animation: none; } }
</style>
