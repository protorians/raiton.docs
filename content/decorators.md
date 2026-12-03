---
title: "Décorateurs"
description: "Référence complète des décorateurs Raiton : contrôleurs, routes, paramètres, injection, middlewares, cache, sockets, MCP, événements, scheduler, health checks, hooks, modules, agents, vault, kits et OpenAPI."
section: reference
order: 50
since: "6.0"
---

Tous les décorateurs sont exportés par `raiton/framework`, sauf `@Input` et
`@Output` qui viennent de `raiton/contracts`.

:::note
Cette référence couvre la version 6.20. Certains décorateurs sont plus récents
que d'autres : `@HealthCheck` (6.6), `@Cache` (6.7), `@Scheduler`, `@Cron`,
`@Every`, `@Timeout`, `@Task` (6.8), `@Input`, `@Output` et `@Example` (6.9+),
`@EventSubscriber` et `@OnEvent` (6.13), `@Plugin` (6.16),
`@Authenticate`, `@Resolver`, `@Processor` et `@CommandHandler` (6.17), puis
`@Hookable`, `@HookFor`, `@Before`, `@After`, `@Around`, `@OnError`, `@Module`,
`@Agent`, `@AgentTool`, `@AgentGuardrail`, `@Encrypted` et `@Kit` (6.20).
:::

```ts
import {
  Controllable, Get, Post, Body, Param,
  Injectable, Inject, Middleware, Guard,
  Cache, Socket, OnSocketMessage,
  McpServer, McpTool, McpArg,
  Scheduler, Cron, Every, Task,
  EventSubscriber, OnEvent,
  HealthCheck,
} from "raiton/framework"

import { Input, Output, Example } from "raiton/contracts"
```

## Contrôleurs et routes

| Décorateur | Cible | Rôle |
|---|---|---|
| `@Controllable(prefix)` | Classe | Déclare un contrôleur HTTP |
| `@Get(path?)` | Méthode | Route GET |
| `@Post(path?)` | Méthode | Route POST |
| `@Put(path?)` | Méthode | Route PUT |
| `@Patch(path?)` | Méthode | Route PATCH |
| `@Delete(path?)` | Méthode | Route DELETE |
| `@Options(path?)` | Méthode | Route OPTIONS |
| `@Head(path?)` | Méthode | Route HEAD |
| `@Trace(path?)` | Méthode | Route TRACE |
| `@RouteInteraction(template)` | Méthode | Décrit une interaction lisible |

```ts
@Controllable("/articles")
export class ArticlesController {
  @Get("/:slug")
  @RouteInteraction("[user.name] a lu [article.title]")
  read(@Param("slug") slug: string) {
    return this.articles.find(slug)
  }
}
```

## Paramètres

| Décorateur | Rôle |
|---|---|
| `@Param("id")` | Paramètre d'URL |
| `@Query("page")` | Query string |
| `@Body()` | Corps parsé |
| `@Headers("authorization")` | En-tête |
| `@Cookie("session")` | Cookie |
| `@Req()` | Requête brute |
| `@Reply()` | Réponse brute |
| `@UploadedFile()` | Fichier multipart |

## Injection

| Décorateur | Rôle |
|---|---|
| `@Injectable(lifetime?, name?, scope?)` | Enregistre une classe dans le conteneur |
| `@Inject(token?)` | Injecte dans un paramètre ou une propriété |

```ts
import { LifetimeEnum } from "@protorians/core"

@Injectable(LifetimeEnum.SINGLETON)
export class UsersService {}
```

## Middleware et guards

| Décorateur | Rôle |
|---|---|
| `@Middleware(fn)` | Attache un middleware à une classe ou méthode |
| `@Guard({ name, handler })` | Garde d'accès nommée |
| `@CsrfToken()` | Expose le token CSRF |
| `@CsrfGuard(options?)` | Vérifie le token CSRF |

## Authentification

Importez ces décorateurs depuis `raiton/auth` (ou `raiton/framework`, qui les
réexporte) :

| Décorateur | Cible | Rôle |
|---|---|---|
| `@Authenticate(strategy \| options)` | Classe ou méthode | Exige une ou plusieurs stratégies Passport |
| `@AuthGuard(...)` | Classe ou méthode | Alias de `@Authenticate` |
| `@Public()` | Classe ou méthode | Rend une route publique dans un contrôleur protégé |
| `@Roles(...roles)` | Classe ou méthode | Exige des rôles |
| `@Scopes(...scopes)` | Classe ou méthode | Exige des scopes |
| `@CurrentUser()` | Paramètre | Injecte le principal ou `null` |
| `@AuthStrategy(name, type?, options?)` | Classe | Déclare une stratégie personnalisée |

```ts
import { Controllable, Get } from "raiton/framework"
import { Authenticate, CurrentUser, Public, Roles } from "raiton/auth"

@Controllable("/users")
@Authenticate("jwt")
export class UsersController {
  @Get("/me")
  me(@CurrentUser() user: { id: string }) {
    return user
  }

  @Get("/public")
  @Public()
  publicRoute() {}

  @Get("/admin")
  @Roles("admin")
  admin() {}
}
```

Voir [Authentification Passport](/docs/authentication).

## Cache

| Décorateur | Rôle |
|---|---|
| `@Cache(options?)` | Met en cache la réponse d'une route |

```ts
@Get("/featured")
@Cache({ ttl: 60_000, vary: ["accept-language"] })
featured() {}
```

## Contrats

| Décorateur | Rôle |
|---|---|
| `@Input(schema | { body?, query?, params?, headers? })` | Valide l'entrée |
| `@Output(schema)` | Valide la sortie (dev par défaut) |
| `@Example({ name, … })` | Déclare un exemple invocable (`call`, `verify`) |

```ts
@Post("/")
@Input(t.object({ name: t.string() }))
@Output(User)
@Example({
  name: "create",
  body: { name: "Raiton" },
  expectedStatus: 201,
})
create(@Body() body: { name: string }) {}
```

## GraphQL

Importés depuis `raiton/graphql` :

| Décorateur | Cible | Rôle |
|---|---|---|
| `@Resolver(typeName?)` | Classe | Déclare un resolver singleton |
| `@Query(name, options?)` | Méthode | Opération de lecture |
| `@Mutation(name, options?)` | Méthode | Opération d'écriture |
| `@Subscription(name, options?)` | Méthode | Abonnement `AsyncIterable` |
| `@Arg(name, schema, options?)` | Paramètre ou méthode | Déclare et lie un argument TypeBox |
| `@GqlContext()` | Paramètre | Injecte le contexte GraphQL |
| `@GqlCurrentUser()` | Paramètre | Injecte le principal authentifié |

```ts
import { Arg, Query, Resolver } from "raiton/graphql"
import { t } from "raiton/contracts"

@Resolver("User")
export class UsersResolver {
  @Query("user", { result: User })
  @Arg("id", t.string())
  user(@Arg("id") id: string) {}
}
```

Voir [API GraphQL](/docs/graphql).

## Événements

| Décorateur | Rôle |
|---|---|
| `@EventSubscriber(options?)` | Déclare un abonné singleton injectable |
| `@OnEvent(event, options?)` | Lie une méthode à un contrat ou à un nom d'événement |

```ts
import { EventSubscriber, OnEvent } from "raiton/framework"
import type { EventContextInterface } from "raiton/types"
import { UserCreated, type UserCreatedPayload } from "../events/user-created.event"

@EventSubscriber({
  name: "user-events",
  transport: "memory",
  concurrency: 4,
  retry: { attempts: 3, backoff: "exponential" },
  dlq: true,
  idempotency: true,
})
export class UserEventsSubscriber {
  @OnEvent(UserCreated)
  async created(ctx: EventContextInterface<UserCreatedPayload>) {
    await this.notifications.welcome(ctx.payload.userId)
  }

  @OnEvent("user.deleted", { priority: 10 })
  async deleted(ctx: EventContextInterface<{ userId: string }>) {
    await this.notifications.cleanup(ctx.payload.userId)
  }
}
```

Les options de méthode (`timeout`, `priority`, `filter`, …) surchargent celles de
la classe. Voir [Runtime événementiel](/docs/events) et
[Fiabilité](/docs/events-reliability).

## Sockets

| Décorateur | Rôle |
|---|---|
| `@Socket(namespace?)` | Déclare un contrôleur socket |
| `@OnSocketConnect()` | Connexion |
| `@OnSocketDisconnect()` | Déconnexion |
| `@OnSocketMessage(name?)` | Message |
| `@OnSocketEvent(name)` | Événement nommé |

## MCP

| Décorateur | Rôle |
|---|---|
| `@McpServer(options?)` | Déclare un serveur MCP |
| `@McpTool(options?)` | Expose un outil |
| `@McpPrompt(options?)` | Expose un prompt |
| `@McpResource(options)` | Expose une ressource |
| `@McpResourceTemplate(options)` | Expose un template de ressource |
| `@McpArg(name, description?, metatype?)` | Décrit un argument (alias `@McpArgument`) |

## Plugins

| Décorateur | Cible | Rôle |
|---|---|---|
| `@Plugin(options?)` | Classe | Déclare une classe plugin injectable (`setup(scope)`) |

Le suffixe `.plugin.ts` est découvert par le scan ; le nom du décorateur sert
d'identité unique. Voir [Plugins](/docs/plugins).

## Hooks

| Décorateur | Cible | Rôle |
|---|---|---|
| `@Hookable(options?)` | Classe | Rend les méthodes d'un contrôleur ou service observables |
| `@HookFor(Target, options?)` | Classe | Enregistre une classe de hooks pour une cible |
| `@Before(method, options?)` | Méthode | Exécute avant la méthode cible |
| `@After(method, options?)` | Méthode | Exécute après la méthode cible |
| `@Around(method, options?)` | Méthode | Encadre la méthode, `next()` obligatoire |
| `@OnError(method, options?)` | Méthode | Observe une erreur de la méthode cible |

```ts
@HookFor(WelcomeController, { exceptionPolicy: "propagate" })
export class WelcomeControllerHook {
  @Around("greet")
  async around(ctx, next) {
    const started = performance.now()
    try { await next() } finally { console.log(performance.now() - started) }
  }
}
```

Les hooks d'artefacts sont strictement observationnels. Voir [Hooks](/docs/hooks).

## Modules

| Décorateur | Cible | Rôle |
|---|---|---|
| `@Module(options)` | Classe | Déclare un module à capabilities (`setup`, `teardown`, `health`) |

`@Module` accepte `name`, `version`, `description`, `requires`,
`optionalRequires`, `provides`, `capabilities`, `defaultConfig` et `adapterName`.
La classe peut implémenter `setup`, `teardown`, `createAdapter` et `health`. Les
fichiers `*.module.ts` sont découverts par le scan. Voir
[Modules](/docs/modules).

## Agents

| Décorateur | Cible | Rôle |
|---|---|---|
| `@Agent(options)` | Classe | Déclare un agent IA |
| `@AgentTool(options)` | Méthode | Expose une méthode comme outil |
| `@AgentGuardrail(options)` | Méthode | Enregistre un guardrail |

`@Agent` accepte `name`, `description`, `instructions`, `model`, `provider`,
`maxSteps` et `metadata`. `@AgentTool` accepte `name`, `description`,
`inputSchema`, `outputSchema`, `scopes` et `destructive`. `@AgentGuardrail`
accepte `name`. Les fichiers `*.agent.ts` sont découverts par le scan. Voir
[Agents et IA](/docs/agents).

## Vault

| Décorateur | Cible | Rôle |
|---|---|---|
| `@Encrypted(options?)` | Propriété | Marque le champ comme chiffré par le vault |

`@Encrypted` accepte `keyId` et `aad`. Utilisez `encryptEntity` /
`decryptEntity` pour appliquer le chiffrement ; le décorateur seul ne modifie
pas la valeur en mémoire. Voir [Vault](/docs/vault).

## Kits

| Décorateur | Cible | Rôle |
|---|---|---|
| `@Kit(options)` | Classe | Déclare un kit métier |

`@Kit` accepte `name`, `version`, `description`, `requires`, `capabilities`,
`resources`, `compliance` et `metadata`. Les fichiers `*.kit.ts` sont découverts
par le scan. Voir [Kits métier](/docs/kits).

## Scheduler

| Décorateur | Rôle |
|---|---|
| `@Scheduler(options?)` | Déclare un scheduler |
| `@Cron(expression, options?)` | Job cron |
| `@Every(interval, options?)` | Job périodique (alias `@Interval`) |
| `@Timeout(delay, options?)` | Job unique différé |
| `@Task(name, options?)` | Tâche nommée |

## Files de jobs

Importés depuis `raiton/queues` :

| Décorateur | Cible | Rôle |
|---|---|---|
| `@Processor(queue?, options?)` | Classe | Déclare un processor de file |
| `@Queue(queue?, options?)` | Classe | Alias de `@Processor` |
| `@Process(name, options?)` | Méthode | Lie une méthode à un nom de job |
| `@OnWorkerEvent(event)` | Méthode | Écoute le cycle de vie du worker |
| `@InjectQueue(name)` | Paramètre ou propriété | Injecte un `QueueService` |

Voir [Files de jobs Bull/BullMQ](/docs/queues).

## CQRS

Importés depuis `raiton/cqrs` :

| Décorateur | Cible | Rôle |
|---|---|---|
| `@CommandHandler(contract, options?)` | Classe | Handler unique d'une commande |
| `@QueryHandler(contract, options?)` | Classe | Handler unique d'une requête |

Voir [CQRS](/docs/cqrs).

## Health checks

| Décorateur | Rôle |
|---|---|
| `@HealthCheck(options?)` | Qualifie un endpoint de santé |

## OpenAPI

| Décorateur | Rôle |
|---|---|
| `@ApiTags(...tags)` | Tags de contrôleur ou méthode |
| `@ApiOperation(options)` | Résumé, description, operationId |
| `@ApiResponse({ status, description, type, isArray })` | Réponse |
| `@ApiOkResponse(description?, type?, isArray?)` | Raccourci `200` |
| `@ApiCreatedResponse(...)` | Raccourci `201` |
| `@ApiBadRequestResponse(...)` | Raccourci `400` |
| `@ApiUnauthorizedResponse(...)` | Raccourci `401` |
| `@ApiForbiddenResponse(...)` | Raccourci `403` |
| `@ApiNotFoundResponse(...)` | Raccourci `404` |
| `@ApiInternalServerErrorResponse(...)` | Raccourci `500` |
| `@ApiParam(name, { in, ... })` | Paramètre |
| `@ApiQuery(name, options)` | Paramètre query |
| `@ApiBody(type, description?, required?)` | Corps |
| `@ApiProperty(options)` | Propriété de DTO |
| `@ApiSecurity(...schemes)` | Exigences de sécurité |

## Ordre des décorateurs

Les décorateurs TypeScript s'appliquent de bas en haut. Pour une route, placez
le décorateur HTTP en premier (le plus haut) et les métadonnées ensuite :

```ts
@Get("/:id")
@Cache({ ttl: 30_000 })
@Guard({ name: "read", handler: canRead })
@ApiOperation({ summary: "Lire un article" })
read() {}
```

## Voir aussi

- [API core](/docs/core-api)
- [Contrats](/docs/contracts)
- [MCP](/docs/mcp)
- [Authentification](/docs/authentication)
- [GraphQL](/docs/graphql)
- [Files de jobs](/docs/queues)
- [CQRS](/docs/cqrs)
