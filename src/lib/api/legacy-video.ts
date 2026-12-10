// The legacy catalog supplies release metadata and credits that are absent from the TV API.
export interface LegacyVideo {
  releaseDate?: string;
  urlSafeTitle?: string;
  shortUrl?: string;
  thumbnailUrl?: string;
  genres?: string[];
  categories?: string[];
  contentProvider?: string;
  hasLyrics?: boolean;
  allowMobile?: boolean;
  isPremiere?: boolean;
  isUnlisted?: boolean;
  isLive?: boolean;
  isLift?: boolean;
  isOfficial?: boolean;
  isCertified?: boolean;
  isOriginalContent?: boolean;
  isMonetizable?: boolean;
  artists?: { role: string; name: string }[];
  credits?: { name: string; value: string }[];
}

let token: { value: string; expiresAt: number } | undefined;

async function getToken(signal: AbortSignal) {
  if (token && token.expiresAt > Date.now()) return token.value;
  const response = await fetch('https://accounts.vevo.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: 'SPupX1tvqFEopQ1YS6SS',
      grant_type: 'urn:vevo:params:oauth:grant-type:anonymous'
    }),
    signal
  });
  if (!response.ok) throw new Error(`Vevo sign-in returned HTTP ${response.status}.`);
  const data = await response.json();
  if (typeof data.legacy_token !== 'string' || !data.legacy_token) throw new Error('Vevo did not return a catalog token.');
  token = { value: data.legacy_token, expiresAt: Date.now() + (Number(data.expires_in) - 60) * 1000 };
  return token.value;
}

export async function getLegacyVideo(id: string, signal: AbortSignal): Promise<LegacyVideo | null> {
  const url = new URL(`https://apiv2.vevo.com/video/${encodeURIComponent(id)}`);
  const value = await getToken(signal);
  url.searchParams.set('token', value);
  const response = await fetch(url, { signal });
  if (response.status === 404) return null;
  if (response.status === 401 && token?.value === value) token = undefined;
  if (!response.ok) throw new Error(`Vevo catalog returned HTTP ${response.status}.`);
  const data = await response.json();
  if (data?.errors?.length) throw new Error('Vevo could not load this catalog entry.');
  return data;
}
