---
title: Place Candidate List
sources:
  - src/lib/places.ts
  - src/lib/events.ts                     # the ordered list of live places
  - src/app/actions.ts                    # host edits
  - src/app/e/[id]/actions.ts             # participant edits
  - src/app/e/[id]/host/
  - src/app/e/[id]/add-place-dialog.tsx
  - src/app/e/[id]/place-sheet.tsx
  - src/db/schema.ts                      # the place record
---

# Place Candidate List

```mermaid
stateDiagram-v2
    [*] --> Live: add (host or participant)
    Live --> Live: rename, move (host)
    Live --> Deleted: delete (host or participant)
    Deleted --> Live: undo (the participant who deleted it)
    Deleted --> Live: restore (host)
```

## Abstract

The place candidate list holds the places that the group can vote for. The host and the participants add places from map links. They can delete places, and a delete can be undone with its votes intact. Only the host can rename and reorder places.

## Introduction

A group builds the list together. Thus the list needs limits against abuse and a safe way to undo a mistake. The host also needs full control over the list, because the host owns the decision.

## Related Work

- [여기서맛나 (matna)](../README.md) — the parent paper.
- [Place Link Resolution](../place-link-resolution/README.md) — each new place comes from the resolver.
- [Events and Secret Links](../event-links/README.md) — the host token and the guest edit switch control who can change the list.
- [Participants and Votes](../voting/README.md) — votes belong to places, and the tally reports recent deletes.
- [Place Viewer](../place-viewer/README.md) — the participant interface for add, delete and undo.

## Description

### Who can do what

| Action | Host | Participant |
| --- | --- | --- |
| Add a place | yes | if the guest edit switch is on |
| Delete a place | yes | if the guest edit switch is on |
| Undo a delete | — | only a delete that the same participant did |
| Restore a deleted place | yes, any place | no |
| Rename a place | yes | no |
| Move a place up or down | yes | no |

A participant must join with a nickname before an edit. If the participant has no nickname, the app asks for one and then does the edit.

### Add a place

The server does these checks in this order:

```mermaid
flowchart TB
    A[Pasted text] --> E{Empty?}
    E -- yes --> X[Error]
    E -- no --> M{100 live places already?}
    M -- yes --> X
    M -- no --> G{Participant with 50 live places?}
    G -- yes --> X
    G -- no --> R[Resolve the link]
    R --> D{Same frame URL already live?}
    D -- yes --> X
    D -- no --> S[Store at the end of the list]
```

The list records who added each place. The participant page shows the nickname of that person, and no name for the host.

### Soft delete

A delete does not remove the place. It records the time and the person who deleted it. The votes for the place stay in the database, but the tally does not count them.

This design gives three results:

- A participant can undo a delete from a short message on the screen.
- The host can restore any deleted place from a list on the host page.
- Other participants see who removed the place that they had open, for ten minutes after the delete.

A restore checks the same limits as an add. It fails if the list has 100 live places or if an equal place is live again.

### Order

Each place has a position number. The list shows live places in order of position, then of creation time. A move by the host swaps two neighbors and then numbers all live places again in one transaction.

New places take the next number after the highest position, deleted places included. Thus a restored place keeps its old position.

## Conclusion

The list is a shared, limited and undoable set of candidates. The host has full control, and participants have a smaller set of actions that the host can turn off. For the votes on these places, read [Participants and Votes](../voting/README.md).
