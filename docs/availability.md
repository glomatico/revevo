# Country availability

Vevo can return HTTP 200 in an unsupported region while providing empty homepage and search results. HTTP status alone is therefore insufficient to detect availability.

Revevo runs one direct browser-side GraphQL check when the app layout mounts. It requests only the unfiltered popular catalog count:

```graphql
query Availability {
  catalog: videoSearch(query: "", offset: 0, limit: 1, explicit: true) {
    itemsCount
  }
}
```

A zero count shows the country notice; a positive count makes the app available. This infers a regional restriction from the empty catalog rather than an official supported-country flag. The check is independent of the user's search term and explicit-content preference. It does not request the country, homepage, video records, or a reference video.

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
