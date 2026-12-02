---
title: "10 · Scheduler"
description: "Cron, intervals, timeout, a named task, the in-memory queue, an HTTP producer and a consume worker."
section: exemples
order: 20
since: "6.19"
---

Scheduled and named tasks: cron, interval, timeout, in-memory queue, HTTP
producer, `consume` worker and live control.

:::note{title="Source example"}
[`10-scheduler`](https://github.com/protorians/raiton-examples/tree/main/examples/10-scheduler)
· port **5720** · prefix `/api`
:::

## Run

```bash
bun run dev:scheduler
```

The scheduler starts automatically after the HTTP server opens. The default
backend is an **in-memory queue**: no Redis or RabbitMQ is required.

## Declared jobs

| Decorator | Name | Trigger |
| --- | --- | --- |
| `@Cron("0 3 * * *")` | `maintenance:daily-cleanup` | Every day at 03:00, `Europe/Paris` timezone |
| `@Every("30s", {immediate: true})` | `maintenance:heartbeat` | Immediately, then every 30 s |
| `@Timeout("10s")` | `maintenance:warmup` | Once, 10 s after startup |
| `@Task("reports:generate")` | `reports:generate` | On demand or through the `reports` queue |

```ts
@Scheduler({ name: "maintenance", queue: "default", timezone: "UTC" })
export class MaintenanceScheduler {
  constructor(@Inject(ReportsService) private readonly reports: ReportsService) {}

  @Cron("0 3 * * *", { name: "maintenance:daily-cleanup", timezone: "Europe/Paris" })
  dailyCleanup(ctx: TaskContextInterface) {
    this.reports.recordRun(ctx.name, ctx.trigger)
  }

  @Every("30s", { name: "maintenance:heartbeat", immediate: true })
  heartbeat(ctx: TaskContextInterface) {
    this.reports.recordRun(ctx.name, ctx.trigger)
  }

  @Task("reports:generate", {
    queue: "reports",
    consume: true,
    concurrency: 2,
    retries: 2,
    retryDelay: 100,
    timeout: 5_000,
  })
  generate(ctx: TaskContextInterface<GenerateReportPayload>) {
    return this.reports.generate(ctx.payload?.format ?? "summary", ctx.id)
  }
}
```

## Routes

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/reports` | Enqueues `reports:generate` (`202`) |
| `POST` | `/api/reports/run` | Runs `reports:generate` immediately (`201`) |
| `GET` | `/api/reports` | Generated reports |
| `GET` | `/api/reports/runs` | Job execution log |
| `GET` | `/api/scheduler/jobs` | State of every job |
| `GET` | `/api/scheduler/jobs/:name` | State of one job |
| `POST` | `/api/scheduler/jobs/:name/pause` | Pauses a job |
| `POST` | `/api/scheduler/jobs/:name/resume` | Resumes a job |
| `POST` | `/api/scheduler/jobs/:name/trigger` | Triggers a named job |

```bash
curl -X POST http://localhost:5720/api/reports \
  -H 'content-type: application/json' \
  -d '{"format":"detail"}'

curl http://localhost:5720/api/reports/runs
curl http://localhost:5720/api/scheduler/jobs
```

## Key points

- `@Scheduler()`: a `*.scheduler.ts` artifact registered by the scanner.
- `@Cron`, `@Every`, `@Timeout`, `@Task`: the four trigger modes.
- `immediate: true` on `@Every` runs once at startup.
- A named task is dispatchable (`dispatch`) or consumed from a queue
  (`enqueue` + `consume`).
- `retries`, `retryDelay`, `timeout`, `concurrency` control execution.
- `SchedulerManager` exposes `getJobs`, `getJob`, `pause`, `resume`, `trigger`,
  `cancel`.
- The scheduler resolves `ReportsService` like any service; HTTP controllers
  share the same singleton.
- `TaskContextInterface` provides `id`, `name`, `queue`, `payload`, `trigger`,
  `attempt`, dates and the scheduler reference.

## Backends

```ts
SchedulerManager.current.configure({
  enabled: true,
  timezone: "UTC",
  defaultQueue: "default",
  maxConcurrentJobs: 100,
})
```

For a durable backend:

```ts
SchedulerManager.current.registerBackend("redis", new RedisQueueBackend({
  url: process.env.RAITON_REDIS_URL!,
}))
SchedulerManager.current.mapQueue("reports", "redis")
```

The memory queue is **process-local**: a restart loses pending messages. A
worker without HTTP can be started with `bun raiton start --worker`.

## Tests

```bash
bun run test
```

Tests compile the scheduler and use `SchedulerManager` directly: job metadata,
`dispatch`, `enqueue` + worker, retries, HTTP routes and a stable `404`. The
scheduler is stopped after each test.

## See also

- [Scheduler and queues](/docs/scheduler)
- [Testing](/docs/testing)
