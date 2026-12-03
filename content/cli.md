---
title: "Vue d'ensemble du CLI"
description: "Installer et utiliser la CLI Raiton : commandes, conventions de sortie, codes de sortie et commandes de projet."
section: cli
order: 40
since: "6.0"
---

La CLI Raiton couvre l'onboarding, la génération de code, le développement, le
diagnostic, les contrats et les outils IA.

```bash
bun raiton --help
bun raiton --version
```

## Commandes

| Commande | Rôle |
|---|---|
| [`new`](/docs/cli-new) | Créer un projet |
| [`generate`](/docs/cli-generate) | Générer un artefact |
| [`generate orm:<orm>`](/docs/orm) | Générer un kit ORM |
| [`dev`](/docs/cli-dev) | Développer avec HMR |
| [`build`](/docs/cli-dev) | Compiler le projet |
| [`start`](/docs/cli-dev) | Démarrer en production |
| [`routes`](/docs/cli-inspect) | Lister les routes |
| [`inspect`](/docs/cli-inspect) | Émettre le manifeste |
| [`why`](/docs/cli-inspect) | Expliquer une route |
| [`doctor`](/docs/cli-inspect) | Diagnostiquer le projet |
| [`artifact`](/docs/cli-inspect) | Lister les artefacts |
| [`module`](/docs/modules#cli) | Lister et inspecter les modules |
| [`agent`](/docs/agents#cli) | Lister et inspecter les agents IA |
| [`vault`](/docs/vault#cli) | Diagnostiquer le vault et ses clés |
| [`kit`](/docs/kits#cli) | Lister les kits et générer un scaffold |
| [`hooks`](/docs/hooks#cli-et-diagnostic) | Lister et vérifier les hooks |
| [`call`](/docs/cli-debug) | Invoquer une route avec validation |
| [`requests`](/docs/cli-debug) | Lister les requêtes journalisées |
| [`explain`](/docs/cli-debug) | Expliquer un échec |
| [`verify`](/docs/cli-debug) | Vérifier les contrats de bout en bout |
| [`openapi export`](/docs/cli-openapi) | Exporter OpenAPI |
| [`client`](/docs/cli-openapi) | Générer un client typé |
| [`contract check/snapshot`](/docs/cli-openapi) | Vérifier les ruptures |
| [`mcp`](/docs/cli-mcp) | Outils MCP |
| [`mcp debug`](/docs/cli-mcp) | Servir le MCP de debug |
| [`events`](/docs/cli-events) | Inspecter, publier et opérer les événements |
| [`auth`](/docs/authentication#cli) | Inspecter les stratégies et routes protégées |
| [`graphql`](/docs/graphql#sdl-manifeste-et-cli) | SDL, opérations et compatibilité GraphQL |
| [`queue`](/docs/queues#cli) | Inspecter et opérer les files Bull/BullMQ |
| [`cqrs`](/docs/cqrs#manifeste-et-cli) | Inspecter commandes, requêtes et handlers |
| [`docs agents`](/docs/cli-mcp) | Générer `llms.txt`, `AGENTS.md`, … |
| [`update`](/docs/cli-update) | Vérifier, installer et auditer une mise à jour |
| [commandes de projet](/docs/cli-commands) | Étendre le CLI dans `.raiton/cli` |
| [mode interactif](/docs/cli-interactive) | Invites, confirmations et animations |

:::note
Les commandes `new`, `generate`, `inspect`, `why`, `doctor`, `openapi`, `client`,
`contract`, `mcp` et `docs agents` ont été généralisées en **6.9**. Les commandes
`call`, `requests`, `explain`, `verify` et `mcp debug` arrivent en **6.11**.
`events` et les transports MCP HTTP autonomes arrivent en **6.13**. Les
générateurs `orm:<orm>` arrivent en **6.14**, les commandes personnalisées en
**6.15**, `auth`, `graphql`, `queue` et `cqrs` en **6.17**, `update` en
**6.18**, puis le mode interactif et les animations en **6.19**. Les commandes
`module`, `agent`, `vault`, `kit` et `hooks` arrivent en **6.20**. Dans les
versions antérieures, le CLI se concentre sur `dev`, `build`, `start` et
`artifact`.
:::

## Authentification, GraphQL, files et CQRS

Ces quatre familles de commandes inspectent et opèrent les surfaces opt-in. Elles
acceptent `--json`, renvoient des codes de sortie stables et n'impriment jamais
de secret.

```bash
bun raiton auth strategies --json
bun raiton auth routes --json
bun raiton auth check --json

bun raiton graphql schema --out schema.graphql --json
bun raiton graphql operations --json
bun raiton graphql check --baseline .raiton/manifest.json --json

bun raiton queue list --json
bun raiton queue counts emails --json
bun raiton queue work --json

bun raiton cqrs list --json
bun raiton cqrs graph --json
bun raiton cqrs check --json
```

Les commandes destructives de file (`remove`, `drain`) demandent une
confirmation ; en mode non interactif, elles exigent `--yes`. Voir
[Authentification](/docs/authentication), [GraphQL](/docs/graphql),
[Files de jobs](/docs/queues) et [CQRS](/docs/cqrs).

## Mettre à jour Raiton

Depuis la 6.18, le CLI se met à jour depuis les releases GitHub :

```bash
bun raiton update check --json   # release disponible sur le canal courant
bun raiton update --dry-run      # plan et commande d'installation
bun raiton update                # installer puis auditer la compatibilité
bun raiton update audit --json   # audit seul
```

Voir [`raiton update`](/docs/cli-update) pour les canaux, l'audit, le cache et
les variables d'environnement.

## Conventions

### Sortie JSON

Toute commande machine accepte `--json` et écrit **un seul document JSON** sur
`stdout`. Les logs et avertissements vont sur `stderr`, ce qui permet de parser
la sortie sans filtrage.

Les commandes longues (`dev`, `build`, `start`) réservent aussi `stdout` à des
événements de cycle de vie **NDJSON** : `starting`, `spawned`, `ready`, `built`
et `child-exit`.

```bash
bun raiton inspect --json | jq '.routes | length'
bun raiton routes --json > routes.json
bun raiton start --json # une ligne JSON par événement
```

### Codes de sortie

| Code | Signification |
|---|---|
| `0` | Succès |
| `1` | Erreur d'usage |
| `2` | Prérequis manquant |
| `3` | Conflit de fichiers |
| `4` | Échec de diagnostic |

### Erreurs

Les erreurs JSON exposent :

```json
{
  "code": "MISSING_RUNTIME",
  "message": "Bun is required for this command",
  "hint": "Install Bun or use the Node CLI",
  "docsUrl": "https://…",
  "location": { "file": "…", "line": 0 }
}
```

### Mode interactif et automatisation

Dans un terminal, le CLI propose les arguments manquants et demande
confirmation avant les actions destructives et les écrasements. Le mode
interactif nécessite `stdin` et `stdout` attachés à un TTY.

Les questions se désactivent avec `--json`, `--yes`, `CI=true`,
`RAITON_NO_INTERACTIVE=1` ou `RAITON_NO_TTY=1`. Les spinners se désactivent
avec `RAITON_NO_SPINNER=1`. En CI, utilisez `--json` ou `--yes` et vérifiez le
plan avec `--dry-run`.

Voir [Mode interactif et animations](/docs/cli-interactive) pour la liste des
commandes guidées, les confirmations et les codes d'erreur.

## Runtimes

```bash
# Bun
bun raiton dev
bun raiton build
bun raiton start

# Node.js (CLI précompilée)
node build/bin/index.mjs dev
node build/bin/index.mjs start

# Deno
deno task dev
deno task start
```

## Commandes de projet

Étendez le CLI avec des commandes versionnées dans
`.raiton/cli/commands/*.command.ts` :

```ts
// .raiton/cli/commands/seed.command.ts
import { RaitonCommand } from "raiton/core"

export default class SeedCommand extends RaitonCommand {
  public readonly name = "seed"
  public readonly description = "Peuple la base de données"

  public register(): void {
    this.cli.command(this.name).action(() => this.run())
  }

  private async run(): Promise<void> {
    console.log("Seeding…")
  }
}
```

`raiton generate command seed` produit ce squelette. Les packages npm peuvent
aussi fournir des commandes via `main.console.ts`. Voir
[Commandes personnalisées](/docs/cli-commands).

## Déboguer la CLI

```bash
bun raiton doctor --json
bun raiton inspect --check
DEBUG=raiton:* bun raiton dev
```

## Voir aussi

- [Créer un projet](/docs/cli-new)
- [Générer du code](/docs/cli-generate)
- [Inspecter](/docs/cli-inspect)
- [Déboguer une requête](/docs/cli-debug)
- [Commander les événements](/docs/cli-events)
- [Authentification](/docs/authentication)
- [GraphQL](/docs/graphql)
- [Files de jobs](/docs/queues)
- [CQRS](/docs/cqrs)
- [Mettre à jour Raiton](/docs/cli-update)
- [Commandes personnalisées](/docs/cli-commands)
- [Mode interactif et animations](/docs/cli-interactive)
