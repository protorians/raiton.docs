---
title: "Notes de version 6.18"
description: "Mise à jour intégrée, canaux de release et audit de compatibilité dans Raiton 6.18."
section: versions
order: 70
since: "6.0"
---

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


## Historique

| Version | Point clé |
|---|---|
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
