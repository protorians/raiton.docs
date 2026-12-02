---
title: "09 · Events"
description: "Versioned event contracts, subscribers, a derived event, idempotency and a read projection exposed over HTTP."
section: exemples
order: 19
since: "6.19"
---

Event runtime: versioned contract, validation, subscriber, derived event,
idempotency and a read projection exposed over HTTP.

:::note{title="Source example"}
[`09-events`](https://github.com/protorians/raiton-examples/tree/main/examples/09-events)
· port **5719** · prefix `/api`
:::

## Run

```bash
bun run dev:events
```

The default transport is **memory**: no broker is required. Events are
delivered in-process, which is enough for development, tests and a modular
monolith.

## Event chain

```text
POST /api/users
  └─ UsersService.register()
       ├─ UserProjection.register()            (immediate state)
       └─ EventBus.publish(UserRegistered)
            └─ UserEventsSubscriber.registered()
                 ├─ appends a timeline entry
                 └─ ctx.publish(WelcomeEmailQueued)
                      └─ UserEventsSubscriber.queued()
                           ├─ marks welcomeEmailQueued
                           └─ appends a timeline entry
```

## Routes

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/users` | Validates the body, creates the user and publishes the event |
| `GET` | `/api/users` | Lists the read projection |
| `GET` | `/api/users/:id` | User detail and event timeline |

```bash
curl -X POST http://localhost:5719/api/users \
  -H 'content-type: application/json' \
  -d '{"email":"ada@example.com","name":"Ada Lovelace","plan":"free"}'

curl http://localhost:5719/api/users
```

After a few milliseconds, the detail shows `welcomeEmailQueued: true` and two
timeline entries. The `POST` intentionally **does not await the handler**: that
is the runtime's at-least-once semantics, not a distributed transaction.

## Contract and subscriber

```ts
export const UserRegistered = defineEvent({
  name: "examples.user.registered",
  version: 1,
  payload: t.object({
    userId: t.string({ minLength: 1 }),
    email: t.string({ format: "email" }),
    name: t.string({ minLength: 2, maxLength: 80 }),
    plan: t.union([t.literal("free"), t.literal("pro")]),
  }),
})

@EventSubscriber({ idempotency: true, dlq: true })
export class UserEventsSubscriber {
  @OnEvent(UserRegistered)
  async registered(ctx: EventContextInterface<UserRegisteredPayload>) {
    await ctx.publish(WelcomeEmailQueued, {
      userId: ctx.payload.userId,
      email: ctx.payload.email,
    })
  }
}
```

## Key points

- `defineEvent()`: stable name, version, TypeBox schema, examples and validation
  before publication.
- `UserRegistered.validate()` validates the HTTP body: the event contract stays
  the source of truth.
- `EventBus` is injected into a service; the service ignores the transport.
- `@EventSubscriber()` and `@OnEvent()` are discovered by the scanner
  (`*.event.ts`, `*.subscriber.ts`).
- A derived event published with `ctx.publish()` keeps `correlationId` and sets
  `causationId`.
- `idempotency: true` prevents duplicated side effects; `dlq: true` keeps the
  envelope after retries are exhausted.
- The read projection is rebuilt by subscribers, not hard-coded in the
  controller.

## Configuration

```ts
events: {
  enabled: true,
  defaultTransport: "memory",
  retry: { attempts: 3, backoff: "exponential", baseDelayMs: 200, jitter: true },
  dlq: { enabled: true },
  idempotency: { enabled: true, ttlMs: 86_400_000 },
}
```

The memory transport is **not durable**. In production, use Redis Streams or
RabbitMQ. See [Event transports](/docs/events-transports).

## CLI

```bash
bun raiton events list
bun raiton events inspect examples.user.registered
bun raiton events graph
bun raiton events dlq list
```

## Tests

```bash
bun run test
```

Tests use `createEventHarness` (`raiton/events`) and contact no broker:
validation, the chain with causality, idempotency, HTTP publication and an
invalid body translated into `400 VALIDATION_ERROR`.

## See also

- [Event runtime](/docs/events)
- [Event reliability](/docs/events-reliability)
- [Event transports](/docs/events-transports)
- [raiton events](/docs/cli-events)
