---
title: "Modules et capabilities"
description: "Déclarer des modules activables, des adaptateurs, des dépendances, une santé agrégée et des services partagés."
section: fonctionnalites
order: 45
since: "6.20"
---

Le noyau de modules fournit le contrat commun de l'écosystème Raiton :
capabilities activables, adaptateurs, cycle de vie, dépendances, santé et
découverte de services. Un module est **opt-in** : il n'est installé que s'il est
découvert et activé.

## Déclarer un module

```ts
import { defineModule } from "raiton/framework"

export const notifications = defineModule({
  name: "notifications",
  // `requires` liste d'autres modules, pas des surfaces du framework (auth, events, …).
  capabilities: [
    { name: "email", default: true },
    { name: "sms", requires: ["email"] },
    { name: "push", default: false },
  ],
  provides: ["notifications:service"],
  adapter: {
    name: "memory",
    create: () => new MemoryNotifierAdapter(),
  },
  setup: async (context) => {
    context.services.set("notifications:service", context)
  },
  health: () => ({ status: "ok" }),
})
```

Un module peut aussi être une classe DI :

```ts
import { Module } from "raiton/framework"

@Module({ name: "audit", capabilities: [{ name: "trail", default: true }] })
export class AuditModule {
  setup(context) {}
  teardown(context) {}
  health() { return { status: "ok" } }
}
```

Les fichiers `*.module.ts` sont découverts par le scan. Ils sont aussi acceptés
par l'[artifact bridge](/docs/artifact-bridge) et les packages
auto-descriptifs.

Une classe `@Module()` est un singleton injectable. Elle peut exposer
`createAdapter(context)` pour fournir un adaptateur, et `adapterName` pour le
nommer :

```ts
@Module({
  name: "notifications",
  adapterName: "smtp",
})
export class NotificationsModule {
  createAdapter(context) {
    return new SmtpNotifier(context.config.options)
  }
}
```

### Champs d'une définition

| Champ | Type | Rôle |
|---|---|---|
| `name` | `string` | Identité unique du module |
| `version` | `string` | Version exposée dans le manifeste et le CLI |
| `description` | `string` | Description lisible |
| `requires` | `string[]` | Modules obligatoires ; leur absence fait échouer l'installation |
| `optionalRequires` | `string[]` | Modules facultatifs ; l'installation continue s'ils manquent |
| `provides` | `string[]` | Jetons de services exposés au locator |
| `capabilities` | `ModuleCapabilityDefinition[]` | Capabilities activables et leurs dépendances |
| `adapter` | `{ name, create }` | Fabrique d'adaptateur créée avant `setup()` |
| `defaultConfig` | objet | Configuration par défaut du module |
| `setup(context)` | fonction | Installation, enregistrement des services |
| `teardown(context)` | fonction | Nettoyage à l'arrêt |
| `health(context)` | fonction | État agrégé du module |

Une capability accepte `name`, `description`, `requires`, `default` et
`optional`. Les noms sont uniques : un doublon ou une dépendance vers une
capability non déclarée produit `MODULE_INVALID` ou
`MODULE_CAPABILITY_MISSING`.

## Configuration

```ts
// raiton.config.ts
export default {
  modules: {
    enabled: true,
    strict: false,
    install: ["notifications", "audit"],
    modules: {
      notifications: {
        capabilities: ["email", "sms"],
        options: { from: "noreply@example.com" },
      },
      audit: true,
    },
  },
}
```

Une capability n'est active par défaut que si `default: true`. Une capability
requise est activée automatiquement ; une sélection contradictoire échoue au
démarrage. `strict: true` fait échouer le démarrage lorsqu'un module requis ne
peut pas être installé.

La configuration d'un module accepte trois formes de sélection :

- **aucune sélection** : seules les capabilities `default: true` sont actives ;
- **tableau** : la liste exacte demandée, complétée par ses dépendances
  transitives ; une capability inconnue échoue ;
- **objet** : `{ email: true, sms: false }` active ou désactive explicitement
  chaque capability.

Le manager installe les modules dans l'ordre topologique de `requires`. Un cycle
ou une dépendance manquante échoue avec `MODULE_DEPENDENCY_MISSING`.

| Option | Défaut | Rôle |
|---|---|---|
| `modules.enabled` | `true` | Installe les modules découverts |
| `modules.install` | — | Liste blanche de modules |
| `modules.modules` | — | Configuration par module |
| `modules.strict` | `false` | Échoue si un module requis manque |

## Cycle de vie

1. le scan ou le bridge enregistre le module ;
2. `RaitonThread` installe les modules après le montage des artefacts ;
3. l'adaptateur est créé, puis `setup(context)` est appelé ;
4. les tokens `provides` sont exposés au locator ;
5. `health()` agrège l'état ;
6. `teardown()` et `adapter.close()` sont appelés à l'arrêt.

Le manager enregistre aussi l'adaptateur sous `<nom>:adapter` et le module
lui-même sous son nom. Les tokens `provides` ne sont créés que s'ils n'existent
pas déjà, ce qui permet à un module de partager un service existant.

## Gestion programmatique

```ts
import {
  ModuleManager,
  ModuleRegistry,
  defineModule,
  installModules,
  modulePlugin,
} from "raiton/framework"

// Installation explicite d'un module isolé.
await ModuleManager.current.install(defineModule({ name: "test" }))

// Installation de tous les modules enregistrés par le scan ou le bridge.
await installModules()

// État et santé.
const state = ModuleManager.current.get("notifications")
const health = await ModuleManager.current.health()

// Arrêt propre (ordre inverse).
await ModuleManager.current.stopAll()
```

`ModuleRegistry` contient les définitions découvertes ; `modulePlugin()` fournit
une façade plugin (`app.register(modulePlugin())`) pour les applications qui
préfèrent l'enregistrement explicite. `MemoryModuleServices` est un locator en
mémoire utilisable hors serveur. `resolveCapabilities(definition, config)` et
`resolveModuleOrder(definitions)` sont exportés pour les outils et les tests.

## CLI

```bash
bun raiton module list --json
bun raiton module inspect notifications
```

`module list` renvoie le statut, la version, la description, les capabilities
actives, `requires`, `optionalRequires`, `provides` et l'erreur éventuelle.
`module inspect` ajoute la configuration effective et la définition complète.
La commande échoue avec `MODULE_NOT_FOUND` si le module demandé n'est pas
installé.

## Erreurs stables

| Code | Cause |
|---|---|
| `MODULE_INVALID` | Définition ou capability invalide |
| `MODULE_DUPLICATE` | Module déjà enregistré sous ce nom |
| `MODULE_NOT_FOUND` | Module demandé au CLI introuvable |
| `MODULE_CAPABILITY_MISSING` | Capability inconnue, non déclarée ou explicitement désactivée |
| `MODULE_DEPENDENCY_MISSING` | Module requis absent ou cycle de dépendances |
| `MODULE_INSTALL_FAILED` | Échec de l'adaptateur, de `setup()` ou d'un service |
| `MODULE_NOT_INSTALLED` | Arrêt d'un module qui n'est pas installé |

## Tests

```ts
import { createModuleHarness, defineModule } from "raiton/framework"

const harness = createModuleHarness()
await harness.install(defineModule({ name: "test" }))
expect(harness.services.has("test")).toBe(true)
await harness.close()
```

Le harnais expose `manager`, `services`, `install()`, `close()` et `reset()`. Il
permet d'installer un module isolé, de vérifier ses capabilities et de déclencher
son cycle de vie sans démarrer de serveur HTTP ni toucher au manager global.

## Voir aussi

- [Ports applicatifs](/docs/ports) — les contrats exposés par les modules
- [Kits métier](/docs/kits) — assembler des modules en verticales
- [Configuration](/docs/configuration#modules)
- [Manifeste et introspection](/docs/manifest)
- [Structure du projet](/docs/project-structure)
