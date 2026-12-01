---
title: "Typages du noyau et du HTTP"
description: "Typer le bootstrap, les applications, les contextes HTTP, les middlewares, les contrôleurs, l'injection, les plugins, le builder et la configuration Raiton."
section: reference
order: 54
since: "6.0"
---

Cette page détaille les types du noyau : ceux que vous croisez dans
`source/main.ts`, les contrôleurs, les middlewares, les plugins et
`raiton.config.ts`. Pour la carte générale, commencez par
[Typages du framework](/docs/types).

## Bootstrap et application

`ThreadSetupOptionsInterface` décrit l'appel à `thread.setup()` :

```ts
interface ThreadSetupOptionsInterface {
  application: ApplicationInterface
  runtime?: RuntimeType
}
```

`RuntimeType` est une énumération :

```ts
enum RuntimeType {
  Bun = "bun",
  Node = "node",
  Deno = "deno",
}
```

Un point d'entrée typé, sans `any` :

```ts
import type { ThreadInterface } from "raiton/types"
import { Application } from "raiton/core"
import { RuntimeType } from "raiton/framework"

export default async function main(thread: ThreadInterface) {
  const app = new Application({ port: 5711, prefix: "/api" })

  return await thread.setup({ application: app, runtime: RuntimeType.Bun }).run()
}
```

`ApplicationInterface` est volontairement structurel : un objet qui expose les
mêmes méthodes peut remplacer `Application` dans un test.

```ts
import type { ApplicationInterface } from "raiton/types/application"

function mountHealth(app: ApplicationInterface) {
  app.get("/health", () => ({ status: "ok" }))
}
```

## Requête et réponse

`ContextInterface` combine une requête et une réponse normalisées. Utilisez-le
quand vous écrivez un handler hors décorateur ou une fonction réutilisable.

```ts
import type { ContextInterface } from "raiton/types"

export function requestId(context: ContextInterface): string {
  return context.get<string>("requestId") ?? "anonymous"
}
```

`RuntimeRequestInterface` et `RuntimeReplyInterface` sont les briques bas
niveau. Elles restent utiles pour un adaptateur de runtime ou un middleware qui
écrit directement la réponse.

```ts
import type {
  RuntimeAdapterInterface,
  RuntimeHandlerCallable,
  RuntimeServerInterface,
} from "raiton/types"

export function createAdapter(): RuntimeAdapterInterface {
  return {
    createServer(handler: RuntimeHandlerCallable): RuntimeServerInterface {
      return {
        async listen(port, hostname) {
          // démarrer un serveur natif
        },
        async close() {
          // fermer le serveur
        },
      }
    },
  }
}
```

## Middlewares et hooks

```ts
import type {
  MiddlewareParametersInterface,
  MiddlewareType,
} from "raiton/types"

export const timing: MiddlewareType = async ({
  context,
  next,
}: MiddlewareParametersInterface) => {
  const start = performance.now()
  await next()
  context.reply.header("x-duration", String(performance.now() - start))
}
```

| Type | Rôle |
|---|---|
| `MiddlewareParametersInterface` | `{ context, next }` |
| `MiddlewareCallable` | Fonction middleware |
| `MiddlewareSetupInterface` | Objet `{ setup, name }` |
| `MiddlewareType` | Union fonction ou objet |
| `HookNameType` | `onRequest`, `preParsing`, `preHandler`, `onSend`, `onResponse` |
| `HookHandlerCallable` | `(ctx) => void \| Promise<void>` |

Les hooks ne contrôlent pas le flux : ils observent ou enrichissent le contexte.
Un middleware, lui, décide d'appeler `next()` ou d'arrêter la requête.

## Contrôleurs et paramètres

Les décorateurs remplissent des métadonnées typées. Ces types servent aux
décorateurs personnalisés et aux outils qui inspectent les contrôleurs :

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

```ts
import type { ControllerDecoratorCallable } from "raiton/types"

export const traceController: ControllerDecoratorCallable = (metadata) => {
  metadata.routes = metadata.routes.map((route) => ({
    ...route,
    path: route.path.startsWith("/") ? route.path : `/${route.path}`,
  }))
}
```

## Injection de dépendances

`ContainerDefinitionInterface` décrit une entrée du conteneur. La plupart du
temps, vous n'écrivez que la classe :

```ts
import { Injectable, Inject } from "raiton/framework"

@Injectable()
export class UsersService {
  constructor(@Inject("database") private readonly db: Database) {}

  find(id: string) {
    return this.db.users.find(id)
  }
}
```

| Type | Rôle |
|---|---|
| `ConstructorType<T>` | Constructeur générique |
| `ContainerDefinitionInterface<T>` | Nom, constructeur, lifetime, instance, paramètres |
| `OnInitInterface` | `onInit()` après construction |
| `OnMountInterface` | `onMount()` au montage |
| `OnUnmountInterface` | `onUnmount()` au démontage |
| `GuardOptions` | `{ name, handler }` |
| `GuardDeclaration` | `GuardOptions` plus `enabled` |
| `GuardCallable` | Décision booléenne à partir du contexte |

## Plugins

Un plugin fonctionnel et un plugin de classe partagent le même contrat de
`setup`, mais pas le même constructeur :

```ts
import type {
  PluginClassInterface,
  PluginInterface,
  PluginConstructType,
  RegisteredPluginInterface,
} from "raiton/types"

const functional: PluginInterface = {
  name: "audit",
  setup(scope) {
    scope.addHook("onResponse", async (ctx) => {
      ctx.state.audited = true
    })
  },
}

class AuditPlugin implements PluginClassInterface {
  setup(scope) {
    scope.get("/plugin/health", () => ({ ok: true }))
  }
}

const construct: PluginConstructType = AuditPlugin
```

`RegisteredPluginInterface` est la vue exposée par `app.plugins` : elle contient
le nom, le `setup` éventuel et le constructeur d'origine. Elle sert au debug et
aux outils d'inventaire, pas à l'enregistrement.

## Configuration détaillée

`ConfigurableInterface` est le type racine. Les sous-interfaces se composent :

| Interface | Champs principaux |
|---|---|
| `ObservabilityConfigInterface` | `mode`, `metricsPath`, `otelEndpoint`, `requestIdHeader`, `serviceName` |
| `ValidationConfigInterface` | `responses` (`boolean \| "auto"`) |
| `ShutdownConfigInterface` | `timeoutMs` |
| `DevPageConfigInterface` | `enabled`, `path` |
| `McpConfigInterface` | `exposeDestructive`, `rateLimitPerMinute` |
| `DebugConfigInterface` | `enabled`, `journal`, `http`, `mcp`, `replay` |
| `ArtifactsConfigInterface` | `types`, `bridge`, `packages`, `packageAllowlist` |
| `OrmConfigInterface` | `type`, `directory`, `token`, `connectionStringEnv` |

Le debug se décompose encore :

```ts
interface DebugConfigInterface {
  enabled?: boolean
  journal?: {
    enabled?: boolean
    capacity?: number
    maxBodyBytes?: number
    capture?: "off" | "metadata" | "full"
    ttlMs?: number
    sampleRate?: number
    redact?: string[]
  }
  http?: {
    enabled?: boolean
    basePath?: string
    loopbackOnly?: boolean
    tokenEnv?: string
  }
  mcp?: { enabled?: boolean; path?: string }
  replay?: { allowUnsafeMethods?: boolean }
}
```

Un objet de configuration typé :

```ts
import type { ConfigurableInterface } from "raiton/types"

const config: ConfigurableInterface = {
  rootDir: "./source",
  version: "1.0.0",
  port: 5711,
  orm: "prisma",
  observability: { mode: "metrics", metricsPath: "/metrics" },
  shutdown: { timeoutMs: 10_000 },
  devPage: { enabled: true, path: "/__dev" },
  mcp: { exposeDestructive: false, rateLimitPerMinute: 60 },
}
```

Le type est structurel : un `raiton.config.ts` qui exporte cet objet est validé
champ par champ au démarrage.

## Builder et scripts

`BuilderInterface` sert aux scripts et à l'outillage qui compilent ou démarrent
sans passer par le CLI :

```ts
interface BuilderInterface {
  readonly workdir: string
  readonly options: BuilderConfigInterface
  readonly source: string | null
  readonly out: string | null
  readonly bootstrapper: string | null
  readonly bootstrapperFile: string | null

  prepare(): Promise<this>
  boot(): Promise<any>
}
```

`BuilderConfigInterface` accepte `serve`, `hmr`, `compile`, `events` et `json`.
`BuilderHMRDeclarationInterface` décrit un rechargement (`filename`,
`timestamp`, `channel`, `artifactType`).

## Utilitaires

| Type | À quoi il sert |
|---|---|
| `ParseableType` | Contenu JSON valide |
| `ParseableEntriesType` | Objet de valeurs JSON |
| `GenericValueType` | `string`, `int`, `bigInt`, `float`, `boolean` |
| `GenericValuesType` | Ajoute `array`, `object`, `function`, `undefined` |
| `StringType` / `StringableType` | Valeurs affichables ou convertibles |
| `FileStatInfoInterface` | Résultat d'un scan de fichier |
| `FileSizeFormatedInterface` | Taille et unité |
| `ServerInterface` | Options système du serveur |
| `DerivationOptionsInterface` | PBKDF2 (`salt`, `iterations`, `keylen`, `digest`) |
| `ScryptOptionsInterface` | scrypt (`cost`, `blockSize`, `parallelization`) |

Ces types sont rarement nécessaires au quotidien, mais évitent de réinventer
des signatures dans les helpers partagés.

## Voir aussi

- [Typages du framework](/docs/types)
- [Temps et asynchrone](/docs/types-runtime)
- [API et sécurité](/docs/types-api)
- [Injection de dépendances](/docs/injection)
- [Middlewares](/docs/middleware)
- [Configuration](/docs/configuration)
