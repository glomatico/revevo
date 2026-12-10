import { getVideoPreview, type VideoPreview } from '../api/vevo.ts';
import { bestMp4Url } from '../playback.ts';

const previewBlock = /<!-- revevo-preview:start -->[\s\S]*?<!-- revevo-preview:end -->/;
const defaultImage = 'https://img.vevo.com/images/defaultbackstageassets/vevo.png?width=720&height=720';

function escapeHtml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function thumbnailUrl(value: string | null) {
  try {
    const url = new URL(value ?? '');
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
  } catch {
    // Use the site image if this catalog entry has no usable thumbnail.
  }
  return defaultImage;
}

function metadata(video: VideoPreview, canonicalUrl: string) {
  const artist = [...new Set(video.artists.flatMap(({ artist }) => artist?.name?.trim() ? [artist.name.trim()] : []))].join(', ');
  const title = artist ? `${artist} — ${video.title}` : video.title;
  const description = `Watch ${video.title}${artist ? ` by ${artist}` : ''} on Revevo.`;
  const image = thumbnailUrl(video.thumbnail);
  const candidate = !video.unavailable && bestMp4Url(video);
  const stream = candidate && /^https:\/\//i.test(candidate) ? candidate : undefined;
  const properties: [string, string][] = [
    ['og:site_name', 'Revevo'], ['og:type', 'video.other'], ['og:url', canonicalUrl],
    ['og:title', title], ['og:description', description], ['og:image', image], ['og:image:alt', title]
  ];
  if (image.startsWith('https:')) properties.push(['og:image:secure_url', image]);
  if (Number.isFinite(video.duration) && video.duration > 0) {
    properties.push(['video:duration', String(Math.round(video.duration / 1000))]);
  }
  const names: [string, string][] = [
    ['description', description], ['twitter:card', stream ? 'player' : 'summary_large_image'],
    ['twitter:title', title], ['twitter:description', description], ['twitter:image', image], ['twitter:image:alt', title]
  ];
  if (stream) {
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
export async function videoPreviewResponse(request: Request, shell: string): Promise<Response> {
  const headers = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' };
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD', 'Cache-Control': 'no-store' } });
  }
  const url = new URL(request.url);
  const match = /^\/(?:api\/)?video\/([a-z0-9]{12})\/?$/i.exec(url.pathname);
  let html = shell;
  let status = 200;
  if (!match) {
    status = 404;
  } else {
    const id = match[1].toUpperCase();
    try {
      const signal = AbortSignal.any([request.signal, AbortSignal.timeout(4000)]);
      const video = await getVideoPreview(id, signal);
      if (video?.title) {
        if (!previewBlock.test(shell)) throw new Error('The app shell is missing its preview metadata block.');
        const canonicalUrl = new URL(`/video/${id}`, url.origin).href;
        // A replacer function keeps "$&" and similar text in video titles literal.
        html = shell.replace(previewBlock, () => metadata(video, canonicalUrl));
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
