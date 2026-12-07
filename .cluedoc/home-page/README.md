---
title: Home Page and Share Previews
sources:
  - src/app/page.tsx
  - src/app/create-event-form.tsx
  - src/app/recent-events.tsx
  - src/app/how-it-works.tsx
  - src/lib/recent-events.ts
  - src/components/remember-event.tsx
  - src/lib/site.ts
  - src/app/layout.tsx
  - src/app/e/[id]/page.tsx       # the preview of an event link
  - src/app/sitemap.ts
  - src/app/robots.ts
  - next.config.ts                # scrapers that get metadata in the head
  - design/
---

# Home Page and Share Previews

```mermaid
flowchart TB
    subgraph Home["Home page"]
        F[Create an event form]
        R[Recent events of this browser]
        HW[How it works: three steps]
    end
    subgraph Chat["Chat app"]
        L[Shared event link] --> PV[Link preview:<br/>title, tagline, places, image]
    end
    F -->|new event| Host[Host page]
    R -->|open again| Event[Event or host page]
    PV -->|tap| Event
```

## Abstract

The home page is the entry point for a new host. It creates events, lists the recent events of this browser and explains the app in three steps. Its footer shows the business information of the operator. Share previews give each event link a good preview in KakaoTalk and other chat apps.

## Introduction

Most people find the app through a link in a group chat. The preview of that link is the first thing that they see. So the preview must explain the app, not only name the event.

A person who comes back needs to find their events again. The app has no accounts. So the browser keeps a short list of the events that it opened.

## Related Work

- [여기서맛나 (matna)](../README.md) — the parent paper.
- [Events and Secret Links](../event-links/README.md) — what happens after the create form sends the title.
- [Place Viewer](../place-viewer/README.md) — the page that an event link opens.

## Description

### Recent events

Each event page and each host page record the event in the local storage of the browser. The home page reads this list and shows the five newest events.

```
recent events (local storage, max 10)
├── event id
├── title
├── host token   only after this browser opened the host page
└── seen at
```

If the entry has a host token, the home page shows a second link to the host page. This gives the host a backup of the host link. If the browser blocks storage, the list stays empty and nothing fails.

### How it works

The home page explains the app in three steps with small pictures. The pictures use the real card and badge parts of the app, with sample data. Each picture moves into place when the person scrolls to it. If the browser cannot do the animation, or the person asks for less motion, the final picture shows.

### Share previews

The event page builds its preview from the event data:

- the title of the event;
- a description that starts with the tagline of the app, then lists up to three places;
- a fixed share image of 1200 × 630 pixels.

Next.js streams metadata to most clients. But many link scrapers read only the first HTML. A list of scraper names in the Next.js configuration makes the server put the metadata in the head for them. The list adds the scrapers of KakaoTalk, Daum and Telegram to the default list.

Do not add the bare words "Kakao" or "naver" to that list. The in-app browsers of real users have these words in their user agent.

### Business information

The footer of the home page shows the business information of the operator in Korean:

```
상호: 컨텍스트머신  대표: 박근우  사업자등록번호: 512-36-01175  이메일: ...
© 2026 컨텍스트머신 · GitHub
```

The items wrap on a narrow screen. The email opens a new message in the mail app. One shared record in the code holds the four values. To change a value, change it in that record only.

### Search engines

Only the home page lets search engines index it. The sitemap and the robots file use the public origin of the site, which the build reads from its environment.

## Conclusion

The home page and the share previews bring people into an event and back to it. They do this without accounts, with local storage and good link previews. For the page that the shared link opens, read [Place Viewer](../place-viewer/README.md).
