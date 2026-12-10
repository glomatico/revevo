export function searchTab(value: string | null) {
  return value === 'artists' || value === 'playlists' ? value : 'videos';
}
