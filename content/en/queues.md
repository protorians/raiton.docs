---
title: "Bull/BullMQ job queues"
description: "Run asynchronous jobs with BullMQ or the memory backend: decorated processors, retries, stalled jobs, dashboard, health and CLI."
section: fonctionnalites
order: 42
since: "6.17"
---

Job queues are **opt-in**. Without `bull.enabled`, no Redis client, worker or
connection is created. In development and tests, an in-memory backend implements
the same contract as BullMQ: Redis and BullMQ remain optional dependencies.

:::note
This page covers **distributed job queues** (Bull/BullMQ). The
[scheduler](/docs/scheduler) remains dedicated to cron tasks, intervals and
in-memory scheduled jobs.
:::

## Configuration

```ts
// raiton.config.ts
export default {
  rootDir: "./source",
  bull: {
    enabled: true,
    connection: { urlEnv: "REDIS_URL" },
    prefix: "raiton:jobs",
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: "exponential", delay: 1_000 },
    },
    queues: {
      emails: {
        concurrency: 5,
        rateLimit: { max: 100, duration: 60_000 },
        maxPayloadBytes: 1_048_576,
      },
      reports: {
        concurrency: 1,
        timeoutMs: 30_000,
        attempts: 5,
      },
    },
    health: { enabled: true, timeoutMs: 5_000 },
    board: {
      enabled: false,
      path: "/queues",
      developmentOnly: true,
      strategy: "jwt",
      roles: ["admin"],
    },
    shutdownTimeoutMs: 10_000,
  },
}
```

| Option | Default | Role |
|---|---|---|
| `bull.enabled` | `false` | Enables queues, workers and connections |
| `bull.connection.url` | — | Literal Redis URL (development) |
| `bull.connection.urlEnv` | `REDIS_URL` | Variable holding the Redis URL |
| `bull.prefix` | `raiton:jobs` | Redis key prefix |
| `bull.defaultJobOptions` | — | Options applied to every job |
| `bull.queues` | `{}` | Concurrency, timeout, rate limit, payload size |
| `bull.health.enabled` | `true` | Adds the queue to readiness checks |
| `bull.board.enabled` | `false` | Mounts a protected dashboard |
| `bull.shutdownTimeoutMs` | `10_000` | Drains in-flight jobs on shutdown |

Without `connection`, the memory backend is used: development and tests do not
need Redis.

## Declare a processor

```ts
import { InjectQueue, OnWorkerEvent, Process, Processor } from "raiton/queues"
import type { JobInterface } from "raiton/types"

@Processor("emails", { concurrency: 5 })
export class EmailProcessor {
  constructor(private readonly mailer: MailService) {}

  @Process("send-welcome", { timeoutMs: 30_000 })
  async welcome(job: JobInterface<{ userId: string }>) {
    await this.mailer.welcome(job.data.userId)
  }

  @OnWorkerEvent("failed")
  failed(job: JobInterface, error: Error) {
    logger.warn(`job ${job.id} failed`, error.message)
  }
}
```

| Decorator | Target | Role |
|---|---|---|
| `@Processor(queue?, options?)` | Class | Declares an injectable singleton processor |
| `@Queue(queue?, options?)` | Class | Alias of `@Processor` |
| `@Process(name, options?)` | Method | Binds the method to a job name |
| `@OnWorkerEvent(event)` | Method | Listens to `completed`, `failed`, `active`, `stalled`, `error`, `drained`, `progress` |
| `@InjectQueue(name)` | Parameter or property | Injects a `QueueService` |

The `*.processor.ts` file is discovered by the scan; a processor can also be
provided by a package or an [artifact bridge](/docs/artifact-bridge).

## Enqueue a job

```ts
import { InjectQueue } from "raiton/queues"
import type { QueueService } from "raiton/types"

@Injectable()
export class SignupService {
  constructor(@InjectQueue("emails") private readonly emails: QueueService) {}

  async signup(input: CreateUser) {
    const user = await this.users.create(input)
    await this.emails.add("send-welcome", { userId: user.id }, {
      jobId: `welcome:${user.id}`,
      attempts: 3,
      backoff: { type: "exponential", delay: 1_000 },
    })
    return user
  }
}
```

`QueueService` exposes `add`, `addBulk`, `getJob`, `counts`, `remove`, `retry`,
`pause`, `resume`, `drain` and `isEmpty`.

### Job options

| Option | Role |
|---|---|
| `delay` | Delay execution |
| `attempts` | Number of attempts |
| `backoff` | `fixed`, `linear` or `exponential` |
| `priority` | Job priority |
| `jobId` | Stable identifier and deduplication |
| `deduplicationId` | Coalesce equivalent jobs |
| `timeout` | Execution timeout |
| `repeat` | `every`, `cron`, `limit`, `tz` |
| `removeOnComplete`, `removeOnFail` | Retention |
| `parent`, `children` | Job flows |
| `metadata` | Correlation metadata |

The payload is validated and bounded (`maxPayloadBytes`) before serialization.

## Workers, retries and stalled jobs

The worker applies the queue concurrency and rate limit, a per-job timeout, and
emits lifecycle events. A failed job is retried according to `attempts` and
`backoff`; stalled jobs are detected periodically when `health.enabled` is true.

The manifest exposes queues, processors, jobs, backend and options without
secrets. HMR stops the previous worker before registering the new one: no ghost
worker remains active.

## Health and dashboard

`bull.health.enabled` feeds readiness through Redis and worker counters.
`bull.board.enabled` mounts an opt-in dashboard, protected by an authentication
strategy and, by default, limited to development:

```ts
bull: {
  enabled: true,
  board: { enabled: true, path: "/queues", strategy: "jwt", roles: ["admin"] },
}
```

The dashboard shows per-queue counters (`waiting`, `active`, `completed`,
`failed`, `delayed`). It is never mounted in production by default
(`developmentOnly: true`).

## CLI

```bash
bun raiton queue list --json
bun raiton queue inspect --status failed   # guided queue selection
bun raiton queue inspect emails --status failed --json
bun raiton queue counts emails --json
bun raiton queue retry emails <id> --json
bun raiton queue remove emails <id> --yes --json
bun raiton queue pause emails --json
bun raiton queue resume emails --json
bun raiton queue drain emails --yes --json
bun raiton queue work --once --timeout 5000 --json
```

Since 6.19, the queue name and job id are optional in a terminal: the CLI offers
declared queues and prompts for the job on `retry` and `remove`. Destructive
commands (`remove`, `drain`) ask for confirmation; in non-interactive mode they
require `--yes` and return `CONFIRMATION_REQUIRED` without it. Exit codes remain
stable (`0` success, `1` usage, `2` prerequisite, `4` diagnostic).

## Testing

```ts
import { describe, expect, it } from "bun:test"
import { createQueueHarness } from "raiton/queues"

describe("EmailProcessor", () => {
  it("processes a job", async () => {
    const harness = createQueueHarness()
    const processed: string[] = []

    await harness.process("emails", async job => {
      processed.push(job.data.userId)
    })
    await harness.add("emails", "send-welcome", { userId: "u1" })
    await harness.run("emails")

    expect(processed).toEqual(["u1"])
    expect((await harness.counts("emails")).completed).toBe(1)

    await harness.reset()
  })
})
```

The harness uses the real service and the memory backend: no Redis is required.

## Error codes

| Code | Status |
|---|---|
| `QUEUE_UNAVAILABLE` | 503 |
| `JOB_PAYLOAD_INVALID` | 400 |
| `PROCESSOR_CONFLICT` | 500 |
| `JOB_NOT_FOUND` | 404 |

See [Error codes](/docs/errors).

## See also

- [Scheduler and queues](/docs/scheduler)
- [Configuration](/docs/configuration)
- [Manifest](/docs/manifest)
- [Deployment](/docs/deployment)
- [Error codes](/docs/errors)
