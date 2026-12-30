---
title: Storage and Deployment
sources:
  - src/db/schema.ts
  - src/db/index.ts
  - drizzle/
  - drizzle.config.ts
  - scripts/migrate.mjs
  - docker-compose.yml
  - package.json        # db and vercel-build scripts
  - vercel.json
  - .env.example
---

# Storage and Deployment

```mermaid
erDiagram
    EVENT ||--o{ PLACE : has
    EVENT ||--o{ PARTICIPANT : has
    PLACE ||--o{ VOTE : gets
    PARTICIPANT ||--o{ VOTE : casts
    PARTICIPANT |o--o{ PLACE : "added / deleted"
    EVENT {
        text id PK
        text host_token
        text title
        bool guests_can_edit
    }
    PLACE {
        uuid id PK
        text provider
        text embed_url
        text open_url
        int position
        time deleted_at
    }
    PARTICIPANT {
        text id PK
        text nickname
    }
    VOTE {
        uuid place_id PK
        text participant_id PK
    }
```

## Abstract

The app keeps all shared data in one Postgres database. A schema file defines four tables, and generated SQL files change the database from one version to the next. A production deploy applies new migrations before it builds the app.

## Introduction

The app runs on Vercel with a hosted Postgres database. A local copy runs Postgres in Docker. Both must use the same schema, and a deploy must not go live before its schema is ready.

## Related Work

- [여기서맛나 (matna)](../README.md) — the parent paper.
- [Events and Secret Links](../event-links/README.md) — the event record and its secrets.
- [Place Candidate List](../place-candidates/README.md) — the place record, with soft delete and position.
- [Participants and Votes](../voting/README.md) — the participant and vote records.
- [Private API](../private-api/README.md) — the totals that an internal service reads.

## Description

### Tables

| Table | Holds | Removed when |
| --- | --- | --- |
| event | the title, the host token and the guest edit switch | never by the app |
| place | one candidate, its URLs, its position and its delete state | its event goes |
| participant | one nickname in one event | its event goes |
| vote | one pick of one place by one participant | its place or its participant goes |

A place records the participant who added it and the participant who deleted it. If that participant goes, the reference becomes empty, which means "the host" in the interface.

### Connection

The server opens one pool of five connections and keeps it across reloads in development. It turns off prepared statements. Thus the app also works through a connection pooler in transaction mode.

### Migrations

```mermaid
flowchart LR
    S[Change the schema file] --> G[Generate a migration]
    G --> M[Apply it to the local database]
    M --> C[Commit the new SQL file]
    C --> D[Deploy to production]
    D --> A[Apply new migrations]
    A -->|success| B[Build the app]
    A -->|failure| K[Stop the build; the old deploy stays live]
```

The migration script runs only for a production deploy, or when a person asks for it. Preview deploys skip it, so a branch cannot change the production schema. The script uses a direct connection, not the pooler, because migrations need it.

### Environment

The app needs the first two of these settings. The third one is optional:

- the connection string of the database;
- the public origin of the site, which the build uses for share images, the canonical address, the sitemap and the robots file. The [private API](../private-api/README.md) also uses it as the audience of a token;
- the list of callers that can use the private API. Without it, the private API refuses every caller.

Production runs in the Singapore region of Vercel, near the users in Korea.

## Conclusion

The data model is small: four tables, all tied to one event. Schema changes go through generated migrations, and a production deploy applies them before it goes live. For the meaning of each table, read the feature papers in Related Work.
