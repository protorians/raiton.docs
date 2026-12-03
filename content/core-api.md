---
title: "API core"
description: "Référence des classes et fonctions de raiton/core : Application, RaitonThread, Router, Injection, PluginScope et managers."
section: reference
order: 51
since: "6.0"
---

Les classes de `raiton/core` forment le socle du framework. La plupart sont
utilisées indirectement, mais elles restent accessibles pour les cas avancés.

:::note
`CacheManager` est apparu en 6.7, `SchedulerManager` en 6.8, `EventBus` et
`EventBusManager` en 6.13. `AuthManager`, `GraphQLRegistry`,
`GraphQLExecutor`, `QueueManager` et les bus CQRS arrivent en 6.17. Les managers
`HealthCheckManager`, `SchedulerManager` et `EventBusManager` partagent la même
API `configure()`. `ModuleManager`, `AgentRuntime`, `VaultRuntime`, `KitRegistry`
et le registre de hooks d'artefacts arrivent en 6.20.
:::

## Application

```ts
import { Application } from "raiton/core"

const app = new Application({ port: 5711, prefix: "/api" })
```

| Membre | Rôle |
|---|---|
| `config` | Configuration effective |
| `version` | Version du projet |
| `hostname` | URL complète calculée |
| `setOption(key, value)` | Modifier une option |
| `setOptions(options)` | Modifier plusieurs options |
| `register(plugin)` | Enregistrer un plugin |
| `use(mw)` | Ajouter un middleware |
| `route(method, path, handler, version?)` | Ajouter une route |
| `get/post/put/patch/delete/options/head/trace` | Raccourcis |
| `handle(req, reply)` | Point d'entrée interne |

`Application.container` pointe vers `Injection`.

## RaitonConfig

```ts
import { RaitonConfig } from "raiton/core"

const port = RaitonConfig.get("port")
const orm = RaitonConfig.getOrm()
// {type: "prisma", directory: "source/database", token: "prisma", connectionStringEnv: "DATABASE_URL"}
```

`getOrm()` résout la configuration `orm` (nom ou objet détaillé) avec les
valeurs par défaut. Un ORM inconnu, un objet sans `type` ou un répertoire
absolu/hors projet bloque le chargement. Voir [Configuration](/docs/configuration)
et [ORM et persistance](/docs/orm).

## RaitonThread

```ts
import { RaitonThread } from "raiton/core"
```

| Membre | Rôle |
|---|---|
| `RaitonThread.current` | Instance active |
| `application` | Application associée |
| `runtime` | Adaptateur runtime |
| `runtimeServer` | Serveur en cours |
| `setup({ application, runtime })` | Préparer le thread |
| `run()` | Scanner et démarrer |
| `stop()` | Arrêt gracieux |
| `restart()` | Redémarrer le processus |
| `sleep(ms)` / `wait(condition)` | Utilitaires d'attente |

## Router

```ts
import { Router, RouteMatcher, createHandler } from "raiton/core"

const router = new Router()
router.add("GET", "/users/:id", handler)
const match = router.match("GET", "/users/42")
// { route, parameters: { "0": "42" } }
```

| Méthode | Rôle |
|---|---|
| `add(method, path, handler, version?)` | Ajouter une route |
| `match(method, path)` | Trouver une route |
| `getRoutes()` | Toutes les routes |

Le `RouteMatcher` donne la priorité aux segments statiques sur les paramètres.

## Injection

```ts
import { Injection } from "raiton/core"
import { LifetimeEnum } from "@protorians/core"

Injection.registry("users", UsersService, LifetimeEnum.SINGLETON)
Injection.get<UsersService>("users")
```

| Méthode | Rôle |
|---|---|
| `registry(name, construct, lifetime?, scope?)` | Enregistrer |
| `get(name, scope?)` | Résoudre |
| `has(name)` | Vérifier |
| `resolve(construct)` | Résoudre un constructeur |
| `clear()` | Vider |
| `shutdown()` | `onUnmount()` puis vider |
| `getDependents(name)` | Dépendants directs |
| `registerArtifactPath(name, path)` | Chemin d'artefact |

## PluginScope

```ts
import { PluginScope, definePlugin } from "raiton/core"
```

| Membre | Rôle |
|---|---|
| `router` | Routeur partagé |
| `middleware` | Pipeline partagé |
| `hooks` | Hooks partagés |
| `use(mw)` | Middleware ou plugin |
| `register(plugin)` | Plugin avec scope enfant |
| `route(...)` | Ajouter une route |
| `addHook(name, fn)` | Ajouter un hook |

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

Backends : `MemoryQueueBackend`, `RedisQueueBackend`, `RabbitMqQueueBackend`.

## EventBus et EventBusManager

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

`EventBus` est la façade injectable ; `EventBusManager` porte les transports,
les abonnés, la DLQ, l'idempotence et l'outbox. Voir
[Runtime événementiel](/docs/events).

## AuthManager et AuthRegistry

```ts
import { AuthManager, AuthRegistry } from "raiton/core"

await AuthManager.current.configureFromProject()
AuthManager.current.register(strategy)
AuthRegistry.list()
AuthRegistry.disable("api-key")
```

`AuthManager` porte la configuration, les décisions (`ensure`, `authorize`),
les sessions et les métriques. `AuthRegistry` liste, active, désactive et
remplace les stratégies. Voir
[Authentification Passport](/docs/authentication).

## GraphQLRegistry

```ts
import { GraphQLRegistry } from "raiton/core"

GraphQLRegistry.operations()
GraphQLRegistry.resolvers()
GraphQLRegistry.sdl()
GraphQLRegistry.hash()
GraphQLRegistry.snapshot()
```

Le registre produit le SDL, le hash et l'inventaire consommé par le manifeste et
`raiton graphql`. Voir [API GraphQL](/docs/graphql).

## QueueManager et QueueRegistry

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

`QueueManager` crée le backend, démarre les workers, applique le drain et
expose les métriques. `QueueRegistry` enregistre files et processors. Voir
[Files de jobs Bull/BullMQ](/docs/queues).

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

`CommandBus` et `QueryBus` exécutent les contrats validés, `CqrsRegistry` porte
les contrats et handlers, et les helpers couvrent l'asynchrone, les événements
de domaine et les tests. Voir [CQRS](/docs/cqrs).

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

Types par défaut : `service`, `provider`, `type`, `interface`, `repository`,
`database`, `util`, `source`, `controller`, `socket`, `middleware`, `hook`,
`plugin`, `event`, `listener`, `validator`, `strategy`, `resolver`, `processor`,
`command-handler`, `query-handler`, `cqrs-handler`, `auth-strategy`, `use-case`,
`dto`, `entity`, `model`, `schema`, `mcp`, `scheduler`, `module`, `agent`, `kit`,
`hook`.

## Modules, agents et vault

```ts
import { ModuleManager } from "raiton/core"
import { AgentRuntime, PORT_TOKENS, VaultRuntime } from "raiton/framework"
```

| Classe | Rôle |
|---|---|
| `ModuleManager` | Installer, inspecter et arrêter les modules à capabilities |
| `AgentRegistry` / `AgentRuntime` | Enregistrer les agents et exécuter un run avec outils, mémoire et guardrails |
| `VaultRuntime` / `Vault` | Chiffrement d'enveloppe, rotation, signature et crypto-shredding |
| `KitRegistry` | Enregistrer et résoudre les kits métier |
| `PORT_TOKENS` | Jetons des ports applicatifs (`notifier`, `storage`, `search`, …) |
| `HookStore` / registre d'artefacts | Hooks de cycle de vie et chaînes Before/Around/After/OnError |

Le registre de hooks est compilé au démarrage par `ControllerBuilder` et
exposé dans le manifeste. Voir [Modules](/docs/modules),
[Agents et IA](/docs/agents), [Vault](/docs/vault), [Kits](/docs/kits),
[Ports](/docs/ports) et [Hooks](/docs/hooks).

## Runtime

```ts
import { Runtime, RuntimeType } from "raiton/framework"

const runtime = new Runtime(RuntimeType.Bun)
runtime.isBun // true
runtime.createServer(handler).listen(5711)
```

## Voir aussi

- [Application et cycle de vie](/docs/application)
- [Injection](/docs/injection)
- [Plugins](/docs/plugins)
- [Types](/docs/types)
