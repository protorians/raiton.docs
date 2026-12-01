---
title: "CQRS"
description: "Separate commands and queries with TypeBox contracts, one handler per contract, a middleware pipeline, idempotency and asynchronous receipts."
section: fonctionnalites
order: 43
since: "6.17"
---

CQRS is **opt-in** and does not replace the [event runtime](/docs/events). A
**command** is an imperative operation with exactly one handler. A **query** is
a read with exactly one handler. An **event** remains a broadcast to zero or
more subscribers.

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

| Option | Default | Role |
|---|---|---|
| `cqrs.enabled` | `false` | Installs the pipeline and enables the buses |
| `cqrs.maxDepth` | `8` | Maximum nested dispatch depth |
| `cqrs.timeoutMs` | `0` | Execution timeout (`0` disables) |
| `cqrs.allowCommandDispatchFromQuery` | `false` | Allows a query to dispatch a command |
| `cqrs.idempotency.enabled` | `false` | Enables the idempotency store |
| `cqrs.idempotency.ttlMs` | — | Key retention duration |
| `cqrs.idempotency.token` | — | DI token of the idempotency store |
| `cqrs.events.enabled` | `true` | Allows domain event publication |
| `cqrs.events.outbox` | `false` | Writes events to an outbox |
| `cqrs.async.enabled` | `false` | Enables asynchronous receipts |
| `cqrs.async.transport` | `inline` | Asynchronous execution transport |
| `cqrs.async.queue` | — | Target queue for the async transport |

## Declare contracts

```ts
import { defineCommand, defineQuery, t } from "raiton/contracts"

export const CreateUser = defineCommand({
  name: "user.create",
  version: 1,
  description: "Create a user",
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

The payload is validated before the handler. The contract key is
`<name>@<version>`; versions of the same contract are published in the manifest.

## Declare handlers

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

| Decorator | Target | Role |
|---|---|---|
| `@CommandHandler(contract, options?)` | Class | Single command handler |
| `@QueryHandler(contract, options?)` | Class | Single query handler |

Options accept `method` (method name, `handle` by default), `version`,
`idempotent`, `roles`, `scopes` and `allowCommandDispatch`.

A duplicate handler is rejected with `DUPLICATE_COMMAND_HANDLER` /
`DUPLICATE_QUERY_HANDLER`; a missing handler produces
`COMMAND_HANDLER_NOT_FOUND` / `QUERY_HANDLER_NOT_FOUND`. The
`*.command-handler.ts` and `*.query-handler.ts` files are discovered by the scan.

## Use the buses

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

`CommandBus` and `QueryBus` are also exported as `commandBus` and `queryBus`
instances by `raiton/core`. `execute()` accepts a contract and its payload, or a
prebuilt message and its options.

Correlation metadata (`correlationId`, `causationId`, `idempotencyKey`,
`principal`) is propagated to the handler context.

## Cross-cutting pipeline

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

The authorization middleware reads the principal from
[authentication](/docs/authentication) and enforces the handler's `roles` /
`scopes`. By default, a query handler cannot dispatch a command; enable
`cqrs.allowCommandDispatchFromQuery` or pass `allowCommandFromQuery` to the
execution to allow it explicitly.

## Asynchronous execution

```ts
import { executeCqrsAsync, getCqrsAsyncResult } from "raiton/core"

const receipt = await executeCqrsAsync(commandBus, CreateUser.create(input))
// { id, kind, name, version, status: "queued", transport: "inline", createdAt }

const result = await getCqrsAsyncResult(receipt.id)
// status: "queued" | "running" | "completed" | "failed" | "unavailable"
```

The inline transport is always available. A Bull transport is explicitly
reported as `unavailable` rather than losing the message.

## Domain events

Handlers can publish events after the business write, propagating correlation
and causation:

```ts
import { publishDomainEvent } from "raiton/core"
import { UserCreated } from "../events/user-created.event"

await publishDomainEvent(UserCreated, { userId: user.id }, ctx)
```

With `cqrs.events.outbox`, use `enqueueDomainEvent(event, payload, ctx, store)`
with an `OutboxStoreInterface` to keep the handler result and publication
consistent. See [Event reliability](/docs/events-reliability).

## Manifest and CLI

The manifest exposes commands, queries, handlers, versions, roles and scopes:

```bash
bun raiton cqrs list --json
bun raiton cqrs graph --json
bun raiton cqrs check --json
```

`cqrs check` validates handler coverage and duplicates. HMR swaps a handler
atomically and rejects a second registration for the same contract.

## Testing

```ts
import { describe, expect, it } from "bun:test"
import { createCqrsHarness } from "raiton/core"

describe("CreateUserHandler", () => {
  it("creates a user", async () => {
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

The harness uses the real buses, pipeline and contracts, without an HTTP server
or a broker.

## Error codes

| Code | Status |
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

See [Error codes](/docs/errors).

## See also

- [Contracts](/docs/contracts)
- [Event runtime](/docs/events)
- [Authentication](/docs/authentication)
- [Manifest](/docs/manifest)
- [Error codes](/docs/errors)
