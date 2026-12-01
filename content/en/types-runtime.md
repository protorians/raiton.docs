---
title: "Time and async typings"
description: "Type the Raiton scheduler, job queues and event runtime: tasks, jobs, envelopes, contexts, transports, idempotency and outbox."
section: reference
order: 55
since: "6.8"
---

This page covers the types that describe asynchronous work: scheduled tasks,
job queues and events. They share the same idea: a **unit of work** with a
payload, options and an execution context.

## Scheduler

A task is declared by a decorator (`@Cron`, `@Every`, `@Timeout`, `@Task`) or
scheduled through `SchedulerControlInterface`.

```ts
type TaskTriggerType = "cron" | "interval" | "timeout" | "task"
type TaskStatus = "pending" | "running" | "completed" | "failed" | "cancelled" | "timed-out"
type TaskPriority = "lowest" | "low" | "normal" | "high" | "highest"
type ScheduleInterval = number | string
type TaskRetryDelay = number | ((attempt: number) => number)
```

| Type | Role |
|---|---|
| `TaskOptionsInterface` | Name, queue, timezone, concurrency, retries, timeout, priority, payload |
| `CronOptionsInterface` | Shared options for `@Cron` |
| `IntervalOptionsInterface` | Shared options for `@Every` |
| `TimeoutOptionsInterface` | Shared options for `@Timeout` |
| `TaskDeclarationInterface` | Options of a named task |
| `JobMetaInterface` | Metadata of a scheduled method |
| `SchedulerMetaInterface` | Name, queue, timezone and jobs of a class |
| `SchedulerOptionsInterface` | Scheduler options |
| `SchedulerRegistrationInterface` | A registered scheduler |
| `SchedulerConfigInterface` | Resolved configuration (`timezone`, concurrency, backends) |
| `TaskInvocationInterface` | Invocation (`name`, `payload`, `trigger`, `attempt`, dates) |
| `QueueMessageInterface<T>` | Queue message (`id`, `queue`, `payload`, `receipt`) |
| `QueueDequeueOptionsInterface` | `blockMs` and `count` |
| `ScheduledJobInfoInterface` | Current task state (`nextRun`, `runCount`, …) |
| `QueueBackendInterface` | Scheduler backend (`enqueue`, `dequeue`, `acknowledge`, …) |
| `SchedulerControlInterface` | Runtime control (`enqueue`, `dispatch`, `pause`, `getJobs`) |

The context received by a task:

```ts
interface TaskContextInterface<T = any> {
  id: string
  name: string
  queue?: string
  payload?: T
  data?: any
  trigger: TaskTriggerType
  attempt: number
  scheduledAt: Date
  startedAt: Date
  scheduler: SchedulerControlInterface
}
```

```ts
import { Every } from "raiton/framework"
import type { TaskContextInterface } from "raiton/types"

interface DigestPayload {
  userId: string
}

export class DigestTasks {
  @Every("1h", { name: "digest" })
  async sendDigest(task: TaskContextInterface<DigestPayload>) {
    console.log(task.payload?.userId, task.attempt)
  }
}
```

`SchedulerControlInterface` allows runtime actions:

```ts
interface SchedulerControlInterface {
  enqueue(name: string, payload?: any, options?: Partial<TaskInvocationInterface>): Promise<TaskInvocationInterface>
  dispatch(name: string, payload?: any, options?: Partial<TaskInvocationInterface>): Promise<any>
  trigger(name: string, payload?: any, options?: Partial<TaskInvocationInterface>): Promise<any>
  pause(name: string): void
  resume(name: string): void
  cancel(name: string): boolean
  getJobs(): ScheduledJobInfoInterface[]
  getJob(name: string): ScheduledJobInfoInterface | undefined
  has(name: string): boolean
  start(): Promise<void>
  stop(): Promise<void>
}
```

For a custom backend, implement `QueueBackendInterface`:

```ts
interface QueueBackendInterface {
  readonly name: string
  connect(): Promise<void>
  disconnect(): Promise<void>
  enqueue(queue: string, message: QueueMessageInterface): Promise<string>
  dequeue(queue: string, options?: QueueDequeueOptionsInterface): Promise<QueueMessageInterface[]>
  acknowledge(queue: string, receipt: any): Promise<void>
  reject(queue: string, receipt: any, requeue?: boolean): Promise<void>
  length(queue: string): Promise<number>
  purge(queue: string): Promise<void>
}
```

`QueueMessageInterface<T>` contains `id`, `queue`, `payload`, `attempts`,
`enqueuedAt`, `availableAt` and an opaque `receipt`. `SchedulerConfigInterface`
groups `enabled`, `timezone`, `maxConcurrentJobs`, `defaultQueue` and the
backends.

## Bull/BullMQ job queues

Job queues are distinct from the scheduler: they target long-running,
distributed and observable work.

```ts
type JobStatus =
  | "waiting" | "delayed" | "active" | "completed"
  | "failed" | "paused" | "stalled" | "unknown"

interface JobInterface<TData = any, TResult = any> {
  id: string
  name: string
  queue: string
  data: TData
  status: JobStatus
  progress: number
  attemptsMade: number
  timestamp: number
  processedAt?: number
  finishedAt?: number
  failedReason?: string
  returnValue?: TResult
  opts: JobOptionsInterface
  parent?: { id: string; queue: string }
}
```

| Type | Role |
|---|---|
| `JobOptionsInterface` | `delay`, `attempts`, `backoff`, `priority`, `repeat`, `jobId`, `deduplicationId`, parent/children flows |
| `QueueRetryBackoffInterface` | `fixed`, `linear` or `exponential` with `delay` |
| `QueueConfigInterface` | Concurrency, rate limit, attempts, lock, stalled, max payload, timeout |
| `QueuesConfigInterface` | `bull` block of `raiton.config.ts` |
| `ProcessMetadataInterface` | Options of a `@Process` method |
| `ProcessorMetadataInterface` | Queue, processes and events of a `@Processor` |
| `ProcessorRegistrationInterface` | Processor discovered by the scan |
| `QueueCountsInterface` | `waiting`, `delayed`, `active`, `completed`, `failed`, `paused`, `stalled` |
| `WorkerEventName` | `completed`, `failed`, `active`, `stalled`, `error`, `drained`, `progress` |
| `WorkerOptionsInterface` | Concurrency, lock, timeout, rate limit, stalled |
| `QueueProcessorOptionsInterface` | Processor options |
| `QueueProcessorMetadataOptionsInterface` | `@Processor` metadata options |
| `QueueEventPayloadInterface` | Queue event payload |
| `QueueMetricsInterface` | Global and per-queue counters |
| `JobQueueBackendInterface` | Job backend (claim, complete, fail, stalled, list) |
| `QueueHarnessInterface` | Test harness |
| `QueueSchemaInterface` | Job name and TypeBox schema |

The service exposed by `@InjectQueue()`:

```ts
interface QueueServiceInterface<TData = any> {
  readonly name: string
  add(name: string, data: TData, options?: JobOptionsInterface): Promise<JobInterface<TData>>
  addBulk(jobs: Array<{ name: string; data: TData; options?: JobOptionsInterface }>): Promise<Array<JobInterface<TData>>>
  getJob(id: string): Promise<JobInterface<TData> | undefined>
  counts(): Promise<QueueCountsInterface>
  remove(id: string): Promise<boolean>
  retry(id: string): Promise<boolean>
  pause(): Promise<void>
  resume(): Promise<void>
  drain(): Promise<void>
  isEmpty(): Promise<boolean>
}
```

```ts
import type { JobInterface, QueueServiceInterface } from "raiton/types"

interface EmailJob {
  to: string
  template: string
}

export class EmailProcessor {
  constructor(private readonly emails: QueueServiceInterface<EmailJob>) {}

  async handle(job: JobInterface<EmailJob>) {
    await send(job.data.to, job.data.template)
    job.progress = 100
  }
}
```

A custom backend implements `JobQueueBackendInterface`, which adds the claim,
completion, failure and stalled operations required by the worker to
`QueueServiceInterface`.

## Events

An event is a **typed contract** created by `defineEvent()`. The payload is
inferred and validated before publication.

```ts
interface EventDefinition<TPayload = unknown> {
  readonly name: string
  readonly version: number
  readonly description?: string
  readonly schema: TSchema
  readonly metadataSchema?: TSchema
  readonly examples?: Array<EventExample<TPayload>>
  create(payload: TPayload, metadata?: EventMetadataInputInterface): EventEnvelope<TPayload>
  parse(input: unknown): Promise<EventEnvelope<TPayload>>
  validate(payload: unknown): Promise<EventValidationResult<TPayload>>
  jsonSchema(): Record<string, any>
  readonly key?: string
}

type EventPayload<D> = D extends EventDefinition<infer P> ? P : never
```

```ts
import { defineEvent, t } from "raiton/contracts"
import type { EventPayload } from "raiton/types"

export const UserCreated = defineEvent({
  name: "user.created",
  version: 1,
  payload: t.object({
    userId: t.string(),
    email: t.string().email(),
  }),
})

export type UserCreatedPayload = EventPayload<typeof UserCreated>
```

The transported envelope:

```ts
interface EventEnvelope<TPayload = unknown> {
  id: string
  name: string
  version: number
  occurredAt: string
  producer: string
  correlationId?: string
  causationId?: string
  traceparent?: string
  headers: Record<string, string | undefined>
  payload: TPayload
}
```

The context received by `@OnEvent`:

```ts
interface EventContextInterface<TPayload = unknown> {
  readonly id: string
  readonly name: string
  readonly version: number
  readonly payload: TPayload
  readonly envelope: EventEnvelope<TPayload>
  readonly headers: Readonly<Record<string, string | undefined>>
  readonly attempt: number
  readonly subscriber: string
  readonly transport: string
  readonly receivedAt: Date
  readonly signal: AbortSignal

  ack(): Promise<void>
  nack(options?: NackOptionsInterface): Promise<void>
  extendLease(ttlMs: number): Promise<void>
  publish<E extends EventDefinition<any>>(event: E, payload: EventPayload<E>, options?: PublishOptionsInterface): Promise<PublishReceiptInterface>
  readonly logger: Logger
}
```

```ts
import { EventSubscriber, OnEvent } from "raiton/framework"
import type { EventContextInterface } from "raiton/types"
import { UserCreated } from "./events/user-created.event"

@EventSubscriber({ name: "mailer", dlq: true, retries: 3 })
export class Mailer {
  @OnEvent(UserCreated)
  async onUserCreated(context: EventContextInterface<{ userId: string; email: string }>) {
    await sendWelcome(context.payload.email)
    await context.ack()
  }
}
```

### Options and policy

| Type | Role |
|---|---|
| `EventOrdering` | `none`, `key` or `global` |
| `EventBackoff` | `fixed`, `linear` or `exponential` |
| `EventAckMode` | `auto` or `manual` |
| `EventRetryPolicyInterface` | Attempts, backoff, delays, jitter |
| `EventRetryResolvedPolicyInterface` | Resolved policy (all values present) |
| `EventMetadataInputInterface` | Metadata accepted at creation (`correlationId`, `headers`, …) |
| `EventValidationIssue` / `EventValidationResult` | Payload validation result |
| `EventExample` | Named example published in the manifest and AsyncAPI |
| `EventIdempotencyOptionsInterface` | Idempotency TTL and store |
| `EventSubscriberOptionsInterface` | Transport, queue, group, concurrency, retries, timeout, DLQ, idempotency, ordering, ack |
| `OnEventOptionsInterface` | Per-handler options plus `filter` and `priority` |
| `PublishOptionsInterface` | Transport, headers, correlation, causation, delay, outbox |
| `PublishReceiptInterface` | Publication receipt (`id`, `transport`, `acceptedAt`) |
| `NackOptionsInterface` | Requeue, delay, reason, dead-letter |

### Discovery and manifest

| Type | Role |
|---|---|
| `EventSubscriberMetadataInterface` | Name, options and handlers of a subscriber |
| `EventHandlerMetadataInterface` | Event, version, priority and filter of a handler |
| `EventSubscriberRegistrationInterface` | Registered subscriber (constructor, origin, file) |
| `EventHandlerRegistrationInterface` | Registered handler and callable |
| `EventSubscriberInfoInterface` | Manifest view of a subscriber (status, transport, DLQ) |
| `EventTransportInfoInterface` | Manifest view of a transport |
| `EventContractInfoInterface` | Manifest view of a contract |
| `EventsConfigInterface` | `events` block of `raiton.config.ts` |
| `EventsTransportConfigInterface` | Named transport declaration |
| `EventRuntimeConfigInterface` | Resolved runtime configuration |
| `EventHarnessOptionsInterface` | Test harness options |

### Transports and operations

| Type | Role |
|---|---|
| `EventTransportInterface` | Transport contract (`publish`, `subscribe`, `ack`, `nack`) |
| `EventTransportCapabilitiesInterface` | Fanout, consumer groups, ordering, delay, replay, DLQ |
| `EventSubscriptionInterface` | Subscription (`queue`, `group`, `concurrency`, …) |
| `EventDeliveryInterface` | Delivery received by a transport |
| `EventDeliveryHandlerType` | Delivery callable |
| `EventSubscriptionHandleInterface` | `close()` and `drain()` |
| `TransportStatsInterface` | Connection, depth, consumers, lag |
| `EventCatalogInterface` | Contracts, subscribers and transports |
| `EventHealthInterface` | Runtime health |
| `EventRuntimeStatsInterface` | Published, consumed, failed, DLQ counters |
| `EventRuntimeConfigInterface` | Resolved runtime configuration |

### Reliability

| Type | Role |
|---|---|
| `IdempotencyStoreInterface` | `begin`, `complete`, `release`, `has` |
| `OutboxStoreInterface` | `enqueue`, `claim`, `markSent`, `markFailed`, `list`, `stats` |
| `OutboxRecordInterface` | Outbox record and status |
| `OutboxRecordStatus` | `pending`, `claimed`, `sent`, `failed` |
| `DeadLetterRecordInterface` | DLQ entry with error and attempts |
| `EventHarnessOptionsInterface` | Test harness options |
| `EventHarnessInterface` | Publish, drain, inspect and reset |

```ts
import { createEventHarness } from "raiton/events/testing"

const harness = createEventHarness({ subscribers: [Mailer] })

await harness.publish(UserCreated, { userId: "u1", email: "a@b.c" })
await harness.drain()

harness.received(UserCreated)
harness.dlq()
```

## Best practices

- Type tasks with `TaskContextInterface<Payload>` rather than `any`.
- Type jobs with `JobInterface<Data, Result>`.
- Always derive an event payload with `EventPayload<typeof Event>` instead of
  redeclaring the shape.
- In an event handler, prefer `context.payload` over the raw body.
- Use harnesses (`createQueueHarness`, `createEventHarness`) to test without
  Redis or RabbitMQ.

## See also

- [Framework typings](/docs/types)
- [Core and HTTP typings](/docs/types-core)
- [API and security typings](/docs/types-api)
- [Scheduler](/docs/scheduler)
- [Job queues](/docs/queues)
- [Events](/docs/events)
- [Event transports](/docs/events-transports)
