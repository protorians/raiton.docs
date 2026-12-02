---
title: "12 · MCP"
description: "Serveur Model Context Protocol en Streamable HTTP : outils, prompts, ressources, scopes, masquage destructif et audit."
section: exemples
order: 22
since: "6.19"
---

Serveur **Model Context Protocol** en Streamable HTTP : outils, prompts,
ressources, scopes, masquage des outils destructifs et audit.

:::note{title="Exemple source"}
[`12-mcp`](https://github.com/protorians/raiton-examples/tree/main/examples/12-mcp)
· port **5722** · préfixe `/api`
:::

## Lancer

```bash
bun run dev:mcp
```

Endpoint MCP : `POST http://localhost:5722/api/mcp` (et `GET` pour le handshake
de session). Le fichier `source/mcp/catalog.mcp.ts` est un artifact `*.mcp.ts` :
le scanner l'enregistre et ajoute automatiquement les routes POST/GET.

## Éléments exposés

| Type | Nom | Détail |
| --- | --- | --- |
| Tool | `search_products` | Recherche par nom/id, annotations `readOnlyHint` |
| Tool | `get_product` | Détail d'un produit |
| Tool | `add_stock` | Scope `catalog:write`, `idempotentHint` |
| Tool | `delete_product` | **Destructif**, masqué par défaut |
| Prompt | `product-brief` | Brief produit pour un agent |
| Ressource | `catalog://summary` | Produits, unités et valeur du stock |
| Template | `product://{id}` | Lecture d'un produit par identifiant |

## Serveur MCP

```ts
@McpServer({
  name: "catalog",
  version: "1.0.0",
  path: "/mcp",
  description: "Catalogue produits de démonstration",
})
export class CatalogMcpServer {
  constructor(@Inject(CatalogService) private readonly catalog: CatalogService) {}

  @McpTool({
    name: "search_products",
    description: "Recherche des produits par nom ou identifiant",
    annotations: { readOnlyHint: true },
  })
  searchProducts(
    @McpArg({ name: "query", metatype: String, required: true }) query: string,
    @McpArg({ name: "limit", metatype: Number }) limit?: number,
  ) {
    const items = this.catalog.search(query, limit ?? 5)
    return { items, count: items.length }
  }

  @McpTool({ name: "add_stock", scopes: ["catalog:write"] })
  addStock(
    @McpArg({ name: "id", metatype: String, required: true }) id: string,
    @McpArg({ name: "amount", metatype: Number, required: true }) amount: number,
  ) {
    return this.catalog.addStock(id, amount)
  }
}
```

## Protocole

Le endpoint parle JSON-RPC 2.0 :

```bash
# Initialisation
curl -s http://localhost:5722/api/mcp \
  -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05"}}'

# Liste des outils
curl -s http://localhost:5722/api/mcp \
  -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/list"}'

# Appel d'un outil protégé par scope
curl -s http://localhost:5722/api/mcp \
  -H 'content-type: application/json' \
  -H 'x-mcp-scopes: catalog:write' \
  -H 'x-mcp-actor: demo-agent' \
  -d '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"add_stock","arguments":{"id":"p-keyboard","amount":3}}}'
```

Un appel réussi renvoie `content` (texte JSON) et `structuredContent` (objet
exploitable par l'agent). Une erreur métier ou de validation renvoie
`isError: true` avec un code stable (`MCP_INVALID_ARGUMENTS`, `MCP_FORBIDDEN`,
`MCP_RATE_LIMITED`, `MCP_OUTPUT_VALIDATION_ERROR`).

## Points clés

- `@McpServer`, `@McpTool`, `@McpPrompt`, `@McpResource`,
  `@McpResourceTemplate` et `@McpArg` déclarent le serveur et ses éléments.
- **Default-deny destructif** : `delete_product` porte
  `annotations.destructiveHint: true`. Il n'apparaît pas dans `tools/list` et
  `tools/call` renvoie `Tool not found` tant que `mcp.exposeDestructive` n'est
  pas activé.
- **Scopes** : `add_stock` exige `catalog:write`, lu depuis `x-mcp-scopes`
  (HTTP) ou le contexte stdio. Sans scope, l'appel renvoie `MCP_FORBIDDEN`.
- **Validation** : `@McpArg` construit le schéma JSON des arguments ; les
  arguments requis sont refusés avant l'exécution.
- **Rate limit** : `mcp.rateLimitPerMinute` borne les appels par outil.
- **Audit** : chaque appel produit une entrée `[mcp:audit]` sur stderr, sans
  exposer les secrets.

## CLI

```bash
bun raiton mcp list
bun raiton mcp inspect catalog
bun raiton mcp test catalog.search_products --args '{"query":"clavier"}'
bun raiton mcp serve catalog --stdio
bun raiton mcp serve catalog --http --port 5722 --token demo
bun raiton mcp conformance catalog --json
```

## Tests

```bash
bun run test
```

Les tests montent `mcpPlugin({path: "/mcp", enableGet: true})` sur une
`Application` en mémoire et couvrent l'initialisation, `tools/list` avec
masquage du destructif, les appels, scopes, prompts, ressources, templates et
le handshake `GET`.

## Voir aussi

- [MCP (Model Context Protocol)](/docs/mcp)
- [Construire un serveur MCP](/docs/mcp-guide)
- [MCP et documentation pour agents](/docs/cli-mcp)
