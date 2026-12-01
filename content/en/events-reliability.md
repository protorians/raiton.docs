---
title: "Event reliability"
description: "Retries, DLQ, idempotency, key ordering, outbox and graceful shutdown for the event runtime."
section: fonctionnalites
order: 38
since: "6.13"
---

The default semantics are **at-least-once**. A handler is considered successful
only after it returns without throwing; the `ack` is then sent. `exactly-once` is
not promised: side effects must be idempotent or protected by the idempotency
store.

## Retries and backoff

```ts
@EventSubscriber({
  name: "user-events",
  retry: {
    attempts: 5,
    backoff: "exponential",
    baseDelayMs: 200,
    maxDelayMs: 30_000,
    jitter: true,
  },
  timeout: 5_000,
})
```

| Backoff | Delay |
|---|---|
| `fixed` | `baseDelayMs` |
| `linear` | `baseDelayMs * attempt` |
| `exponential` | `baseDelayMs * 2^(attempt - 1)` |
| `jitter` | Random delay bounded by the computed delay |

The ceiling is `maxDelayMs`. A timeout produces a traceable failure and follows
the retry path. The handler receives an `AbortSignal` (`ctx.signal`).

## DLQ

```ts
@EventSubscriber({ name: "user-events", dlq: true })
// or a named target
@EventSubscriber({ name: "user-events", dlq: "user-events.dlq" })
```

After attempts are exhausted, the original envelope, error, subscriber,
attempts and timestamp are kept. `dlq: false` explicitly drops the message with
a metric.

```bash
raiton events dlq list
raiton events dlq retry <id> --dry-run
raiton events dlq retry <id>
raiton events dlq purge --subscriber user-events --yes
```

Since 6.19, `dlq purge` asks for confirmation in a terminal; `--yes` is still
required in non-interactive mode.

A replay republishes with a **new event id**: the consumer must remain
idempotent if the side effect already happened.

## Idempotency

```ts
@EventSubscriber({ name: "payments", idempotency: true })
```

The default key is `event.name:event.id:subscriber`. The interface is open to
SQL stores:

```ts
interface IdempotencyStoreInterface {
  begin(key: string, ttlMs: number): Promise<"acquired" | "duplicate" | "in-progress">
  complete(key: string, ttlMs?: number): Promise<void>
  release(key: string): Promise<void>
}
```

`MemoryIdempotencyStore` serves tests and single-process deployments.
`RedisIdempotencyStore` uses `SET NX PX` and the optional `redis` package.

## Key ordering

```ts
@EventSubscriber({
  name: "account-events",
  orderingKey: "tenant-id",
  concurrency: 4,
})
```

`orderingKey` accepts `"event-id"`, `"correlation-id"`, `"tenant-id"`, a custom
header name or a `(envelope) => string` function.

The dispatcher serializes messages sharing a key; concurrency remains available
for other keys. If the transport cannot guarantee ordering and the option is
requested, configuration is rejected with `EVENT_ORDERING_UNSUPPORTED`.

## Backpressure and leases

`concurrency`, `prefetch` and `maxInFlight` are configurable per subscriber and
globally. The transport never exceeds the configured capacity.

For a long handler, `ctx.extendLease(ttlMs)` extends the lease when the transport
supports it; otherwise configure a timeout shorter than the lease.

## Outbox

```ts
EventBusManager.current.registerOutboxStore(new MemoryOutboxStore())

await bus.publish(InvoicePaid, payload, { outbox: true })
```

The relay (`events.outbox.enabled`) claims entries, publishes, then marks them
`sent` or `failed`. A crash between publish and marking can produce a duplicate,
neutralized by consumer idempotency.

The framework provides the interface and a memory store; a SQL/ORM adapter
remains application code, written in the same transaction as the business data.

```ts
interface OutboxStoreInterface {
  enqueue(record: OutboxRecord): Promise<void>
  claim(limit: number): Promise<OutboxRecord[]>
  markSent(id: string): Promise<void>
  markFailed(id: string, error: string): Promise<void>
}
```

The [ORM generator](/docs/orm) produces a transactional service that helps
build this adapter.

## Graceful shutdown

`EventBusManager.stop()` stops new deliveries, closes subscriptions, drains
in-flight handlers up to `events.shutdown.drainTimeoutMs`, then disconnects
transports.

`RaitonThread.stop()` calls this drain before the HTTP drain. In worker mode,
`SIGINT` and `SIGTERM` trigger the same path:

```bash
raiton start --worker
```

## Migrating from `@Task`

1. Extract the payload into a `defineEvent()` contract.
2. Replace `@Task("name", { consume: true })` with `@EventSubscriber()` +
   `@OnEvent(contract)`.
3. Replace `SchedulerManager.current.enqueue("name", payload)` with
   `EventBus.publish(contract, payload)`.
4. Keep `@Scheduler` for cron and delayed tasks.
5. Enable idempotency for every side effect.
6. Enable the DLQ before production.

No automatic migration is performed: both mechanisms coexist.

## See also

- [Event runtime](/docs/events)
- [Transports](/docs/events-transports)
- [Events CLI](/docs/cli-events)
- [Scheduler](/docs/scheduler)
