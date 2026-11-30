---
title: "Notes de version 6.11"
description: "Debug runtime assisté par IA de Raiton 6.11."
section: versions
order: 70
since: "6.0"
---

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

## Historique

| Version | Point clé |
|---|---|
| 6.11 | Debug runtime assisté par IA |
| 6.10 | Performance, benchmarks et consolidation |
| 6.9 | Contrats, manifeste, MCP stdio, observabilité, CLI |
| 6.8 | Scheduler et files d'attente |

Voir [toutes les versions](/docs/versioning).
