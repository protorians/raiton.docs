---
title: "Versioning policy"
description: "Understand Raiton versioning, supported versions and migration paths."
section: versions
order: 71
since: "6.0"
---

## Version scheme

Raiton follows `MAJOR.MINOR.PATCH` versioning with a pre-release suffix
during beta:

```text
6.20.0-beta.41
│ │ │  │   └─ beta build number
│ │ │  └───── pre-release
│ │ └──────── patch
│ └────────── minor
└──────────── major
```

- **major**: breaking changes.
- **minor**: compatible features.
- **patch**: compatible fixes.

During beta, a minor may contain API adjustments, but error
codes and published contracts remain stable.

## Documented versions

| Version | Status | Documentation |
|---|---|---|
| 6.20 | **latest** | [Read](/docs/6.20) |
| 6.19 | archived | [Read](/docs/6.19) |
| 6.18 | archived | [Read](/docs/6.18) |
| 6.17 | archived | [Read](/docs/6.17) |
| 6.16 | archived | [Read](/docs/6.16) |
| 6.15 | archived | [Read](/docs/6.15) |
| 6.14 | archived | [Read](/docs/6.14) |
| 6.13 | archived | [Read](/docs/6.13) |
| 6.12 | archived | [Read](/docs/6.12) |
| 6.11 | archived | [Read](/docs/6.11) |
| 6.10 | archived | [Read](/docs/6.10) |
| 6.9 | archived | [Read](/docs/6.9) |
| 6.8 | archived | [Read](/docs/6.8) |
| 6.7 | archived | [Read](/docs/6.7) |
| 6.6 | archived | [Read](/docs/6.6) |

The version selector at the top of the page lets you switch between
documentations. A page marked "Since 6.9" does not exist in earlier
versions.

## Support

- The latest version receives fixes and features.
- Archived versions remain available for consultation but no longer receive
  fixes.
- Public error codes are never reused.

## Release channels

Raiton publishes one GitHub release per channel:

| Channel | Versions | Audience |
|---|---|---|
| `stable` (`main`) | `X.Y.Z` | Production projects |
| `beta` | `X.Y.Z-beta.N`, `-rc.N` | Minor release preview |
| `alpha` | `X.Y.Z-alpha.N` | Advanced development |

The current channel is inferred from the installed version. `raiton update
check` shows the channel and available release; `raiton update` installs on
that channel. A pre-release is never offered to a stable project. See
[`raiton update`](/docs/cli-update).

## Migration

### 6.19 → 6.20

No breaking changes. Six opt-in surfaces are added:

1. [Application ports](/docs/ports): `PORT_TOKENS` and the `NotifierPort`,
   `StoragePort`, `SearchPort`, etc. contracts. Types only; modules provide the
   implementations.
2. [Modules](/docs/modules): `modules.enabled` is on by default; a module is
   only installed when discovered or listed in `modules.install`. Use
   `modules.strict` to fail on a missing dependency.
3. [Agents and AI](/docs/agents): `ai.enabled` stays `false` by default. Declare
   your providers, then your agents and tools.
4. [Vault](/docs/vault): `vault.enabled` is `false` by default. Provide
   `RAITON_VAULT_MASTER_KEY` or register a KMS service in production.
5. [Domain kits](/docs/kits): `kits.enabled` is on by default; kits must be
   discovered or listed in `kits.install`.
6. [Hooks](/docs/hooks): existing lifecycle hooks remain compatible. Add
   `@Hookable`, `@HookFor` and the phase decorators to observe a method; they
   never replace arguments or results.

The manifest gains the `hooks`, `modules`, `agents` and `kits` sections, and the
CLI gains the `hooks`, `module`, `agent`, `vault` and `kit` commands.

### 6.18 → 6.19

No breaking changes. The CLI becomes interactive by default in a terminal, but
existing scripts stay valid:

1. Omitted arguments (`new`, `generate`, `why`, `mcp`, `queue`, etc.) are now
   prompted for instead of failing immediately. Always pass them on the command
   line for deterministic behavior.
2. `--json`, `--yes`, `CI=true` and `RAITON_NO_INTERACTIVE=1` disable prompts;
   keep using them in CI.
3. Destructive actions (`queue remove`, `queue drain`, `events dlq purge`,
   `mcp test` of a destructive tool) ask for confirmation. In non-interactive
   mode, `--yes` is still required for queues and the DLQ; `mcp test` remains
   subject to the server exposure policy.
4. File overwrites (`inspect --out`, `openapi export --out`, `contract
   snapshot`, `graphql schema --out`, generators, client, AsyncAPI) ask for
   confirmation. `--force` keeps the direct overwrite; `--dry-run` prints the
   plan.
5. `RAITON_NO_SPINNER=1` disables animations; `RAITON_NO_TTY=1` forces the
   no-prompt mode when your wrapper does not want a TTY.

### 6.17 → 6.18

No breaking changes. `raiton update` is an additive command.

1. Inspect the channel and release: `bun raiton update check --json`.
2. Dry-run the plan without touching the project: `bun raiton update --dry-run`.
3. Install and let the audit check version, peers, `engines` and `doctor`:
   `bun raiton update`.
4. In CI, disable the passive reminder with `RAITON_NO_UPDATE_CHECK=1`.

### 6.16 → 6.17

No breaking changes. Four opt-in surfaces are added:

1. [Authentication](/docs/authentication): enable `auth.enabled`, declare your
   strategies, then explicitly protect routes with `@Authenticate`, `@Roles` or
   `@Scopes`.
2. [GraphQL](/docs/graphql): enable `graphql.enabled` and declare resolvers with
   `@Resolver`.
3. [Bull/BullMQ queues](/docs/queues): enable `bull.enabled`, install the
   optional dependency and configure Redis; without a connection, the memory
   backend is used.
4. [CQRS](/docs/cqrs): enable `cqrs.enabled` and declare contracts with
   `defineCommand()` / `defineQuery()`.

### 6.15 → 6.16

No breaking changes.

1. Rename `main.cli.ts` to `main.console.ts` if you extend the CLI.
2. Declare `orm` in `raiton.config.ts` to share the persistence choice with the
   CLI and the manifest.
3. Adopt `@Plugin()` for injectable plugins; `definePlugin` remains supported.

Ecosystem debug (`/__raiton/ecosystem`) and the `--package`, `--module` and
`--origin` filters complete the release.

### 6.14 → 6.15

No breaking changes. Custom commands are loaded from `.raiton/cli/commands`,
and `main.cli.ts` is renamed to `main.console.ts`. Make sure `.raiton/cli/` is
versioned with `raiton doctor --fix`.

### 6.13 → 6.14

No breaking changes. One opt-in addition:

1. Generate an [ORM kit](/docs/orm) with
   `raiton generate orm:<orm> source/database` if you want the provider /
   repository / service wiring.

### 6.12 → 6.13

No breaking changes. The [event runtime](/docs/events) is opt-in: without a
discovered subscriber, no transport is connected.

1. Declare contracts with `defineEvent()` and subscribers with
   `@EventSubscriber()` / `@OnEvent()`.
2. Pick a transport: `memory` in development, `redis-streams` or `rabbitmq` in
   production.
3. Enable the DLQ and idempotency before production.
4. If you parse `--json` on `dev`, `build` or `start`, accept NDJSON events from
   now on.

### 6.11 → 6.12

No breaking changes. Add `artifacts.bridge.ts` only if you mount
non-conventional artifacts. Otherwise, the suffix scan is unchanged. Public
errors keep their fields and gain `hint` and `location`.

### 6.10 → 6.11

No breaking changes. The [runtime debug](/docs/debug) is an opt-in surface:
enable `debug.enabled` if you want `call`, `requests`, `explain`, `verify` or
the debug MCP in production.

### 6.9 → 6.10

No breaking changes. 6.10 is dedicated to performance: routing,
the HTTP pipeline and startup are faster, with benchmarks and
non-regression tests. Contracts, the manifest, MCP and observability
introduced in 6.9 remain unchanged.

### 6.8 → 6.9

1. Update `raiton` and the CLI.
2. Add `raiton/contracts` if you adopt contracts.
3. Gradually replace DTOs with `@Input` / `@Output`.
4. Generate the manifest: `bun raiton inspect --json`.
5. Generate the client: `bun raiton client`.
6. Enable observability if needed.

Existing routes, decorators and DTOs continue to work.

### 6.7 → 6.8

The scheduler is additive. No route or controller change is
required. Check that jobs do not run twice if you deploy
multiple instances.

### 6.6 → 6.7

The cache is additive. `@Cache` is opt-in; `etag()` must be wired
explicitly. No breaking changes.

## Runtime compatibility

| Runtime | Support |
|---|---|
| Bun | Complete, recommended |
| Node.js 22+ | Complete (precompiled CLI) |
| Deno 2+ | Complete, some socket limitations |

Runtime-specific features are flagged in the
documentation.

## Deprecations

A deprecated API:

1. is documented as such;
2. emits a warning in development;
3. remains available for at least one minor;
4. is removed in a major.

## Checking your version

```bash
bun raiton --version
bun raiton doctor --json
bun raiton update check --json
```

`doctor` compares the CLI version, the package version and the manifest version.
`update check` compares the installed version with the latest release on the
current channel. See [`raiton update`](/docs/cli-update).

## See also

- [Release notes](/docs/releases)
- [Contributing](/docs/contributing)
- [Deployment](/docs/deployment)
