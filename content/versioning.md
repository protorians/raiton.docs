---
title: "Politique de versions"
description: "Comprendre le versionnement de Raiton, les versions supportées et les chemins de migration."
section: versions
order: 71
since: "6.0"
---

## Schéma de version

Raiton suit un versionnement `MAJOR.MINOR.PATCH` avec un suffixe de pré-release
pendant la beta :

```text
6.20.0-beta.41
│ │ │  │   └─ numéro de build beta
│ │ │  └───── pré-release
│ │ └──────── patch
│ └────────── minor
└──────────── major
```

- **major** : changements cassants.
- **minor** : fonctionnalités compatibles.
- **patch** : corrections compatibles.

Pendant la beta, une minor peut contenir des ajustements d'API, mais les codes
d'erreur et les contrats publiés restent stables.

## Versions documentées

| Version | Statut | Documentation |
|---|---|---|
| 6.20 | **latest** | [Lire](/docs/6.20) |
| 6.19 | archivée | [Lire](/docs/6.19) |
| 6.18 | archivée | [Lire](/docs/6.18) |
| 6.17 | archivée | [Lire](/docs/6.17) |
| 6.16 | archivée | [Lire](/docs/6.16) |
| 6.15 | archivée | [Lire](/docs/6.15) |
| 6.14 | archivée | [Lire](/docs/6.14) |
| 6.13 | archivée | [Lire](/docs/6.13) |
| 6.12 | archivée | [Lire](/docs/6.12) |
| 6.11 | archivée | [Lire](/docs/6.11) |
| 6.10 | archivée | [Lire](/docs/6.10) |
| 6.9 | archivée | [Lire](/docs/6.9) |
| 6.8 | archivée | [Lire](/docs/6.8) |
| 6.7 | archivée | [Lire](/docs/6.7) |
| 6.6 | archivée | [Lire](/docs/6.6) |

Le sélecteur de version, en haut de page, permet de basculer entre les
documentations. Une page marquée « Depuis 6.9 » n'existe pas dans les versions
antérieures.

## Support

- La dernière version reçoit les correctifs et les fonctionnalités.
- Les versions archivées restent consultables mais ne reçoivent plus de
  correctifs.
- Les codes d'erreur publics ne sont jamais réutilisés.

## Canaux de release

Raiton publie une release GitHub par canal :

| Canal | Versions | Public |
|---|---|---|
| `stable` (`main`) | `X.Y.Z` | Projets de production |
| `beta` | `X.Y.Z-beta.N`, `-rc.N` | Prévisualisation des mineures |
| `alpha` | `X.Y.Z-alpha.N` | Développement avancé |

Le canal courant est déduit de la version installée. `raiton update check`
affiche le canal et la release disponibles ; `raiton update` installe sur ce
canal. Une pré-release n'est jamais proposée à un projet stable. Voir
[`raiton update`](/docs/cli-update).

## Migration

### 6.19 → 6.20

Aucun changement cassant. Six surfaces opt-in sont ajoutées :

1. [Ports applicatifs](/docs/ports) : `PORT_TOKENS` et les contrats
   `NotifierPort`, `StoragePort`, `SearchPort`, etc. Dépendance de types
   uniquement ; les modules fournissent les implémentations.
2. [Modules](/docs/modules) : `modules.enabled` est actif par défaut ; un
   module n'est installé que s'il est découvert ou listé dans `modules.install`.
   Utilisez `modules.strict` pour échouer sur une dépendance manquante.
3. [Agents et IA](/docs/agents) : `ai.enabled` reste à `false` par défaut.
   Déclarez vos fournisseurs, puis vos agents et outils.
4. [Vault](/docs/vault) : `vault.enabled` est à `false` par défaut. Fournissez
   `RAITON_VAULT_MASTER_KEY` ou enregistrez un service KMS en production.
5. [Kits métier](/docs/kits) : `kits.enabled` est actif par défaut ; les kits
   doivent être découverts ou listés dans `kits.install`.
6. [Hooks](/docs/hooks) : les hooks de cycle de vie existants restent
   compatibles. Ajoutez `@Hookable`, `@HookFor` et les décorateurs de phase pour
   observer une méthode ; ils ne remplacent jamais arguments ni résultat.

Le manifeste gagne les sections `hooks`, `modules`, `agents` et `kits`, et le
CLI les commandes `hooks`, `module`, `agent`, `vault` et `kit`.

### 6.18 → 6.19

Aucun changement cassant. Le CLI devient interactif par défaut dans un
terminal, mais les scripts existants restent valides :

1. Les arguments omis (`new`, `generate`, `why`, `mcp`, `queue`, etc.) sont
   désormais demandés au lieu d'échouer immédiatement. Fournissez-les toujours
   sur la ligne de commande pour un comportement déterministe.
2. `--json`, `--yes`, `CI=true` et `RAITON_NO_INTERACTIVE=1` désactivent les
   questions ; utilisez-les sans changement en CI.
3. Les actions destructives (`queue remove`, `queue drain`, `events dlq purge`,
   `mcp test` d'un outil destructif) demandent confirmation. En non interactif,
   `--yes` reste obligatoire pour les files et la DLQ ; `mcp test` reste soumis
   à la politique d'exposition du serveur.
4. Les écrasements de fichiers (`inspect --out`, `openapi export --out`,
   `contract snapshot`, `graphql schema --out`, générateurs, client, AsyncAPI)
   demandent confirmation. `--force` conserve l'écrasement direct ;
   `--dry-run` affiche le plan.
5. `RAITON_NO_SPINNER=1` désactive les animations ; `RAITON_NO_TTY=1` force le
   mode sans questions si votre wrapper ne veut pas de TTY.

### 6.17 → 6.18

Aucun changement cassant. `raiton update` est une commande additive.

1. Inspectez le canal et la release : `bun raiton update check --json`.
2. Testez le plan sans modifier le projet : `bun raiton update --dry-run`.
3. Installez puis laissez l'audit vérifier version, peers, `engines` et
   `doctor` : `bun raiton update`.
4. En CI, désactivez le rappel passif avec `RAITON_NO_UPDATE_CHECK=1`.

### 6.16 → 6.17

Aucun changement cassant. Quatre surfaces opt-in sont ajoutées :

1. [Authentification](/docs/authentication) : activez `auth.enabled`, déclarez
   vos stratégies, puis protégez explicitement les routes avec
   `@Authenticate`, `@Roles` ou `@Scopes`.
2. [GraphQL](/docs/graphql) : activez `graphql.enabled` et déclarez vos
   resolvers avec `@Resolver`.
3. [Files Bull/BullMQ](/docs/queues) : activez `bull.enabled`, installez la
   dépendance optionnelle et configurez Redis ; sans connexion, le backend
   mémoire est utilisé.
4. [CQRS](/docs/cqrs) : activez `cqrs.enabled` et déclarez vos contrats avec
   `defineCommand()` / `defineQuery()`.

### 6.15 → 6.16

Aucun changement cassant.

1. Renommez `main.cli.ts` en `main.console.ts` si vous étendez le CLI.
2. Déclarez `orm` dans `raiton.config.ts` pour partager le choix de persistance
   avec le CLI et le manifeste.
3. Adoptez `@Plugin()` pour les plugins injectables ; `definePlugin` reste
   supporté.

Le debug d'écosystème (`/__raiton/ecosystem`) et les filtres `--package`,
`--module` et `--origin` complètent la version.

### 6.14 → 6.15

Aucun changement cassant. Les commandes personnalisées sont chargées depuis
`.raiton/cli/commands`, et `main.cli.ts` est renommé `main.console.ts`. Vérifiez
que `.raiton/cli/` est versionné avec `raiton doctor --fix`.

### 6.13 → 6.14

Aucun changement cassant. Un ajout opt-in :

1. Générez un [kit ORM](/docs/orm) avec
   `raiton generate orm:<orm> source/database` si vous voulez le câblage
   provider / dépôt / service.

### 6.12 → 6.13

Aucun changement cassant. Le [runtime événementiel](/docs/events) est opt-in :
sans abonné découvert, aucun transport n'est connecté.

1. Déclarez vos contrats avec `defineEvent()` et vos abonnés avec
   `@EventSubscriber()` / `@OnEvent()`.
2. Choisissez le transport : `memory` en développement, `redis-streams` ou
   `rabbitmq` en production.
3. Activez la DLQ et l'idempotence avant la production.
4. Si vous parsez `--json` sur `dev`, `build` ou `start`, acceptez désormais des
   événements NDJSON.

### 6.11 → 6.12

Aucun changement cassant. Ajoutez `artifacts.bridge.ts` uniquement si vous montez
des artefacts hors convention. Sinon, le scan par suffixe reste inchangé. Les
erreurs publiques conservent leurs champs et gagnent `hint` et `location`.

### 6.10 → 6.11

Aucun changement cassant. Le [debug runtime](/docs/debug) est une surface
opt-in : activez `debug.enabled` si vous voulez `call`, `requests`, `explain`,
`verify` ou le MCP de debug en production.

### 6.9 → 6.10

Aucun changement cassant. La 6.10 est consacrée aux performances : le routage,
le pipeline HTTP et le démarrage sont plus rapides, avec des benchmarks et des
tests de non-régression. Les contrats, le manifeste, MCP et l'observabilité
introduits en 6.9 restent inchangés.

### 6.8 → 6.9

1. Mettez à jour `raiton` et la CLI.
2. Ajoutez `raiton/contracts` si vous adoptez les contrats.
3. Remplacez progressivement les DTO par `@Input` / `@Output`.
4. Générez le manifeste : `bun raiton inspect --json`.
5. Générez le client : `bun raiton client`.
6. Activez l'observabilité si nécessaire.

Les routes, décorateurs et DTO existants continuent de fonctionner.

### 6.7 → 6.8

Le scheduler est additif. Aucun changement de route ou de contrôleur n'est
requis. Vérifiez que les jobs ne s'exécutent pas en double si vous déployez
plusieurs instances.

### 6.6 → 6.7

Le cache est additif. `@Cache` est opt-in ; `etag()` doit être branché
explicitement. Aucun changement cassant.

## Compatibilité des runtimes

| Runtime | Support |
|---|---|
| Bun | Complet, recommandé |
| Node.js 22+ | Complet (CLI précompilée) |
| Deno 2+ | Complet, quelques limites sockets |

Les fonctionnalités spécifiques à un runtime sont signalées dans la
documentation.

## Dépréciations

Une API dépréciée :

1. est documentée comme telle ;
2. émet un avertissement en développement ;
3. reste disponible pendant au moins une minor ;
4. est retirée lors d'une major.

## Vérifier sa version

```bash
bun raiton --version
bun raiton doctor --json
bun raiton update check --json
```

`doctor` compare la version du CLI, celle du package et celle du manifeste.
`update check` compare la version installée à la dernière release du canal
courant. Voir [`raiton update`](/docs/cli-update).

## Voir aussi

- [Notes de version](/docs/releases)
- [Contribuer](/docs/contributing)
- [Déploiement](/docs/deployment)
