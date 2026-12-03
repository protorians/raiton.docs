---
title: "Domain kits"
description: "Assemble generic modules into domain kits with resources, compliance, seeds and scaffolding."
section: fonctionnalites
order: 48
since: "6.20"
---

A domain kit assembles generic modules (`auth`, `notify`, `storage`, `payments`,
`workflow`, …) and adds the domain model, rules, compliance, seeds, admin and
tests. A kit does not fork the modules it uses.

## Declare a kit

```ts
import { defineKit } from "raiton/framework"

export default defineKit({
  name: "commerce",
  version: "0.1.0",
  requires: ["auth", "notify", "storage", "payments", "search"],
  capabilities: [
    { name: "catalog", default: true },
    { name: "checkout", requires: ["catalog"], default: true },
    { name: "subscriptions", default: false },
  ],
  resources: [
    { name: "Product", kind: "entity" },
    { name: "Order", kind: "entity" },
    { name: "CheckoutWorkflow", kind: "workflow" },
  ],
  compliance: ["PCI-DSS"],
})
```

`*.kit.ts` files are discovered by the scan and exposed in `manifest.kits`.

A kit can also be a class:

```ts
import { Kit } from "raiton/framework"

@Kit({ name: "healthcare", requires: ["auth", "notify", "storage"], compliance: ["HIPAA"] })
export class HealthcareKit {
  setup(context) {}
}
```

A `@Kit()` class is an injectable singleton; its `setup(context)` receives the
`KitContext` and can register services.

### Definition fields

| Field | Type | Role |
|---|---|---|
| `name` | `string` | Unique identity |
| `version` | `string` | Kit version |
| `description` | `string` | Human-readable description |
| `requires` | `string[]` | Generic modules assembled by the kit |
| `capabilities` | `KitCapability[]` | `name`, `description`, `requires`, `default` |
| `resources` | `KitResource[]` | Domain resources |
| `compliance` | `string[]` | Target frameworks (`PCI-DSS`, `HIPAA`, …) |
| `metadata` | object | Free-form data |
| `setup(context)` | function | Installs the kit |

`resources` accept the `entity`, `repository`, `service`, `controller`, `event`,
`workflow`, `admin`, `seed`, `migration` and `test` kinds. Each resource can
carry `path` and `requires`.

### Installation context

```ts
interface KitContext {
  readonly name: string
  readonly definition: KitDefinition
  readonly enabledCapabilities: ReadonlySet<string>
  readonly services: {
    get<T = unknown>(token: string): T | undefined
    set<T = unknown>(token: string, value: T): void
    has(token: string): boolean
  }
}
```

The locator is shared with modules: a kit can consume the
[application ports](/docs/ports) exposed by the modules it assembles.

## Scaffold

```bash
bun raiton kit new commerce --dry-run
bun raiton kit new commerce
```

The scaffold creates `source/commerce/commerce.kit.ts`, a README and the
`resources/` directory. `--force` overwrites an existing file; `--json` returns
the plan without writing.

## Configuration

```ts
// raiton.config.ts
export default {
  kits: {
    enabled: true,
    install: ["commerce"],
    kits: {
      commerce: { capabilities: ["catalog", "checkout"] },
    },
  },
}
```

| Option | Default | Role |
|---|---|---|
| `kits.enabled` | `true` | Enable discovered kits |
| `kits.install` | — | Allowlist of kits |
| `kits.kits` | — | `enabled` and `capabilities` per kit |

A capability selection can be an array or an object
(`{ catalog: true, checkout: false }`). Without a selection, only
`default: true` capabilities are enabled. An unknown capability fails with
`KIT_INVALID`.

:::note
`*.kit.ts` files are discovered, registered and exposed in the manifest. Their
`setup()` is not run automatically at startup: call `installKit()` from your
bootstrap, a module or a plugin.
:::

## Programmatic management

```ts
import { KitRegistry, installKit, scaffoldKit } from "raiton/framework"

const kit = KitRegistry.get("commerce")!
const state = await installKit(kit, {
  capabilities: ["catalog", "checkout"],
})
const scaffold = scaffoldKit("commerce")
```

`installKit()` resolves capabilities, runs `setup(context)` and registers the kit
in the locator under its name. It returns a `KitState` (`registered`,
`installed`, `failed`, `stopped`). `scaffoldKit()` is pure: it produces the file
list without writing to disk; `raiton kit new` performs the write.
`normalizeKitCapabilities()` and `resolveKitCapabilities()` are exported for
tooling and tests.

The scaffold generates:

- `source/<kit>/<kit>.kit.ts` — the `defineKit()` definition;
- `source/<kit>/README.md` — the domain starting point;
- `source/<kit>/resources/.gitkeep` — the resources directory.

## Role in the ecosystem

- **Verticals**: commerce, fintech, healthcare, education, logistics, booking,
  CRM, helpdesk and CMS.
- **Compliance**: each kit declares its target frameworks (`PCI-DSS`, `HIPAA`,
  …).
- **Admin**: resources can be projected into `@raiton/studio`.
- **Manifest**: kits are exposed in `manifest.kits`.

## CLI

```bash
bun raiton kit list --json
bun raiton kit new commerce --json
```

## Stable errors

| Code | Cause |
|---|---|
| `KIT_INVALID` | Invalid definition or capability |
| `KIT_DUPLICATE` | Kit already registered |
| `KIT_NOT_FOUND` | Kit absent from the registry |
| `KIT_INSTALL_FAILED` | `setup(context)` failure |

## See also

- [Application ports](/docs/ports)
- [Modules and capabilities](/docs/modules)
- [Configuration](/docs/configuration#kits)
- [Manifest and introspection](/docs/manifest)
- [ORM and persistence](/docs/orm)
