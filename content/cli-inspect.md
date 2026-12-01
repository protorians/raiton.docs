---
title: "Inspecter et diagnostiquer"
description: "Utiliser routes, inspect, why, doctor et artifact pour comprendre l'état réel d'un projet Raiton."
section: cli
order: 44
since: "6.9"
---

Ces commandes répondent à une question simple : **qu'est-ce que le framework a
réellement monté ?**

## `routes`

```bash
bun raiton routes
bun raiton routes --json
bun raiton routes --method GET
bun raiton routes --path users
```

Affiche la méthode, le chemin, le contrôleur et le handler de chaque route
montée.

## `inspect`

```bash
bun raiton inspect --json
bun raiton inspect --out manifest.json
bun raiton inspect --schema
bun raiton inspect --config-schema
bun raiton inspect --check
```

| Option | Rôle |
|---|---|
| `--json` | Manifeste sur stdout |
| `--out` | Écrire dans un fichier |
| `--schema` | Schéma JSON du manifeste |
| `--config-schema` | Schéma JSON de la configuration |
| `--check` | Valider le manifeste |
| `--force` | Écraser la sortie |

Avec `--out`, si le fichier existe déjà, le CLI demande confirmation avant de
l'écraser (sauf avec `--force`). En non interactif, un conflit renvoie
`FILE_CONFLICT`.

Le manifeste contient les routes, le graphe d'injection, les artefacts, la
configuration, les variables d'environnement, les serveurs MCP, les événements
et la section `bridge`. Voir [Manifeste](/docs/manifest).

## `why`

```bash
bun raiton why GET /api/users/:id
bun raiton why GET /api/users/:id --json
bun raiton why   # sélection guidée de la route
```

Depuis la 6.19, `raiton why` sans méthode ni chemin propose les routes montées
et demande la méthode ou le chemin manquant. En non interactif, il renvoie
`MISSING_ARGUMENT`.

Répond à « pourquoi cette route existe-t-elle ? » :

- fichier et ligne ;
- contrôleur et méthode ;
- décorateur de route ;
- contrat d'entrée/sortie ;
- artefact associé ;
- origine de la route : `scan`, `bridge` ou `package`, avec package et module
  fournisseurs le cas échéant.

C'est la commande à utiliser quand une route apparaît dans OpenAPI mais pas
dans vos tests, ou l'inverse.

## `doctor`

```bash
bun raiton doctor
bun raiton doctor --json
bun raiton doctor --fix
```

Vérifie :

- runtime et version ;
- configuration (champs invalides, `rootDir`, ports) ;
- métadonnées de décorateurs ;
- versions des dépendances ;
- variables d'environnement ;
- ports occupés ;
- suivi des commandes CLI (`.raiton` ignoré en entier → `CLI_NOT_VERSIONED`).

`--fix` applique uniquement des corrections sûres et non destructives. Il peut
notamment corriger `.gitignore` pour versionner `.raiton/cli/`.

## `artifact`

```bash
bun raiton artifact --dump
bun raiton artifact --dump --json
```

Liste les artefacts détectés par le scanner (contrôleurs, services, sockets,
MCP, schedulers). Avec `--json`, chaque entrée porte son origine (`scan`,
`bridge` ou `package`), son type, son package, son module et son fichier. Utile
pour vérifier qu'un fichier est bien reconnu, ou qu'un artefact vient du
[bridge](/docs/artifact-bridge).

## Codes de sortie

| Code | Signification |
|---|---|
| `0` | Succès |
| `1` | Erreur d'usage |
| `2` | Prérequis manquant |
| `3` | Conflit de fichiers |
| `4` | Diagnostic en échec |

## En CI

```bash
bun raiton inspect --check
bun raiton doctor --json
bun raiton why GET /api/health
```

Ces commandes échouent avec un code non nul en cas de problème, ce qui suffit à
bloquer une pipeline.

## Voir aussi

- [Manifeste](/docs/manifest)
- [CLI OpenAPI](/docs/cli-openapi)
- [Développer](/docs/cli-dev)
- [Artifact bridge](/docs/artifact-bridge)
