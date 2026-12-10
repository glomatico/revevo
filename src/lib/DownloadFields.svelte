<script lang="ts">
  import { SelectOutlined, Switch } from 'm3-svelte';
  import type { DownloadOptions } from './download-options';

  let { options, onchange, heights, hls = true, mp4 = true, captions = true }: {
    options: DownloadOptions; onchange: (value: DownloadOptions) => void; heights?: number[];
    hls?: boolean; mp4?: boolean; captions?: boolean;
  } = $props();
  const sources = $derived([
    ...(hls ? [{ value: 'hls', text: 'HLS · Highest quality' }] : []),
    ...(mp4 ? [{ value: 'mp4', text: 'Raw MP4' }] : [])
  ]);
  const resolutions = $derived([...new Set(heights ?? [2160, 1440, 1080, 720, 540, 480, 360, 240, options.resolution])]
    .filter(Boolean).sort((a, b) => b - a).map(height => ({ value: String(height), text: `${height}p` })));
</script>

<div class="fields">
  <SelectOutlined label="Download source" options={sources} value={options.method}
    onchange={event => onchange({ ...options, method: event.currentTarget.value === 'mp4' ? 'mp4' : 'hls' })} />
  {#if options.method === 'hls'}
    <SelectOutlined label="Resolution" value={String(options.resolution)}
      options={[{ value: '0', text: 'Highest available' }, ...resolutions]}
      onchange={event => onchange({ ...options, resolution: Number(event.currentTarget.value) })} />
    <SelectOutlined label="Container" value={options.container}
      options={[{ value: 'mkv', text: 'Matroska (.mkv)' }, { value: 'mp4', text: 'MP4 (.mp4)' }]}
      onchange={event => onchange({ ...options, container: event.currentTarget.value === 'mp4' ? 'mp4' : 'mkv' })} />
    <label>{captions ? 'Embed subtitles when available' : 'No subtitles available'}
      <Switch disabled={!captions} bind:checked={() => captions && options.subtitles, subtitles => onchange({ ...options, subtitles })} />
    </label>
    <label>Embed metadata tags
      <Switch bind:checked={() => options.tags, tags => onchange({ ...options, tags })} />
    </label>
  {:else}
    <small>Downloads Vevo’s original MP4 unchanged.</small>
  {/if}
</div>

<style>
  .fields { display: grid; gap: .875rem; min-width: 0; }
  label { display: flex; justify-content: space-between; align-items: center; gap: 1rem; min-height: 44px; }
  small { color: var(--muted); }
</style>
