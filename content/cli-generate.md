---
title: "raiton generate"
description: "Générer contrôleurs, services, dépôts, DTO, outils MCP, événements, abonnés, plugins, commandes, tests, ressources et kits ORM."
section: cli
order: 42
since: "6.9"
---

`raiton generate` crée un artefact dans la structure du projet.

```bash
bun raiton generate <type> <name>
# ou, guidé dans un terminal
bun raiton generate
```

| Type | Fichier généré |
|---|---|
| `controller` | `*.controller.ts` |
| `service` | `*.service.ts` |
| `repository` | `*.repository.ts` |
| `dto` | `*.dto.ts` |
| `mcp-tool` | `*.mcp.ts` |
| `event` | `*.event.ts` |
| `subscriber` | `*.subscriber.ts` |
| `plugin` | `*.plugin.ts` |
| `command` | `.raiton/cli/commands/*.command.ts` |
| `test` | `*.test.ts` |
| `resource` | Contrôleur + service + dépôt + DTO + test |

Les générateurs d'intégration ORM utilisent une syntaxe dédiée :

```bash
bun raiton generate orm:<orm> <directory>
```

| Générateur | Kit |
|---|---|
| `orm:prisma` | Prisma |
| `orm:drizzle` | Drizzle |
| `orm:typeorm` | TypeORM |
| `orm:kysely` | Kysely |
| `orm:sequelize` | Sequelize |

Voir [ORM et persistance](/docs/orm) pour les fichiers produits et l'utilisation.

## Exemples

```bash
bun raiton generate controller users
bun raiton generate service billing
bun raiton generate mcp-tool payments
bun raiton generate event user.created
bun raiton generate subscriber user-events
bun raiton generate plugin audit
bun raiton generate command seed
bun raiton generate resource invoices
bun raiton generate orm:prisma source/database
```

Pour `resource`, les fichiers sont créés dans les dossiers conventionnels :

```text
source/
├── controllers/invoices.controller.ts
├── services/invoices.service.ts
├── repositories/invoices.repository.ts
├── dtos/create-invoice.dto.ts
└── tests/invoices.test.ts
```

Pour `command`, le squelette est versionné avec l'application :

```text
.raiton/cli/commands/seed.command.ts
```

Pour `event`, le contrat TypeBox est créé dans `source/events/` ; pour
`subscriber`, l'abonné est créé dans `source/subscribers/`.

## Options

| Option | Rôle |
|---|---|
| `--dry-run` | Afficher le plan sans écrire |
| `--force` | Écraser un fichier existant sans confirmation |
| `--json` | Sortie machine |

```bash
bun raiton generate resource users --dry-run
bun raiton generate resource users --force
bun raiton generate orm:drizzle source/database --dry-run --json
```

Le générateur suit le `rootDir` configuré : un chemin commençant par `source/`
est déplacé sous la racine effective. Un générateur ORM refuse un chemin absolu
ou qui sort du projet.

## Mode interactif

Depuis la 6.19, `raiton generate` sans type propose la liste des artefacts et
des générateurs `orm:<orm>`, puis demande :

- le nom de l'artefact ;
- ou le répertoire cible pour un générateur ORM (par défaut
  `source/database`).

Si des fichiers existent déjà, le CLI demande confirmation avant de les
écraser ; `--force` écrit directement et `--dry-run` affiche le plan. En cas de
refus, aucun fichier n'est écrit.

Les questions sont désactivées avec `--json`, `--yes`, `CI=true`,
`RAITON_NO_INTERACTIVE=1` ou `RAITON_NO_TTY=1`. Voir
[Mode interactif et animations](/docs/cli-interactive).

## Ce que contient un contrôleur généré

```ts
import { Controllable, Get } from "raiton/framework"

@Controllable("/users")
export class UsersController {
  @Get("/")
  list() {
    return []
  }
}
```

Le générateur adapte le préfixe, le nom de classe et les imports au type
demandé. Il ne devine pas vos règles métier : le code généré est un point de
départ, pas une implémentation complète.

## En CI

```bash
bun raiton generate resource invoices --dry-run --json
```

Vérifiez le plan avant d'écrire dans un dépôt partagé.

## Bonnes pratiques

- Générez au moment de créer un domaine, pas pour chaque champ.
- Renommez les fichiers avant de les versionner si le nom ne correspond pas au
  domaine.
- Complétez immédiatement le contrat d'entrée et de sortie.
- Ajoutez le test avant la logique métier.
- Versionnez les commandes CLI générées (`.raiton/cli/`).

## Voir aussi

- [Structure du projet](/docs/project-structure)
- [Contrats](/docs/contracts)
- [ORM et persistance](/docs/orm)
- [Commandes personnalisées](/docs/cli-commands)
- [Tests](/docs/testing)
