---
title: "AI-assisted runtime debug"
description: "Invoke a route, find a request, explain a failure and verify contracts with local debug surfaces."
section: fonctionnalites
order: 32
since: "6.11"
---

Raiton exposes a set of debug surfaces built for developers and AI agents: call a
route without guessing its contract, find a request by its identifier, explain a
failure and verify contracts end to end. All surfaces are **opt-in** and disabled
by default in production.

## Enable

Surfaces are active in development (`develop`, HMR or `NODE_ENV=development`).
In production, they must be enabled explicitly:

```ts
// raiton.config.ts
export default {
  debug: {
    enabled: true,
    journal: {
      enabled: true,
      capture: "full",
      capacity: 1_000,
      maxBodyBytes: 65_536,
      ttlMs: 900_000,
      sampleRate: 1,
    },
    http: {
      enabled: true,
      basePath: "/__raiton",
      loopbackOnly: true,
    },
    mcp: {
      enabled: true,
      path: "/__raiton/mcp",
    },
    replay: {
      allowUnsafeMethods: false,
    },
  },
}
```

| Option | Default | Role |
|---|---|---|
| `debug.enabled` | `false` in production | Enables all surfaces |
| `debug.journal.enabled` | value of `debug.enabled` | Enables the request journal |
| `debug.journal.capture` | `full` in dev, `metadata` in prod | `off`, `metadata` or `full` |
| `debug.journal.capacity` | `1_000` | Number of retained entries |
| `debug.journal.maxBodyBytes` | `65_536` | Maximum stored body size |
| `debug.journal.ttlMs` | `900_000` (15 min) | Entry lifetime |
| `debug.journal.sampleRate` | `1` | Fraction of requests recorded |
| `debug.journal.redact` | `[]` | Additional fields to redact |
| `debug.http.basePath` | `/__raiton` | HTTP endpoint prefix |
| `debug.http.loopbackOnly` | `true` | Rejects non-local connections |
| `debug.http.tokenEnv` | `RAITON_DEBUG_TOKEN` | Variable holding the token |
| `debug.mcp.path` | `/__raiton/mcp` | MCP HTTP transport path |
| `debug.replay.allowUnsafeMethods` | `false` | Allows replaying non-idempotent methods |

Environment variables: `RAITON_DEBUG`, `RAITON_DEBUG_JOURNAL`, `RAITON_DEBUG_MCP`
and `RAITON_DEBUG_TOKEN`. The journal is also bounded in total memory (8 MiB by
default).

## Invoke a route

```bash
bun raiton call GET /api/items/:id --param id=42 --json
bun raiton call POST /api/items --data '{"name":"Raiton"}' --json
bun raiton call POST /api/items --data @payload.json --url http://localhost:5711
bun raiton call POST /api/items --example create --dry-run
```

- the route is resolved from the manifest (prefix, params, query, headers);
- input is validated **before** sending: an invalid body never runs the handler;
- the result contains the resolved request, status, body, duration and the correlation and trace identifiers;
- an output contract violation is reported with the route and field;
- `--json` writes a single document to `stdout`; logs stay on `stderr`.

## Journal, explanation and replay

```bash
bun raiton requests --since 5m --status 4xx --limit 20
bun raiton explain <requestId>
bun raiton explain --last --json
bun raiton call --replay <requestId> --force
```

The journal is a bounded ring buffer. Bodies, headers, query and params are
redacted then truncated to `maxBodyBytes`.

The explanation contains the route, source file and line, handler, timeline
(middleware, validation, cache, handler), root cause, expected and received
values, and next actions. Replaying non-idempotent methods requires `--force`
(or `debug.replay.allowUnsafeMethods`).

The journal lives in the application process memory. To chain two short CLI
commands, Raiton keeps a bounded session journal in
`.raiton/debug-session.json`; `requests` and `explain` target a running
application first (`--url`), then that journal.

## Packages, plugins and modules

Debug surfaces reach into artifacts provided by Raiton-compatible packages, the
artifact bridge and plugins. A single report connects:

- **packages**: installed version, `peerDependencies.raiton` range, artifact and
  module count, and ABI compatibility (nested copy, wrong peer);
- **modules**: module specifier (or local path) that exposed each controller,
  service, middleware, hook or plugin;
- **plugins**: bridge/package plugins merged with the plugins actually installed
  on the application (`registered`);
- **artifacts**: `scan`, `bridge` or `package` origin, file, package and module;
- **diagnostics**: stable bridge codes with a corrective action.

```bash
curl http://localhost:5711/__raiton/ecosystem
curl http://localhost:5711/__raiton/packages
curl http://localhost:5711/__raiton/plugins
curl http://localhost:5711/__raiton/modules
curl http://localhost:5711/__raiton/artifacts
bun raiton artifact --dump --json
bun raiton why GET /users
```

`requests`, `explain` and `verify` accept the `--package`, `--module` and
`--origin` (`scan`, `bridge`, `package`) filters. `explain` prints an `owner:`
line when the route comes from a package or a module. `verify` adds `origin`,
`package` and `module` to every result. `doctor` and the `doctor.run` MCP tool
fail on a bridge diagnostic with `error` severity or an unresolved entry.

## HTTP surface

When `debug.http.enabled` is true, the following endpoints are mounted under
`basePath`:

| Endpoint | Role |
|---|---|
| `GET /__raiton` | Surface index and capabilities |
| `GET /__raiton/requests` | Recent requests (optional bodies) |
| `GET /__raiton/requests/:id` | Request detail |
| `GET /__raiton/explain/:id` | Timeline, cause and actions |
| `POST /__raiton/replay/:id` | Explicit replay |
| `POST /__raiton/call` | Route invocation |
| `GET /__raiton/routes` | Manifest routes |
| `GET /__raiton/manifest` | Versioned manifest |
| `GET /__raiton/doctor` | Project diagnostics |
| `POST /__raiton/verify` | Contract verification |
| `GET /__raiton/logs` | Latest redacted lines |
| `GET /__raiton/ecosystem` | Packages, modules, plugins, artifacts and diagnostics |
| `GET /__raiton/packages` | Compatible packages, versions and ABI |
| `GET /__raiton/plugins` | Bridge/package plugins and installed plugins |
| `GET /__raiton/modules` | Modules and the artifacts they expose |
| `GET /__raiton/artifacts` | Artifacts and owner (module/package) |

These routes are marked internal: they appear in neither the public manifest nor
OpenAPI.

## Debug MCP server

```bash
bun raiton mcp debug --stdio
bun raiton mcp debug --http --port 5711 --token "$RAITON_DEBUG_TOKEN"
```

In application mode, the HTTP transport is mounted on `/__raiton/mcp` when
`debug.mcp.enabled` is true. The exposed tools are:

| Tool | Safety | Role |
|---|---|---|
| `routes.list` | read-only | Manifest routes |
| `routes.get` | read-only | Schemas, examples and source of a route |
| `routes.call` | non-destructive | Call with validation and output contract |
| `requests.recent` | read-only | Recent entries without bodies |
| `requests.get` | read-only | Entry detail |
| `requests.explain` | read-only | Timeline, cause and actions |
| `requests.replay` | destructive, hidden by default | Explicit replay |
| `doctor.run` | read-only | Project diagnostics |
| `manifest.get` | read-only | Versioned manifest |
| `ecosystem.get` | read-only | Packages, modules, plugins, artifacts and diagnostics |
| `artifacts.list` | read-only | Artifacts and owner (module/package) |
| `packages.list` | read-only | Compatible packages, versions and ABI |
| `plugins.list` | read-only | Bridge/package plugins and installed plugins |
| `modules.list` | read-only | Modules and the artifacts they expose |
| `logs.tail` | read-only | Latest redacted lines |

The server passes the existing MCP conformance suite
(`bun raiton mcp conformance`). Scopes are `debug:read`, `debug:call`,
`debug:replay` and `debug:admin`; calls are audited by the MCP infrastructure.

## Verify contracts

```bash
bun raiton verify --json
bun raiton verify --route /api/items --fail-on 4xx,5xx
bun raiton verify --from openapi --json
bun raiton verify --package @acme/users --origin package --json
bun raiton verify --module users.controller --json
```

Each route is called with its example (declared with `@Example()` or generated
from the schema), the status and output contract are validated, then a per-route
report is produced. Non-idempotent methods are skipped by default and listed in
`skipped`; `--allow-unsafe` runs them explicitly. A failure returns exit code `4`
and valid JSON.

## Enriched errors

In development, an error contains the stable code, status, message,
documentation link, correlation identifier, a corrective action (`hint`) and, in
`details`, the path, code, expected value, received value and contract location.
In production, only the code, status, message, documentation, `hint` and
correlation are exposed.

See [Error codes](/docs/errors).

## Security

- surfaces disabled by default in production (`debug.enabled = false`);
- local binding by default (`loopbackOnly`) and a token required outside loopback;
- constant-time token comparison, via `x-raiton-debug-token` or `Authorization: Bearer`;
- recursive redaction of sensitive headers and fields, extensible with `debug.journal.redact`;
- no stack trace or internal location in production errors;
- non-idempotent replay refused without explicit confirmation;
- bodies and stacks truncated before storage; the journal never waits and never fails a request.

## See also

- [Debug CLI](/docs/cli-debug)
- [Observability](/docs/observability)
- [Error codes](/docs/errors)
- [Configuration](/docs/configuration)
