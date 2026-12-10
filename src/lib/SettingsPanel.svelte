<script lang="ts">
  import { mdiClose, mdiCogOutline, mdiRestore } from '@mdi/js';
  import Icon from './Icon.svelte';
  import { preferences } from './preferences';
  import { Button, RadioAnim1, Switch } from 'm3-svelte';

  let dialog: HTMLDialogElement;
  const toggles = [
    { key: 'enableCaptions', label: 'Enable captions', hint: 'Show captions by default when a video has them.' },
    { key: 'hideExplicit', label: 'Hide explicit videos', hint: 'Filter explicit videos from results where supported.' },
    { key: 'disableAutoplay', label: 'Disable autoplay', hint: 'Don’t start playback or advance to the next video automatically.' }
  ] as const;
</script>

<Button variant="text" iconType="full" aria-label="App settings" aria-haspopup="dialog" onclick={() => dialog.showModal()}>
  <Icon path={mdiCogOutline} />
</Button>

<dialog bind:this={dialog} aria-labelledby="settings-title" closedby="any">
  <div class="heading">
    <h2 id="settings-title">Settings</h2>
    <Button variant="text" iconType="full" aria-label="Close settings" onclick={() => dialog.close()}>
      <Icon path={mdiClose} />
    </Button>
  </div>

  <fieldset>
    <legend>Playback method</legend>
    <div class="formats">
      {#each ['hls', 'mp4'] as format}
        <label><RadioAnim1><input type="radio" name="playback-method" value={format} bind:group={$preferences.playbackMethod} /></RadioAnim1>{format.toUpperCase()}</label>
      {/each}
    </div>
  </fieldset>

  {#each toggles as toggle}
    <label class="setting">
      <span><strong>{toggle.label}</strong><small id={toggle.key}>{toggle.hint}</small></span>
      <Switch aria-label={toggle.label} aria-describedby={toggle.key} bind:checked={$preferences[toggle.key]} />
    </label>
  {/each}

  <div class="reset"><Button variant="outlined" iconType="left" onclick={preferences.reset}><Icon path={mdiRestore} /> Reset to defaults</Button></div>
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
  fieldset { border: 0; padding: 0; margin: 0 0 1rem; }
  legend, strong { font-weight: 600; }
  .formats { display: flex; gap: .5rem; margin-top: .5rem; }
  .formats label {
    display: flex; flex: 1; gap: .5rem; min-height: 48px; align-items: center; justify-content: center;
    cursor: pointer;
  }
  .setting { display: flex; gap: 1rem; align-items: center; justify-content: space-between; padding: 1rem 0; border-bottom: 1px solid var(--container); cursor: pointer; }
  .setting small { display: block; color: var(--muted); }
  .reset { margin-top: 1.5rem; }
  @media (prefers-reduced-motion: no-preference) {
    dialog[open] { animation: slide-in .24s ease-out; }
    dialog[open]::backdrop { animation: fade-in .2s ease-out; }
    @keyframes slide-in { from { transform: translateX(100%); } }
    @keyframes fade-in { from { opacity: 0; } }
  }
</style>
