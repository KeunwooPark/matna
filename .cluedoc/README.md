---
title: 여기서맛나 (matna)
sources:
  - src/app/
  - src/lib/
  - src/components/
  - src/db/
  - next.config.ts
  - README.md
---

# 여기서맛나 (matna)

```mermaid
flowchart LR
    H([Host]) -->|creates| E[Event]
    H -->|pastes map links| R[Place link resolution]
    R --> C[Place candidate list]
    H -->|shares the event link| P([Participants])
    P -->|open| V[Place viewer]
    C --> V
    P -->|pick places| T[Votes]
    T -->|live tally| V
    T -->|results| HP[Host page]
    E --- DB[(Postgres)]
    C --- DB
    T --- DB
```

## Abstract

여기서맛나 is a small web app that helps a group choose a place to meet. A host collects candidate places as links from map services. The group then votes on the places in one shared page. The app has no accounts, so secret links control all access.

## Introduction

A group chat often has many map links and no clear decision. Each person must open each link in a different app, and nobody can see the result. This app puts the candidates in one page and shows the votes live.

The app has two roles:

- The **host** creates the event, adds places and controls who can edit the list.
- A **participant** opens the shared event link, picks a nickname and votes for one or more places.

The audience of the app speaks Korean, and most links come from Naver Map, Kakao Map, Google Maps and CatchTable. Most people open the event link on a phone from KakaoTalk.

## Related Work

The top-level features of the app:

- [Events and Secret Links](./event-links/README.md) — how the app creates an event and how two secret links control access.
- [Place Link Resolution](./place-link-resolution/README.md) — how the server changes a pasted map link into a place that the app can show.
- [Place Candidate List](./place-candidates/README.md) — how the host and the participants add, delete, restore and order the places.
- [Participants and Votes](./voting/README.md) — how a participant joins with a nickname, votes and sees the votes of the group.
- [Place Viewer](./place-viewer/README.md) — the participant page, with a strip of cards and the map page of the open place.
- [Home Page and Share Previews](./home-page/README.md) — the landing page, the list of recent events and the link previews in chat apps.
- [Storage and Deployment](./storage-and-deployment/README.md) — the database, the schema migrations and the production deployment.
- [Private API](./private-api/README.md) — how a trusted internal service reads the number of created meetings.

## Description

The app has three pages, one data endpoint and a private API. Each page uses a different part of the feature tree.

```
/                       Home page: create an event, see recent events
/e/{event}              Participant page: view places, vote, add places
/e/{event}/host?t=...   Host page: edit places, see results, set permissions
/e/{event}/tally        Data endpoint: the current votes, as JSON
/api/internal/v1/...    Private API: totals for a trusted internal service
```

The life of one event follows these steps:

```mermaid
sequenceDiagram
    actor Host
    participant App
    actor Guest as Participant
    Host->>App: Create an event with a title
    App-->>Host: Host page with the secret host link
    Host->>App: Paste map links
    App->>App: Resolve each link to a place
    Host->>Guest: Share the event link in a chat
    Guest->>App: Open the event link
    Guest->>App: Give a nickname, then pick places
    loop Every few seconds
        Guest->>App: Ask for the current tally
        App-->>Guest: Votes, place order and recent deletes
    end
    Host->>App: Open the host page to see the leader
```

The server does all the work that needs trust. It keeps the secrets, resolves the links and counts the votes. The browser keeps only a list of recent events and the optimistic state of a vote.

## Conclusion

The app is a small set of features around one data model: an event, its places, its participants and their votes. Start with [Events and Secret Links](./event-links/README.md) for the access model. Then read [Place Link Resolution](./place-link-resolution/README.md), because it holds most of the special cases of the app.
