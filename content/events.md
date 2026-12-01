---
title: "Runtime événementiel"
description: "Découpler les modules avec des contrats d'événements typés, des abonnés injectables et des transports mémoire, Redis Streams ou RabbitMQ."
section: fonctionnalites
order: 36
since: "6.13"
---

Raiton fournit un runtime événementiel **opt-in** pour découpler les modules,
distribuer des événements entre processus et fiabiliser les traitements. Il est
distinct du [scheduler](/docs/scheduler) : le scheduler gère le temps (cron,
délais, jobs), le runtime événementiel gère les **événements métier**. Il est
aussi distinct de [CQRS](/docs/cqrs) : un événement est diffusé à zéro ou
plusieurs abonnés, une commande ou une requête CQRS a exactement un handler.

- **Sans broker** : le transport mémoire suffit en développement, en test et
  dans un monolithe modulaire.
- **Sans abonné, sans coût** : aucun transport n'est connecté et aucune
  allocation n'est faite sur le chemin chaud.
- **At-least-once** : les handlers doivent être idempotents ou utiliser le store
  d'idempotence. `exactly-once` n'est pas promis.
- **Schema-first** : un contrat TypeBox alimente la validation runtime, les
  types TypeScript, le manifeste et AsyncAPI.
- **Multi-runtime** : la publication, la dérivation, l'idempotence et la DLQ
  sont testées sur Bun, Node.js et Deno.

## Démarrage rapide

Déclarez le contrat une seule fois :

```ts
// source/events/user-created.event.ts
import { defineEvent, t } from "raiton/contracts"
import type { EventPayload } from "raiton/types"

export const UserCreated = defineEvent({
  name: "user.created",
  version: 1,
  description: "Un utilisateur vient d'être créé",
  payload: t.object({
    userId: t.string().min(1),
    email: t.string().email(),
  }),
})

export type UserCreatedPayload = EventPayload<typeof UserCreated>
```

Déclarez un abonné injectable :

```ts
// source/subscribers/user-events.subscriber.ts
import { EventSubscriber, OnEvent } from "raiton/framework"
import type { EventContextInterface } from "raiton/types"
import { UserCreated, type UserCreatedPayload } from "../events/user-created.event"

@EventSubscriber({ name: "user-events" })
export class UserEventsSubscriber {
  @OnEvent(UserCreated)
  async created(ctx: EventContextInterface<UserCreatedPayload>) {
    await sendWelcomeEmail(ctx.payload.email)
  }
}
```

Publiez depuis un service ou un contrôleur :

```ts
import { EventBus } from "raiton/core"
import { UserCreated } from "../events/user-created.event"

constructor(private readonly events: EventBus) {}

async create(input: CreateUser) {
  const user = await this.users.create(input)
  await this.events.publish(UserCreated, {
    userId: user.id,
    email: user.email,
  })
  return user
}
```

Le runtime démarre avec l'application. Il ne s'active réellement que si un
abonné est découvert.

## Découverte des fichiers

Le scanner reconnaît les artifacts par suffixe, comme le reste du framework :

| Suffixe | Rôle |
|---|---|
| `*.event.ts`, `*.event-contract.ts` | Contrat d'événement |
| `*.subscriber.ts` | Abonné (singleton DI) |
| `*.consumer.ts`, `*.event-handler.ts` | Abonné |
| `*.projector.ts` | Projection vers un read model |

Les fichiers sont découverts par le scan, montés par un
[artifact bridge](/docs/artifact-bridge) et rechargés à chaud en développement.
Un abonné sans handler produit `EVENT_SUBSCRIBER_EMPTY` au démarrage.

:::note
`*.listener.ts` reste un hook de cycle de vie HTTP, pas un abonné
d'événements.
:::

## Contrats

Un contrat porte un nom stable, une version et un schéma TypeBox.

```ts
import { defineEvent, t } from "raiton/contracts"

export const InvoicePaid = defineEvent({
  name: "invoice.paid",
  version: 1,
  description: "Une facture a été payée",
  payload: t.object({
    invoiceId: t.string().uuid(),
    amount: t.number().min(0),
    currency: t.literal("EUR"),
  }),
  metadata: t.object({ tenantId: t.optional(t.string()) }),
  examples: [
    {
      name: "default",
      payload: { invoiceId: "…", amount: 120, currency: "EUR" },
    },
  ],
})
```

### Règles

- `name` suit un identifiant stable `domaine.action` (`user.created`,
  `invoice.paid`). Un nom ne se renomme pas sans migration.
- `version` est un entier `>= 1`. Plusieurs versions peuvent coexister
  (`user.created@1`, `user.created@2`).
- Le payload est validé **avant** la publication et **avant** l'exécution du
  handler. Un payload invalide produit `EVENT_PAYLOAD_INVALID` avec les chemins
  fautifs, sans contacter le transport.
- Le routage se base sur `name` et `version`, jamais sur l'identité de l'objet.

### API du contrat

| Membre | Rôle |
|---|---|
| `name`, `version`, `description` | Identité et documentation |
| `schema`, `metadataSchema` | Schémas TypeBox |
| `examples` | Exemples publiés dans le manifeste |
| `validate(payload)` | Résultat `{ success, value, issues }` |
| `create(payload, metadata?)` | Construit une enveloppe sans I/O |
| `parse(envelope)` | Valide une enveloppe et son payload |
| `jsonSchema()` | Schéma JSON pour OpenAPI, AsyncAPI et manifeste |

### Enveloppe

```ts
interface EventEnvelope<T> {
  id: string
  name: string
  version: number
  occurredAt: string
  producer: string
  correlationId?: string
  causationId?: string
  traceparent?: string
  headers: Record<string, string | undefined>
  payload: T
}
```

Les en-têtes réservés sont posés par le framework et ne peuvent pas être
usurpés par un payload applicatif : `correlation-id`, `causation-id`,
`traceparent`, `tenant-id`, `content-type`, `x-raiton-producer` et
`x-raiton-schema`. Les en-têtes applicatifs utilisent un préfixe
(`x-<domaine>-…`).

## Abonnés

`@EventSubscriber()` déclare un singleton DI qui regroupe des handlers.
`@OnEvent()` lie une méthode à un contrat typé ou à un nom `name` / `name@version`.

```ts
import { EventSubscriber, OnEvent } from "raiton/framework"
import type { EventContextInterface } from "raiton/types"
import { OrderPaid, type OrderPaidPayload } from "../events/order-paid.event"

@EventSubscriber({
  name: "billing",
  transport: "memory",
  concurrency: 4,
  retry: { attempts: 3, backoff: "exponential", baseDelayMs: 200 },
  dlq: true,
  idempotency: true,
})
export class BillingSubscriber {
  @OnEvent(OrderPaid)
  async paid(ctx: EventContextInterface<OrderPaidPayload>) {
    await this.invoices.issue(ctx.payload.orderId)
  }

  @OnEvent(OrderPaid, { priority: 10, filter: (e) => e.payload.amount > 0 })
  async audit(ctx: EventContextInterface<OrderPaidPayload>) {
    await this.audit.append(ctx.envelope)
  }
}
```

### Options d'abonné

| Option | Défaut | Rôle |
|---|---|---|
| `name` | nom de classe | Nom unique, collision signalée |
| `transport` | `events.defaultTransport` | Transport utilisé |
| `queue` | `name` | File stable |
| `group` | — | Consumer group |
| `concurrency` | `defaultConcurrency` (`1`) | Handlers simultanés |
| `prefetch` | `10` | Messages préchargés |
| `maxInFlight` | `100` | Plafond de messages en vol |
| `retry` | config globale | Politique de retry |
| `timeout` | — | Timeout du handler |
| `dlq` | config globale | `true`, cible nommée ou `false` |
| `idempotency` | config globale | `true` ou `{ ttlMs, store }` |
| `orderingKey` | — | Ordre par clé |
| `ack` | `"auto"` | `"auto"` ou `"manual"` |
| `broadcast` | `false` | Une copie par instance |
| `enabled` | `true` | Abonnement actif |

Les options de méthode surchargent celles de la classe. `priority` ordonne les
handlers d'un même événement et `filter` reçoit l'enveloppe.

### Contexte de handler

```ts
interface EventContextInterface<T> {
  readonly id: string
  readonly name: string
  readonly version: number
  readonly payload: T
  readonly envelope: EventEnvelope<T>
  readonly headers: Readonly<Record<string, string | undefined>>
  readonly attempt: number
  readonly subscriber: string
  readonly transport: string
  readonly receivedAt: Date
  readonly signal: AbortSignal

  ack(): Promise<void>
  nack(options?: { requeue?: boolean; delayMs?: number; reason?: string; deadLetter?: boolean }): Promise<void>
  extendLease(ttlMs: number): Promise<void>
  publish(event, payload, options?): Promise<PublishReceipt>
  readonly logger: Logger
}
```

En mode `ack: "auto"` (défaut), le dispatcher acquitte après le retour du
handler. En mode `manual`, le handler appelle lui-même `ctx.ack()` ou
`ctx.nack()`.

## Publication

```ts
const bus = EventBus.current // façade injectable

await bus.publish(UserCreated, payload)
await bus.publishByName("user.created", payload)
await bus.publishEnvelope(envelope)
await bus.publishMany([
  { event: UserCreated, payload: one },
  { event: UserCreated, payload: two },
])
await bus.publishLater(UserCreated, payload, 5_000)
await bus.publishLocal(UserCreated, payload)
```

| Méthode | Comportement |
|---|---|
| `publish` | Valide puis publie sur le transport par défaut |
| `publishByName` | Publie à partir du nom stable |
| `publishEnvelope` | Republie une enveloppe existante |
| `publishMany` | Publication groupée |
| `publishLater` | Publication différée (mémoire ou RabbitMQ) |
| `publishLocal` | Strictement in-process |

- Une publication sans abonné est acceptée et comptée.
- Depuis HTTP, `requestId` devient le `correlationId` par défaut.
- Depuis un handler, `correlationId` est conservé et `causationId` référence
  l'événement parent.
- `publish(..., { outbox: true })` écrit dans l'outbox configuré au lieu de
  publier immédiatement.

## Configuration

Toutes les options sont optionnelles. Le runtime ne s'active réellement que si
un abonné existe.

```ts
// raiton.config.ts
export default {
  rootDir: "./source",
  events: {
    enabled: true,
    defaultTransport: "memory",
    serviceName: "user-service",
    defaultConcurrency: 1,
    prefetch: 10,
    maxInFlight: 100,
    payloadLimitBytes: 1_048_576,
    retry: {
      attempts: 3,
      backoff: "exponential",
      baseDelayMs: 200,
      maxDelayMs: 30_000,
      jitter: true,
    },
    dlq: { enabled: true, suffix: ".dlq" },
    idempotency: { enabled: false, ttlMs: 86_400_000 },
    outbox: { enabled: false, intervalMs: 1_000, batchSize: 100 },
    shutdown: { drainTimeoutMs: 15_000 },
    transports: {
      redis: {
        type: "redis-streams",
        urlEnv: "RAITON_REDIS_URL",
        prefix: "raiton:events:",
      },
      rabbitmq: {
        type: "rabbitmq",
        urlEnv: "RAITON_AMQP_URL",
        exchange: "raiton.events",
      },
    },
  },
}
```

Variables d'environnement : `RAITON_EVENTS_ENABLED`,
`RAITON_EVENTS_TRANSPORT`, `RAITON_EVENTS_CONCURRENCY`,
`RAITON_EVENTS_PAYLOAD_LIMIT`, `RAITON_EVENTS_DLQ`, `RAITON_REDIS_URL` et
`RAITON_AMQP_URL`. Les URLs ne sont jamais publiées dans le manifeste.

## Worker sans HTTP

```bash
raiton start --worker
```

Le runtime démarre après le scan et le montage, se déclare ready, écoute
`SIGINT`/`SIGTERM` et s'arrête proprement sans serveur HTTP. L'introspection
(`raiton inspect`, `raiton events list`) ne démarre aucun consommateur et ne
contacte aucun broker.

## Manifeste et AsyncAPI

`raiton inspect --json` publie trois sections :

- `events.contracts` — nom, version, schémas, exemples, origine et fichier ;
- `events.subscribers` — événements, transport, file, concurrence, retries,
  DLQ et idempotence ;
- `events.transports` — transports enregistrés et capacités.

`raiton events check --baseline <file>` détecte les ruptures de schéma et
`raiton events asyncapi` génère un document AsyncAPI 3.

```bash
raiton events asyncapi --out asyncapi.json
```

## Tester sans broker

`raiton/events/testing` fournit un harnais en mémoire :

```ts
import { createEventHarness } from "raiton/events/testing"
import { UserCreated } from "../source/events/user-created.event"
import { UserEventsSubscriber } from "../source/subscribers/user-events.subscriber"

const harness = createEventHarness({
  subscribers: [UserEventsSubscriber],
})

await harness.publish(UserCreated, { userId: "u1", email: "a@b.com" })
await harness.drain()

expect(harness.handled("user.created")).toHaveLength(1)
expect(harness.dlq()).toHaveLength(0)
await harness.stop()
```

Voir [Tests](/docs/testing) et [CLI événements](/docs/cli-events).

## Pages liées

- [Transports](/docs/events-transports) — mémoire, queue, Redis Streams,
  RabbitMQ et transports custom.
- [Fiabilité](/docs/events-reliability) — retries, DLQ, idempotence, ordre,
  outbox et arrêt gracieux.
- [Contrats](/docs/contracts) — schémas TypeBox et validation.
- [Décorateurs](/docs/decorators) — `@EventSubscriber` et `@OnEvent`.
- [CLI événements](/docs/cli-events) — inspecter, publier et opérer.
