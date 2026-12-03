---
title: "Hooks"
description: "Observe HTTP requests and artifact methods with two hook families: lifecycle hooks and artifact hooks."
section: fonctionnalites
order: 44
since: "6.20"
---

Raiton exposes two deliberately separate hook families:

| Family | Declaration | Scope |
|---|---|---|
| Lifecycle hooks | `scope.addHook(...)`, plugin, bridge `{ hook: phase }` | The whole HTTP request |
| Artifact hooks | `@Hookable()` + `@HookFor(Target)` + `@Before` / `@After` / `@Around` / `@OnError` | A controller or `@Hookable` service method |

Artifact hooks are **strictly observational**: they cannot replace a method's
arguments or result. Values returned by `@Before`, `@After` and `@Around` are
ignored.

## Lifecycle hooks

Six phases run exactly once per request when at least one handler is
registered:

| Phase | Timing |
|---|---|
| `onRequest` | Context created, before routing and parsing |
| `preParsing` | After `onRequest`, before the body parser (even when replaced) |
| `preHandler` | Route resolved and authentication passed, before the handler |
| `onSend` | Status and body produced, before writing |
| `onResponse` | After writing, including 404, 405 and errors |
| `onError` | After an error is caught, before the error response |

```ts
import { Plugin } from "raiton/framework"

@Plugin({ name: "audit" })
export class AuditPlugin {
  setup(scope: any) {
    scope.addHook("onRequest", (ctx: any) => {
      ctx.state.startedAt = performance.now()
    })

    scope.addHook("onResponse", (ctx: any) => {
      console.log(ctx.state.matchedRoutePath, performance.now() - ctx.state.startedAt)
    }, { priority: 10 })
  }
}
```

Order is ascending by priority (default `0`), then stable by registration
order. Controller and artifact hooks do not run on a cache hit or after an
authentication, validation, 404 or 405 rejection.

Once the route is resolved, `ctx.state.route` contains `method`, `path`,
`version` and `pattern` (the mounted pattern). `preHandler` runs just before the
handler, after authentication and contract validation.

## Artifact hooks

### Declare a hookable controller

```ts
import { Controllable, Get, Hookable } from "raiton/framework"

@Controllable("/welcome")
@Hookable({
  include: ["greet"],
  exceptionPolicy: "propagate",
})
export class WelcomeController {
  @Get("/:name")
  greet(name: string) {
    return { message: `Hello ${name}` }
  }
}
```

### Hook class

```ts
import {
  After,
  Around,
  Before,
  HookFor,
  OnError,
} from "raiton/framework"
import type { ArtifactHookContext } from "raiton/types"

@HookFor(WelcomeController, { priority: 10 })
export class WelcomeControllerHook {
  @Before("greet", { priority: 0 })
  before(ctx: ArtifactHookContext<WelcomeController, "greet">) {
    // `ctx.args` holds the already validated and converted arguments.
    console.log(ctx.method, ctx.args)
  }

  @After("greet")
  after(ctx: ArtifactHookContext<WelcomeController, "greet">, result: unknown) {
    // Observation only.
    console.log("result", result ?? ctx.result)
  }

  @Around("greet", { priority: 0 })
  async around(
    ctx: ArtifactHookContext<WelcomeController, "greet">,
    next: () => Promise<unknown>,
  ) {
    const started = performance.now()
    try {
      await next()
    } finally {
      console.log(ctx.method, performance.now() - started)
    }
  }

  @OnError("greet")
  onError(ctx: ArtifactHookContext<WelcomeController, "greet">, error: unknown) {
    console.error(ctx.method, error)
  }
}
```

`@HookFor` registers the class as an injectable singleton: it can inject
services without creating a startup cycle.

### Options

`@Hookable()` accepts:

| Option | Default | Role |
|---|---|---|
| `include` | all | Eligible methods |
| `exclude` | — | Excluded methods |
| `priority` | `0` | Default priority for the class hooks |
| `inherited` | `false` | Also hook inherited methods |
| `exceptionPolicy` | `propagate` | Default policy (`propagate` or `ignore`) |
| `methods` | — | Per-method `priority` and `exceptionPolicy` |

`@HookFor(Target, options)` accepts `priority` and `exceptionPolicy`. Each phase
decorator (`@Before`, `@After`, `@Around`, `@OnError`) accepts `priority` and
`exceptionPolicy`, which override the hook class and then the target.

### Context

`ArtifactHookContext<Target, Method>` exposes read-only members:

| Member | Role |
|---|---|
| `target` / `instance` | Target class and current instance |
| `method` | Name of the hooked method |
| `phase` | `before`, `after`, `around` or `error` |
| `args` | Validated and converted arguments |
| `result` / `error` | Observed result or error |
| `request` | `ContextInterface` when an HTTP request is active |
| `signal` | The surrounding task's `AbortSignal` |

### Hook a service

```ts
import { Hookable, Injectable } from "raiton/framework"
import { LifetimeEnum } from "@protorians/core"

@Injectable(LifetimeEnum.SINGLETON, "AuditService")
@Hookable()
export class AuditService {
  find(id: string) {
    return { id }
  }
}
```

A service hook receives `ctx.request` when an HTTP request is active
(`AsyncLocalStorage`) and `undefined` in a test or a job, without throwing.

## Execution order

```text
Before (ascending priority)
  Around (ascending priority, first = outermost)
    method
  After (descending priority)
OnError (on error, ascending priority)
```

At equal priority, registration order at startup breaks the tie. An `@Around`
must call `next` exactly once; otherwise a stable `HOOK_AROUND_INVALID` error is
raised.

## Exception policy

Precedence is:

```text
phase > hook class (@HookFor) > target method (@Hookable.methods)
      > target class (@Hookable) > propagate
```

- `propagate`: an `HttpException` or `ThrowableResponse` interrupts the method.
- `ignore`: the HTTP exception is logged in debug and execution continues.
- A non-HTTP error is **always** propagated.
- An exception from `@Around` is **always** propagated.
- An `@OnError` that returns normally preserves the original error; throwing a
  new error replaces it.

```ts
@HookFor(WelcomeController, { exceptionPolicy: "ignore" })
export class TolerantHook {
  @Before("greet")
  before() {
    throw new HttpException("ignored", 400) // ignored, the method still runs
  }
}
```

## Bridge, packages and HMR

```ts
// artifacts.bridge.ts
import { defineArtifactBridge } from "raiton/core"

export default defineArtifactBridge({
  artifacts: [
    WelcomeController,
    { artifactHook: WelcomeControllerHook },
    { hook: "onRequest", handler: audit, name: "audit", priority: 10 },
  ],
})
```

- `{ hook: phase }` remains reserved for lifecycle hooks.
- `{ artifactHook: Class }` declares an `@HookFor(Target)` class.
- A `*.hook.ts` file is only mounted as an artifact hook when it contains
  `@HookFor`. A `*.listener.ts` remains an existing listener.
- HMR atomically replaces a hook class: only one chain stays active. Reloading
  the target reapplies existing hooks.

## CLI and diagnostics

```bash
bun raiton hooks list --json
bun raiton hooks check --json
```

Stable codes: `HOOK_TARGET_NOT_HOOKABLE`, `HOOK_TARGET_NOT_MOUNTED`,
`HOOK_METHOD_UNKNOWN`, `HOOK_METHOD_UNSUPPORTED`, `HOOK_HOOKABLE_METHOD_INVALID`,
`HOOK_DUPLICATE`, `HOOK_PRIORITY_INVALID`, `HOOK_AROUND_INVALID`.

The manifest exposes `hooks.lifecycle`, `hooks.artifacts`, `hooks.diagnostics`
and runtime capabilities (`AsyncLocalStorage`). No raw argument or result is
logged by default.

## Limits

- Static methods, getters, setters, generators and private `#` methods are
  excluded.
- Inherited methods are only hooked when `@Hookable({ inherited: true })`.
- No hooks on sockets, MCP, GraphQL, schedulers, queue processors or
  subscribers in this version.
- No argument or result replacement.
- A method without hooks is not wrapped: no wrapper, context allocation or
  registry lookup.

## See also

- [Plugins](/docs/plugins) and [Artifact bridge](/docs/artifact-bridge)
- [Manifest and introspection](/docs/manifest)
- [Decorators](/docs/decorators)
