---
title: Events and Secret Links
sources:
  - src/app/actions.ts          # event creation and the host check
  - src/lib/events.ts
  - src/lib/ids.ts
  - src/db/schema.ts            # the event record
  - src/app/e/[id]/host/page.tsx
  - src/components/copy-link.tsx
  - src/app/analytics.tsx        # removes the host token before analytics
---

# Events and Secret Links

```mermaid
flowchart TB
    C[Create an event] --> ID[Event ID: 128 random bits]
    C --> HT[Host token: 128 random bits]
    ID --> EL["Event link<br/>view and vote"]
    ID --> HL["Host link<br/>event ID + host token"]
    HT --> HL
    EL -->|share in the chat| P([Participants])
    HL -->|keep private| H([Host])
```

## Abstract

An event is one decision about where a group meets. The app gives each event two secret links instead of accounts. The event link lets a person view the event and vote. The host link also lets the host change the event.

## Introduction

A group decision must start fast, from a chat, with no sign-up. Accounts and passwords stop most people before they vote. So the app uses links that nobody can guess as the only access control.

This design has a cost. If the host loses the host link, nobody can edit the event again. The host page tells the host to keep the link, and the browser also keeps a copy.

## Related Work

- [여기서맛나 (matna)](../README.md) — the parent paper, with the overview of the app.
- [Place Candidate List](../place-candidates/README.md) — the host token protects each change to the place list.
- [Participants and Votes](../voting/README.md) — the event link is enough to join and vote.
- [Home Page and Share Previews](../home-page/README.md) — the home page creates events and lists the events that this browser opened.

## Description

### Creation

The home page sends the title of the new event to the server. The server makes two random values and stores the event. Then it sends the browser to the host page.

```
title (max 60 characters)
   │
   ▼
┌──────────────────────────────┐
│ event                        │
│   id            random, 22 ch│
│   host token    random, 22 ch│
│   title                      │
│   guests can edit   (on)     │
│   created at                 │
└──────────────────────────────┘
   │
   ▼
redirect to the host page, with the host token in the address
```

Each random value has 128 bits in a URL-safe form of 22 characters. A person cannot guess a value, so a link is as strong as a password.

### Access check

Each host action does the same check before it changes data. The server reads the event and compares the host token in time that does not depend on the input. If the token does not match, the server stops the action.

```mermaid
flowchart LR
    A[Host action] --> R{Event exists?}
    R -- no --> X[Stop]
    R -- yes --> T{Host token matches?}
    T -- no --> X
    T -- yes --> D[Change the data]
```

The host token must stay out of other services. So the app removes the host token from each address that it sends to analytics.

Participant actions use a different check. They need the event ID and a participant cookie, but not the host token. [Participants and Votes](../voting/README.md) describes that check.

### The host page

The host page shows two links with copy buttons:

- the **event link**, for the participants;
- the **host link**, with a warning that tells the host to save it and not to share it.

The page also records the host link in the recent events of the browser. Thus the home page can link back to the host page later.

### Guest edit permission

Each event has one switch: whether participants can add and delete places. The switch is on for a new event. Only the host can change it.

## Conclusion

Two random values carry all access control of the app. The event link is for the group, and the host link is for the host only. To see how the host link protects the place list, read [Place Candidate List](../place-candidates/README.md).
