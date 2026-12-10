import type { PlaylistCard } from './api/vevo';

export function collectionHref({ id, type }: Pick<PlaylistCard, 'id' | 'type'>) {
  return `/${type === 'playlist' ? 'section' : 'playlist'}/${encodeURIComponent(id)}`;
}
