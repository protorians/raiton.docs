---
title: "Release notes 6.17"
description: "Passport authentication, GraphQL, BullMQ queues and CQRS in Raiton 6.17."
section: versions
order: 70
since: "6.0"
---

## 6.17.0-beta.36

**December 1, 2026** · `v6.17.0-beta.36` · [Compare on GitHub](https://github.com/protorians/raiton/compare/v6.16.0-beta.35...v6.17.0-beta.36)

Version 6.17 adds four opt-in surfaces — Passport authentication, a GraphQL
API, Bull/BullMQ job queues and CQRS — with their decorators, configuration,
manifest section and CLI commands.

### Passport authentication

- `jwt`, `bearer`, `local`, `api-key`, `oauth2` and `oidc` strategies, plus
  custom `@AuthStrategy` strategies.
- Server sessions, signed cookie, rotation, CSRF and memory or Redis store.
- `@Authenticate`, `@AuthGuard`, `@Public`, `@Roles`, `@Scopes` and
  `@CurrentUser` decorators.
- Roles/scopes, `WWW-Authenticate` challenges, OpenAPI schemes and the manifest
  `auth` section.
- `raiton auth strategies|routes|check` CLI and the `createAuthHarness()` test
  harness.

### GraphQL API

- Isolated endpoint with `graphql.enabled`, GraphiQL and development-only
  introspection.
- TypeBox schemas (`defineType`), `@Resolver`, `@Query`, `@Mutation`,
  `@Subscription` and `@Arg` resolvers.
- Depth, complexity, alias, size, timeout and rate limits; mutations rejected
  over `GET`.
- Stable GraphQL errors, SSE subscriptions and the manifest `graphql` section.
- `raiton graphql schema|operations|check` CLI and the `createGraphQLHarness()`
  test harness.

### Bull/BullMQ job queues

- Opt-in queues with the memory or BullMQ/Redis backend.
- `@Processor`, `@Process`, `@OnWorkerEvent` and `@InjectQueue` processors.
- Retries, backoff, priority, repeatable jobs, deduplication, flows, stalled
  jobs and shutdown drain.
- Health, protected dashboard and the manifest `queues` section.
- `raiton queue list|inspect|counts|retry|remove|pause|resume|drain|work` CLI
  and the `createQueueHarness()` test harness.

### CQRS

- `defineCommand()` and `defineQuery()` contracts with TypeBox validation.
- Single `@CommandHandler` / `@QueryHandler` handlers, versions and
  authorization.
- `CommandBus` / `QueryBus` with logging, metrics, authorization, idempotency
  and transaction middleware.
- Asynchronous execution with `executeCqrsAsync()` and receipts, domain events
  and outbox.
- `raiton cqrs list|graph|check` CLI and the `createCqrsHarness()` test harness.

### Migration from 6.16

No breaking changes. The four surfaces are opt-in: without `auth.enabled`,
`graphql.enabled`, `bull.enabled` or `cqrs.enabled`, no middleware, worker,
connection or route is installed.

1. Enable only the surfaces you need.
2. For authentication, explicitly protect routes with `@Authenticate`,
   `@Roles` or `@Scopes`; `@Public()` exposes the rest.
3. For BullMQ, install the optional dependency and declare `REDIS_URL`;
   without a connection, the memory backend is used.
4. For CQRS, keep `EventBus` for domain events and reserve commands for
   single-handler operations.

## History

| Version | Key point |
|---|---|
| 6.17 | Passport authentication, GraphQL, BullMQ queues and CQRS |
| 6.16 | Decorated plugins, ecosystem debug and ORM declaration |
| 6.15 | Project CLI commands |
| 6.14 | ORM kits |
| 6.13 | Event runtime, MCP HTTP and NDJSON CLI |
| 6.12 | Artifact bridge |
| 6.11 | AI-assisted runtime debug |
| 6.10 | Performance, benchmarks, and consolidation |
| 6.9 | Contracts, manifest, MCP stdio, observability, CLI |
| 6.8 | Scheduler and queues |
| 6.7 | HTTP cache and ETag |
| 6.6 | Health checks, CSRF, DI artifacts |

See [all versions](/docs/versioning).
