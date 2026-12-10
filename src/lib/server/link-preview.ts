import { getArtistPreview, getCollectionPreview, getVideoPreview, type VideoPreview } from '../api/vevo.ts';
import { collectionHref } from '../collection.ts';
import { bestMp4Url } from '../playback.ts';
import { searchTab } from '../search.ts';

const previewBlock = /<!-- revevo-preview:start -->[\s\S]*?<!-- revevo-preview:end -->/;
const defaultImage = 'https://img.vevo.com/images/defaultbackstageassets/vevo.png?width=720&height=720';

interface Preview {
  title: string;
  description: string;
  image: string;
  path: string;
  type: 'video.other' | 'profile' | 'website';
  card?: 'summary' | 'summary_large_image';
  video?: VideoPreview;
}

function escapeHtml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function thumbnailUrl(...values: (string | null | undefined)[]) {
  for (const value of values) {
    try {
      const url = new URL(value ?? '');
      if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
    } catch {
      // Try the next artwork candidate before using the site image.
    }
  }
  return defaultImage;
}

async function loadPreview(kind: string, id: string, url: URL, signal: AbortSignal): Promise<Preview | null> {
  if (kind === 'video' || kind === 'embed') {
    const video = await getVideoPreview(id, signal);
    if (!video?.title) return null;
    const artist = [...new Set(video.artists.flatMap(({ artist }) => artist?.name?.trim() ? [artist.name.trim()] : []))].join(', ');
    return {
      title: artist ? `${artist} — ${video.title}` : video.title,
      description: `Watch ${video.title}${artist ? ` by ${artist}` : ''} on Revevo.`,
      image: thumbnailUrl(video.thumbnail), path: `/video/${id}`, type: 'video.other', video: { ...video, id }
    };
  }
  if (kind === 'artist') {
    const artist = await getArtistPreview(id, signal);
    if (!artist?.name) return null;
    return {
      title: artist.name, description: `Watch music videos by ${artist.name} on Revevo.`,
      image: thumbnailUrl(artist.thumbnail), path: `/artist/${encodeURIComponent(id)}`, type: 'profile', card: 'summary'
    };
  }
  if (kind === 'search') {
    const tab = searchTab(url.searchParams.get('t'));
    const label = tab === 'videos' ? 'music videos' : tab;
    return {
      title: `Search results for “${id}”`, description: `Search ${label} for “${id}” on Revevo.`,
      image: defaultImage, path: `/search/${encodeURIComponent(id)}${tab === 'videos' ? '' : `?t=${tab}`}`,
      type: 'website', card: 'summary'
    };
  }
  const collection = await getCollectionPreview(id, signal);
  if (!collection?.title || !['video', 'playlist'].includes(collection.type)) return null;
  // Artist mixes can be tagged "playlist" while containing videos, just as on collection pages.
  const items = collection.items ?? [];
  const videosOnly = items.some(item => item.video?.id) && !items.some(item => item.container?.id);
  const type = videosOnly ? 'video' : collection.type;
  const artwork = [collection.thumbnail, ...items.map(item => item.video?.thumbnail ?? item.container?.thumbnail)]
    .map(value => value?.replace('/partner_portrait.jpg', '/partner_landscape.jpg'));
  return {
    title: collection.title,
    description: collection.description?.trim() || (type === 'playlist'
      ? `Explore the ${collection.title} section on Revevo.`
      : `Watch the ${collection.title} playlist on Revevo.`),
    image: thumbnailUrl(...artwork), path: collectionHref({ id, type }), type: 'website'
  };
}

function metadata(preview: Preview, canonicalUrl: string) {
  const { title, description, image, video } = preview;
  const candidate = video && !video.unavailable && bestMp4Url(video);
  const stream = candidate && /^https:\/\//i.test(candidate) ? candidate : undefined;
  const properties: [string, string][] = [
    ['og:site_name', 'Revevo'], ['og:type', preview.type], ['og:url', canonicalUrl],
    ['og:title', title], ['og:description', description], ['og:image', image], ['og:image:alt', title]
  ];
  if (image.startsWith('https:')) properties.push(['og:image:secure_url', image]);
  if (video && Number.isFinite(video.duration) && video.duration > 0) {
    properties.push(['video:duration', String(Math.round(video.duration / 1000))]);
  }
  const names: [string, string][] = [
    ['description', description], ['twitter:card', stream ? 'player' : preview.card ?? 'summary_large_image'],
    ['twitter:title', title], ['twitter:description', description], ['twitter:image', image], ['twitter:image:alt', title]
  ];
  if (stream && video) {
    const dimensions = /_(\d+)x(\d+)_/i.exec(new URL(stream).pathname);
    const width = dimensions?.[1] ?? '1280';
    const height = dimensions?.[2] ?? '720';
    const embedUrl = new URL(`/embed/${video.id}`, canonicalUrl).href;
    properties.push(
      ['og:video', stream], ['og:video:secure_url', stream], ['og:video:type', 'video/mp4'],
      ['og:video:width', width], ['og:video:height', height]
    );
    names.push(
      ['twitter:player', embedUrl], ['twitter:player:width', width], ['twitter:player:height', height],
      ['twitter:player:stream', stream], ['twitter:player:stream:content_type', 'video/mp4']
    );
  }
  return [
    `<title>${escapeHtml(title)} · Revevo</title>`,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
    ...properties.map(([key, value]) => `<meta property="${key}" content="${escapeHtml(value)}" />`),
    ...names.map(([key, value]) => `<meta name="${key}" content="${escapeHtml(value)}" />`)
  ].join('\n    ');
}

/** Serve the same SPA shell to people and crawlers, with metadata available before JavaScript runs. */
export async function linkPreviewResponse(request: Request, shell: string): Promise<Response> {
  const headers = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' };
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD', 'Cache-Control': 'no-store' } });
  }
  const url = new URL(request.url);
  const match = /^\/(?:api\/)?(video|embed|artist|playlist|section|search)\/([^/]+)\/?$/i.exec(url.pathname);
  let id = '';
  try { id = match ? decodeURIComponent(match[2]) : ''; } catch { /* Malformed URL encoding. */ }
  const kind = match?.[1].toLowerCase();
  const videoRoute = kind === 'video' || kind === 'embed';
  const valid = kind && id.trim() && id.length <= 512 && !/[\u0000-\u001f\u007f]/.test(id)
    && (kind === 'search' || (!/[/\\]/.test(id) && id !== '.' && id !== '..'))
    && (!videoRoute || /^[a-z0-9]{12}$/i.test(id));
  let html = shell;
  let status = 200;
  if (!valid) {
    status = 404;
  } else {
    try {
      const signal = AbortSignal.any([request.signal, AbortSignal.timeout(4000)]);
      signal.throwIfAborted();
      const preview = await loadPreview(kind, videoRoute ? id.toUpperCase() : id, url, signal);
      signal.throwIfAborted();
      if (preview) {
        if (!previewBlock.test(shell)) throw new Error('The app shell is missing its preview metadata block.');
        const canonicalUrl = new URL(preview.path, url.origin).href;
        // A replacer function keeps "$&" and similar text in titles literal.
        html = shell.replace(previewBlock, () => metadata(preview, canonicalUrl));
        headers['Cache-Control'] = 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400';
      } else {
        status = 404;
      }
    } catch {
      // A metadata outage must still let the SPA load and retry Vevo from the browser.
    }
  }
  return new Response(request.method === 'HEAD' ? null : html, { status, headers });
}
