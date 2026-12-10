<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import { Button, Card } from 'm3-svelte';
  import { mdiEarth, mdiRefresh } from '@mdi/js';
  import { getVevoAvailability, type VevoAvailability } from './api/vevo';
  import Icon from './Icon.svelte';

  let { children, embedded = false, availability = $bindable<VevoAvailability>() }: {
    children: Snippet;
    embedded?: boolean;
    availability?: VevoAvailability;
  } = $props();
  let checking = $state(false);
  let failed = $state(false);
  let controller: AbortController | undefined;
  const country = $derived.by(() => {
    const code = availability?.country;
    if (!code) return 'your location';
    try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) ?? code; }
    catch { return code; }
  });

  async function check() {
    controller?.abort();
    const request = new AbortController();
    controller = request;
    checking = true;
    failed = false;
    try {
      const result = await getVevoAvailability(AbortSignal.any([request.signal, AbortSignal.timeout(10000)]));
      if (request.signal.aborted) return;
      if (result.status !== 'unknown') availability = result;
      else failed = true;
    } catch {
      // Connection failures and incomplete responses cannot establish a country restriction.
      if (!request.signal.aborted) failed = true;
    } finally {
      if (!request.signal.aborted) checking = false;
    }
  }

  onMount(() => {
    void check();
    return () => controller?.abort();
  });
</script>

{#if availability?.status === 'restricted'}
  <div class="unavailable" class:embedded>
    <Card variant="filled" style="padding: 0">
      <section aria-labelledby="availability-title">
        <div class="message" role="alert">
          <div class="symbol" aria-hidden="true"><Icon path={mdiEarth} /></div>
          <h1 id="availability-title">Vevo isn’t available in your country</h1>
          <p>Vevo returned an empty catalog for {country}. <span class="guidance">Try again if you’ve changed networks.</span></p>
        </div>
        <Button iconType="left" disabled={checking} onclick={check}>
          <Icon path={mdiRefresh} /> {checking ? 'Checking…' : 'Try again'}
        </Button>
        {#if failed}<p role="status">Couldn’t verify availability. Check your connection and try again.</p>{/if}
      </section>
    </Card>
  </div>
{:else}
  {@render children()}
{/if}

<style>
  .unavailable { width: 100%; max-width: 40rem; margin: clamp(1rem, 5vh, 4rem) auto; color: var(--on-surface); text-align: center; }
  section { padding: clamp(1rem, 4vw, 2rem); }
  .symbol { margin-bottom: 1rem; color: var(--muted); }
  .symbol :global(svg) { width: 3rem; height: 3rem; }
  h1 { margin: 0; font-size: clamp(1.5rem, 5vw, 2rem); text-wrap: balance; }
  p { margin: 1rem 0; color: var(--muted); overflow-wrap: anywhere; }
  section > :global(button) { min-height: 44px; }
  .embedded { align-self: center; padding: .75rem; margin-block: 0; }
  @media (max-height: 22rem) {
    .embedded { padding: .5rem; }
    .embedded .symbol, .embedded .guidance { display: none; }
    .embedded section { padding: .5rem; }
    .embedded h1 { font-size: 1.125rem; }
    .embedded p { margin: .5rem 0; font-size: .8125rem; }
  }
</style>
