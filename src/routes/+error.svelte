<script lang="ts">
  import { page } from '$app/state';
  import { Button, Card } from 'm3-svelte';
  import { mdiHomeOutline, mdiPlay, mdiRefresh, mdiVideoOffOutline } from '@mdi/js';
  import Icon from '#lib/Icon.svelte';

  const notFound = $derived(page.status === 404);
  const title = $derived(notFound ? 'Page not found' : 'Something went wrong');
</script>

<svelte:head>
  <title>{title} · Revevo</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<div class="error-page">
  <Card variant="filled">
    <section aria-labelledby="error-title">
      <div class="off-air" aria-hidden="true">
        <span class="signal"><Icon path={mdiVideoOffOutline} /> OFF AIR</span>
        <span class="code">{page.status}</span>
        <span class="track"><span></span></span>
      </div>
      <div class="message">
        <p class="eyebrow">{page.status} · {title}</p>
        <h1 id="error-title">{notFound ? 'This page is off the air.' : 'Playback hit a little snag.'}</h1>
        <p class="description">
          {notFound
            ? 'We couldn’t find that page. The link may have changed, but there’s plenty of music still playing.'
            : 'We couldn’t open this page. Try refreshing, or head back to Discover to keep the music going.'}
        </p>
        <div class="actions">
          <Button iconType="left" href="/"><Icon path={mdiHomeOutline} /> Back to Discover</Button>
          {#if notFound}
            <Button variant="tonal" iconType="left" href="/video/USIV30110053"><Icon path={mdiPlay} /> Related Video</Button>
          {:else}
            <Button variant="outlined" iconType="left" onclick={() => window.location.reload()}><Icon path={mdiRefresh} /> Try again</Button>
          {/if}
        </div>
        {#if notFound}<p class="aside">Our recommendation algorithm has a sense of humor.</p>{/if}
      </div>
    </section>
  </Card>
</div>

<style>
  .error-page { max-width: 52rem; margin: clamp(1rem, 5vh, 4rem) auto; }
  section { overflow: hidden; border-radius: var(--card-shape); }
  .off-air {
    position: relative; display: grid; place-items: center; min-height: 13rem; padding: 2.75rem 1.5rem;
    background: repeating-linear-gradient(0deg, transparent 0 3px, rgb(255 255 255 / 3%) 3px 4px), #101010;
    color: #eee;
  }
  .signal { position: absolute; top: 1rem; left: 1.25rem; display: flex; align-items: center; gap: .5rem; font-size: .75rem; font-weight: 600; letter-spacing: .14em; color: #bdbdbd; }
  .code { font-size: clamp(5rem, 16vw, 9rem); font-weight: 700; line-height: 1; letter-spacing: -.06em; }
  .track { position: absolute; inset: auto 1.25rem 1rem; height: 3px; border-radius: 1rem; background: #3b3b3b; }
  .track span { display: block; width: 18%; height: 100%; border-radius: inherit; background: #bdbdbd; }
  .message { padding: clamp(1.25rem, 5vw, 2.5rem); }
  .eyebrow { margin: 0 0 .75rem; font-size: .8125rem; font-weight: 600; color: var(--muted); }
  h1 { margin: 0; text-wrap: balance; }
  .description { max-width: 42rem; margin: 1rem 0 1.5rem; color: var(--muted); text-wrap: pretty; }
  .actions { display: flex; flex-wrap: wrap; gap: .75rem; }
  .actions > :global(a), .actions > :global(button) { min-height: 48px; }
  .aside { margin: 1.25rem 0 0; font-size: .8125rem; color: var(--muted); }
  @media (max-width: 30rem) {
    .actions > :global(a), .actions > :global(button) { flex: 1 1 100%; }
  }
</style>
