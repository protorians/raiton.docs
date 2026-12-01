---
title: "Typages API et sécurité"
description: "Typer l'authentification, GraphQL, CQRS, MCP, CSRF, les artefacts et les réponses HTTP dans Raiton, avec des exemples concrets."
section: reference
order: 56
since: "6.6"
---

Cette page rassemble les types des surfaces API et sécurité : identité,
GraphQL, CQRS, MCP, CSRF, artefacts et réponses. La plupart viennent de
`raiton/types` ; les schémas TypeBox viennent de `raiton/contracts` et quelques
variantes de schéma s'importent par sous-module, signalé plus bas.

## Authentification

Les types d'authentification décrivent le parcours d'une requête : extraction
d'un credential, vérification, décision et principal.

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

| Type | Rôle |
|---|---|
| `AuthCredential` | Credential extrait (`kind`, `token`, `scheme`, `source`) |
| `AuthCredentialKind` | Origine : `bearer`, `cookie`, `header`, `query`, `session`, … |
| `AuthPrincipal<TAttributes>` | Identité publique (`id`, `strategy`, `roles`, `scopes`) |
| `AuthChallenge` | Challenge `WWW-Authenticate` |
| `AuthStrategyResult<T>` | Résultat d'une vérification |
| `AuthVerifyCallable` | Fonction de vérification personnalisée |
| `AuthCredentialExtractor` | Fonction d'extraction d'un credential |
| `AuthStrategyInterface` | Contrat complet d'une stratégie |
| `AuthStrategyDefinition` | Déclaration dans `auth.strategies` |
| `AuthConfigInterface` | Bloc `auth` de `raiton.config.ts` |
| `AuthCookieConfigInterface` | Cookie signé (`name`, `secretEnv`, `sameSite`, …) |
| `AuthSessionConfigInterface` | Sessions (`store`, `cookie`, `rotate`, `ttlSec`, `csrf`) |
| `AuthPolicyInterface` | Règles d'une route (`strategies`, `roles`, `scopes`, `public`) |
| `AuthContextInterface` | Décision courante pour une requête |
| `AuthRequestContext` | Contexte HTTP enrichi (`params`, `state`) |
| `AuthSessionInterface` | Session serveur |
| `AuthSessionStoreInterface` | Store mémoire, Redis ou custom |
| `AuthEventPayloadInterface` | Événement d'authentification |
| `AuthMetricsInterface` | Compteurs par stratégie |
| `AuthStrategyMetadataInterface` | Nom, type et options d'une stratégie décorée |
| `AuthRegistryEntryInterface` | Entrée du registre (stratégie, ordre, état) |
| `AuthHarnessInterface` | Harnais de test |
| `AuthHarnessOptionsInterface` | Stratégies, configuration et horloge du harnais |
| `AuthMiddlewareFactory` | Fabrique du middleware d'authentification global |

Le principal est ce que votre code manipule :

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

Une stratégie personnalisée implémente `AuthStrategyInterface` :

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

Voir [Authentification Passport](/docs/authentication).

## GraphQL

GraphQL réutilise les schémas TypeBox : un champ décrit ses arguments et son
type de retour avec `TSchema`.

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

| Type | Rôle |
|---|---|
| `GraphQLConfigInterface` | Bloc `graphql` (`path`, `graphiql`, `limits`, `subscriptions`, `context`) |
| `GraphQLLimitsInterface` | Profondeur, complexité, alias, taille, timeout, débit |
| `GraphQLSubscriptionsConfigInterface` | Transports (`sse`, `websocket`), connexions, heartbeat |
| `GraphQLArgumentDefinition` | Argument (`name`, `schema`, `required`, `defaultValue`) |
| `GraphQLFieldDefinition` | Champ résolu (`type`, `args`, `resolver`, `roles`, `scopes`) |
| `GraphQLTypeDefinition` | Type nommé (`object`, `input`, `enum`, `scalar`, `union`, `interface`) |
| `GraphQLOperationDefinition` | Opération enregistrée (type, args, handler, resolver) |
| `GraphQLResolverMetadataInterface` | Résolveur et champs découverts |
| `GraphQLRequestPayload` | Corps GraphQL (`query`, `variables`, `operationName`) |
| `GraphQLExecutionResult` | `data`, `errors`, `extensions` |
| `GraphQLErrorPayload` | Erreur stable (`message`, `path`, `extensions.code`) |
| `GraphQLErrorLocation` / `GraphQLErrorExtensions` | Position et extensions d'erreur |
| `GraphQLDocumentNode` | Document parsé (opérations, fragments) |
| `GraphQLOperationNode` | Opération (`query`, `mutation`, `subscription`) |
| `GraphQLFragmentNode` | Fragment nommé et type conditionnel |
| `GraphQLSelectionNode` | Champ, fragment ou fragment inline |
| `GraphQLSchemaSnapshot` | SDL, hash, types et opérations |
| `GraphQLHarnessInterface` | `execute()`, `sdl()`, `reset()` |
| `GraphQLHarnessOptionsInterface` | Schéma, resolvers et contexte du harnais |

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

Voir [API GraphQL](/docs/graphql).

## CQRS

Une commande modifie l'état, une requête le lit. Chacune a **exactement un
handler**.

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

| Type | Rôle |
|---|---|
| `CqrsCommand<TPayload, TResult>` | Alias de `CqrsMessage<"command", …>` |
| `CqrsQuery<TPayload, TResult>` | Alias de `CqrsMessage<"query", …>` |
| `CqrsMessageMetadataInterface` | Corrélation, causation, idempotence, acteur, en-têtes |
| `CqrsValidationIssue` | Problème de validation (`path`, `code`, `message`) |
| `CqrsContextInterface` | Contexte du handler (principal, ids, profondeur, unit of work) |
| `CqrsUnitOfWorkInterface` | `begin`, `commit`, `rollback` |
| `CqrsMiddleware` | `(context, next) => Promise<void>` |
| `CqrsHandlerCallable` | `(message, context) => any` |
| `CqrsHandlerOptionsInterface` | Version, idempotence, rôles, scopes, dispatch depuis une requête |
| `CqrsHandlerMetadataInterface` | Métadonnées découvertes |
| `CqrsHandlerRegistrationInterface` | Handler enregistré |
| `CqrsConfigInterface` | Bloc `cqrs` (`maxDepth`, `timeoutMs`, idempotence, async, events) |
| `CqrsAsyncReceiptInterface` | Accusé asynchrone (`queued`, `running`, `completed`, …) |
| `CqrsResultStoreInterface` | Store des accusés |
| `CqrsIdempotencyStoreInterface` | Store d'idempotence |
| `CqrsHarnessInterface` | Harnais de test |
| `CqrsHarnessOptionsInterface` | Handlers, middlewares, configuration et principal |
| `CqrsInfer<S>` | Type inféré d'un schéma TypeBox |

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

Voir [CQRS](/docs/cqrs).

## MCP

Les types MCP décrivent les serveurs, outils, prompts et ressources exposés aux
agents.

| Type | Rôle |
|---|---|
| `McpElementType` | `tool`, `prompt`, `resource`, `resource-template`, `read` |
| `McpArgumentType` | `string`, `number`, `boolean`, `integer`, `array`, `object`, `null` |
| `McpToolAnnotations` | `readOnlyHint`, `destructiveHint`, `idempotentHint`, `openWorldHint` |
| `McpArgumentSchema` | Schéma d'argument (`type`, `enum`, `items`, `properties`) |
| `McpArgumentMetaInterface` | Argument découvert (`name`, `schema`, `required`) |
| `McpElementMetaInterface` | Élément découvert (`name`, `arguments`, `inputSchema`, `scopes`, `annotations`) |
| `McpServerMetaInterface` | Serveur complet (outils, prompts, ressources, limites) |
| `McpServerOptionsInterface` | Options de `@McpServer` |
| `McpToolOptions` | Options de `@McpTool` |
| `McpServerRegistrationInterface` | Serveur enregistré par le scan |
| `McpRouteDescriptorInterface` | Route HTTP associée à un serveur |
| `McpNodeMethod` | Méthodes JSON-RPC supportées |
| `McpInvocationContext` | Acteur, scopes, en-têtes, transport, session |
| `McpAuditEvent` | Événement d'audit (durée, succès, arguments expurgés) |
| `McpTransportType` | `streamable-http` ou `stdio` |
| `JsonRpcRequest` / `JsonRpcResponse` | Enveloppes JSON-RPC |
| `McpToolResultContent` | Contenu `text`, `image` ou `resource` |
| `McpTextContent` | Contenu texte simple |

```ts
import type { McpToolOptions } from "raiton/types"

export const searchTool: McpToolOptions = {
  name: "search",
  description: "Cherche des articles",
  annotations: { readOnlyHint: true },
  scopes: ["articles:read"],
}
```

Voir [MCP](/docs/mcp) et [MCP en pratique](/docs/mcp-guide).

## CSRF

| Type | Rôle |
|---|---|
| `CsrfOptions` | Mode, secret, cookie, en-tête, TTL, méthodes, chemins ignorés |
| `CsrfCookieOptions` | `httpOnly`, `secure`, `sameSite`, `path`, `domain`, `maxAge` |
| `CsrfClientDetectionConfig` | En-tête de détection et clients ignorés |
| `CsrfTokenPayload` | Token et expiration |
| `CsrfGuardOptions` | Mode, méthodes et chemins protégés par le guard |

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

Voir [Sécurité](/docs/security).

## Artefacts et bridge

| Type | Rôle |
|---|---|
| `ArtifactKind` | `controller`, `socket`, `mcp`, `scheduler`, `event`, `di`, `middleware`, `hook`, `plugin` |
| `ArtifactOrigin` | `scan`, `bridge` ou `package` |
| `ArtifactsConfigInterface` | Bloc `artifacts` (`types`, `bridge`, `packages`, `packageAllowlist`) |
| `ArtifactBridgeEntry` | Constructeur, chemin, middleware, hook ou plugin |
| `ArtifactBridgeDefinition` | `{ artifacts: [...] }` |
| `ResolvedBridgeArtifact` | Artefact monté (kind, construct, routes, middleware…) |
| `UnresolvedBridgeArtifact` | Entrée refusée avec raison et code |
| `ArtifactBridgeDescriptor` | Résultat du bridge (fichier, artefacts, diagnostics) |
| `BridgeDiagnostic` | Diagnostic stable (`code`, `severity`, `action`, `docsUrl`) |
| `BridgeManifestSection` | Section `bridge` du manifeste |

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

Voir [Artifact bridge](/docs/artifact-bridge).

## Contrats TypeBox

Les contrats ne vivent pas dans `raiton/types` mais dans `raiton/contracts` :
les schémas TypeBox produisent à la fois la validation runtime et le type
TypeScript.

```ts
import { t } from "raiton/contracts"
import type { Infer, Static, TSchema, ContractSchema, ContractIssue } from "raiton/contracts"

const User = t.object({
  id: t.string(),
  email: t.string().email(),
})

type User = Infer<typeof User>   // équivalent de Static<typeof User>
```

| Type | Rôle |
|---|---|
| `TSchema` | Schéma TypeBox de base |
| `Static<S>` | Type TypeScript inféré d'un schéma TypeBox |
| `Infer<S>` | Alias de `Static<S>` exposé par Raiton |
| `ContractSchema` | Contrat utilisable par `@Input`, `@Output`, OpenAPI et le client |
| `ContractIssue` | Problème de validation (`path`, `code`, `message`, `expected`, `received`) |

```ts
import { t } from "raiton/contracts"
import type { Infer } from "raiton/contracts"

const CreateUser = t.object({
  email: t.string().email(),
  name: t.string().min(2),
})

type CreateUser = Infer<typeof CreateUser>
```

Voir [Contrats](/docs/contracts) et [Validation](/docs/validation).

## Réponses et schémas

`HttpResponseInterface` vient de `raiton/types`. Les variantes `IHttpResponse`,
`IScheme*` et le guard déclaratif s'importent par sous-module :

```ts
import type { HttpResponseInterface } from "raiton/types"
import type { IHttpResponse } from "raiton/types/http-responses"
import type { IScheme, ISchemeOptions } from "raiton/types/scheme"
import type { IAccessGuardDeclaration } from "raiton/types/access-guards"
```

| Type | Rôle |
|---|---|
| `HttpResponseBaseInterface` | `message` et `statusCode` |
| `HttpResponseInterface<T>` | Réponse complète (`statusCode`, `data`, `error`, `errorStack`) |
| `ErrorResponseInterface` | Erreur normalisée (`id`, `code`, `statusCode`, `error`) |
| `IHttpResponse<T>` | Variante sans `errorStack` |
| `IScheme` | Constructeur de schéma body/params/query/réponses |
| `ISchemeConfig` | Schémas par emplacement |
| `ISchemeOptions` | Objets TypeBox résolus |
| `ISchemePropertyOptions` | `optional` |

```ts
import type { HttpResponseInterface } from "raiton/types"

export function ok<T>(data: T): HttpResponseInterface<T> {
  return { statusCode: 200, message: "OK", data, error: false }
}
```

## Guards d'accès

`IAccessGuardDeclaration` décrit une garde déclarative :

```ts
interface IAccessGuardDeclaration {
  credential?: boolean
  capabilities?: string[]
}
```

Il complète `GuardOptions`, `GuardCallable` et `GuardDeclaration` utilisés par
les guards exécutables du noyau.

## Bonnes pratiques

- Dérivez les payloads d'authentification, GraphQL, CQRS et MCP de vos schémas
  TypeBox plutôt que de dupliquer les interfaces.
- Utilisez `AuthPrincipal` comme type de sortie, jamais `unknown`.
- Dans un resolver GraphQL, `GraphQLContextInterface` porte `principal`,
  `request` et `state` : ne relisez pas la requête brute.
- Pour CQRS, `CqrsCommand` et `CqrsQuery` rendent l'intention explicite.
- Les diagnostics de bridge (`BridgeDiagnostic`) sont stables : parsez `code`
  plutôt que `message`.

## Voir aussi

- [Typages du framework](/docs/types)
- [Typages du noyau et du HTTP](/docs/types-core)
- [Typages du temps et de l'asynchrone](/docs/types-runtime)
- [Authentification](/docs/authentication)
- [GraphQL](/docs/graphql)
- [CQRS](/docs/cqrs)
- [MCP](/docs/mcp)
- [Sécurité](/docs/security)
- [Artifact bridge](/docs/artifact-bridge)
