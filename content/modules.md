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

## CLI

```bash
bun raiton module list --json
bun raiton module inspect notifications
```

`module list` renvoie le statut, la version, les capabilities actives et les
dépendances de chaque module. `module inspect` ajoute la configuration effective
et l'adaptateur sélectionné.

## Tests

```ts
import { createModuleHarness, defineModule } from "raiton/framework"

const harness = createModuleHarness()
await harness.install(defineModule({ name: "test" }))
expect(harness.services.has("test")).toBe(true)
```

Le harnais permet d'installer un module isolé, de vérifier ses capabilities et
de déclencher son cycle de vie sans démarrer de serveur HTTP.

## Voir aussi

- [Kits métier](/docs/kits) — assembler des modules en verticales
- [Configuration](/docs/configuration#modules)
- [Manifeste et introspection](/docs/manifest)
- [Structure du projet](/docs/project-structure)
