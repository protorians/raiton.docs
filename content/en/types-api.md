---
title: "API and security typings"
description: "Type authentication, GraphQL, CQRS, MCP, CSRF, artifacts and HTTP responses in Raiton, with concrete examples."
section: reference
order: 56
since: "6.6"
---

This page gathers the types of the API and security surfaces: identity, GraphQL,
CQRS, MCP, CSRF, artifacts and responses. Most come from `raiton/types`; TypeBox
schemas come from `raiton/contracts` and a few schema variants are imported from
a submodule, noted below.

## Authentication

Authentication types describe a request's journey: extracting a credential,
verifying it, deciding and producing a principal.

```ts
type AuthStrategyType =
  | "jwt" | "bearer" | "local" | "api-key"
  | "oauth2" | "oidc" | "session" | "custom"

type AuthDecision = "anonymous" | "authenticated" | "optional" | "failed"

type AuthFailureReason =
  | "missing" | "invalid" | "expired" | "malformed"
  | "audience" | "signature" | "issuer"
  | "store-unavailable" | "insufficient" | "error"
```

| Type | Role |
|---|---|
| `AuthCredential` | Extracted credential (`kind`, `token`, `scheme`, `source`) |
| `AuthCredentialKind` | Origin: `bearer`, `cookie`, `header`, `query`, `session`, … |
| `AuthPrincipal<TAttributes>` | Public identity (`id`, `strategy`, `roles`, `scopes`) |
| `AuthChallenge` | `WWW-Authenticate` challenge |
| `AuthStrategyResult<T>` | Verification result |
| `AuthVerifyCallable` | Custom verification function |
| `AuthCredentialExtractor` | Credential extraction function |
| `AuthStrategyInterface` | Full strategy contract |
| `AuthStrategyDefinition` | Declaration in `auth.strategies` |
| `AuthConfigInterface` | `auth` block of `raiton.config.ts` |
| `AuthCookieConfigInterface` | Signed cookie (`name`, `secretEnv`, `sameSite`, …) |
| `AuthSessionConfigInterface` | Sessions (`store`, `cookie`, `rotate`, `ttlSec`, `csrf`) |
| `AuthPolicyInterface` | Route rules (`strategies`, `roles`, `scopes`, `public`) |
| `AuthContextInterface` | Current decision for a request |
| `AuthRequestContext` | Enriched HTTP context (`params`, `state`) |
| `AuthSessionInterface` | Server session |
| `AuthSessionStoreInterface` | Memory, Redis or custom store |
| `AuthEventPayloadInterface` | Authentication event |
| `AuthMetricsInterface` | Per-strategy counters |
| `AuthStrategyMetadataInterface` | Name, type and options of a decorated strategy |
| `AuthRegistryEntryInterface` | Registry entry (strategy, order, state) |
| `AuthHarnessInterface` | Test harness |
| `AuthHarnessOptionsInterface` | Harness strategies, configuration and clock |
| `AuthMiddlewareFactory` | Global authentication middleware factory |

The principal is what your code manipulates:

```ts
interface AuthPrincipal<TAttributes = Record<string, any>> {
  id: string
  strategy: string
  attributes?: TAttributes
  roles?: string[]
  scopes?: string[]
  sessionId?: string
  raw?: unknown
}
```

```ts
import { Get, CurrentUser } from "raiton/framework"
import type { AuthPrincipal } from "raiton/types"

export class ProfileController {
  @Get("/me")
  me(@CurrentUser() principal: AuthPrincipal<{ displayName: string }>) {
    return {
      id: principal.id,
      name: principal.attributes?.displayName,
      roles: principal.roles ?? [],
    }
  }
}
```

A custom strategy implements `AuthStrategyInterface`:

```ts
import type {
  AuthCredential,
  AuthRequestContext,
  AuthStrategyInterface,
  AuthStrategyResult,
} from "raiton/types"

export const apiKeyStrategy: AuthStrategyInterface = {
  name: "api-key",
  type: "api-key",
  enabled: true,
  challenge: () => "Bearer",
  extract(context: AuthRequestContext): AuthCredential | undefined {
    const token = context.req.headers.get("x-api-key")
    return token ? { kind: "header", token, source: "x-api-key" } : undefined
  },
  async authenticate(context, credential): Promise<AuthStrategyResult> {
    const valid = await verify(credential.token)
    return valid
      ? { success: true, principal: { id: valid.id, strategy: "api-key" } }
      : { success: false, reason: "invalid" }
  },
}
```

See [Passport authentication](/docs/authentication).

## GraphQL

GraphQL reuses TypeBox schemas: a field describes its arguments and return type
with `TSchema`.

```ts
type GraphQLOperationType = "query" | "mutation" | "subscription"

interface GraphQLContextInterface<TState = Record<string, any>> {
  request: ContextInterface
  principal: AuthPrincipal | null
  correlationId?: string
  state: TState
  [key: string]: any
}
```

| Type | Role |
|---|---|
| `GraphQLConfigInterface` | `graphql` block (`path`, `graphiql`, `limits`, `subscriptions`, `context`) |
| `GraphQLLimitsInterface` | Depth, complexity, aliases, size, timeout, rate |
| `GraphQLSubscriptionsConfigInterface` | Transports (`sse`, `websocket`), connections, heartbeat |
| `GraphQLArgumentDefinition` | Argument (`name`, `schema`, `required`, `defaultValue`) |
| `GraphQLFieldDefinition` | Resolved field (`type`, `args`, `resolver`, `roles`, `scopes`) |
| `GraphQLTypeDefinition` | Named type (`object`, `input`, `enum`, `scalar`, `union`, `interface`) |
| `GraphQLOperationDefinition` | Registered operation (type, args, handler, resolver) |
| `GraphQLResolverMetadataInterface` | Resolver and discovered fields |
| `GraphQLRequestPayload` | GraphQL body (`query`, `variables`, `operationName`) |
| `GraphQLExecutionResult` | `data`, `errors`, `extensions` |
| `GraphQLErrorPayload` | Stable error (`message`, `path`, `extensions.code`) |
| `GraphQLErrorLocation` / `GraphQLErrorExtensions` | Error position and extensions |
| `GraphQLDocumentNode` | Parsed document (operations, fragments) |
| `GraphQLOperationNode` | Operation (`query`, `mutation`, `subscription`) |
| `GraphQLFragmentNode` | Named fragment and type condition |
| `GraphQLSelectionNode` | Field, fragment or inline fragment |
| `GraphQLSchemaSnapshot` | SDL, hash, types and operations |
| `GraphQLHarnessInterface` | `execute()`, `sdl()`, `reset()` |
| `GraphQLHarnessOptionsInterface` | Harness schema, resolvers and context |

```ts
import type { GraphQLContextInterface } from "raiton/types"

export async function resolveViewer(
  _source: unknown,
  _args: Record<string, never>,
  context: GraphQLContextInterface,
) {
  return { id: context.principal?.id ?? "anonymous" }
}
```

See [GraphQL API](/docs/graphql).

## CQRS

A command changes state, a query reads it. Each has **exactly one handler**.

```ts
type CqrsKind = "command" | "query"

interface CqrsContract<TKind extends CqrsKind = CqrsKind, TPayload = any, TResult = any> {
  readonly kind: TKind
  readonly name: string
  readonly version: number
  readonly payload: TSchema
  readonly result?: TSchema
  readonly validate: (input: unknown) => { success: boolean; value?: TPayload; issues?: CqrsValidationIssue[] }
  create(payload: TPayload): CqrsMessage<TKind, TPayload, TResult>
  readonly key: string
}

interface CqrsMessage<TKind extends CqrsKind = CqrsKind, TPayload = any, TResult = any> {
  kind: TKind
  name: string
  version: number
  payload: TPayload
  id: string
  metadata?: CqrsMessageMetadataInterface
  readonly __result?: TResult
}
```

| Type | Role |
|---|---|
| `CqrsCommand<TPayload, TResult>` | `CqrsMessage<"command", …>` alias |
| `CqrsQuery<TPayload, TResult>` | `CqrsMessage<"query", …>` alias |
| `CqrsMessageMetadataInterface` | Correlation, causation, idempotency, actor, headers |
| `CqrsValidationIssue` | Validation issue (`path`, `code`, `message`) |
| `CqrsContextInterface` | Handler context (principal, ids, depth, unit of work) |
| `CqrsUnitOfWorkInterface` | `begin`, `commit`, `rollback` |
| `CqrsMiddleware` | `(context, next) => Promise<void>` |
| `CqrsHandlerCallable` | `(message, context) => any` |
| `CqrsHandlerOptionsInterface` | Version, idempotency, roles, scopes, query dispatch |
| `CqrsHandlerMetadataInterface` | Discovered metadata |
| `CqrsHandlerRegistrationInterface` | Registered handler |
| `CqrsConfigInterface` | `cqrs` block (`maxDepth`, `timeoutMs`, idempotency, async, events) |
| `CqrsAsyncReceiptInterface` | Async receipt (`queued`, `running`, `completed`, …) |
| `CqrsResultStoreInterface` | Receipt store |
| `CqrsIdempotencyStoreInterface` | Idempotency store |
| `CqrsHarnessInterface` | Test harness |
| `CqrsHarnessOptionsInterface` | Harness handlers, middleware, configuration and principal |
| `CqrsInfer<S>` | Type inferred from a TypeBox schema |

```ts
import type { CqrsContextInterface } from "raiton/types"

export async function handleRename(
  message: { payload: { userId: string; name: string } },
  context: CqrsContextInterface,
) {
  if (!context.principal?.roles?.includes("admin")) {
    throw new Error("forbidden")
  }
  await users.rename(message.payload.userId, message.payload.name)
}
```

See [CQRS](/docs/cqrs).

## MCP

MCP types describe the servers, tools, prompts and resources exposed to agents.

| Type | Role |
|---|---|
| `McpElementType` | `tool`, `prompt`, `resource`, `resource-template`, `read` |
| `McpArgumentType` | `string`, `number`, `boolean`, `integer`, `array`, `object`, `null` |
| `McpToolAnnotations` | `readOnlyHint`, `destructiveHint`, `idempotentHint`, `openWorldHint` |
| `McpArgumentSchema` | Argument schema (`type`, `enum`, `items`, `properties`) |
| `McpArgumentMetaInterface` | Discovered argument (`name`, `schema`, `required`) |
| `McpElementMetaInterface` | Discovered element (`name`, `arguments`, `inputSchema`, `scopes`, `annotations`) |
| `McpServerMetaInterface` | Full server (tools, prompts, resources, limits) |
| `McpServerOptionsInterface` | `@McpServer` options |
| `McpToolOptions` | `@McpTool` options |
| `McpServerRegistrationInterface` | Server registered by the scan |
| `McpRouteDescriptorInterface` | HTTP route associated with a server |
| `McpNodeMethod` | Supported JSON-RPC methods |
| `McpInvocationContext` | Actor, scopes, headers, transport, session |
| `McpAuditEvent` | Audit event (duration, success, redacted arguments) |
| `McpTransportType` | `streamable-http` or `stdio` |
| `JsonRpcRequest` / `JsonRpcResponse` | JSON-RPC envelopes |
| `McpToolResultContent` | `text`, `image` or `resource` content |
| `McpTextContent` | Plain text content |

```ts
import type { McpToolOptions } from "raiton/types"

export const searchTool: McpToolOptions = {
  name: "search",
  description: "Search articles",
  annotations: { readOnlyHint: true },
  scopes: ["articles:read"],
}
```

See [MCP](/docs/mcp) and [MCP in practice](/docs/mcp-guide).

## CSRF

| Type | Role |
|---|---|
| `CsrfOptions` | Mode, secret, cookie, header, TTL, methods, skipped paths |
| `CsrfCookieOptions` | `httpOnly`, `secure`, `sameSite`, `path`, `domain`, `maxAge` |
| `CsrfClientDetectionConfig` | Detection header and skipped clients |
| `CsrfTokenPayload` | Token and expiry |
| `CsrfGuardOptions` | Mode, methods and paths protected by the guard |

```ts
import { Security } from "raiton/framework"
import type { CsrfOptions } from "raiton/types"

const options: CsrfOptions = {
  cookieName: "csrf",
  headerName: "x-csrf-token",
  methods: ["POST", "PUT", "PATCH", "DELETE"],
}

app.use(Security.csrf(options))
```

See [Security](/docs/security).

## Artifacts and bridge

| Type | Role |
|---|---|
| `ArtifactKind` | `controller`, `socket`, `mcp`, `scheduler`, `event`, `di`, `middleware`, `hook`, `plugin` |
| `ArtifactOrigin` | `scan`, `bridge` or `package` |
| `ArtifactsConfigInterface` | `artifacts` block (`types`, `bridge`, `packages`, `packageAllowlist`) |
| `ArtifactBridgeEntry` | Constructor, path, middleware, hook or plugin |
| `ArtifactBridgeDefinition` | `{ artifacts: [...] }` |
| `ResolvedBridgeArtifact` | Mounted artifact (kind, construct, routes, middleware…) |
| `UnresolvedBridgeArtifact` | Rejected entry with reason and code |
| `ArtifactBridgeDescriptor` | Bridge result (file, artifacts, diagnostics) |
| `BridgeDiagnostic` | Stable diagnostic (`code`, `severity`, `action`, `docsUrl`) |
| `BridgeManifestSection` | `bridge` section of the manifest |

```ts
import type { ArtifactBridgeDefinition } from "raiton/types"
import { AuditPlugin } from "./plugins/audit.plugin"

export default {
  artifacts: [
    AuditPlugin,
    "./legacy/router.ts",
    { plugin: AuditPlugin },
  ],
} satisfies ArtifactBridgeDefinition
```

See [Artifact bridge](/docs/artifact-bridge).

## TypeBox contracts

Contracts do not live in `raiton/types` but in `raiton/contracts`: TypeBox
schemas produce both runtime validation and the TypeScript type.

```ts
import { t } from "raiton/contracts"
import type { Infer, Static, TSchema, ContractSchema, ContractIssue } from "raiton/contracts"

const User = t.object({
  id: t.string(),
  email: t.string().email(),
})

type User = Infer<typeof User>   // equivalent to Static<typeof User>
```

| Type | Role |
|---|---|
| `TSchema` | Base TypeBox schema |
| `Static<S>` | TypeScript type inferred from a TypeBox schema |
| `Infer<S>` | `Static<S>` alias exposed by Raiton |
| `ContractSchema` | Contract usable by `@Input`, `@Output`, OpenAPI and the client |
| `ContractIssue` | Validation issue (`path`, `code`, `message`, `expected`, `received`) |

```ts
import { t } from "raiton/contracts"
import type { Infer } from "raiton/contracts"

const CreateUser = t.object({
  email: t.string().email(),
  name: t.string().min(2),
})

type CreateUser = Infer<typeof CreateUser>
```

See [Contracts](/docs/contracts) and [Validation](/docs/validation).

## Responses and schemas

`HttpResponseInterface` comes from `raiton/types`. The `IHttpResponse`,
`IScheme*` and declarative guard variants are imported from their submodule:

```ts
import type { HttpResponseInterface } from "raiton/types"
import type { IHttpResponse } from "raiton/types/http-responses"
import type { IScheme, ISchemeOptions } from "raiton/types/scheme"
import type { IAccessGuardDeclaration } from "raiton/types/access-guards"
```

| Type | Role |
|---|---|
| `HttpResponseBaseInterface` | `message` and `statusCode` |
| `HttpResponseInterface<T>` | Full response (`statusCode`, `data`, `error`, `errorStack`) |
| `ErrorResponseInterface` | Normalized error (`id`, `code`, `statusCode`, `error`) |
| `IHttpResponse<T>` | Variant without `errorStack` |
| `IScheme` | Body/params/query/response schema builder |
| `ISchemeConfig` | Schemas per location |
| `ISchemeOptions` | Resolved TypeBox objects |
| `ISchemePropertyOptions` | `optional` |

```ts
import type { HttpResponseInterface } from "raiton/types"

export function ok<T>(data: T): HttpResponseInterface<T> {
  return { statusCode: 200, message: "OK", data, error: false }
}
```

## Access guards

`IAccessGuardDeclaration` describes a declarative guard:

```ts
interface IAccessGuardDeclaration {
  credential?: boolean
  capabilities?: string[]
}
```

It complements `GuardOptions`, `GuardCallable` and `GuardDeclaration` used by
the core executable guards.

## Best practices

- Derive authentication, GraphQL, CQRS and MCP payloads from your TypeBox
  schemas rather than duplicating interfaces.
- Use `AuthPrincipal` as an output type, never `unknown`.
- In a GraphQL resolver, `GraphQLContextInterface` carries `principal`,
  `request` and `state`: do not re-read the raw request.
- For CQRS, `CqrsCommand` and `CqrsQuery` make the intent explicit.
- Bridge diagnostics (`BridgeDiagnostic`) are stable: parse `code`, not
  `message`.

## See also

- [Framework typings](/docs/types)
- [Core and HTTP typings](/docs/types-core)
- [Time and async typings](/docs/types-runtime)
- [Authentication](/docs/authentication)
- [GraphQL](/docs/graphql)
- [CQRS](/docs/cqrs)
- [MCP](/docs/mcp)
- [Security](/docs/security)
- [Artifact bridge](/docs/artifact-bridge)
