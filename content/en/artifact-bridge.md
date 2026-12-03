---
title: "Artifact bridge"
description: "Mount artifacts provided by packages, non-conventional files, middleware and hooks with artifacts.bridge.ts."
section: fonctionnalites
order: 35
since: "6.12"
---

The artifact bridge mounts code the suffix scan cannot discover: artifacts
provided by npm packages, local files outside the convention, application
middleware and hooks.

:::note
The bridge is **optional**. Without `artifacts.bridge.ts`, the application
behaves exactly like the suffix scan.
:::

## File

By default, Raiton discovers `artifacts.bridge.ts` in the project `rootDir`
(`source/` by default).

```ts
// source/artifacts.bridge.ts
import { defineArtifactBridge } from "raiton/core"

import { UsersController } from "@acme/users"
import { AuthMiddleware } from "@acme/auth"
import { auditHook } from "./hooks/audit.ts"
import { LegacyController } from "./legacy/handlers.ts"

export default defineArtifactBridge({
  artifacts: [
    // Already imported classes (recommended form)
    UsersController,

    // Modules: every decorated export is inspected
    "@acme/analytics",
    "@acme/legacy/dist/index.js",

    // Local file outside the convention
    "./legacy/handlers.ts",

    // Application middleware
    { middleware: AuthMiddleware, name: "acme-auth" },

    // Lifecycle hook
    { hook: "onRequest", handler: auditHook, name: "acme-audit" },

    // Artifact hook (@HookFor)
    { artifactHook: WelcomeControllerHook },
  ],
})
```

The bridge does not replace `main.ts`: bootstrap, configuration and plugins stay
in `main.ts`.

## Configuration

```ts
// raiton.config.ts
export default {
  rootDir: "./source",
  artifacts: {
    // Explicit path, relative to the workdir or rootDir.
    // `false` disables the bridge entirely.
    bridge: "./artifacts.bridge.ts",
    // Discovery of self-describing direct dependencies (default: true).
    packages: true,
    // Optional restriction to specific packages.
    packageAllowlist: ["@acme/users"],
  },
}
```

| Option | Default | Role |
|---|---|---|
| `artifacts.bridge` | `artifacts.bridge.ts` | Bridge path, or `false` to disable it |
| `artifacts.packages` | `true` | Discovers self-describing direct dependencies |
| `artifacts.packageAllowlist` | — | Restricts discovery to these dependencies |

## Entry types

| Entry | Result |
|---|---|
| `UsersController` | Classification by decorator metadata |
| `"@acme/users"` | Imports the module, inspects every named and `default` export |
| `"./legacy/handlers.ts"` | Local file outside the convention |
| `{ middleware, name?, order? }` | Global middleware, after built-in middleware |
| `{ hook, handler, name?, priority? }` | Lifecycle hook (`onRequest`, `preParsing`, `preHandler`, `onSend`, `onResponse`, `onError`) |
| `{ artifactHook: Class, name? }` | `@HookFor(Target)` class; targets a `@Hookable` controller or service method |
| `{ plugin }` | Delegates to `application.register(plugin)`; also accepts a `@Plugin()` class |

Modules, agents, kits and artifact hooks exposed by a package are discovered like
other decorated artifacts. See [Modules](/docs/modules),
[Agents and AI](/docs/agents), [Domain kits](/docs/kits) and
[Hooks](/docs/hooks).

A function without metadata and without a descriptor is ambiguous: it is
rejected with `BRIDGE_ARTIFACT_AMBIGUOUS`.

## Self-describing packages

A **direct** dependency can declare its artifacts:

```json
{
  "name": "@acme/users",
  "peerDependencies": { "raiton": "^6" },
  "raiton": {
    "artifacts": [
      "./dist/users.controller.js",
      "./dist/users.service.js"
    ]
  }
}
```

Or expose a bridge module:

```json
{
  "raiton": {
    "artifacts": "./dist/artifacts.bridge.js"
  }
}
```

Package contract:

- declare `raiton` as a `peerDependency`, never bundle it;
- do not ship a nested copy of Raiton;
- ship JavaScript executable by the target runtime;
- import `reflect-metadata` once at the application level.

Transitive dependencies are not discovered. There is no recursive
`node_modules` scan.

## CLI

```bash
bun raiton artifact --dump --json   # scan/bridge origin, type, package, module, file
bun raiton inspect --json           # `bridge` section of the manifest
bun raiton why GET /users           # route origin, package and module
bun raiton doctor                   # bridge diagnostics
```

At runtime, debug surfaces expose the same inventory:
`/__raiton/ecosystem`, `/__raiton/packages`, `/__raiton/plugins`,
`/__raiton/modules` and `/__raiton/artifacts` (MCP tools `ecosystem.get`,
`packages.list`, `plugins.list`, `modules.list`, `artifacts.list`). See
[Runtime debug](/docs/debug#packages-plugins-and-modules).

`build`, `dev` and `start` load the bridge automatically. On Node.js, the bridge
is compiled to `.raiton/server/artifacts.bridge.mjs`; `raiton build` must run
before `raiton start`.

## Hot reload

- Bun and Deno: the bridge file is watched; additions, removals and changes are
  reconciled without a full restart.
- Node.js: the existing controlled restart is used.
- External package modules are not watched: restart after updating them.

Reload removes only bridge-owned artifacts. Routes, instances, middleware and
hooks discovered by the local scan remain intact.

## Diagnostics

All codes are stable and point to this guide:

| Code | Cause |
|---|---|
| `BRIDGE_FILE_NOT_FOUND` | Configured path not found |
| `BRIDGE_FILE_INVALID_EXPORT` | Missing or invalid default export |
| `BRIDGE_IMPORT_FAILED` | Exception during import |
| `BRIDGE_MODULE_NOT_FOUND` | Unresolvable specifier |
| `BRIDGE_ENTRY_INVALID` | Unsupported entry |
| `BRIDGE_ARTIFACT_NOT_FOUND` | Module without a decorated artifact |
| `BRIDGE_ARTIFACT_AMBIGUOUS` | Function without metadata or descriptor |
| `BRIDGE_NAME_COLLISION` | Two classes share the same DI name |
| `BRIDGE_ABI_MISMATCH` | Incompatible Raiton copy in a package |
| `BRIDGE_RUNTIME_UNSUPPORTED` | TypeScript entry on a runtime that cannot read it |
| `BRIDGE_NOT_BUNDLED` | Bridge not compiled for Node.js |
| `BRIDGE_PACKAGE_FIELD_INVALID` | Invalid `package.json#raiton.artifacts` |
| `BRIDGE_HOOK_UNKNOWN` | Unsupported hook |

The `BRIDGE_ARTIFACT_DUPLICATE` and `BRIDGE_DUPLICATE_MOUNT` codes are
informational: the first artifact encountered is kept.

## Performance

An absent bridge costs only a few existence checks. Entries form an explicit
allowlist: no unbounded glob and no recursive `node_modules` scan is performed.

## See also

- [Project structure](/docs/project-structure)
- [Manifest](/docs/manifest)
- [Inspection CLI](/docs/cli-inspect)
