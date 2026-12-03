---
title: "Ports applicatifs"
description: "Dépendre de contrats stables entre l'application et les modules d'écosystème : notifications, stockage, recherche, paiements, workflow, webhooks, flags, traduction, analytics et intégrations."
section: fonctionnalites
order: 49
since: "6.20"
---

Un **port** est une interface stable entre votre application et un module
optionnel de l'écosystème (`@raiton/notify`, `@raiton/storage`, `@raiton/search`,
…). Le module implémente le port et l'enregistre dans le locator de services ;
votre code dépend du contrat, jamais du fournisseur concret. Vous pouvez ainsi
remplacer un backend sans toucher au domaine.

Les ports sont fournis par `raiton/framework` (constante `PORT_TOKENS`) et
`raiton/types` (interfaces). Le framework ne livre **aucune implémentation** :
elles appartiennent aux modules.

## Résoudre un port

Un module expose un port dans le locator partagé. Le code applicatif le lit par
son jeton :

```ts
import { ModuleManager, PORT_TOKENS } from "raiton/framework"
import type { NotifierPort } from "raiton/types"

const notifier = ModuleManager.current.locator.get<NotifierPort>(PORT_TOKENS.notifier)

if (!notifier) {
  throw new Error("The notify module is not installed")
}

await notifier.send({
  to: "user@example.com",
  channel: "email",
  subject: "Welcome",
  body: "Your account is ready.",
})
```

Le module implémente le contrat et enregistre l'instance dans son `setup()` :

```ts
import { defineModule, PORT_TOKENS } from "raiton/framework"
import type { NotifierPort } from "raiton/types"

export const notify = defineModule({
  name: "notify",
  capabilities: [{ name: "email", default: true }],
  setup(context) {
    const notifier: NotifierPort = new MyEmailNotifier(context.config.options)
    context.services.set(PORT_TOKENS.notifier, notifier)
  },
})
```

## Jetons et contrats

`PORT_TOKENS` regroupe les dix jetons canoniques. `PortToken` est l'union de
leurs valeurs.

| Jeton | Interface | Rôle |
|---|---|---|
| `PORT_TOKENS.notifier` | `NotifierPort` | Envoi d'e-mails, SMS, push et notifications in-app |
| `PORT_TOKENS.storage` | `StoragePort` | Objets binaires : upload, lecture, URL signée, listing |
| `PORT_TOKENS.search` | `SearchPort` | Index et recherche de documents |
| `PORT_TOKENS.payments` | `PaymentsPort` | Intents de paiement, remboursements et lecture |
| `PORT_TOKENS.workflow` | `WorkflowPort` | Démarrage, signalement et annulation de workflows |
| `PORT_TOKENS.webhooks` | `WebhooksPort` | Livraison, rejeu et historique de webhooks |
| `PORT_TOKENS.flags` | `FlagsPort` | Feature flags et valeurs typées |
| `PORT_TOKENS.translator` | `TranslatorPort` | Traduction, locale courante et portée locale |
| `PORT_TOKENS.analytics` | `AnalyticsPort` | Événements analytics et identification |
| `PORT_TOKENS.integrations` | `IntegrationsPort` | Connecteurs tiers et appels authentifiés |

## Notifications

```ts
interface NotificationMessage {
  to: string | string[]
  channel: "email" | "sms" | "push" | "in-app" | string
  subject?: string
  body: string
  template?: string
  data?: Record<string, unknown>
  locale?: string
  metadata?: Record<string, unknown>
}

interface NotificationReceipt {
  id: string
  channel: string
  status: "queued" | "sent" | "failed" | "suppressed"
  provider?: string
  error?: string
}

interface NotifierPort {
  send(message: NotificationMessage): Promise<NotificationReceipt>
  sendMany(messages: NotificationMessage[]): Promise<NotificationReceipt[]>
}
```

`sendMany` doit préserver l'ordre des messages et renvoyer un reçu par message.

## Stockage

```ts
interface StoredObject {
  key: string
  url?: string
  size?: number
  contentType?: string
  metadata?: Record<string, unknown>
}

interface StoragePort {
  put(
    key: string,
    body: Uint8Array | string,
    options?: { contentType?: string; metadata?: Record<string, unknown> },
  ): Promise<StoredObject>
  get(key: string): Promise<Uint8Array>
  delete(key: string): Promise<boolean>
  url(key: string, options?: { expiresIn?: number }): Promise<string>
  list(prefix?: string): Promise<StoredObject[]>
}
```

`url()` renvoie une URL d'accès ; `expiresIn` est exprimé en secondes.

## Recherche

```ts
interface SearchDocument {
  id: string
  [key: string]: unknown
}

interface SearchHit<T = SearchDocument> {
  document: T
  score?: number
  highlights?: Record<string, string[]>
}

interface SearchPort {
  index(name: string, documents: SearchDocument[]): Promise<void>
  delete(name: string, ids: string[]): Promise<void>
  search<T = SearchDocument>(
    name: string,
    query: string,
    options?: { filter?: Record<string, unknown>; limit?: number },
  ): Promise<SearchHit<T>[]>
}
```

Chaque index est nommé (`products`, `articles`, …) et isolé des autres.

## Paiements

```ts
interface PaymentIntent {
  id: string
  amount: number
  currency: string
  status: "requires-payment" | "processing" | "succeeded" | "failed" | "refunded" | string
  customerId?: string
  metadata?: Record<string, unknown>
}

interface PaymentsPort {
  createIntent(input: {
    amount: number
    currency: string
    customerId?: string
    metadata?: Record<string, unknown>
  }): Promise<PaymentIntent>
  refund(intentId: string, amount?: number): Promise<PaymentIntent>
  getIntent(intentId: string): Promise<PaymentIntent | undefined>
}
```

Les montants sont des entiers dans l'unité minimale de la devise (centimes).

## Workflows

```ts
interface WorkflowRun {
  id: string
  workflow: string
  status: "pending" | "running" | "succeeded" | "failed" | "compensated" | string
  input?: unknown
  output?: unknown
  error?: string
}

interface WorkflowPort {
  start(workflow: string, input?: unknown): Promise<WorkflowRun>
  signal(runId: string, name: string, payload?: unknown): Promise<WorkflowRun>
  cancel(runId: string): Promise<WorkflowRun>
  get(runId: string): Promise<WorkflowRun | undefined>
}
```

## Webhooks

```ts
interface WebhookDelivery {
  id: string
  endpoint: string
  event: string
  status: "pending" | "delivered" | "failed" | "replayed" | string
  attempts: number
  lastError?: string
}

interface WebhooksPort {
  deliver(event: string, payload: unknown, options?: { endpoint?: string }): Promise<WebhookDelivery>
  replay(deliveryId: string): Promise<WebhookDelivery>
  list(event?: string): Promise<WebhookDelivery[]>
}
```

Le port webhooks concerne les **webhooks sortants** ; les webhooks entrants
restent des routes HTTP protégées par signature.

## Feature flags

```ts
interface FlagContext {
  userId?: string
  organizationId?: string
  tenantId?: string
  attributes?: Record<string, unknown>
}

interface FlagsPort {
  isEnabled(flag: string, context?: FlagContext): boolean | Promise<boolean>
  value<T = unknown>(flag: string, fallback: T, context?: FlagContext): T | Promise<T>
  list(): Promise<string[]>
}
```

## Traduction

```ts
interface TranslatorPort {
  translate(key: string, params?: Record<string, unknown>, locale?: string): string
  has(key: string, locale?: string): boolean
  locale(): string
  withLocale<T>(locale: string, callback: () => T): T
}
```

`withLocale()` limite le changement de locale à la portée du callback.

## Analytics

```ts
interface AnalyticsPort {
  track(event: string, properties?: Record<string, unknown>, context?: FlagContext): void | Promise<void>
  identify(userId: string, traits?: Record<string, unknown>): void | Promise<void>
  flush(): void | Promise<void>
}
```

## Intégrations

```ts
interface IntegrationConnector {
  readonly name: string
  readonly provider: string
  authorize?(input: { redirectUri?: string; scopes?: string[] }): Promise<{ url: string; state?: string }>
  request<T = unknown>(input: {
    method: string
    path: string
    body?: unknown
    headers?: Record<string, string>
    query?: Record<string, unknown>
  }): Promise<T>
  health?(): Promise<{ status: "ok" | "degraded" | "down"; message?: string }>
}

interface IntegrationsPort {
  get(name: string): IntegrationConnector | undefined
  list(): IntegrationConnector[]
}
```

Chaque connecteur encapsule l'authentification, la base URL et les règles de
retry du fournisseur. Les secrets restent côté module, idéalement protégés par le
[vault](/docs/vault).

## Ports, modules et kits

- Un port est **un contrat passif** : il ne s'enregistre pas lui-même.
- Un module déclare ses dépendances avec `requires` et enregistre ses ports dans
  `setup()` via `context.services.set(...)`.
- Le [locator](/docs/modules#cycle-de-vie) est partagé par tous les modules ; un
  jeton absent signifie que la capacité n'est pas installée.
- Un [kit métier](/docs/kits) assemble les modules qui fournissent les ports et
  déclare les ressources du domaine qui les consomment.

## Voir aussi

- [Modules et capabilities](/docs/modules)
- [Kits métier](/docs/kits)
- [Types du framework](/docs/types)
- [Injection de dépendances](/docs/injection)
- [Vault et chiffrement d'enveloppe](/docs/vault)
