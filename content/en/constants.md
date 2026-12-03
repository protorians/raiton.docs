---
title: "Constants"
description: "Reference for Raiton constants: METADATA_KEYS for reflect-metadata, PORT_TOKENS tokens, stable symbols and microservice identifiers."
section: reference
order: 59
since: "6.0"
---

The framework system constants are exposed through `raiton/framework`.
`PORT_TOKENS` comes from `source/types/ports.ts`; the others from
`source/framework/constants/`.

```ts
import { METADATA_KEYS, MICROSERVICE_NAME, PORT_TOKENS } from "raiton/framework"
```

| Constant | Role |
|---|---|
| [`METADATA_KEYS`](#metadatakeys) | `reflect-metadata` keys used by decorators |
| [`MICROSERVICE_NAME`](#microservicename) | Reserved microservice identifiers |
| [`PORT_TOKENS`](#port_tokens) | Application port tokens |

These constants are mainly for advanced tooling: artifact inspection,
documentation generation, separately compiled packages or integrations that read
controller metadata. For everyday application code, use the public decorators and
helpers instead of manipulating metadata directly.

## `METADATA_KEYS`

`METADATA_KEYS` centralizes the `Symbol.for(...)` keys used by decorators to store
metadata on classes, methods and parameters.

```ts
export const METADATA_KEYS = {
  CONTROLLERS: Symbol.for("raiton:controller:meta"),
  // ...
}
```

### Why `Symbol.for`?

`Symbol.for("...")` uses the global symbol registry. Two copies of the framework
in `node_modules`, or an artifact package compiled separately, therefore get the
**same symbol** for a given key.

With `Symbol("...")`, each copy would create a distinct symbol and an artifact
package could not read metadata set by the host application (or the other way
around). This is the use case covered by spec 004, FR-048.

:::note
Never replace a key with a string or a local `Symbol()`: you would break metadata
reads across packages.
:::

### Available keys

| Key | Symbol | Used by |
|---|---|---|
| `CONTROLLERS` | `raiton:controller:meta` | `@Controllable`, controller routes and middlewares |
| `SOCKETS` | `raiton:socket:meta` | `@Socket` |
| `SOCKET_EVENTS` | `raiton:socket:event:meta` | Socket events (external artifacts / compatibility) |
| `ROUTE_PARAMETERS` | `raiton:route:meta` | `@Param`, `@Query`, `@Body`, `@Headers`, `@Cookie`, `@Req`, `@Reply`, `@UploadedFile` |
| `GRAFTS` | `raiton:graft:meta` | Artifact grafts (advanced use) |
| `CONTAINER` | `raiton:container:meta` | `@Injectable`, injection container |
| `INJECT_PARAMETERS` | `raiton:inject:parameters` | `@Inject` on constructor parameters |
| `INJECT_PROPERTIES` | `raiton:inject:properties` | `@Inject` on properties |
| `API_RESPONSES` | `raiton:api:responses` | `@ApiResponse` and its shortcuts |
| `API_REQUEST_BODY` | `raiton:api:requestBody` | `@ApiBody` |
| `API_PARAMETERS` | `raiton:api:parameters` | `@ApiParam`, `@ApiQuery` |
| `API_ENUMS` | `raiton:api:enums` | Enum registry for OpenAPI schemas |
| `API_TAGS` | `raiton:api:tags` | `@ApiTags` |
| `API_OPERATION` | `raiton:api:operation` | `@ApiOperation` |
| `API_SECURITY` | `raiton:api:security` | `@ApiSecurity` |
| `API_PROPERTY` | `raiton:api:property` | `@ApiProperty` |
| `ROUTE_INTERACTION` | `raiton:route:interaction` | `@RouteInteraction` |
| `CACHE` | `raiton:route:cache` | `@Cache` |
| `HEALTH_CHECK` | `raiton:health:check` | `@HealthCheck` |
| `MCP` | `raiton:mcp:meta` | `@McpServer` |
| `MCP_ELEMENTS` | `raiton:mcp:elements` | MCP elements (advanced use) |
| `MCP_ARGUMENTS` | `raiton:mcp:arguments` | `@McpTool` arguments |
| `PLUGIN` | `raiton:plugin:meta` | `@Plugin` |
| `MODULE` | `raiton:module:meta` | `@Module` and the module kernel |
| `AGENT` | `raiton:agent:meta` | `@Agent` |
| `AGENT_TOOLS` | `raiton:agent:tools` | `@AgentTool` tools |
| `AGENT_GUARDRAILS` | `raiton:agent:guardrails` | `@AgentGuardrail` guardrails |
| `KIT` | `raiton:kit:meta` | `@Kit` |
| `ENCRYPTED` | `raiton:vault:encrypted` | `@Encrypted` fields |
| `HOOKABLE` | `raiton:hookable:meta` | `@Hookable` |
| `HOOK_FOR` | `raiton:artifact-hook:meta` | `@HookFor` |
| `ARTIFACT_HOOKS` | `raiton:artifact-hook:methods` | `@Before`, `@After`, `@Around`, `@OnError` methods |
| `SCHEDULER` | `raiton:scheduler:meta` | `@Scheduler`, `@Cron`, `@Every`, `@Timeout`, `@Task` |
| `EVENT_CONTRACT` | `raiton:event:contract` | `@EventContract` |
| `EVENT_SUBSCRIBER` | `raiton:event:subscriber` | `@EventSubscriber` |
| `EVENT_HANDLERS` | `raiton:event:handlers` | `@OnEvent` methods |
| `CONTRACT_INPUT` | `raiton:contract:input` | `@Input`, `@Output` and `@Example` (route contracts) |
| `CONTRACT_OUTPUT` | `raiton:contract:output` | Reserved for contract output |
| `PUBLIC_EXPORT` | `raiton:docs:public-export` | Documentation discoverability marker |

A few details:

- `CONTRACT_INPUT` actually stores the whole route contract (`input`, `output`,
  `examples`). `CONTRACT_OUTPUT` is kept as a reserved key: the current
  implementation does not write a separate metadata entry for output.
- `SOCKET_EVENTS`, `GRAFTS`, `MCP_ELEMENTS` and `PUBLIC_EXPORT` are mainly meant
  for artifact packages and tooling. The framework does not consume all of them
  directly in its own code.
- The shapes of stored objects (`ControllerMetaInterface`, `ParamMetaInterface`,
  etc.) are internal and may change. Only the symbols are guaranteed stable.

### Reading metadata

`reflect-metadata` must be imported once at the entry point.

```ts
import "reflect-metadata"
import { METADATA_KEYS } from "raiton/framework"

// Controller metadata: prefix, routes, middlewares
const controller = Reflect.getMetadata(
  METADATA_KEYS.CONTROLLERS,
  UsersController.prototype,
)

// Parameters declared for a route method
const parameters = Reflect.getMetadata(
  METADATA_KEYS.ROUTE_PARAMETERS,
  UsersController,
)?.["create"]

// Route input/output contract
const contract = Reflect.getOwnMetadata(
  METADATA_KEYS.CONTRACT_INPUT,
  UsersController.prototype,
  "create",
)
```

For common use cases, prefer the framework helpers:

- `getControllerMetadata()` in `source/core/controller/metadata.ts`
- `getRouteContract()` in `source/contracts/decorators.ts`
- `getHealthCheckMetadata()` / `isHealthCheck()` in
  `source/framework/decorators/health-check.decorator.ts`
- `getCacheMetadata()` in `source/framework/cache/cache.decorator.ts`

### Writing metadata from an artifact

An artifact package can set its own metadata with the same key so the host
application can read it:

```ts
import "reflect-metadata"
import { METADATA_KEYS } from "raiton/framework"

Reflect.defineMetadata(
  METADATA_KEYS.SCHEDULER,
  { name: "external", queue: "default", jobs: [] },
  ExternalScheduler,
)
```

This practice is reserved for advanced integrations. In regular applications,
declare your classes with Raiton decorators: the framework writes and reads the
metadata for you.

## `MICROSERVICE_NAME`

Constant reserved for microservice identification.

| Key | Value | Role |
|---|---|---|
| `INDEX` | `"Current:Microservice"` | Name of the current microservice index |

```ts
import { MICROSERVICE_NAME } from "raiton/framework"

console.log(MICROSERVICE_NAME.INDEX) // "Current:Microservice"
```

In the current version, `MICROSERVICE_NAME` is not consumed by the framework
core. It is kept as a stable extension point for artifacts and tools that need to
name a microservice index.

## `PORT_TOKENS`

`PORT_TOKENS` groups the [application port](/docs/ports) tokens. It is a frozen
object of stable strings, exported by `raiton/framework` and `raiton/types`:

```ts
import { PORT_TOKENS } from "raiton/framework"

PORT_TOKENS.notifier     // "raiton:port:notifier"
PORT_TOKENS.storage      // "raiton:port:storage"
PORT_TOKENS.search       // "raiton:port:search"
PORT_TOKENS.payments     // "raiton:port:payments"
PORT_TOKENS.workflow     // "raiton:port:workflow"
PORT_TOKENS.webhooks     // "raiton:port:webhooks"
PORT_TOKENS.flags        // "raiton:port:flags"
PORT_TOKENS.translator   // "raiton:port:translator"
PORT_TOKENS.analytics    // "raiton:port:analytics"
PORT_TOKENS.integrations // "raiton:port:integrations"
```

`PortToken` is the union of these values. Modules use these tokens in the service
locator; see [Application ports](/docs/ports) for the contracts.

## Best practices

- import `reflect-metadata` once, before your decorators
- use `METADATA_KEYS` instead of copying `"raiton:..."` strings or creating a
  local `Symbol()`
- do not modify controller metadata outside an artifact or a dedicated tool
- treat metadata structures as internal: they may change between versions
- for application needs, use the documented decorators and helpers

## See also

- [Enums](/docs/enums) — framework enums
- [Decorators](/docs/decorators) — decorators that write this metadata
- [Types](/docs/types) — internal and public interfaces
- [Artifact bridge](/docs/artifact-bridge) — mounting non-conventional artifacts
