---
title: "Examples catalog"
description: "Fifteen standalone, runnable and tested Raiton projects: routing, injection, contracts, auth, sockets, events, scheduler, plugins, MCP, GraphQL, queues and CQRS."
section: exemples
order: 1
since: "6.19"
---

The [`raiton-examples`](https://github.com/protorians/raiton-examples)
repository contains fifteen standalone, runnable and tested projects. Each
example demonstrates one framework feature in a real application, from routing
to advanced surfaces: MCP, GraphQL, job queues and CQRS.

The examples target `raiton@6.19.0-beta.39` and Bun `>= 1.4`. Every project has
its own port, tests and `README.md`, so several can run in parallel.

## Get started with the catalog

```bash
git clone https://github.com/protorians/raiton-examples.git
cd raiton-examples
bun install
bun run catalog       # list the available examples
bun run test          # run every test suite
bun run typecheck     # type-check each example
bun run dev:hello     # http://localhost:5711/api/hello
```

Tests run **inside each example directory**, because Raiton reads its
configuration and `workdir` from the current directory.

## The fifteen examples

| # | Example | Features | Port |
| --- | --- | --- | --- |
| 01 | [Hello world](/docs/examples-01-hello-world) | `Application`, `@Controllable`, `@Get`, `@Param`, `@Output`, OpenAPI | 5711 |
| 02 | [Routing](/docs/examples-02-routing) | `@Param`, `@Query`, `@Body`, HTTP methods, typed responses | 5712 |
| 03 | [Dependency injection](/docs/examples-03-dependency-injection) | `@Injectable`, `@Inject`, `LifetimeEnum`, `onMount` / `onUnmount` | 5713 |
| 04 | [Validation & contracts](/docs/examples-04-validation-contracts) | `@Input`, `@Output`, `@Example`, TypeBox, `VALIDATION_ERROR` | 5714 |
| 05 | [Middleware & guards](/docs/examples-05-middleware-guards) | `app.use`, `@Middleware`, `createGuardDecoration`, `context.state` | 5715 |
| 06 | [Auth JWT](/docs/examples-06-auth-jwt) | `@Authenticate`, `@Public`, `@Roles`, `@Scopes`, `@CurrentUser` | 5716 |
| 07 | [Auth module](/docs/examples-07-auth-module) | `@raiton/auth`, `AuthPlugin`, organizations, RBAC, `auth` CLI | 5717 |
| 08 | [WebSockets](/docs/examples-08-websockets) | `@Socket`, `@OnSocketMessage`, `@OnSocketEvent`, `RaitonResponses` | 5718 |
| 09 | [Events](/docs/examples-09-events) | `defineEvent`, `@EventSubscriber`, `@OnEvent`, `EventBus`, idempotency | 5719 |
| 10 | [Scheduler](/docs/examples-10-scheduler) | `@Scheduler`, `@Cron`, `@Every`, `@Timeout`, `@Task`, `SchedulerManager` | 5720 |
| 11 | [Plugins](/docs/examples-11-plugins) | `@Plugin`, `PluginScope`, `definePlugin`, `scope.register` | 5721 |
| 12 | [MCP](/docs/examples-12-mcp) | `@McpServer`, `@McpTool`, `@McpArg`, `@McpResource`, `mcpPlugin` | 5722 |
| 13 | [GraphQL](/docs/examples-13-graphql) | `@Resolver`, `@Query`, `@Mutation`, `@Arg`, TypeBox | 5723 |
| 14 | [Queues](/docs/examples-14-queues) | `@Processor`, `@Process`, `@InjectQueue`, `QueueService` | 5724 |
| 15 | [CQRS](/docs/examples-15-cqrs) | `defineCommand`, `defineQuery`, `@CommandHandler`, `@QueryHandler` | 5725 |

The catalog is also machine-readable:

```bash
bun run catalog -- --json
```

## Suggested path

- **HTTP foundations** — `01` to `06`: controllers, parameters, injection,
  contracts, middleware, guards and JWT authentication.
- **Modules and runtime** — `07` to `12`: the `@raiton/auth` module, sockets,
  events, scheduler, plugins and an MCP server.
- **Advanced surfaces** — `13` to `15`: GraphQL, job queues and CQRS.

## Anatomy of an example

```text
examples/01-hello-world/
├── example.json              # catalog metadata
├── package.json              # standalone Bun project
├── raiton.config.ts          # Raiton configuration (port, prefix, artifacts)
├── tsconfig.json             # extends ../../tsconfig.base.json
├── source/
│   ├── main.ts               # Raiton bootstrapper
│   └── controllers/          # artifacts discovered by the scanner
├── tests/
│   └── *.test.ts             # bun:test suites
└── README.md                 # goal, routes and commands
```

Conventions:

- one example per `examples/NN-topic` directory;
- the port is unique and declared in both `example.json` and
  `raiton.config.ts`;
- every example ships automated tests; most do not open a port, while the
  sockets example starts an ephemeral server on a free port;
- the example README describes its routes and concepts.

## Add an example

1. Copy a nearby example and rename its `package.json`
   (`@raiton-examples/…`).
2. Pick a free port and a global prefix (`/api` by default).
3. Write the controller in `source/controllers/*.controller.ts`.
4. Add the test and the `example.json` metadata.
5. Update the catalog table and the root scripts when needed.
6. Verify with `bun install`, `bun run test` and `bun run typecheck`.

Each example's `tsconfig.json` maps Raiton types to the package `build/types`
through `paths`. This workaround avoids a type mismatch between `raiton/types`
(source) and `raiton/core` (build) in the current beta. Keep these mappings when
adding an example.

The Raiton scanner discovers files by suffix: `.controller.ts`,
`.service.ts`, `.repository.ts`, `.dto.ts`, `.plugin.ts`, `.socket.ts`,
`.scheduler.ts`, `.event.ts`, `.subscriber.ts`, `.mcp.ts`, and so on.

## Notes

- Raiton is in beta: the examples pin a **specific version** to stay
  reproducible. Update `raiton` in each `package.json` to test a newer release.
- The `07-auth-module` example consumes `@raiton/auth` from the neighboring
  repository through a `file:` dependency on the development machine. See that
  example's page for the switch to npm.
- Errors follow Raiton's stable catalog (`VALIDATION_ERROR`, `UNAUTHORIZED`,
  `FORBIDDEN`, etc.). See [Error codes](/docs/errors).

:::note{title="Source repository"}
[github.com/protorians/raiton-examples](https://github.com/protorians/raiton-examples)
— every example page links back to its directory and README.
:::
