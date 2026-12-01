---
title: "Event runtime"
description: "Decouple modules with typed event contracts, injectable subscribers and memory, Redis Streams or RabbitMQ transports."
section: fonctionnalites
order: 36
since: "6.13"
---

Raiton ships an **opt-in** event runtime to decouple modules, distribute events
across processes and make processing reliable. It is separate from the
[scheduler](/docs/scheduler): the scheduler handles time (cron, delays, jobs),
the event runtime handles **business events**. It is also distinct from
[CQRS](/docs/cqrs): an event is broadcast to zero or more subscribers, while a
CQRS command or query has exactly one handler.

- **No broker required**: the memory transport is enough for development,
  tests and a modular monolith.
- **No subscriber, no cost**: no transport is connected and nothing is
  allocated on the hot path.
- **At-least-once**: handlers must be idempotent or use the idempotency store.
  `exactly-once` is not promised.
- **Schema-first**: a TypeBox contract powers runtime validation, TypeScript
  types, the manifest and AsyncAPI.
- **Multi-runtime**: publishing, derivation, idempotency and DLQ are tested on
  Bun, Node.js and Deno.

## Quick start

Declare the contract once:

```ts
// source/events/user-created.event.ts
import { defineEvent, t } from "raiton/contracts"
import type { EventPayload } from "raiton/types"

export const UserCreated = defineEvent({
  name: "user.created",
  version: 1,
  description: "A user was just created",
  payload: t.object({
    userId: t.string().min(1),
    email: t.string().email(),
  }),
})

export type UserCreatedPayload = EventPayload<typeof UserCreated>
```

Declare an injectable subscriber:

```ts
// source/subscribers/user-events.subscriber.ts
import { EventSubscriber, OnEvent } from "raiton/framework"
import type { EventContextInterface } from "raiton/types"
import { UserCreated, type UserCreatedPayload } from "../events/user-created.event"

@EventSubscriber({ name: "user-events" })
export class UserEventsSubscriber {
  @OnEvent(UserCreated)
  async created(ctx: EventContextInterface<UserCreatedPayload>) {
    await sendWelcomeEmail(ctx.payload.email)
  }
}
```

Publish from a service or controller:

```ts
import { EventBus } from "raiton/core"
import { UserCreated } from "../events/user-created.event"

constructor(private readonly events: EventBus) {}

async create(input: CreateUser) {
  const user = await this.users.create(input)
  await this.events.publish(UserCreated, {
    userId: user.id,
    email: user.email,
  })
  return user
}
```

The runtime starts with the application. It only becomes active when a
subscriber is discovered.

## File discovery

The scanner recognizes artifacts by suffix, like the rest of the framework:

| Suffix | Role |
|---|---|
| `*.event.ts`, `*.event-contract.ts` | Event contract |
| `*.subscriber.ts` | Subscriber (DI singleton) |
| `*.consumer.ts`, `*.event-handler.ts` | Subscriber |
| `*.projector.ts` | Projection into a read model |

Files are discovered by the scan, mounted by an
[artifact bridge](/docs/artifact-bridge) and hot reloaded in development. A
subscriber without a handler produces `EVENT_SUBSCRIBER_EMPTY` at startup.

:::note
`*.listener.ts` remains an HTTP lifecycle hook, not an event subscriber.
:::

## Contracts

A contract carries a stable name, a version and a TypeBox schema.

```ts
import { defineEvent, t } from "raiton/contracts"

export const InvoicePaid = defineEvent({
  name: "invoice.paid",
  version: 1,
  description: "An invoice was paid",
  payload: t.object({
    invoiceId: t.string().uuid(),
    amount: t.number().min(0),
    currency: t.literal("EUR"),
  }),
  metadata: t.object({ tenantId: t.optional(t.string()) }),
  examples: [
    {
      name: "default",
      payload: { invoiceId: "…", amount: 120, currency: "EUR" },
    },
  ],
})
```

### Rules

- `name` follows a stable `domain.action` identifier (`user.created`,
  `invoice.paid`). A name is not renamed without a migration.
- `version` is an integer `>= 1`. Multiple versions can coexist
  (`user.created@1`, `user.created@2`).
- The payload is validated **before** publishing and **before** running the
  handler. An invalid payload produces `EVENT_PAYLOAD_INVALID` with the faulty
  paths, without contacting the transport.
- Routing is based on `name` and `version`, never on object identity.

### Contract API

| Member | Role |
|---|---|
| `name`, `version`, `description` | Identity and documentation |
| `schema`, `metadataSchema` | TypeBox schemas |
| `examples` | Examples published in the manifest |
| `validate(payload)` | `{ success, value, issues }` |
| `create(payload, metadata?)` | Builds an envelope without I/O |
| `parse(envelope)` | Validates an envelope and its payload |
| `jsonSchema()` | JSON Schema for OpenAPI, AsyncAPI and the manifest |

### Envelope

```ts
interface EventEnvelope<T> {
  id: string
  name: string
  version: number
  occurredAt: string
  producer: string
  correlationId?: string
  causationId?: string
  traceparent?: string
  headers: Record<string, string | undefined>
  payload: T
}
```

Reserved headers are set by the framework and cannot be spoofed by an
application payload: `correlation-id`, `causation-id`, `traceparent`,
`tenant-id`, `content-type`, `x-raiton-producer` and `x-raiton-schema`.
Application headers must use a prefix (`x-<domain>-…`).

## Subscribers

`@EventSubscriber()` declares a DI singleton that groups handlers. `@OnEvent()`
binds a method to a typed contract or a `name` / `name@version` string.

```ts
import { EventSubscriber, OnEvent } from "raiton/framework"
import type { EventContextInterface } from "raiton/types"
import { OrderPaid, type OrderPaidPayload } from "../events/order-paid.event"

@EventSubscriber({
  name: "billing",
  transport: "memory",
  concurrency: 4,
  retry: { attempts: 3, backoff: "exponential", baseDelayMs: 200 },
  dlq: true,
  idempotency: true,
})
export class BillingSubscriber {
  @OnEvent(OrderPaid)
  async paid(ctx: EventContextInterface<OrderPaidPayload>) {
    await this.invoices.issue(ctx.payload.orderId)
  }

  @OnEvent(OrderPaid, { priority: 10, filter: (e) => e.payload.amount > 0 })
  async audit(ctx: EventContextInterface<OrderPaidPayload>) {
    await this.audit.append(ctx.envelope)
  }
}
```

### Subscriber options

| Option | Default | Role |
|---|---|---|
| `name` | class name | Unique name, collisions reported |
| `transport` | `events.defaultTransport` | Transport used |
| `queue` | `name` | Stable queue |
| `group` | — | Consumer group |
| `concurrency` | `defaultConcurrency` (`1`) | Simultaneous handlers |
| `prefetch` | `10` | Prefetched messages |
| `maxInFlight` | `100` | In-flight ceiling |
| `retry` | global config | Retry policy |
| `timeout` | — | Handler timeout |
| `dlq` | global config | `true`, named target or `false` |
| `idempotency` | global config | `true` or `{ ttlMs, store }` |
| `orderingKey` | — | Key ordering |
| `ack` | `"auto"` | `"auto"` or `"manual"` |
| `broadcast` | `false` | One copy per instance |
| `enabled` | `true` | Active subscription |

Method options override class options. `priority` orders handlers for the same
event and `filter` receives the envelope.

### Handler context

```ts
interface EventContextInterface<T> {
  readonly id: string
  readonly name: string
  readonly version: number
  readonly payload: T
  readonly envelope: EventEnvelope<T>
  readonly headers: Readonly<Record<string, string | undefined>>
  readonly attempt: number
  readonly subscriber: string
  readonly transport: string
  readonly receivedAt: Date
  readonly signal: AbortSignal

  ack(): Promise<void>
  nack(options?: { requeue?: boolean; delayMs?: number; reason?: string; deadLetter?: boolean }): Promise<void>
  extendLease(ttlMs: number): Promise<void>
  publish(event, payload, options?): Promise<PublishReceipt>
  readonly logger: Logger
}
```

With `ack: "auto"` (default), the dispatcher acknowledges after the handler
returns. With `manual`, the handler calls `ctx.ack()` or `ctx.nack()` itself.

## Publishing

```ts
const bus = EventBus.current // injectable facade

await bus.publish(UserCreated, payload)
await bus.publishByName("user.created", payload)
await bus.publishEnvelope(envelope)
await bus.publishMany([
  { event: UserCreated, payload: one },
  { event: UserCreated, payload: two },
])
await bus.publishLater(UserCreated, payload, 5_000)
await bus.publishLocal(UserCreated, payload)
```

| Method | Behavior |
|---|---|
| `publish` | Validates then publishes on the default transport |
| `publishByName` | Publishes from the stable name |
| `publishEnvelope` | Republishes an existing envelope |
| `publishMany` | Batched publication |
| `publishLater` | Delayed publication (memory or RabbitMQ) |
| `publishLocal` | Strictly in-process |

- Publishing without a subscriber is accepted and counted.
- From HTTP, `requestId` becomes the default `correlationId`.
- From a handler, `correlationId` is preserved and `causationId` references the
  parent event.
- `publish(..., { outbox: true })` writes to the configured outbox instead of
  publishing immediately.

## Configuration

All options are optional. The runtime only becomes active when a subscriber
exists.

```ts
// raiton.config.ts
export default {
  rootDir: "./source",
  events: {
    enabled: true,
    defaultTransport: "memory",
    serviceName: "user-service",
    defaultConcurrency: 1,
    prefetch: 10,
    maxInFlight: 100,
    payloadLimitBytes: 1_048_576,
    retry: {
      attempts: 3,
      backoff: "exponential",
      baseDelayMs: 200,
      maxDelayMs: 30_000,
      jitter: true,
    },
    dlq: { enabled: true, suffix: ".dlq" },
    idempotency: { enabled: false, ttlMs: 86_400_000 },
    outbox: { enabled: false, intervalMs: 1_000, batchSize: 100 },
    shutdown: { drainTimeoutMs: 15_000 },
    transports: {
      redis: {
        type: "redis-streams",
        urlEnv: "RAITON_REDIS_URL",
        prefix: "raiton:events:",
      },
      rabbitmq: {
        type: "rabbitmq",
        urlEnv: "RAITON_AMQP_URL",
        exchange: "raiton.events",
      },
    },
  },
}
```

Environment variables: `RAITON_EVENTS_ENABLED`, `RAITON_EVENTS_TRANSPORT`,
`RAITON_EVENTS_CONCURRENCY`, `RAITON_EVENTS_PAYLOAD_LIMIT`,
`RAITON_EVENTS_DLQ`, `RAITON_REDIS_URL` and `RAITON_AMQP_URL`. URLs are never
published in the manifest.

## Worker without HTTP

```bash
raiton start --worker
```

The runtime starts after scan and mount, reports itself ready, listens for
`SIGINT`/`SIGTERM` and shuts down cleanly without an HTTP server. Introspection
(`raiton inspect`, `raiton events list`) does not start any consumer and does
not contact a broker.

## Manifest and AsyncAPI

`raiton inspect --json` publishes three sections:

- `events.contracts` — name, version, schemas, examples, origin and file;
- `events.subscribers` — events, transport, queue, concurrency, retries, DLQ
  and idempotency;
- `events.transports` — registered transports and capabilities.

`raiton events check --baseline <file>` detects schema breaks and
`raiton events asyncapi` generates an AsyncAPI 3 document.

```bash
raiton events asyncapi --out asyncapi.json
```

## Testing without a broker

`raiton/events/testing` provides an in-memory harness:

```ts
import { createEventHarness } from "raiton/events/testing"
import { UserCreated } from "../source/events/user-created.event"
import { UserEventsSubscriber } from "../source/subscribers/user-events.subscriber"

const harness = createEventHarness({
  subscribers: [UserEventsSubscriber],
})

await harness.publish(UserCreated, { userId: "u1", email: "a@b.com" })
await harness.drain()

expect(harness.handled("user.created")).toHaveLength(1)
expect(harness.dlq()).toHaveLength(0)
await harness.stop()
```

See [Testing](/docs/testing) and [Events CLI](/docs/cli-events).

## Related pages

- [Transports](/docs/events-transports) — memory, queue, Redis Streams,
  RabbitMQ and custom transports.
- [Reliability](/docs/events-reliability) — retries, DLQ, idempotency, ordering,
  outbox and graceful shutdown.
- [Contracts](/docs/contracts) — TypeBox schemas and validation.
- [Decorators](/docs/decorators) — `@EventSubscriber` and `@OnEvent`.
- [Events CLI](/docs/cli-events) — inspect, publish and operate.
