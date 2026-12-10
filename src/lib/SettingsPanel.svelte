<script lang="ts">
  import { mdiCogOutline, mdiRestore } from '@mdi/js';
  import SidePanel from './SidePanel.svelte';
  import Icon from './Icon.svelte';
  import DownloadFields from './DownloadFields.svelte';
  import { preferences } from './preferences';
  import { Button, RadioAnim1, Switch } from 'm3-svelte';

  let panel: ReturnType<typeof SidePanel>;
  const toggles = [
    { key: 'enableCaptions', label: 'Enable captions', hint: 'Show captions by default when a video has them.' },
    { key: 'hideExplicit', label: 'Hide explicit videos', hint: 'Filter explicit videos from results where supported.' },
    { key: 'disableAutoplay', label: 'Disable autoplay', hint: 'Don’t start playback or advance to the next video automatically.' }
  ] as const;
</script>

<Button variant="text" iconType="full" aria-label="App settings" aria-haspopup="dialog" onclick={() => panel.show()}>
  <Icon path={mdiCogOutline} />
</Button>

<SidePanel title="Settings" bind:this={panel}>
  <fieldset>
    <legend>Theme</legend>
    <div class="formats">
      {#each ['system', 'dark', 'light'] as theme}
        <label><RadioAnim1><input type="radio" name="theme" value={theme} bind:group={$preferences.theme} /></RadioAnim1>{theme[0].toUpperCase() + theme.slice(1)}</label>
      {/each}
    </div>
  </fieldset>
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

  <h3>Downloads</h3>
  <DownloadFields options={$preferences.download} onchange={download => { $preferences.download = download; }} />
  <label class="setting">
    <span><strong>Ask before downloading</strong><small>Show these options for each download.</small></span>
    <Switch aria-label="Ask before downloading" bind:checked={$preferences.askBeforeDownload} />
  </label>
  <div class="reset"><Button variant="outlined" iconType="left" onclick={preferences.reset}><Icon path={mdiRestore} /> Reset to defaults</Button></div>
</SidePanel>

<style>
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
</style>
