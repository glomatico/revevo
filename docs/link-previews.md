# Video link previews

Vercel routes `/video/<ISRC>` through `api/video/[id].ts`. The function queries public Vevo metadata and replaces the default head tags in `build/index.html` with the video's title, artists, thumbnail, description, canonical URL, Open Graph tags, and Twitter card tags. Available MP4s provide direct `og:video` and `twitter:player:stream` URLs; videos without a usable MP4 retain large-image cards.

The returned document contains the normal SvelteKit SPA bootstrap. Both people and crawlers receive the same HTML. The browser handles playback, catalog navigation, and downloads.

## Deployment

- Deploy with the repository's `vercel.json`. It bundles `build/index.html` with the function and keeps the remaining SPA routes and static assets available.
- No additional API keys or environment variables are required. The metadata query uses the same public Vevo token as the browser.
- Successful preview responses are CDN-cacheable for one hour, with stale responses available during revalidation. Vevo failures fall back to the app shell with `Cache-Control: no-store`; missing videos return the shell with HTTP 404.
- `npm run dev` and `npm run preview` serve the static SPA. The metadata function runs on Vercel (or with Vercel's local function tooling after `npm run build`).

## Verification

Inspect a deployed video URL's **raw response**, without executing JavaScript:

```sh
curl -sS -A 'Discordbot' https://revevo.glomatico.me/video/GB1101300280
```

The head should contain that video's `og:title`, `og:image`, `og:url`, and `twitter:card`, and the body should retain the app's scripts. Verify direct video loads and client-side navigation as well.

## Embedded playback

`/embed/<ISRC>` is a minimal, responsive iframe player. It prefers HLS for adaptive-quality playback, falls back to MP4 when needed, and waits for the viewer to press Play. A header shows the video title, artist names, and a button to open the full video page in a new tab; it fades with the controls during playback. The video Share dialog provides iframe code. Twitter Player Card metadata points to this player, while Open Graph video metadata points directly to the MP4.

Social platforms control whether they accept video/player cards and may cache previews of previously shared links. Some platforms require domain approval or use their own allowlists; tags alone cannot guarantee in-chat playback everywhere.
