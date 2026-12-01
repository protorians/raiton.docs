---
title: "Debug runtime assisté par IA"
description: "Invoquer une route, retrouver une requête, expliquer un échec et vérifier les contrats avec les surfaces de debug locales."
section: fonctionnalites
order: 32
since: "6.11"
---

Raiton expose un ensemble de surfaces de debug pensées pour les développeurs et
les agents IA : appeler une route sans deviner son contrat, retrouver une requête
par son identifiant, expliquer un échec et vérifier les contrats de bout en bout.
Toutes les surfaces sont **opt-in** et désactivées par défaut en production.

## Activation

Les surfaces sont actives en développement (`develop`, HMR ou
`NODE_ENV=development`). En production, il faut les activer explicitement :

```ts
// raiton.config.ts
export default {
  debug: {
    enabled: true,
    journal: {
      enabled: true,
      capture: "full",
      capacity: 1_000,
      maxBodyBytes: 65_536,
      ttlMs: 900_000,
      sampleRate: 1,
    },
    http: {
      enabled: true,
      basePath: "/__raiton",
      loopbackOnly: true,
    },
    mcp: {
      enabled: true,
      path: "/__raiton/mcp",
    },
    replay: {
      allowUnsafeMethods: false,
    },
  },
}
```

| Option | Défaut | Rôle |
|---|---|---|
| `debug.enabled` | `false` en production | Active toutes les surfaces |
| `debug.journal.enabled` | valeur de `debug.enabled` | Active le journal de requêtes |
| `debug.journal.capture` | `full` en dev, `metadata` en prod | `off`, `metadata` ou `full` |
| `debug.journal.capacity` | `1_000` | Nombre d'entrées conservées |
| `debug.journal.maxBodyBytes` | `65_536` | Taille maximale d'un corps stocké |
| `debug.journal.ttlMs` | `900_000` (15 min) | Durée de vie d'une entrée |
| `debug.journal.sampleRate` | `1` | Fraction des requêtes journalisées |
| `debug.journal.redact` | `[]` | Champs supplémentaires à expurger |
| `debug.http.basePath` | `/__raiton` | Préfixe des endpoints HTTP |
| `debug.http.loopbackOnly` | `true` | Refuse les connexions non locales |
| `debug.http.tokenEnv` | `RAITON_DEBUG_TOKEN` | Variable contenant le jeton |
| `debug.mcp.path` | `/__raiton/mcp` | Chemin du transport MCP HTTP |
| `debug.replay.allowUnsafeMethods` | `false` | Autorise le rejeu des méthodes non idempotentes |

Variables d'environnement : `RAITON_DEBUG`, `RAITON_DEBUG_JOURNAL`,
`RAITON_DEBUG_MCP` et `RAITON_DEBUG_TOKEN`. Le journal est aussi borné en
mémoire totale (8 Mio par défaut).

## Invoquer une route

```bash
bun raiton call GET /api/items/:id --param id=42 --json
bun raiton call POST /api/items --data '{"name":"Raiton"}' --json
bun raiton call POST /api/items --data @payload.json --url http://localhost:5711
bun raiton call POST /api/items --example create --dry-run
```

- la route est résolue depuis le manifeste (préfixe, paramètres, query, en-têtes) ;
- l'entrée est validée **avant** l'envoi : un corps invalide n'exécute jamais le handler ;
- le résultat contient la requête résolue, le statut, le corps, la durée et les identifiants de corrélation et de trace ;
- une violation du contrat de sortie est signalée avec la route et le champ ;
- `--json` écrit un document unique sur `stdout` ; les journaux restent sur `stderr`.

## Journal, explication et rejeu

```bash
bun raiton requests --since 5m --status 4xx --limit 20
bun raiton explain <requestId>
bun raiton explain --last --json
bun raiton call --replay <requestId> --force
```

Le journal est un ring buffer borné. Les corps, en-têtes, query et paramètres
sont expurgés puis tronqués à `maxBodyBytes`.

L'explication contient la route, le fichier et la ligne source, le handler, la
chronologie (middleware, validation, cache, handler), la cause racine, les
valeurs attendues et reçues, ainsi que les actions suivantes. Le rejeu des
méthodes non idempotentes exige `--force` (ou `debug.replay.allowUnsafeMethods`).

Le journal vit en mémoire dans le processus applicatif. Pour enchaîner deux
commandes CLI courtes, Raiton conserve un journal de session borné dans
`.raiton/debug-session.json` ; `requests` et `explain` ciblent d'abord une
application en cours d'exécution (`--url`), puis ce journal.

## Packages, plugins et modules

Les surfaces de debug descendent jusqu'aux artefacts fournis par les packages
compatibles Raiton, l'artifact bridge et les plugins. Un même rapport relie :

- **packages** : version installée, plage `peerDependencies.raiton`, nombre
  d'artefacts/modules et compatibilité ABI (copie imbriquée, mauvais peer) ;
- **modules** : spécificateur de module (ou chemin local) qui a exposé chaque
  contrôleur, service, middleware, hook ou plugin ;
- **plugins** : plugins du bridge/package fusionnés avec les plugins réellement
  installés sur l'application (`registered`) ;
- **artefacts** : origine `scan`, `bridge` ou `package`, fichier, package et
  module ;
- **diagnostics** : codes bridge stables avec action corrective.

```bash
curl http://localhost:5711/__raiton/ecosystem
curl http://localhost:5711/__raiton/packages
curl http://localhost:5711/__raiton/plugins
curl http://localhost:5711/__raiton/modules
curl http://localhost:5711/__raiton/artifacts
bun raiton artifact --dump --json
bun raiton why GET /users
```

`requests`, `explain` et `verify` acceptent les filtres `--package`, `--module`
et `--origin` (`scan`, `bridge`, `package`). `explain` affiche une ligne
`owner:` quand la route vient d'un package ou d'un module. `verify` ajoute
`origin`, `package` et `module` à chaque résultat. `doctor` et l'outil MCP
`doctor.run` échouent sur un diagnostic bridge de sévérité `error` ou sur une
entrée non résolue.

## Surface HTTP

Lorsque `debug.http.enabled` est vrai, les endpoints suivants sont montés sous
`basePath` :

| Endpoint | Rôle |
|---|---|
| `GET /__raiton` | Index des surfaces et capacités |
| `GET /__raiton/requests` | Requêtes récentes (corps optionnels) |
| `GET /__raiton/requests/:id` | Détail d'une requête |
| `GET /__raiton/explain/:id` | Chronologie, cause et actions |
| `POST /__raiton/replay/:id` | Rejeu explicite |
| `POST /__raiton/call` | Invocation d'une route |
| `GET /__raiton/routes` | Routes du manifeste |
| `GET /__raiton/manifest` | Manifeste versionné |
| `GET /__raiton/doctor` | Diagnostic du projet |
| `POST /__raiton/verify` | Vérification des contrats |
| `GET /__raiton/logs` | Dernières lignes expurgées |
| `GET /__raiton/ecosystem` | Packages, modules, plugins, artefacts et diagnostics |
| `GET /__raiton/packages` | Packages compatibles, versions et ABI |
| `GET /__raiton/plugins` | Plugins bridge/package et plugins installés |
| `GET /__raiton/modules` | Modules et artefacts qu'ils exposent |
| `GET /__raiton/artifacts` | Artefacts et propriétaire (module/package) |

Ces routes sont marquées internes : elles n'apparaissent ni dans le manifeste
public ni dans OpenAPI.

## Serveur MCP de debug

```bash
bun raiton mcp debug --stdio
bun raiton mcp debug --http --port 5711 --token "$RAITON_DEBUG_TOKEN"
```

En mode application, le transport HTTP est monté sur `/__raiton/mcp` lorsque
`debug.mcp.enabled` est vrai. Les outils exposés sont :

| Outil | Sûreté | Rôle |
|---|---|---|
| `routes.list` | lecture seule | Routes du manifeste |
| `routes.get` | lecture seule | Schémas, exemples et source d'une route |
| `routes.call` | non destructif | Appel avec validation et contrat de sortie |
| `requests.recent` | lecture seule | Entrées récentes sans corps |
| `requests.get` | lecture seule | Détail d'une entrée |
| `requests.explain` | lecture seule | Chronologie, cause et actions |
| `requests.replay` | destructif, masqué par défaut | Rejeu explicite |
| `doctor.run` | lecture seule | Diagnostic du projet |
| `manifest.get` | lecture seule | Manifeste versionné |
| `ecosystem.get` | lecture seule | Packages, modules, plugins, artefacts et diagnostics |
| `artifacts.list` | lecture seule | Artefacts et propriétaire (module/package) |
| `packages.list` | lecture seule | Packages compatibles, versions et ABI |
| `plugins.list` | lecture seule | Plugins bridge/package et plugins installés |
| `modules.list` | lecture seule | Modules et artefacts qu'ils exposent |
| `logs.tail` | lecture seule | Dernières lignes expurgées |

Le serveur passe la suite de conformité MCP existante
(`bun raiton mcp conformance`). Les scopes sont `debug:read`, `debug:call`,
`debug:replay` et `debug:admin` ; les appels sont audités par l'infrastructure
MCP.

## Vérifier les contrats

```bash
bun raiton verify --json
bun raiton verify --route /api/items --fail-on 4xx,5xx
bun raiton verify --from openapi --json
bun raiton verify --package @acme/users --origin package --json
bun raiton verify --module users.controller --json
```

Chaque route est appelée avec son exemple (déclaré avec `@Example()` ou généré
depuis le schéma), le statut et le contrat de sortie sont validés, puis un
rapport par route est produit. Les méthodes non idempotentes sont ignorées par
défaut et listées dans `skipped` ; `--allow-unsafe` les exécute explicitement.
Un échec retourne le code `4` et un JSON valide.

## Erreurs enrichies

En développement, une erreur contient le code stable, le statut, le message, le
lien de documentation, l'identifiant de corrélation, une action corrective
(`hint`) et, dans `details`, le chemin, le code, la valeur attendue, la valeur
reçue et l'emplacement du contrat. En production, seuls le code, le statut, le
message, la documentation, le `hint` et la corrélation sont exposés.

Voir [Codes d'erreur](/docs/errors).

## Sécurité

- surfaces désactivées par défaut en production (`debug.enabled = false`) ;
- liaison locale par défaut (`loopbackOnly`) et jeton requis hors loopback ;
- comparaison du jeton en temps constant, via `x-raiton-debug-token` ou `Authorization: Bearer` ;
- expurgation récursive des en-têtes et champs sensibles, extensible via `debug.journal.redact` ;
- aucune pile ni emplacement interne dans les erreurs de production ;
- rejeu non idempotent refusé sans confirmation explicite ;
- corps et piles tronqués avant stockage ; le journal n'attend jamais et n'échoue jamais une requête.

## Voir aussi

- [CLI de debug](/docs/cli-debug)
- [Observabilité](/docs/observability)
- [Codes d'erreur](/docs/errors)
- [Configuration](/docs/configuration)
