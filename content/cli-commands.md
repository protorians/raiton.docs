---
title: "Commandes personnalisées"
description: "Étendre le CLI du projet avec des commandes versionnées dans .raiton/cli et des extensions fournies par des packages npm."
section: cli
order: 48
since: "6.15"
---

Le CLI de Raiton peut être étendu sans quitter le projet. Les commandes
personnalisées vivent dans `.raiton/cli/commands` et sont chargées après les
commandes du framework. Les packages npm peuvent aussi fournir des commandes,
à condition d'être déclarés explicitement.

:::note
Depuis la 6.16, le manifeste de packages CLI s'appelle **`main.console.ts`**
(anciennement `main.cli.ts`). Les deux noms ne sont pas chargés simultanément :
renommez le fichier et mettez à jour vos références.
:::

## Commande de projet

Créez `.raiton/cli/commands/seed.command.ts` exportant par défaut une classe qui
étend `RaitonCommand` :

```ts
import { RaitonCommand } from "raiton/core"

export default class SeedCommand extends RaitonCommand {
  public readonly name = "seed"
  public readonly description = "Peuple la base de données"

  public register(): void {
    this.cli
      .command(this.name)
      .description(this.description)
      .option("--reset", "Réinitialiser avant de peupler")
      .action((options: { reset?: boolean }) => this.run(options))
  }

  private async run(options: { reset?: boolean }): Promise<void> {
    if (options.reset) await this.database.reset()
    await this.database.seed()
    console.log("Seeding done")
  }
}
```

La commande est ensuite disponible comme les commandes intégrées :

```bash
bun raiton seed
bun raiton seed --reset
```

Un squelette peut être généré :

```bash
bun raiton generate command seed
```

Le générateur accepte les noms en `kebab-case` et crée
`.raiton/cli/commands/<nom>.command.ts`. `raiton g command seed` fonctionne
aussi.

Le format historique sous forme d'objet reste accepté pour les commandes sans
logique de classe :

```ts
// .raiton/cli/commands/seed.command.ts
export default {
  name: "seed",
  description: "Peuple la base de données",
  async run() {
    console.log("Seeding...")
  },
}
```

## Versionner les commandes

Le dossier `.raiton/cli` et son contenu **doivent être versionnés**. Le reste de
`.raiton` contient la sortie de build et doit rester ignoré.

Le `.gitignore` généré pour les nouveaux projets contient :

```gitignore
node_modules
.raiton/*
!.raiton/cli/
build
.env
```

Si votre `.gitignore` contient encore la ligne globale `.raiton`, remplacez-la
par ces deux lignes. `raiton doctor` signale ce cas avec le code
`CLI_NOT_VERSIONED` et `raiton doctor --fix` corrige le fichier automatiquement.

## Extensions fournies par des packages

Un projet peut charger les commandes et personnalisations exposées par des
packages installés dans `node_modules`. La liste est **explicite** : seuls les
packages déclarés dans `main.console.ts` sont chargés.

```ts
// main.console.ts
import { defineCli } from "raiton/core"

export default defineCli({
  packages: ["@acme/admin-cli", "@acme/billing-cli"],
})
```

Formes acceptées :

```ts
export default defineCli({
  packages: {
    "@acme/admin-cli": { entry: "./cli/admin.ts" },
    "@acme/billing-cli": true,
  },
})
```

Un tableau de `{ name, entry }` est également accepté. La découverte reste
limitée aux packages listés.

Chaque package doit exposer une entrée CLI. Raiton résout, dans cet ordre :

1. l'entrée explicite fournie dans `main.console.ts` ;
2. `package.json#raiton.cli` ;
3. l'export `"./cli"` du `package.json` ;
4. `main.console.ts` (ou `.mts`, `.js`, etc.) à la racine du package.

L'entrée peut exporter un tableau de commandes, un objet
`defineCli({ commands, setup, register })`, une classe `RaitonCommand` ou une
fonction `(cli, context) => void`.

L'entrée du package exporte ses commandes et peut personnaliser le CLI :

```ts
// node_modules/@acme/admin-cli/main.console.ts
import { defineCli, RaitonCommand } from "raiton/core"

export default defineCli({
  commands: [AdminCommand],
  setup({ cli, workdir }) {
    cli.command("admin:doctor").action(() => {
      console.log(`Admin CLI ready in ${workdir}`)
    })
  },
})
```

`commands` accepte des classes `RaitonCommand` ou des définitions
`{ name, description, run }`. `setup(context)` et `register(cli, context)`
permettent d'ajouter des options, commandes ou hooks globaux. Le contexte
contient `cli`, `workdir`, `appdir` et le nom du package. Sous Node.js, les
entrées TypeScript sont compilées à la volée avec esbuild, comme les commandes
de `.raiton/cli/commands`.

## Résolution et conflits

- Les commandes du framework sont enregistrées en premier, puis celles du
  projet, puis celles des packages.
- Évitez de réutiliser le nom d'une commande intégrée : le CLI ne déduplique
  pas les noms.
- Un fichier `.command.ts`, `.command.mts`, `.command.cts`, `.command.js`,
  `.command.mjs` ou `.command.cjs` est accepté.
- Les dépendances des packages CLI restent explicites : pas de scan récursif de
  `node_modules`.

## Déboguer le chargement

```bash
bun raiton --help
bun raiton doctor
bun raiton doctor --fix
```

`--help` liste les commandes chargées. `doctor` vérifie le `.gitignore`, les
packages déclarés et les entrées CLI introuvables.

## Voir aussi

- [CLI](/docs/cli)
- [`raiton generate`](/docs/cli-generate)
- [Structure du projet](/docs/project-structure)
- [Diagnostic](/docs/cli-inspect)
