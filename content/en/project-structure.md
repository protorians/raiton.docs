---
title: "Project structure"
description: "Organize a Raiton application by domain, name artifacts, and keep a readable bootstrapper."
section: demarrage
order: 4
since: "6.0"
---

Raiton does not impose an architecture on you. It only imposes two conventions
useful to the scanner:

1. a `source/main.ts` bootstrapper (or the file defined by `rootDir`);
2. **artifacts** identifiable by their suffix (`*.controller.ts`,
   `*.service.ts`, …).

The expected separation remains simple:

- `raiton.config.ts` describes the project;
- `source/main.ts` creates and starts the server;
- `source/modules/`, `source/controllers/`, `source/services/` and
  `source/repositories/` contain the application logic.

The rest must remain readable by your team.

## Recommended structure

```text
my-api/
├── raiton.config.ts
├── main.console.ts
├── package.json
├── tsconfig.json
├── .raiton/
│   └── cli/commands/
│       └── seed.command.ts
└── source/
    ├── main.ts
    ├── artifacts.bridge.ts
    ├── controllers/
    │   └── tasks.controller.ts
    ├── resolvers/
    │   └── tasks.resolver.ts
    ├── processors/
    │   └── email.processor.ts
    ├── handlers/
    │   ├── task-create.command-handler.ts
    │   └── task-get.query-handler.ts
    ├── auth/
    │   └── partner.auth-strategy.ts
    ├── services/
    │   └── tasks.service.ts
    ├── repositories/
    │   └── tasks.repository.ts
    ├── dtos/
    │   └── create-task.dto.ts
    ├── events/
    │   └── task-created.event.ts
    ├── subscribers/
    │   └── task-events.subscriber.ts
    ├── middleware/
    │   └── auth.middleware.ts
    ├── plugins/
    │   └── telemetry.plugin.ts
    ├── schedulers/
    │   └── cleanup.scheduler.ts
    ├── mcp/
    │   └── billing.mcp.ts
    └── sockets/
        └── chat.socket.ts
```

## The layers

| Layer | Role | Must not |
|---|---|---|
| Controller | Read the request, call a service, return a response | Access the database directly |
| Service | Apply business rules | Know about HTTP |
| Repository | Talk to the database or an external API | Make business decisions |
| DTO / contract | Describe the shape of inputs | Contain logic |
| Middleware | Handle a cross-cutting rule | Become a mini-service |
| Plugin | Register routes, hooks, and middlewares | Depend on a specific controller |

## The artifacts

Raiton's scanner recognizes files by their type. The main suffixes:

| Suffix | Type | Compiled at startup |
|---|---|---|
| `*.controller.ts` | HTTP controller | Yes |
| `*.socket.ts` | Real-time controller | Yes |
| `*.mcp.ts` | MCP server | Yes |
| `*.scheduler.ts`, `*.task.ts`, `*.cron.ts`, `*.job.ts` | Scheduled jobs | Yes |
| `*.event.ts`, `*.event-contract.ts` | Event contract | Through DI / import |
| `*.subscriber.ts`, `*.consumer.ts`, `*.event-handler.ts`, `*.projector.ts` | Event subscriber | Yes |
| `*.resolver.ts` | GraphQL resolver | Via DI |
| `*.processor.ts` | Bull/BullMQ queue processor | Via DI |
| `*.command-handler.ts`, `*.query-handler.ts`, `*.cqrs-handler.ts` | CQRS handler | Via DI |
| `*.auth-strategy.ts` | Passport authentication strategy | Via DI |
| `*.plugin.ts` | Decorated `@Plugin()` plugin | Yes |
| `*.module.ts` | Capability-based module (`defineModule` or `@Module`) | Yes |
| `*.agent.ts` | AI agent (`defineAgent` or `@Agent`) | Yes |
| `*.kit.ts` | Domain kit (`defineKit` or `@Kit`) | Yes |
| `*.hook.ts` | Artifact hook `@HookFor()` | Yes |
| `*.service.ts` | Injectable service | Via DI |
| `*.repository.ts` | Repository | Via DI |
| `*.use-case.ts` | Business use case | Via DI |
| `*.dto.ts` | Input DTO | Via DI / import |
| `*.entity.ts`, `*.model.ts` | Entities and models | Via DI / import |
| `*.middleware.ts` | Middleware | Manual import |
| `*.command.ts` | Project CLI command | When the CLI loads |

You can register additional types:

```ts
import { Artifacts } from "raiton/framework"

Artifacts.registerMany("command", "event", "listener")
```

For non-conventional artifacts — npm packages, legacy files, application
middleware and hooks — use an [artifact bridge](/docs/artifact-bridge) at
`source/artifacts.bridge.ts`, detailed below.

## Organize by domain

As the application grows, group by domain rather than by type:

```text
source/
└── modules/
    ├── users/
    │   ├── users.controller.ts
    │   ├── users.service.ts
    │   ├── users.repository.ts
    │   └── users.contract.ts
    ├── billing/
    │   ├── billing.controller.ts
    │   ├── billing.service.ts
    │   ├── billing.mcp.ts
    │   └── billing.scheduler.ts
    └── shared/
        ├── database.service.ts
        └── auth.middleware.ts
```

The scanner is recursive: file location does not matter, only the suffix counts.
Organizing by domain reduces back-and-forth between folders.

## Modular monolith: when a module grows

On a production API, a flat module ends up mixing business rules, persistence,
and HTTP. Split each module into four layers:

```text
source/modules/identity/
├── domain/                 # entités, ports, enums — aucun import Raiton
│   ├── entities/
│   ├── repositories/       # interfaces
│   └── enums/
├── application/            # cas d'usage, DTO, services applicatifs
│   ├── use-cases/
│   ├── dtos/
│   └── services/
├── infrastructure/         # adaptateurs concrets
│   ├── persistence/        # Prisma, SQL, fichiers
│   ├── gateways/           # HTTP, e-mail, stockage
│   ├── security/
│   └── schedulers/
└── presentation/           # frontière HTTP
    ├── controllers/
    ├── vm/                 # ViewModels de sortie
    └── middlewares/
```

The dependency rule takes precedence over folder names:

| Layer | May depend on | Must not depend on |
|---|---|---|
| `domain` | TypeScript and domain types | Raiton, Prisma, HTTP |
| `application` | `domain`, ports, injectable services | `Request`, `Reply`, controllers |
| `infrastructure` | `domain`, external SDKs | `presentation` |
| `presentation` | `application`, domain types | concrete implementations |

A use case does not receive `req`: it receives values and throws a business
error. The controller translates the error into an HTTP status. This boundary
makes the business logic testable without a server and allows changing the
transport without rewriting the rules.

### The artifact bridge

The scanner only sees files with a known suffix. To mount artifacts provided by
an npm package, local files outside the convention, middleware or hooks, add an
**artifact bridge** at `source/artifacts.bridge.ts`:

```ts
// source/artifacts.bridge.ts
import { defineArtifactBridge } from "raiton/core"
import { UsersController } from "@acme/users"
import { auditHook } from "./hooks/audit.ts"

export default defineArtifactBridge({
  artifacts: [
    // Already imported class
    UsersController,
    // Module: every decorated export is inspected
    "@acme/analytics",
    // Local file outside the convention
    "./legacy/handlers.ts",
    // Application hook
    { hook: "onRequest", handler: auditHook, name: "acme-audit" },
  ],
})
```

The bridge is **optional**: without it, the suffix scan is unchanged. It does
not replace `main.ts` — bootstrap, configuration and plugins stay there. Its
entries form an explicit allowlist, with no recursive `node_modules` scan.

:::tip
Supported entries, self-describing packages, hot reload and `BRIDGE_*`
diagnostics are detailed in [Artifact bridge](/docs/artifact-bridge).
:::

## The project CLI

Two locations extend the CLI without leaving the repository:

```text
main.console.ts                 # npm packages allowed to extend the CLI
.raiton/cli/commands/           # project commands, versioned
└── seed.command.ts
```

- `.raiton/cli/commands/*.command.ts` contains the project commands.
- `main.console.ts` declares, through `defineCli({ packages: [...] })`, the
  `node_modules` packages allowed to provide commands or hooks. It replaces
  `main.cli.ts` was renamed to `main.console.ts` in 6.16.

The `.gitignore` must ignore `.raiton/*` while re-including `.raiton/cli/`:

```gitignore
node_modules
.raiton/*
!.raiton/cli/
build
.env
```

`raiton doctor --fix` repairs an old blanket `.raiton` ignore. See
[Custom commands](/docs/cli-commands).

## The bootstrapper stays thin

`source/main.ts` should describe the server, not the business logic:

```ts
import "reflect-metadata"
import { Application, RaitonConfig } from "raiton/core"
import { Security, RuntimeType } from "raiton/framework"
import type { ThreadInterface } from "raiton/types"

export default async (thread: ThreadInterface) => {
  const project = RaitonConfig.toObject()
  const app = new Application({
    port: project.port ?? Number(process.env.PORT ?? 5711),
    prefix: project.prefix ?? "/api",
    hostname: project.hostname,
    pathname: project.pathname,
  })

  app.use(Security.cors({ origin: "*" }))

  return await thread
    .setup({ application: app, runtime: RuntimeType.Bun })
    .run()
}
```

## Configuration

Place a `raiton.config.ts` file at the root to describe the project:

```ts
import { defineConfigSync } from "raiton/core"

export default defineConfigSync({
  rootDir: "./source",
  version: "0.1.0",
  port: 5711,
  hostname: "0.0.0.0",
  protocole: "http",
  pathname: "/",
  prefix: "/api",
  artifacts: {
    types: ["controller", "socket", "service", "scheduler"],
  },
})
```

`rootDir` is resolved from the project root. If your code lives in `src/`, simply
change this value; the expected bootstrapper becomes `src/main.ts`. The generated
template reads these values back with `RaitonConfig.toObject()` in
`source/main.ts`. See [Configuration](/docs/configuration) for all options.

## Practical rules

- One controller = one HTTP resource.
- One service = one business use case.
- One file = one responsibility.
- Shared types go in a `shared` or `contracts` module.
- Type imports use `import type` to avoid unnecessary runtime imports with Bun.

:::tip
`raiton generate resource users` creates the controller, service, repository,
DTO, and test in the recommended structure. See
[`raiton generate`](/docs/cli-generate).
:::

## See also

- [Application and lifecycle](/docs/application)
- [Dependency injection](/docs/injection)
- [Configuration](/docs/configuration)
- [Event runtime](/docs/events)
- [Custom commands](/docs/cli-commands)
