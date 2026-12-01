---
title: "Core and HTTP typings"
description: "Type the Raiton bootstrap, applications, HTTP contexts, middleware, controllers, injection, plugins, builder and configuration."
section: reference
order: 54
since: "6.0"
---

This page details the core types: those you meet in `source/main.ts`,
controllers, middleware, plugins and `raiton.config.ts`. For the general map,
start with [Framework typings](/docs/types).

## Bootstrap and application

`ThreadSetupOptionsInterface` describes the `thread.setup()` call:

```ts
interface ThreadSetupOptionsInterface {
  application: ApplicationInterface
  runtime?: RuntimeType
}
```

`RuntimeType` is an enumeration:

```ts
enum RuntimeType {
  Bun = "bun",
  Node = "node",
  Deno = "deno",
}
```

A typed entry point, without `any`:

```ts
import type { ThreadInterface } from "raiton/types"
import { Application } from "raiton/core"
import { RuntimeType } from "raiton/framework"

export default async function main(thread: ThreadInterface) {
  const app = new Application({ port: 5711, prefix: "/api" })

  return await thread.setup({ application: app, runtime: RuntimeType.Bun }).run()
}
```

`ApplicationInterface` is deliberately structural: any object exposing the same
methods can replace `Application` in a test.

```ts
import type { ApplicationInterface } from "raiton/types/application"

function mountHealth(app: ApplicationInterface) {
  app.get("/health", () => ({ status: "ok" }))
}
```

## Request and response

`ContextInterface` combines a normalized request and response. Use it when you
write a handler outside a decorator or a reusable function.

```ts
import type { ContextInterface } from "raiton/types"

export function requestId(context: ContextInterface): string {
  return context.get<string>("requestId") ?? "anonymous"
}
```

`RuntimeRequestInterface` and `RuntimeReplyInterface` are the low-level bricks.
They remain useful for a runtime adapter or a middleware that writes the
response directly.

```ts
import type {
  RuntimeAdapterInterface,
  RuntimeHandlerCallable,
  RuntimeServerInterface,
} from "raiton/types"

export function createAdapter(): RuntimeAdapterInterface {
  return {
    createServer(handler: RuntimeHandlerCallable): RuntimeServerInterface {
      return {
        async listen(port, hostname) {
          // start a native server
        },
        async close() {
          // close the server
        },
      }
    },
  }
}
```

## Middleware and hooks

```ts
import type {
  MiddlewareParametersInterface,
  MiddlewareType,
} from "raiton/types"

export const timing: MiddlewareType = async ({
  context,
  next,
}: MiddlewareParametersInterface) => {
  const start = performance.now()
  await next()
  context.reply.header("x-duration", String(performance.now() - start))
}
```

| Type | Role |
|---|---|
| `MiddlewareParametersInterface` | `{ context, next }` |
| `MiddlewareCallable` | Middleware function |
| `MiddlewareSetupInterface` | `{ setup, name }` object |
| `MiddlewareType` | Function or object union |
| `HookNameType` | `onRequest`, `preParsing`, `preHandler`, `onSend`, `onResponse` |
| `HookHandlerCallable` | `(ctx) => void \| Promise<void>` |

Hooks do not control the flow: they observe or enrich the context. A middleware
decides whether to call `next()` or stop the request.

## Controllers and parameters

Decorators fill typed metadata. These types serve custom decorators and tools
that inspect controllers:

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

```ts
import type { ControllerDecoratorCallable } from "raiton/types"

export const traceController: ControllerDecoratorCallable = (metadata) => {
  metadata.routes = metadata.routes.map((route) => ({
    ...route,
    path: route.path.startsWith("/") ? route.path : `/${route.path}`,
  }))
}
```

## Dependency injection

`ContainerDefinitionInterface` describes a container entry. Most of the time you
only write the class:

```ts
import { Injectable, Inject } from "raiton/framework"

@Injectable()
export class UsersService {
  constructor(@Inject("database") private readonly db: Database) {}

  find(id: string) {
    return this.db.users.find(id)
  }
}
```

| Type | Role |
|---|---|
| `ConstructorType<T>` | Generic constructor |
| `ContainerDefinitionInterface<T>` | Name, constructor, lifetime, instance, parameters |
| `OnInitInterface` | `onInit()` after construction |
| `OnMountInterface` | `onMount()` on mount |
| `OnUnmountInterface` | `onUnmount()` on unmount |
| `GuardOptions` | `{ name, handler }` |
| `GuardDeclaration` | `GuardOptions` plus `enabled` |
| `GuardCallable` | Boolean decision from the context |

## Plugins

A functional plugin and a class plugin share the same `setup` contract, but not
the same constructor:

```ts
import type {
  PluginClassInterface,
  PluginInterface,
  PluginConstructType,
  RegisteredPluginInterface,
} from "raiton/types"

const functional: PluginInterface = {
  name: "audit",
  setup(scope) {
    scope.addHook("onResponse", async (ctx) => {
      ctx.state.audited = true
    })
  },
}

class AuditPlugin implements PluginClassInterface {
  setup(scope) {
    scope.get("/plugin/health", () => ({ ok: true }))
  }
}

const construct: PluginConstructType = AuditPlugin
```

`RegisteredPluginInterface` is the view exposed by `app.plugins`: it contains
the name, the optional `setup` and the original constructor. It serves debug and
inventory tooling, not registration.

## Detailed configuration

`ConfigurableInterface` is the root type. Sub-interfaces compose:

| Interface | Main fields |
|---|---|
| `ObservabilityConfigInterface` | `mode`, `metricsPath`, `otelEndpoint`, `requestIdHeader`, `serviceName` |
| `ValidationConfigInterface` | `responses` (`boolean \| "auto"`) |
| `ShutdownConfigInterface` | `timeoutMs` |
| `DevPageConfigInterface` | `enabled`, `path` |
| `McpConfigInterface` | `exposeDestructive`, `rateLimitPerMinute` |
| `DebugConfigInterface` | `enabled`, `journal`, `http`, `mcp`, `replay` |
| `ArtifactsConfigInterface` | `types`, `bridge`, `packages`, `packageAllowlist` |
| `OrmConfigInterface` | `type`, `directory`, `token`, `connectionStringEnv` |

Debug decomposes further:

```ts
interface DebugConfigInterface {
  enabled?: boolean
  journal?: {
    enabled?: boolean
    capacity?: number
    maxBodyBytes?: number
    capture?: "off" | "metadata" | "full"
    ttlMs?: number
    sampleRate?: number
    redact?: string[]
  }
  http?: {
    enabled?: boolean
    basePath?: string
    loopbackOnly?: boolean
    tokenEnv?: string
  }
  mcp?: { enabled?: boolean; path?: string }
  replay?: { allowUnsafeMethods?: boolean }
}
```

A typed configuration object:

```ts
import type { ConfigurableInterface } from "raiton/types"

const config: ConfigurableInterface = {
  rootDir: "./source",
  version: "1.0.0",
  port: 5711,
  orm: "prisma",
  observability: { mode: "metrics", metricsPath: "/metrics" },
  shutdown: { timeoutMs: 10_000 },
  devPage: { enabled: true, path: "/__dev" },
  mcp: { exposeDestructive: false, rateLimitPerMinute: 60 },
}
```

The type is structural: a `raiton.config.ts` exporting this object is validated
field by field at startup.

## Builder and scripts

`BuilderInterface` serves scripts and tooling that compile or boot without the
CLI:

```ts
interface BuilderInterface {
  readonly workdir: string
  readonly options: BuilderConfigInterface
  readonly source: string | null
  readonly out: string | null
  readonly bootstrapper: string | null
  readonly bootstrapperFile: string | null

  prepare(): Promise<this>
  boot(): Promise<any>
}
```

`BuilderConfigInterface` accepts `serve`, `hmr`, `compile`, `events` and `json`.
`BuilderHMRDeclarationInterface` describes a reload (`filename`, `timestamp`,
`channel`, `artifactType`).

## Utilities

| Type | What it is for |
|---|---|
| `ParseableType` | Valid JSON content |
| `ParseableEntriesType` | Object of JSON values |
| `GenericValueType` | `string`, `int`, `bigInt`, `float`, `boolean` |
| `GenericValuesType` | Adds `array`, `object`, `function`, `undefined` |
| `StringType` / `StringableType` | Displayable or string-convertible values |
| `FileStatInfoInterface` | Result of a file scan |
| `FileSizeFormatedInterface` | Size and unit |
| `ServerInterface` | Server system options |
| `DerivationOptionsInterface` | PBKDF2 (`salt`, `iterations`, `keylen`, `digest`) |
| `ScryptOptionsInterface` | scrypt (`cost`, `blockSize`, `parallelization`) |

These types are rarely needed day to day, but they prevent reinventing
signatures in shared helpers.

## See also

- [Framework typings](/docs/types)
- [Time and async](/docs/types-runtime)
- [API and security](/docs/types-api)
- [Dependency injection](/docs/injection)
- [Middleware](/docs/middleware)
- [Configuration](/docs/configuration)
