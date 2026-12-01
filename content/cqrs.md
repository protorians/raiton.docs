---
title: "CQRS"
description: "Séparer commandes et requêtes avec des contrats TypeBox, un handler unique par contrat, un pipeline de middlewares, l'idempotence et des accusés de réception asynchrones."
section: fonctionnalites
order: 43
since: "6.17"
---

CQRS est **opt-in** et ne remplace pas le [runtime événementiel](/docs/events).
Une **commande** est un traitement impératif à exactement un handler. Une
**requête** est une lecture à exactement un handler. Un **événement** reste une
diffusion à zéro ou plusieurs abonnés.

## Configuration

```ts
// raiton.config.ts
export default {
  rootDir: "./source",
  cqrs: {
    enabled: true,
    maxDepth: 8,
    timeoutMs: 5_000,
    allowCommandDispatchFromQuery: false,
    idempotency: { enabled: true, ttlMs: 60_000 },
    events: { enabled: true, outbox: false },
    async: { enabled: false, transport: "inline" },
  },
}
```

| Option | Défaut | Rôle |
|---|---|---|
| `cqrs.enabled` | `false` | Installe le pipeline et active les bus |
| `cqrs.maxDepth` | `8` | Profondeur maximale de dispatch imbriqué |
| `cqrs.timeoutMs` | `0` | Timeout d'exécution (`0` désactive) |
| `cqrs.allowCommandDispatchFromQuery` | `false` | Autorise une requête à dispatcher une commande |
| `cqrs.idempotency.enabled` | `false` | Active le store d'idempotence |
| `cqrs.idempotency.ttlMs` | — | Durée de conservation des clés |
| `cqrs.idempotency.token` | — | Token DI du store d'idempotence |
| `cqrs.events.enabled` | `true` | Autorise la publication d'événements de domaine |
| `cqrs.events.outbox` | `false` | Écrit les événements dans un outbox |
| `cqrs.async.enabled` | `false` | Active les accusés de réception asynchrones |
| `cqrs.async.transport` | `inline` | Transport d'exécution asynchrone |
| `cqrs.async.queue` | — | File cible du transport asynchrone |

## Déclarer les contrats

```ts
import { defineCommand, defineQuery, t } from "raiton/contracts"

export const CreateUser = defineCommand({
  name: "user.create",
  version: 1,
  description: "Créer un utilisateur",
  payload: t.object({
    email: t.string().email(),
    name: t.string().min(2),
  }),
  result: t.object({ id: t.string(), email: t.string() }),
})

export const GetUser = defineQuery({
  name: "user.get",
  version: 1,
  payload: t.object({ id: t.string() }),
})
```

Le payload est validé avant le handler. La clé de contrat est
`<name>@<version>` ; les versions d'un même contrat sont publiées dans le
manifeste.

## Déclarer les handlers

```ts
import { CommandHandler, QueryHandler } from "raiton/cqrs"
import type { CqrsCommand, CqrsContextInterface, CqrsQuery } from "raiton/types"

@CommandHandler(CreateUser, { roles: ["admin"] })
export class CreateUserHandler {
  constructor(private readonly users: UsersRepository) {}

  async handle(
    command: CqrsCommand<{ email: string; name: string }>,
    ctx: CqrsContextInterface,
  ) {
    return this.users.create(command.payload)
  }
}

@QueryHandler(GetUser)
export class GetUserHandler {
  async handle(query: CqrsQuery<{ id: string }>) {
    return this.users.findById(query.payload.id)
  }
}
```

| Décorateur | Cible | Rôle |
|---|---|---|
| `@CommandHandler(contract, options?)` | Classe | Handler unique d'une commande |
| `@QueryHandler(contract, options?)` | Classe | Handler unique d'une requête |

Les options acceptent `method` (nom de la méthode, `handle` par défaut),
`version`, `idempotent`, `roles`, `scopes` et `allowCommandDispatch`.

Un doublon de handler est refusé avec `DUPLICATE_COMMAND_HANDLER` /
`DUPLICATE_QUERY_HANDLER` ; un handler manquant produit
`COMMAND_HANDLER_NOT_FOUND` / `QUERY_HANDLER_NOT_FOUND`. Les fichiers
`*.command-handler.ts` et `*.query-handler.ts` sont découverts par le scan.

## Utiliser les bus

```ts
import { CommandBus, QueryBus } from "raiton/core"

@Controllable("/users")
export class UsersController {
  constructor(
    private readonly commands: CommandBus,
    private readonly queries: QueryBus,
  ) {}

  @Post("/")
  create(@Body() input: { email: string; name: string }) {
    return this.commands.execute(CreateUser, input)
  }

  @Get("/:id")
  get(@Param("id") id: string) {
    return this.queries.execute(GetUser, { id })
  }
}
```

`CommandBus` et `QueryBus` sont aussi exportés comme instances
`commandBus` et `queryBus` par `raiton/core`. `execute()` accepte un contrat et
son payload, ou un message déjà construit et ses options.

Les métadonnées de corrélation (`correlationId`, `causationId`,
`idempotencyKey`, `principal`) sont propagées au contexte du handler.

## Pipeline transverse

```ts
import {
  authorizationMiddleware,
  idempotencyMiddleware,
  loggingMiddleware,
  metricsMiddleware,
  transactionMiddleware,
  MemoryIdempotencyStore,
} from "raiton/cqrs"

const store = new MemoryIdempotencyStore()

commandBus.pipeline.use(loggingMiddleware)
commandBus.pipeline.use(metricsMiddleware)
commandBus.pipeline.use(authorizationMiddleware)
commandBus.pipeline.use(idempotencyMiddleware(store, 60_000))
commandBus.pipeline.use(transactionMiddleware(async () => ({
  id: "uow",
  begin: () => db.begin(),
  commit: () => db.commit(),
  rollback: () => db.rollback(),
})))
```

Le middleware d'autorisation lit le principal issu de
[l'authentification](/docs/authentication) et applique les `roles` / `scopes`
déclarés sur le handler. Par défaut, un handler de requête ne peut pas
dispatcher de commande ; activez `cqrs.allowCommandDispatchFromQuery` ou passez
`allowCommandFromQuery` à l'exécution pour l'autoriser explicitement.

## Exécution asynchrone

```ts
import { executeCqrsAsync, getCqrsAsyncResult } from "raiton/core"

const receipt = await executeCqrsAsync(commandBus, CreateUser.create(input))
// { id, kind, name, version, status: "queued", transport: "inline", createdAt }

const result = await getCqrsAsyncResult(receipt.id)
// status: "queued" | "running" | "completed" | "failed" | "unavailable"
```

Le transport inline est toujours disponible. Un transport Bull est annoncé
`unavailable` explicitement plutôt que de perdre le message.

## Événements de domaine

Les handlers peuvent publier des événements après l'écriture métier, en
propagant corrélation et causation :

```ts
import { publishDomainEvent } from "raiton/core"
import { UserCreated } from "../events/user-created.event"

await publishDomainEvent(UserCreated, { userId: user.id }, ctx)
```

Avec `cqrs.events.outbox`, utilisez `enqueueDomainEvent(event, payload, ctx,
store)` avec un `OutboxStoreInterface` pour garantir la cohérence entre le
résultat du handler et la publication. Voir
[Fiabilité des événements](/docs/events-reliability).

## Manifeste et CLI

Le manifeste expose les commandes, requêtes, handlers, versions, rôles et
scopes :

```bash
bun raiton cqrs list --json
bun raiton cqrs graph --json
bun raiton cqrs check --json
```

`cqrs check` valide la couverture et les doublons de handlers. Le HMR remplace
atomiquement un handler et refuse un second enregistrement pour le même contrat.

## Tester

```ts
import { describe, expect, it } from "bun:test"
import { createCqrsHarness } from "raiton/core"

describe("CreateUserHandler", () => {
  it("crée un utilisateur", async () => {
    const harness = createCqrsHarness({ handlers: [CreateUserHandler] })

    const user = await harness.command(CreateUser, {
      email: "a@b.co",
      name: "Ada",
    })

    expect(user.id).toBeString()
    harness.reset()
  })
})
```

Le harnais utilise les vrais bus, le pipeline et les contrats, sans serveur HTTP
ni broker.

## Codes d'erreur

| Code | Statut |
|---|---|
| `COMMAND_HANDLER_NOT_FOUND` | 500 |
| `DUPLICATE_COMMAND_HANDLER` | 500 |
| `COMMAND_VALIDATION_ERROR` | 400 |
| `QUERY_HANDLER_NOT_FOUND` | 500 |
| `DUPLICATE_QUERY_HANDLER` | 500 |
| `QUERY_VALIDATION_ERROR` | 400 |
| `CQRS_DEPTH_EXCEEDED` | 500 |
| `CQRS_TIMEOUT` | 504 |
| `CQRS_DISPATCH_FORBIDDEN` | 500 |
| `CQRS_IDEMPOTENCY_CONFLICT` | 409 |

Voir [Codes d'erreur](/docs/errors).

## Voir aussi

- [Contrats](/docs/contracts)
- [Runtime événementiel](/docs/events)
- [Authentification](/docs/authentication)
- [Manifeste](/docs/manifest)
- [Codes d'erreur](/docs/errors)
