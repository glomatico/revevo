<script lang="ts">
  import { mdiClose, mdiCogOutline, mdiRestore } from '@mdi/js';
  import Icon from './Icon.svelte';
  import { preferences } from './preferences';

  let dialog: HTMLDialogElement;
  const toggles = [
    { key: 'enableCaptions', label: 'Enable captions', hint: 'Show captions by default when a video has them.' },
    { key: 'hideExplicit', label: 'Hide explicit videos', hint: 'Filter explicit videos from results where supported.' },
    { key: 'disableAutoplay', label: 'Disable autoplay', hint: 'Don’t start playback or advance to the next video automatically.' }
  ] as const;
</script>

<button type="button" class="icon-button" aria-label="App settings" aria-haspopup="dialog" onclick={() => dialog.showModal()}>
  <Icon path={mdiCogOutline} />
</button>

<dialog bind:this={dialog} aria-labelledby="settings-title" closedby="any">
  <div class="heading">
    <h2 id="settings-title">Settings</h2>
    <button class="icon-button" type="button" aria-label="Close settings" onclick={() => dialog.close()}>
      <Icon path={mdiClose} />
    </button>
  </div>

  <fieldset>
    <legend>Playback method</legend>
    <div class="formats">
      {#each ['hls', 'mp4'] as format}
        <label><input type="radio" name="playback-method" value={format} bind:group={$preferences.playbackMethod} />{format.toUpperCase()}</label>
      {/each}
    </div>
  </fieldset>

  {#each toggles as toggle}
    <label class="setting">
      <span><strong>{toggle.label}</strong><small id={toggle.key}>{toggle.hint}</small></span>
      <input type="checkbox" role="switch" aria-label={toggle.label} aria-describedby={toggle.key} bind:checked={$preferences[toggle.key]} />
    </label>
  {/each}

  <button class="reset" type="button" onclick={preferences.reset}><Icon path={mdiRestore} /> Reset to defaults</button>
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
    border: 1px solid var(--outline); border-radius: 2rem; cursor: pointer;
  }
  .formats label:has(:checked) { border-color: var(--primary); background: var(--container); color: var(--primary); }
  input { accent-color: var(--primary); cursor: pointer; }
  .setting { display: flex; gap: 1rem; align-items: center; justify-content: space-between; padding: 1rem 0; border-bottom: 1px solid var(--container); cursor: pointer; }
  .setting small { display: block; color: var(--muted); }
  .setting input {
    appearance: none; display: flex; align-items: center; flex: none; width: 52px; height: 32px; margin: 0;
    border-radius: 2rem; border: 2px solid var(--outline); background: var(--container);
  }
  .setting input::before { content: ''; width: 16px; height: 16px; margin-left: 6px; border-radius: 50%; background: var(--outline); }
  .setting input:checked { background: var(--primary); border-color: var(--primary); }
  .setting input:checked::before { width: 24px; height: 24px; margin-left: 22px; background: var(--on-primary); }
  .reset { display: inline-flex; align-items: center; gap: .5rem; margin-top: 1.5rem; background: transparent; color: var(--primary); border: 1px solid var(--outline); }
  @media (forced-colors: active) { .setting input { appearance: auto; } .setting input::before { display: none; } }
</style>
