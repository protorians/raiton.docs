---
title: "Configuration"
description: "Référence de raiton.config.ts : chargement, validation, options globales, ORM, observabilité, debug, events, authentification, GraphQL, files BullMQ, CQRS, modules, IA, vault, kits, artefacts, validation, shutdown, MCP et page de développement."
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

  orm: {
    type: "prisma",
    directory: "source/database",
    token: "prisma",
    connectionStringEnv: "DATABASE_URL",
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
      store: "memory", // "redis" en production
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
| `orm` | `string \| objet` | — | ORM du projet (`prisma`, `drizzle`, `typeorm`, `kysely`, `sequelize`) |
| `debug` | objet | `{ enabled: false }` | Debug runtime assisté par IA |
| `events.enabled` | `boolean` | `true` | Active le runtime événementiel |
| `events.defaultTransport` | `string` | `memory` | Transport par défaut |
| `events.retry` | objet | backoff exponentiel | Politique de retry |
| `events.dlq` | objet | `{ enabled: true }` | File de messages morts |
| `events.idempotency` | objet | `{ enabled: false }` | Store d'idempotence |
| `events.outbox` | objet | `{ enabled: false }` | Relais outbox |
| `events.transports` | objet | — | Transports mémoire, queue, Redis, RabbitMQ |
| `events.shutdown.drainTimeoutMs` | `number` | `15_000` | Drain des handlers en vol |
| `auth` | objet | `{ enabled: false }` | Stratégies Passport, sessions, rôles et scopes |
| `auth.strategies` | objet | `{}` | Stratégies nommées (`jwt`, `bearer`, `api-key`, `local`, `oauth2`, `oidc`) |
| `auth.session` | objet | `{ enabled: false }` | Sessions serveur, cookie signé et CSRF |
| `graphql` | objet | `{ enabled: false }` | Endpoint GraphQL, limites et abonnements |
| `bull` | objet | `{ enabled: false }` | Files Bull/BullMQ, workers, santé et board |
| `cqrs` | objet | `{ enabled: false }` | Bus de commandes et de requêtes |
| `cqrs.idempotency` | objet | `{ enabled: false }` | Store d'idempotence des commandes |
| `cqrs.async` | objet | `{ enabled: false }` | Accusés de réception asynchrones |
| `modules` | objet | `{ enabled: true }` | Noyau de modules à capabilities |
| `modules.install` | `string[]` | — | Liste blanche de modules |
| `modules.modules` | objet | — | Configuration par module (`enabled`, `capabilities`, `options`) |
| `modules.strict` | `boolean` | `false` | Échoue si un module requis manque |
| `ai` | objet | `{ enabled: false }` | Passerelle IA et fournisseurs |
| `ai.model` | `string` | — | Modèle par défaut |
| `ai.providers` | objet | — | `type`, `apiKeyEnv`, `baseUrl`, `model`, `options` par fournisseur |
| `ai.defaults` | objet | — | `temperature`, `maxTokens`, `timeoutMs` |
| `ai.usage` | objet | `{ enabled: true }` | Comptabilise tokens, coût et devise |
| `ai.store` | `AiUsageStore` | — | Store d'usage personnalisé (runtime) |
| `agents` | objet | `{ enabled: true }` | Runtime d'agents et outils |
| `agents.maxSteps` | `number` | `8` | Nombre maximal de tours d'outils |
| `agents.timeoutMs` | `number` | — | Budget de temps déclaré (non appliqué automatiquement) |
| `agents.defaultProvider` | `string` | — | Fournisseur par défaut |
| `agents.defaultModel` | `string` | — | Modèle par défaut |
| `agents.expose` | objet | `{ http: false, mcp: false }` | Surfaces d'exposition |
| `vault` | objet | `{ enabled: false }` | Vault et cycle de vie des clés |
| `vault.provider` | `string` | `local` | Fournisseur de clés |
| `vault.masterKeyEnv` | `string` | `RAITON_VAULT_MASTER_KEY` | Variable de la clé racine |
| `vault.defaultKeyId` | `string` | — | Clé utilisée par défaut |
| `vault.rotationDays` | `number` | — | Fenêtre de rotation attendue |
| `vault.keyPrefix` | `string` | `vault` | Préfixe des clés générées |
| `kits` | objet | `{ enabled: true }` | Kits métier et capabilities |
| `kits.install` | `string[]` | — | Liste blanche de kits |
| `kits.kits` | objet | — | `enabled` et `capabilities` par kit |
| `https` | objet | — | Configuration TLS |
| `observability` | objet | `{ mode: "off" }` | Observabilité |
| `validation` | objet | `{ responses: "auto" }` | Validation de sortie |
| `shutdown` | objet | `{ timeoutMs: 10_000 }` | Arrêt gracieux |
| `devPage` | objet | `{ enabled: true, path: "/__dev" }` | Page de dev |
| `mcp` | objet | `{ exposeDestructive: false }` | Sécurité MCP |
| `docs` | objet | — | Génération de documentation |

## ORM

`orm` déclare le choix de persistance pour que le CLI, le manifeste et les
outils du projet partagent la même valeur :

```ts
export default {
  rootDir: "./source",
  orm: "prisma",
  // ou
  // orm: {
  //   type: "prisma",
  //   directory: "source/database",
  //   token: "prisma",
  //   connectionStringEnv: "DATABASE_URL",
  // },
}
```

`RaitonConfig.getOrm()` renvoie `{ type, directory, token, connectionStringEnv }`
avec les valeurs par défaut (`source/database`, `type`, `DATABASE_URL`). Un ORM
inconnu, un objet sans `type` ou un répertoire absolu/hors projet bloque le
démarrage. Voir [ORM et persistance](/docs/orm).

## Authentification

L'authentification est opt-in. Sans `auth.enabled`, aucune stratégie n'est
chargée, aucune session n'est créée et aucune route n'est protégée
implicitement.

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
      store: "memory", // "redis" en production
      cookie: {name: "raiton.sid", secretEnv: "AUTH_SESSION_SECRET", sameSite: "lax"},
      rotate: true,
      csrf: true,
    },
    roles: {source: "roles", match: "exact"},
    scopes: {source: "scopes", separator: " ", match: "exact"},
  },
}
```

Les secrets sont lus depuis l'environnement (`secretEnv`, `jwksUrlEnv`,
`clientIdEnv`, `clientSecretEnv`). Une stratégie inconnue, non installée ou sans
vérificateur fait échouer le démarrage avec `STRATEGY_INVALID`. Voir
[Authentification Passport](/docs/authentication).

## GraphQL

GraphQL est un plugin isolé : il ne modifie ni le routeur REST ni les contrats.

```ts
export default {
  graphql: {
    enabled: true,
    path: "/graphql",
    graphiql: "auto",       // développement uniquement
    introspection: "auto",  // désactivée en production par défaut
    limits: {depth: 10, complexity: 1_000, aliases: 50, timeoutMs: 5_000},
    subscriptions: {enabled: false, transports: ["sse"]},
  },
}
```

Les schémas viennent de TypeBox (`defineType`, `@Arg`). Le manifeste expose le
SDL, le hash, les opérations et les capacités runtime. Voir
[API GraphQL](/docs/graphql).

## Files de jobs Bull/BullMQ

Les files sont opt-in. Sans `bull.enabled`, aucun client Redis, worker ou
connexion ne sont créés. Sans `connection`, le backend mémoire sert au
développement et aux tests.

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

BullMQ et Redis restent des dépendances optionnelles. Voir
[Files de jobs Bull/BullMQ](/docs/queues).

## CQRS

CQRS est opt-in et ne remplace pas `EventBus` : une commande a exactement un
handler, un événement est diffusé à zéro ou plusieurs abonnés.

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

Voir [CQRS](/docs/cqrs).

## Modules

```ts
export default {
  modules: {
    enabled: true,
    strict: false,
    install: ["notifications", "audit"],
    modules: {
      notifications: {
        // Tableau (sélection exacte) ou objet ({ email: true, sms: false }).
        capabilities: ["email", "sms"],
        adapter: "smtp",
        options: { from: "noreply@example.com" },
      },
      audit: true,
    },
  },
}
```

Une capability n'est active par défaut que si `default: true`. Une dépendance
requise est activée automatiquement. Le manager installe les modules dans l'ordre
topologique de `requires`. Voir [Modules](/docs/modules).

## IA et agents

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

`ai` configure les fournisseurs et l'usage ; `agents` borne les runs et choisit
les surfaces d'exposition. `ai.store` accepte un `AiUsageStore` runtime (objet,
pas JSON). Voir [Agents et IA](/docs/agents).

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

`local` est réservé au développement ; sa clé racine doit faire au moins 32
caractères. Enregistrez un service KMS/HSM en production. Voir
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

Voir [Kits métier](/docs/kits).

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
| `REDIS_URL` | `bull.connection.urlEnv` par défaut |
| `AUTH_JWT_SECRET` | Secret JWT si `secretEnv` est omis |
| `AUTH_SESSION_SECRET` | Secret de signature du cookie de session |

Voir [Variables d'environnement](/docs/environment),
[Debug runtime](/docs/debug), [Authentification](/docs/authentication),
[GraphQL](/docs/graphql), [Files de jobs](/docs/queues) et [CQRS](/docs/cqrs).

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
- [Authentification](/docs/authentication)
- [API GraphQL](/docs/graphql)
- [Files de jobs](/docs/queues)
- [CQRS](/docs/cqrs)
- [ORM et persistance](/docs/orm)
