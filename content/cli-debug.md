---
title: "CLI de debug"
description: "Appeler une route, lister les requêtes, expliquer un échec, rejouer et vérifier les contrats avec le CLI Raiton."
section: cli
order: 45
since: "6.11"
---

Ces commandes s'appuient sur le [debug runtime](/docs/debug) et le manifeste.
Sans application en cours d'exécution, elles utilisent le journal de session
local `.raiton/debug-session.json`.

## `call`

```bash
bun raiton call GET /api/items/:id --param id=42 --json
bun raiton call   # sélection guidée de la route et des paramètres
bun raiton call POST /api/items --data '{"name":"Raiton"}' --json
bun raiton call POST /api/items --data @payload.json
bun raiton call POST /api/items --example create --dry-run
bun raiton call --replay <requestId> --force
```

| Option | Rôle |
|---|---|
| `--param <name=value>` | Remplit un paramètre d'URL (répétable) |
| `--query <name=value>` | Ajoute un paramètre de query (répétable) |
| `--header <name=value>` | Ajoute un en-tête (répétable) |
| `--data <json \| @file>` | Corps de la requête |
| `--example <name>` | Utilise un exemple du manifeste |
| `--url <url>` | Cible une application en cours d'exécution |
| `--token <token>` | Jeton envoyé à la cible |
| `--replay <requestId>` | Rejoue une requête journalisée |
| `--force` | Autorise le rejeu d'une méthode non idempotente |
| `--dry-run` | Résout la requête sans l'envoyer |
| `--no-validate` | Ignore la validation locale (déconseillé) |
| `--fail-on <statuts>` | Statuts qui font échouer la commande |
| `--timeout <ms>` | Délai d'expiration (10 000 par défaut) |
| `--json` | Document JSON unique sur stdout |

L'entrée est validée avant l'envoi. La sortie contient la requête résolue, le
statut, le corps, la durée et les identifiants de corrélation et de trace.

Depuis la 6.19, `raiton call` sans méthode ni chemin propose les routes montées
et demande les paramètres de chemin manquants. Un rejeu non idempotent demande
confirmation (ou `--force` en non interactif).

## `requests`

```bash
bun raiton requests
bun raiton requests --since 5m --status 4xx --limit 20
bun raiton requests --route /api/items --json
bun raiton requests --package @acme/users --module users.controller --json
bun raiton requests --origin bridge --json
```

| Option | Rôle |
|---|---|
| `--since <durée>` | Fenêtre temporelle (`30s`, `5m`, `2h`) |
| `--status <filtre>` | Filtre `2xx`, `4xx`, `5xx` ou statut exact |
| `--route <chemin>` | Filtre par route |
| `--limit <n>` | Nombre maximum d'entrées (20 par défaut) |
| `--url <url>` | Interroge une application en cours d'exécution |
| `--token <token>` | Jeton de debug |
| `--json` | Sortie machine |

## `explain`

```bash
bun raiton explain <requestId>
bun raiton explain --last
bun raiton explain --last --json
bun raiton explain   # sélection guidée parmi les requêtes capturées
```

| Option | Rôle |
|---|---|
| `--last` | Explique la requête la plus récente |
| `--verbose` | Inclut les corps expurgés |
| `--url <url>` | Cible une application en cours d'exécution |
| `--token <token>` | Jeton de debug |
| `--json` | Sortie machine |

Affiche :

- la route, le fichier et la ligne source ;
- le handler exécuté ;
- la chronologie : middleware, validation, cache, handler ;
- la cause racine de l'échec ;
- les valeurs attendues et reçues ;
- les actions suivantes suggérées.

## `verify`

```bash
bun raiton verify
bun raiton verify --json
bun raiton verify --route /api/items
bun raiton verify --from openapi
bun raiton verify --fail-on 4xx,5xx
bun raiton verify --allow-unsafe
bun raiton verify --package @acme/users --origin package
bun raiton verify --module users.controller
```

Chaque route est appelée avec son exemple (déclaré avec `@Example()` ou généré
depuis le schéma), puis le statut et le contrat de sortie sont validés.

Dans un terminal, `verify` affiche une barre de progression route par route
lorsque plusieurs routes sont vérifiées ; `--json` la désactive.

| Option | Rôle |
|---|---|
| `--route <chemin>` | Restreint la vérification à une route |
| `--from <source>` | Source des exemples (`manifest` par défaut, `openapi`) |
| `--fail-on <statuts>` | Statuts considérés comme un échec |
| `--allow-unsafe` | Exécute aussi les méthodes non idempotentes |
| `--url <url>` | Cible une application en cours d'exécution |
| `--token <token>` | Jeton envoyé à la cible |
| `--timeout <ms>` | Délai par route (10 000 par défaut) |
| `--json` | Rapport JSON par route |

Les méthodes non idempotentes sont ignorées par défaut et listées dans
`skipped`. Un échec retourne le code `4` avec un JSON valide.

## `mcp debug`

```bash
bun raiton mcp debug --stdio
bun raiton mcp debug --http --port 5711 --token "$RAITON_DEBUG_TOKEN"
```

Expose les surfaces de debug comme outils MCP. Voir
[Debug runtime](/docs/debug#serveur-mcp-de-debug).

## Codes de sortie

| Code | Signification |
|---|---|
| `0` | Réponse reçue ou vérification réussie |
| `1` | Erreur d'usage |
| `2` | Prérequis ou connexion impossible |
| `4` | Échec de validation, de contrat de sortie ou `--fail-on` |

## En CI

```bash
bun raiton verify --json --fail-on 4xx,5xx
bun raiton mcp conformance --json
```

`verify` est conçu pour tourner sans navigateur ni serveur externe : il résout
les routes depuis le manifeste et s'exécute dans le processus du projet.

## Voir aussi

- [Debug runtime](/docs/debug)
- [Manifeste](/docs/manifest)
- [CLI MCP](/docs/cli-mcp)
