# Link previews

Vercel routes shared content URLs through `api/[kind]/[id].ts`. The metadata-only function replaces the default head tags in `build/index.html` with a route-specific title, image, description, canonical URL, Open Graph tags, and Twitter card tags before JavaScript runs.

| Link | Preview |
| --- | --- |
| `/video/<ISRC>` | Video title, artist names, and thumbnail. Available MP4s provide direct `og:video` and Twitter player/stream tags; other videos use a large-image card. |
| `/artist/<id>` | Artist name and avatar, with an Open Graph profile and square-image Twitter summary card. |
| `/playlist/<id>` | Playlist title, description, and landscape artwork. |
| `/section/<id>` | Section title, description, and landscape artwork. |
| `/playlist/popular` | “Popular,” a short description, and artwork from the current popular catalog. |
| `/embed/<ISRC>` | The video's rich preview, with the full watch page as its canonical URL. |
| `/search/<query>` | Search term and selected results tab, with the site image. |
| `/` | The static Revevo name, site description, and logo. |

Artist queries request only the name, ID, and avatar. Collection queries include at most four item thumbnails for artwork fallback and identifying artist mixes. Collection previews use the same playlist/section distinction as the browser, including the correct canonical route. Missing artwork falls back to a usable item image and then the site logo. Search cards need no Vevo request.

The returned document contains the normal SvelteKit SPA bootstrap. Both people and crawlers receive the same HTML. The browser handles playback, catalog navigation, and downloads.

## Deployment

- Deploy with the repository's `vercel.json`. It bundles `build/index.html` with the function and keeps the remaining SPA routes and static assets available.
- No additional API keys or environment variables are required. The metadata query uses the same public Vevo token as the browser.
- Successful preview responses are CDN-cacheable for one hour, with stale responses available during revalidation. Vevo failures and the four-second metadata timeout fall back to the app shell with `Cache-Control: no-store`; missing entries return the shell with HTTP 404.
- `npm run dev` and `npm run preview` serve the static SPA. The metadata function runs on Vercel (or with Vercel's local function tooling after `npm run build`).

## Verification

Inspect deployed URLs' **raw responses**, without executing JavaScript:

```sh
curl -sS -A 'Discordbot' https://revevo.glomatico.me/video/GB1101300280
curl -sS -A 'Discordbot' https://revevo.glomatico.me/artist/hurts
curl -sS -A 'Discordbot' https://revevo.glomatico.me/playlist/popular
curl -sS -A 'Discordbot' https://revevo.glomatico.me/section/AZAHznwpvv4eQhLrVYOTqg
```

The head should contain the entry's `og:title`, `og:image`, `og:url`, and `twitter:card`, and the body should retain the app's scripts. Artist and collection previews must not advertise video/player cards. Verify direct loads and client-side navigation as well.

## Embedded playback

`/embed/<ISRC>` is a minimal, responsive iframe player. It prefers HLS for adaptive-quality playback, falls back to MP4 when needed, and waits for the viewer to press Play. A header shows the video title, artist names, and a button to open the full video page in a new tab; it fades with the controls during playback. The video Share dialog provides iframe code. Twitter Player Card metadata points to this player, while Open Graph video metadata points directly to the MP4.

Social platforms control whether they accept video/player cards and may cache previews of previously shared links. Some platforms require domain approval or use their own allowlists; tags alone cannot guarantee in-chat playback everywhere.
