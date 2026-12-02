---
title: "15 · CQRS"
description: "Commands, queries, single handlers, validation, idempotency, async receipts and HTTP routes."
section: exemples
order: 25
since: "6.19"
---

Commands, queries, single handlers, validation, idempotency, async receipts and
HTTP routes. The controller never touches the domain: it goes through
`CommandBus` and `QueryBus`.

:::note{title="Source example"}
[`15-cqrs`](https://github.com/protorians/raiton-examples/tree/main/examples/15-cqrs)
· port **5725** · prefix `/api`
:::

## Run

```bash
bun run dev:cqrs
```

## Contracts

| Contract | Type | Payload | Result |
| --- | --- | --- | --- |
| `tickets.create` | command | `{title, priority?}` | `Ticket` |
| `tickets.assign` | command | `{id, assignee}` | `Ticket` |
| `tickets.close` | command | `{id}` | `Ticket` |
| `tickets.get` | query | `{id}` | `Ticket` |
| `tickets.list` | query | `{status?}` | `Ticket[]` |

```ts
export const CreateTicket = defineCommand({
  name: "tickets.create",
  version: 1,
  description: "Create a ticket",
  payload: createTicketPayload,
  result: ticketSchema,
})

export const ListTickets = defineQuery({
  name: "tickets.list",
  version: 1,
  description: "List tickets, with an optional status filter",
  payload: listTicketsPayload,
  result: t.array(ticketSchema),
})
```

TypeBox schemas validate the payload **before** the handler. An invalid input
produces `COMMAND_VALIDATION_ERROR` or `QUERY_VALIDATION_ERROR` (400).

## Handlers

| Handler | Contract | Role |
| --- | --- | --- |
| `CreateTicketHandler` | `tickets.create` | Creates the ticket |
| `AssignTicketHandler` | `tickets.assign` | Assigns the ticket (`idempotent: true`) |
| `CloseTicketHandler` | `tickets.close` | Closes the ticket |
| `GetTicketHandler` | `tickets.get` | Reads a ticket |
| `ListTicketsHandler` | `tickets.list` | Lists with a status filter |

`*.command-handler.ts` and `*.query-handler.ts` files are discovered by the
scanner. Each contract has **exactly one** handler; a duplicate is rejected
with `DUPLICATE_COMMAND_HANDLER` / `DUPLICATE_QUERY_HANDLER`.

## Routes

| Method | Path | Bus |
| --- | --- | --- |
| `POST` | `/api/tickets` | `CommandBus` → `tickets.create` |
| `GET` | `/api/tickets` | `QueryBus` → `tickets.list` |
| `GET` | `/api/tickets/:id` | `QueryBus` → `tickets.get` |
| `POST` | `/api/tickets/:id/assign` | `CommandBus` → `tickets.assign` |
| `POST` | `/api/tickets/:id/close` | `CommandBus` → `tickets.close` |
| `POST` | `/api/ticket-jobs` | Async command (`202` receipt) |
| `GET` | `/api/ticket-jobs/:id` | `queued` / `running` / `completed` / `failed` receipt |

```bash
curl -X POST http://localhost:5725/api/tickets \
  -H 'content-type: application/json' \
  -d '{"title":"Broken screen","priority":"high"}'

ID="…"   # returned id

curl -X POST http://localhost:5725/api/tickets/$ID/assign \
  -H 'content-type: application/json' \
  -d '{"assignee":"Ada"}'

curl 'http://localhost:5725/api/tickets?status=assigned'
curl -X POST http://localhost:5725/api/tickets/$ID/close

# Async execution: immediate receipt, queryable result
curl -X POST http://localhost:5725/api/ticket-jobs \
  -H 'content-type: application/json' \
  -d '{"title":"Job ticket"}'
```

## Controller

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

## Pipeline and idempotency

`Application` installs default middleware when `cqrs.enabled` is true: logging,
metrics and authorization (`roles` / `scopes` from handlers).

`source/tickets/cqrs.setup.ts` adds application idempotency:

```ts
CommandBus.current.pipeline.use(
  idempotencyMiddleware(new MemoryIdempotencyStore(), 60_000),
)
```

A call with the same `idempotencyKey` is rejected with
`CQRS_IDEMPOTENCY_CONFLICT` instead of replaying the side effect. In production,
replace the memory store with Redis or SQL.

## Async

`executeCqrsAsync(bus, message)` returns a `queued` receipt then runs the handler
in a microtask. `getCqrsAsyncResult(id)` exposes the final state. HTTP
`POST /ticket-jobs` returns `202` without waiting for the handler.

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

Tests use `createCqrsHarness` and the real buses: single contract registration,
create/assign/read/close, validation before the handler, idempotency, async
receipt, HTTP routes and stable errors.

## See also

- [CQRS](/docs/cqrs)
- [Testing](/docs/testing)
