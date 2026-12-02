---
title: "15 · CQRS"
description: "Commandes, requêtes, handlers uniques, validation, idempotence, reçus asynchrones et routes HTTP."
section: exemples
order: 25
since: "6.19"
---

Commandes, requêtes, handlers uniques, validation, idempotence, reçus
asynchrones et routes HTTP. Le contrôleur ne touche jamais le domaine : il passe
par `CommandBus` et `QueryBus`.

:::note{title="Exemple source"}
[`15-cqrs`](https://github.com/protorians/raiton-examples/tree/main/examples/15-cqrs)
· port **5725** · préfixe `/api`
:::

## Lancer

```bash
bun run dev:cqrs
```

## Contrats

| Contrat | Type | Payload | Résultat |
| --- | --- | --- | --- |
| `tickets.create` | commande | `{title, priority?}` | `Ticket` |
| `tickets.assign` | commande | `{id, assignee}` | `Ticket` |
| `tickets.close` | commande | `{id}` | `Ticket` |
| `tickets.get` | requête | `{id}` | `Ticket` |
| `tickets.list` | requête | `{status?}` | `Ticket[]` |

```ts
export const CreateTicket = defineCommand({
  name: "tickets.create",
  version: 1,
  description: "Crée un ticket",
  payload: createTicketPayload,
  result: ticketSchema,
})

export const ListTickets = defineQuery({
  name: "tickets.list",
  version: 1,
  description: "Liste les tickets, avec filtre de statut",
  payload: listTicketsPayload,
  result: t.array(ticketSchema),
})
```

Les schémas TypeBox valident le payload **avant** le handler. Une entrée
invalide produit `COMMAND_VALIDATION_ERROR` ou `QUERY_VALIDATION_ERROR` (400).

## Handlers

| Handler | Contrat | Rôle |
| --- | --- | --- |
| `CreateTicketHandler` | `tickets.create` | Crée le ticket |
| `AssignTicketHandler` | `tickets.assign` | Assigne le ticket (`idempotent: true`) |
| `CloseTicketHandler` | `tickets.close` | Ferme le ticket |
| `GetTicketHandler` | `tickets.get` | Lit un ticket |
| `ListTicketsHandler` | `tickets.list` | Liste avec filtre de statut |

Les fichiers `*.command-handler.ts` et `*.query-handler.ts` sont découverts par
le scanner. Chaque contrat a **exactement un** handler ; un doublon est refusé
avec `DUPLICATE_COMMAND_HANDLER` / `DUPLICATE_QUERY_HANDLER`.

## Routes

| Méthode | Chemin | Bus |
| --- | --- | --- |
| `POST` | `/api/tickets` | `CommandBus` → `tickets.create` |
| `GET` | `/api/tickets` | `QueryBus` → `tickets.list` |
| `GET` | `/api/tickets/:id` | `QueryBus` → `tickets.get` |
| `POST` | `/api/tickets/:id/assign` | `CommandBus` → `tickets.assign` |
| `POST` | `/api/tickets/:id/close` | `CommandBus` → `tickets.close` |
| `POST` | `/api/ticket-jobs` | Commande asynchrone (reçu `202`) |
| `GET` | `/api/ticket-jobs/:id` | Reçu `queued` / `running` / `completed` / `failed` |

```bash
curl -X POST http://localhost:5725/api/tickets \
  -H 'content-type: application/json' \
  -d '{"title":"Écran cassé","priority":"high"}'

ID="…"   # id renvoyé

curl -X POST http://localhost:5725/api/tickets/$ID/assign \
  -H 'content-type: application/json' \
  -d '{"assignee":"Ada"}'

curl 'http://localhost:5725/api/tickets?status=assigned'
curl -X POST http://localhost:5725/api/tickets/$ID/close

# Exécution asynchrone : reçu immédiat, résultat consultable
curl -X POST http://localhost:5725/api/ticket-jobs \
  -H 'content-type: application/json' \
  -d '{"title":"Job ticket"}'
```

## Contrôleur

```ts
@Controllable("/tickets")
export class TicketsController {
  @Post("/")
  async create(@Body() input: Partial<CreateTicketPayload> = {}) {
    const ticket = await translate(() =>
      CommandBus.current.execute<Ticket>(CreateTicket, {
        title: String(input.title ?? ""),
      }),
    )
    return { statusCode: HttpStatus.CREATED, data: ticket }
  }

  @Get("/")
  async list(@Query("status") status?: Ticket["status"]) {
    const tickets = await translate(() =>
      QueryBus.current.execute<Ticket[]>(ListTickets, status ? { status } : {}),
    )
    return { tickets }
  }
}
```

## Pipeline et idempotence

`Application` installe les middlewares par défaut quand `cqrs.enabled` est vrai :
logging, métriques et autorisation (`roles` / `scopes` des handlers).

`source/tickets/cqrs.setup.ts` ajoute l'idempotence applicative :

```ts
CommandBus.current.pipeline.use(
  idempotencyMiddleware(new MemoryIdempotencyStore(), 60_000),
)
```

Un appel avec la même `idempotencyKey` est refusé avec
`CQRS_IDEMPOTENCY_CONFLICT` au lieu de rejouer l'effet de bord. En production,
remplacez le store mémoire par Redis ou SQL.

## Async

`executeCqrsAsync(bus, message)` renvoie un reçu (`queued`) puis exécute le
handler dans un microtask. `getCqrsAsyncResult(id)` expose l'état final. HTTP
`POST /ticket-jobs` répond `202` sans attendre le handler.

## Configuration

```ts
cqrs: {
  enabled: true,
  maxDepth: 8,
  timeoutMs: 5_000,
  idempotency: { enabled: true, ttlMs: 60_000 },
  events: { enabled: false, outbox: false },
  async: { enabled: true, transport: "inline" },
}
```

## CLI

```bash
bun raiton cqrs list
bun raiton cqrs graph
bun raiton cqrs check
```

## Tests

```bash
bun run test
```

Les tests utilisent `createCqrsHarness` et les bus réels : enregistrement unique
des contrats, création/assignation/lecture/fermeture, validation avant handler,
idempotence, reçu asynchrone, routes HTTP et erreurs stables.

## Voir aussi

- [CQRS](/docs/cqrs)
- [Tests](/docs/testing)
