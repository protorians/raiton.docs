---
title: "11 · Plugins"
description: "Decorated plugins, lifecycle hooks, global middleware, plugin routes and scope composition."
section: exemples
order: 21
since: "6.19"
---

Decorated plugins, lifecycle hooks, global middleware, plugin routes and scope
composition with a sub-plugin.

:::note{title="Source example"}
[`11-plugins`](https://github.com/protorians/raiton-examples/tree/main/examples/11-plugins)
· port **5721** · prefix `/api`
:::

## Run

```bash
bun run dev:plugins
```

Two plugins are discovered by the scanner through the `.plugin.ts` suffix:
`TelemetryPlugin` and `AnalyticsPlugin`. A third one, `internalPlugin`, is
registered explicitly in `main.ts`.

## Plugins and routes

| Plugin | Origin | Effects |
| --- | --- | --- |
| `TelemetryPlugin` | `*.plugin.ts` scan | `onRequest` / `onResponse` hooks, `x-telemetry` middleware, `/telemetry/summary` route |
| `AnalyticsPlugin` | `*.plugin.ts` scan | `onRequest` hook + `AnalyticsRoutesPlugin` sub-plugin |
| `AnalyticsRoutesPlugin` | `scope.register()` | `/analytics/summary` and `/analytics/events` routes |
| `internalPlugin` | `app.register()` in `main.ts` | `/internal/ping` route |

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/status` | Controller route observed by telemetry |
| `GET` | `/api/telemetry/summary` | Total, average duration, statuses and latest requests |
| `GET` | `/api/analytics/summary` | Visits and analytics events |
| `POST` | `/api/analytics/events` | Records `{name, props}` |
| `GET` | `/api/internal/ping` | Route from the explicitly registered plugin |

```bash
curl -i http://localhost:5721/api/status
curl http://localhost:5721/api/telemetry/summary

curl -X POST http://localhost:5721/api/analytics/events \
  -H 'content-type: application/json' \
  -d '{"name":"signup","props":{"plan":"pro"}}'
```

## Plugin

```ts
@Plugin({ name: "telemetry" })
export class TelemetryPlugin {
  constructor(@Inject(TelemetryService) private readonly telemetry: TelemetryService) {}

  setup(scope: PluginScope): void {
    scope.addHook("onRequest", (context) => this.telemetry.begin(context))
    scope.addHook("onResponse", (context) => this.telemetry.finish(context))

    scope.use(async ({ context, next }) => {
      context.state.telemetry = true
      await next()
      context.reply.header("x-telemetry", "on")
    })

    scope.get("/telemetry/summary", () => this.telemetry.summary())
  }
}
```

## Key points

- `@Plugin({name})`: an injectable singleton class discovered by the
  `.plugin.ts` suffix and mounted automatically at boot.
- `setup(scope)` is the plugin's single entry point.
- `scope.addHook("onRequest" | "onResponse")` wires global lifecycle hooks.
- `scope.use(middleware)` shares a middleware with the whole scope.
- `scope.get(path, handler)` and `scope.route(method, path, handler)` declare
  routes. `PluginScope` only exposes a shortcut for `GET`.
- `scope.register(SubPlugin)` creates a child scope that shares the router,
  middleware and hooks.
- `definePlugin(setup, name)` suits simple functional plugins.
- Re-registering an already mounted plugin is a no-op (stable identity).

## Tests

```bash
bun run test
```

Tests mount the plugins on an in-memory `Application` and check stable
identities, hooks, middleware, sub-plugin routes and the absence of double
mounting.

## See also

- [Plugins](/docs/plugins)
- [Middleware and guards](/docs/middleware)
- [Testing](/docs/testing)
