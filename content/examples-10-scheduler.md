---
title: "10 · Scheduler"
description: "Cron, intervalles, timeout, tâche nommée, file mémoire, producteur HTTP et worker consume."
section: exemples
order: 20
since: "6.19"
---

Tâches planifiées et tâches nommées : cron, intervalle, timeout, file mémoire,
producteur HTTP, worker `consume` et contrôle à chaud.

:::note{title="Exemple source"}
[`10-scheduler`](https://github.com/protorians/raiton-examples/tree/main/examples/10-scheduler)
· port **5720** · préfixe `/api`
:::

## Lancer

```bash
bun run dev:scheduler
```

Le scheduler démarre automatiquement après l'ouverture du serveur HTTP. Le
backend par défaut est une **file mémoire** : aucun Redis ni RabbitMQ n'est
nécessaire.

## Jobs déclarés

| Décorateur | Nom | Déclenchement |
| --- | --- | --- |
| `@Cron("0 3 * * *")` | `maintenance:daily-cleanup` | Chaque jour à 03:00, fuseau `Europe/Paris` |
| `@Every("30s", {immediate: true})` | `maintenance:heartbeat` | Immédiatement, puis toutes les 30 s |
| `@Timeout("10s")` | `maintenance:warmup` | Une seule fois, 10 s après le démarrage |
| `@Task("reports:generate")` | `reports:generate` | À la demande ou via la file `reports` |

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

| Méthode | Chemin | Description |
| --- | --- | --- |
| `POST` | `/api/reports` | Met `reports:generate` en file (`202`) |
| `POST` | `/api/reports/run` | Exécute `reports:generate` immédiatement (`201`) |
| `GET` | `/api/reports` | Rapports générés |
| `GET` | `/api/reports/runs` | Journal des exécutions de jobs |
| `GET` | `/api/scheduler/jobs` | État de tous les jobs |
| `GET` | `/api/scheduler/jobs/:name` | État d'un job |
| `POST` | `/api/scheduler/jobs/:name/pause` | Suspend un job |
| `POST` | `/api/scheduler/jobs/:name/resume` | Reprend un job |
| `POST` | `/api/scheduler/jobs/:name/trigger` | Déclenche un job nommé |

```bash
curl -X POST http://localhost:5720/api/reports \
  -H 'content-type: application/json' \
  -d '{"format":"detail"}'

curl http://localhost:5720/api/reports/runs
curl http://localhost:5720/api/scheduler/jobs
```

## Points clés

- `@Scheduler()` : classe artifact `*.scheduler.ts` enregistrée par le scanner.
- `@Cron`, `@Every`, `@Timeout`, `@Task` : les quatre modes de déclenchement.
- `immediate: true` sur `@Every` déclenche un premier passage au démarrage.
- Une tâche nommée est dispatchable (`dispatch`) ou consommée depuis une file
  (`enqueue` + `consume`).
- `retries`, `retryDelay`, `timeout`, `concurrency` contrôlent l'exécution.
- `SchedulerManager` expose `getJobs`, `getJob`, `pause`, `resume`, `trigger`,
  `cancel`.
- Le scheduler résout `ReportsService` comme n'importe quel service ; les
  contrôleurs HTTP partagent le même singleton.
- `TaskContextInterface` fournit `id`, `name`, `queue`, `payload`, `trigger`,
  `attempt`, les dates et la référence au scheduler.

## Backends

```ts
SchedulerManager.current.configure({
  enabled: true,
  timezone: "UTC",
  defaultQueue: "default",
  maxConcurrentJobs: 100,
})
```

Pour un backend durable :

```ts
SchedulerManager.current.registerBackend("redis", new RedisQueueBackend({
  url: process.env.RAITON_REDIS_URL!,
}))
SchedulerManager.current.mapQueue("reports", "redis")
```

La file mémoire est **locale au processus** : un redémarrage perd les messages
en attente. Un worker sans HTTP peut être lancé avec
`bun raiton start --worker`.

## Tests

```bash
bun run test
```

Les tests compilent le scheduler et utilisent `SchedulerManager` directement :
métadonnées des jobs, `dispatch`, `enqueue` + worker, retries, routes HTTP et
`404` stable. Le scheduler est arrêté après chaque test.

## Voir aussi

- [Scheduler et files d'attente](/docs/scheduler)
- [Tests](/docs/testing)
