---
title: "Debug CLI"
description: "Call a route, list requests, explain a failure, replay and verify contracts with the Raiton CLI."
section: cli
order: 45
since: "6.11"
---

These commands build on the [runtime debug](/docs/debug) surfaces and the
manifest. Without a running application, they use the local session journal
`.raiton/debug-session.json`.

## `call`

```bash
bun raiton call GET /api/items/:id --param id=42 --json
bun raiton call   # guided route and parameter selection
bun raiton call POST /api/items --data '{"name":"Raiton"}' --json
bun raiton call POST /api/items --data @payload.json
bun raiton call POST /api/items --example create --dry-run
bun raiton call --replay <requestId> --force
```

| Option | Role |
|---|---|
| `--param <name=value>` | Fills a URL parameter (repeatable) |
| `--query <name=value>` | Adds a query parameter (repeatable) |
| `--header <name=value>` | Adds a header (repeatable) |
| `--data <json \| @file>` | Request body |
| `--example <name>` | Uses a manifest example |
| `--url <url>` | Targets a running application |
| `--token <token>` | Token sent to the target |
| `--replay <requestId>` | Replays a journaled request |
| `--force` | Allows replaying a non-idempotent method |
| `--dry-run` | Resolves the request without sending it |
| `--no-validate` | Skips local validation (not recommended) |
| `--fail-on <statuses>` | Statuses that fail the command |
| `--timeout <ms>` | Request timeout (10,000 by default) |
| `--json` | Single JSON document on stdout |

Input is validated before sending. The output contains the resolved request,
status, body, duration and the correlation and trace identifiers.

Since 6.19, `raiton call` without a method or path offers mounted routes and
prompts for missing path parameters. A non-idempotent replay asks for
confirmation (or `--force` in non-interactive mode).

## `requests`

```bash
bun raiton requests
bun raiton requests --since 5m --status 4xx --limit 20
bun raiton requests --route /api/items --json
bun raiton requests --package @acme/users --module users.controller --json
bun raiton requests --origin bridge --json
```

| Option | Role |
|---|---|
| `--since <duration>` | Time window (`30s`, `5m`, `2h`) |
| `--status <filter>` | `2xx`, `4xx`, `5xx` or an exact status |
| `--route <path>` | Filter by route |
| `--limit <n>` | Maximum number of entries (20 by default) |
| `--url <url>` | Queries a running application |
| `--token <token>` | Debug token |
| `--json` | Machine output |

## `explain`

```bash
bun raiton explain <requestId>
bun raiton explain --last
bun raiton explain --last --json
bun raiton explain   # guided selection from captured requests
```

| Option | Role |
|---|---|
| `--last` | Explains the most recent request |
| `--verbose` | Includes redacted bodies |
| `--url <url>` | Targets a running application |
| `--token <token>` | Debug token |
| `--json` | Machine output |

Displays:

- the route, source file and line;
- the executed handler;
- the timeline: middleware, validation, cache, handler;
- the root cause of the failure;
- expected and received values;
- suggested next actions.

## `verify`

```bash
bun raiton verify
bun raiton verify --json
bun raiton verify --route /api/items
bun raiton verify --from openapi
bun raiton verify --fail-on 4xx,5xx
bun raiton verify --allow-unsafe
bun raiton verify --package @acme/users --origin package
bun raiton verify --module users.controller
```

Each route is called with its example (declared with `@Example()` or generated
from the schema), then the status and output contract are validated.

In a terminal, `verify` displays a route-by-route progress bar when several
routes are verified; `--json` disables it.

| Option | Role |
|---|---|
| `--route <path>` | Restricts verification to one route |
| `--from <source>` | Example source (`manifest` by default, `openapi`) |
| `--fail-on <statuses>` | Statuses considered a failure |
| `--allow-unsafe` | Also runs non-idempotent methods |
| `--url <url>` | Targets a running application |
| `--token <token>` | Token sent to the target |
| `--timeout <ms>` | Per-route timeout (10,000 by default) |
| `--json` | Per-route JSON report |

Non-idempotent methods are skipped by default and listed in `skipped`. A failure
returns exit code `4` with valid JSON.

## `mcp debug`

```bash
bun raiton mcp debug --stdio
bun raiton mcp debug --http --port 5711 --token "$RAITON_DEBUG_TOKEN"
```

Exposes the debug surfaces as MCP tools. See
[Runtime debug](/docs/debug#debug-mcp-server).

## Exit codes

| Code | Meaning |
|---|---|
| `0` | Response received or verification passed |
| `1` | Invalid usage |
| `2` | Missing prerequisite or connection failed |
| `4` | Validation, output contract or `--fail-on` failure |

## In CI

```bash
bun raiton verify --json --fail-on 4xx,5xx
bun raiton mcp conformance --json
```

`verify` is designed to run without a browser or an external server: it resolves
routes from the manifest and runs inside the project process.

## See also

- [Runtime debug](/docs/debug)
- [Manifest](/docs/manifest)
- [MCP CLI](/docs/cli-mcp)
