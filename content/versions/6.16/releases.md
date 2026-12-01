---
title: "Notes de version 6.16"
description: "Plugins décorés, debug d'écosystème et déclaration ORM dans Raiton 6.16."
section: versions
order: 70
since: "6.0"
---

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
