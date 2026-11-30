---
title: "Configuration"
description: "Référence de raiton.config.ts : chargement, validation, options globales, observabilité, debug, events, artefacts, validation, shutdown, MCP et page de développement."
section: reference
order: 52
since: "6.0"
---

`raiton.config.ts` décrit le projet. Il est chargé avant l'ouverture du port et
validé champ par champ.

## Ordre de chargement

```text
raiton.config.ts → .mts → .cts → .js → .mjs → .cjs → .json
```

Le premier fichier trouvé est utilisé. Une erreur de syntaxe dans un fichier
JavaScript ou JSON bloque le démarrage ; un échec d'import TypeScript sur Node
passe au format suivant.

## Exemple complet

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
    enabled: true, // false par défaut en production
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

## Champs

| Champ | Type | Défaut | Description |
|---|---|---|---|
| `rootDir` | `string` | `"."` | Racine des sources |
| `version` | `string` | `"0.0.1"` | Version exposée par l'application |
| `port` | `number` | `5712` | Port d'écoute |
| `hostname` | `string` | `localhost` | Interface d'écoute |
| `protocole` | `"http" \| "https"` | `http` | Protocole |
| `pathname` | `string` | `/` | Chemin racine |
| `prefix` | `string` | — | Préfixe des routes |
| `develop` | `boolean` | `false` | Mode développement |
| `verbose` | `boolean` | `false` | Logs détaillés |
| `artifacts.types` | `string[]` | liste intégrée | Types d'artefacts |
| `artifacts.bridge` | `string \| false` | `artifacts.bridge.ts` | Bridge d'artefacts, `false` le désactive |
| `artifacts.packages` | `boolean` | `true` | Découvre les packages auto-descriptifs |
| `artifacts.packageAllowlist` | `string[]` | — | Restreint la découverte à ces packages |
| `debug` | objet | `{ enabled: false }` | Debug runtime assisté par IA |
| `events.enabled` | `boolean` | `true` | Active le runtime événementiel |
| `events.defaultTransport` | `string` | `memory` | Transport par défaut |
| `events.retry` | objet | backoff exponentiel | Politique de retry |
| `events.dlq` | objet | `{ enabled: true }` | File de messages morts |
| `events.idempotency` | objet | `{ enabled: false }` | Store d'idempotence |
| `events.outbox` | objet | `{ enabled: false }` | Relais outbox |
| `events.transports` | objet | — | Transports mémoire, queue, Redis, RabbitMQ |
| `events.shutdown.drainTimeoutMs` | `number` | `15_000` | Drain des handlers en vol |
| `https` | objet | — | Configuration TLS |
| `observability` | objet | `{ mode: "off" }` | Observabilité |
| `validation` | objet | `{ responses: "auto" }` | Validation de sortie |
| `shutdown` | objet | `{ timeoutMs: 10_000 }` | Arrêt gracieux |
| `devPage` | objet | `{ enabled: true, path: "/__dev" }` | Page de dev |
| `mcp` | objet | `{ exposeDestructive: false }` | Sécurité MCP |
| `docs` | objet | — | Génération de documentation |

## Validation

La configuration est validée **avant** l'ouverture du port. Une valeur invalide
produit des erreurs par champ :

```json
{
  "field": "port",
  "message": "port must be an integer between 1 and 65535",
  "expected": "integer(1..65535)",
  "received": "string"
}
```

Le schéma JSON publié est disponible via :

```bash
bun raiton inspect --config-schema
```

## Variables d'environnement

Certaines options sont surchargées par l'environnement :

| Variable | Option |
|---|---|
| `PORT` | Port applicatif (si vous l'utilisez) |
| `RAITON_OBSERVABILITY` | `observability.mode` |
| `RAITON_METRICS_PATH` | `observability.metricsPath` |
| `RAITON_OTEL_ENDPOINT` | `observability.otelEndpoint` |
| `RAITON_REQUEST_ID_HEADER` | `observability.requestIdHeader` |
| `RAITON_SHUTDOWN_TIMEOUT_MS` | `shutdown.timeoutMs` |
| `RAITON_ACCESS_LOG` | Journal d'accès (`1`) |
| `RAITON_DEBUG` | `debug.enabled` |
| `RAITON_DEBUG_JOURNAL` | `debug.journal.enabled` |
| `RAITON_DEBUG_MCP` | `debug.mcp.enabled` |
| `RAITON_DEBUG_TOKEN` | Jeton des surfaces de debug |
| `RAITON_EVENTS_ENABLED` | `events.enabled` |
| `RAITON_EVENTS_TRANSPORT` | `events.defaultTransport` |
| `RAITON_EVENTS_CONCURRENCY` | `events.defaultConcurrency` |
| `RAITON_EVENTS_PAYLOAD_LIMIT` | `events.payloadLimitBytes` |
| `RAITON_EVENTS_DLQ` | `events.dlq.enabled` |

Voir [Variables d'environnement](/docs/environment) et
[Debug runtime](/docs/debug).

## defineConfigSync

Pour un typage et une validation à la définition :

```ts
import { defineConfigSync } from "raiton/core"

export default defineConfigSync({
  rootDir: "./source",
  port: 5711,
})
```

## Erreurs fréquentes

| Erreur | Cause |
|---|---|
| `rootDir must be a non-empty string` | `rootDir: ""` |
| `port must be an integer` | Port en chaîne |
| `protocole must be 'http' or 'https'` | Faute de frappe |
| `observability.mode must be …` | Mode inconnu |
| `devPage.path must be an absolute path` | Chemin sans `/` |
| `debug.http.basePath must start with /` | Chemin de debug relatif |

## Voir aussi

- [Installation](/docs/installation)
- [Application](/docs/application)
- [Observabilité](/docs/observability)
- [Debug runtime](/docs/debug)
- [Artifact bridge](/docs/artifact-bridge)
- [Runtime événementiel](/docs/events)
