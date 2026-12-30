---
title: Private API
sources:
  - src/app/api/internal/v1/
  - src/lib/internal-auth.ts
  - src/lib/internal-auth.test.ts
  - src/lib/events.ts        # the count of meetings for each day
  - .env.example             # the list of allowed callers
---

# Private API

```mermaid
sequenceDiagram
    participant C as Internal service
    participant G as Google
    participant M as Matna
    participant D as Postgres
    C->>G: Ask for an ID token for the origin of Matna
    G-->>C: Signed ID token
    C->>M: Request with the token
    M->>G: Get the public keys, when the cache is old
    M->>M: Check the token, then the caller list
    M->>D: Count the meetings of each day
    M-->>C: Totals and days, as JSON
```

## Abstract

The private API lets a trusted internal service read totals from Matna without a database account. The service proves its identity with a Google ID token. The API gives counts only, so no secret and no personal data leaves the app.

## Introduction

An internal service must know how many meetings people create. A database account gives a service more data than it needs, and it ties the service to the table structure. The private API gives a small set of fixed replies instead.

## Related Work

- [여기서맛나 (matna)](../README.md) — the parent paper.
- [Events and Secret Links](../event-links/README.md) — the event record that the API counts, and the secrets that it must not show.
- [Storage and Deployment](../storage-and-deployment/README.md) — the database and the settings of the app.

## Description

### Sign-in check

Each route runs the sign-in check before any other work.

```mermaid
flowchart TD
    R[Request] --> T{Good token?}
    T -->|no| U[401]
    T -->|yes| L{Caller on the list?}
    L -->|no| F[403]
    L -->|yes| A[Route runs]
```

A good token passes all these checks:

- Google signed it with one of its public keys.
- The issuer is Google.
- The audience is the public origin of Matna.
- The expiry time is in the future.

The list holds the numeric account ID of each allowed caller. A setting of the app holds the list. If the list is empty, the API refuses every caller. If the app cannot load the keys of Google, the reply is a server error, because the token is possibly good.

### Routes

| Route | Reply |
| --- | --- |
| `GET /api/internal/v1/health` | `{ "ok": true }` |
| `GET /api/internal/v1/stats/meetings?days=30` | the number of created meetings, in total and for each day |

A meeting is one event record. The stats reply has this form:

```
timeZone   Asia/Seoul
totals     meetings: the sum of all the days in the reply
days       day, meetings: one row for each day, oldest day first
```

The last row is today in Seoul, so its count can still increase. A day with no new meeting has a zero. The caller can ask for 1 to 366 days, and the default is 30. For any other value, the reply is 400.

## Conclusion

The private API has one sign-in check and one simple route for each question. To add a route, run the sign-in check first and return totals only. For the record that the API counts, read [Events and Secret Links](../event-links/README.md).
