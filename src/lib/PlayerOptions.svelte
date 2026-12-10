<script lang="ts">
  import { SelectOutlined } from 'm3-svelte';
  import { isHLSProvider } from 'vidstack';
  import type { MediaPlayerElement } from 'vidstack/elements';
  import { preferences } from './preferences';

  let { player }: { player?: MediaPlayerElement } = $props();
  const speeds = [0.5, 0.75, 1, 1.25, 1.5, 2].map(speed => ({ text: `${speed}×`, value: String(speed) }));
  let speed = $state('1');
  let quality = $state('auto');
  let renditions = $state<{ text: string; value: string }[]>([]);
  let canChoose = $state(false);
  const preferred = $derived($preferences.quality);
  const preferredLevel = $derived(renditions.find(option => option.text === preferred)?.value ?? 'auto');

  function syncHls() {
    // Some HLS providers report manifest levels before Vidstack populates its quality list.
    const provider = player?.provider;
    if (!isHLSProvider(provider) || !provider.instance) return false;
    const hls = provider.instance;
    renditions = hls.levels.map((level, index) => ({
      text: level.height ? `${level.height}p` : `${Math.round(level.bitrate / 1000)} kbps`,
      value: String(index)
    })).reverse();
    quality = hls.autoLevelEnabled ? 'auto' : String(hls.manualLevel);
    canChoose = hls.levels.length > 1;
    return true;
  }

  $effect(() => {
    if (!player) return;
    const element = player;
    const events = ['hls-manifest-parsed', 'hls-levels-updated', 'hls-level-switching'];
    for (const event of events) element.addEventListener(event, syncHls);
    const stop = element.subscribe(state => {
      speed = String(state.playbackRate);
      if (syncHls()) return;
      const levels = state.qualities;
      canChoose = state.canSetQuality && levels.length > 1;
      quality = state.autoQuality || !state.quality ? 'auto' : String(levels.indexOf(state.quality));
      renditions = [...levels.entries()].sort(([, a], [, b]) => b.height - a.height)
        .map(([index, level]) => ({ text: level.height ? `${level.height}p` : level.id, value: String(index) }));
    });
    return () => {
      stop();
      for (const event of events) element.removeEventListener(event, syncHls);
    };
  });

  // Store the rendition label (e.g. 720p), since stream indexes vary from one video to the next.
  // A video without the preferred rendition stays on Auto without erasing the preference.
  $effect(() => {
    if (!player || !canChoose || preferredLevel === quality) return;
    if (isHLSProvider(player.provider) && player.provider.instance) {
      player.provider.instance.nextLevel = preferredLevel === 'auto' ? -1 : Number(preferredLevel);
      syncHls();
    } else if (preferredLevel === 'auto') player.qualities.autoSelect();
    else {
      const level = player.qualities[Number(preferredLevel)];
      if (level) level.selected = true;
    }
  });

  function rememberQuality(value: string) {
    $preferences.quality = renditions.find(option => option.value === value)?.text ?? 'auto';
  }
</script>

<div class="choices">
  <SelectOutlined label="Video quality" options={[{ value: 'auto', text: 'Auto' }, ...renditions]}
    value={quality} disabled={!canChoose} onchange={event => rememberQuality(event.currentTarget.value)} />
  <SelectOutlined label="Playback speed" options={speeds} value={speed}
    onchange={event => { if (player) player.playbackRate = Number(event.currentTarget.value); }} />
</div>

<style>
  .choices { display: grid; gap: 1rem; min-width: 12rem; padding-top: .375rem; --m3v-background: var(--container); }
</style>
