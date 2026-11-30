---
title: "Notes de version 6.13"
description: "Runtime événementiel, MCP HTTP et CLI NDJSON de Raiton 6.13."
section: versions
order: 70
since: "6.0"
---

## 6.13.0-beta.32

**28 novembre 2026** · `v6.13.0-beta.32` · [Comparer sur GitHub](https://github.com/protorians/raiton/compare/v6.12.0-beta.31...v6.13.0-beta.32)

La version 6.13 livre le runtime événementiel, le transport MCP HTTP autonome et
un CLI durci pour l'outillage.

### Runtime événementiel

- Contrats typés `defineEvent()`, abonnés `@EventSubscriber` / `@OnEvent` et
  `EventBus` injectable.
- Transports mémoire et queue, Redis Streams et RabbitMQ topic, consumer groups,
  retries avec backoff, DLQ, idempotence, ordre par clé et outbox.
- Découverte par scan, bridge et HMR, mode worker, manifeste et export AsyncAPI.
- CLI `raiton events` : catalogue, graphe, publication, tail, DLQ, check et
  AsyncAPI.
- Générateurs `event` et `subscriber`, harnais de test, métriques, traces et
  benchmarks.

### MCP HTTP

- `raiton mcp serve <server> --http --port <port> --token <token>` sert un
  serveur MCP autonome en Streamable HTTP.
- Sessions `mcp-session-id`, notifications `202`, versions inconnues `406` et
  flux SSE `GET`.
- La même suite de conformité couvre HTTP et stdio.

### CLI

- `dev`, `build` et `start` émettent des événements NDJSON avec `--json`
  (`spawned`, `starting`, `ready`, `built`, `child-exit`).
- `start --worker` / `--events` sert le runtime sans HTTP ; `build --bootstrap`
  démarre sans compiler.
- Erreurs enrichies (`details`, `hint`), codes de sortie stables et commandes
  déterministes pour l'outillage.
- `new` demande template et runtime en terminal ; `generate` suit `rootDir`.

### Migration depuis 6.12

Aucun changement cassant. Le runtime événementiel est opt-in : sans abonné,
aucun transport n'est connecté. Les scripts qui parsent `--json` doivent
accepter les événements NDJSON des commandes longues.

## 6.12.0-beta.31

**27 novembre 2026** · `v6.12.0-beta.31` · [Comparer sur GitHub](https://github.com/protorians/raiton/compare/v6.11.1-beta.30...v6.12.0-beta.31)

La version 6.12 ajoute l'artifact bridge pour monter les artefacts hors
convention.

### Artifact bridge

- `artifacts.bridge.ts` auto-découvert et classification par métadonnées.
- Packages npm, fichiers locaux hors convention, middleware, hooks et
  délégation de plugins.
- Découverte via `package.json#raiton.artifacts`.
- Origine `scan`/`bridge` dans le manifeste et diagnostics `BRIDGE_*`.
- Rechargement à chaud et compilation Node.js dédiée.

Aucun changement cassant. Sans `artifacts.bridge.ts`, le scan est identique.

## 6.11.0-beta.29

**27 novembre 2026** · `v6.11.0-beta.29` · [Comparer sur GitHub](https://github.com/protorians/raiton/compare/v6.10.0-beta.28...v6.11.0-beta.29)

La version 6.11 ajoute le debug runtime assisté par IA : commandes `call`,
`requests`, `explain` et `verify`, journal borné, MCP de debug et erreurs
enrichies. Surface opt-in, sans changement cassant.

## Historique

| Version | Point clé |
|---|---|
| 6.13 | Runtime événementiel, MCP HTTP et CLI NDJSON |
| 6.12 | Artifact bridge |
| 6.11 | Debug runtime assisté par IA |
| 6.10 | Performance, benchmarks et consolidation |
| 6.9 | Contrats, manifeste, MCP stdio, observabilité, CLI |

Voir [toutes les versions](/docs/versioning).
