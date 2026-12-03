---
title: "Notes de version"
description: "Nouveautés, corrections et points de migration de Raiton 6.20."
section: versions
order: 70
since: "6.0"
---

## 6.20.0-beta.41

**3 décembre 2026** · `v6.20.0-beta.41` · [Comparer sur GitHub](https://github.com/protorians/raiton/compare/v6.19.1-beta.40...v6.20.0-beta.41)

La version 6.20 ouvre l'écosystème Raiton. Des ports applicatifs fixent les
contrats entre applications et modules, un noyau de modules à capabilities
structure les intégrations, un runtime d'agents IA expose fournisseurs, outils,
mémoire et guardrails, un vault gère le cycle de vie des clés, des kits métier
assemblent les verticales, et de nouveaux hooks observent les méthodes
d'artefacts. Le manifeste et le CLI publient ces surfaces.

### Modules et capabilities

- `defineModule()` et le décorateur `@Module()` pour les fichiers
  `*.module.ts`.
- Capabilities activables (`default`, `requires`), adaptateurs, tokens
  `provides`, dépendances et santé agrégée.
- Configuration `modules.install`, `modules.modules` et `modules.strict`.
- Installation après le montage des artefacts, `teardown()` et fermeture de
  l'adaptateur à l'arrêt.
- Commande `raiton module list|inspect`.
- Harnais `createModuleHarness()` pour installer un module isolé hors serveur.

### Agents et IA

- Contrats `AiProvider`, `defineProvider()` et configuration `ai`.
- Agents programmatiques (`defineAgent`, `defineTool`) et décorés (`@Agent`,
  `@AgentTool`, `@AgentGuardrail`) dans les fichiers `*.agent.ts`.
- `AgentRuntime` avec mémoire, guardrails (`before-run`, `before-tool`,
  `after-response`), traces expurgées et suivi d'usage.
- Configuration `agents.maxSteps`, `defaultProvider` et surfaces `expose`.
- Commande `raiton agent list|inspect`.
- Harnais `createAgentHarness()` et `ScriptedAiProvider` pour des runs
  déterministes.

### Vault

- Chiffrement d'enveloppe avec clés nommées et versionnées, AAD et signature.
- Champs `@Encrypted()` et helpers `encryptEntity` / `decryptEntity`.
- Rotation, révocation et crypto-shredding (`rotate`, `shred`).
- Provider `local` pour le développement ; provider KMS/HSM enregistrable.
- Commandes `raiton vault doctor|keys`.
- Contrats `VaultService` et `VaultKeyProvider`, signature HMAC et harnais
  `createVaultHarness()`.

### Kits métier

- `defineKit()` et `@Kit()` pour les fichiers `*.kit.ts`.
- Ressources, capabilities, dépendances et référentiels de conformité.
- Scaffold `raiton kit new <nom>` avec `--dry-run`, `--force` et `--json`.
- Configuration `kits.install` et `kits.kits`.
- Installation explicite avec `installKit()` : un kit découvert n'exécute pas
  `setup()` automatiquement.

### Hooks

- Hooks de cycle de vie (`onRequest`, `preParsing`, `preHandler`, `onSend`,
  `onResponse`, `onError`) avec priorités stables.
- Hooks d'artefacts strictement observationnels : `@Hookable`, `@HookFor`,
  `@Before`, `@After`, `@Around` et `@OnError`.
- Politique d'exception (`propagate` / `ignore`) et codes stables `HOOK_*`.
- Bridge `{ artifactHook }`, découverte des `*.hook.ts` et HMR atomique.
- Commandes `raiton hooks list|check`.

### Ports applicatifs

- `PORT_TOKENS` et dix contrats stables : `NotifierPort`, `StoragePort`,
  `SearchPort`, `PaymentsPort`, `WorkflowPort`, `WebhooksPort`, `FlagsPort`,
  `TranslatorPort`, `AnalyticsPort` et `IntegrationsPort`.
- Les modules enregistrent leurs ports dans le locator de services ; le code
  applicatif dépend du contrat, jamais du fournisseur.
- Les types `PortToken`, `NotificationMessage`, `StoredObject`, `SearchHit`,
  `PaymentIntent`, `WorkflowRun`, `WebhookDelivery`, `FlagContext` et
  `IntegrationConnector` sont exportés par `raiton/types`.

### Manifeste et CLI

- Nouvelles sections `hooks`, `modules`, `agents` et `kits`, expurgées.
- Nouvelles commandes `module`, `agent`, `vault`, `kit` et `hooks`, avec
  `--json` et codes de sortie stables.
- Les agents, modules et kits sont exposés aux clients IA via le manifeste.
- Codes d'erreur stables `MODULE_*`, `AGENT_*`, `AI_*`, `VAULT_*`, `KIT_*` et
  `HOOK_*`.

### Migration depuis 6.19

Aucun changement cassant. `ai.enabled` et `vault.enabled` restent à `false` ;
les modules, kits et hooks de cycle de vie existants continuent de fonctionner.
Six surfaces opt-in sont disponibles : ports, modules, agents/IA, vault, kits et
hooks d'artefacts. Les kits découverts restent enregistrés sans exécuter
`setup()` : appelez `installKit()` au démarrage.
Voir [Ports](/docs/ports), [Modules](/docs/modules),
[Agents et IA](/docs/agents), [Vault](/docs/vault),
[Kits métier](/docs/kits) et [Hooks](/docs/hooks).

## 6.19.0-beta.39

**1 décembre 2026** · `v6.19.0-beta.39` · [Comparer sur GitHub](https://github.com/protorians/raiton/compare/v6.18.1-beta.38...v6.19.0-beta.39)

La version 6.19 rend le CLI guidé. Dans un terminal, les commandes proposent les
arguments manquants, sélectionnent les ressources disponibles et demandent
confirmation avant les actions sensibles. Les traitements longs sont animés sur
`stderr`, sans jamais contaminer `stdout`.

### Mode interactif

- Détection d'un terminal : les questions ne s'affichent que si `stdin` et
  `stdout` sont attachés à un TTY.
- `raiton new` sans nom propose le nom, le template (`api`, `minimal`,
  `mcp-agent`), le runtime, puis demande s'il faut installer les dépendances.
- `raiton generate` sans type propose les artefacts et les générateurs
  `orm:<orm>`, puis demande le nom ou le répertoire cible.
- `raiton call`, `raiton why` et `raiton explain` proposent les routes montées
  et les requêtes capturées, puis demandent les paramètres de chemin manquants.
- `raiton queue <action>` propose la file déclarée, puis l'identifiant du job
  lorsque la commande le requiert.
- `raiton mcp inspect|test|serve|conformance` proposent le serveur (sélection
  automatique s'il n'y en a qu'un), l'outil, le transport et les arguments JSON
  requis.
- `raiton events inspect` propose le contrat ; `raiton events publish` demande
  le payload manquant. `events check`, `contract check`, `contract snapshot` et
  `graphql check` demandent la baseline ou le fichier de sortie manquant.
- Les actions destructives (`queue remove`, `queue drain`, `events dlq purge`,
  `mcp test` d'un outil marqué destructif) demandent une confirmation explicite.
- Les exports et générateurs (`inspect --out`, `openapi export --out`,
  `contract snapshot`, `graphql schema --out`, `client`, générateurs, AsyncAPI)
  demandent confirmation avant d'écraser un fichier existant.
- Refuser une confirmation annule l'opération sans écrire de fichier et se
  termine avec le code `0` et le code d'erreur `CANCELLED`.

### Animations

- Spinner sur `stderr` pendant l'inspection du projet, les appels réseau, la
  génération, le diagnostic, la vérification MCP, la publication d'événements,
  la connexion aux files et la mise à jour.
- `raiton verify` affiche une barre de progression route par route lorsque
  plusieurs routes sont vérifiées dans un terminal.
- Les animations sont désactivées avec `--json`, lorsque `stderr` n'est pas un
  TTY, ou avec `RAITON_NO_SPINNER=1`. Les spinners imbriqués sont aplatis pour
  éviter les conflits d'affichage.

### Automatisation déterministe

- `--json` et `--yes` désactivent toutes les questions.
- `CI=true`, `RAITON_NO_INTERACTIVE=1` et `RAITON_NO_TTY=1` forcent le mode non
  interactif.
- Un argument manquant renvoie `MISSING_ARGUMENT` ou `MISSING_OPTION` sans
  attendre.
- Une action destructive de file ou de DLQ sans `--yes` renvoie
  `CONFIRMATION_REQUIRED`. `mcp test` n'a pas d'option `--yes` : en non
  interactif, l'appel reste soumis à la politique d'exposition du serveur.
- Un écrasement sans `--force` renvoie `FILE_CONFLICT`.
- `--dry-run` conserve son rôle : afficher le plan sans écrire ni demander de
  confirmation d'écrasement.

### Arguments désormais optionnels

| Commande | Forme |
|---|---|
| `raiton new [name]` | Le nom peut être demandé |
| `raiton generate [type] [name]` | Le type et la cible peuvent être demandés |
| `raiton why [method] [path]` | La route peut être sélectionnée |
| `raiton mcp inspect [server]` | Le serveur peut être sélectionné |
| `raiton mcp test [target]` | La cible peut être sélectionnée |
| `raiton mcp serve [server]` | Le serveur et le transport peuvent être demandés |
| `raiton mcp conformance [server]` | Le serveur peut être sélectionné |
| `raiton queue <action> [queue] [id]` | File et job peuvent être demandés |
| `raiton events inspect [event]` | Le contrat peut être sélectionné |
| `raiton events publish <event>` | `--payload` peut être demandé |
| `raiton contract check` | `--baseline` peut être demandé |
| `raiton contract snapshot` | `--out` peut être demandé |
| `raiton graphql check` | `--baseline` peut être demandé |

### Environnement

| Variable | Rôle |
|---|---|
| `RAITON_NO_INTERACTIVE` | Désactive toutes les questions (`1`) |
| `RAITON_NO_TTY` | Force le mode sans questions (`1`) |
| `RAITON_NO_SPINNER` | Désactive les spinners et la barre de progression (`1`) |
| `CI` | `true` désactive les questions |

### Migration depuis 6.18

Aucun changement cassant. Les commandes et scripts existants restent valides.

1. En CI, conservez `--json` ou `--yes` : les questions sont déjà désactivées.
2. Si un wrapper fournit un faux TTY sans vouloir d'interaction, définissez
   `RAITON_NO_INTERACTIVE=1` ou `RAITON_NO_TTY=1`.
3. Pour des logs propres, ajoutez `RAITON_NO_SPINNER=1` si votre collecteur ne
   gère pas les séquences ANSI.
4. Les scripts qui s'appuyaient sur l'échec immédiat d'un argument manquant
   doivent continuer à fournir tous les arguments, ou vérifier les codes
   `MISSING_ARGUMENT` / `MISSING_OPTION`.

## 6.18.1-beta.38

**1 décembre 2026** · `v6.18.1-beta.38` · [Comparer sur GitHub](https://github.com/protorians/raiton/compare/v6.18.0-beta.37...v6.18.1-beta.38)

Correctif de publication et de tests autour de la commande `update`.

- Le workflow de release ignore désormais un push qui n'incrémente pas la
  version du paquet.
- Les tests de `update` dérivent la version courante du `package.json` au lieu
  de la coder en dur.

Aucun changement d'API.

## 6.18.0-beta.37

**1 décembre 2026** · `v6.18.0-beta.37` · [Comparer sur GitHub](https://github.com/protorians/raiton/compare/v6.17.0-beta.36...v6.18.0-beta.37)

La version 6.18 rend le CLI autonome en matière de mise à jour. `raiton update`
lit les releases GitHub, choisit le bon canal, installe la version cible puis
audite la compatibilité du projet.

### Canaux de release

- Trois canaux : `alpha`, `beta` et `stable` (alias `main`).
- Le canal courant est déduit de la version installée : un suffixe `-alpha.N`
  cible `alpha`, `-beta.N` ou `-rc.N` cible `beta`, une version nue cible
  `stable`.
- `--channel` force un canal ; `RAITON_CHANNEL`, `RAITON_UPDATE_CHANNEL` et
  `RAITON_RELEASE_CHANNEL` font la même chose par environnement.
- Une pré-release n'est jamais proposée à un projet stable, même si son tag n'a
  pas de suffixe.

### Commande `update`

- `raiton update check` vérifie le canal courant sans rien installer.
- `raiton update` installe la dernière release du canal puis lance l'audit.
- `raiton update audit` audite la version installée sans mise à jour.
- Alias `upgrade` ; actions `apply`, `check` et `audit`.

| Option | Effet |
|---|---|
| `--channel <canal>` | Force `alpha`, `beta` ou `main`/`stable` |
| `--release <version>` | Cible une release précise, pré-releases acceptées |
| `--manager <gestionnaire>` | Force `bun`, `npm`, `pnpm`, `yarn` ou `deno` |
| `--dry-run` | Affiche la release et la commande sans les exécuter |
| `--force` | Réinstalle même si la version est à jour |
| `--yes` | Accepte une mise à jour potentiellement cassante sans confirmation |
| `--no-exact` | Laisse le gestionnaire conserver sa plage de dépendance |
| `--no-audit` | Saute l'audit de compatibilité après installation |
| `--cached` / `--refresh` | Utilise le cache ou force un appel GitHub |
| `--timeout <ms>` | Borne l'appel GitHub et le `doctor` |
| `--json` / `--quiet` | Sortie machine ou silence pour le notificateur |

- Le gestionnaire est détecté depuis `packageManager`, les fichiers de lock,
  puis le runtime ; `--manager` et `RAITON_PACKAGE_MANAGER` prennent le dessus.
- Une version majeure, une montée mineure en `0.x` ou une section *Breaking
  Changes* dans les notes GitHub déclenchent une confirmation (`--yes` en mode
  non interactif).
- `--json` émet un document unique ; les erreurs de compatibilité utilisent le
  code de sortie `4`.

### Audit de compatibilité

- Vérifie la version réellement installée dans `node_modules`, les
  `peerDependencies` non optionnelles et les `engines` du runtime courant.
- Exécute le `doctor --json` du CLI fraîchement installé et agrège erreurs,
  avertissements et informations.
- Codes d'audit stables : `PACKAGE_MISSING`, `RAITON_NOT_DECLARED`,
  `RAITON_NOT_INSTALLED`, `RAITON_VERSION_MISMATCH`, `RUNTIME_UNSUPPORTED`,
  `PEER_DEPENDENCY_MISSING`.
- Un échec d'installation renvoie `UPDATE_INSTALL_FAILED` ; un gestionnaire
  absent `PACKAGE_MANAGER_MISSING`.

### Rappel passif

- Après une commande interactive, le CLI lit un cache local et affiche sur
  `stderr` une ligne si une release plus récente existe.
- Le cache vit 6 heures par défaut et un rafraîchissement détaché évite de
  bloquer la commande courante.
- Le rappel est désactivé pour `--json`, `--help`, `--version`, `update`,
  `version`, en CI et quand `stderr` n'est pas un TTY.
- `RAITON_NO_UPDATE_CHECK=1` ou `NO_UPDATE_NOTIFIER=1` le désactivent ;
  `RAITON_UPDATE_REFRESH=1` empêche la récursion du processus de fond.

```bash
RAITON_NO_UPDATE_CHECK=1 bun raiton dev
```

### Cache et environnement

| Variable | Rôle |
|---|---|
| `RAITON_NO_UPDATE_CHECK` | Désactive le rappel passif |
| `NO_UPDATE_NOTIFIER` | Alias de désactivation |
| `RAITON_UPDATE_REFRESH` | Empêche le rafraîchissement récursif |
| `RAITON_UPDATE_CACHE_FILE` | Relocalise `update-check.json` |
| `RAITON_UPDATE_CHECK_TTL_MS` | Durée de vie du cache (6 h par défaut) |
| `RAITON_CACHE_DIR` / `XDG_CACHE_HOME` | Racine du cache |
| `RAITON_UPDATE_API_URL` | Miroir ou proxy de l'API GitHub |
| `RAITON_REPO` | Dépôt GitHub alternatif |
| `GITHUB_TOKEN` / `GH_TOKEN` | Relève la limite de l'API GitHub |
| `RAITON_PACKAGE_MANAGER` | Force le gestionnaire de paquets |

Par défaut, le cache se trouve dans `~/.cache/raiton/update-check.json` (ou
`$XDG_CACHE_HOME/raiton/update-check.json`).

### Migration depuis 6.17

Aucun changement cassant. `raiton update` est une commande additive.

1. Lancez `raiton update check --json` pour connaître le canal et la release
   courants.
2. Utilisez `--dry-run` avant un premier `raiton update`.
3. En CI, gardez `RAITON_NO_UPDATE_CHECK=1` pour éviter le rappel passif.
4. Si votre projet est stable, ne forcez pas `--channel alpha` ou `beta`.

## 6.17.0-beta.36

**1 décembre 2026** · `v6.17.0-beta.36` · [Comparer sur GitHub](https://github.com/protorians/raiton/compare/v6.16.0-beta.35...v6.17.0-beta.36)

La version 6.17 ajoute quatre surfaces opt-in — authentification Passport, API
GraphQL, files Bull/BullMQ et CQRS — avec leurs décorateurs, leur configuration,
leur section de manifeste et leurs commandes CLI.

### Authentification Passport

- Stratégies `jwt`, `bearer`, `local`, `api-key`, `oauth2` et `oidc`, plus les
  stratégies personnalisées `@AuthStrategy`.
- Sessions serveur, cookie signé, rotation, CSRF et store mémoire ou Redis.
- Décorateurs `@Authenticate`, `@AuthGuard`, `@Public`, `@Roles`, `@Scopes`,
  `@CurrentUser`.
- Rôles/scopes, challenges `WWW-Authenticate`, schemes OpenAPI et section
  `auth` du manifeste.
- CLI `raiton auth strategies|routes|check` et harnais `createAuthHarness()`.

### API GraphQL

- Endpoint isolé avec `graphql.enabled`, GraphiQL et introspection en
  développement.
- Schémas TypeBox (`defineType`), resolvers `@Resolver`, `@Query`, `@Mutation`,
  `@Subscription` et `@Arg`.
- Limites de profondeur, complexité, alias, taille, timeout et débit ; mutations
  refusées en `GET`.
- Erreurs GraphQL stables, abonnements SSE et section `graphql` du manifeste.
- CLI `raiton graphql schema|operations|check` et harnais
  `createGraphQLHarness()`.

### Files de jobs Bull/BullMQ

- Files opt-in avec backend mémoire ou BullMQ/Redis.
- Processors `@Processor`, `@Process`, `@OnWorkerEvent` et `@InjectQueue`.
- Retries, backoff, priorité, jobs répétés, déduplication, flux, stalled jobs et
  drain à l'arrêt.
- Santé, tableau de bord protégé et section `queues` du manifeste.
- CLI `raiton queue list|inspect|counts|retry|remove|pause|resume|drain|work` et
  harnais `createQueueHarness()`.

### CQRS

- Contrats `defineCommand()` et `defineQuery()` avec validation TypeBox.
- Handlers uniques `@CommandHandler` / `@QueryHandler`, versions et autorisation.
- Bus `CommandBus` / `QueryBus`, middlewares logging, metrics, authorization,
  idempotence et transaction.
- Exécution asynchrone avec `executeCqrsAsync()` et accusés de réception,
  événements de domaine et outbox.
- CLI `raiton cqrs list|graph|check` et harnais `createCqrsHarness()`.

### Migration depuis 6.16

Aucun changement cassant. Les quatre surfaces sont opt-in : sans
`auth.enabled`, `graphql.enabled`, `bull.enabled` ou `cqrs.enabled`, aucun
middleware, worker, connexion ou route n'est installé.

1. Activez uniquement les surfaces dont vous avez besoin.
2. Pour l'authentification, protégez explicitement les routes avec
   `@Authenticate`, `@Roles` ou `@Scopes` ; `@Public()` expose le reste.
3. Pour BullMQ, installez la dépendance optionnelle et déclarez `REDIS_URL` ;
   sans connexion, le backend mémoire est utilisé.
4. Pour CQRS, gardez `EventBus` pour les événements métier et réservez les
   commandes aux traitements à handler unique.

## 6.16.0-beta.35

**1 décembre 2026** · `v6.16.0-beta.35` · [Comparer sur GitHub](https://github.com/protorians/raiton/compare/v6.15.0-beta.34...v6.16.0-beta.35)

La version 6.16 consolide l'écosystème : plugins décorés, inventaire du debug,
déclaration ORM et extensions CLI.

### Plugins décorés

- Décorateur `@Plugin({ name })` pour déclarer une classe injectable avec
  `setup(scope)`.
- Artifact dédié `*.plugin.ts`, découvert par le scan, le bridge, les packages et
  le HMR (`hmr:plugin`).
- Les descripteurs de bridge acceptent désormais un objet plugin, une classe
  décorée ou un descripteur `{ plugin }`.

### Debug d'écosystème

- Nouvel inventaire `packages`, `modules`, `plugins` et `artifacts` avec leur
  origine `scan`, `bridge` ou `package`.
- Endpoints `GET /__raiton/ecosystem`, `/packages`, `/plugins`, `/modules` et
  `/artifacts`.
- Outils MCP `ecosystem.get`, `packages.list`, `plugins.list`,
  `modules.list` et `artifacts.list`.
- Filtres `--package`, `--module` et `--origin` sur `requests`, `explain` et
  `verify` ; `explain` affiche le propriétaire d'une route.

### ORM et CLI

- Déclaration `orm` dans `raiton.config.ts` (`orm: "prisma"` ou objet complet)
  et `RaitonConfig.getOrm()`.
- Le manifeste, le CLI et les outils partagent la même configuration ORM.
- `main.cli.ts` est renommé en `main.console.ts` pour les extensions CLI.

### Migration depuis 6.15

Aucun changement cassant.

1. Renommez `main.cli.ts` en `main.console.ts` si vous étendez le CLI.
2. Déclarez `orm` si vous voulez que le CLI et le manifeste partagent le choix
   de persistance.
3. Les plugins fonctionnels (`definePlugin`) restent supportés ; `@Plugin` est
   une alternative injectable.

## 6.15.0-beta.34

**30 novembre 2026** · `v6.15.0-beta.34` · [Comparer sur GitHub](https://github.com/protorians/raiton/compare/v6.14.0-beta.33...v6.15.0-beta.34)

La version 6.15 ouvre le CLI aux commandes du projet et durcit le chargement
des extensions.

### Commandes de projet

- Commandes dans `.raiton/cli/commands/*.command.ts`, chargées après les
  commandes du framework.
- `raiton generate command <name>` produit le squelette.
- `.gitignore` ignore `.raiton/*` mais versionne `.raiton/cli/` ; `doctor`
  détecte l'ancien ignore global et `--fix` le corrige.

### Extensions de packages

- `main.console.ts` et `defineCli({ packages })` autorisent des packages de
  `node_modules` à fournir des commandes, `setup` ou `register`.
- `main.cli.ts` est renommé en `main.console.ts`.

### Migration depuis 6.14

Aucun changement cassant. Renommez `main.cli.ts` en `main.console.ts` si vous
utilisez des extensions de packages.

## 6.14.0-beta.33

**30 novembre 2026** · `v6.14.0-beta.33` · [Comparer sur GitHub](https://github.com/protorians/raiton/compare/v6.13.0-beta.32...v6.14.0-beta.33)

La version 6.14 ajoute les kits d'intégration ORM.

### Kits ORM

- `raiton generate orm:prisma|drizzle|typeorm|kysely|sequelize <directory>`.
- Chaque kit produit un provider DI, un dépôt générique, un service avec
  `ping()` et transaction, puis un `index.ts`.
- La cible est un répertoire relatif au projet ; `--dry-run`, `--force` et
  `--json` sont supportés.
- Aucune dépendance n'est installée et rien n'est écrasé sans `--force`.

### Migration depuis 6.13

Aucun changement cassant. Les commandes existantes restent inchangées.

## 6.13.0-beta.32

**28 novembre 2026** · `v6.13.0-beta.32` · [Comparer sur GitHub](https://github.com/protorians/raiton/compare/v6.12.0-beta.31...v6.13.0-beta.32)

La version 6.13 livre le runtime événementiel, le transport MCP HTTP autonome et
un CLI durci pour l'outillage.

### Runtime événementiel

- Contrats typés `defineEvent()`, abonnés `@EventSubscriber` / `@OnEvent` et
  `EventBus` injectable.
- Transports mémoire et queue, Redis Streams et RabbitMQ topic, consumer groups,
  retries avec backoff, DLQ, idempotence, ordre par clé et outbox.
- Découverte par scan, bridge et HMR, mode worker, manifeste et export AsyncAPI.
- CLI `raiton events` : catalogue, graphe, publication, tail, DLQ, check et
  AsyncAPI.
- Générateurs `event` et `subscriber`, harnais de test, métriques, traces et
  benchmarks.

### MCP HTTP

- `raiton mcp serve <server> --http --port <port> --token <token>` sert un
  serveur MCP autonome en Streamable HTTP.
- Sessions `mcp-session-id`, notifications `202`, versions inconnues `406` et
  flux SSE `GET`.
- La même suite de conformité couvre HTTP et stdio.

### CLI

- `dev`, `build` et `start` émettent des événements NDJSON avec `--json`
  (`spawned`, `starting`, `ready`, `built`, `child-exit`).
- `start --worker` / `--events` sert le runtime sans HTTP ; `build --bootstrap`
  démarre sans compiler.
- Erreurs enrichies (`details`, `hint`), codes de sortie stables et commandes
  déterministes pour l'outillage.
- `new` demande template et runtime en terminal ; `generate` suit `rootDir`.

### Migration depuis 6.12

Aucun changement cassant. Le runtime événementiel est opt-in : sans abonné,
aucun transport n'est connecté. Les scripts qui parsent `--json` doivent
accepter les événements NDJSON des commandes longues.

## 6.12.0-beta.31

**27 novembre 2026** · `v6.12.0-beta.31` · [Comparer sur GitHub](https://github.com/protorians/raiton/compare/v6.11.1-beta.30...v6.12.0-beta.31)

La version 6.12 ajoute l'artifact bridge pour monter les artefacts hors
convention sans modifier le scan existant.

### Artifact bridge

- Fichier `artifacts.bridge.ts` auto-découvert, avec classification par
  métadonnées.
- Support des packages npm, fichiers locaux hors convention, middleware, hooks
  et délégation de plugins.
- Découverte des dépendances directes via `package.json#raiton.artifacts`.
- Origine `scan`/`bridge` exposée dans le manifeste, `artifact`, `inspect`,
  `why` et `doctor`.
- Diagnostics `BRIDGE_*` stables et rechargement à chaud du bridge.
- Compilation Node.js dédiée (`artifacts.bridge.mjs`).

### Migration depuis 6.11

Aucun changement cassant. Sans `artifacts.bridge.ts`, le scan des artefacts est
identique.

## 6.11.1-beta.30

**27 novembre 2026** · `v6.11.1-beta.30` · [Comparer sur GitHub](https://github.com/protorians/raiton/compare/v6.11.0-beta.29...v6.11.1-beta.30)

Correctif de documentation et de préparation de la 6.12. Aucun changement
d'API par rapport à la 6.11.0.

## 6.11.0-beta.29

**27 novembre 2026** · `v6.11.0-beta.29` · [Comparer sur GitHub](https://github.com/protorians/raiton/compare/v6.10.0-beta.28...v6.11.0-beta.29)

La version 6.11 ajoute le debug runtime assisté par IA. La surface est opt-in et
n'altère pas le comportement existant quand elle n'est pas activée.

### Debug runtime

- Commandes `call`, `requests`, `explain` et `verify`, plus le rejeu via
  `call --replay`.
- Journal de requêtes borné en mémoire, avec expurgation, chronologie,
  emplacement source et détection de fraîcheur HMR.
- Serveur MCP de debug (`raiton mcp debug`) en stdio et HTTP, avec scopes,
  audit et suite de conformité.
- Erreurs enrichies : `hint`, valeurs attendues et reçues, emplacement du
  contrat.
- Exemples de routes et documentation d'erreurs publiés dans le manifeste et
  OpenAPI.
- Surfaces désactivées par défaut en production, liaison locale et jeton
  comparé en temps constant.

### Migration depuis 6.10

Aucun changement cassant. Le debug est désactivé en production tant que
`debug.enabled` n'est pas vrai.

## 6.10.0-beta.28

**27 novembre 2026** · `v6.10.0-beta.28` · [Comparer sur GitHub](https://github.com/protorians/raiton/compare/v6.9.1-beta.27...v6.10.0-beta.28)

La version 6.10 consolide les acquis de la 6.9 et se concentre sur les
performances.

### Performance

- Routage, pipeline HTTP et démarrage optimisés.
- Benchmarks ajoutés pour le routage, le pipeline et le démarrage.
- Budgets de benchmark calibrés sur les runners partagés.
- Tests de non-régression pour surveiller les performances.

### Consolidation

- Contrats schema-first, manifeste, MCP stdio, observabilité et CLI réunis dans
  la même release.
- Aucun changement d'API par rapport à la 6.9.

### Migration depuis 6.9

Aucun changement cassant. Mettez à jour le package `raiton` et la CLI ; le reste
du code applicatif reste compatible.

## 6.9.0-beta.26

**27 novembre 2026** · `v6.9.0-beta.26` · [Comparer sur GitHub](https://github.com/protorians/raiton/compare/v6.8.9-beta.25...v6.9.0-beta.26)

La version 6.9 est la plus grande mise à jour depuis la création du framework.
Elle ajoute les contrats schema-first, le manifeste, MCP stdio, l'observabilité et
une CLI complète.

### Contrats schema-first

- Module `raiton/contracts` basé sur TypeBox.
- Façade `t` avec contraintes chaînables (`min`, `max`, `email`, `optional`…).
- `@Input` et `@Output` pour valider les entrées et les sorties.
- Payload `VALIDATION_ERROR` stable.
- Validation de sortie en développement uniquement (`OUTPUT_VALIDATION_ERROR`).
- Support des schémas Standard Schema v1 (Zod, Valibot, ArkType).

```bash
bun raiton openapi export --out openapi.json
bun raiton client --out ./sdk
```

### Manifeste versionné

- Inventaire complet : routes, artefacts, graphe DI, configuration, env, MCP.
- Schéma JSON publié et validable.
- Cache invalidé par le HMR.
- Commandes `inspect`, `routes`, `why`, `doctor`, `artifact`.

### MCP

- Transport **stdio** en plus de Streamable HTTP.
- Suite de conformité partagée HTTP / stdio.
- Schémas d'entrée et de sortie par outil.
- Annotations de sûreté et outils destructifs masqués par défaut.
- Scopes, audit avec expurgation des secrets, rate limit par outil.

### Observabilité

- Identifiants de corrélation (`x-request-id`).
- Métriques Prometheus (`/metrics`).
- Traces OTLP/HTTP.
- Catalogue d'erreurs stable.
- Readiness et arrêt gracieux borné.

### CLI

- `new` avec templates `api`, `minimal`, `mcp-agent`.
- `generate` pour contrôleur, service, dépôt, DTO, MCP, test, ressource.
- `openapi export`, `client`, `contract check|snapshot`.
- `mcp list|inspect|test|serve|conformance`.
- `docs agents` pour `llms.txt`, `llms-full.txt`, `AGENTS.md`, `CLAUDE.md`.
- Sortie JSON unique, logs sur `stderr`, codes de sortie stables.

### Découverte

- Page de développement `/__dev`.
- Suggestions de routes sur 404 en développement.
- Interface OpenAPI Redoc par défaut.

### Corrections

- `Application.handle` respecte `statusCode` des objets de réponse simples.
- L'interface OpenAPI n'envoie plus de corps vide.
- Le bootstrapper n'installe plus le body parser deux fois et ne démarre plus
  le scheduler hors mode serveur.

### Migration depuis 6.8

- Aucun changement cassant connu.
- Les DTO `class-validator` restent supportés ; les contrats sont recommandés.
- `inspect`, `why` et `doctor` nécessitent la CLI 6.9.

## Historique

| Version | Point clé |
|---|---|
| 6.20 | Ports applicatifs, modules, agents, vault, kits et hooks |
| 6.19 | CLI interactif, confirmations et animations |
| 6.18 | Mise à jour intégrée, canaux de release et audit de compatibilité |
| 6.17 | Authentification Passport, GraphQL, files BullMQ et CQRS |
| 6.16 | Plugins décorés, debug d'écosystème et déclaration ORM |
| 6.15 | Commandes CLI de projet |
| 6.14 | Kits ORM |
| 6.13 | Runtime événementiel, MCP HTTP et CLI NDJSON |
| 6.12 | Artifact bridge |
| 6.11 | Debug runtime assisté par IA |
| 6.10 | Performance, benchmarks et consolidation |
| 6.9 | Contrats, manifeste, MCP stdio, observabilité, CLI |
| 6.8 | Scheduler et files d'attente |
| 6.7 | Cache HTTP et ETag |
| 6.6 | Health checks, CSRF, artefacts DI |

Voir [toutes les versions](/docs/versioning).
