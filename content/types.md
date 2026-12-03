---
title: "Typages du framework"
description: "Guide des types publics de Raiton : bootstrap, application, contexte HTTP, middlewares, injection, plugins, configuration et utilitaires, expliqués simplement."
section: reference
order: 53
since: "6.0"
---

Le package `raiton/types` regroupe les **interfaces publiques** du framework. Il
sert à typer le code applicatif sans dépendre des classes internes : point
d'entrée, handlers, middlewares, plugins, tâches, événements, files, CQRS,
authentification et GraphQL.

```ts
import type {
  ThreadInterface,
  ContextInterface,
  MiddlewareParametersInterface,
  PluginInterface,
} from "raiton/types"
import type { ApplicationInterface } from "raiton/types/application"
```

Tous les imports de cette page sont des **types** : utilisez `import type` pour
qu'ils disparaissent à la compilation et n'ajoutent aucun import runtime.

:::note
Un type décrit une **forme**, une classe fournit une **implémentation**. Par
exemple `ThreadInterface` décrit ce que le bootstrap reçoit, tandis que
`Application` est la classe que vous instanciez dans `source/main.ts`.
:::

## Où trouver quoi

| Import | Contenu |
|---|---|
| `raiton/types` | Interfaces et alias de types publics (cette page) |
| `raiton/contracts` | Schémas TypeBox et helpers `defineEvent`, `defineCommand`, `defineQuery` |
| `raiton/framework` | Décorateurs, classes et helpers runtime |
| `raiton/core` | Classes du noyau (`Application`, managers, bus) |

Quelques types ne sont pas réexportés par la barrière `raiton/types` et
s'importent par leur sous-module :

```ts
import type { ApplicationInterface } from "raiton/types/application"
import type { IHttpResponse } from "raiton/types/http-responses"
import type { IScheme, ISchemeOptions } from "raiton/types/scheme"
import type { IAccessGuardDeclaration } from "raiton/types/access-guards"
```

Un type n'est jamais indispensable pour démarrer : les décorateurs infèrent
beaucoup de choses. Il devient utile dès que vous voulez **nommer un contrat**
entre deux fichiers, exposer une fonction réutilisable ou éviter `any`.

## Choisir le bon type

| Besoin | Type à utiliser |
|---|---|
| Typer `source/main.ts` | `ThreadInterface` |
| Décrire une application | `ApplicationInterface` |
| Typer un handler ou un middleware | `ContextInterface`, `MiddlewareParametersInterface` |
| Décrire un plugin | `PluginInterface` ou `PluginClassInterface` |
| Décrire une configuration | `ConfigurableInterface` |
| Typer une tâche ou un job | `TaskContextInterface`, `JobInterface` |
| Typer un événement | `EventDefinition`, `EventPayload`, `EventContextInterface` |
| Typer une commande ou une requête | `CqrsContract`, `CqrsContextInterface` |
| Typer une identité authentifiée | `AuthPrincipal`, `AuthContextInterface` |
| Typer un resolver GraphQL | `GraphQLContextInterface`, `GraphQLOperationDefinition` |
| Typer un module | `ModuleDefinition`, `ModuleContext`, `ModuleHealth` |
| Typer un agent ou un outil | `AgentDefinition`, `AgentToolContext`, `AgentGuardrail` |
| Typer un hook d'artefact | `ArtifactHookContext`, `HookableOptions` |
| Typer un kit métier | `KitDefinition`, `KitResource` |
| Typer une enveloppe chiffrée | `VaultEnvelope`, `VaultService` |
| Typer un port applicatif | `NotifierPort`, `StoragePort`, `PortToken`, … |
| Modéliser une réponse HTTP | `HttpResponseInterface` |

Les types sont regroupés par domaine :

- [Noyau et HTTP](/docs/types-core) : bootstrap, application, contexte,
  middlewares, contrôleurs, injection, plugins et configuration ;
- [Temps et asynchrone](/docs/types-runtime) : scheduler, files de jobs et
  événements ;
- [API et sécurité](/docs/types-api) : authentification, GraphQL, CQRS, MCP,
  CSRF, artefacts et réponses ;
- modules, agents, IA, vault, kits, hooks et ports : `ModuleDefinition`,
  `AiProvider`, `AgentDefinition`, `VaultEnvelope`, `KitDefinition`,
  `ArtifactHookContext`, `PORT_TOKENS`, importables depuis `raiton/types` ou leur
  sous-module (`raiton/types/module`, `raiton/types/agent`, …).

## Bootstrap : `ThreadInterface`

`ThreadInterface` est le type du paramètre reçu par `source/main.ts`. Il porte
l'application, le runtime et le builder.

```ts
interface ThreadInterface {
  readonly appDir: string
  readonly builder: BuilderInterface
  application: ApplicationInterface | null
  runtime: RuntimeAdapterInterface | null
  runtimeServer: RuntimeServerInterface | null

  setup(options: ThreadSetupOptionsInterface): this
  run(): Promise<this>
  restart(): void
  stop(): void
  sleep(milliseconds: number): Promise<unknown>
  wait(condition: ThreadWaitCallable): Promise<void>
}
```

```ts
import type { ThreadInterface } from "raiton/types"
import { Application } from "raiton/core"
import { RuntimeType } from "raiton/framework"

export default async function main(thread: ThreadInterface) {
  const app = new Application({ port: 5711, prefix: "/api" })

  return await thread.setup({
    application: app,
    runtime: RuntimeType.Bun,
  }).run()
}
```

| Membre | Rôle |
|---|---|
| `setup()` | Associe l'application et le runtime, puis prépare le serveur |
| `run()` | Démarre le serveur et bloque jusqu'à l'arrêt |
| `restart()` / `stop()` | Redémarre ou arrête proprement |
| `sleep()` / `wait()` | Attend une durée ou une condition (tests, scripts) |

`ThreadSetupOptionsInterface` accepte `application` et un `runtime` optionnel
(`RuntimeType.Bun`, `Node` ou `Deno`).

## Application

`ApplicationInterface` décrit l'objet applicatif que les plugins et les
middlewares manipulent. Il s'importe depuis son sous-module.

```ts
import type { ApplicationInterface } from "raiton/types/application"

interface ApplicationInterface {
  readonly config: ApplicationConfigInterface
  readonly hostname: string
  readonly https: HttpsConfigInterface | undefined
  readonly plugins: RegisteredPluginInterface[]

  setOption<K extends keyof ApplicationConfigInterface>(key: K, value: ApplicationConfigInterface[K]): this
  setOptions(options: ApplicationConfigInterface): this
  register(plugin: any): this
  unregister(plugin: string): this
  use(mw: any): this
  route(method: HttpMethod, path: string, handler: any, version?: string): this
  get/post/patch/put/delete/options/head/trace(path: string, handler: any, version?: string): this
  handle(req: any, reply: any): Promise<any>
}
```

`ApplicationConfigInterface` contient `workdir`, `hostname`, `port`,
`protocole`, `pathname`, `prefix`, `develop`, `verbose` et `https`. Ces champs
sont les options d'exécution, pas le contenu de `raiton.config.ts` (voir
`ConfigurableInterface` plus bas).

## Runtime HTTP

Ces types décrivent le serveur et la requête normalisée, quel que soit le
runtime.

```ts
interface RuntimeRequestInterface {
  method: string
  url: string
  headers: Headers
  body?: ReadableStream<Uint8Array> | Uint8Array | Record<string, any> | null
  query?: Record<string, any>
  params?: Record<string, any>
  file?: any
  files?: any
  remoteAddress?: string
  ip?: string
}

interface RuntimeReplyInterface {
  status(code: number): void
  header(name: string, value: string): void
  send(body: any): void
  text(text: string | Buffer): void
  json(data: any): void
  type(contentType: string): void
}
```

| Type | Rôle |
|---|---|
| `RuntimeInterface` | Contrat du runtime (`type`, `adapter()`, `createServer()`) |
| `RuntimeAdapterInterface` | Fabrique de serveur pour le runtime courant |
| `RuntimeServerInterface` | `listen()`, `close()` et `handle()` optionnel |
| `RuntimeServerOptionsInterface` | Préfixe et options HTTPS |
| `RuntimeHandlerCallable` | Signature `(req, reply) => Promise<void>` |
| `RuntimeServerHttpsInterface` | Activation HTTPS et certificats |

## Contexte, handlers et middlewares

`ContextInterface` est le type le plus utilisé dans le code applicatif : il
représente une requête en cours.

```ts
interface ContextInterface {
  req: RuntimeRequestInterface
  reply: RuntimeReplyInterface
  state: Record<string, any>

  decorate<T = any>(key: string, value: T): void
  get<T = any>(key: string): T
  send(body: any): void
}
```

| Membre | Rôle |
|---|---|
| `req` | Méthode, URL, en-têtes, corps, query et paramètres |
| `reply` | Statut, en-têtes et envoi de la réponse |
| `state` | Données partagées entre middlewares et handler |
| `decorate()` | Attacher une valeur immuable au contexte |
| `get()` | Lire `state` ou une décoration |
| `send()` | Envoyer une réponse brute |

```ts
interface MiddlewareParametersInterface {
  context: RequestContext
  next: () => Promise<void>
}

type MiddlewareCallable = (parameters: MiddlewareParametersInterface) => Promise<any> | void
type MiddlewareType = MiddlewareCallable | MiddlewareSetupInterface
```

`MiddlewareSetupInterface` (`{ setup, name }`) permet d'enregistrer un
middleware sous forme d'objet. `MiddlewareNextCallable` est le type de
`next()`.

```ts
type RouteHandlerCallable = (ctx: RequestContext) => Promise<any> | any

interface RouteDefinitionInterface {
  method: HttpMethod
  path: string
  version?: string
  handler: RouteHandlerCallable
}
```

## Contrôleurs

Les métadonnées des contrôleurs sont typées pour les décorateurs avancés et les
outils :

```ts
interface ControllerMetaInterface {
  prefix?: string
  routes: RouteMetaInterface[]
  middlewares: Record<string, MiddlewareCallable[]>
}

interface RouteMetaInterface {
  method: HttpMethod
  path: string
  propertyKey: string
}

interface ParamMetaInterface {
  index: number
  type: Parametrable
  key?: string
  callable?: (ctx: ContextInterface) => any
  metatype?: any
}
```

| Type | Rôle |
|---|---|
| `ControllerDecoratorCallable` | Transforme les métadonnées d'un contrôleur |
| `RouteDecoratorCallable` | Reçoit contrôleur, route et index de paramètre |
| `RouteDecoratorParametersInterface` | Forme passée à un décorateur de route |
| `RouteInteractionsSubscriber` | Cible et propriété d'une interaction de route |
| `SocketMetaInterface` | Namespace et événements d'un socket |
| `SocketEventMetaInterface` | Nom, propriété et type d'un événement socket |
| `SocketEventType` | `message`, `connect`, `disconnect` ou `event` |
| `SocketDecoratorCallable` | Transforme les métadonnées d'un socket |

## Injection et cycle de vie

```ts
interface ContainerDefinitionInterface<T = any> {
  name: string
  construct: ConstructorType<T>
  lifetime: LifetimeEnum
  instance?: any
  scope?: Symbol
  parameters?: any[]
  properties?: Map<string | symbol, any>
}
```

| Type | Rôle |
|---|---|
| `ConstructorType<T>` | `new (...args) => T`, utilisé partout où une classe est acceptée |
| `OnInitInterface` | `onInit()` appelé après construction |
| `OnMountInterface` | `onMount()` appelé au montage |
| `OnUnmountInterface` | `onUnmount()` appelé au démontage |
| `GuardOptions` / `GuardDeclaration` | Nom, handler et état d'un guard |
| `GuardCallable` | `(parameters) => boolean \| Promise<boolean>` |

Pour le conteneur, la plupart des applications n'utilisent que `@Injectable`,
`@Inject` et `ContainerDefinitionInterface` en introspection.

## Plugins

```ts
type PluginCallable = (scope: PluginScope) => Promise<void> | void

interface PluginInterface {
  name?: string
  setup: PluginCallable
}

interface PluginClassInterface {
  setup(scope: PluginScope): Promise<void> | void
}

type PluginConstructType = ConstructorType<PluginClassInterface>

interface PluginOptionsInterface {
  name?: string
}

interface RegisteredPluginInterface {
  name: string
  setup?: PluginCallable
  construct?: PluginConstructType
}
```

- `PluginInterface` : plugin fonctionnel créé par `definePlugin()`.
- `PluginClassInterface` : plugin de classe décoré par `@Plugin()`.
- `PluginConstructType` : constructeur accepté par `app.register()` et le
  bridge.
- `RegisteredPluginInterface` : forme exposée par `app.plugins` au debug.

Voir [Plugins](/docs/plugins) pour les scopes et `register()` vs `use()`.

## Configuration

`ConfigurableInterface` correspond au contenu de `raiton.config.ts`.

```ts
interface ConfigurableInterface {
  rootDir: string
  version: string
  artifacts?: ArtifactsConfigInterface
  port?: number
  hostname?: string
  protocole?: "http" | "https"
  pathname?: string
  prefix?: string
  develop?: boolean
  verbose?: boolean
  https?: HttpsConfigInput
  observability?: ObservabilityConfigInterface
  validation?: ValidationConfigInterface
  shutdown?: ShutdownConfigInterface
  devPage?: DevPageConfigInterface
  mcp?: McpConfigInterface
  orm?: OrmType | OrmConfigInterface
  events?: EventsConfigInterface
  auth?: AuthConfigInterface
  graphql?: GraphQLConfigInterface
  bull?: QueuesConfigInterface
  cqrs?: CqrsConfigInterface
  debug?: DebugConfigInterface
  modules?: ModulesConfigInterface
  ai?: AiConfigInterface
  agents?: AgentsConfigInterface
  vault?: VaultConfigInterface
  kits?: KitsConfigInterface
  docs?: { dir?: string; lang?: "fr" | "en" }
}
```

Chaque bloc possède son interface : `ObservabilityConfigInterface`,
`ValidationConfigInterface`, `ShutdownConfigInterface`, `DevPageConfigInterface`,
`McpConfigInterface`, `DebugConfigInterface`, `OrmConfigInterface`,
`ArtifactsConfigInterface`, `EventsConfigInterface`, `AuthConfigInterface`,
`GraphQLConfigInterface`, `QueuesConfigInterface`, `CqrsConfigInterface`,
`ModulesConfigInterface`, `AiConfigInterface`, `AgentsConfigInterface`,
`VaultConfigInterface` et `KitsConfigInterface`.

`OrmType` est l'union `"prisma" | "drizzle" | "typeorm" | "kysely" |
"sequelize"`. Voir [Configuration](/docs/configuration) pour la validation et
[ORM](/docs/orm) pour `getOrm()`.

## Modules, agents, IA, vault, kits et ports

Les surfaces de l'écosystème ont leurs propres types, tous exportés par
`raiton/types` :

| Domaine | Types |
|---|---|
| Modules | `ModuleStatus`, `ModuleCapabilityDefinition`, `ModuleHealth`, `ModuleAdapter`, `ModuleConfig`, `ModuleServiceLocator`, `ModuleContext`, `ModuleAdapterFactory`, `ModuleDefinition`, `ModuleState`, `ModuleInstallResult`, `ModuleManagerOptions` |
| IA | `AiRole`, `AiMessage`, `AiToolCall`, `AiToolDefinition`, `AiToolContext`, `AiUsage`, `AiModelInfo`, `AiChatRequest`, `AiChatResponse`, `AiEmbeddingRequest`, `AiEmbeddingResponse`, `AiStreamChunk`, `AiProvider`, `AiProviderContext`, `AiProviderRegistration`, `AiUsageRecord`, `AiUsageStore` |
| Agents | `AgentMemory`, `AgentGuardrailContext`, `AgentGuardrailResult`, `AgentGuardrail`, `AgentDefinition`, `AgentRunOptions`, `AgentStep`, `AgentRunResult`, `AgentTraceEvent`, `AgentRuntimeOptions`, `AgentToolRegistryLike`, `AgentStore`, `AgentToolContext` |
| Vault | `VaultKeyStatus`, `VaultKeyRecord`, `VaultKeyMaterial`, `VaultKeyProvider`, `VaultEnvelope`, `VaultEncryptOptions`, `VaultSignOptions`, `VaultConfig`, `VaultHealth`, `VaultService`, `EncryptedFieldOptions` |
| Kits | `KitResourceKind`, `KitResource`, `KitCapability`, `KitDefinition`, `KitContext`, `KitScaffoldFile`, `KitScaffold`, `KitState` |
| Hooks | `LifecycleHookName`, `ArtifactHookPhase`, `ArtifactHookDecoratorName`, `ExceptionPolicy`, `ArtifactHookPhaseOptions`, `ArtifactHookMethodOptions`, `HookableOptions`, `HookForOptions`, `HookableMetadata`, `ArtifactHookMethodMetadata`, `HookForMetadata`, `ArtifactHookContext`, `ArtifactHookHandler`, `ArtifactHookDefinition`, `HookDiagnosticSeverity`, `HookDiagnostic`, `LifecycleHookManifestEntry`, `ArtifactHookManifestEntry`, `HooksManifest`, `LifecycleHookOptions`, `LifecycleHookRegistration`, `ArtifactHookCapabilities` |
| Ports | `PortToken`, `NotifierPort`, `NotificationMessage`, `NotificationReceipt`, `StoragePort`, `StoredObject`, `SearchPort`, `SearchDocument`, `SearchHit`, `PaymentsPort`, `PaymentIntent`, `WorkflowPort`, `WorkflowRun`, `WebhooksPort`, `WebhookDelivery`, `FlagsPort`, `FlagContext`, `TranslatorPort`, `AnalyticsPort`, `IntegrationsPort`, `IntegrationConnector` |

Les types de configuration correspondants (`ModulesConfigInterface`,
`AiConfigInterface`, `AiProviderConfigInterface`, `AgentsConfigInterface`,
`VaultConfigInterface`, `KitsConfigInterface`) sont décrits dans
[Configuration](/docs/configuration).

## Builder et utilitaires

| Type | Rôle |
|---|---|
| `BuilderInterface` | Compilation et démarrage sans serveur (`prepare()`, `boot()`, `source`, `out`) |
| `BuilderConfigInterface` | `serve`, `hmr`, `compile`, `events`, `json` |
| `BuilderBootCallableType` | Callable de boot du builder |
| `BuilderHMRDeclarationInterface` | Déclaration HMR (`filename`, `channel`, `artifactType`) |
| `ThreadOptionsInterface` | `serve` et `events` du thread |
| `ThreadWaitCallable` | Condition d'attente retournant un booléen |
| `RaitonSignalMapInterface` | Canaux HMR (`hmr:artifact`, `hmr:di`, `hmr:plugin`, …) |
| `ArtifactEntry` | Entrée de cache d'artefact (`id`, `timestamp`, `size`) |
| `StartCommandOptionsInterface` | Options de `start` (`worker`, `json`) |
| `BuildCommandOptionsInterface` | Options de `build` (`bootstrap`, `json`) |
| `ParseableType` | Valeur sérialisable JSON (`string`, `number`, `boolean`, `null`, tableaux, objets) |
| `ParseableEntriesType` | `Record<string, ParseableType>` |
| `GenericValueType` / `GenericValuesType` | Familles de valeurs génériques |
| `StringType` / `StringableType` | Valeurs convertibles en chaîne |
| `FileStatInfoInterface` | Chemins absolu/relatif, dossier et fichier |
| `FileSizeFormatedInterface` | Taille plus unité lisible |
| `ServerInterface` | Options `os`, `arch`, `ip`, `port` |
| `EncryptionResultType` | Résultat chiffré (chaîne) |
| `DerivationOptionsInterface` | Options PBKDF2 (`salt`, `iterations`, `keylen`, `digest`) |
| `ScryptOptionsInterface` | Options scrypt (`cost`, `blockSize`, `parallelization`) |

## Bonnes pratiques

- Utilisez `import type` pour tous les types.
- Typez `source/main.ts` avec `ThreadInterface` et les handlers avec
  `ContextInterface` quand vous recherchez l'explicite.
- Ne réimplémentez pas `PluginInterface` : `definePlugin()` et `@Plugin()`
  produisent déjà la bonne forme.
- Préférez les types inférés des contrats TypeBox (`Infer`, `Static`) pour les
  payloads métier.
- Pour les tests, injectez des formes minimales qui respectent l'interface
  plutôt que de construire toute l'application.

## Voir aussi

- [Noyau et HTTP](/docs/types-core)
- [Temps et asynchrone](/docs/types-runtime)
- [API et sécurité](/docs/types-api)
- [Décorateurs](/docs/decorators)
- [Configuration](/docs/configuration)
- [Contrats](/docs/contracts)
