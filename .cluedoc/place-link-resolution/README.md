---
title: Place Link Resolution
sources:
  - src/lib/resolve.ts
  - src/lib/places.ts                 # calls the resolver on each new place
  - src/components/place-link-fields.tsx
  - spike/iframe/index.html           # early test of which map pages allow frames
---

# Place Link Resolution

```mermaid
flowchart LR
    IN["Pasted text<br/>share text + link"] --> X[Find the link]
    X --> PV{Which provider?}
    PV -- none --> ERR[Error message]
    PV -- Naver / Kakao --> F[Follow redirects<br/>on the allowlist]
    PV -- Google --> FG[Follow redirects<br/>on the allowlist]
    PV -- CatchTable --> CT[Read the shop from the link]
    F --> ID[Place ID]
    ID --> OG[Read title and image]
    OG --> OUT
    FG --> GN[Name and position from the link]
    GN --> OUT
    CT --> OUT["Place:<br/>provider, frame URL,<br/>open URL, title, thumbnail"]
```

## Abstract

Place link resolution changes a pasted map link into a place that the app can show. It finds the provider, follows short links, finds the place ID, and makes a URL that a frame can load. It also tries to read the title and a thumbnail of the place.

## Introduction

People copy place links from map apps and paste them into the app. These links come in many forms: short links, desktop links, mobile links and share text with a link inside. Most map sites also refuse to show their pages inside a frame on a different site.

The resolver solves both problems. It accepts all common link forms from four providers. It then makes one canonical URL for each place that a frame can load.

## Related Work

- [여기서맛나 (matna)](../README.md) — the parent paper.
- [Place Candidate List](../place-candidates/README.md) — the list adds each resolved place and uses the frame URL to find duplicates.
- [Place Viewer](../place-viewer/README.md) — the viewer loads the frame URL and shows the "Open in app" link.

## Description

### Providers

| Provider | Accepted links | Frame URL | Title source |
| --- | --- | --- | --- |
| Naver Map | map links, place links, short links | the mobile place page | Open Graph, then share text |
| Kakao Map | place links, map links, short links | the place page | Open Graph, then share text |
| Google Maps | map links, short links | an embed map with a pin | the name in the link |
| CatchTable | shop links on two domains | the shop page | the typed name, then share text, then the slug |

Each place also has an **open URL**. The viewer uses it for the "Open in app" link, in case a provider starts to block frames.

### The resolve flow

The resolver does these steps for each pasted text:

1. Find the first link in the text. Share text from map apps often puts the place name and an address around the link.
2. Find the provider from the host name of the link. If no provider matches, stop with an error.
3. Follow the redirects of the link until the resolver can read a place ID or a name from the URL.
4. Make the frame URL and the open URL from the place ID.
5. For Naver and Kakao, read the Open Graph title and image of the place page. A Google place has no thumbnail.
6. Choose the title from the best source that has a value.

```mermaid
sequenceDiagram
    participant S as Server
    participant Short as Short-link host
    participant Page as Place page
    S->>Short: Request the short link
    Short-->>S: 302 to the full map link
    S->>S: Read the place ID from the full link
    S->>Page: Request the place page
    Page-->>S: HTML with Open Graph tags
    S->>S: Read the title and the image
```

Some short-link pages redirect with a script or a meta refresh, not with a status code. For short-link hosts only, the resolver also reads the target from the page body.

### Safety of server requests

The resolver sends requests from the server, so it must not fetch an address that a user chooses. These limits apply:

- The resolver fetches only hosts on the allowlist of the provider.
- It checks each redirect target against the same allowlist.
- It stops after six redirects and after six seconds for each request.
- It accepts only thumbnail images on HTTPS.

### Best-effort titles

Naver and Kakao often block requests from servers. So the title from the place page is not always available. The resolver then uses the name from the share text, and the host can rename the place later.

CatchTable draws its pages in the browser, so the server cannot read a shop name at all. The add form asks the person for the name. It fills the field from the share text or from a readable slug in the link.

### Errors

Each failure gives a short message in Korean for the person who pasted the link. Examples are an unknown provider, a link without a place, a redirect loop and a network timeout.

## Conclusion

The resolver hides the differences between four map providers behind one place shape. Most special cases of the app live here. To see what happens to a resolved place, read [Place Candidate List](../place-candidates/README.md).
