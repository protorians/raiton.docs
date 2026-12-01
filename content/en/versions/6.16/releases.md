---
title: "Release notes 6.16"
description: "Decorated plugins, ecosystem debug and ORM declaration in Raiton 6.16."
section: versions
order: 70
since: "6.0"
---

## 6.16.0-beta.35

**December 1, 2026** · `v6.16.0-beta.35` · [Compare on GitHub](https://github.com/protorians/raiton/compare/v6.15.0-beta.34...v6.16.0-beta.35)

Version 6.16 consolidates the ecosystem: decorated plugins, debug inventory,
ORM declaration and CLI extensions.

### Decorated plugins

- `@Plugin({ name })` decorator to declare an injectable class with
  `setup(scope)`.
- Dedicated `*.plugin.ts` artifact, discovered by the scan, bridge, packages and
  HMR (`hmr:plugin`).
- Bridge descriptors now accept a plugin object, a decorated class or a
  `{ plugin }` descriptor.

### Ecosystem debug

- New `packages`, `modules`, `plugins` and `artifacts` inventory with their
  `scan`, `bridge` or `package` origin.
- `GET /__raiton/ecosystem`, `/packages`, `/plugins`, `/modules` and
  `/artifacts` endpoints.
- `ecosystem.get`, `packages.list`, `plugins.list`, `modules.list` and
  `artifacts.list` MCP tools.
- `--package`, `--module` and `--origin` filters on `requests`, `explain` and
  `verify`; `explain` shows a route's owner.

### ORM and CLI

- `orm` declaration in `raiton.config.ts` (`orm: "prisma"` or a full object) and
  `RaitonConfig.getOrm()`.
- The manifest, the CLI and tooling share the same ORM configuration.
- `main.cli.ts` is renamed to `main.console.ts` for CLI extensions.

### Migration from 6.15

No breaking changes.

1. Rename `main.cli.ts` to `main.console.ts` if you extend the CLI.
2. Declare `orm` if you want the CLI and manifest to share the persistence
   choice.
3. Functional plugins (`definePlugin`) remain supported; `@Plugin` is an
   injectable alternative.

## 6.15.0-beta.34

**November 30, 2026** · `v6.15.0-beta.34` · [Compare on GitHub](https://github.com/protorians/raiton/compare/v6.14.0-beta.33...v6.15.0-beta.34)

Version 6.15 opens the CLI to project commands and hardens extension loading.

### Project commands

- Commands in `.raiton/cli/commands/*.command.ts`, loaded after framework
  commands.
- `raiton generate command <name>` produces the skeleton.
- `.gitignore` ignores `.raiton/*` but versions `.raiton/cli/`; `doctor`
  detects the old blanket ignore and `--fix` repairs it.

### Package extensions

- `main.console.ts` and `defineCli({ packages })` allow `node_modules` packages
  to provide commands, `setup` or `register`.
- `main.cli.ts` is renamed to `main.console.ts`.

### Migration from 6.14

No breaking changes. Rename `main.cli.ts` to `main.console.ts` if you use
package extensions.

## 6.14.0-beta.33

**November 30, 2026** · `v6.14.0-beta.33` · [Compare on GitHub](https://github.com/protorians/raiton/compare/v6.13.0-beta.32...v6.14.0-beta.33)

Version 6.14 adds ORM integration kits.

### ORM kits

- `raiton generate orm:prisma|drizzle|typeorm|kysely|sequelize <directory>`.
- Each kit produces a DI provider, a generic repository, a service with
  `ping()` and transaction, then an `index.ts`.
- The target is a project-relative directory; `--dry-run`, `--force` and
  `--json` are supported.
- No dependency is installed and nothing is overwritten without `--force`.

### Migration from 6.13

No breaking changes. Existing commands are unchanged.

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
- `start --worker` / `--events` serves the runtime without HTTP; `build
  --bootstrap` boots without compiling.
- Enriched errors (`details`, `hint`), stable exit codes and deterministic
  commands for tooling.
- `new` prompts for template and runtime in a terminal; `generate` follows
  `rootDir`.

### Migration from 6.12

No breaking changes. The event runtime is opt-in: without a subscriber, no
transport is connected. Scripts parsing `--json` must accept NDJSON events from
long-running commands.

## 6.12.0-beta.31

**November 27, 2026** · `v6.12.0-beta.31` · [Compare on GitHub](https://github.com/protorians/raiton/compare/v6.11.1-beta.30...v6.12.0-beta.31)

Version 6.12 adds the artifact bridge to mount non-conventional artifacts
without changing the existing scan.

### Artifact bridge

- Auto-discovered `artifacts.bridge.ts`, with metadata-based classification.
- Support for npm packages, non-conventional local files, middleware, hooks and
  plugin delegation.
- Direct-dependency discovery through `package.json#raiton.artifacts`.
- `scan`/`bridge` origin exposed in the manifest, `artifact`, `inspect`, `why`
  and `doctor`.
- Stable `BRIDGE_*` diagnostics and hot reload of the bridge.
- Dedicated Node.js compilation (`artifacts.bridge.mjs`).

### Migration from 6.11

No breaking changes. Without `artifacts.bridge.ts`, artifact scanning is
identical.

## 6.11.1-beta.30

**November 27, 2026** · `v6.11.1-beta.30` · [Compare on GitHub](https://github.com/protorians/raiton/compare/v6.11.0-beta.29...v6.11.1-beta.30)

Documentation fix and preparation for 6.12. No API changes from 6.11.0.

## 6.11.0-beta.29

**November 27, 2026** · `v6.11.0-beta.29` · [Compare on GitHub](https://github.com/protorians/raiton/compare/v6.10.0-beta.28...v6.11.0-beta.29)

Version 6.11 adds AI-assisted runtime debug. The surface is opt-in and leaves
existing behavior untouched when disabled.

### Runtime debug

- `call`, `requests`, `explain` and `verify` commands, plus replay through
  `call --replay`.
- Bounded in-memory request journal with redaction, timeline, source location
  and HMR staleness detection.
- Debug MCP server (`raiton mcp debug`) over stdio and HTTP, with scopes, audit
  and the conformance suite.
- Enriched errors: `hint`, expected and received values, contract location.
- Route examples and error documentation published in the manifest and OpenAPI.
- Surfaces disabled by default in production, local binding and a constant-time
  compared token.

### Migration from 6.10

No breaking changes. Debug stays disabled in production unless `debug.enabled`
is true.

## 6.10.0-beta.28

**November 27, 2026** · `v6.10.0-beta.28` · [Compare on GitHub](https://github.com/protorians/raiton/compare/v6.9.1-beta.27...v6.10.0-beta.28)

Version 6.10 consolidates the gains of 6.9 and focuses on performance.

### Performance

- Routing, HTTP pipeline, and startup optimized.
- Benchmarks added for routing, the pipeline, and startup.
- Benchmark budgets calibrated on shared runners.
- Non-regression tests to monitor performance.

### Consolidation

- Schema-first contracts, manifest, MCP stdio, observability, and CLI brought
  together in the same release.
- No API changes compared to 6.9.

### Migrating from 6.9

No breaking changes. Update the `raiton` package and the CLI; the rest of the
application code remains compatible.

## 6.9.0-beta.26

**November 27, 2026** · `v6.9.0-beta.26` · [Compare on GitHub](https://github.com/protorians/raiton/compare/v6.8.9-beta.25...v6.9.0-beta.26)

Version 6.9 is the largest update since the framework was created. It adds
schema-first contracts, the manifest, MCP stdio, observability, and a complete
CLI.

### Schema-first contracts

- `raiton/contracts` module based on TypeBox.
- `t` facade with chainable constraints (`min`, `max`, `email`, `optional`…).
- `@Input` and `@Output` to validate inputs and outputs.
- Stable `VALIDATION_ERROR` payload.
- Output validation in development only (`OUTPUT_VALIDATION_ERROR`).
- Support for Standard Schema v1 schemas (Zod, Valibot, ArkType).

```bash
bun raiton openapi export --out openapi.json
bun raiton client --out ./sdk
```

### Versioned manifest

- Complete inventory: routes, artifacts, DI graph, configuration, env, MCP.
- Published and validatable JSON schema.
- Cache invalidated by HMR.
- `inspect`, `routes`, `why`, `doctor`, `artifact` commands.

### MCP

- **stdio** transport in addition to Streamable HTTP.
- Shared HTTP / stdio conformance suite.
- Input and output schemas per tool.
- Safety annotations and destructive tools hidden by default.
- Scopes, audit with secret redaction, rate limit per tool.

### Observability

- Correlation identifiers (`x-request-id`).
- Prometheus metrics (`/metrics`).
- OTLP/HTTP traces.
- Stable error catalog.
- Readiness and bounded graceful shutdown.

### CLI

- `new` with `api`, `minimal`, `mcp-agent` templates.
- `generate` for controller, service, repository, DTO, MCP, test, resource.
- `openapi export`, `client`, `contract check|snapshot`.
- `mcp list|inspect|test|serve|conformance`.
- `docs agents` for `llms.txt`, `llms-full.txt`, `AGENTS.md`, `CLAUDE.md`.
- Single JSON output, logs on `stderr`, stable exit codes.

### Discovery

- Development page `/__dev`.
- Route suggestions on 404 in development.
- Redoc OpenAPI interface by default.

### Fixes

- `Application.handle` respects the `statusCode` of plain response objects.
- The OpenAPI interface no longer sends an empty body.
- The bootstrapper no longer installs the body parser twice and no longer starts
  the scheduler outside server mode.

### Migrating from 6.8

- No known breaking changes.
- `class-validator` DTOs remain supported; contracts are recommended.
- `inspect`, `why`, and `doctor` require CLI 6.9.
## History

| Version | Key point |
|---|---|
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
