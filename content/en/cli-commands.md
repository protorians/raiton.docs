---
title: "Custom commands"
description: "Extend the project CLI with versioned commands in .raiton/cli and extensions provided by npm packages."
section: cli
order: 48
since: "6.15"
---

The Raiton CLI can be extended without leaving the project. Custom commands live
in `.raiton/cli/commands` and load after framework commands. npm packages can
also provide commands, provided they are declared explicitly.

:::note
Since 6.16, the CLI package manifest is **`main.console.ts`** (formerly
`main.cli.ts`). The two names are not loaded together: rename the file and
update your references.
:::

## Project command

Create `.raiton/cli/commands/seed.command.ts` exporting a class that extends
`RaitonCommand` as its default export:

```ts
import { RaitonCommand } from "raiton/core"

export default class SeedCommand extends RaitonCommand {
  public readonly name = "seed"
  public readonly description = "Seed the database"

  public register(): void {
    this.cli
      .command(this.name)
      .description(this.description)
      .option("--reset", "Reset before seeding")
      .action((options: { reset?: boolean }) => this.run(options))
  }

  private async run(options: { reset?: boolean }): Promise<void> {
    if (options.reset) await this.database.reset()
    await this.database.seed()
    console.log("Seeding done")
  }
}
```

The command is then available like built-in commands:

```bash
bun raiton seed
bun raiton seed --reset
```

A skeleton can be generated:

```bash
bun raiton generate command seed
```

The generator accepts kebab-case names and creates
`.raiton/cli/commands/<name>.command.ts`. `raiton g command seed` also works.

The historical object format is still accepted for commands without class
logic:

```ts
// .raiton/cli/commands/seed.command.ts
export default {
  name: "seed",
  description: "Seed the database",
  async run() {
    console.log("Seeding...")
  },
}
```

## Version the commands

The `.raiton/cli` directory and its content **must be versioned**. The rest of
`.raiton` contains build output and must stay ignored.

The `.gitignore` generated for new projects contains:

```gitignore
node_modules
.raiton/*
!.raiton/cli/
build
.env
```

If your `.gitignore` still has a blanket `.raiton` line, replace it with these
two lines. `raiton doctor` reports this case as `CLI_NOT_VERSIONED` and
`raiton doctor --fix` repairs the file automatically.

## Package-provided extensions

A project can load commands and customizations exposed by packages installed in
`node_modules`. The list is **explicit**: only packages declared in
`main.console.ts` are loaded.

```ts
// main.console.ts
import { defineCli } from "raiton/core"

export default defineCli({
  packages: ["@acme/admin-cli", "@acme/billing-cli"],
})
```

Accepted shapes:

```ts
export default defineCli({
  packages: {
    "@acme/admin-cli": { entry: "./cli/admin.ts" },
    "@acme/billing-cli": true,
  },
})
```

A `{ name, entry }` array is also accepted. Discovery stays limited to the
listed packages.

Each package must expose a CLI entry. Raiton resolves, in this order:

1. the explicit entry provided in `main.console.ts`;
2. `package.json#raiton.cli`;
3. the `"./cli"` export of the `package.json`;
4. `main.console.ts` (or `.mts`, `.js`, etc.) at the package root.

The entry may export an array of commands, a
`defineCli({ commands, setup, register })` object, a `RaitonCommand` class or a
`(cli, context) => void` function.

The package entry exports its commands and may customize the CLI:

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

`commands` accepts `RaitonCommand` classes or `{ name, description, run }`
definitions. `setup(context)` and `register(cli, context)` add global options,
commands or hooks. The context contains `cli`, `workdir`, `appdir` and the
package name. On Node.js, TypeScript entries are compiled on the fly with
esbuild, like `.raiton/cli/commands`.

## Resolution and conflicts

- Framework commands are registered first, then project commands, then package
  commands.
- Avoid reusing a built-in command name: the CLI does not deduplicate names.
- A `.command.ts`, `.command.mts`, `.command.cts`, `.command.js`,
  `.command.mjs` or `.command.cjs` file is accepted.
- CLI package dependencies stay explicit: no recursive `node_modules` scan.

## Debug loading

```bash
bun raiton --help
bun raiton doctor
bun raiton doctor --fix
```

`--help` lists loaded commands. `doctor` checks the `.gitignore`, declared
packages and missing CLI entries.

## See also

- [CLI](/docs/cli)
- [`raiton generate`](/docs/cli-generate)
- [Project structure](/docs/project-structure)
- [Diagnostics](/docs/cli-inspect)
