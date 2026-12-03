---
title: "Constantes"
description: "Référence des constantes Raiton : clés METADATA_KEYS pour reflect-metadata, jetons PORT_TOKENS, symboles stables et identifiants de microservices."
section: reference
order: 59
since: "6.0"
---

Les constantes système du framework sont exposées via `raiton/framework`.
`PORT_TOKENS` vient de `source/types/ports.ts` ; les autres de
`source/framework/constants/`.

```ts
import { METADATA_KEYS, MICROSERVICE_NAME, PORT_TOKENS } from "raiton/framework"
```

| Constante | Rôle |
|---|---|
| [`METADATA_KEYS`](#metadatakeys) | Clés des métadonnées `reflect-metadata` utilisées par les décorateurs |
| [`MICROSERVICE_NAME`](#microservicename) | Identifiants réservés aux microservices |
| [`PORT_TOKENS`](#port_tokens) | Jetons des ports applicatifs |

Ces constantes servent surtout à l'outillage avancé : inspection d'artifacts,
génération de documentation, packages compilés séparément ou intégrations qui
lisent les métadonnées d'un contrôleur. Pour le code applicatif courant, utilisez
les décorateurs et les helpers publics plutôt que de manipuler les métadonnées
directement.

## `METADATA_KEYS`

`METADATA_KEYS` centralise les clés `Symbol.for(...)` utilisées par les
décorateurs pour stocker leurs métadonnées sur les classes, les méthodes et les
paramètres.

```ts
export const METADATA_KEYS = {
  CONTROLLERS: Symbol.for("raiton:controller:meta"),
  // ...
}
```

### Pourquoi `Symbol.for` ?

`Symbol.for("...")` utilise le registre global des symboles. Deux copies du
framework présentes dans `node_modules`, ou un package d'artifact compilé
séparément, obtiennent donc le **même symbole** pour une clé donnée.

Avec `Symbol("...")`, chaque copie créerait un symbole distinct et un package
d'artifact ne pourrait pas relire les métadonnées posées par l'application hôte
(ou inversement). C'est le cas d'usage couvert par la spécification 004, FR-048.

:::note
Ne remplacez jamais une clé par une chaîne ou un `Symbol()` local : vous casseriez
la lecture des métadonnées entre packages.
:::

### Clés disponibles

| Clé | Symbole | Utilisée par |
|---|---|---|
| `CONTROLLERS` | `raiton:controller:meta` | `@Controllable`, routes et middlewares de contrôleur |
| `SOCKETS` | `raiton:socket:meta` | `@Socket` |
| `SOCKET_EVENTS` | `raiton:socket:event:meta` | Événements socket (artifacts externes / compatibilité) |
| `ROUTE_PARAMETERS` | `raiton:route:meta` | `@Param`, `@Query`, `@Body`, `@Headers`, `@Cookie`, `@Req`, `@Reply`, `@UploadedFile` |
| `GRAFTS` | `raiton:graft:meta` | Greffons d'artifacts (usage avancé) |
| `CONTAINER` | `raiton:container:meta` | `@Injectable`, conteneur d'injection |
| `INJECT_PARAMETERS` | `raiton:inject:parameters` | `@Inject` sur les paramètres de constructeur |
| `INJECT_PROPERTIES` | `raiton:inject:properties` | `@Inject` sur les propriétés |
| `API_RESPONSES` | `raiton:api:responses` | `@ApiResponse` et ses raccourcis |
| `API_REQUEST_BODY` | `raiton:api:requestBody` | `@ApiBody` |
| `API_PARAMETERS` | `raiton:api:parameters` | `@ApiParam`, `@ApiQuery` |
| `API_ENUMS` | `raiton:api:enums` | Registre d'énumérations pour les schémas OpenAPI |
| `API_TAGS` | `raiton:api:tags` | `@ApiTags` |
| `API_OPERATION` | `raiton:api:operation` | `@ApiOperation` |
| `API_SECURITY` | `raiton:api:security` | `@ApiSecurity` |
| `API_PROPERTY` | `raiton:api:property` | `@ApiProperty` |
| `ROUTE_INTERACTION` | `raiton:route:interaction` | `@RouteInteraction` |
| `CACHE` | `raiton:route:cache` | `@Cache` |
| `HEALTH_CHECK` | `raiton:health:check` | `@HealthCheck` |
| `MCP` | `raiton:mcp:meta` | `@McpServer` |
| `MCP_ELEMENTS` | `raiton:mcp:elements` | Éléments MCP (usage avancé) |
| `MCP_ARGUMENTS` | `raiton:mcp:arguments` | Arguments des outils `@McpTool` |
| `PLUGIN` | `raiton:plugin:meta` | `@Plugin` |
| `MODULE` | `raiton:module:meta` | `@Module` et le noyau de modules |
| `AGENT` | `raiton:agent:meta` | `@Agent` |
| `AGENT_TOOLS` | `raiton:agent:tools` | Outils `@AgentTool` |
| `AGENT_GUARDRAILS` | `raiton:agent:guardrails` | Guardrails `@AgentGuardrail` |
| `KIT` | `raiton:kit:meta` | `@Kit` |
| `ENCRYPTED` | `raiton:vault:encrypted` | Champs `@Encrypted` |
| `HOOKABLE` | `raiton:hookable:meta` | `@Hookable` |
| `HOOK_FOR` | `raiton:artifact-hook:meta` | `@HookFor` |
| `ARTIFACT_HOOKS` | `raiton:artifact-hook:methods` | Méthodes de phase `@Before`, `@After`, `@Around`, `@OnError` |
| `SCHEDULER` | `raiton:scheduler:meta` | `@Scheduler`, `@Cron`, `@Every`, `@Timeout`, `@Task` |
| `EVENT_CONTRACT` | `raiton:event:contract` | `@EventContract` |
| `EVENT_SUBSCRIBER` | `raiton:event:subscriber` | `@EventSubscriber` |
| `EVENT_HANDLERS` | `raiton:event:handlers` | Méthodes `@OnEvent` |
| `CONTRACT_INPUT` | `raiton:contract:input` | `@Input`, `@Output` et `@Example` (contrats de route) |
| `CONTRACT_OUTPUT` | `raiton:contract:output` | Clé réservée à la sortie de contrat |
| `PUBLIC_EXPORT` | `raiton:docs:public-export` | Marqueur de découvrabilité documentaire |

Quelques précisions :

- `CONTRACT_INPUT` stocke en réalité l'ensemble du contrat de route (`input`,
  `output`, `examples`). `CONTRACT_OUTPUT` est conservée comme clé réservée :
  l'implémentation actuelle n'écrit pas de métadonnée séparée pour la sortie.
- `SOCKET_EVENTS`, `GRAFTS`, `MCP_ELEMENTS` et `PUBLIC_EXPORT` sont principalement
  destinées aux packages d'artifacts et à l'outillage. Le framework ne les
  consomme pas toutes directement dans son propre code.
- Les formes des objets stockés (interfaces `ControllerMetaInterface`,
  `ParamMetaInterface`, etc.) sont internes et peuvent évoluer. Seuls les symboles
  sont garantis stables.

### Lire les métadonnées

`reflect-metadata` doit être importé une fois au point d'entrée.

```ts
import "reflect-metadata"
import { METADATA_KEYS } from "raiton/framework"

// Métadonnées d'un contrôleur : préfixe, routes, middlewares
const controller = Reflect.getMetadata(
  METADATA_KEYS.CONTROLLERS,
  UsersController.prototype,
)

// Paramètres déclarés pour une méthode de route
const parameters = Reflect.getMetadata(
  METADATA_KEYS.ROUTE_PARAMETERS,
  UsersController,
)?.["create"]

// Contrat d'entrée/sortie d'une route
const contract = Reflect.getOwnMetadata(
  METADATA_KEYS.CONTRACT_INPUT,
  UsersController.prototype,
  "create",
)
```

Pour les usages courants, préférez les helpers du framework :

- `getControllerMetadata()` dans `source/core/controller/metadata.ts`
- `getRouteContract()` dans `source/contracts/decorators.ts`
- `getHealthCheckMetadata()` / `isHealthCheck()` dans
  `source/framework/decorators/health-check.decorator.ts`
- `getCacheMetadata()` dans `source/framework/cache/cache.decorator.ts`

### Écrire des métadonnées depuis un artifact

Un package d'artifact peut poser ses propres métadonnées avec la même clé afin
que l'application hôte les lise :

```ts
import "reflect-metadata"
import { METADATA_KEYS } from "raiton/framework"

Reflect.defineMetadata(
  METADATA_KEYS.SCHEDULER,
  { name: "external", queue: "default", jobs: [] },
  ExternalScheduler,
)
```

Cette pratique est réservée aux intégrations avancées. En application classique,
déclarez vos classes avec les décorateurs Raiton : le framework se charge d'écrire
et de lire les métadonnées.

## `MICROSERVICE_NAME`

Constante réservée à l'identification des microservices.

| Clé | Valeur | Rôle |
|---|---|---|
| `INDEX` | `"Current:Microservice"` | Nom de l'index du microservice courant |

```ts
import { MICROSERVICE_NAME } from "raiton/framework"

console.log(MICROSERVICE_NAME.INDEX) // "Current:Microservice"
```

Dans la version actuelle, `MICROSERVICE_NAME` n'est pas consommée par le cœur du
framework. Elle est conservée comme point d'extension stable pour les artifacts et
les outils qui doivent nommer un index de microservice.

## `PORT_TOKENS`

`PORT_TOKENS` regroupe les jetons des [ports applicatifs](/docs/ports). C'est un
objet gelé de chaînes stables, exporté par `raiton/framework` et `raiton/types` :

```ts
import { PORT_TOKENS } from "raiton/framework"

PORT_TOKENS.notifier   // "raiton:port:notifier"
PORT_TOKENS.storage    // "raiton:port:storage"
PORT_TOKENS.search     // "raiton:port:search"
PORT_TOKENS.payments   // "raiton:port:payments"
PORT_TOKENS.workflow   // "raiton:port:workflow"
PORT_TOKENS.webhooks   // "raiton:port:webhooks"
PORT_TOKENS.flags      // "raiton:port:flags"
PORT_TOKENS.translator // "raiton:port:translator"
PORT_TOKENS.analytics  // "raiton:port:analytics"
PORT_TOKENS.integrations // "raiton:port:integrations"
```

`PortToken` est l'union de ces valeurs. Les modules utilisent ces jetons dans le
locator de services ; voir [Ports applicatifs](/docs/ports) pour les contrats.

## Bonnes pratiques

- importez `reflect-metadata` une seule fois, avant vos décorateurs
- utilisez `METADATA_KEYS` au lieu de recopier les chaînes `"raiton:..."` ou de
  créer un `Symbol()` local
- ne modifiez pas les métadonnées d'un contrôleur en dehors d'un artifact ou d'un
  outil dédié
- considérez les structures de métadonnées comme internes : elles peuvent changer
  entre versions
- pour un besoin applicatif, passez par les décorateurs et helpers documentés

## Voir aussi

- [Énumérations](/docs/enums) — énumérations du framework
- [Décorateurs](/docs/decorators) — décorateurs qui écrivent ces métadonnées
- [Types](/docs/types) — interfaces internes et publiques
- [Artifact bridge](/docs/artifact-bridge) — montage d'artifacts hors convention
