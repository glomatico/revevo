const endpoint = 'https://api.vevo.com/graphql';
const browserToken = 'fny8q3azy3jy94wsjavj3hr3gc';
export const pageSize = 24;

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
  created: string | null;
  duration: number;
  viewCounts?: { total: number | null } | null;
  artists: { artist: ArtistRef | null }[];
}

export interface Video extends VideoCard {
  artists: { role: string; artist: (ArtistRef & { thumbnail: string | null }) | null }[];
  lyricVideo: boolean;
  unavailable: boolean;
  genre: string | null;
  label: string | null;
  copyright: string | null;
  copyrightYear: number | null;
  viewCounts: { total: number; day: number; week: number; month: number | null } | null;
  hls: string | null;
  dash: string | null;
  mp4: { quality: string; url: string }[] | null;
  captions: Record<'vtt' | 'srt' | 'ttml', { url: string } | null> | null;
}

export interface VideoPage {
  videos: VideoCard[];
  title?: string;
  nextOffset: number | null;
}

interface Collection {
  title: string;
  itemsCount?: number;
  items: { video: VideoCard | null }[];
}

interface ArtistResult extends ArtistRef {
  thumbnail: string | null;
  viewCounts: { total: number | null } | null;
  videos: { itemsCount: number; items: VideoCard[] };
}

const cardFields = 'id title thumbnail explicit created duration artists { artist { id name } }';

async function request<T>(query: string, variables: Record<string, unknown>, signal: AbortSignal): Promise<T> {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${browserToken}` },
    body: JSON.stringify({ query, variables }),
    signal
  });
  if (!response.ok) throw new Error(`Vevo returned HTTP ${response.status}.`);
  const { data, errors }: { data?: T; errors?: { message: string }[] } = await response.json();
  if (errors?.length) throw new Error(errors.map(({ message }) => message).join('; '));
  if (!data) throw new Error('Vevo returned no data.');
  return data;
}

export async function getFeatured(explicit: boolean, signal: AbortSignal) {
  const data = await request<{ home: { items: { container: Collection | null }[] } | null }>(
    `query Featured($explicit: Boolean) {
      home { items { container { title items(limit: 8, explicit: $explicit) { video { ${cardFields} } } } } }
    }`, { explicit }, signal
  );
  return (data.home?.items ?? []).flatMap(({ container }) => {
    const videos = container?.items.flatMap(({ video }) => video ? [video] : []) ?? [];
    return container && videos.length ? [{ title: container.title, videos }] : [];
  });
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

function nextOffset(offset: number, count: number, total?: number) {
  const next = offset + count;
  return count < pageSize || (total !== undefined && next >= total) ? null : next;
}

export async function searchVideos(query: string, offset: number, explicit: boolean, signal: AbortSignal): Promise<VideoPage> {
  const data = await request<{ videoSearch: { items: VideoCard[]; itemsCount: number } }>(
    `query Search($query: String!, $offset: Int, $explicit: Boolean) {
      videoSearch(query: $query, offset: $offset, limit: ${pageSize}, explicit: $explicit) {
        itemsCount items { ${cardFields} }
      }
    }`, { query, offset, explicit }, signal
  );
  const { items, itemsCount } = data.videoSearch;
  return { videos: items, nextOffset: nextOffset(offset, items.length, itemsCount) };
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

export async function getArtistPage(id: string, offset: number, explicit: boolean, signal: AbortSignal) {
  const { artist } = await request<{ artist: ArtistResult | null }>(
    `query Artist($id: String!, $offset: Int, $explicit: Boolean) {
      artist(id: $id) {
        id name thumbnail viewCounts { total }
        videos(offset: $offset, limit: ${pageSize}, explicit: $explicit) { itemsCount items { ${cardFields} viewCounts { total } } }
      }
    }`, { id, offset, explicit }, signal
  );
  const videos = artist?.videos.items ?? [];
  return {
    artist: artist?.name ? { name: artist.name, thumbnail: artist.thumbnail, views: artist.viewCounts?.total, count: artist.videos.itemsCount } : null,
    videos, nextOffset: nextOffset(offset, videos.length, artist?.videos.itemsCount)
  };
}

export async function getQueue(seed: string, playlist: string | null, offset: number, explicit: boolean, signal: AbortSignal): Promise<VideoPage> {
  const field = playlist ? 'container(id: $id)' : 'continuousPlay(videoId: $id)';
  const data = await request<{ queue: Collection | null }>(
    `query Queue($id: String!, $offset: Int, $explicit: Boolean) {
      queue: ${field} { title ${playlist ? 'itemsCount' : ''}
        items(offset: $offset, limit: ${pageSize}, explicit: $explicit) { video { ${cardFields} } }
      }
    }`, { id: playlist || seed, offset, explicit }, signal
  );
  const items = data.queue?.items ?? [];
  return {
    title: data.queue?.title,
    videos: items.flatMap(({ video }) => video ? [video] : []),
    nextOffset: nextOffset(offset, items.length, data.queue?.itemsCount)
  };
}
