---
title: "Release notes 6.19"
description: "Interactive CLI, confirmations and animations in Raiton 6.19."
section: versions
order: 70
since: "6.0"
---

## 6.19.0-beta.39

**December 1, 2026** · `v6.19.0-beta.39` · [Compare on GitHub](https://github.com/protorians/raiton/compare/v6.18.1-beta.38...v6.19.0-beta.39)

Version 6.19 makes the CLI guided. In a terminal, commands prompt for missing
arguments, select available resources and ask for confirmation before sensitive
actions. Long tasks are animated on `stderr` without ever polluting `stdout`.

### Interactive mode

- Terminal detection: prompts only appear when `stdin` and `stdout` are attached
  to a TTY.
- `raiton new` without a name prompts for the name, the template (`api`,
  `minimal`, `mcp-agent`), the runtime, then asks whether to install
  dependencies.
- `raiton generate` without a type offers the artifacts and `orm:<orm>`
  generators, then asks for the name or target directory.
- `raiton call`, `raiton why` and `raiton explain` offer mounted routes and
  captured requests, then ask for missing path parameters.
- `raiton queue <action>` offers the declared queue, then the job id when the
  command requires it.
- `raiton mcp inspect|test|serve|conformance` offer the server (automatically
  selected when there is only one), the tool, the transport and the required
  JSON arguments.
- `raiton events inspect` offers the contract; `raiton events publish` prompts
  for the missing payload. `events check`, `contract check`,
  `contract snapshot` and `graphql check` ask for the missing baseline or
  output file.
- Destructive actions (`queue remove`, `queue drain`, `events dlq purge`,
  `mcp test` of a tool marked destructive) ask for explicit confirmation.
- Exports and generators (`inspect --out`, `openapi export --out`,
  `contract snapshot`, `graphql schema --out`, `client`, generators, AsyncAPI)
  ask for confirmation before overwriting an existing file.
- Declining a confirmation cancels the operation without writing any file and
  exits with code `0` and error code `CANCELLED`.

### Animations

- `stderr` spinner during project inspection, network calls, generation,
  diagnostics, MCP verification, event publication, queue connection and
  updates.
- `raiton verify` displays a route-by-route progress bar when several routes are
  verified in a terminal.
- Animations are disabled with `--json`, when `stderr` is not a TTY, or with
  `RAITON_NO_SPINNER=1`. Nested spinners are flattened to avoid display
  conflicts.

### Deterministic automation

- `--json` and `--yes` disable every prompt.
- `CI=true`, `RAITON_NO_INTERACTIVE=1` and `RAITON_NO_TTY=1` force
  non-interactive mode.
- A missing argument returns `MISSING_ARGUMENT` or `MISSING_OPTION` without
  waiting.
- A queue or DLQ destructive action without `--yes` returns
  `CONFIRMATION_REQUIRED`. `mcp test` has no `--yes` option: in non-interactive
  mode, the call remains subject to the server exposure policy.
- An overwrite without `--force` returns `FILE_CONFLICT`.
- `--dry-run` keeps its role: print the plan without writing or asking for an
  overwrite confirmation.

### Arguments that are now optional

| Command | Form |
|---|---|
| `raiton new [name]` | The name can be prompted |
| `raiton generate [type] [name]` | The type and target can be prompted |
| `raiton why [method] [path]` | The route can be selected |
| `raiton mcp inspect [server]` | The server can be selected |
| `raiton mcp test [target]` | The target can be selected |
| `raiton mcp serve [server]` | The server and transport can be prompted |
| `raiton mcp conformance [server]` | The server can be selected |
| `raiton queue <action> [queue] [id]` | The queue and job can be prompted |
| `raiton events inspect [event]` | The contract can be selected |
| `raiton events publish <event>` | `--payload` can be prompted |
| `raiton contract check` | `--baseline` can be prompted |
| `raiton contract snapshot` | `--out` can be prompted |
| `raiton graphql check` | `--baseline` can be prompted |

### Environment

| Variable | Role |
|---|---|
| `RAITON_NO_INTERACTIVE` | Disable every prompt (`1`) |
| `RAITON_NO_TTY` | Force the no-prompt mode (`1`) |
| `RAITON_NO_SPINNER` | Disable spinners and the progress bar (`1`) |
| `CI` | `true` disables prompts |

### Migrating from 6.18

No breaking changes. Existing commands and scripts remain valid.

1. In CI, keep `--json` or `--yes`: prompts are already disabled.
2. If a wrapper provides a fake TTY without wanting interaction, set
   `RAITON_NO_INTERACTIVE=1` or `RAITON_NO_TTY=1`.
3. For clean logs, add `RAITON_NO_SPINNER=1` when your collector does not handle
   ANSI sequences.
4. Scripts that relied on a missing argument failing immediately must keep
   providing every argument, or check the `MISSING_ARGUMENT` /
   `MISSING_OPTION` codes.

## History

| Version | Key point |
|---|---|
| 6.19 | Interactive CLI, confirmations and animations |
| 6.18 | Built-in updates, release channels and compatibility audit |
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
