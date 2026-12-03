---
title: "Manifeste et introspection"
description: "Explorer les routes, le graphe d'injection, les artefacts et la configuration avec le manifeste versionné."
section: fonctionnalites
order: 34
since: "6.9"
---

Raiton produit un **manifeste** versionné qui décrit l'état réel du projet :
routes, artefacts, graphe d'injection, configuration, variables
d'environnement, serveurs MCP, hooks, modules, agents et kits.

```bash
bun raiton inspect --json
```

## Structure

```json
{
  "schemaVersion": "1.0.0",
  "generatedAt": "2026-11-27T10:00:00.000Z",
  "framework": { "name": "raiton", "version": "6.20.0-beta.41" },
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
  },
  "auth": {
    "enabled": true,
    "defaultStrategy": "jwt",
    "strategies": [{ "name": "jwt", "type": "jwt", "enabled": true }],
    "routes": [
      { "method": "GET", "path": "/api/users/me", "strategies": ["jwt"] }
    ],
    "schemes": { "bearerAuth": { "type": "http", "scheme": "bearer" } },
    "env": ["AUTH_JWKS_URL"]
  },
  "graphql": {
    "enabled": true,
    "path": "/graphql",
    "sdl": "type Query { ... }",
    "hash": "…",
    "operations": [
      { "name": "user", "type": "query", "resolver": "UsersResolver", "args": ["id"] }
    ],
    "resolvers": ["UsersResolver"],
    "capabilities": { "sse": true, "websocket": false }
  },
  "queues": {
    "enabled": true,
    "backend": "bullmq",
    "queues": { "emails": { "concurrency": 5 } },
    "processors": [
      { "name": "EmailProcessor", "queue": "emails", "jobs": ["send-welcome"] }
    ],
    "env": ["REDIS_URL"]
  },
  "cqrs": {
    "enabled": true,
    "commands": [
      { "kind": "command", "name": "user.create", "version": 1, "handler": "CreateUserHandler" }
    ],
    "queries": [],
    "versions": { "user.create@1": [1] }
  },
  "hooks": {
    "lifecycle": [
      { "phase": "onRequest", "priority": 0, "order": 0, "name": "audit" }
    ],
    "artifacts": [
      {
        "hook": "WelcomeControllerHook",
        "target": "WelcomeController",
        "method": "greet",
        "phase": "around",
        "priority": 0,
        "exceptionPolicy": "propagate",
        "origin": "scan",
        "file": "source/welcome.controller.hook.ts"
      }
    ],
    "diagnostics": [],
    "capabilities": {
      "lifecycle": ["onRequest", "preParsing", "preHandler", "onSend", "onResponse", "onError"],
      "artifactPhases": ["before", "after", "around", "error"],
      "asyncLocalStorage": true
    }
  },
  "modules": [
    {
      "name": "notifications",
      "status": "installed",
      "version": "0.1.0",
      "description": "Email, SMS and push notifications",
      "capabilities": ["email", "sms"],
      "requires": [],
      "optionalRequires": [],
      "provides": ["notifications:service"]
    }
  ],
  "agents": [
    {
      "name": "support",
      "description": "Answer support questions",
      "model": "gpt",
      "provider": "openai",
      "maxSteps": 8,
      "tools": ["order"],
      "guardrails": ["allow"]
    }
  ],
  "kits": [
    {
      "name": "commerce",
      "version": "0.1.0",
      "description": "Commerce domain kit",
      "requires": ["auth", "notify", "storage", "payments"],
      "resources": 3,
      "compliance": ["PCI-DSS"]
    }
  ]
}
```

Le schéma JSON est publié et validable
(`docs/generated/manifest-schema.json` dans le framework). Le manifeste est mis
en cache et invalidé par le HMR.

Chaque route porte :

| Champ | Rôle |
|---|---|
| `origin` | `scan`, `bridge` ou `package` |
| `package` | Package fournisseur quand l'origine est `bridge` ou `package` |
| `module` | Module ou chemin local qui a exposé l'artefact |
| `inputSchema`, `outputSchema` | Schémas publiés de la route |
| `querySchema`, `paramsSchema`, `headersSchema` | Schémas par emplacement |
| `examples` | Exemples nommés, utilisés par `call` et `verify` |
| `errors` | Codes d'erreur documentés avec leur statut |

Les exemples proviennent de `@Example()` ou sont générés depuis le schéma. Voir
[Contrats](/docs/contracts) et [Debug runtime](/docs/debug).

## Événements

Le manifeste publie le catalogue du [runtime événementiel](/docs/events) :

| Champ | Rôle |
|---|---|
| `events.contracts` | Nom, version, schémas, exemples, origine et fichier |
| `events.subscribers` | Événements, transport, file, concurrence, retries, DLQ, idempotence |
| `events.transports` | Transports enregistrés et capacités |

`raiton events check --baseline raiton.manifest.json` compare ce catalogue pour
détecter les ruptures de schéma. `raiton events asyncapi` produit un document
AsyncAPI 3 à partir des mêmes contrats.

## Authentification, GraphQL, files et CQRS

Le manifeste publie aussi les surfaces opt-in, sans secret :

| Section | Contenu |
|---|---|
| `auth` | Stratégies, routes protégées, rôles, scopes, schemes OpenAPI et variables d'environnement |
| `graphql` | SDL, hash, opérations, resolvers, abonnements et capacités runtime |
| `queues` | Files, processors, jobs, backend (`memory` ou `bullmq`) et variables |
| `cqrs` | Commandes, requêtes, handlers, versions, rôles et scopes |

Chaque section publie aussi les **capacités runtime** de la surface
(`capabilities`), sans secret. Ces sections sont consommées par `raiton auth`,
`raiton graphql`, `raiton queue` et `raiton cqrs`. Voir
[Authentification](/docs/authentication), [GraphQL](/docs/graphql),
[Files de jobs](/docs/queues) et [CQRS](/docs/cqrs).

## Hooks, modules, agents et kits

Le manifeste décrit aussi l'écosystème et l'extensibilité :

| Section | Contenu |
|---|---|
| `hooks` | Hooks de cycle de vie, hooks d'artefacts, diagnostics et capacités (`AsyncLocalStorage`) |
| `modules` | Modules installés, statut, version, capabilities, dépendances et tokens fournis |
| `agents` | Agents, modèle, fournisseur, outils et guardrails |
| `kits` | Kits métier, version, ressources, dépendances et conformité |

Les hooks, modules, agents et kits sont expurgés : aucun argument, résultat,
secret ou matière de clé n'est publié. Ces sections alimentent `raiton hooks`,
`raiton module`, `raiton agent` et `raiton kit`. Voir [Hooks](/docs/hooks),
[Modules](/docs/modules), [Agents et IA](/docs/agents) et [Kits métier](/docs/kits).

## Explorer les routes

```bash
bun raiton routes
bun raiton routes --json
```

## Retrouver l'origine d'une route

```bash
bun raiton why GET /api/users/:id
```

Affiche le fichier, la ligne, le contrôleur, le handler, le décorateur,
l'artefact associé et son origine (`scan`, `bridge` ou `package`, avec le package
et le module fournisseurs le cas échéant).

## Diagnostic

```bash
bun raiton doctor
bun raiton doctor --json
bun raiton doctor --fix
```

`doctor` vérifie :

- runtime et version ;
- configuration et champs invalides ;
- décorateurs et métadonnées ;
- versions des dépendances ;
- ports occupés ;
- variables d'environnement manquantes ;
- diagnostics du [bridge d'artefacts](/docs/artifact-bridge) (`BRIDGE_*`).

Les codes de sortie sont stables :

| Code | Signification |
|---|---|
| `0` | Succès |
| `1` | Erreur d'usage |
| `2` | Prérequis manquant |
| `3` | Conflit de fichiers |
| `4` | Échec de diagnostic |

## Page de développement

En mode `dev`, Raiton expose une page de découverte sur `/__dev` :

- routes montées et fichiers sources ;
- graphe d'injection ;
- artefacts détectés ;
- jobs planifiés ;
- événements HMR récents ;
- état de santé.

Le chemin est configurable :

```ts
export default {
  devPage: {
    enabled: true,
    path: "/__dev",
  },
}
```

## Suggestions de routes

En développement, une requête 404 peut suggérer la route la plus proche. Cette
aide est calculée à partir du manifeste et n'est jamais active en production.

## Cas d'usage

- **CI** : vérifier qu'aucune route n'a disparu.
- **Documentation** : générer un inventaire lisible.
- **Débogage** : comprendre pourquoi une route n'est pas montée.
- **IA** : fournir un contexte structuré aux agents (`llms.txt`, manifeste).

## Voir aussi

- [CLI : inspecter et diagnostiquer](/docs/cli-inspect)
- [OpenAPI](/docs/openapi)
- [Client typé](/docs/client)
- [Artifact bridge](/docs/artifact-bridge)
- [Runtime événementiel](/docs/events)
- [Authentification](/docs/authentication)
- [GraphQL](/docs/graphql)
- [Files de jobs](/docs/queues)
- [CQRS](/docs/cqrs)
