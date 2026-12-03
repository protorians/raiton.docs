---
title: "Configuration"
description: "Reference for raiton.config.ts: loading, validation, global options, ORM, observability, debug, events, authentication, GraphQL, BullMQ queues, CQRS, modules, AI, vault, kits, artifacts, validation, shutdown, MCP and the development page."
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

  orm: {
    type: "prisma",
    directory: "source/database",
    token: "prisma",
    connectionStringEnv: "DATABASE_URL",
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

  auth: {
    enabled: true,
    defaultStrategy: "jwt",
    strategies: {
      jwt: {
        type: "jwt",
        jwksUrlEnv: "AUTH_JWKS_URL",
        issuer: "https://issuer.example.com",
        audience: "api",
        algorithms: ["RS256"],
      },
    },
    session: {
      enabled: true,
      store: "memory", // "redis" in production
      cookie: {name: "raiton.sid", secretEnv: "AUTH_SESSION_SECRET", sameSite: "lax"},
      rotate: true,
      csrf: true,
    },
    roles: {source: "roles", match: "exact"},
    scopes: {source: "scopes", separator: " ", match: "exact"},
  },

  graphql: {
    enabled: true,
    path: "/graphql",
    graphiql: "auto",
    introspection: "auto",
    limits: {depth: 10, complexity: 1_000, aliases: 50, timeoutMs: 5_000},
    subscriptions: {enabled: false, transports: ["sse"]},
  },

  bull: {
    enabled: true,
    connection: {urlEnv: "REDIS_URL"},
    prefix: "raiton:jobs",
    defaultJobOptions: {
      attempts: 3,
      backoff: {type: "exponential", delay: 1_000},
    },
    queues: {
      emails: {concurrency: 5, rateLimit: {max: 100, duration: 60_000}},
      reports: {concurrency: 1, timeoutMs: 30_000},
    },
    health: {enabled: true},
    board: {enabled: false, path: "/queues", strategy: "jwt", roles: ["admin"]},
  },

  cqrs: {
    enabled: true,
    maxDepth: 8,
    timeoutMs: 5_000,
    allowCommandDispatchFromQuery: false,
    idempotency: {enabled: true, ttlMs: 60_000},
    events: {enabled: true, outbox: false},
    async: {enabled: false, transport: "inline"},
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
| `orm` | `string \| object` | — | Project ORM (`prisma`, `drizzle`, `typeorm`, `kysely`, `sequelize`) |
| `debug` | object | `{ enabled: false }` | AI-assisted runtime debug |
| `events.enabled` | `boolean` | `true` | Enables the event runtime |
| `events.defaultTransport` | `string` | `memory` | Default transport |
| `events.retry` | object | exponential backoff | Retry policy |
| `events.dlq` | object | `{ enabled: true }` | Dead-letter queue |
| `events.idempotency` | object | `{ enabled: false }` | Idempotency store |
| `events.outbox` | object | `{ enabled: false }` | Outbox relay |
| `events.transports` | object | — | Memory, queue, Redis, RabbitMQ transports |
| `events.shutdown.drainTimeoutMs` | `number` | `15_000` | In-flight handler drain |
| `auth` | object | `{ enabled: false }` | Passport strategies, sessions, roles and scopes |
| `auth.strategies` | object | `{}` | Named strategies (`jwt`, `bearer`, `api-key`, `local`, `oauth2`, `oidc`) |
| `auth.session` | object | `{ enabled: false }` | Server sessions, signed cookie and CSRF |
| `graphql` | object | `{ enabled: false }` | GraphQL endpoint, limits and subscriptions |
| `bull` | object | `{ enabled: false }` | Bull/BullMQ queues, workers, health and board |
| `cqrs` | object | `{ enabled: false }` | Command and query buses |
| `cqrs.idempotency` | object | `{ enabled: false }` | Command idempotency store |
| `cqrs.async` | object | `{ enabled: false }` | Asynchronous receipts |
| `modules` | object | `{ enabled: true }` | Capability-based module kernel |
| `modules.install` | `string[]` | — | Allowlist of modules |
| `modules.modules` | object | — | Per-module configuration (`enabled`, `capabilities`, `options`) |
| `modules.strict` | `boolean` | `false` | Fail when a required module is missing |
| `ai` | object | `{ enabled: false }` | AI gateway and providers |
| `ai.model` | `string` | — | Default model |
| `ai.providers` | object | — | `type`, `apiKeyEnv`, `baseUrl`, `model`, `options` per provider |
| `ai.defaults` | object | — | `temperature`, `maxTokens`, `timeoutMs` |
| `ai.usage` | object | `{ enabled: true }` | Track tokens, cost and currency |
| `ai.store` | `AiUsageStore` | — | Custom usage store (runtime) |
| `agents` | object | `{ enabled: true }` | Agent runtime and tools |
| `agents.maxSteps` | `number` | `8` | Maximum tool turns |
| `agents.timeoutMs` | `number` | — | Declared time budget (not enforced automatically) |
| `agents.defaultProvider` | `string` | — | Default provider |
| `agents.defaultModel` | `string` | — | Default model |
| `agents.expose` | object | `{ http: false, mcp: false }` | Exposure surfaces |
| `vault` | object | `{ enabled: false }` | Vault and key lifecycle |
| `vault.provider` | `string` | `local` | Key provider |
| `vault.masterKeyEnv` | `string` | `RAITON_VAULT_MASTER_KEY` | Root key environment variable |
| `vault.defaultKeyId` | `string` | — | Default key |
| `vault.rotationDays` | `number` | — | Expected rotation window |
| `vault.keyPrefix` | `string` | `vault` | Prefix for generated keys |
| `kits` | object | `{ enabled: true }` | Domain kits and capabilities |
| `kits.install` | `string[]` | — | Allowlist of kits |
| `kits.kits` | object | — | `enabled` and `capabilities` per kit |
| `https` | object | — | TLS configuration |
| `observability` | object | `{ mode: "off" }` | Observability |
| `validation` | object | `{ responses: "auto" }` | Output validation |
| `shutdown` | object | `{ timeoutMs: 10_000 }` | Graceful shutdown |
| `devPage` | object | `{ enabled: true, path: "/__dev" }` | Dev page |
| `mcp` | object | `{ exposeDestructive: false }` | MCP security |
| `docs` | object | — | Documentation generation |

## ORM

`orm` declares the persistence choice so the CLI, manifest and project tools
share the same value:

```ts
export default {
  rootDir: "./source",
  orm: "prisma",
  // or
  // orm: {
  //   type: "prisma",
  //   directory: "source/database",
  //   token: "prisma",
  //   connectionStringEnv: "DATABASE_URL",
  // },
}
```

`RaitonConfig.getOrm()` returns `{ type, directory, token, connectionStringEnv }`
with defaults (`source/database`, the ORM type, `DATABASE_URL`). An unknown ORM,
an object without `type` or an absolute/out-of-project directory blocks startup.
See [ORM and persistence](/docs/orm).

## Authentication

Authentication is opt-in. Without `auth.enabled`, no strategy is loaded, no
session is created and no route is protected implicitly.

```ts
export default {
  auth: {
    enabled: true,
    defaultStrategy: "jwt",
    strategies: {
      jwt: {
        type: "jwt",
        jwksUrlEnv: "AUTH_JWKS_URL",
        issuer: "https://issuer.example.com",
        audience: "api",
        algorithms: ["RS256"],
      },
      "api-key": {type: "api-key", header: "x-api-key", verify: "ApiKeyVerifier"},
    },
    session: {
      enabled: true,
      store: "memory", // "redis" in production
      cookie: {name: "raiton.sid", secretEnv: "AUTH_SESSION_SECRET", sameSite: "lax"},
      rotate: true,
      csrf: true,
    },
    roles: {source: "roles", match: "exact"},
    scopes: {source: "scopes", separator: " ", match: "exact"},
  },
}
```

Secrets are read from the environment (`secretEnv`, `jwksUrlEnv`,
`clientIdEnv`, `clientSecretEnv`). An unknown strategy, a missing optional
dependency or a strategy without a verifier fails startup with
`STRATEGY_INVALID`. See [Passport authentication](/docs/authentication).

## GraphQL

GraphQL is an isolated plugin: it modifies neither the REST router nor the
contracts.

```ts
export default {
  graphql: {
    enabled: true,
    path: "/graphql",
    graphiql: "auto",       // development only
    introspection: "auto",  // disabled in production by default
    limits: {depth: 10, complexity: 1_000, aliases: 50, timeoutMs: 5_000},
    subscriptions: {enabled: false, transports: ["sse"]},
  },
}
```

Schemas come from TypeBox (`defineType`, `@Arg`). The manifest exposes the SDL,
hash, operations and runtime capabilities. See [GraphQL API](/docs/graphql).

## Bull/BullMQ job queues

Queues are opt-in. Without `bull.enabled`, no Redis client, worker or connection
is created. Without `connection`, the memory backend is used for development and
tests.

```ts
export default {
  bull: {
    enabled: true,
    connection: {urlEnv: "REDIS_URL"},
    prefix: "raiton:jobs",
    defaultJobOptions: {attempts: 3, backoff: {type: "exponential", delay: 1_000}},
    queues: {
      emails: {concurrency: 5, rateLimit: {max: 100, duration: 60_000}},
      reports: {concurrency: 1, timeoutMs: 30_000},
    },
    health: {enabled: true},
    board: {enabled: false, path: "/queues", strategy: "jwt", roles: ["admin"]},
    shutdownTimeoutMs: 10_000,
  },
}
```

BullMQ and Redis remain optional dependencies. See
[Bull/BullMQ job queues](/docs/queues).

## CQRS

CQRS is opt-in and does not replace `EventBus`: a command has exactly one
handler, an event is broadcast to zero or more subscribers.

```ts
export default {
  cqrs: {
    enabled: true,
    maxDepth: 8,
    timeoutMs: 5_000,
    allowCommandDispatchFromQuery: false,
    idempotency: {enabled: true, ttlMs: 60_000},
    events: {enabled: true, outbox: false},
    async: {enabled: false, transport: "inline"},
  },
}
```

See [CQRS](/docs/cqrs).

## Modules

```ts
export default {
  modules: {
    enabled: true,
    strict: false,
    install: ["notifications", "audit"],
    modules: {
      notifications: {
        // Array (exact selection) or object ({ email: true, sms: false }).
        capabilities: ["email", "sms"],
        adapter: "smtp",
        options: { from: "noreply@example.com" },
      },
      audit: true,
    },
  },
}
```

A capability is only enabled by default when `default: true`. A required
dependency is enabled automatically. The manager installs modules in the
topological order of `requires`. See [Modules](/docs/modules).

## AI and agents

```ts
export default {
  ai: {
    enabled: true,
    provider: "openai",
    model: "gpt",
    providers: {
      openai: {
        type: "openai",
        apiKeyEnv: "OPENAI_API_KEY",
        baseUrl: "https://api.openai.com/v1",
        model: "gpt",
        options: { organization: "acme" },
      },
    },
    defaults: { temperature: 0.2, maxTokens: 2_000, timeoutMs: 30_000 },
    usage: { enabled: true, currency: "USD" },
  },
  agents: {
    enabled: true,
    maxSteps: 8,
    timeoutMs: 60_000,
    defaultProvider: "openai",
    defaultModel: "gpt",
    expose: { http: false, mcp: false },
  },
}
```

`ai` configures providers and usage; `agents` bounds runs and selects exposure
surfaces. `ai.store` accepts a runtime `AiUsageStore` (an object, not JSON). See
[Agents and AI](/docs/agents).

## Vault

```ts
export default {
  vault: {
    enabled: true,
    provider: "local",
    masterKeyEnv: "RAITON_VAULT_MASTER_KEY",
    defaultKeyId: "app",
    rotationDays: 90,
    keyPrefix: "vault",
  },
}
```

`local` is reserved for development; its root key must be at least 32
characters. Register a KMS/HSM service in production. See
[Vault](/docs/vault).

## Kits

```ts
export default {
  kits: {
    enabled: true,
    install: ["commerce"],
    kits: {
      commerce: {
        enabled: true,
        capabilities: ["catalog", "checkout"],
      },
    },
  },
}
```

See [Domain kits](/docs/kits).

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
| `REDIS_URL` | `bull.connection.urlEnv` by default |
| `AUTH_JWT_SECRET` | JWT secret when `secretEnv` is omitted |
| `AUTH_SESSION_SECRET` | Session cookie signing secret |

See [Environment variables](/docs/environment), [Runtime debug](/docs/debug),
[Authentication](/docs/authentication), [GraphQL](/docs/graphql),
[Job queues](/docs/queues) and [CQRS](/docs/cqrs).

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
- [Authentication](/docs/authentication)
- [GraphQL API](/docs/graphql)
- [Job queues](/docs/queues)
- [CQRS](/docs/cqrs)
- [ORM and persistence](/docs/orm)
- [Event runtime](/docs/events)
