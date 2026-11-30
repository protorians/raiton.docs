---
title: "Custom commands"
description: "Extend the project CLI with versioned commands in .raiton/cli and extensions provided by npm packages."
section: cli
order: 48
since: "6.14"
---

The Raiton CLI can be extended without leaving the project. Custom commands live
in `.raiton/cli/commands` and load after framework commands. npm packages can
also provide commands, provided they are declared explicitly.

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
`.raiton/cli/commands/<name>.command.ts`.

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
`main.cli.ts` are loaded.

```ts
// main.cli.ts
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

Each package must expose a CLI entry. Raiton resolves, in this order:

1. the explicit entry provided in `main.cli.ts`;
2. `package.json#raiton.cli`;
3. the `"./cli"` export of the `package.json`;
4. `main.cli.ts` at the package root.

The package entry exports its commands and may customize the CLI:

```ts
// node_modules/@acme/admin-cli/main.cli.ts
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
package name.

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
