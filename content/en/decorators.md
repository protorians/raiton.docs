---
title: "Decorators"
description: "Complete reference of Raiton decorators: controllers, routes, parameters, injection, middlewares, cache, sockets, MCP, events, scheduler, health checks, hooks, modules, agents, vault, kits and OpenAPI."
section: reference
order: 50
since: "6.0"
---

All decorators are exported by `raiton/framework`, except `@Input`, `@Output`
and `@Example` which come from `raiton/contracts`.

:::note
This reference covers version 6.20. Some decorators are newer
than others: `@HealthCheck` (6.6), `@Cache` (6.7), `@Scheduler`, `@Cron`,
`@Every`, `@Timeout`, `@Task` (6.8), `@Input`, `@Output` and `@Example` (6.9+),
`@EventSubscriber` and `@OnEvent` (6.13), `@Plugin` (6.16),
`@Authenticate`, `@Resolver`, `@Processor` and `@CommandHandler` (6.17), then
`@Hookable`, `@HookFor`, `@Before`, `@After`, `@Around`, `@OnError`, `@Module`,
`@Agent`, `@AgentTool`, `@AgentGuardrail`, `@Encrypted` and `@Kit` (6.20).
:::

```ts
import {
  Controllable, Get, Post, Body, Param,
  Injectable, Inject, Middleware, Guard,
  Cache, Socket, OnSocketMessage,
  McpServer, McpTool, McpArg,
  Scheduler, Cron, Every, Task,
  EventSubscriber, OnEvent,
  HealthCheck,
} from "raiton/framework"

import { Input, Output, Example } from "raiton/contracts"
```

## Controllers and routes

| Decorator | Target | Role |
|---|---|---|
| `@Controllable(prefix)` | Class | Declares an HTTP controller |
| `@Get(path?)` | Method | GET route |
| `@Post(path?)` | Method | POST route |
| `@Put(path?)` | Method | PUT route |
| `@Patch(path?)` | Method | PATCH route |
| `@Delete(path?)` | Method | DELETE route |
| `@Options(path?)` | Method | OPTIONS route |
| `@Head(path?)` | Method | HEAD route |
| `@Trace(path?)` | Method | TRACE route |
| `@RouteInteraction(template)` | Method | Describes a readable interaction |

```ts
@Controllable("/articles")
export class ArticlesController {
  @Get("/:slug")
  @RouteInteraction("[user.name] a lu [article.title]")
  read(@Param("slug") slug: string) {
    return this.articles.find(slug)
  }
}
```

## Parameters

| Decorator | Role |
|---|---|
| `@Param("id")` | URL parameter |
| `@Query("page")` | Query string |
| `@Body()` | Parsed body |
| `@Headers("authorization")` | Header |
| `@Cookie("session")` | Cookie |
| `@Req()` | Raw request |
| `@Reply()` | Raw response |
| `@UploadedFile()` | Multipart file |

## Injection

| Decorator | Role |
|---|---|
| `@Injectable(lifetime?, name?, scope?)` | Registers a class in the container |
| `@Inject(token?)` | Injects into a parameter or a property |

```ts
import { LifetimeEnum } from "@protorians/core"

@Injectable(LifetimeEnum.SINGLETON)
export class UsersService {}
```

## Middleware and guards

| Decorator | Role |
|---|---|
| `@Middleware(fn)` | Attaches a middleware to a class or method |
| `@Guard({ name, handler })` | Named access guard |
| `@CsrfToken()` | Exposes the CSRF token |
| `@CsrfGuard(options?)` | Verifies the CSRF token |

## Authentication

Import these decorators from `raiton/auth` (or `raiton/framework`, which
re-exports them):

| Decorator | Target | Role |
|---|---|---|
| `@Authenticate(strategy \| options)` | Class or method | Requires one or more Passport strategies |
| `@AuthGuard(...)` | Class or method | Alias of `@Authenticate` |
| `@Public()` | Class or method | Makes a route public inside a protected controller |
| `@Roles(...roles)` | Class or method | Requires roles |
| `@Scopes(...scopes)` | Class or method | Requires scopes |
| `@CurrentUser()` | Parameter | Injects the principal or `null` |
| `@AuthStrategy(name, type?, options?)` | Class | Declares a custom strategy |

```ts
import { Controllable, Get } from "raiton/framework"
import { Authenticate, CurrentUser, Public, Roles } from "raiton/auth"

@Controllable("/users")
@Authenticate("jwt")
export class UsersController {
  @Get("/me")
  me(@CurrentUser() user: { id: string }) {
    return user
  }

  @Get("/public")
  @Public()
  publicRoute() {}

  @Get("/admin")
  @Roles("admin")
  admin() {}
}
```

See [Passport authentication](/docs/authentication).

## Cache

| Decorator | Role |
|---|---|
| `@Cache(options?)` | Caches a route response |

```ts
@Get("/featured")
@Cache({ ttl: 60_000, vary: ["accept-language"] })
featured() {}
```

## Contracts

| Decorator | Role |
|---|---|
| `@Input(schema | { body?, query?, params?, headers? })` | Validates the input |
| `@Output(schema)` | Validates the output (dev by default) |
| `@Example({ name, … })` | Declares an invocable example (`call`, `verify`) |

```ts
@Post("/")
@Input(t.object({ name: t.string() }))
@Output(User)
@Example({
  name: "create",
  body: { name: "Raiton" },
  expectedStatus: 201,
})
create(@Body() body: { name: string }) {}
```

## GraphQL

Imported from `raiton/graphql`:

| Decorator | Target | Role |
|---|---|---|
| `@Resolver(typeName?)` | Class | Declares a singleton resolver |
| `@Query(name, options?)` | Method | Read operation |
| `@Mutation(name, options?)` | Method | Write operation |
| `@Subscription(name, options?)` | Method | `AsyncIterable` subscription |
| `@Arg(name, schema, options?)` | Parameter or method | Declares and binds a TypeBox argument |
| `@GqlContext()` | Parameter | Injects the GraphQL context |
| `@GqlCurrentUser()` | Parameter | Injects the authenticated principal |

```ts
import { Arg, Query, Resolver } from "raiton/graphql"
import { t } from "raiton/contracts"

@Resolver("User")
export class UsersResolver {
  @Query("user", { result: User })
  @Arg("id", t.string())
  user(@Arg("id") id: string) {}
}
```

See [GraphQL API](/docs/graphql).

## Events

| Decorator | Role |
|---|---|
| `@EventSubscriber(options?)` | Declares an injectable singleton subscriber |
| `@OnEvent(event, options?)` | Binds a method to a contract or event name |

```ts
import { EventSubscriber, OnEvent } from "raiton/framework"
import type { EventContextInterface } from "raiton/types"
import { UserCreated, type UserCreatedPayload } from "../events/user-created.event"

@EventSubscriber({
  name: "user-events",
  transport: "memory",
  concurrency: 4,
  retry: { attempts: 3, backoff: "exponential" },
  dlq: true,
  idempotency: true,
})
export class UserEventsSubscriber {
  @OnEvent(UserCreated)
  async created(ctx: EventContextInterface<UserCreatedPayload>) {
    await this.notifications.welcome(ctx.payload.userId)
  }

  @OnEvent("user.deleted", { priority: 10 })
  async deleted(ctx: EventContextInterface<{ userId: string }>) {
    await this.notifications.cleanup(ctx.payload.userId)
  }
}
```

Method options (`timeout`, `priority`, `filter`, …) override class options. See
[Event runtime](/docs/events) and [Reliability](/docs/events-reliability).

## Sockets

| Decorator | Role |
|---|---|
| `@Socket(namespace?)` | Declares a socket controller |
| `@OnSocketConnect()` | Connection |
| `@OnSocketDisconnect()` | Disconnection |
| `@OnSocketMessage(name?)` | Message |
| `@OnSocketEvent(name)` | Named event |

## MCP

| Decorator | Role |
|---|---|
| `@McpServer(options?)` | Declares an MCP server |
| `@McpTool(options?)` | Exposes a tool |
| `@McpPrompt(options?)` | Exposes a prompt |
| `@McpResource(options)` | Exposes a resource |
| `@McpResourceTemplate(options)` | Exposes a resource template |
| `@McpArg(name, description?, metatype?)` | Describes an argument (alias `@McpArgument`) |

## Plugins

| Decorator | Target | Role |
|---|---|---|
| `@Plugin(options?)` | Class | Declares an injectable plugin class (`setup(scope)`) |

The `.plugin.ts` suffix is discovered by the scan; the decorator name is the
unique identity. See [Plugins](/docs/plugins).

## Hooks

| Decorator | Target | Role |
|---|---|---|
| `@Hookable(options?)` | Class | Makes a controller or service method observable |
| `@HookFor(Target, options?)` | Class | Registers a hook class for a target |
| `@Before(method, options?)` | Method | Runs before the target method |
| `@After(method, options?)` | Method | Runs after the target method |
| `@Around(method, options?)` | Method | Wraps the method, `next()` is required |
| `@OnError(method, options?)` | Method | Observes an error from the target method |

```ts
@HookFor(WelcomeController, { exceptionPolicy: "propagate" })
export class WelcomeControllerHook {
  @Around("greet")
  async around(ctx, next) {
    const started = performance.now()
    try { await next() } finally { console.log(performance.now() - started) }
  }
}
```

Artifact hooks are strictly observational. See [Hooks](/docs/hooks).

## Modules

| Decorator | Target | Role |
|---|---|---|
| `@Module(options)` | Class | Declares a capability-based module (`setup`, `teardown`, `health`) |

`@Module` accepts `name`, `version`, `description`, `requires`,
`optionalRequires`, `provides`, `capabilities`, `defaultConfig` and `adapterName`.
The class can implement `setup`, `teardown`, `createAdapter` and `health`.
`*.module.ts` files are discovered by the scan. See [Modules](/docs/modules).

## Agents

| Decorator | Target | Role |
|---|---|---|
| `@Agent(options)` | Class | Declares an AI agent |
| `@AgentTool(options)` | Method | Exposes a method as a tool |
| `@AgentGuardrail(options)` | Method | Registers a guardrail |

`@Agent` accepts `name`, `description`, `instructions`, `model`, `provider`,
`maxSteps` and `metadata`. `@AgentTool` accepts `name`, `description`,
`inputSchema`, `outputSchema`, `scopes` and `destructive`. `@AgentGuardrail`
accepts `name`. `*.agent.ts` files are discovered by the scan. See
[Agents and AI](/docs/agents).

## Vault

| Decorator | Target | Role |
|---|---|---|
| `@Encrypted(options?)` | Property | Marks the field as vault-encrypted |

`@Encrypted` accepts `keyId` and `aad`. Use `encryptEntity` /
`decryptEntity` to apply encryption; the decorator alone does not change the
value in memory. See [Vault](/docs/vault).

## Kits

| Decorator | Target | Role |
|---|---|---|
| `@Kit(options)` | Class | Declares a domain kit |

`@Kit` accepts `name`, `version`, `description`, `requires`, `capabilities`,
`resources`, `compliance` and `metadata`. `*.kit.ts` files are discovered by the
scan. See [Domain kits](/docs/kits).

## Scheduler

| Decorator | Role |
|---|---|
| `@Scheduler(options?)` | Declares a scheduler |
| `@Cron(expression, options?)` | Cron job |
| `@Every(interval, options?)` | Periodic job (alias `@Interval`) |
| `@Timeout(delay, options?)` | Deferred one-shot job |
| `@Task(name, options?)` | Named task |

## Job queues

Imported from `raiton/queues`:

| Decorator | Target | Role |
|---|---|---|
| `@Processor(queue?, options?)` | Class | Declares a queue processor |
| `@Queue(queue?, options?)` | Class | Alias of `@Processor` |
| `@Process(name, options?)` | Method | Binds a method to a job name |
| `@OnWorkerEvent(event)` | Method | Listens to the worker lifecycle |
| `@InjectQueue(name)` | Parameter or property | Injects a `QueueService` |

See [Bull/BullMQ job queues](/docs/queues).

## CQRS

Imported from `raiton/cqrs`:

| Decorator | Target | Role |
|---|---|---|
| `@CommandHandler(contract, options?)` | Class | Single command handler |
| `@QueryHandler(contract, options?)` | Class | Single query handler |

See [CQRS](/docs/cqrs).

## Health checks

| Decorator | Role |
|---|---|
| `@HealthCheck(options?)` | Qualifies a health endpoint |

## OpenAPI

| Decorator | Role |
|---|---|
| `@ApiTags(...tags)` | Controller or method tags |
| `@ApiOperation(options)` | Summary, description, operationId |
| `@ApiResponse({ status, description, type, isArray })` | Response |
| `@ApiOkResponse(description?, type?, isArray?)` | `200` shortcut |
| `@ApiCreatedResponse(...)` | `201` shortcut |
| `@ApiBadRequestResponse(...)` | `400` shortcut |
| `@ApiUnauthorizedResponse(...)` | `401` shortcut |
| `@ApiForbiddenResponse(...)` | `403` shortcut |
| `@ApiNotFoundResponse(...)` | `404` shortcut |
| `@ApiInternalServerErrorResponse(...)` | `500` shortcut |
| `@ApiParam(name, { in, ... })` | Parameter |
| `@ApiQuery(name, options)` | Query parameter |
| `@ApiBody(type, description?, required?)` | Body |
| `@ApiProperty(options)` | DTO property |
| `@ApiSecurity(...schemes)` | Security requirements |

## Decorator order

TypeScript decorators apply from bottom to top. For a route, place the HTTP
decorator first (the topmost) and the metadata afterwards:

```ts
@Get("/:id")
@Cache({ ttl: 30_000 })
@Guard({ name: "read", handler: canRead })
@ApiOperation({ summary: "Lire un article" })
read() {}
```

## See also

- [Core API](/docs/core-api)
- [Contracts](/docs/contracts)
- [MCP](/docs/mcp)
- [Authentication](/docs/authentication)
- [GraphQL](/docs/graphql)
- [Job queues](/docs/queues)
- [CQRS](/docs/cqrs)
