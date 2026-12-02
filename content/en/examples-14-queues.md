---
title: "14 · Queues"
description: "Job queues: decorated processors, workers, retries, events and operations routes."
section: exemples
order: 24
since: "6.19"
---

Job queues with decorated processors, workers, retries, events and operations
routes. The default backend is **memory**: no Redis is required.

:::note{title="Source example"}
[`14-queues`](https://github.com/protorians/raiton-examples/tree/main/examples/14-queues)
· port **5724** · prefix `/api`
:::

## Run

```bash
bun run dev:queues
```

`raiton.config.ts` enables `bull` without a `connection`: the manager selects
the in-memory backend, which implements the same contract as the BullMQ
adapter.

## Processors

| Processor | Queue | Jobs |
| --- | --- | --- |
| `EmailProcessor` | `emails` | `send-welcome`, `send-receipt` |
| `ReportProcessor` | `reports` | `build-report` |

```ts
@Processor("emails", { concurrency: 2 })
export class EmailProcessor {
  constructor(@Inject(EmailService) private readonly emails: EmailService) {}

  @Process("send-welcome")
  welcome(job: JobInterface<WelcomeEmailPayload>) {
    const email = this.emails.send(job.data.email, "welcome")
    return { emailId: email.id, userId: job.data.userId }
  }

  @OnWorkerEvent("completed")
  completed(job: JobInterface): void {
    this.emails.record("completed", job.id, job.name)
  }

  @OnWorkerEvent("failed")
  failed(job: JobInterface, error?: Error): void {
    this.emails.record("failed", job?.id, job?.name, error?.message)
  }
}
```

`ReportProcessor` intentionally fails when the payload contains `fail: true`,
which makes it possible to observe retries and then the `failed` state.

## Routes

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/signups` | Creates a user and enqueues `send-welcome` (`202`) |
| `POST` | `/api/reports` | Enqueues `build-report`, with an optional `fail` flag (`202`) |
| `GET` | `/api/reports` | Generated reports and failure log |
| `GET` | `/api/queues` | Known queues and configuration |
| `GET` | `/api/queues/:name/counts` | waiting/active/completed/failed counters… |
| `GET` | `/api/queues/:name/jobs` | Jobs, filter with `?status=completed` |
| `GET` | `/api/queues/:name/jobs/:id` | Job detail |
| `POST` | `/api/queues/:name/pause` | Pauses consumption |
| `POST` | `/api/queues/:name/resume` | Resumes consumption |
| `POST` | `/api/queues/:name/drain` | Drains inactive jobs |

```bash
# Signup: immediate response, email processed in the background
curl -X POST http://localhost:5724/api/signups \
  -H 'content-type: application/json' \
  -d '{"email":"ada@example.com","name":"Ada"}'

# Inspect counters and the job
curl http://localhost:5724/api/queues/emails/counts
curl 'http://localhost:5724/api/queues/emails/jobs?status=completed'

# A job that fails and is retried
curl -X POST http://localhost:5724/api/reports \
  -H 'content-type: application/json' \
  -d '{"userId":"user_42","fail":true}'
```

## Key points

- `@Processor(queue, {concurrency})`, `@Process(name)`,
  `@OnWorkerEvent(event)`.
- `@InjectQueue("emails")` injects a typed `QueueService` into `SignupService`
  like any other dependency.
- `queue.add(name, data, {jobId, attempts, backoff, metadata})` configures the
  stable identifier, retries and backoff.
- The HTTP service returns `202` without waiting for the worker; the job is
  processed in the background.
- `QueueManager` exposes `service`, `counts`, `list`, `getJob`, `pause`,
  `resume`, `drain`, `stop`.
- `completed` / `failed` events feed a business log.
- Processors and workers are discovered by the scanner (`*.processor.ts`) and
  stopped cleanly on shutdown.

:::note{title="Beta workaround"}
In `raiton@6.19.0-beta.39`, method decorators run before the class decorator
that creates the metadata. The example therefore initializes the metadata in a
`static` block before `@Process`.
:::

## Redis / BullMQ backend

```ts
bull: {
  enabled: true,
  connection: { urlEnv: "REDIS_URL" },
  queues: { emails: { concurrency: 5 }, reports: { concurrency: 1 } },
}
```

The BullMQ package is loaded lazily, only when a connection is configured.

## CLI

```bash
bun raiton queue list
bun raiton queue counts emails
bun raiton queue inspect emails --status failed
bun raiton queue retry emails <id> --yes
bun raiton queue drain emails --yes
bun raiton queue work
```

## Tests

```bash
bun run test
```

Tests start the real `QueueManager` on the in-memory backend: metadata,
execution and the `completed` event, retries then `failed`, HTTP production,
counters, pause/resume/drain and `404 QUEUE_NOT_FOUND`.

## See also

- [Bull/BullMQ job queues](/docs/queues)
- [Scheduler and queues](/docs/scheduler)
- [Testing](/docs/testing)
