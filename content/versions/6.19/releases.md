---
title: "Notes de version 6.19"
description: "CLI interactif, confirmations et animations dans Raiton 6.19."
section: versions
order: 70
since: "6.0"
---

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

## Historique

| Version | Point clé |
|---|---|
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
