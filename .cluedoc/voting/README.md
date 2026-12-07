---
title: Participants and Votes
sources:
  - src/lib/votes.ts
  - src/app/e/[id]/actions.ts         # join and vote
  - src/app/e/[id]/tally/route.ts
  - src/app/e/[id]/use-votes.ts
  - src/app/e/[id]/nickname-dialog.tsx
  - src/app/e/[id]/host/auto-refresh.tsx
  - src/db/schema.ts                  # participant and vote records
---

# Participants and Votes

```mermaid
sequenceDiagram
    participant B as Browser
    participant S as Server
    B->>S: Join with a nickname
    S-->>B: httpOnly cookie with the participant ID
    B->>B: Show the vote at once
    B->>S: Save the vote
    loop Every 4 seconds, while the page is visible
        B->>S: Get the tally
        S-->>B: Place order, nicknames for each place, my votes
    end
```

## Abstract

A participant joins an event with a nickname and votes for one or more places. Each participant page asks the server for the tally every few seconds. Thus all participants see the votes of the group with a short delay.

## Introduction

The group needs to see the votes of other people to agree. The app shows the nicknames of the people who picked each place, not only a count. It must not show the internal ID of a participant to other people, because that ID works as the key of the participant.

## Related Work

- [여기서맛나 (matna)](../README.md) — the parent paper.
- [Events and Secret Links](../event-links/README.md) — the event link is the only thing that a participant needs.
- [Place Candidate List](../place-candidates/README.md) — votes belong to places, and deleted places keep their votes.
- [Place Viewer](../place-viewer/README.md) — the interface that shows the tally and sends votes.

## Description

### Join

A participant gives a nickname of up to 20 characters. The server stores the participant and sets a cookie with the participant ID. The cookie has these properties:

- It is httpOnly, so scripts in the page cannot read it.
- Its path is the path of the event, so one browser has a different participant in each event.
- It stays for 180 days.

If the browser already has a participant for the event, a new nickname replaces the old one. An event accepts 200 participants at most.

### Vote

A vote is one record for each pair of place and participant. A participant can pick many places. The server accepts a vote only for a live place of the same event.

### The tally

The tally is what the participant page needs to show the votes. The server makes it from the database for each request and does not cache it.

```
tally
├── place order       the IDs of the live places, in order
├── others            for each place: the nicknames of other voters, oldest vote first
├── mine              the places that this participant picked
├── me                the nickname of this participant, or nothing
├── guests can edit   the current state of the guest edit switch
└── removed           places deleted in the last 10 minutes: title and who deleted it
```

The tally holds nicknames, never participant IDs. The server finds the current participant from the cookie, not from the request body.

### Live updates

The participant page polls the tally every four seconds while the page is visible. It also polls when the page becomes visible again. If the place order in the tally changes, the page reloads its list of places from the server.

```mermaid
flowchart LR
    T[Tap a card] --> O[Show the new state at once]
    O --> S[Save the vote]
    S --> F[Get a new tally]
    F --> C{Tally started after the save?}
    C -- no --> I[Ignore it]
    C -- yes --> U[Use the tally and drop the local state]
```

A vote shows on the screen before the server saves it. The page ignores each tally that it requested before the save. Thus an old tally cannot undo a new vote on the screen.

The host page does not poll the tally. It draws the whole page again from the server every ten seconds while it is visible. It marks the places that have the most votes.

## Conclusion

Votes use a cookie for identity and polling for live updates. This keeps the server simple and works in each in-app browser of a chat app. For the screen that shows these votes, read [Place Viewer](../place-viewer/README.md).
