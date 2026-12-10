import type { MediaPlayerElement } from 'vidstack/elements';

let activePlayer: MediaPlayerElement | undefined;

/** Vidstack supplies metadata and play/pause/seek actions; add position and lifecycle cleanup. */
export function trackMediaSession(player: MediaPlayerElement) {
  if (!('mediaSession' in navigator)) return;
  const session = navigator.mediaSession;
  activePlayer = player;
  function updatePosition() {
    const { duration, currentTime, playbackRate } = player;
    try {
      if (Number.isFinite(duration) && duration > 0 && Number.isFinite(currentTime) && playbackRate > 0) {
        session.setPositionState?.({ duration, playbackRate, position: Math.max(0, Math.min(currentTime, duration)) });
      } else {
        session.setPositionState?.();
      }
    } catch {
      // Some browsers expose Media Session without supporting position updates.
    }
  }
  const events = ['time-update', 'duration-change', 'rate-change', 'can-play'] as const;
  events.forEach(event => player.addEventListener(event, updatePosition));
  updatePosition();
  return () => {
    events.forEach(event => player.removeEventListener(event, updatePosition));
    // A keyed source/video switch can connect its replacement before this effect cleans up.
    queueMicrotask(() => {
      if (activePlayer !== player) return;
      activePlayer = undefined;
      session.metadata = null;
      session.playbackState = 'none';
      try { session.setPositionState?.(); } catch {}
    });
  };
}

export function setMediaSessionNext(next: (() => void) | null) {
  if (!('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.setActionHandler('nexttrack', next);
    return () => { navigator.mediaSession.setActionHandler('nexttrack', null); };
  } catch {
    // Unsupported media actions must not prevent playback.
  }
}
