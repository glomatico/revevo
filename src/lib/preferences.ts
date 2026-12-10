// Keep the original storage key so returning listeners retain their preferences.
export function readPreferences() {
  const defaults = { enableCaptions: false, disableAutoplay: false, hideExplicit: false, playbackMethod: 'hls' };
  try {
    const saved = JSON.parse(localStorage.getItem('app-settings') ?? '{}');
    return {
      enableCaptions: saved.enableCaptions === true,
      disableAutoplay: saved.disableAutoplay === true,
      hideExplicit: saved.hideExplicit === true,
      playbackMethod: saved.playbackMethod === 'mp4' ? 'mp4' : 'hls'
    };
  } catch {
    return defaults;
  }
}
