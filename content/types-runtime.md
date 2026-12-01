---
title: "Typages du temps et de l'asynchrone"
description: "Typer le scheduler, les files de jobs et le runtime événementiel Raiton : tâches, jobs, enveloppes, contextes, transports, idempotence et outbox."
section: reference
order: 55
since: "6.8"
---

Cette page couvre les types qui décrivent le travail asynchrone : tâches
planifiées, files de jobs et événements. Ils partagent une même idée : une
**unité de travail** avec un payload, des options et un contexte d'exécution.

## Scheduler

Une tâche est déclarée par un décorateur (`@Cron`, `@Every`, `@Timeout`,
`@Task`) ou programmée par le `SchedulerControlInterface`.

```ts
type TaskTriggerType = "cron" | "interval" | "timeout" | "task"
type TaskStatus = "pending" | "running" | "completed" | "failed" | "cancelled" | "timed-out"
type TaskPriority = "lowest" | "low" | "normal" | "high" | "highest"
type ScheduleInterval = number | string
type TaskRetryDelay = number | ((attempt: number) => number)
```

| Type | Rôle |
|---|---|
| `TaskOptionsInterface` | Nom, queue, timezone, concurrence, retries, timeout, priorité, payload |
| `CronOptionsInterface` | Options communes pour `@Cron` |
| `IntervalOptionsInterface` | Options communes pour `@Every` |
| `TimeoutOptionsInterface` | Options communes pour `@Timeout` |
| `TaskDeclarationInterface` | Options d'une tâche nommée |
| `JobMetaInterface` | Métadonnées d'une méthode planifiée |
| `SchedulerMetaInterface` | Nom, queue, timezone et jobs d'une classe |
| `SchedulerOptionsInterface` | Options du scheduler |
| `SchedulerRegistrationInterface` | Enregistrement d'un scheduler |
| `SchedulerConfigInterface` | Configuration résolue (`timezone`, concurrence, backends) |
| `TaskInvocationInterface` | Invocation (`name`, `payload`, `trigger`, `attempt`, dates) |
| `QueueMessageInterface<T>` | Message de file (`id`, `queue`, `payload`, `receipt`) |
| `QueueDequeueOptionsInterface` | `blockMs` et `count` |
| `ScheduledJobInfoInterface` | État courant d'une tâche (`nextRun`, `runCount`, …) |
| `QueueBackendInterface` | Backend du scheduler (`enqueue`, `dequeue`, `acknowledge`, …) |
| `SchedulerControlInterface` | Contrôle runtime (`enqueue`, `dispatch`, `pause`, `getJobs`) |

Le contexte reçu par une tâche :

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

`SchedulerControlInterface` permet d'agir à l'exécution :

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

Pour un backend personnalisé, implémentez `QueueBackendInterface` :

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

`QueueMessageInterface<T>` contient `id`, `queue`, `payload`, `attempts`,
`enqueuedAt`, `availableAt` et un `receipt` opaque. `SchedulerConfigInterface`
regroupe `enabled`, `timezone`, `maxConcurrentJobs`, `defaultQueue` et les
backends.

## Files de jobs Bull/BullMQ

Les files de jobs sont distinctes du scheduler : elles visent des traitements
longs, distribués et observables.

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

| Type | Rôle |
|---|---|
| `JobOptionsInterface` | `delay`, `attempts`, `backoff`, `priority`, `repeat`, `jobId`, `deduplicationId`, flux parent/enfants |
| `QueueRetryBackoffInterface` | `fixed`, `linear` ou `exponential` avec `delay` |
| `QueueConfigInterface` | Concurrence, rate limit, attempts, lock, stalled, payload max, timeout |
| `QueuesConfigInterface` | Bloc `bull` de `raiton.config.ts` |
| `ProcessMetadataInterface` | Options d'une méthode `@Process` |
| `ProcessorMetadataInterface` | Queue, processes et événements d'un `@Processor` |
| `ProcessorRegistrationInterface` | Processeur découvert par le scan |
| `QueueCountsInterface` | `waiting`, `delayed`, `active`, `completed`, `failed`, `paused`, `stalled` |
| `WorkerEventName` | `completed`, `failed`, `active`, `stalled`, `error`, `drained`, `progress` |
| `WorkerOptionsInterface` | Concurrence, lock, timeout, rate limit, stalled |
| `QueueProcessorOptionsInterface` | Options d'un processor |
| `QueueProcessorMetadataOptionsInterface` | Options de métadonnées `@Processor` |
| `QueueEventPayloadInterface` | Payload d'un événement de file |
| `QueueMetricsInterface` | Compteurs globaux et par queue |
| `JobQueueBackendInterface` | Backend de jobs (claim, complete, fail, stalled, list) |
| `QueueHarnessInterface` | Harnais de test |
| `QueueSchemaInterface` | Nom et schéma TypeBox d'un job |

Le service exposé par `@InjectQueue()` :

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

Un backend personnalisé implémente `JobQueueBackendInterface`, qui ajoute à
`QueueServiceInterface` les opérations de claim, completion, échec et stalled
nécessaires au worker.

## Événements

Un événement est un **contrat typé** créé par `defineEvent()`. Le payload est
inféré et validé avant publication.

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

L'enveloppe transportée :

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

Le contexte reçu par `@OnEvent` :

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

### Options et politique

| Type | Rôle |
|---|---|
| `EventOrdering` | `none`, `key` ou `global` |
| `EventBackoff` | `fixed`, `linear` ou `exponential` |
| `EventAckMode` | `auto` ou `manual` |
| `EventRetryPolicyInterface` | Attempts, backoff, délais, jitter |
| `EventRetryResolvedPolicyInterface` | Politique résolue (toutes les valeurs présentes) |
| `EventMetadataInputInterface` | Métadonnées acceptées à la création (`correlationId`, `headers`, …) |
| `EventValidationIssue` / `EventValidationResult` | Résultat de validation d'un payload |
| `EventExample` | Exemple nommé publié dans le manifeste et AsyncAPI |
| `EventIdempotencyOptionsInterface` | TTL et store d'idempotence |
| `EventSubscriberOptionsInterface` | Transport, queue, groupe, concurrence, retries, timeout, DLQ, idempotence, ordre, ack |
| `OnEventOptionsInterface` | Options par handler plus `filter` et `priority` |
| `PublishOptionsInterface` | Transport, en-têtes, corrélation, causation, délai, outbox |
| `PublishReceiptInterface` | Accusé de publication (`id`, `transport`, `acceptedAt`) |
| `NackOptionsInterface` | Requeue, délai, raison, dead-letter |

### Découverte et manifeste

| Type | Rôle |
|---|---|
| `EventSubscriberMetadataInterface` | Nom, options et handlers d'un abonné |
| `EventHandlerMetadataInterface` | Événement, version, priorité et filtre d'un handler |
| `EventSubscriberRegistrationInterface` | Abonné enregistré (constructeur, origine, fichier) |
| `EventHandlerRegistrationInterface` | Handler enregistré et callable |
| `EventSubscriberInfoInterface` | Vue manifeste d'un abonné (statut, transport, DLQ) |
| `EventTransportInfoInterface` | Vue manifeste d'un transport |
| `EventContractInfoInterface` | Vue manifeste d'un contrat |
| `EventsConfigInterface` | Bloc `events` de `raiton.config.ts` |
| `EventsTransportConfigInterface` | Déclaration d'un transport nommé |
| `EventRuntimeConfigInterface` | Configuration résolue du runtime |
| `EventHarnessOptionsInterface` | Options du harnais de test |

### Transports et exploitation

| Type | Rôle |
|---|---|
| `EventTransportInterface` | Contrat d'un transport (`publish`, `subscribe`, `ack`, `nack`) |
| `EventTransportCapabilitiesInterface` | Fanout, consumer groups, ordre, délai, replay, DLQ |
| `EventSubscriptionInterface` | Abonnement (`queue`, `group`, `concurrency`, …) |
| `EventDeliveryInterface` | Livraison reçue par un transport |
| `EventDeliveryHandlerType` | Callable de livraison |
| `EventSubscriptionHandleInterface` | `close()` et `drain()` |
| `TransportStatsInterface` | Connexion, profondeur, consommateurs, lag |
| `EventCatalogInterface` | Contrats, abonnés et transports |
| `EventHealthInterface` | Santé du runtime |
| `EventRuntimeStatsInterface` | Compteurs publiés, consommés, échoués, DLQ |
| `EventRuntimeConfigInterface` | Configuration résolue du runtime |

### Fiabilité

| Type | Rôle |
|---|---|
| `IdempotencyStoreInterface` | `begin`, `complete`, `release`, `has` |
| `OutboxStoreInterface` | `enqueue`, `claim`, `markSent`, `markFailed`, `list`, `stats` |
| `OutboxRecordInterface` | Enregistrement outbox et statut |
| `OutboxRecordStatus` | `pending`, `claimed`, `sent`, `failed` |
| `DeadLetterRecordInterface` | Entrée DLQ avec erreur et tentatives |
| `EventHarnessOptionsInterface` | Options du harnais de test |
| `EventHarnessInterface` | Publier, drainer, inspecter et réinitialiser |

```ts
import { createEventHarness } from "raiton/events/testing"

const harness = createEventHarness({ subscribers: [Mailer] })

await harness.publish(UserCreated, { userId: "u1", email: "a@b.c" })
await harness.drain()

harness.received(UserCreated)
harness.dlq()
```

## Bonnes pratiques

- Typer les tâches avec `TaskContextInterface<Payload>` plutôt que `any`.
- Typer les jobs avec `JobInterface<Data, Result>`.
- Toujours dériver le payload d'un événement avec `EventPayload<typeof Event>`
  au lieu de redéclarer la forme.
- Dans un handler événementiel, préférez `context.payload` au corps brut.
- Utilisez les harnais (`createQueueHarness`, `createEventHarness`) pour tester
  sans Redis ni RabbitMQ.

## Voir aussi

- [Typages du framework](/docs/types)
- [Typages du noyau et du HTTP](/docs/types-core)
- [Typages API et sécurité](/docs/types-api)
- [Scheduler](/docs/scheduler)
- [Files de jobs](/docs/queues)
- [Événements](/docs/events)
- [Transports d'événements](/docs/events-transports)
