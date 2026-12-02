---
title: "Catalogue d'exemples"
description: "Quinze projets Raiton autonomes, exécutables et testés : routage, injection, contrats, auth, sockets, événements, scheduler, plugins, MCP, GraphQL, files et CQRS."
section: exemples
order: 1
since: "6.19"
---

Le dépôt [`raiton-examples`](https://github.com/protorians/raiton-examples)
rassemble quinze projets autonomes, exécutables et testés. Chaque exemple
illustre une fonctionnalité du framework dans une application réelle, du
routage jusqu'aux surfaces avancées : MCP, GraphQL, files de jobs et CQRS.

Les exemples ciblent `raiton@6.19.0-beta.39` et Bun `>= 1.4`. Chaque projet a
son propre port, ses tests et son `README.md`, ce qui permet d'en lancer
plusieurs en parallèle.

## Démarrer avec le catalogue

```bash
git clone https://github.com/protorians/raiton-examples.git
cd raiton-examples
bun install
bun run catalog       # liste les exemples disponibles
bun run test          # exécute tous les tests
bun run typecheck     # vérifie le typage de chaque exemple
bun run dev:hello     # http://localhost:5711/api/hello
```

Les tests sont lancés **dans le répertoire de chaque exemple**, car Raiton lit
sa configuration et son `workdir` depuis le répertoire courant.

## Les quinze exemples

| # | Exemple | Fonctionnalités | Port |
| --- | --- | --- | --- |
| 01 | [Hello world](/docs/examples-01-hello-world) | `Application`, `@Controllable`, `@Get`, `@Param`, `@Output`, OpenAPI | 5711 |
| 02 | [Routing](/docs/examples-02-routing) | `@Param`, `@Query`, `@Body`, méthodes HTTP, réponses typées | 5712 |
| 03 | [Dependency injection](/docs/examples-03-dependency-injection) | `@Injectable`, `@Inject`, `LifetimeEnum`, `onMount` / `onUnmount` | 5713 |
| 04 | [Validation & contrats](/docs/examples-04-validation-contracts) | `@Input`, `@Output`, `@Example`, TypeBox, `VALIDATION_ERROR` | 5714 |
| 05 | [Middleware & guards](/docs/examples-05-middleware-guards) | `app.use`, `@Middleware`, `createGuardDecoration`, `context.state` | 5715 |
| 06 | [Auth JWT](/docs/examples-06-auth-jwt) | `@Authenticate`, `@Public`, `@Roles`, `@Scopes`, `@CurrentUser` | 5716 |
| 07 | [Auth module](/docs/examples-07-auth-module) | `@raiton/auth`, `AuthPlugin`, organisations, RBAC, CLI `auth` | 5717 |
| 08 | [WebSockets](/docs/examples-08-websockets) | `@Socket`, `@OnSocketMessage`, `@OnSocketEvent`, `RaitonResponses` | 5718 |
| 09 | [Events](/docs/examples-09-events) | `defineEvent`, `@EventSubscriber`, `@OnEvent`, `EventBus`, idempotence | 5719 |
| 10 | [Scheduler](/docs/examples-10-scheduler) | `@Scheduler`, `@Cron`, `@Every`, `@Timeout`, `@Task`, `SchedulerManager` | 5720 |
| 11 | [Plugins](/docs/examples-11-plugins) | `@Plugin`, `PluginScope`, `definePlugin`, `scope.register` | 5721 |
| 12 | [MCP](/docs/examples-12-mcp) | `@McpServer`, `@McpTool`, `@McpArg`, `@McpResource`, `mcpPlugin` | 5722 |
| 13 | [GraphQL](/docs/examples-13-graphql) | `@Resolver`, `@Query`, `@Mutation`, `@Arg`, TypeBox | 5723 |
| 14 | [Queues](/docs/examples-14-queues) | `@Processor`, `@Process`, `@InjectQueue`, `QueueService` | 5724 |
| 15 | [CQRS](/docs/examples-15-cqrs) | `defineCommand`, `defineQuery`, `@CommandHandler`, `@QueryHandler` | 5725 |

Le catalogue est aussi lisible en machine :

```bash
bun run catalog -- --json
```

## Parcours recommandé

- **Socle HTTP** — `01` à `06` : contrôleurs, paramètres, injection, contrats,
  middleware, guards et authentification JWT.
- **Modules et runtime** — `07` à `12` : module `@raiton/auth`, sockets,
  événements, scheduler, plugins et serveur MCP.
- **Surfaces avancées** — `13` à `15` : GraphQL, files de jobs et CQRS.

## Structure d'un exemple

```text
examples/01-hello-world/
├── example.json              # métadonnées du catalogue
├── package.json              # projet Bun autonome
├── raiton.config.ts          # configuration Raiton (port, préfixe, artefacts)
├── tsconfig.json             # extends ../../tsconfig.base.json
├── source/
│   ├── main.ts               # bootstrapper Raiton
│   └── controllers/          # artifacts découverts par le scanner
├── tests/
│   └── *.test.ts             # tests bun:test
└── README.md                 # objectif, routes et commandes
```

Conventions :

- un exemple = un dossier `examples/NN-sujet` ;
- le port est unique et déclaré dans `example.json` et `raiton.config.ts` ;
- chaque exemple possède des tests automatisés ; la plupart n'ouvrent aucun
  port, les sockets démarrent un serveur éphémère sur un port libre ;
- le README de l'exemple décrit les routes et les concepts illustrés.

## Ajouter un exemple

1. Copier un exemple proche et renommer son `package.json`
   (`@raiton-examples/…`).
2. Choisir un port libre et un préfixe global (`/api` par défaut).
3. Écrire le contrôleur dans `source/controllers/*.controller.ts`.
4. Ajouter le test et les métadonnées `example.json`.
5. Mettre à jour le tableau du catalogue et les scripts racine si nécessaire.
6. Vérifier avec `bun install`, `bun run test` et `bun run typecheck`.

Chaque `tsconfig.json` d'exemple mappe les types Raiton vers `build/types` du
package (`paths`). Ce contournement évite l'incohérence de types entre
`raiton/types` (source) et `raiton/core` (build) dans la version bêta actuelle.
Conservez ces mappings en ajoutant un exemple.

Le scanner Raiton découvre les fichiers par suffixe : `.controller.ts`,
`.service.ts`, `.repository.ts`, `.dto.ts`, `.plugin.ts`, `.socket.ts`,
`.scheduler.ts`, `.event.ts`, `.subscriber.ts`, `.mcp.ts`, etc.

## Notes

- Raiton est en version bêta : les exemples ciblent une version **épinglée**
  pour rester reproductibles. Mettez à jour `raiton` dans chaque
  `package.json` pour tester une nouvelle version.
- L'exemple `07-auth-module` consomme `@raiton/auth` depuis le dépôt voisin
  avec une dépendance `file:` sur la machine de développement. Voir la page de
  l'exemple pour la bascule vers npm.
- Les erreurs suivent le catalogue stable Raiton (`VALIDATION_ERROR`,
  `UNAUTHORIZED`, `FORBIDDEN`, etc.). Voir [Codes d'erreur](/docs/errors).

:::note{title="Dépôt source"}
[github.com/protorians/raiton-examples](https://github.com/protorians/raiton-examples)
— chaque page d'exemple renvoie vers son dossier et son README.
:::
