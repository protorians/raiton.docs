---
title: "Manifest and introspection"
description: "Explore routes, the injection graph, artifacts and configuration with the versioned manifest."
section: fonctionnalites
order: 34
since: "6.9"
---

Raiton produces a versioned **manifest** that describes the actual state of the
project: routes, artifacts, injection graph, configuration, environment
variables and MCP servers.

```bash
bun raiton inspect --json
```

## Structure

```json
{
  "schemaVersion": "1.0.0",
  "generatedAt": "2026-11-27T10:00:00.000Z",
  "framework": { "name": "raiton", "version": "6.14.0-beta.33" },
  "runtime": "bun",
  "project": {
    "rootDir": "./source",
    "entry": "source/main.ts",
    "configFile": "raiton.config.ts"
  },
  "routes": [
    {
      "method": "GET",
      "path": "/users/:id",
      "controller": "UsersController",
      "handler": "getOne",
      "file": "source/controllers/users.controller.ts",
      "line": 24,
      "origin": "scan",
      "input": "object",
      "output": "User",
      "examples": [
        {
          "name": "default",
          "params": { "id": "42" },
          "expectedStatus": 200
        }
      ],
      "errors": [
        { "code": "NOT_FOUND", "status": 404, "description": "User not found" }
      ]
    }
  ],
  "injection": {
    "UsersController": ["UsersService"],
    "UsersService": ["UsersRepository"]
  },
  "artifacts": ["UsersController", "UsersService"],
  "bridge": {
    "file": "source/artifacts.bridge.ts",
    "loaded": true,
    "packages": ["@acme/users"],
    "artifacts": [
      {
        "name": "UsersController",
        "kind": "controller",
        "origin": "bridge",
        "package": "@acme/users",
        "file": "node_modules/@acme/users/dist/users.controller.js"
      }
    ],
    "unresolved": []
  },
  "config": { "port": "5711" },
  "env": ["PORT", "DATABASE_URL"],
  "mcp": [],
  "events": {
    "contracts": [
      {
        "name": "user.created",
        "version": 1,
        "file": "source/events/user-created.event.ts",
        "line": 5,
        "origin": "scan"
      }
    ],
    "subscribers": [
      {
        "name": "user-events",
        "events": ["user.created@1"],
        "transport": "memory",
        "queue": "user-events",
        "concurrency": 1,
        "retries": 3,
        "dlq": true,
        "idempotency": false
      }
    ],
    "transports": []
  }
}
```

The JSON schema is published and validatable
(`docs/generated/manifest-schema.json` in the framework). The manifest is
cached and invalidated by HMR.

Each route carries:

| Field | Role |
|---|---|
| `origin` | `scan` or `bridge` |
| `package` | Providing package when the origin is `bridge` |
| `inputSchema`, `outputSchema` | Published route schemas |
| `querySchema`, `paramsSchema`, `headersSchema` | Per-location schemas |
| `examples` | Named examples used by `call` and `verify` |
| `errors` | Documented error codes with their status |

Examples come from `@Example()` or are generated from the schema. See
[Contracts](/docs/contracts) and [Runtime debug](/docs/debug).

## Events

The manifest publishes the [event runtime](/docs/events) catalog:

| Field | Role |
|---|---|
| `events.contracts` | Name, version, schemas, examples, origin and file |
| `events.subscribers` | Events, transport, queue, concurrency, retries, DLQ, idempotency |
| `events.transports` | Registered transports and capabilities |

`raiton events check --baseline raiton.manifest.json` compares this catalog to
detect schema breaks. `raiton events asyncapi` produces an AsyncAPI 3 document
from the same contracts.

## Explore routes

```bash
bun raiton routes
bun raiton routes --json
```

## Find where a route comes from

```bash
bun raiton why GET /api/users/:id
```

Displays the file, line, controller, handler, decorator, associated artifact
and its origin (`scan` or `bridge`, with the providing package when relevant).

## Diagnostics

```bash
bun raiton doctor
bun raiton doctor --json
bun raiton doctor --fix
```

`doctor` checks:

- runtime and version;
- configuration and invalid fields;
- decorators and metadata;
- dependency versions;
- occupied ports;
- missing environment variables;
- [artifact bridge](/docs/artifact-bridge) diagnostics (`BRIDGE_*`).

Exit codes are stable:

| Code | Meaning |
|---|---|
| `0` | Success |
| `1` | Usage error |
| `2` | Missing prerequisite |
| `3` | File conflict |
| `4` | Diagnostic failure |

## Development page

In `dev` mode, Raiton exposes a discovery page at `/__dev`:

- mounted routes and source files;
- injection graph;
- detected artifacts;
- scheduled jobs;
- recent HMR events;
- health status.

The path is configurable:

```ts
export default {
  devPage: {
    enabled: true,
    path: "/__dev",
  },
}
```

## Route suggestions

In development, a 404 request can suggest the closest route. This aid is
computed from the manifest and is never active in production.

## Use cases

- **CI**: verify that no route has disappeared.
- **Documentation**: generate a readable inventory.
- **Debugging**: understand why a route is not mounted.
- **AI**: provide structured context to agents (`llms.txt`, manifest).

## See also

- [CLI: inspect and diagnose](/docs/cli-inspect)
- [OpenAPI](/docs/openapi)
- [Typed client](/docs/client)
- [Artifact bridge](/docs/artifact-bridge)
- [Event runtime](/docs/events)
