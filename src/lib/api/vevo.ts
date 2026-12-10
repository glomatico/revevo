const endpoint = 'https://api.vevo.com/graphql';
const browserToken = 'fny8q3azy3jy94wsjavj3hr3gc';
export const pageSize = 24;
const homePageSize = 6;
export const popularPlaylistId = 'popular';

interface ArtistRef {
  id: string;
  name: string;
}

export interface ArtistCard extends ArtistRef {
  thumbnail: string | null;
}

export interface VideoCard {
  id: string;
  title: string;
  thumbnail: string | null;
  explicit: boolean;
  unavailable: boolean;
  hls: string | null;
  captions: { vtt: { url: string } | null } | null;
  mp4: { quality: string; url: string }[] | null;
  created: string | null;
  duration: number;
  viewCounts?: { total: number | null } | null;
  artists: { artist: ArtistRef | null }[];
}

export interface Video extends VideoCard {
  artists: { role: string; artist: (ArtistRef & { thumbnail: string | null }) | null }[];
  lyricVideo: boolean;
  genre: string | null;
  label: string | null;
  copyright: string | null;
  copyrightYear: number | null;
  viewCounts: { total: number; day: number; week: number; month: number | null } | null;
  dash: string | null;
  captions: Record<'vtt' | 'srt' | 'ttml', { url: string } | null> | null;
}

export type VideoPreview = Pick<VideoCard, 'id' | 'title' | 'thumbnail' | 'duration' | 'mp4' | 'unavailable'> & {
  artists: { artist: Pick<ArtistRef, 'name'> | null }[];
};

export interface VideoPage {
  videos: VideoCard[];
  title?: string;
  itemsCount?: number;
  nextOffset: number | null;
}

export interface VevoAvailability {
  status: 'available' | 'restricted' | 'unknown';
}

interface Collection {
  title: string;
  itemsCount?: number;
  items: { video: VideoCard | null }[];
}

export interface PlaylistCard {
  id: string;
  title: string;
  thumbnail: string | null;
  type: string;
}

export interface PlaylistItem {
  video: VideoCard | null;
  container: PlaylistCard | null;
}

export interface Playlist extends PlaylistCard {
  description: string | null;
  itemsCount: number;
  items: PlaylistItem[];
}

export interface CollectionPreview extends PlaylistCard {
  description: string | null;
  items: {
    video: Pick<VideoCard, 'id' | 'thumbnail'> | null;
    container: Pick<PlaylistCard, 'id' | 'thumbnail'> | null;
  }[];
}

interface ArtistResult extends ArtistRef {
  thumbnail: string | null;
  viewCounts: { total: number | null } | null;
  videos: { itemsCount: number; items: VideoCard[] };
}

const cardFields = 'id title thumbnail explicit unavailable created duration hls captions { vtt { url } } mp4 { quality url } artists { artist { id name } }';
const playlistCardFields = 'id title thumbnail type';
const playlistFields = `${playlistCardFields} description itemsCount`;
const itemFields = `video { ${cardFields} } container { ${playlistCardFields} }`;

async function request<T>(query: string, variables: Record<string, unknown>, signal: AbortSignal, optionalField?: string): Promise<T> {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${browserToken}` },
    body: JSON.stringify({ query, variables }),
    signal
  });
  if (!response.ok) throw new Error(`Vevo returned HTTP ${response.status}.`);
  const { data, errors }: { data?: T; errors?: { message: string; path?: (string | number)[] }[] } = await response.json();
  const failures = errors?.filter(error => !optionalField || error.path?.[0] !== optionalField);
  if (failures?.length) throw new Error(failures.map(({ message }) => message).join('; '));
  if (!data) throw new Error('Vevo returned no data.');
  return data;
}

export async function getVevoAvailability(signal: AbortSignal): Promise<VevoAvailability> {
  // Unsupported regions can return HTTP 200 with an empty catalog.
  // Check its count independently of the current search, route, and saved preferences.
  const { catalog } = await request<{
    catalog?: { itemsCount?: number } | null;
  }>(
    `query Availability {
      catalog: videoSearch(query: "", offset: 0, limit: 1, explicit: true) { itemsCount }
    }`, {}, signal
  );
  const count = catalog?.itemsCount;
  if (typeof count !== 'number' || !Number.isInteger(count) || count < 0) return { status: 'unknown' };
  return { status: count === 0 ? 'restricted' : 'available' };
}

function visiblePlaylist(playlist: Playlist | null, explicit: boolean) {
  if (!playlist || !['video', 'playlist'].includes(playlist.type)) return null;
  // Artist mixes are tagged "playlist" even though their entries are videos.
  const hasOnlyVideos = playlist.items.some(item => item.video?.id) && !playlist.items.some(item => item.container?.id);
  const type = hasOnlyVideos ? 'video' : playlist.type;
  const items = playlist.items.filter(({ video, container }) =>
    type === 'playlist' ? !!container?.id : video?.id && (explicit || !video.explicit)
  );
  return { ...playlist, type, items };
}

export async function getHomePage(offset: number, explicit: boolean, signal: AbortSignal) {
  const { home } = await request<{ home: { itemsCount: number; items: { container: Playlist | null }[] } | null }>(
    `query Discover($offset: Int!, $explicit: Boolean!) {
      home { itemsCount items(offset: $offset, limit: ${homePageSize}, explicit: $explicit) {
        container { ${playlistFields} items(limit: 8, explicit: $explicit) { ${itemFields} } }
      } }
    }`, { offset, explicit }, signal
  );
  const items = home?.items ?? [];
  const sections = items.flatMap(({ container }) => {
    const section = visiblePlaylist(container, explicit);
    return section?.items.length ? [section] : [];
  });
  return { sections, nextOffset: nextOffset(offset, items.length, home?.itemsCount, homePageSize) };
}

export async function getPlaylistPage(id: string, offset: number, explicit: boolean, signal: AbortSignal) {
  if (id === popularPlaylistId) {
    const { title, videos, itemsCount, nextOffset } = await getPopularVideos(offset, explicit, signal);
    const playlist: Playlist = {
      id, title, type: 'video', thumbnail: videos[0]?.thumbnail ?? null, description: null,
      itemsCount, items: videos.map(video => ({ video, container: null }))
    };
    return { playlist, nextOffset };
  }
  const { container } = await request<{ container: Playlist | null }>(
    `query Playlist($id: String!, $offset: Int!, $explicit: Boolean!) {
      container(id: $id) { ${playlistFields} items(offset: $offset, limit: ${pageSize}, explicit: $explicit) { ${itemFields} } }
    }`, { id, offset, explicit }, signal
  );
  return {
    playlist: visiblePlaylist(container, explicit),
    nextOffset: nextOffset(offset, container?.items.length ?? 0, container?.itemsCount)
  };
}

export async function getVideo(id: string, signal: AbortSignal) {
  const data = await request<{ video: Video | null }>(
    `query Video($id: String!) { video(id: $id) {
      id title thumbnail artists { role artist { id name thumbnail } }
      explicit lyricVideo unavailable created duration genre label copyright copyrightYear
      viewCounts { total day week month }
      hls dash mp4 { quality url } captions { vtt { url } srt { url } ttml { url } }
    } }`, { id }, signal
  );
  return data.video;
}

export async function getVideoPreview(id: string, signal: AbortSignal) {
  const { video } = await request<{ video: VideoPreview | null }>(
    `query VideoPreview($id: String!) { video(id: $id) {
      id title thumbnail duration unavailable mp4 { quality url } artists { artist { name } }
    } }`, { id }, signal
  );
  return video;
}

export async function getArtistPreview(id: string, signal: AbortSignal) {
  const { artist } = await request<{ artist: ArtistCard | null }>(
    `query ArtistPreview($id: String!) { artist(id: $id) { id name thumbnail } }`, { id }, signal
  );
  return artist;
}

export async function getCollectionPreview(id: string, signal: AbortSignal): Promise<CollectionPreview | null> {
  if (id === popularPlaylistId) {
    const { videoSearch } = await request<{
      videoSearch: { items: Pick<VideoCard, 'id' | 'thumbnail'>[] } | null;
    }>(
      `query PopularPreview {
        videoSearch(query: "", offset: 0, limit: 4, explicit: true) { items { id thumbnail } }
      }`, {}, signal
    );
    return videoSearch ? {
      id, title: 'Popular', type: 'video', thumbnail: null,
      description: 'Discover popular music videos on Revevo.',
      items: videoSearch.items.map(video => ({ video, container: null }))
    } : null;
  }
  const { container } = await request<{ container: CollectionPreview | null }>(
    `query CollectionPreview($id: String!) { container(id: $id) {
      id title description thumbnail type
      items(offset: 0, limit: 4, explicit: true) { video { id thumbnail } container { id thumbnail } }
    } }`, { id }, signal
  );
  return container;
}

export async function getCaptionText(url: string, signal: AbortSignal) {
  try {
    const response = await fetch(url, { signal });
    if (!response.ok) return;
    const text = await response.text();
    if (!signal.aborted && /^WEBVTT(?:[ \t\r\n]|$)/.test(text)) return text;
  } catch {
    // A missing or unreachable sidecar must not interrupt playback.
  }
}

function nextOffset(offset: number, count: number, total?: number, limit = pageSize) {
  const next = offset + count;
  return count < limit || (total !== undefined && next >= total) ? null : next;
}

export async function searchVideos(query: string, offset: number, explicit: boolean, signal: AbortSignal) {
  const data = await request<{ videoSearch: { items: VideoCard[]; itemsCount: number } }>(
    `query Search($query: String!, $offset: Int, $explicit: Boolean) {
      videoSearch(query: $query, offset: $offset, limit: ${pageSize}, explicit: $explicit) {
        itemsCount items { ${cardFields} }
      }
    }`, { query, offset, explicit }, signal
  );
  const { items, itemsCount } = data.videoSearch;
  return { videos: items, itemsCount, nextOffset: nextOffset(offset, items.length, itemsCount) };
}

async function getPopularVideos(offset: number, explicit: boolean, signal: AbortSignal) {
  const page = await searchVideos('', offset, explicit, signal);
  return { ...page, title: 'Popular', videos: page.videos.filter(video => video?.id && (explicit || !video.explicit)) };
}

export async function searchArtists(query: string, offset: number, explicit: boolean, signal: AbortSignal) {
  const { artistSearch } = await request<{ artistSearch: { items: ArtistCard[]; itemsCount: number } }>(
    `query SearchArtists($query: String!, $offset: Int, $explicit: Boolean) {
      artistSearch(query: $query, offset: $offset, limit: ${pageSize}, explicit: $explicit) {
        itemsCount items { id name thumbnail }
      }
    }`, { query, offset, explicit }, signal
  );
  return { items: artistSearch.items, nextOffset: nextOffset(offset, artistSearch.items.length, artistSearch.itemsCount) };
}

export async function searchPlaylists(query: string, offset: number, explicit: boolean, signal: AbortSignal) {
  const { playlistSearch } = await request<{ playlistSearch: { items: PlaylistCard[]; itemsCount: number } }>(
    `query SearchPlaylists($query: String!, $offset: Int, $explicit: Boolean) {
      playlistSearch(query: $query, offset: $offset, limit: ${pageSize}, explicit: $explicit) {
        itemsCount items { ${playlistCardFields} }
      }
    }`, { query, offset, explicit }, signal
  );
  const { items, itemsCount } = playlistSearch;
  return { items, nextOffset: nextOffset(offset, items.length, itemsCount) };
}

export async function getArtistPage(id: string, offset: number, explicit: boolean, signal: AbortSignal) {
  // Build the channel-name candidate from the route slug so both fields can share a request.
  const channelName = `${id.replace(/[^\p{L}\p{N}]/gu, '')}VEVO`;
  const { artist, youtubeChannel } = await request<{
    artist: ArtistResult | null; youtubeChannel?: { id: string | null } | null;
  }>(
    `query Artist($id: String!, $offset: Int, $explicit: Boolean, $channelName: String!, $includeChannel: Boolean!) {
      artist(id: $id) {
        id name thumbnail viewCounts { total }
        videos(offset: $offset, limit: ${pageSize}, explicit: $explicit) { itemsCount items { ${cardFields} viewCounts { total } } }
      }
      youtubeChannel(name: $channelName) @include(if: $includeChannel) { id }
    }`, { id, offset, explicit, channelName, includeChannel: offset === 0 }, signal, 'youtubeChannel'
  );
  const videos = artist?.videos.items ?? [];
  return {
    artist: artist?.name ? {
      name: artist.name, thumbnail: artist.thumbnail, views: artist.viewCounts?.total,
      count: artist.videos.itemsCount, youtubeChannelId: youtubeChannel?.id ?? null
    } : null,
    videos, nextOffset: nextOffset(offset, videos.length, artist?.videos.itemsCount)
  };
}

export async function getArtistMixStart(artistId: string, explicit: boolean, signal: AbortSignal) {
  type Mix = { id: string; itemsCount: number; items: { video: Pick<Video, 'id' | 'explicit' | 'unavailable'> | null }[] };
  let offset: number | null = 0;
  while (offset !== null && !signal.aborted) {
    const { mix } = await request<{ mix: Mix | null }>(
      `query ArtistMix($artistId: String!, $offset: Int!, $explicit: Boolean!) {
        mix: continuousPlay(artistId: $artistId) { id itemsCount
          items(offset: $offset, limit: ${pageSize}, explicit: $explicit) { video { id explicit unavailable } }
        }
      }`, { artistId, offset, explicit }, signal
    );
    if (!mix?.id || signal.aborted) return null;
    const first = mix.items.find(({ video }) => video?.id && !video.unavailable && (explicit || !video.explicit));
    if (first?.video) return { playlistId: mix.id, videoId: first.video.id };
    offset = nextOffset(offset, mix.items.length, mix.itemsCount);
  }
  return null;
}

export async function getQueue(seed: string, playlist: string | null, offset: number, explicit: boolean, signal: AbortSignal): Promise<VideoPage> {
  if (playlist === popularPlaylistId) return getPopularVideos(offset, explicit, signal);
  const field = playlist ? 'container(id: $id)' : 'continuousPlay(videoId: $id)';
  const data = await request<{ queue: Collection | null }>(
    `query Queue($id: String!, $offset: Int, $explicit: Boolean) {
      queue: ${field} { title itemsCount
        items(offset: $offset, limit: ${pageSize}, explicit: $explicit) { video { ${cardFields} } }
      }
    }`, { id: playlist || seed, offset, explicit }, signal
  );
  const items = data.queue?.items ?? [];
  return {
    title: data.queue?.title,
    itemsCount: data.queue?.itemsCount,
    videos: items.flatMap(({ video }) => video ? [video] : []),
    nextOffset: nextOffset(offset, items.length, playlist ? data.queue?.itemsCount : undefined)
  };
}
