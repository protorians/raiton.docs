---
title: "Application ports"
description: "Depend on stable contracts between the application and ecosystem modules: notifications, storage, search, payments, workflow, webhooks, flags, translation, analytics and integrations."
section: fonctionnalites
order: 49
since: "6.20"
---

A **port** is a stable interface between your application and an optional
ecosystem module (`@raiton/notify`, `@raiton/storage`, `@raiton/search`, …). The
module implements the port and registers it in the service locator; your code
depends on the contract, never on the concrete provider. You can swap a backend
without touching the domain.

Ports are provided by `raiton/framework` (the `PORT_TOKENS` constant) and
`raiton/types` (the interfaces). The framework ships **no implementation**:
they belong to modules.

## Resolving a port

A module exposes a port through the shared locator. Application code reads it by
token:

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

The module implements the contract and registers the instance from `setup()`:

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

## Tokens and contracts

`PORT_TOKENS` groups the ten canonical tokens. `PortToken` is the union of their
values.

| Token | Interface | Role |
|---|---|---|
| `PORT_TOKENS.notifier` | `NotifierPort` | Email, SMS, push and in-app notifications |
| `PORT_TOKENS.storage` | `StoragePort` | Binary objects: upload, read, signed URL, listing |
| `PORT_TOKENS.search` | `SearchPort` | Document indexing and search |
| `PORT_TOKENS.payments` | `PaymentsPort` | Payment intents, refunds and lookup |
| `PORT_TOKENS.workflow` | `WorkflowPort` | Start, signal and cancel workflows |
| `PORT_TOKENS.webhooks` | `WebhooksPort` | Webhook delivery, replay and history |
| `PORT_TOKENS.flags` | `FlagsPort` | Feature flags and typed values |
| `PORT_TOKENS.translator` | `TranslatorPort` | Translation, current locale and scoped locale |
| `PORT_TOKENS.analytics` | `AnalyticsPort` | Analytics events and identification |
| `PORT_TOKENS.integrations` | `IntegrationsPort` | Third-party connectors and authenticated calls |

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

`sendMany` must preserve message order and return one receipt per message.

## Storage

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

`url()` returns an access URL; `expiresIn` is expressed in seconds.

## Search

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

Each index is named (`products`, `articles`, …) and isolated from the others.

## Payments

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

Amounts are integers in the currency's minor unit (cents).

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

The webhooks port covers **outgoing** webhooks; incoming webhooks remain HTTP
routes protected by a signature.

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

## Translation

```ts
interface TranslatorPort {
  translate(key: string, params?: Record<string, unknown>, locale?: string): string
  has(key: string, locale?: string): boolean
  locale(): string
  withLocale<T>(locale: string, callback: () => T): T
}
```

`withLocale()` scopes the locale change to the callback.

## Analytics

```ts
interface AnalyticsPort {
  track(event: string, properties?: Record<string, unknown>, context?: FlagContext): void | Promise<void>
  identify(userId: string, traits?: Record<string, unknown>): void | Promise<void>
  flush(): void | Promise<void>
}
```

## Integrations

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

Each connector encapsulates the provider's authentication, base URL and retry
rules. Secrets stay in the module, ideally protected by the
[vault](/docs/vault).

## Ports, modules and kits

- A port is a **passive contract**: it does not register itself.
- A module declares its dependencies through `requires` and registers its ports
  in `setup()` with `context.services.set(...)`.
- The [locator](/docs/modules#lifecycle) is shared by all modules; a missing
  token means the capability is not installed.
- A [domain kit](/docs/kits) assembles the modules that provide the ports and
  declares the domain resources that consume them.

## See also

- [Modules and capabilities](/docs/modules)
- [Domain kits](/docs/kits)
- [Framework types](/docs/types)
- [Dependency injection](/docs/injection)
- [Vault and envelope encryption](/docs/vault)
