---
title: "MCP et documentation pour agents"
description: "Lister, inspecter, tester et servir des serveurs MCP, et générer llms.txt, AGENTS.md et les références machines."
section: cli
order: 46
since: "6.9"
---

Le CLI expose les serveurs MCP pour le développement et les agents locaux.

Depuis la 6.19, les commandes `inspect`, `test`, `serve` et `conformance`
acceptent un serveur optionnel : dans un terminal, le CLI propose les serveurs
déclarés et sélectionne automatiquement l'unique serveur disponible. `mcp test`
propose aussi l'outil, les arguments JSON requis et confirme les outils
destructifs.

## `mcp list`

```bash
bun raiton mcp list
bun raiton mcp list --json
```

Liste les serveurs, leurs outils, prompts et ressources.

## `mcp inspect`

```bash
bun raiton mcp inspect math
bun raiton mcp inspect math --json
bun raiton mcp inspect           # sélection guidée du serveur
```

Affiche les schémas d'entrée/sortie, les annotations de sûreté, les scopes et
l'état d'exposition (un outil destructif est masqué par défaut).

## `mcp test`

```bash
bun raiton mcp test math.add --args '{"a":2,"b":3}'
bun raiton mcp test add --args '{"a":2,"b":3}' --scopes payments:write
bun raiton mcp test             # sélection guidée du serveur et de l'outil
```

| Option | Rôle |
|---|---|
| `--args <json>` | Arguments de l'outil |
| `--scopes <scopes>` | Scopes séparés par des virgules |
| `--json` | Sortie machine |

La cible accepte `<server>.<tool>` ou `<tool>` quand le nom est unique. Sans
`--args`, si l'outil a des arguments requis, le CLI demande un objet JSON
valide. Un outil marqué destructif (`destructiveHint`) demande confirmation
avant l'appel ; en non interactif, aucune question n'est posée et l'appel est
soumis à la politique d'exposition du serveur.

## `mcp serve`

```bash
bun raiton mcp serve math --stdio
bun raiton mcp serve math --http --port 5711
bun raiton mcp serve math --http --port 5711 --token "$MCP_TOKEN"
```

Lance un serveur MCP autonome pour les clients qui démarrent le serveur comme
sous-processus ou sur un port dédié :

- `--stdio` — transport stdio (Claude Desktop, IDE, agents locaux) ;
- `--http` — transport **Streamable HTTP** autonome, avec `--port` et
  éventuellement `--token` ;
- sans option, le transport **stdio** est utilisé.

Dans un terminal, `mcp serve` sans `--stdio` ni `--http` demande le transport.
Le nom du serveur est optionnel et proposé s'il y en a plusieurs. `--json` est
refusé pour cette commande longue : elle ne peut pas émettre un document unique.

Le transport HTTP reste aussi disponible sur le chemin déclaré (`/mcp`) dans
l'application. Depuis **6.13**, `mcp serve` sert les deux transports sans
serveur séparé.

### Protocole HTTP

- `POST` accepte JSON-RPC 2.0, seul ou en lot ;
- la réponse porte `mcp-session-id` ;
- une notification seule renvoie `202 Accepted` sans corps ;
- une version de protocole inconnue renvoie `406` ;
- `GET` ouvre le flux SSE pour les notifications serveur (support de base).

## `mcp conformance`

```bash
bun raiton mcp conformance
bun raiton mcp conformance math --json
bun raiton mcp conformance       # sélection guidée du serveur
```

Exécute la même suite sur HTTP et stdio :

- `initialize`, `ping` ;
- `tools/list`, `tools/call` ;
- `prompts/list`, `prompts/get` ;
- `resources/list`, `resources/read` ;
- erreurs JSON-RPC et outil inconnu.

Utilisez-la dans le CI pour détecter une régression de protocole.

## `mcp debug`

```bash
bun raiton mcp debug --stdio
bun raiton mcp debug --http --port 5711 --token "$RAITON_DEBUG_TOKEN"
```

Sert le serveur MCP de debug, qui expose les routes, l'invocation, le journal,
l'explication de requêtes, le manifeste et le diagnostic. Les outils destructifs
comme `requests.replay` sont masqués par défaut, et les appels sont soumis aux
scopes `debug:read`, `debug:call`, `debug:replay` et `debug:admin`.

Voir [Debug runtime](/docs/debug#serveur-mcp-de-debug).

## `docs agents`

```bash
bun raiton docs agents
bun raiton docs agents --out docs
bun raiton docs agents --check
```

Génère :

- `llms.txt` — index court pour les agents ;
- `llms-full.txt` — documentation complète ;
- `AGENTS.md` — instructions pour les agents ;
- `CLAUDE.md` — variante Claude ;
- les schémas JSON et les références CLI.

`--check` échoue si la documentation générée est obsolète.

## Configuration

```ts
export default {
  mcp: {
    exposeDestructive: false,
    rateLimitPerMinute: 60,
  },
}
```

## En CI

```bash
bun raiton mcp conformance --json
bun raiton docs agents --check
```

## Voir aussi

- [MCP](/docs/mcp)
- [Guide MCP](/docs/mcp-guide)
- [Manifeste](/docs/manifest)
- [Debug runtime](/docs/debug)
