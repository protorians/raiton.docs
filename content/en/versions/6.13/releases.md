---
title: "Release notes 6.13"
description: "Event runtime, MCP HTTP and NDJSON CLI in Raiton 6.13."
section: versions
order: 70
since: "6.0"
---

## 6.13.0-beta.32

**November 28, 2026** · `v6.13.0-beta.32` · [Compare on GitHub](https://github.com/protorians/raiton/compare/v6.12.0-beta.31...v6.13.0-beta.32)

Version 6.13 ships the event runtime, the standalone MCP HTTP transport and a
CLI hardened for tooling.

### Event runtime

- Typed `defineEvent()` contracts, `@EventSubscriber` / `@OnEvent` subscribers
  and an injectable `EventBus`.
- Memory and queue transports, Redis Streams and RabbitMQ topic, consumer
  groups, retries with backoff, DLQ, idempotency, key ordering and outbox.
- Scan, bridge and HMR discovery, worker mode, manifest and AsyncAPI export.
- `raiton events` CLI: catalog, graph, publish, tail, DLQ, check and AsyncAPI.
- `event` and `subscriber` generators, test harness, metrics, traces and
  benchmarks.

### MCP HTTP

- `raiton mcp serve <server> --http --port <port> --token <token>` serves a
  standalone Streamable HTTP MCP server.
- `mcp-session-id` sessions, `202` notifications, `406` unknown versions and a
  `GET` SSE stream.
- The same conformance suite covers HTTP and stdio.

### CLI

- `dev`, `build` and `start` emit NDJSON events with `--json` (`spawned`,
  `starting`, `ready`, `built`, `child-exit`).
- `start --worker` / `--events` runs the runtime without HTTP; `build
  --bootstrap` boots without compiling.
- Enriched errors (`details`, `hint`), stable exit codes and deterministic
  commands for tooling.
- `new` prompts for template and runtime; `generate` follows `rootDir`.

### Migration from 6.12

No breaking changes. The event runtime is opt-in: without a subscriber, no
transport is connected. Scripts parsing `--json` must accept NDJSON events from
long-running commands.

## 6.12.0-beta.31

**November 27, 2026** · `v6.12.0-beta.31` · [Compare on GitHub](https://github.com/protorians/raiton/compare/v6.11.1-beta.30...v6.12.0-beta.31)

Version 6.12 adds the artifact bridge for non-conventional artifacts.

### Artifact bridge

- Auto-discovered `artifacts.bridge.ts` with metadata-based classification.
- npm packages, non-conventional local files, middleware, hooks and plugin
  delegation.
- Direct-dependency discovery through `package.json#raiton.artifacts`.
- `scan`/`bridge` origin in the manifest and stable `BRIDGE_*` diagnostics.
- Hot reload and dedicated Node.js compilation.

No breaking changes. Without `artifacts.bridge.ts`, scanning is identical.

## 6.11.0-beta.29

**November 27, 2026** · `v6.11.0-beta.29` · [Compare on GitHub](https://github.com/protorians/raiton/compare/v6.10.0-beta.28...v6.11.0-beta.29)

Version 6.11 adds AI-assisted runtime debug: `call`, `requests`, `explain` and
`verify` commands, a bounded journal, a debug MCP server and enriched errors.
Opt-in surface, no breaking changes.

## History

| Version | Key point |
|---|---|
| 6.13 | Event runtime, MCP HTTP and NDJSON CLI |
| 6.12 | Artifact bridge |
| 6.11 | AI-assisted runtime debug |
| 6.10 | Performance, benchmarks and consolidation |
| 6.9 | Contracts, manifest, MCP stdio, observability, CLI |

See [all versions](/docs/versioning).
