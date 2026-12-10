<script lang="ts">
  import type { Snippet } from 'svelte';
  import { mdiClose } from '@mdi/js';
  import { Button } from 'm3-svelte';
  import Icon from './Icon.svelte';

  let { title, children }: { title: string; children: Snippet } = $props();
  let dialog: HTMLDialogElement;
  const titleId = $props.id();
  export function show() { dialog.showModal(); }
</script>

<dialog bind:this={dialog} aria-labelledby={titleId} closedby="any">
  <div class="heading">
    <h2 id={titleId}>{title}</h2>
    <Button variant="text" iconType="full" aria-label={`Close ${title.toLowerCase()}`} onclick={() => dialog.close()}>
      <Icon path={mdiClose} />
    </Button>
  </div>
  {@render children()}
</dialog>

<style>
  dialog {
    position: fixed; inset: 0 0 0 auto; margin: 0; width: min(25rem, 100%);
    height: 100%; max-height: 100%; max-width: 100%; overflow-y: auto; overscroll-behavior: contain;
    padding: 1rem clamp(1rem, 4vw, 1.75rem) 2rem; border: 0; border-radius: 1.75rem 0 0 1.75rem;
    color: var(--on-surface); background: var(--surface);
  }
  dialog::backdrop { background: rgb(0 0 0 / 45%); }
  .heading { display: flex; align-items: center; justify-content: space-between; margin-bottom: 1.5rem; }
  .heading h2 { margin: 0; }
  @media (prefers-reduced-motion: no-preference) {
    dialog[open] { animation: slide-in .24s ease-out; }
    dialog[open]::backdrop { animation: fade-in .2s ease-out; }
    @keyframes slide-in { from { transform: translateX(100%); } }
    @keyframes fade-in { from { opacity: 0; } }
  }
</style>
