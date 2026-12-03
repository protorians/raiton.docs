---
title: "Kits métier"
description: "Assembler des modules génériques en kits métier avec ressources, conformité, seeds et scaffold."
section: fonctionnalites
order: 48
since: "6.20"
---

Un kit métier assemble des modules génériques (`auth`, `notify`, `storage`,
`payments`, `workflow`, …) et ajoute le modèle, les règles, la conformité, les
seeds, l'admin et les tests du domaine. Un kit ne forke pas les modules qu'il
utilise.

## Déclarer un kit

```ts
import { defineKit } from "raiton/framework"

export default defineKit({
  name: "commerce",
  version: "0.1.0",
  requires: ["auth", "notify", "storage", "payments", "search"],
  capabilities: [
    { name: "catalog", default: true },
    { name: "checkout", requires: ["catalog"], default: true },
    { name: "subscriptions", default: false },
  ],
  resources: [
    { name: "Product", kind: "entity" },
    { name: "Order", kind: "entity" },
    { name: "CheckoutWorkflow", kind: "workflow" },
  ],
  compliance: ["PCI-DSS"],
})
```

Les fichiers `*.kit.ts` sont découverts par le scan et exposés dans
`manifest.kits`.

Un kit peut aussi être une classe :

```ts
import { Kit } from "raiton/framework"

@Kit({ name: "healthcare", requires: ["auth", "notify", "storage"], compliance: ["HIPAA"] })
export class HealthcareKit {
  setup(context) {}
}
```

Une classe `@Kit()` est un singleton injectable ; son `setup(context)` reçoit le
`KitContext` et peut enregistrer des services.

### Champs d'une définition

| Champ | Type | Rôle |
|---|---|---|
| `name` | `string` | Identité unique |
| `version` | `string` | Version du kit |
| `description` | `string` | Description lisible |
| `requires` | `string[]` | Modules génériques assemblés |
| `capabilities` | `KitCapability[]` | `name`, `description`, `requires`, `default` |
| `resources` | `KitResource[]` | Ressources du domaine |
| `compliance` | `string[]` | Référentiels visés (`PCI-DSS`, `HIPAA`, …) |
| `metadata` | objet | Données libres |
| `setup(context)` | fonction | Installation du kit |

Les `resources` acceptent les kinds `entity`, `repository`, `service`,
`controller`, `event`, `workflow`, `admin`, `seed`, `migration` et `test`.
Chaque ressource peut porter `path` et `requires`.

### Contexte d'installation

```ts
interface KitContext {
  readonly name: string
  readonly definition: KitDefinition
  readonly enabledCapabilities: ReadonlySet<string>
  readonly services: {
    get<T = unknown>(token: string): T | undefined
    set<T = unknown>(token: string, value: T): void
    has(token: string): boolean
  }
}
```

Le locator est partagé avec les modules : un kit peut consommer les
[ports applicatifs](/docs/ports) exposés par les modules qu'il assemble.

## Scaffold

```bash
bun raiton kit new commerce --dry-run
bun raiton kit new commerce
```

Le scaffold crée `source/commerce/commerce.kit.ts`, un README et le dossier
`resources/`. `--force` écrase un fichier existant ; `--json` renvoie le plan
sans écrire.

## Configuration

```ts
// raiton.config.ts
export default {
  kits: {
    enabled: true,
    install: ["commerce"],
    kits: {
      commerce: { capabilities: ["catalog", "checkout"] },
    },
  },
}
```

| Option | Défaut | Rôle |
|---|---|---|
| `kits.enabled` | `true` | Active les kits découverts |
| `kits.install` | — | Liste blanche de kits |
| `kits.kits` | — | `enabled` et `capabilities` par kit |

Une sélection de capabilities peut être un tableau ou un objet
(`{ catalog: true, checkout: false }`). Sans sélection, seules les capabilities
`default: true` sont actives. Une capability inconnue échoue avec `KIT_INVALID`.

:::note
Les fichiers `*.kit.ts` sont découverts, enregistrés et exposés dans le
manifeste. Leur `setup()` n'est pas exécuté automatiquement au démarrage :
appelez `installKit()` depuis votre bootstrap, un module ou un plugin.
:::

## Gestion programmatique

```ts
import { KitRegistry, installKit, scaffoldKit } from "raiton/framework"

const kit = KitRegistry.get("commerce")!
const state = await installKit(kit, {
  capabilities: ["catalog", "checkout"],
})
const scaffold = scaffoldKit("commerce")
```

`installKit()` résout les capabilities, exécute `setup(context)` et enregistre le
kit dans le locator sous son nom. Il renvoie un `KitState` (`registered`,
`installed`, `failed`, `stopped`). `scaffoldKit()` est pur : il produit la liste
des fichiers sans écrire sur disque ; `raiton kit new` se charge de l'écriture.
`normalizeKitCapabilities()` et `resolveKitCapabilities()` sont exportés pour les
outils et les tests.

Le scaffold génère :

- `source/<kit>/<kit>.kit.ts` — définition `defineKit()` ;
- `source/<kit>/README.md` — point de départ du domaine ;
- `source/<kit>/resources/.gitkeep` — dossier des ressources.

## Rôle dans l'écosystème

- **Verticales** : commerce, fintech, santé, éducation, logistique, booking,
  CRM, helpdesk et CMS.
- **Conformité** : chaque kit déclare les référentiels visés (`PCI-DSS`,
  `HIPAA`, …).
- **Admin** : les ressources peuvent être projetées dans `@raiton/studio`.
- **Manifeste** : les kits sont exposés dans `manifest.kits`.

## CLI

```bash
bun raiton kit list --json
bun raiton kit new commerce --json
```

## Erreurs stables

| Code | Cause |
|---|---|
| `KIT_INVALID` | Définition ou capability invalide |
| `KIT_DUPLICATE` | Kit déjà enregistré |
| `KIT_NOT_FOUND` | Kit inconnu du registre |
| `KIT_INSTALL_FAILED` | Échec de `setup(context)` |

## Voir aussi

- [Ports applicatifs](/docs/ports)
- [Modules et capabilities](/docs/modules)
- [Configuration](/docs/configuration#kits)
- [Manifeste et introspection](/docs/manifest)
- [ORM et persistance](/docs/orm)
