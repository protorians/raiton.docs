---
title: "Configuration"
description: "Reference for raiton.config.ts: loading, validation, global options, observability, debug, events, artifacts, validation, shutdown, MCP and the development page."
section: reference
order: 52
since: "6.0"
---

`raiton.config.ts` describes the project. It is loaded before the port is opened
and validated field by field.

## Load order

```text
raiton.config.ts → .mts → .cts → .js → .mjs → .cjs → .json
```

The first file found is used. A syntax error in a JavaScript or JSON file
blocks startup; a TypeScript import failure on Node falls through to the next
format.

## Full example

```ts
export default {
  rootDir: "./source",
  version: "1.0.0",

  port: 5711,
  hostname: "0.0.0.0",
  protocole: "http",
  pathname: "/",
  prefix: "/api",

  develop: false,
  verbose: false,

  artifacts: {
    types: ["controller", "socket", "service", "scheduler"],
    bridge: "./artifacts.bridge.ts",
    packages: true,
  },

  debug: {
    enabled: true, // false by default in production
    journal: {
      enabled: true,
      capture: "full",
      capacity: 1_000,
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

  events: {
    enabled: true,
    defaultTransport: "memory",
    serviceName: "my-api",
    defaultConcurrency: 1,
    prefetch: 10,
    maxInFlight: 100,
    payloadLimitBytes: 1_048_576,
    retry: {
      attempts: 3,
      backoff: "exponential",
      baseDelayMs: 200,
      maxDelayMs: 30_000,
      jitter: true,
    },
    dlq: { enabled: true, suffix: ".dlq" },
    idempotency: { enabled: false, ttlMs: 86_400_000 },
    outbox: { enabled: false, intervalMs: 1_000, batchSize: 100 },
    shutdown: { drainTimeoutMs: 15_000 },
    transports: {
      redis: {
        type: "redis-streams",
        urlEnv: "RAITON_REDIS_URL",
        prefix: "raiton:events:",
      },
      rabbitmq: {
        type: "rabbitmq",
        urlEnv: "RAITON_AMQP_URL",
        exchange: "raiton.events",
      },
    },
  },

  observability: {
    mode: "metrics",
    metricsPath: "/metrics",
    otelEndpoint: "http://localhost:4318",
    requestIdHeader: "x-request-id",
    serviceName: "users-api",
  },

  validation: {
    responses: "auto",
  },

  shutdown: {
    timeoutMs: 10_000,
  },

  devPage: {
    enabled: true,
    path: "/__dev",
  },

  mcp: {
    exposeDestructive: false,
    rateLimitPerMinute: 60,
  },

  docs: {
    dir: "docs",
    lang: "fr",
  },
}
```

## Fields

| Field | Type | Default | Description |
|---|---|---|---|
| `rootDir` | `string` | `"."` | Source root |
| `version` | `string` | `"0.0.1"` | Version exposed by the application |
| `port` | `number` | `5712` | Listening port |
| `hostname` | `string` | `localhost` | Listening interface |
| `protocole` | `"http" \| "https"` | `http` | Protocol |
| `pathname` | `string` | `/` | Root path |
| `prefix` | `string` | — | Route prefix |
| `develop` | `boolean` | `false` | Development mode |
| `verbose` | `boolean` | `false` | Detailed logs |
| `artifacts.types` | `string[]` | built-in list | Artifact types |
| `artifacts.bridge` | `string \| false` | `artifacts.bridge.ts` | Artifact bridge, `false` disables it |
| `artifacts.packages` | `boolean` | `true` | Discovers self-describing packages |
| `artifacts.packageAllowlist` | `string[]` | — | Restricts discovery to these packages |
| `debug` | object | `{ enabled: false }` | AI-assisted runtime debug |
| `events.enabled` | `boolean` | `true` | Enables the event runtime |
| `events.defaultTransport` | `string` | `memory` | Default transport |
| `events.retry` | object | exponential backoff | Retry policy |
| `events.dlq` | object | `{ enabled: true }` | Dead-letter queue |
| `events.idempotency` | object | `{ enabled: false }` | Idempotency store |
| `events.outbox` | object | `{ enabled: false }` | Outbox relay |
| `events.transports` | object | — | Memory, queue, Redis, RabbitMQ transports |
| `events.shutdown.drainTimeoutMs` | `number` | `15_000` | In-flight handler drain |
| `https` | object | — | TLS configuration |
| `observability` | object | `{ mode: "off" }` | Observability |
| `validation` | object | `{ responses: "auto" }` | Output validation |
| `shutdown` | object | `{ timeoutMs: 10_000 }` | Graceful shutdown |
| `devPage` | object | `{ enabled: true, path: "/__dev" }` | Dev page |
| `mcp` | object | `{ exposeDestructive: false }` | MCP security |
| `docs` | object | — | Documentation generation |

## Validation

The configuration is validated **before** the port is opened. An invalid value
produces per-field errors:

```json
{
  "field": "port",
  "message": "port must be an integer between 1 and 65535",
  "expected": "integer(1..65535)",
  "received": "string"
}
```

The published JSON schema is available via:

```bash
bun raiton inspect --config-schema
```

## Environment variables

Some options are overridden by the environment:

| Variable | Option |
|---|---|
| `PORT` | Application port (if you use it) |
| `RAITON_OBSERVABILITY` | `observability.mode` |
| `RAITON_METRICS_PATH` | `observability.metricsPath` |
| `RAITON_OTEL_ENDPOINT` | `observability.otelEndpoint` |
| `RAITON_REQUEST_ID_HEADER` | `observability.requestIdHeader` |
| `RAITON_SHUTDOWN_TIMEOUT_MS` | `shutdown.timeoutMs` |
| `RAITON_ACCESS_LOG` | Access log (`1`) |
| `RAITON_DEBUG` | `debug.enabled` |
| `RAITON_DEBUG_JOURNAL` | `debug.journal.enabled` |
| `RAITON_DEBUG_MCP` | `debug.mcp.enabled` |
| `RAITON_DEBUG_TOKEN` | Debug surface token |
| `RAITON_EVENTS_ENABLED` | `events.enabled` |
| `RAITON_EVENTS_TRANSPORT` | `events.defaultTransport` |
| `RAITON_EVENTS_CONCURRENCY` | `events.defaultConcurrency` |
| `RAITON_EVENTS_PAYLOAD_LIMIT` | `events.payloadLimitBytes` |
| `RAITON_EVENTS_DLQ` | `events.dlq.enabled` |

See [Environment variables](/docs/environment) and [Runtime debug](/docs/debug).

## defineConfigSync

For typing and validation at definition time:

```ts
import { defineConfigSync } from "raiton/core"

export default defineConfigSync({
  rootDir: "./source",
  port: 5711,
})
```

## Common errors

| Error | Cause |
|---|---|
| `rootDir must be a non-empty string` | `rootDir: ""` |
| `port must be an integer` | Port as a string |
| `protocole must be 'http' or 'https'` | Typo |
| `observability.mode must be …` | Unknown mode |
| `devPage.path must be an absolute path` | Path without `/` |
| `debug.http.basePath must start with /` | Relative debug path |

## See also

- [Installation](/docs/installation)
- [Application](/docs/application)
- [Observability](/docs/observability)
- [Runtime debug](/docs/debug)
- [Artifact bridge](/docs/artifact-bridge)
- [Event runtime](/docs/events)
