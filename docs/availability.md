# Country availability

Vevo can return HTTP 200 in an unsupported region while providing empty homepage and search results. HTTP status alone is therefore insufficient to detect availability.

Revevo runs one small, direct browser-side GraphQL probe when the app layout mounts. It requests:

- Vevo's detected country (`me.country`).
- The homepage section count.
- The unfiltered popular catalog count and at most one video ID.
- The `unavailable` flag of a known reference video (`GB1101300280`).

The country notice appears only when both catalog counts are zero, the popular result contains no videos, the reference video is unavailable, and Vevo supplies a country code. This is an inference from Vevo's combined responses, not an official supported-country flag. An empty search or an unavailable video alone never triggers it.

The check does not override the country, use a country allowlist, request device location, or send visitors through a proxy. Network failures, HTTP errors, incomplete responses, and a ten-second timeout are inconclusive and leave the normal page visible. An obsolete request cannot replace a newer result.

The notice covers direct links and embeds as well as the homepage. The app bar is hidden while the country notice is shown. **Try again** rechecks the current connection and restores the page and app bar when content becomes available. Results are not persisted across page loads.

## Investigation

Public proxy requests with normal HTTPS certificate verification reproduced the regional difference:

| Connection | Vevo-reported country | Homepage sections | “Michael Jackson” search |
| --- | --- | --- | --- |
| Direct | BR | 27 | 302 videos |
| Public US proxy | US | 30 | 323 videos |
| Public Singapore proxy | SG | 0 | 0 videos |

These are observations, not fixed catalog counts. The public proxies were intermittent; tunnel failures were excluded from the comparison.

A separate controlled request using Vevo's `country-code: SG` header also returned an empty popular catalog and replaced the reference video's metadata with a “3 second logo mark” placeholder marked `unavailable: true`. This header was used only during investigation and is not sent by the app.
