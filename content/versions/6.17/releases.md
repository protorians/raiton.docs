---
title: "Notes de version 6.17"
description: "Authentification Passport, GraphQL, files BullMQ et CQRS dans Raiton 6.17."
section: versions
order: 70
since: "6.0"
---

## 6.17.0-beta.36

**1 décembre 2026** · `v6.17.0-beta.36` · [Comparer sur GitHub](https://github.com/protorians/raiton/compare/v6.16.0-beta.35...v6.17.0-beta.36)

La version 6.17 ajoute quatre surfaces opt-in — authentification Passport, API
GraphQL, files Bull/BullMQ et CQRS — avec leurs décorateurs, leur configuration,
leur section de manifeste et leurs commandes CLI.

### Authentification Passport

- Stratégies `jwt`, `bearer`, `local`, `api-key`, `oauth2` et `oidc`, plus les
  stratégies personnalisées `@AuthStrategy`.
- Sessions serveur, cookie signé, rotation, CSRF et store mémoire ou Redis.
- Décorateurs `@Authenticate`, `@AuthGuard`, `@Public`, `@Roles`, `@Scopes`,
  `@CurrentUser`.
- Rôles/scopes, challenges `WWW-Authenticate`, schemes OpenAPI et section
  `auth` du manifeste.
- CLI `raiton auth strategies|routes|check` et harnais `createAuthHarness()`.

### API GraphQL

- Endpoint isolé avec `graphql.enabled`, GraphiQL et introspection en
  développement.
- Schémas TypeBox (`defineType`), resolvers `@Resolver`, `@Query`, `@Mutation`,
  `@Subscription` et `@Arg`.
- Limites de profondeur, complexité, alias, taille, timeout et débit ; mutations
  refusées en `GET`.
- Erreurs GraphQL stables, abonnements SSE et section `graphql` du manifeste.
- CLI `raiton graphql schema|operations|check` et harnais
  `createGraphQLHarness()`.

### Files de jobs Bull/BullMQ

- Files opt-in avec backend mémoire ou BullMQ/Redis.
- Processors `@Processor`, `@Process`, `@OnWorkerEvent` et `@InjectQueue`.
- Retries, backoff, priorité, jobs répétés, déduplication, flux, stalled jobs et
  drain à l'arrêt.
- Santé, tableau de bord protégé et section `queues` du manifeste.
- CLI `raiton queue list|inspect|counts|retry|remove|pause|resume|drain|work` et
  harnais `createQueueHarness()`.

### CQRS

- Contrats `defineCommand()` et `defineQuery()` avec validation TypeBox.
- Handlers uniques `@CommandHandler` / `@QueryHandler`, versions et autorisation.
- Bus `CommandBus` / `QueryBus`, middlewares logging, metrics, authorization,
  idempotence et transaction.
- Exécution asynchrone avec `executeCqrsAsync()` et accusés de réception,
  événements de domaine et outbox.
- CLI `raiton cqrs list|graph|check` et harnais `createCqrsHarness()`.

### Migration depuis 6.16

Aucun changement cassant. Les quatre surfaces sont opt-in : sans
`auth.enabled`, `graphql.enabled`, `bull.enabled` ou `cqrs.enabled`, aucun
middleware, worker, connexion ou route n'est installé.

1. Activez uniquement les surfaces dont vous avez besoin.
2. Pour l'authentification, protégez explicitement les routes avec
   `@Authenticate`, `@Roles` ou `@Scopes` ; `@Public()` expose le reste.
3. Pour BullMQ, installez la dépendance optionnelle et déclarez `REDIS_URL` ;
   sans connexion, le backend mémoire est utilisé.
4. Pour CQRS, gardez `EventBus` pour les événements métier et réservez les
   commandes aux traitements à handler unique.
## Historique

| Version | Point clé |
|---|---|
| 6.17 | Authentification Passport, GraphQL, files BullMQ et CQRS |
| 6.16 | Plugins décorés, debug d'écosystème et déclaration ORM |
| 6.15 | Commandes CLI de projet |
| 6.14 | Kits ORM |
| 6.13 | Runtime événementiel, MCP HTTP et CLI NDJSON |
| 6.12 | Artifact bridge |
| 6.11 | Debug runtime assisté par IA |
| 6.10 | Performance, benchmarks et consolidation |
| 6.9 | Contrats, manifeste, MCP stdio, observabilité, CLI |
| 6.8 | Scheduler et files d'attente |
| 6.7 | Cache HTTP et ETag |
| 6.6 | Health checks, CSRF, artefacts DI |

Voir [toutes les versions](/docs/versioning).
