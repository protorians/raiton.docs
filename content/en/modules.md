---
title: "Modules and capabilities"
description: "Declare toggleable modules, adapters, dependencies, aggregated health and shared services."
section: fonctionnalites
order: 45
since: "6.20"
---

The module kernel provides the common contract of the Raiton ecosystem:
toggleable capabilities, adapters, lifecycle, dependencies, health and service
discovery. A module is **opt-in**: it is only installed when discovered and
enabled.

## Declare a module

```ts
import { defineModule } from "raiton/framework"

export const notifications = defineModule({
  name: "notifications",
  // `requires` lists other modules, not framework surfaces (auth, events, …).
  capabilities: [
    { name: "email", default: true },
    { name: "sms", requires: ["email"] },
    { name: "push", default: false },
  ],
  provides: ["notifications:service"],
  adapter: {
    name: "memory",
    create: () => new MemoryNotifierAdapter(),
  },
  setup: async (context) => {
    context.services.set("notifications:service", context)
  },
  health: () => ({ status: "ok" }),
})
```

A module can also be a DI class:

```ts
import { Module } from "raiton/framework"

@Module({ name: "audit", capabilities: [{ name: "trail", default: true }] })
export class AuditModule {
  setup(context) {}
  teardown(context) {}
  health() { return { status: "ok" } }
}
```

`*.module.ts` files are discovered by the scan. They are also accepted by the
[artifact bridge](/docs/artifact-bridge) and self-describing packages.

## Configuration

```ts
// raiton.config.ts
export default {
  modules: {
    enabled: true,
    strict: false,
    install: ["notifications", "audit"],
    modules: {
      notifications: {
        capabilities: ["email", "sms"],
        options: { from: "noreply@example.com" },
      },
      audit: true,
    },
  },
}
```

A capability is only enabled by default when `default: true`. A required
capability is enabled automatically; a contradictory selection fails at
startup. `strict: true` makes startup fail when a required module cannot be
installed.

| Option | Default | Role |
|---|---|---|
| `modules.enabled` | `true` | Install discovered modules |
| `modules.install` | — | Allowlist of modules |
| `modules.modules` | — | Per-module configuration |
| `modules.strict` | `false` | Fail when a required module is missing |

## Lifecycle

1. the scan or bridge registers the module;
2. `RaitonThread` installs modules after artifacts are mounted;
3. the adapter is created, then `setup(context)` is called;
4. `provides` tokens are exposed to the locator;
5. `health()` aggregates the state;
6. `teardown()` and `adapter.close()` run on shutdown.

## CLI

```bash
bun raiton module list --json
bun raiton module inspect notifications
```

`module list` returns the status, version, active capabilities and dependencies
of every module. `module inspect` adds the effective configuration and selected
adapter.

## Tests

```ts
import { createModuleHarness, defineModule } from "raiton/framework"

const harness = createModuleHarness()
await harness.install(defineModule({ name: "test" }))
expect(harness.services.has("test")).toBe(true)
```

The harness installs a module in isolation, checks its capabilities and drives
its lifecycle without starting an HTTP server.

## See also

- [Domain kits](/docs/kits) — assemble modules into verticals
- [Configuration](/docs/configuration#modules)
- [Manifest and introspection](/docs/manifest)
- [Project structure](/docs/project-structure)
