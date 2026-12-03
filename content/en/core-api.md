---
title: "Core API"
description: "Reference for the classes and functions of raiton/core: Application, RaitonThread, Router, Injection, PluginScope and managers."
section: reference
order: 51
since: "6.0"
---

The classes in `raiton/core` form the foundation of the framework. Most are used
indirectly, but they remain accessible for advanced cases.

:::note
`CacheManager` appeared in 6.7, `SchedulerManager` in 6.8, `EventBus` and
`EventBusManager` in 6.13. `AuthManager`, `GraphQLRegistry`,
`GraphQLExecutor`, `QueueManager` and the CQRS buses arrive in 6.17. Managers
share the same `configure()` API where applicable. `ModuleManager`,
`AgentRuntime`, `VaultRuntime`, `KitRegistry` and the artifact hook registry
arrive in 6.20.
:::

## Application

```ts
import { Application } from "raiton/core"

const app = new Application({ port: 5711, prefix: "/api" })
```

| Member | Role |
|---|---|
| `config` | Effective configuration |
| `version` | Project version |
| `hostname` | Computed full URL |
| `setOption(key, value)` | Change an option |
| `setOptions(options)` | Change several options |
| `register(plugin)` | Register a plugin |
| `use(mw)` | Add a middleware |
| `route(method, path, handler, version?)` | Add a route |
| `get/post/put/patch/delete/options/head/trace` | Shortcuts |
| `handle(req, reply)` | Internal entry point |

`Application.container` points to `Injection`.

## RaitonConfig

```ts
import { RaitonConfig } from "raiton/core"

const port = RaitonConfig.get("port")
const orm = RaitonConfig.getOrm()
// {type: "prisma", directory: "source/database", token: "prisma", connectionStringEnv: "DATABASE_URL"}
```

`getOrm()` resolves the `orm` configuration (name or detailed object) with
defaults. An unknown ORM, an object without `type` or an absolute/out-of-project
directory blocks loading. See [Configuration](/docs/configuration) and
[ORM and persistence](/docs/orm).

## RaitonThread

```ts
import { RaitonThread } from "raiton/core"
```

| Member | Role |
|---|---|
| `RaitonThread.current` | Active instance |
| `application` | Associated application |
| `runtime` | Runtime adapter |
| `runtimeServer` | Current server |
| `setup({ application, runtime })` | Prepare the thread |
| `run()` | Scan and start |
| `stop()` | Graceful shutdown |
| `restart()` | Restart the process |
| `sleep(ms)` / `wait(condition)` | Wait utilities |

## Router

```ts
import { Router, RouteMatcher, createHandler } from "raiton/core"

const router = new Router()
router.add("GET", "/users/:id", handler)
const match = router.match("GET", "/users/42")
// { route, parameters: { "0": "42" } }
```

| Method | Role |
|---|---|
| `add(method, path, handler, version?)` | Add a route |
| `match(method, path)` | Find a route |
| `getRoutes()` | All routes |

The `RouteMatcher` gives priority to static segments over parameters.

## Injection

```ts
import { Injection } from "raiton/core"
import { LifetimeEnum } from "@protorians/core"

Injection.registry("users", UsersService, LifetimeEnum.SINGLETON)
Injection.get<UsersService>("users")
```

| Method | Role |
|---|---|
| `registry(name, construct, lifetime?, scope?)` | Register |
| `get(name, scope?)` | Resolve |
| `has(name)` | Check |
| `resolve(construct)` | Resolve a constructor |
| `clear()` | Empty |
| `shutdown()` | `onUnmount()` then empty |
| `getDependents(name)` | Direct dependents |
| `registerArtifactPath(name, path)` | Artifact path |

## PluginScope

```ts
import { PluginScope, definePlugin } from "raiton/core"
```

| Member | Role |
|---|---|
| `router` | Shared router |
| `middleware` | Shared pipeline |
| `hooks` | Shared hooks |
| `use(mw)` | Middleware or plugin |
| `register(plugin)` | Plugin with child scope |
| `route(...)` | Add a route |
| `addHook(name, fn)` | Add a hook |

```ts
export const plugin = definePlugin((scope) => {
  scope.get("/status", () => ({ ok: true }))
  scope.addHook("onResponse", async (ctx) => {})
}, "status")
```

## SchedulerManager

```ts
import { SchedulerManager } from "raiton/core"

const scheduler = SchedulerManager.current

scheduler.dispatch("email:welcome", { to: "a@b.c" })
scheduler.enqueue("email:welcome", { to: "a@b.c" })
scheduler.pause("job")
scheduler.resume("job")
scheduler.cancel("job")
scheduler.getJobs()
```

Backends: `MemoryQueueBackend`, `RedisQueueBackend`, `RabbitMqQueueBackend`.

## EventBus and EventBusManager

```ts
import { EventBus, EventBusManager } from "raiton/core"
import { UserCreated } from "../events/user-created.event"

const bus = EventBus.current
await bus.publish(UserCreated, { userId: "u1", email: "a@b.co" })
await bus.publishLater(UserCreated, payload, 5_000)

EventBusManager.current.registerTransport("memory", transport)
EventBusManager.current.registerOutboxStore(new MemoryOutboxStore())
await EventBusManager.current.stop()
```

`EventBus` is the injectable facade; `EventBusManager` owns transports,
subscribers, DLQ, idempotency and outbox. See [Event runtime](/docs/events).

## AuthManager and AuthRegistry

```ts
import { AuthManager, AuthRegistry } from "raiton/core"

await AuthManager.current.configureFromProject()
AuthManager.current.register(strategy)
AuthRegistry.list()
AuthRegistry.disable("api-key")
```

`AuthManager` owns configuration, decisions (`ensure`, `authorize`), sessions
and metrics. `AuthRegistry` lists, enables, disables and replaces strategies.
See [Passport authentication](/docs/authentication).

## GraphQLRegistry

```ts
import { GraphQLRegistry } from "raiton/core"

GraphQLRegistry.operations()
GraphQLRegistry.resolvers()
GraphQLRegistry.sdl()
GraphQLRegistry.hash()
GraphQLRegistry.snapshot()
```

The registry produces the SDL, hash and inventory consumed by the manifest and
`raiton graphql`. See [GraphQL API](/docs/graphql).

## QueueManager and QueueRegistry

```ts
import { QueueManager, QueueRegistry } from "raiton/core"

const manager = QueueManager.current
await manager.configureFromProject()
manager.service("emails")
await manager.start()
await manager.stop()
await manager.health()

QueueRegistry.queues()
QueueRegistry.processors()
```

`QueueManager` creates the backend, starts workers, drains on shutdown and
exposes metrics. `QueueRegistry` registers queues and processors. See
[Bull/BullMQ job queues](/docs/queues).

## CQRS

```ts
import {
  CommandBus,
  QueryBus,
  CqrsRegistry,
  commandBus,
  queryBus,
  executeCqrsAsync,
  getCqrsAsyncResult,
  publishDomainEvent,
  createCqrsHarness,
} from "raiton/core"

await commandBus.execute(CreateUser, input)
await queryBus.execute(GetUser, { id })
CqrsRegistry.handlers("command")
```

`CommandBus` and `QueryBus` execute validated contracts, `CqrsRegistry` holds
contracts and handlers, and the helpers cover async execution, domain events
and tests. See [CQRS](/docs/cqrs).

## CacheManager

```ts
import { CacheManager } from "raiton/framework"

CacheManager.configure({ ttl: 30_000, maxEntries: 5_000 })
CacheManager.invalidateRoute("/api/users")
CacheManager.clear()
```

## HealthCheckManager

```ts
import { HealthCheckManager } from "raiton/framework"

HealthCheckManager.configure({ checks: [] })
HealthCheckManager.registerCustomHandler((ctx) => ({ ok: true }))
```

## Artifacts

```ts
import { Artifacts } from "raiton/framework"

Artifacts.registerMany("command", "event")
Artifacts.is("users.controller.ts") // true
Artifacts.reload(module, filename)
```

Default types: `service`, `provider`, `type`, `interface`, `repository`,
`database`, `util`, `source`, `controller`, `socket`, `middleware`, `hook`,
`plugin`, `event`, `listener`, `validator`, `strategy`, `resolver`, `processor`,
`command-handler`, `query-handler`, `cqrs-handler`, `auth-strategy`, `use-case`,
`dto`, `entity`, `model`, `schema`, `mcp`, `scheduler`, `module`, `agent`, `kit`,
`hook`.

## Modules, agents and vault

```ts
import { ModuleManager } from "raiton/core"
import { AgentRuntime, PORT_TOKENS, VaultRuntime } from "raiton/framework"
```

| Class | Role |
|---|---|
| `ModuleManager` | Install, inspect and stop capability-based modules |
| `AgentRegistry` / `AgentRuntime` | Register agents and run them with tools, memory and guardrails |
| `VaultRuntime` / `Vault` | Envelope encryption, rotation, signing and crypto-shredding |
| `KitRegistry` | Register and resolve domain kits |
| `PORT_TOKENS` | Application port tokens (`notifier`, `storage`, `search`, …) |
| `HookStore` / artifact registry | Lifecycle hooks and Before/Around/After/OnError chains |

The hook registry is compiled at startup by `ControllerBuilder` and exposed in
the manifest. See [Modules](/docs/modules), [Agents and AI](/docs/agents),
[Vault](/docs/vault), [Kits](/docs/kits), [Ports](/docs/ports) and
[Hooks](/docs/hooks).

## Runtime

```ts
import { Runtime, RuntimeType } from "raiton/framework"

const runtime = new Runtime(RuntimeType.Bun)
runtime.isBun // true
runtime.createServer(handler).listen(5711)
```

## See also

- [Application and lifecycle](/docs/application)
- [Injection](/docs/injection)
- [Plugins](/docs/plugins)
- [Types](/docs/types)
