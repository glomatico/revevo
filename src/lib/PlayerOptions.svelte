<script lang="ts">
  import { Select } from 'm3-svelte';
  import { isHLSProvider } from 'vidstack';
  import type { MediaPlayerElement } from 'vidstack/elements';

  let { player }: { player?: MediaPlayerElement } = $props();
  const speeds = [0.5, 0.75, 1, 1.25, 1.5, 2].map(speed => ({ text: `${speed}×`, value: String(speed) }));
  let speed = $state('1');
  let quality = $state('auto');
  let renditions = $state<{ text: string; value: string }[]>([]);
  let canChoose = $state(false);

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

  function changeQuality(value: string) {
    if (!player) return;
    if (isHLSProvider(player.provider) && player.provider.instance) {
      player.provider.instance.nextLevel = value === 'auto' ? -1 : Number(value);
      syncHls();
    } else if (value === 'auto') player.qualities.autoSelect();
    else {
      const level = player.qualities[Number(value)];
      if (level) level.selected = true;
    }
  }
</script>

<div class="choices">
  <Select label="Video quality" options={[{ value: 'auto', text: 'Auto' }, ...renditions]}
    value={quality} disabled={!canChoose} onchange={event => changeQuality(event.currentTarget.value)} />
  <Select label="Playback speed" options={speeds} value={speed}
    onchange={event => { if (player) player.playbackRate = Number(event.currentTarget.value); }} />
</div>

<style>
  .choices { display: grid; gap: .75rem; min-width: 12rem; }
</style>
