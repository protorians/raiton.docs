---
title: "Développer, builder, démarrer"
description: "Utiliser dev, build et start, comprendre le HMR, les artefacts rechargés et le comportement de production."
section: cli
order: 43
since: "6.0"
---

Le cycle local repose sur trois commandes : `dev`, `build` et `start`. Les trois
acceptent `--json` pour émettre des événements de cycle de vie NDJSON sur
`stdout`.

## `dev`

```bash
bun raiton dev
```

- démarre le serveur ;
- active le HMR ;
- observe le dossier source de façon récursive ;
- recharge les contrôleurs, services, middlewares, hooks, sockets, MCP, jobs,
  plugins, resolvers, processors et handlers CQRS ;
- affiche les URL locale et LAN.

```text
[HMR] activated
[INFO] Local access: http://localhost:5711/api
[INFO] LAN access: http://192.168.1.42:5711/api
```

Les artifacts rechargés sont déterminés par leur suffixe. Un fichier sans
suffixe connu n'est pas rechargé à chaud, sauf s'il est déclaré dans un
[artifact bridge](/docs/artifact-bridge) : le bridge et ses entrées sont alors
surveillés (Bun et Deno) ou repris au redémarrage contrôlé (Node.js).

## `build`

```bash
bun raiton build
bun raiton build --develop   # inclut les stacks de debug
bun raiton build --bootstrap # démarre sans compiler
```

`build` vérifie les types puis compile le bootstrapper avec esbuild vers
`.raiton/server/main.mjs`. Sur Node.js, `start` utilise ce fichier compilé ; sur
Bun et Deno, le bootstrapper TypeScript reste exécuté directement.

Si un [artifact bridge](/docs/artifact-bridge) est présent, `build` le compile
aussi dans `.raiton/server/artifacts.bridge.mjs` sous Node.js.

Le typecheck du build **signale** les erreurs sans toujours bloquer. Pour une
garantie stricte, lancez `tsc --noEmit` dans votre CI.

## `start`

```bash
bun raiton start
bun raiton start --worker   # runtime événementiel sans HTTP
bun raiton start --events   # alias de --worker
```

- aucun HMR ;
- performances optimales ;
- utilise le build précédent ;
- compile les artefacts manquants et démarre le scheduler après l'écoute ;
- démarre l'observabilité configurée.

En mode worker, aucun serveur HTTP n'est ouvert : le runtime événementiel se
déclare ready, draine les handlers en vol sur `SIGINT`/`SIGTERM` puis s'arrête.
Voir [Runtime événementiel](/docs/events).

Sur Node.js :

```bash
node build/bin/index.mjs start
# ou
node .raiton/server/main.mjs
```

## Événements de cycle de vie

Avec `--json`, `dev`, `build` et `start` réservent `stdout` aux documents NDJSON
et redirigent les logs vers `stderr` :

```bash
bun raiton dev --json
bun raiton build --json
bun raiton start --json
```

| Événement | Commande | Contenu |
|---|---|---|
| `starting` | `build`, `start` | mode, bootstrap |
| `spawned` | `dev` | pid du processus enfant |
| `ready` | `dev`, `build --develop`, `start` | URL ou mode worker |
| `built` | `build` | sortie et bootstrapper |
| `child-exit` | `dev` | code et signal de sortie |

Les erreurs restent structurées avec un `code`, un `hint` et un `docsUrl`, et
les codes de sortie sont stables.

## Scripts npm

```json
{
  "scripts": {
    "dev": "bun raiton dev",
    "build": "bun raiton build",
    "start": "bun raiton start",
    "test": "bun test"
  }
}
```

## Mode développement vs production

| Aspect | `dev` | `start` |
|---|---|---|
| HMR | Oui | Non |
| Stacks d'erreur | Oui | Non |
| Page `/__dev` | Oui | Non |
| Validation de sortie | Oui (`auto`) | Non |
| Scheduler | Oui | Oui |
| Runtime événementiel | Oui | Oui (ou worker) |
| Observabilité | Selon config | Selon config |

## HMR en détail

Le watcher observe `rootDir` et dispatch un signal `hmr:artifact` pour chaque
fichier modifié. Le framework :

1. réimporte le module ;
2. met à jour le constructeur dans le conteneur ;
3. recompile les routes ou jobs concernés ;
4. conserve les autres instances.

Les middlewares et hooks sont remplacés proprement ; les contrôleurs modifiés
sont recompilés sans redémarrer le processus. Les fichiers `*.plugin.ts` passent
par le canal `hmr:plugin` : le conteneur est mis à jour puis les nouveaux
plugins sont montés. Les processors de file redémarrent leur worker et les
handlers CQRS sont réenregistrés atomiquement ; un second handler pour le même
contrat est refusé.

## Dépannage

| Problème | Solution |
|---|---|
| HMR ne recharge rien | Vérifiez le suffixe du fichier |
| Port occupé | Changez `port` ou tuez le processus |
| `start` échoue après un changement | Relancez `build` |
| Build Node incomplet | Vérifiez `.raiton/server/main.mjs` |

## Voir aussi

- [CLI : inspecter](/docs/cli-inspect)
- [Runtimes](/docs/runtimes)
- [Déploiement](/docs/deployment)
