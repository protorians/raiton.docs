---
title: "Notes de version 6.12"
description: "Artifact bridge de Raiton 6.12."
section: versions
order: 70
since: "6.0"
---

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

## 6.11.0-beta.29

**27 novembre 2026** · `v6.11.0-beta.29` · [Comparer sur GitHub](https://github.com/protorians/raiton/compare/v6.10.0-beta.28...v6.11.0-beta.29)

La version 6.11 ajoute le debug runtime assisté par IA : commandes `call`,
`requests`, `explain` et `verify`, journal borné, MCP de debug et erreurs
enrichies. Surface opt-in, sans changement cassant.

## Historique

| Version | Point clé |
|---|---|
| 6.12 | Artifact bridge |
| 6.11 | Debug runtime assisté par IA |
| 6.10 | Performance, benchmarks et consolidation |
| 6.9 | Contrats, manifeste, MCP stdio, observabilité, CLI |

Voir [toutes les versions](/docs/versioning).
