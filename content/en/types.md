---
title: "Framework typings"
description: "Guide to Raiton public types: bootstrap, application, HTTP context, middleware, injection, plugins, configuration and utilities, explained simply."
section: reference
order: 53
since: "6.0"
---

The `raiton/types` package groups the framework's **public interfaces**. It lets
you type application code without depending on internal classes: entry point,
handlers, middleware, plugins, tasks, events, queues, CQRS, authentication and
GraphQL.

```ts
import type {
  ThreadInterface,
  ContextInterface,
  MiddlewareParametersInterface,
  PluginInterface,
} from "raiton/types"
import type { ApplicationInterface } from "raiton/types/application"
```

Every import on this page is a **type**: use `import type` so it disappears at
compile time and adds no runtime import.

:::note
A type describes a **shape**, a class provides an **implementation**. For
example, `ThreadInterface` describes what the bootstrapper receives, while
`Application` is the class you instantiate in `source/main.ts`.
:::

## Where to find what

| Import | Content |
|---|---|
| `raiton/types` | Public interfaces and type aliases (this page) |
| `raiton/contracts` | TypeBox schemas and `defineEvent`, `defineCommand`, `defineQuery` helpers |
| `raiton/framework` | Decorators, classes and runtime helpers |
| `raiton/core` | Core classes (`Application`, managers, buses) |

A few types are not re-exported by the `raiton/types` barrel and are imported
from their submodule:

```ts
import type { ApplicationInterface } from "raiton/types/application"
import type { IHttpResponse } from "raiton/types/http-responses"
import type { IScheme, ISchemeOptions } from "raiton/types/scheme"
import type { IAccessGuardDeclaration } from "raiton/types/access-guards"
```

A type is never mandatory to get started: decorators infer a lot. It becomes
useful as soon as you want to **name a contract** between two files, expose a
reusable function or avoid `any`.

## Choosing the right type

| Need | Type to use |
|---|---|
| Type `source/main.ts` | `ThreadInterface` |
| Describe an application | `ApplicationInterface` |
| Type a handler or middleware | `ContextInterface`, `MiddlewareParametersInterface` |
| Describe a plugin | `PluginInterface` or `PluginClassInterface` |
| Describe a configuration | `ConfigurableInterface` |
| Type a task or job | `TaskContextInterface`, `JobInterface` |
| Type an event | `EventDefinition`, `EventPayload`, `EventContextInterface` |
| Type a command or query | `CqrsContract`, `CqrsContextInterface` |
| Type an authenticated identity | `AuthPrincipal`, `AuthContextInterface` |
| Type a GraphQL resolver | `GraphQLContextInterface`, `GraphQLOperationDefinition` |
| Type a module | `ModuleDefinition`, `ModuleContext`, `ModuleHealth` |
| Type an agent or a tool | `AgentDefinition`, `AgentToolContext`, `AgentGuardrail` |
| Type an artifact hook | `ArtifactHookContext`, `HookableOptions` |
| Type a domain kit | `KitDefinition`, `KitResource` |
| Type an encrypted envelope | `VaultEnvelope`, `VaultService` |
| Type an application port | `NotifierPort`, `StoragePort`, `PortToken`, … |
| Model an HTTP response | `HttpResponseInterface` |

Types are grouped by domain:

- [Core and HTTP](/docs/types-core): bootstrap, application, context,
  middleware, controllers, injection, plugins and configuration;
- [Time and async](/docs/types-runtime): scheduler, job queues and events;
- [API and security](/docs/types-api): authentication, GraphQL, CQRS, MCP,
  CSRF, artifacts and responses;
- modules, agents, AI, vault, kits, hooks and ports: `ModuleDefinition`,
  `AiProvider`, `AgentDefinition`, `VaultEnvelope`, `KitDefinition`,
  `ArtifactHookContext`, `PORT_TOKENS`, importable from `raiton/types` or their
  submodule (`raiton/types/module`, `raiton/types/agent`, …).

## Bootstrap: `ThreadInterface`

`ThreadInterface` is the type of the parameter received by `source/main.ts`. It
carries the application, the runtime and the builder.

```ts
interface ThreadInterface {
  readonly appDir: string
  readonly builder: BuilderInterface
  application: ApplicationInterface | null
  runtime: RuntimeAdapterInterface | null
  runtimeServer: RuntimeServerInterface | null

  setup(options: ThreadSetupOptionsInterface): this
  run(): Promise<this>
  restart(): void
  stop(): void
  sleep(milliseconds: number): Promise<unknown>
  wait(condition: ThreadWaitCallable): Promise<void>
}
```

```ts
import type { ThreadInterface } from "raiton/types"
import { Application } from "raiton/core"
import { RuntimeType } from "raiton/framework"

export default async function main(thread: ThreadInterface) {
  const app = new Application({ port: 5711, prefix: "/api" })

  return await thread.setup({
    application: app,
    runtime: RuntimeType.Bun,
  }).run()
}
```

| Member | Role |
|---|---|
| `setup()` | Binds the application and runtime, then prepares the server |
| `run()` | Starts the server and blocks until shutdown |
| `restart()` / `stop()` | Restarts or stops cleanly |
| `sleep()` / `wait()` | Waits for a duration or a condition (tests, scripts) |

`ThreadSetupOptionsInterface` accepts `application` and an optional `runtime`
(`RuntimeType.Bun`, `Node` or `Deno`).

## Application

`ApplicationInterface` describes the application object that plugins and
middleware manipulate. It is imported from its submodule.

```ts
import type { ApplicationInterface } from "raiton/types/application"

interface ApplicationInterface {
  readonly config: ApplicationConfigInterface
  readonly hostname: string
  readonly https: HttpsConfigInterface | undefined
  readonly plugins: RegisteredPluginInterface[]

  setOption<K extends keyof ApplicationConfigInterface>(key: K, value: ApplicationConfigInterface[K]): this
  setOptions(options: ApplicationConfigInterface): this
  register(plugin: any): this
  unregister(plugin: string): this
  use(mw: any): this
  route(method: HttpMethod, path: string, handler: any, version?: string): this
  get/post/patch/put/delete/options/head/trace(path: string, handler: any, version?: string): this
  handle(req: any, reply: any): Promise<any>
}
```

`ApplicationConfigInterface` contains `workdir`, `hostname`, `port`,
`protocole`, `pathname`, `prefix`, `develop`, `verbose` and `https`. These are
runtime options, not the content of `raiton.config.ts` (see
`ConfigurableInterface` below).

## HTTP runtime

These types describe the server and the normalized request, whatever the
runtime.

```ts
interface RuntimeRequestInterface {
  method: string
  url: string
  headers: Headers
  body?: ReadableStream<Uint8Array> | Uint8Array | Record<string, any> | null
  query?: Record<string, any>
  params?: Record<string, any>
  file?: any
  files?: any
  remoteAddress?: string
  ip?: string
}

interface RuntimeReplyInterface {
  status(code: number): void
  header(name: string, value: string): void
  send(body: any): void
  text(text: string | Buffer): void
  json(data: any): void
  type(contentType: string): void
}
```

| Type | Role |
|---|---|
| `RuntimeInterface` | Runtime contract (`type`, `adapter()`, `createServer()`) |
| `RuntimeAdapterInterface` | Server factory for the current runtime |
| `RuntimeServerInterface` | `listen()`, `close()` and optional `handle()` |
| `RuntimeServerOptionsInterface` | Prefix and HTTPS options |
| `RuntimeHandlerCallable` | `(req, reply) => Promise<void>` signature |
| `RuntimeServerHttpsInterface` | HTTPS enablement and certificates |

## Context, handlers and middleware

`ContextInterface` is the most used type in application code: it represents an
in-flight request.

```ts
interface ContextInterface {
  req: RuntimeRequestInterface
  reply: RuntimeReplyInterface
  state: Record<string, any>

  decorate<T = any>(key: string, value: T): void
  get<T = any>(key: string): T
  send(body: any): void
}
```

| Member | Role |
|---|---|
| `req` | Method, URL, headers, body, query and params |
| `reply` | Status, headers and response sending |
| `state` | Data shared between middleware and handler |
| `decorate()` | Attach an immutable value to the context |
| `get()` | Read `state` or a decoration |
| `send()` | Send a raw response |

```ts
interface MiddlewareParametersInterface {
  context: RequestContext
  next: () => Promise<void>
}

type MiddlewareCallable = (parameters: MiddlewareParametersInterface) => Promise<any> | void
type MiddlewareType = MiddlewareCallable | MiddlewareSetupInterface
```

`MiddlewareSetupInterface` (`{ setup, name }`) lets you register a middleware
as an object. `MiddlewareNextCallable` is the type of `next()`.

```ts
type RouteHandlerCallable = (ctx: RequestContext) => Promise<any> | any

interface RouteDefinitionInterface {
  method: HttpMethod
  path: string
  version?: string
  handler: RouteHandlerCallable
}
```

## Controllers

Controller metadata types serve advanced decorators and tooling:

```ts
interface ControllerMetaInterface {
  prefix?: string
  routes: RouteMetaInterface[]
  middlewares: Record<string, MiddlewareCallable[]>
}

interface RouteMetaInterface {
  method: HttpMethod
  path: string
  propertyKey: string
}

interface ParamMetaInterface {
  index: number
  type: Parametrable
  key?: string
  callable?: (ctx: ContextInterface) => any
  metatype?: any
}
```

| Type | Role |
|---|---|
| `ControllerDecoratorCallable` | Transforms controller metadata |
| `RouteDecoratorCallable` | Receives controller, route and parameter index |
| `RouteDecoratorParametersInterface` | Shape passed to a route decorator |
| `RouteInteractionsSubscriber` | Target and property of a route interaction |
| `SocketMetaInterface` | Namespace and events of a socket |
| `SocketEventMetaInterface` | Name, property and type of a socket event |
| `SocketEventType` | `message`, `connect`, `disconnect` or `event` |
| `SocketDecoratorCallable` | Transforms socket metadata |

## Injection and lifecycle

```ts
interface ContainerDefinitionInterface<T = any> {
  name: string
  construct: ConstructorType<T>
  lifetime: LifetimeEnum
  instance?: any
  scope?: Symbol
  parameters?: any[]
  properties?: Map<string | symbol, any>
}
```

| Type | Role |
|---|---|
| `ConstructorType<T>` | `new (...args) => T`, used wherever a class is accepted |
| `OnInitInterface` | `onInit()` called after construction |
| `OnMountInterface` | `onMount()` called on mount |
| `OnUnmountInterface` | `onUnmount()` called on unmount |
| `GuardOptions` / `GuardDeclaration` | Name, handler and state of a guard |
| `GuardCallable` | `(parameters) => boolean \| Promise<boolean>` |

Most applications only use `@Injectable`, `@Inject` and
`ContainerDefinitionInterface` for introspection.

## Plugins

```ts
type PluginCallable = (scope: PluginScope) => Promise<void> | void

interface PluginInterface {
  name?: string
  setup: PluginCallable
}

interface PluginClassInterface {
  setup(scope: PluginScope): Promise<void> | void
}

type PluginConstructType = ConstructorType<PluginClassInterface>

interface PluginOptionsInterface {
  name?: string
}

interface RegisteredPluginInterface {
  name: string
  setup?: PluginCallable
  construct?: PluginConstructType
}
```

- `PluginInterface`: functional plugin created by `definePlugin()`.
- `PluginClassInterface`: class plugin decorated with `@Plugin()`.
- `PluginConstructType`: constructor accepted by `app.register()` and the
  bridge.
- `RegisteredPluginInterface`: shape exposed by `app.plugins` to debug.

See [Plugins](/docs/plugins) for scopes and `register()` vs `use()`.

## Configuration

`ConfigurableInterface` matches the content of `raiton.config.ts`.

```ts
interface ConfigurableInterface {
  rootDir: string
  version: string
  artifacts?: ArtifactsConfigInterface
  port?: number
  hostname?: string
  protocole?: "http" | "https"
  pathname?: string
  prefix?: string
  develop?: boolean
  verbose?: boolean
  https?: HttpsConfigInput
  observability?: ObservabilityConfigInterface
  validation?: ValidationConfigInterface
  shutdown?: ShutdownConfigInterface
  devPage?: DevPageConfigInterface
  mcp?: McpConfigInterface
  orm?: OrmType | OrmConfigInterface
  events?: EventsConfigInterface
  auth?: AuthConfigInterface
  graphql?: GraphQLConfigInterface
  bull?: QueuesConfigInterface
  cqrs?: CqrsConfigInterface
  debug?: DebugConfigInterface
  modules?: ModulesConfigInterface
  ai?: AiConfigInterface
  agents?: AgentsConfigInterface
  vault?: VaultConfigInterface
  kits?: KitsConfigInterface
  docs?: { dir?: string; lang?: "fr" | "en" }
}
```

Each block has its own interface: `ObservabilityConfigInterface`,
`ValidationConfigInterface`, `ShutdownConfigInterface`, `DevPageConfigInterface`,
`McpConfigInterface`, `DebugConfigInterface`, `OrmConfigInterface`,
`ArtifactsConfigInterface`, `EventsConfigInterface`, `AuthConfigInterface`,
`GraphQLConfigInterface`, `QueuesConfigInterface`, `CqrsConfigInterface`,
`ModulesConfigInterface`, `AiConfigInterface`, `AgentsConfigInterface`,
`VaultConfigInterface` and `KitsConfigInterface`.

`OrmType` is the union `"prisma" | "drizzle" | "typeorm" | "kysely" |
"sequelize"`. See [Configuration](/docs/configuration) for validation and
[ORM](/docs/orm) for `getOrm()`.

## Modules, agents, AI, vault, kits and ports

Ecosystem surfaces have their own types, all exported by `raiton/types`:

| Domain | Types |
|---|---|
| Modules | `ModuleStatus`, `ModuleCapabilityDefinition`, `ModuleHealth`, `ModuleAdapter`, `ModuleConfig`, `ModuleServiceLocator`, `ModuleContext`, `ModuleAdapterFactory`, `ModuleDefinition`, `ModuleState`, `ModuleInstallResult`, `ModuleManagerOptions` |
| AI | `AiRole`, `AiMessage`, `AiToolCall`, `AiToolDefinition`, `AiToolContext`, `AiUsage`, `AiModelInfo`, `AiChatRequest`, `AiChatResponse`, `AiEmbeddingRequest`, `AiEmbeddingResponse`, `AiStreamChunk`, `AiProvider`, `AiProviderContext`, `AiProviderRegistration`, `AiUsageRecord`, `AiUsageStore` |
| Agents | `AgentMemory`, `AgentGuardrailContext`, `AgentGuardrailResult`, `AgentGuardrail`, `AgentDefinition`, `AgentRunOptions`, `AgentStep`, `AgentRunResult`, `AgentTraceEvent`, `AgentRuntimeOptions`, `AgentToolRegistryLike`, `AgentStore`, `AgentToolContext` |
| Vault | `VaultKeyStatus`, `VaultKeyRecord`, `VaultKeyMaterial`, `VaultKeyProvider`, `VaultEnvelope`, `VaultEncryptOptions`, `VaultSignOptions`, `VaultConfig`, `VaultHealth`, `VaultService`, `EncryptedFieldOptions` |
| Kits | `KitResourceKind`, `KitResource`, `KitCapability`, `KitDefinition`, `KitContext`, `KitScaffoldFile`, `KitScaffold`, `KitState` |
| Hooks | `LifecycleHookName`, `ArtifactHookPhase`, `ArtifactHookDecoratorName`, `ExceptionPolicy`, `ArtifactHookPhaseOptions`, `ArtifactHookMethodOptions`, `HookableOptions`, `HookForOptions`, `HookableMetadata`, `ArtifactHookMethodMetadata`, `HookForMetadata`, `ArtifactHookContext`, `ArtifactHookHandler`, `ArtifactHookDefinition`, `HookDiagnosticSeverity`, `HookDiagnostic`, `LifecycleHookManifestEntry`, `ArtifactHookManifestEntry`, `HooksManifest`, `LifecycleHookOptions`, `LifecycleHookRegistration`, `ArtifactHookCapabilities` |
| Ports | `PortToken`, `NotifierPort`, `NotificationMessage`, `NotificationReceipt`, `StoragePort`, `StoredObject`, `SearchPort`, `SearchDocument`, `SearchHit`, `PaymentsPort`, `PaymentIntent`, `WorkflowPort`, `WorkflowRun`, `WebhooksPort`, `WebhookDelivery`, `FlagsPort`, `FlagContext`, `TranslatorPort`, `AnalyticsPort`, `IntegrationsPort`, `IntegrationConnector` |

The matching configuration types (`ModulesConfigInterface`,
`AiConfigInterface`, `AiProviderConfigInterface`, `AgentsConfigInterface`,
`VaultConfigInterface`, `KitsConfigInterface`) are described in
[Configuration](/docs/configuration).

## Builder and utilities

| Type | Role |
|---|---|
| `BuilderInterface` | Compilation and serverless boot (`prepare()`, `boot()`, `source`, `out`) |
| `BuilderConfigInterface` | `serve`, `hmr`, `compile`, `events`, `json` |
| `BuilderBootCallableType` | Builder boot callable |
| `BuilderHMRDeclarationInterface` | HMR declaration (`filename`, `channel`, `artifactType`) |
| `ThreadOptionsInterface` | Thread `serve` and `events` |
| `ThreadWaitCallable` | Wait condition returning a boolean |
| `RaitonSignalMapInterface` | HMR channels (`hmr:artifact`, `hmr:di`, `hmr:plugin`, …) |
| `ArtifactEntry` | Artifact cache entry (`id`, `timestamp`, `size`) |
| `StartCommandOptionsInterface` | `start` options (`worker`, `json`) |
| `BuildCommandOptionsInterface` | `build` options (`bootstrap`, `json`) |
| `ParseableType` | JSON-serializable value (`string`, `number`, `boolean`, `null`, arrays, objects) |
| `ParseableEntriesType` | `Record<string, ParseableType>` |
| `GenericValueType` / `GenericValuesType` | Generic value families |
| `StringType` / `StringableType` | String-convertible values |
| `FileStatInfoInterface` | Absolute/relative path, directory and file |
| `FileSizeFormatedInterface` | Size plus readable unit |
| `ServerInterface` | `os`, `arch`, `ip`, `port` options |
| `EncryptionResultType` | Encrypted result (string) |
| `DerivationOptionsInterface` | PBKDF2 options (`salt`, `iterations`, `keylen`, `digest`) |
| `ScryptOptionsInterface` | scrypt options (`cost`, `blockSize`, `parallelization`) |

## Best practices

- Use `import type` for every type.
- Type `source/main.ts` with `ThreadInterface` and handlers with
  `ContextInterface` when you want explicitness.
- Do not reimplement `PluginInterface`: `definePlugin()` and `@Plugin()` already
  produce the right shape.
- Prefer types inferred from TypeBox contracts (`Infer`, `Static`) for business
  payloads.
- In tests, inject minimal shapes that satisfy the interface rather than
  building the whole application.

## See also

- [Core and HTTP](/docs/types-core)
- [Time and async](/docs/types-runtime)
- [API and security](/docs/types-api)
- [Decorators](/docs/decorators)
- [Configuration](/docs/configuration)
- [Contracts](/docs/contracts)
