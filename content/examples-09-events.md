---
title: "09 · Events"
description: "Contrats d'événements versionnés, subscribers, événement dérivé, idempotence et projection de lecture exposée en HTTP."
section: exemples
order: 19
since: "6.19"
---

Runtime événementiel : contrat versionné, validation, subscriber, événement
dérivé, idempotence et projection de lecture exposée en HTTP.

:::note{title="Exemple source"}
[`09-events`](https://github.com/protorians/raiton-examples/tree/main/examples/09-events)
· port **5719** · préfixe `/api`
:::

## Lancer

```bash
bun run dev:events
```

Le transport par défaut est **mémoire** : aucun broker n'est nécessaire. Les
événements sont livrés dans le processus, ce qui suffit pour le développement,
les tests et un monolithe modulaire.

## Chaîne d'événements

```text
POST /api/users
  └─ UsersService.register()
       ├─ UserProjection.register()            (état immédiat)
       └─ EventBus.publish(UserRegistered)
            └─ UserEventsSubscriber.registered()
                 ├─ ajoute une entrée de timeline
                 └─ ctx.publish(WelcomeEmailQueued)
                      └─ UserEventsSubscriber.queued()
                           ├─ marque welcomeEmailQueued
                           └─ ajoute une entrée de timeline
```

## Routes

| Méthode | Chemin | Description |
| --- | --- | --- |
| `POST` | `/api/users` | Valide le corps, crée l'utilisateur et publie l'événement |
| `GET` | `/api/users` | Liste la projection de lecture |
| `GET` | `/api/users/:id` | Détail d'un utilisateur et timeline des événements |

```bash
curl -X POST http://localhost:5719/api/users \
  -H 'content-type: application/json' \
  -d '{"email":"ada@example.com","name":"Ada Lovelace","plan":"free"}'

curl http://localhost:5719/api/users
```

Après quelques millisecondes, le détail montre `welcomeEmailQueued: true` et
deux entrées de timeline. Le `POST` est volontairement **sans attente du
handler** : c'est la sémantique at-least-once du runtime, pas une transaction
distribuée.

## Contrat et subscriber

```ts
export const UserRegistered = defineEvent({
  name: "examples.user.registered",
  version: 1,
  payload: t.object({
    userId: t.string({ minLength: 1 }),
    email: t.string({ format: "email" }),
    name: t.string({ minLength: 2, maxLength: 80 }),
    plan: t.union([t.literal("free"), t.literal("pro")]),
  }),
})

@EventSubscriber({ idempotency: true, dlq: true })
export class UserEventsSubscriber {
  @OnEvent(UserRegistered)
  async registered(ctx: EventContextInterface<UserRegisteredPayload>) {
    await ctx.publish(WelcomeEmailQueued, {
      userId: ctx.payload.userId,
      email: ctx.payload.email,
    })
  }
}
```

## Points clés

- `defineEvent()` : nom stable, version, schéma TypeBox, exemples et validation
  avant publication.
- `UserRegistered.validate()` valide le corps HTTP : le contrat d'événement
  reste la source de vérité.
- `EventBus` est injecté dans un service ; le service ignore le transport.
- `@EventSubscriber()` et `@OnEvent()` sont découverts par le scanner
  (`*.event.ts`, `*.subscriber.ts`).
- Un événement dérivé publié avec `ctx.publish()` conserve `correlationId` et
  renseigne `causationId`.
- `idempotency: true` évite les effets de bord dupliqués ; `dlq: true` conserve
  l'enveloppe après épuisement des retries.
- La projection de lecture est reconstruite par les subscribers, pas écrite en
  dur dans le contrôleur.

## Configuration

```ts
events: {
  enabled: true,
  defaultTransport: "memory",
  retry: { attempts: 3, backoff: "exponential", baseDelayMs: 200, jitter: true },
  dlq: { enabled: true },
  idempotency: { enabled: true, ttlMs: 86_400_000 },
}
```

Le transport mémoire n'est **pas durable**. En production, utilisez Redis
Streams ou RabbitMQ. Voir [Transports d'événements](/docs/events-transports).

## CLI

```bash
bun raiton events list
bun raiton events inspect examples.user.registered
bun raiton events graph
bun raiton events dlq list
```

## Tests

```bash
bun run test
```

Les tests utilisent `createEventHarness` (`raiton/events`) et ne contactent
aucun broker : validation, chaîne avec causalité, idempotence, publication HTTP
et corps invalide traduit en `400 VALIDATION_ERROR`.

## Voir aussi

- [Runtime événementiel](/docs/events)
- [Fiabilité des événements](/docs/events-reliability)
- [Transports d'événements](/docs/events-transports)
- [raiton events](/docs/cli-events)
