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

A `@Module()` class is an injectable singleton. It can expose
`createAdapter(context)` to provide an adapter, and `adapterName` to name it:

```ts
@Module({
  name: "notifications",
  adapterName: "smtp",
})
export class NotificationsModule {
  createAdapter(context) {
    return new SmtpNotifier(context.config.options)
  }
}
```

### Definition fields

| Field | Type | Role |
|---|---|---|
| `name` | `string` | Unique module identity |
| `version` | `string` | Version exposed in the manifest and CLI |
| `description` | `string` | Human-readable description |
| `requires` | `string[]` | Required modules; a missing one fails installation |
| `optionalRequires` | `string[]` | Optional modules; installation continues without them |
| `provides` | `string[]` | Service tokens exposed to the locator |
| `capabilities` | `ModuleCapabilityDefinition[]` | Toggleable capabilities and their dependencies |
| `adapter` | `{ name, create }` | Adapter factory created before `setup()` |
| `defaultConfig` | object | Default module configuration |
| `setup(context)` | function | Installation and service registration |
| `teardown(context)` | function | Cleanup on shutdown |
| `health(context)` | function | Aggregated module state |

A capability accepts `name`, `description`, `requires`, `default` and `optional`.
Names are unique: a duplicate or a dependency on an undeclared capability raises
`MODULE_INVALID` or `MODULE_CAPABILITY_MISSING`.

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

A module configuration accepts three selection forms:

- **no selection**: only `default: true` capabilities are enabled;
- **array**: the exact requested list, completed with transitive requirements;
  an unknown capability fails;
- **object**: `{ email: true, sms: false }` explicitly enables or disables each
  capability.

The manager installs modules in the topological order of `requires`. A cycle or
a missing dependency fails with `MODULE_DEPENDENCY_MISSING`.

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

The manager also stores the adapter under `<name>:adapter` and the module under
its name. `provides` tokens are only created when they do not already exist, so a
module can share an existing service.

## Programmatic management

```ts
import {
  ModuleManager,
  ModuleRegistry,
  defineModule,
  installModules,
  modulePlugin,
} from "raiton/framework"

// Install a single module explicitly.
await ModuleManager.current.install(defineModule({ name: "test" }))

// Install every module registered by the scan or the bridge.
await installModules()

// State and health.
const state = ModuleManager.current.get("notifications")
const health = await ModuleManager.current.health()

// Graceful shutdown (reverse order).
await ModuleManager.current.stopAll()
```

`ModuleRegistry` holds discovered definitions; `modulePlugin()` provides a plugin
facade (`app.register(modulePlugin())`) for applications that prefer explicit
registration. `MemoryModuleServices` is an in-memory locator usable outside a
server. `resolveCapabilities(definition, config)` and
`resolveModuleOrder(definitions)` are exported for tooling and tests.

## CLI

```bash
bun raiton module list --json
bun raiton module inspect notifications
```

`module list` returns each module's status, version, description, active
capabilities, `requires`, `optionalRequires`, `provides` and error. `module
inspect` adds the effective configuration and the full definition. The command
fails with `MODULE_NOT_FOUND` when the requested module is not installed.

## Stable errors

| Code | Cause |
|---|---|
| `MODULE_INVALID` | Invalid definition or capability |
| `MODULE_DUPLICATE` | Module already registered under that name |
| `MODULE_NOT_FOUND` | Module requested by the CLI was not found |
| `MODULE_CAPABILITY_MISSING` | Unknown, undeclared or explicitly disabled capability |
| `MODULE_DEPENDENCY_MISSING` | Missing required module or dependency cycle |
| `MODULE_INSTALL_FAILED` | Adapter, `setup()` or service failure |
| `MODULE_NOT_INSTALLED` | Stopping a module that is not installed |

## Tests

```ts
import { createModuleHarness, defineModule } from "raiton/framework"

const harness = createModuleHarness()
await harness.install(defineModule({ name: "test" }))
expect(harness.services.has("test")).toBe(true)
await harness.close()
```

The harness exposes `manager`, `services`, `install()`, `close()` and `reset()`.
It installs a module in isolation, checks its capabilities and drives its
lifecycle without starting an HTTP server or touching the global manager.

## See also

- [Application ports](/docs/ports) — the contracts exposed by modules
- [Domain kits](/docs/kits) — assemble modules into verticals
- [Configuration](/docs/configuration#modules)
- [Manifest and introspection](/docs/manifest)
- [Project structure](/docs/project-structure)
