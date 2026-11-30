---
title: "Event transports"
description: "Choose and configure memory, queue, Redis Streams, RabbitMQ or a custom transport."
section: fonctionnalites
order: 37
since: "6.13"
---

The `EventTransportInterface` makes transports interchangeable. A declared
capability must actually be supported: the dispatcher rejects an option the
transport cannot guarantee.

```ts
interface EventTransportCapabilities {
  fanout: boolean
  consumerGroups: boolean
  ordering: "none" | "key" | "global"
  delay: boolean
  replay: boolean
  deadLetter: boolean
  maxBatch?: number
}
```

| Transport | Fan-out | Groups | Ordering | Delay | Replay | DLQ |
|---|---|---|---|---|---|---|
| `memory` | yes | no | key | yes | yes (bounded) | yes |
| `queue` | one copy per subscriber | backend | none | backend-dependent | no | backend-dependent |
| `redis-streams` | yes | yes | key | no | yes | yes |
| `rabbitmq` | yes | yes | key | yes (republish) | no | yes |

## Memory

The memory transport is intended for development, tests and a modular monolith.
It is not durable and emits a warning in production.

```ts
import { EventBusManager, MemoryEventTransport } from "raiton/core"

EventBusManager.current.registerTransport(
  "memory",
  new MemoryEventTransport("memory", { maxQueueSize: 1_000 }),
)
```

It is the default transport (`events.defaultTransport: "memory"`).

## Reuse scheduler queues

`QueueEventTransport` reuses `QueueBackendInterface` and the scheduler's
existing backends (memory, Redis, RabbitMQ).

```ts
import { EventBusManager, QueueEventTransport } from "raiton/core"
import { MemoryQueueBackend } from "raiton/core/scheduler"

EventBusManager.current.registerTransport(
  "queue",
  new QueueEventTransport("queue", new MemoryQueueBackend()),
)
```

One queue per subscriber, one envelope copy per subscriber, `ack`/`nack`
delegated to the backend. This is the progressive migration path from `@Task`.

## Redis Streams

```ts
export default {
  events: {
    defaultTransport: "redis",
    transports: {
      redis: {
        type: "redis-streams",
        urlEnv: "RAITON_REDIS_URL",
        prefix: "raiton:events:",
        streamMaxLength: 100_000,
      },
    },
  },
}
```

Topology:

- one stream per event (`raiton:events:<name>`);
- one consumer group per subscriber;
- `XADD` on publish, `XREADGROUP` with `COUNT`/`BLOCK`;
- `XACK` after success, `XAUTOCLAIM` to recover pending messages after a crash;
- `XPENDING`/`XLEN` for lag;
- application DLQ per subscriber (`events.dlq`).

The `redis` package is imported lazily: it stays optional.

```bash
bun add redis
```

`RAITON_EVENTS_CLAIM_IDLE_MS` adjusts how long a pending message waits before
being reclaimed.

## RabbitMQ

```ts
export default {
  events: {
    defaultTransport: "rabbitmq",
    transports: {
      rabbitmq: {
        type: "rabbitmq",
        urlEnv: "RAITON_AMQP_URL",
        exchange: "raiton.events",
      },
    },
  },
}
```

Topology: durable topic exchange `raiton.events`, routing key = event name, one
durable queue per subscriber, pattern bindings, DLX `raiton.events.dlx`,
per-consumer `prefetch` and manual `ack`/`nack`. The `amqplib` package is
imported lazily.

```bash
bun add amqplib
```

## Custom transport

```ts
import type { EventTransportInterface } from "raiton/types"

export class KafkaEventTransport implements EventTransportInterface {
  readonly name = "kafka"
  readonly capabilities = {
    fanout: true,
    consumerGroups: true,
    ordering: "key" as const,
    delay: false,
    replay: true,
    deadLetter: true,
  }

  // connect, disconnect, publish, subscribe, ack, nack, stats…
}

EventBusManager.current.registerTransport("kafka", new KafkaEventTransport())
```

A subscriber selects its transport with `@EventSubscriber({ transport: "kafka" })`,
otherwise `events.defaultTransport` applies.

| Error | Cause |
|---|---|
| `EVENT_TRANSPORT_UNKNOWN` | Transport not registered |
| `EVENT_TRANSPORT_CAPABILITY` | Capability not supported |
| `EVENT_ORDERING_UNSUPPORTED` | Ordering requested but not guaranteed |

## Conformance

Every transport must:

- accept a valid envelope;
- honor `ack`/`nack` and redeliver unacknowledged messages per its policy;
- expose `connected` in `stats()`;
- never lose an acknowledged message or run one twice;
- respect its declared capabilities;
- close its resources;
- never log sensitive payloads.

## See also

- [Event runtime](/docs/events)
- [Reliability](/docs/events-reliability)
- [Scheduler](/docs/scheduler)
- [Configuration](/docs/configuration)
