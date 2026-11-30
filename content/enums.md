---
title: "Énumérations"
description: "Référence des énumérations Raiton : statuts HTTP, méthodes, paramètres, runtimes, chiffrement, CSRF, scheduler, timestamps et messages IPC."
section: reference
order: 54
since: "6.0"
---

Les énumérations de Raiton sont exportées par `raiton/framework`, depuis le
dossier `source/framework/enums/`. Elles remplacent les valeurs magiques par des
identifiants typés et autocomplétés.

```ts
import {
  HttpStatus,
  HttpMethod,
  Parametrable,
  RuntimeType,
  HashAlgoEnum,
  PasswordAlgoEnum,
  CipherAlgoEnum,
  CSRFModeEnum,
  TaskTriggerEnum,
  TaskStatusEnum,
  TaskPriorityEnum,
  TimestampEnum,
  EventMessageEnum,
} from "raiton/framework"
```

## Vue d'ensemble

| Énumération | Usage principal |
|---|---|
| [`HttpStatus`](#httpstatus) | Codes de statut HTTP |
| [`HttpMethod`](#httpmethod) | Verbes HTTP |
| [`Parametrable`](#parametrable) | Type de paramètre extrait par les décorateurs de route |
| [`RuntimeType`](#runtimetype) | Runtime d'exécution (Bun, Node, Deno) |
| [`HashAlgoEnum`](#hashalgoenum) | Algorithmes de hachage et de dérivation |
| [`PasswordAlgoEnum`](#passwordalgoenum) | Algorithmes de hachage de mots de passe |
| [`CipherAlgoEnum`](#cipheralgoenum) | Algorithmes de chiffrement symétrique |
| [`CSRFModeEnum`](#csrfmodeenum) | Stratégies de protection CSRF |
| [`TaskTriggerEnum`](#tasktriggerenum) | Origine d'exécution d'une tâche planifiée |
| [`TaskStatusEnum`](#taskstatusenum) | États d'une tâche |
| [`TaskPriorityEnum`](#taskpriorityenum) | Priorités de file d'attente |
| [`TimestampEnum`](#timestampenum) | Formats de date et d'heure |
| [`EventMessageEnum`](#eventmessageenum) | Messages IPC internes du thread |

## `HttpStatus`

Énumération **numérique** des codes de statut HTTP. Elle s'utilise partout où le
framework attend un statut : `RaitonResponses`, `HttpException`, `reply.status()`,
les options de cache ou de santé.

```ts
import { HttpException, HttpStatus, RaitonResponses } from "raiton/framework"

return RaitonResponses("Utilisateur créé", user, HttpStatus.CREATED)

throw new HttpException("Utilisateur introuvable", HttpStatus.NOT_FOUND)
```

### 1xx — Informations

| Membre | Code | Signification |
|---|---:|---|
| `CONTINUE` | 100 | Continue |
| `SWITCHING_PROTOCOLS` | 101 | Changement de protocole |
| `PROCESSING` | 102 | Traitement en cours |
| `EARLY_HINTS` | 103 | Indications anticipées |

### 2xx — Succès

| Membre | Code | Signification |
|---|---:|---|
| `OK` | 200 | OK |
| `CREATED` | 201 | Créé |
| `ACCEPTED` | 202 | Accepté |
| `NON_AUTHORITATIVE_INFORMATION` | 203 | Information non autoritative |
| `NO_CONTENT` | 204 | Pas de contenu |
| `RESET_CONTENT` | 205 | Contenu réinitialisé |
| `PARTIAL_CONTENT` | 206 | Contenu partiel |
| `MULTI_STATUS` | 207 | Multi-statuts |
| `ALREADY_REPORTED` | 208 | Déjà rapporté |
| `IM_USED` | 226 | IM utilisé |

### 3xx — Redirections

| Membre | Code | Signification |
|---|---:|---|
| `MULTIPLE_CHOICES` | 300 | Choix multiples |
| `MOVED_PERMANENTLY` | 301 | Déplacé définitivement |
| `FOUND` | 302 | Trouvé |
| `SEE_OTHER` | 303 | Voir ailleurs |
| `NOT_MODIFIED` | 304 | Non modifié |
| `USE_PROXY` | 305 | Utiliser le proxy |
| `TEMPORARY_REDIRECT` | 307 | Redirection temporaire |
| `PERMANENT_REDIRECT` | 308 | Redirection permanente |

### 4xx — Erreurs du client

| Membre | Code | Signification |
|---|---:|---|
| `BAD_REQUEST` | 400 | Requête invalide |
| `UNAUTHORIZED` | 401 | Non authentifié |
| `PAYMENT_REQUIRED` | 402 | Paiement requis |
| `FORBIDDEN` | 403 | Accès interdit |
| `NOT_FOUND` | 404 | Ressource introuvable |
| `METHOD_NOT_ALLOWED` | 405 | Méthode non autorisée |
| `NOT_ACCEPTABLE` | 406 | Non acceptable |
| `PROXY_AUTHENTICATION_REQUIRED` | 407 | Authentification proxy requise |
| `REQUEST_TIMEOUT` | 408 | Délai de requête dépassé |
| `CONFLICT` | 409 | Conflit |
| `GONE` | 410 | Ressource disparue |
| `LENGTH_REQUIRED` | 411 | Longueur requise |
| `PRECONDITION_FAILED` | 412 | Précondition échouée |
| `PAYLOAD_TOO_LARGE` | 413 | Charge utile trop volumineuse |
| `URI_TOO_LONG` | 414 | URI trop longue |
| `UNSUPPORTED_MEDIA_TYPE` | 415 | Type de média non supporté |
| `RANGE_NOT_SATISFIABLE` | 416 | Plage non satisfiable |
| `EXPECTATION_FAILED` | 417 | Attente échouée |
| `IM_A_TEAPOT` | 418 | Je suis une théière |
| `MISDIRECTED_REQUEST` | 421 | Requête mal dirigée |
| `UNPROCESSABLE_ENTITY` | 422 | Entité non traitable |
| `LOCKED` | 423 | Verrouillé |
| `FAILED_DEPENDENCY` | 424 | Dépendance échouée |
| `TOO_EARLY` | 425 | Trop tôt |
| `UPGRADE_REQUIRED` | 426 | Mise à niveau requise |
| `PRECONDITION_REQUIRED` | 428 | Précondition requise |
| `TOO_MANY_REQUESTS` | 429 | Trop de requêtes |
| `REQUEST_HEADER_FIELDS_TOO_LARGE` | 431 | En-têtes de requête trop volumineux |
| `UNAVAILABLE_FOR_LEGAL_REASONS` | 451 | Indisponible pour raisons légales |

### 5xx — Erreurs du serveur

| Membre | Code | Signification |
|---|---:|---|
| `INTERNAL_SERVER_ERROR` | 500 | Erreur interne |
| `NOT_IMPLEMENTED` | 501 | Non implémenté |
| `BAD_GATEWAY` | 502 | Passerelle invalide |
| `SERVICE_UNAVAILABLE` | 503 | Service indisponible |
| `GATEWAY_TIMEOUT` | 504 | Délai de passerelle dépassé |
| `HTTP_VERSION_NOT_SUPPORTED` | 505 | Version HTTP non supportée |
| `VARIANT_ALSO_NEGOTIATES` | 506 | Négociation de variante |
| `INSUFFICIENT_STORAGE` | 507 | Stockage insuffisant |
| `LOOP_DETECTED` | 508 | Boucle détectée |
| `NOT_EXTENDED` | 510 | Extension non supportée |
| `NETWORK_AUTHENTICATION_REQUIRED` | 511 | Authentification réseau requise |

## `HttpMethod`

Verbes HTTP utilisés par le routeur et les helpers d'enregistrement de routes.

| Membre | Valeur |
|---|---|
| `GET` | `"GET"` |
| `POST` | `"POST"` |
| `PUT` | `"PUT"` |
| `DELETE` | `"DELETE"` |
| `PATCH` | `"PATCH"` |
| `OPTIONS` | `"OPTIONS"` |
| `HEAD` | `"HEAD"` |
| `TRACE` | `"TRACE"` |

Les décorateurs `@Get`, `@Post`, `@Put`, `@Patch` et `@Delete` s'appuient sur ces
valeurs.

```ts
import { Application } from "raiton/core"
import { HttpMethod } from "raiton/framework"

const app = new Application({ port: 3000 })

app.route(HttpMethod.GET, "/health", () => ({ status: "ok" }))
```

## `Parametrable`

Type de source utilisé par les décorateurs de paramètres. Cette énumération est
surtout utile lorsque vous inspectez les métadonnées d'une route ; dans le code
applicatif, utilisez les décorateurs correspondants.

| Membre | Valeur | Décorateur associé |
|---|---|---|
| `PARAM` | `"param"` | `@Param("id")` |
| `BODY` | `"body"` | `@Body()` |
| `QUERY` | `"query"` | `@Query("page")` |
| `HEADER` | `"header"` | `@Headers("authorization")` |
| `COOKIE` | `"cookie"` | `@Cookie("locale")` |
| `REQ` | `"req"` | `@Req()` |
| `REPLY` | `"reply"` | `@Reply()` |
| `UPLOAD_FILE` | `"upload"` | `@UploadedFile()` |
| `CUSTOM` | `"custom"` | Réservé aux paramètres calculés par métadonnées internes |

```ts
import { Body, Controllable, Get, Param, Query } from "raiton/framework"

@Controllable("/users")
export class UsersController {
  @Get("/:id")
  show(@Param("id") id: string, @Query("expand") expand?: string) {
    return { id, expand }
  }

  @Get("/search")
  search(@Query("q") q: string, @Body() filters: Record<string, unknown>) {
    return { q, filters }
  }
}
```

:::note
`UPLOAD_FILE` vaut `"upload"`, pas `"upload_file"`. Les métadonnées correspondantes
sont détaillées dans la référence des [constantes](/docs/constants).
:::

## `RuntimeType`

Runtime utilisé pour servir l'application. `RaitonThread.setup()` détecte
automatiquement Bun, puis Deno, puis Node si vous ne fournissez pas de valeur.

| Membre | Valeur | Runtime |
|---|---|---|
| `Node` | `"node"` | Node.js (`node:http`) |
| `Deno` | `"deno"` | Deno (`Deno.serve`) |
| `Bun` | `"bun"` | Bun (`Bun.serve`) |

```ts
import { RuntimeType } from "raiton/framework"
import type { ThreadInterface } from "raiton/types"

export default async (thread: ThreadInterface) => {
  return await thread
    .setup({ application: app, runtime: RuntimeType.Bun })
    .run()
}
```

Voir [Runtimes](/docs/runtimes) pour le choix et le comportement des adaptateurs.

## `HashAlgoEnum`

Algorithmes acceptés par `Encryption` pour hacher ou dériver une valeur.

| Membre | Algorithme | Sortie |
|---|---|---|
| `SHA256` | SHA-256 | Hexadécimal |
| `SHA512` | SHA-512 | Hexadécimal |
| `MD5` | MD5 | Hexadécimal — **obsolète, ne pas utiliser pour la sécurité** |
| `RIPEMD160` | RIPEMD-160 | Hexadécimal |
| `BLAKE2B` | BLAKE2b-512 | Hexadécimal |
| `SHA3_256` | SHA3-256 | Hexadécimal |
| `SHA3_512` | SHA3-512 | Hexadécimal |
| `PBKDF2` | PBKDF2 | Chaîne préfixée `pbkdf2$...` |
| `SCRYPT` | scrypt | Chaîne préfixée `scrypt$...` |
| `ARGON2ID` | Argon2id | Hash Argon2 |
| `BCRYPT` | bcrypt | Hash bcrypt |

```ts
import { Encryption, HashAlgoEnum } from "raiton/framework"

const sha = new Encryption(HashAlgoEnum.SHA256)
const digest = await sha.make("valeur-déterministe")

const hasher = new Encryption(HashAlgoEnum.ARGON2ID)
const passwordHash = await hasher.make("secret")
const valid = await hasher.checkPassword(passwordHash as string, "secret")
```

`ARGON2ID` et `BCRYPT` délèguent aux paquets optionnels `argon2` et `bcrypt`.
Installez celui que vous utilisez (`bun add argon2` ou `bun add bcrypt`).

## `PasswordAlgoEnum`

Sous-ensemble d'algorithmes adaptés aux mots de passe.

| Membre | Valeur | Remarque |
|---|---|---|
| `ARGON2ID` | `"ARGON2ID"` | Recommandé |
| `BCRYPT` | `"BCRYPT"` | Alternative éprouvée |

```ts
import { Encryption, PasswordAlgoEnum } from "raiton/framework"

const hasher = new Encryption(PasswordAlgoEnum.ARGON2ID)
```

`SCRYPT` est volontairement absent de cette énumération dans la version actuelle,
même s'il reste disponible via `HashAlgoEnum.SCRYPT` pour la dérivation.

Voir [Chiffrement et mots de passe](/docs/encryption).

## `CipherAlgoEnum`

Identifiants d'algorithmes de chiffrement symétrique.

| Membre | Valeur |
|---|---|
| `AES_256_CBC` | `"AES-256-CBC"` |

Cette énumération est exposée comme référence stable, mais aucun helper de
chiffrement symétrique du framework ne l'utilise actuellement. Pour chiffrer des
données, utilisez l'API crypto de votre runtime ou une bibliothèque dédiée.

## `CSRFModeEnum`

Stratégies proposées par `Security.csrf()` et `@CsrfGuard()`.

| Membre | Valeur | Fonctionnement |
|---|---|---|
| `DOUBLE_SUBMIT` | `"double-submit"` | Jeton signé, sans état serveur (mode par défaut) |
| `SYNCHRONIZER` | `"synchronizer"` | Jeton aléatoire stocké côté serveur avec TTL |

```ts
import { CSRFModeEnum, Security } from "raiton/framework"

app.register(Security.csrf({
  mode: CSRFModeEnum.DOUBLE_SUBMIT,
  secret: process.env.CSRF_SECRET!,
}))
```

Voir [Sécurité](/docs/security) pour le détail des deux modes.

## `TaskTriggerEnum`

Origine d'exécution d'une tâche planifiée. Les valeurs correspondent au type
`TaskTriggerType` et au champ `trigger` de `TaskContextInterface`.

| Membre | Valeur | Déclencheur |
|---|---|---|
| `Cron` | `"cron"` | Expression cron (`@Cron`) |
| `Interval` | `"interval"` | Intervalle régulier (`@Every`) |
| `Timeout` | `"timeout"` | Exécution différée unique (`@Timeout`) |
| `Task` | `"task"` | Tâche nommée exécutée à la demande (`@Task`) |

```ts
import { TaskTriggerEnum } from "raiton/framework"
import type { TaskContextInterface } from "raiton/types"

async function run(ctx: TaskContextInterface) {
  if (ctx.trigger === TaskTriggerEnum.Cron) {
    // exécution planifiée par cron
  }
}
```

Voir [Scheduler et files d'attente](/docs/scheduler).

## `TaskStatusEnum`

États possibles d'une tâche, alignés sur le type `TaskStatus`. Ils sont utiles pour
journaliser, exposer des métriques ou stocker l'état d'un job dans un backend de
file.

| Membre | Valeur |
|---|---|
| `Pending` | `"pending"` |
| `Running` | `"running"` |
| `Completed` | `"completed"` |
| `Failed` | `"failed"` |
| `Cancelled` | `"cancelled"` |
| `TimedOut` | `"timed-out"` |

## `TaskPriorityEnum`

Priorités acceptées par les options de tâche et d'enqueue, alignées sur le type
`TaskPriority`.

| Membre | Valeur |
|---|---|
| `Lowest` | `"lowest"` |
| `Low` | `"low"` |
| `Normal` | `"normal"` |
| `High` | `"high"` |
| `Highest` | `"highest"` |

```ts
import { SchedulerManager } from "raiton/core"
import { TaskPriorityEnum } from "raiton/framework"

await SchedulerManager.current.enqueue(
  "email:welcome",
  { to: "a@b.c" },
  { priority: TaskPriorityEnum.High },
)
```

La priorité par défaut est `"normal"`.

## `TimestampEnum`

Formats de date et d'heure exposés comme constantes réutilisables.

| Membre | Format | Exemple |
|---|---|---|
| `HH_MM_SS` | `"HH:mm:ss"` | `14:05:09` |
| `HH_MM_SS_SSS` | `"HH:mm:ss.SSS"` | `14:05:09.123` |
| `DD_MM_YYYY_HH_MM_SS` | `"DD/MM/YYYY HH:mm:ss"` | `28/11/2026 14:05:09` |
| `DD_MM_YYYY_HH_MM_SS_SSS` | `"DD/MM/YYYY HH:mm:ss.SSS"` | `28/11/2026 14:05:09.123` |

```ts
import { TimestampEnum } from "raiton/framework"

const format = TimestampEnum.DD_MM_YYYY_HH_MM_SS
// À transmettre à votre utilitaire de formatage de date.
```

Le framework ne formate pas automatiquement ces valeurs : ce sont des constantes
de référence pour vos logs, rapports ou intégrations.

## `EventMessageEnum`

Messages IPC internes utilisés par le thread et le mode développement.

| Membre | Valeur | Usage |
|---|---|---|
| `RESTART` | `":restart"` | Demande de redémarrage du processus |
| `STOP` | `":stop"` | Arrêt réservé au protocole interne |

`RaitonThread.restart()` envoie `RESTART` au processus parent lorsque le runtime
le permet. Ces valeurs ne font pas partie de l'API applicative : ne les utilisez
pas comme messages métier.

## Bonnes pratiques

- préférez l'énumération à la chaîne littérale dans le code applicatif
- utilisez `HttpStatus` plutôt qu'un nombre nu
- utilisez `PasswordAlgoEnum.ARGON2ID` pour les mots de passe
- ne vous fiez pas à `MD5` ni aux algorithmes de hachage rapides pour stocker des secrets
- pour les tâches, gardez les mêmes valeurs que les types `TaskTriggerType`,
  `TaskStatus` et `TaskPriority`

## Voir aussi

- [Constantes](/docs/constants) — clés de métadonnées et constantes système
- [Types](/docs/types) — interfaces et alias associés
- [Décorateurs](/docs/decorators) — décorateurs qui consomment ces valeurs
- [Chiffrement et mots de passe](/docs/encryption)
- [Scheduler et files d'attente](/docs/scheduler)
- [Sécurité](/docs/security)
