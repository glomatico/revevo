# Working on Revevo

- Build a static SvelteKit SPA with TypeScript. The **user's browser calls Vevo directly**. The metadata-only Vercel function for shared-link previews is an approved exception: it may fetch public Vevo metadata and add head tags to the static app shell. Do not introduce full SSR, media proxy services, or a server-side token exchange.
- Use the Vue baseline at `968ae6b` as a feature and URL reference. The rewrite lives on `rewrite/svelte-m3`. Leave the README until the end of the migration.
- Keep transport and typed API responses in `src/lib/api`. Keep playback, queue, download, and preference logic separate from route markup. Prefer local state; share it only when multiple features need it.
- Use `m3-svelte` components and shared Material Design 3 tokens for the app UI. Support keyboard navigation, visible focus, touch targets, and narrow layouts.
- Keep Vidstack for playback. Compose its accessible control primitives into a **custom M3 player** rather than skinning the stock video layout.
- Cancel obsolete requests and ignore late results. Share in-flight page requests, reset pagination when its input changes, and release media resources when leaving a video. Cover these failure cases with focused regression checks.
- Preserve deep links in the static build. Check both direct navigation and client-side navigation when changing routing.
- **Commit at working milestones.** Keep commits focused, run the relevant checks first, describe the change in the commit message, and exclude unrelated work.
