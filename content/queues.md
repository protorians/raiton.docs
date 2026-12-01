---
title: "Files de jobs Bull/BullMQ"
description: "Exécuter des jobs asynchrones avec BullMQ ou le backend mémoire : processors décorés, retries, jobs bloqués, tableau de bord, santé et CLI."
section: fonctionnalites
order: 42
since: "6.17"
---

Les files de jobs sont **opt-in**. Sans `bull.enabled`, aucun client Redis,
aucun worker et aucune connexion ne sont créés. En développement et en test, un
backend mémoire implémente le même contrat que BullMQ : Redis et BullMQ restent
des dépendances optionnelles.

:::note
Cette page couvre les **files de jobs distribuées** (Bull/BullMQ). Le
[scheduler](/docs/scheduler) reste dédié aux tâches cron, aux intervalles et aux
jobs planifiés en mémoire.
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

| Option | Défaut | Rôle |
|---|---|---|
| `bull.enabled` | `false` | Active les files, workers et connexions |
| `bull.connection.url` | — | URL Redis littérale (développement) |
| `bull.connection.urlEnv` | `REDIS_URL` | Variable contenant l'URL Redis |
| `bull.prefix` | `raiton:jobs` | Préfixe des clés Redis |
| `bull.defaultJobOptions` | — | Options appliquées à tous les jobs |
| `bull.queues` | `{}` | Concurrence, timeout, débit, taille de payload |
| `bull.health.enabled` | `true` | Ajoute la file aux readiness checks |
| `bull.board.enabled` | `false` | Monte un tableau de bord protégé |
| `bull.shutdownTimeoutMs` | `10_000` | Drain des jobs en cours à l'arrêt |

Sans `connection`, le backend mémoire est utilisé : les tests et le
développement ne nécessitent pas Redis.

## Déclarer un processor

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

| Décorateur | Cible | Rôle |
|---|---|---|
| `@Processor(queue?, options?)` | Classe | Déclare un processor singleton injectable |
| `@Queue(queue?, options?)` | Classe | Alias de `@Processor` |
| `@Process(name, options?)` | Méthode | Lie la méthode à un nom de job |
| `@OnWorkerEvent(event)` | Méthode | Écoute `completed`, `failed`, `active`, `stalled`, `error`, `drained`, `progress` |
| `@InjectQueue(name)` | Paramètre ou propriété | Injecte un `QueueService` |

Le fichier `*.processor.ts` est découvert par le scan ; un processor peut aussi
être fourni par un package ou un [artifact bridge](/docs/artifact-bridge).

## Enfiler un job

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

`QueueService` expose `add`, `addBulk`, `getJob`, `counts`, `remove`, `retry`,
`pause`, `resume`, `drain` et `isEmpty`.

### Options de job

| Option | Rôle |
|---|---|
| `delay` | Retarder l'exécution |
| `attempts` | Nombre de tentatives |
| `backoff` | `fixed`, `linear` ou `exponential` |
| `priority` | Priorité du job |
| `jobId` | Identifiant stable et déduplication |
| `deduplicationId` | Coalescence de jobs équivalents |
| `timeout` | Timeout d'exécution |
| `repeat` | `every`, `cron`, `limit`, `tz` |
| `removeOnComplete`, `removeOnFail` | Rétention |
| `parent`, `children` | Flux de jobs |
| `metadata` | Métadonnées de corrélation |

La charge est validée et bornée (`maxPayloadBytes`) avant sérialisation.

## Workers, retries et jobs bloqués

Le worker applique la concurrence et le rate limit de la file, un timeout par
job, et émet les événements de cycle de vie. Un job en échec est retenté selon
`attempts` et `backoff` ; les jobs bloqués sont détectés périodiquement quand
`health.enabled` est vrai.

Le manifeste expose files, processors, jobs, backend et options sans secret. Le
HMR arrête l'ancien worker avant d'enregistrer le nouveau : aucun worker fantôme
ne reste actif.

## Santé et tableau de bord

`bull.health.enabled` alimente la readiness via les compteurs Redis et workers.
`bull.board.enabled` monte un tableau de bord opt-in, protégé par une stratégie
d'authentification et, par défaut, réservé au développement :

```ts
bull: {
  enabled: true,
  board: { enabled: true, path: "/queues", strategy: "jwt", roles: ["admin"] },
}
```

Le tableau de bord affiche les compteurs par file (`waiting`, `active`,
`completed`, `failed`, `delayed`). Il n'est jamais monté en production par
défaut (`developmentOnly: true`).

## CLI

```bash
bun raiton queue list --json
bun raiton queue inspect --status failed   # sélection guidée de la file
bun raiton queue inspect emails --status failed --json
bun raiton queue counts emails --json
bun raiton queue retry emails <id> --json
bun raiton queue remove emails <id> --yes --json
bun raiton queue pause emails --json
bun raiton queue resume emails --json
bun raiton queue drain emails --yes --json
bun raiton queue work --once --timeout 5000 --json
```

Depuis la 6.19, le nom de la file et l'identifiant du job sont optionnels dans
un terminal : le CLI propose les files déclarées et demande le job pour `retry`
et `remove`. Les commandes destructives (`remove`, `drain`) demandent une
confirmation ; en mode non interactif, elles exigent `--yes` et renvoient
`CONFIRMATION_REQUIRED` sans lui. Les codes de sortie restent stables (`0`
succès, `1` usage, `2` prérequis, `4` diagnostic).

## Tester

```ts
import { describe, expect, it } from "bun:test"
import { createQueueHarness } from "raiton/queues"

describe("EmailProcessor", () => {
  it("traite un job", async () => {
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

Le harnais utilise le vrai service et le backend mémoire : aucun Redis n'est
nécessaire.

## Codes d'erreur

| Code | Statut |
|---|---|
| `QUEUE_UNAVAILABLE` | 503 |
| `JOB_PAYLOAD_INVALID` | 400 |
| `PROCESSOR_CONFLICT` | 500 |
| `JOB_NOT_FOUND` | 404 |

Voir [Codes d'erreur](/docs/errors).

## Voir aussi

- [Scheduler et files d'attente](/docs/scheduler)
- [Configuration](/docs/configuration)
- [Manifeste](/docs/manifest)
- [Déploiement](/docs/deployment)
- [Codes d'erreur](/docs/errors)
