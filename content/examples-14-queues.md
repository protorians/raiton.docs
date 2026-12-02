---
title: "14 · Queues"
description: "Files de jobs : processors décorés, workers, retries, événements et routes d'exploitation."
section: exemples
order: 24
since: "6.19"
---

Files de jobs avec processors décorés, workers, retries, événements et routes
d'exploitation. Le backend par défaut est **mémoire** : aucun Redis n'est
requis.

:::note{title="Exemple source"}
[`14-queues`](https://github.com/protorians/raiton-examples/tree/main/examples/14-queues)
· port **5724** · préfixe `/api`
:::

## Lancer

```bash
bun run dev:queues
```

`raiton.config.ts` active `bull` sans `connection` : le manager sélectionne le
backend mémoire, qui implémente le même contrat que l'adaptateur BullMQ.

## Processors

| Processor | File | Jobs |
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

`ReportProcessor` échoue volontairement quand le payload contient
`fail: true`, ce qui permet d'observer les retries puis l'état `failed`.

## Routes

| Méthode | Chemin | Description |
| --- | --- | --- |
| `POST` | `/api/signups` | Crée un utilisateur et met `send-welcome` en file (`202`) |
| `POST` | `/api/reports` | Met `build-report` en file, avec `fail` optionnel (`202`) |
| `GET` | `/api/reports` | Rapports générés et journal des échecs |
| `GET` | `/api/queues` | Files connues et configuration |
| `GET` | `/api/queues/:name/counts` | Compteurs waiting/active/completed/failed… |
| `GET` | `/api/queues/:name/jobs` | Jobs, filtre `?status=completed` |
| `GET` | `/api/queues/:name/jobs/:id` | Détail d'un job |
| `POST` | `/api/queues/:name/pause` | Suspend la consommation |
| `POST` | `/api/queues/:name/resume` | Reprend la consommation |
| `POST` | `/api/queues/:name/drain` | Vide les jobs non actifs |

```bash
# Inscription : réponse immédiate, email traité en arrière-plan
curl -X POST http://localhost:5724/api/signups \
  -H 'content-type: application/json' \
  -d '{"email":"ada@example.com","name":"Ada"}'

# Observer les compteurs et le job
curl http://localhost:5724/api/queues/emails/counts
curl 'http://localhost:5724/api/queues/emails/jobs?status=completed'

# Job qui échoue puis est retenté
curl -X POST http://localhost:5724/api/reports \
  -H 'content-type: application/json' \
  -d '{"userId":"user_42","fail":true}'
```

## Points clés

- `@Processor(queue, {concurrency})`, `@Process(name)`,
  `@OnWorkerEvent(event)`.
- `@InjectQueue("emails")` injecte un `QueueService` typé dans `SignupService`
  comme n'importe quelle dépendance.
- `queue.add(name, data, {jobId, attempts, backoff, metadata})` configure
  l'identifiant stable, les retries et le backoff.
- Le service HTTP répond `202` sans attendre le worker ; le job est traité en
  arrière-plan.
- `QueueManager` expose `service`, `counts`, `list`, `getJob`, `pause`,
  `resume`, `drain`, `stop`.
- Les événements `completed` / `failed` alimentent un journal métier.
- Les processors et workers sont découverts par le scanner
  (`*.processor.ts`) et arrêtés proprement au shutdown.

:::note{title="Contournement bêta"}
Dans `raiton@6.19.0-beta.39`, les décorateurs de méthode s'exécutent avant le
décorateur de classe alors que ce dernier crée les métadonnées. L'exemple
initialise donc les métadonnées dans un bloc `static` avant `@Process`.
:::

## Backend Redis / BullMQ

```ts
bull: {
  enabled: true,
  connection: { urlEnv: "REDIS_URL" },
  queues: { emails: { concurrency: 5 }, reports: { concurrency: 1 } },
}
```

Le paquet BullMQ est chargé paresseusement uniquement lorsqu'une connexion est
configurée.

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

Les tests démarrent le `QueueManager` réel sur le backend mémoire : métadonnées,
exécution et événement `completed`, retries puis `failed`, production HTTP,
compteurs, pause/reprise/drain et `404 QUEUE_NOT_FOUND`.

## Voir aussi

- [Files de jobs Bull/BullMQ](/docs/queues)
- [Scheduler et files d'attente](/docs/scheduler)
- [Tests](/docs/testing)
