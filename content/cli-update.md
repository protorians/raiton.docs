---
title: "Mettre à jour Raiton"
description: "Vérifier et installer une mise à jour depuis les releases GitHub avec raiton update : canaux alpha, beta et stable, audit de compatibilité, cache et rappel passif."
section: cli
order: 49
since: "6.18"
---

Depuis la 6.18, le CLI sait se mettre à jour lui-même. `raiton update` lit les
releases publiées sur GitHub, choisit la dernière version du canal courant,
l'installe avec le gestionnaire de paquets du projet, puis vérifie que le projet
reste compatible.

```bash
bun raiton update check          # que propose mon canal ?
bun raiton update --dry-run      # quel plan d'installation ?
bun raiton update                # installer puis auditer
bun raiton update audit --json   # auditer sans installer
```

La commande n'est jamais lancée automatiquement : le rappel passif se contente
d'afficher une ligne.

## Canaux de release

Raiton publie une release GitHub par canal :

| Canal | Versions | Usage |
|---|---|---|
| `stable` (`main`) | `X.Y.Z` | Production |
| `beta` | `X.Y.Z-beta.N`, `-rc.N` | Prévisualisation |
| `alpha` | `X.Y.Z-alpha.N` | Développement avancé |

Le canal courant est **déduit de la version installée** :

- `6.18.1-beta.38` → `beta` ;
- `6.19.0-alpha.2` → `alpha` ;
- `6.18.1` → `stable`.

Une pré-release n'est jamais proposée à un projet stable, même si son tag n'a
pas de suffixe. Pour changer de canal :

```bash
bun raiton update --channel beta
bun raiton update check --channel main --json
```

`RAITON_CHANNEL`, `RAITON_UPDATE_CHANNEL` et `RAITON_RELEASE_CHANNEL` jouent le
même rôle sans option.

## Commandes

### `update check`

Affiche le canal, la version courante, la dernière release et un message. Ne
modifie rien.

```bash
bun raiton update check
bun raiton update check --channel beta --json
bun raiton update check --cached     # lit le cache sans appeler GitHub
bun raiton update check --refresh    # force un appel GitHub
```

### `update`

Installe la dernière release du canal, puis exécute l'audit de compatibilité.
L'alias `upgrade` est accepté.

```bash
bun raiton update
bun raiton update --release 6.17.0-beta.36
bun raiton update --dry-run
bun raiton update --no-audit
```

### `update audit`

Audite la version déjà installée sans rien installer.

```bash
bun raiton update audit
bun raiton update audit --json
```

## Options

| Option | Effet |
|---|---|
| `--channel <canal>` | Force `alpha`, `beta` ou `main`/`stable` |
| `--release <version>` | Cible une release précise, pré-releases acceptées |
| `--manager <gestionnaire>` | Force `bun`, `npm`, `pnpm`, `yarn` ou `deno` |
| `--dry-run` | Affiche la release et la commande sans les exécuter |
| `--force` | Réinstalle même si la version courante est à jour |
| `--yes` | Accepte la mise à jour sans confirmation |
| `--no-exact` | Laisse le gestionnaire conserver sa plage de dépendance |
| `--no-audit` | Saute l'audit post-installation |
| `--cached` | Utilise le résultat en cache |
| `--refresh` | Force l'appel à l'API GitHub |
| `--timeout <ms>` | Borne l'appel GitHub et le `doctor` |
| `--json` | Émet un document JSON unique sur `stdout` |
| `--quiet` | Supprime la sortie humaine (notificateur) |

## Gestionnaire de paquets

Le gestionnaire est détecté dans cet ordre :

1. `RAITON_PACKAGE_MANAGER` ou `--manager` ;
2. le champ `packageManager` de `package.json` ;
3. les fichiers de lock (`bun.lock`, `pnpm-lock.yaml`, `yarn.lock`,
   `package-lock.json`, `deno.lock`) ;
4. le runtime courant (`deno`, `bun`, sinon `npm`).

Le paquet est réinstallé avec une version **exacte** par défaut (`--exact`,
`--save-exact`). `--no-exact` rétablit la plage habituelle du gestionnaire. Le
caractère `devDependencies` est conservé.

## Mises à jour cassantes

Une mise à jour est signalée comme potentiellement cassante si :

- le numéro **major** augmente ;
- le projet est en `0.x` et la **minor** augmente ;
- ou les notes de release GitHub contiennent une section *Breaking Changes*.

Depuis la 6.19, le CLI demande confirmation pour **toute** mise à jour dans un
terminal, avec un avertissement renforcé et une réponse par défaut « non »
lorsque la mise à jour est cassante. Refuser renvoie le statut `cancelled` sans
rien installer.

En mode non interactif ou avec `--json`, une mise à jour cassante exige
`--yes` ; sinon la commande échoue avec
`BREAKING_UPDATE_CONFIRMATION_REQUIRED`. Une mise à jour non cassante est
appliquée directement.

## Audit de compatibilité

Après installation, l'audit vérifie :

| Contrôle | Détail |
|---|---|
| Version installée | `node_modules/raiton/package.json` |
| `peerDependencies` | Dépendances obligatoires non déclarées |
| `engines` | Version de Bun, Node ou Deno courante |
| `doctor` | Exécute le `doctor` du CLI fraîchement installé |

`doctor` est exécuté avec `--json` depuis le paquet fraîchement installé, puis
les diagnostics sont agrégés (erreurs, avertissements, informations).

| Code | Sévérité | Signification |
|---|---|---|
| `PACKAGE_MISSING` | erreur | `package.json` introuvable |
| `RAITON_NOT_DECLARED` | erreur | `raiton` absent des dépendances |
| `RAITON_NOT_INSTALLED` | erreur | paquet absent de `node_modules` |
| `RAITON_VERSION_MISMATCH` | avertissement | version installée différente de la cible |
| `RUNTIME_UNSUPPORTED` | erreur | runtime hors de la plage `engines` |
| `PEER_DEPENDENCY_MISSING` | avertissement | peer obligatoire non déclarée |

Si l'audit remonte des erreurs, la sortie passe au statut
`updated-with-errors` et le code de sortie vaut `4`. Les erreurs d'installation
utilisent `UPDATE_INSTALL_FAILED` ; un gestionnaire absent,
`PACKAGE_MANAGER_MISSING`.

## Rappel passif

Après une commande interactive, le CLI peut afficher sur `stderr` :

```text
[raiton] Update available on beta: 6.19.0-beta.39 (current 6.18.1-beta.38)
[raiton] Run `raiton update` to install it, or `raiton update check` for details.
```

Le rappel :

- ne s'affiche jamais sur `stdout` et ne casse donc pas `--json` ;
- est ignoré pour `--help`, `--version`, `update`, `version`, quand `CI` vaut
  `1`, `true` ou `yes`, et quand `stderr` n'est pas un TTY ;
- lit un cache local valable **6 heures** ;
- déclenche un rafraîchissement détaché pour ne jamais bloquer la commande.

Pour le désactiver :

```bash
RAITON_NO_UPDATE_CHECK=1 bun raiton dev
```

`NO_UPDATE_NOTIFIER=1` est un alias. `RAITON_UPDATE_REFRESH=1` empêche le
processus de fond de se relancer en boucle.

## Cache et environnement

| Variable | Rôle |
|---|---|
| `RAITON_NO_UPDATE_CHECK` | Désactive le rappel passif |
| `NO_UPDATE_NOTIFIER` | Alias de désactivation |
| `RAITON_UPDATE_REFRESH` | Empêche le rafraîchissement récursif |
| `RAITON_UPDATE_CACHE_FILE` | Relocalise `update-check.json` |
| `RAITON_UPDATE_CHECK_TTL_MS` | Durée de vie du cache (6 h par défaut) |
| `RAITON_CACHE_DIR` | Racine du cache |
| `XDG_CACHE_HOME` | Racine du cache selon la spec XDG |
| `RAITON_UPDATE_API_URL` | Miroir ou proxy de l'API GitHub |
| `RAITON_REPO` | Dépôt GitHub alternatif |
| `GITHUB_TOKEN` / `GH_TOKEN` | Relève la limite de l'API GitHub |
| `RAITON_PACKAGE_MANAGER` | Force le gestionnaire de paquets |
| `RAITON_NO_INTERACTIVE` | Désactive la confirmation interactive |
| `RAITON_CHANNEL` | Force le canal |
| `RAITON_UPDATE_CHANNEL` | Alias de canal |
| `RAITON_RELEASE_CHANNEL` | Alias de canal |

Par défaut, le cache est écrit dans
`~/.cache/raiton/update-check.json` (ou
`$XDG_CACHE_HOME/raiton/update-check.json`). Le dossier peut être en lecture
seule : le rappel est alors simplement désactivé.

## Sortie JSON

`--json` renvoie un document unique :

```json
{
  "schemaVersion": "1.0.0",
  "status": "update-available",
  "channel": "beta",
  "currentVersion": "6.18.1-beta.38",
  "targetVersion": "6.19.0-beta.39",
  "installedVersion": "6.18.1-beta.38",
  "updateAvailable": true,
  "breaking": false,
  "fromCache": false,
  "release": {
    "version": "6.19.0-beta.39",
    "tagName": "v6.19.0-beta.39",
    "url": "https://github.com/protorians/raiton/releases/…",
    "prerelease": true,
    "breaking": false
  },
  "install": null,
  "message": "Update available: 6.18.1-beta.38 -> 6.19.0-beta.39"
}
```

Statuts possibles : `update-available`, `up-to-date`, `no-release`,
`dry-run`, `updated`, `updated-with-errors`, `cancelled`.

## Dépannage

| Symptôme | Cause probable | Action |
|---|---|---|
| `UPDATE_RATE_LIMITED` | Limite GitHub atteinte | Réessayer ou définir `GITHUB_TOKEN` |
| `UPDATE_TIMEOUT` | Réseau lent | `--timeout 20000` ou réessayer |
| `RELEASE_NOT_FOUND` | Version absente | `raiton update check` puis corriger `--release` |
| `PACKAGE_MANAGER_MISSING` | Gestionnaire absent | `--manager npm` ou installer l'outil |
| `RAITON_NOT_DECLARED` | Dépendance absente | Ajouter `raiton` au projet |
| `RUNTIME_UNSUPPORTED` | Runtime trop ancien | Mettre à jour Bun, Node ou Deno |

## Voir aussi

- [Vue d'ensemble du CLI](/docs/cli)
- [Politique de versions](/docs/versioning)
- [Notes de version](/docs/releases)
- [Diagnostiquer un projet](/docs/cli-inspect)
