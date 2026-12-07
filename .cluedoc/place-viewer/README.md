---
title: Place Viewer
sources:
  - src/app/e/[id]/page.tsx
  - src/app/e/[id]/place-browser.tsx
  - src/app/e/[id]/place-sheet.tsx
  - src/app/e/[id]/add-place-dialog.tsx
  - src/app/e/[id]/nickname-dialog.tsx
  - src/app/e/[id]/about-sheet.tsx
  - src/components/provider-badge.tsx
---

# Place Viewer

```
┌─────────────────────────────────────┐
│ ◉ Event title                  ⓘ    │  header
├─────────────────────────────────────┤
│ ┌──────┐ ┌──────┐ ┌──────┐ ┌──── ▶  │  card strip
│ │ img  │ │ img  │ │ img  │ │  +     │  (scrolls sideways,
│ │Place │ │Place │ │Place │ │ Add    │   can fold)
│ │ ♥ 3  │ │ ♡ 1  │ │ ♡ 0  │ │        │
│ └──────┘ └──────┘ └──────┘ └────    │
├─────────────────────────────────────┤
│                                     │
│   map page of the open place        │  frame
│   (reviews, hours, photos)          │
│                                     │
│                   [ Open in app ]   │
└─────────────────────────────────────┘
```

## Abstract

The place viewer is the participant page of an event. A strip of cards at the top shows the places and their votes. The map page of the open place fills the rest of the screen in a frame.

## Introduction

People want to read the reviews and hours of each place before they vote. A switch to a map app for each place loses the context of the group. So the viewer shows each map page inside the app, next to the votes.

Most people open the page on a phone, inside the browser of a chat app. The page fits the screen, and only the strip and the frame scroll.

## Related Work

- [여기서맛나 (matna)](../README.md) — the parent paper.
- [Place Link Resolution](../place-link-resolution/README.md) — makes the frame URL and the open URL of each place.
- [Participants and Votes](../voting/README.md) — the tally and the vote flow that the viewer uses.
- [Place Candidate List](../place-candidates/README.md) — the rules for add, delete and undo.
- [Home Page and Share Previews](../home-page/README.md) — the preview that a chat app shows for the event link.

## Description

### Cards and frames

A tap on a card opens that place in the frame. A second control on the card picks or drops a vote. Each card shows the provider, the thumbnail, the title, the person who added it and the voters.

The viewer keeps the frames of the four most recent places in the page and hides them. Thus a return to a recent place does not load the map page again.

```mermaid
flowchart LR
    A[Open place A] --> B[Open place B]
    B --> C[Open place C]
    C --> A2[Open place A again]
    A2 -.->|frame A is still loaded| Fast[Shows at once]
```

The frame has a sandbox. The map page cannot move the whole app to a different address. The sandbox lets Naver, Kakao and Google pages open their app on a phone. A CatchTable frame cannot open its app, so the person uses the "Open in app" link.

While a frame loads, the viewer shows a hint. If the frame does not load in eight seconds, the hint adds an "Open in app" link. A person can use that link if a provider blocks the frame.

### Dialogs and sheets

The viewer opens small dialogs for each task:

- **Nickname dialog** — asks for a nickname before the first vote or edit. Then the viewer does the action that the person started.
- **Add dialog** — takes a pasted map link, and a name for CatchTable links.
- **Place sheet** — shows the details of a place and the delete button. It warns if people picked the place.
- **About sheet** — tells a new visitor what the app is.

### Messages

Short messages at the bottom of the screen report the result of an action. A delete message has an undo button for six seconds. If the open place disappears, the viewer opens the first place and says who removed it. It does not say this for a delete that the same participant did.

### Fold

The person can fold the card strip to give the frame more space. A folded strip keeps its cards out of the keyboard focus order.

## Conclusion

The viewer joins the map pages and the group votes in one screen. It depends on the resolver for frame URLs and on the tally for votes. For the link preview that brings people to this page, read [Home Page and Share Previews](../home-page/README.md).
