<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/vevo-white.svg">
    <img src="docs/assets/vevo.svg" alt="Vevo logo" width="220">
  </picture>
</p>

<h1 align="center">Revevo</h1>

<p align="center">The classic Vevo experience, rebuilt for the modern web.</p>

---

**Revevo** is a music video streaming website powered by Vevo's still-active APIs. Discover videos, explore artists and playlists, and watch or download music videos directly in your browser.

**Visit:** <https://revevo.glomatico.me>

## Features

- **Discover and search** — Browse curated homepage sections and popular videos, or search for videos, artists, and playlists.
- **Artists and collections** — Explore paginated artist, playlist, and section pages, sort artist videos, and start artist mixes.
- **Adaptive playback** — HLS and MP4 playback with automatic fallback, quality selection, playback speed, captions, theater mode, and fullscreen.
- **Continuous queues** — Follow a playlist or artist mix, skip to the next video, or clear the playback queue.
- **Browser integration** — Cast, picture-in-picture, and Media Session metadata and controls in supported browsers.
- **Flexible downloads** — Export HLS streams to MKV or MP4 with optional subtitles and metadata, or save the original MP4 response.
- **Sharing and embeds** — Share video, artist, playlist, and section links with rich previews, including artist avatars and collection artwork. The video Share dialog provides iframe embed code.
- **Responsive design** — A grayscale Material Design 3 interface with System, Dark, and Light themes, mobile layouts, and keyboard-accessible controls.
- **Saved preferences** — Remember playback quality, volume, captions, explicit filtering, autoplay, theme, and download defaults.
- **Country availability** — Show a clear notice and retry option when Vevo returns a regionally empty catalog. See [how availability is checked](docs/availability.md).

## Downloads

| Method | Output | Options |
| --- | --- | --- |
| HLS (default) | MKV or MP4, remuxed without re-encoding | Highest available quality or a resolution limit, subtitles when available, and metadata tags |
| Raw MP4 | Byte-identical MP4 from Vevo | Saved directly, without remuxing or added tags/subtitles |

HLS downloads default to the highest available quality, MKV output, subtitles, and metadata. Remuxing runs locally in the browser using FFmpeg WebAssembly, which loads when needed.

The download panel shows progress and supports cancellation and retry. Use **Settings → Downloads** to save your defaults or choose whether to show options before each download.

## Running Locally

Requires **Node.js 22.17 or newer** and npm.

```bash
git clone https://github.com/glomatico/revevo.git
cd revevo
npm ci
npm run dev
```

Open the local URL printed by Vite.

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run check` | Check Svelte and TypeScript |
| `npm test` | Run the regression tests |
| `npm run build` | Run checks and create the production build in `build/` |
| `npm run preview` | Serve the production build locally |

## Tech Stack

- [Svelte 5 and SvelteKit](https://svelte.dev/) — A static single-page app with client-side routing.
- [TypeScript](https://www.typescriptlang.org/) and [Vite](https://vite.dev/) — Types, development tooling, and production builds.
- [m3-svelte](https://github.com/KTibow/m3-svelte) — Material Design 3 components.
- [Vidstack](https://vidstack.io/) and [hls.js](https://hlsjs.video-dev.org/) — Custom video controls and adaptive HLS playback.
- [FFmpeg WebAssembly](https://ffmpegwasm.netlify.app/) — In-browser HLS remuxing for downloads.

The browser calls Vevo's GraphQL API and media servers directly. A metadata-only Vercel function adds route-specific preview tags to the app shell for link crawlers.

### Project Structure

```text
src/routes/         Pages, layouts, and styles
src/lib/api/        Vevo API requests, types, and pagination
src/lib/            Shared UI, playback, queues, downloads, and preferences
src/lib/server/     Shared-link preview metadata
api/[kind]/[id].ts  Vercel function for link previews
static/             Static app assets
test/               Regression tests
docs/               Deployment and link-preview documentation
```

## Deployment

Import the repository into **Vercel** and set its production branch to `rewrite/svelte-m3`. The included `vercel.json` configures the build command, `build/` output directory, SPA route fallback, and link-preview function. No additional API keys or environment variables are required.

The `/embed/<ISRC>` route provides a responsive HLS-first player with a video title, artist names, and a link back to Revevo. It waits for the viewer to press Play.

See [Link previews](docs/link-previews.md) for metadata, embedding, and deployment verification details. The metadata function runs on Vercel; local Vite servers serve the static app.
