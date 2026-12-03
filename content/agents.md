---
title: "Agents et IA"
description: "Déclarer un fournisseur IA, des agents, des outils, une mémoire, des guardrails et suivre l'usage des modèles."
section: fonctionnalites
order: 46
since: "6.20"
---

Raiton fournit les contrats et le runtime, pas un fournisseur LLM. Un package
`@raiton/ai` implémente `AiProvider` ; les applications déclarent ensuite des
agents et des outils.

## Fournisseur

```ts
import { defineProvider } from "raiton/framework"

export const provider = defineProvider({
  name: "openai",
  async chat(request) {
    // appel HTTP, streaming, usage…
    return {
      model: request.model ?? "gpt",
      message: { role: "assistant", content: "…" },
    }
  },
})
```

## Configuration

```ts
// raiton.config.ts
export default {
  ai: {
    enabled: true,
    provider: "openai",
    model: "gpt",
    providers: {
      openai: { type: "openai", apiKeyEnv: "OPENAI_API_KEY" },
    },
    defaults: { temperature: 0.2, maxTokens: 2_000, timeoutMs: 30_000 },
  },
  agents: {
    enabled: true,
    maxSteps: 8,
    defaultProvider: "openai",
  },
}
```

| Option | Défaut | Rôle |
|---|---|---|
| `ai.enabled` | `false` | Active la passerelle IA |
| `ai.provider` | — | Fournisseur par défaut |
| `ai.providers` | — | Configuration par fournisseur |
| `ai.usage.enabled` | `true` | Comptabilise tokens, coût et modèle |
| `agents.enabled` | `true` | Active le runtime d'agents |
| `agents.maxSteps` | `8` | Nombre maximal de tours d'outils |
| `agents.expose.http` | `false` | Expose les agents au runtime HTTP |
| `agents.expose.mcp` | `false` | Expose les agents aux clients MCP |

## Agent programmatique

```ts
import { defineAgent, defineTool, AgentRuntime } from "raiton/framework"

const lookup = defineTool({
  name: "lookup",
  description: "Look up a record",
  execute: (input) => ({ id: input.id }),
})

const assistant = defineAgent({
  name: "assistant",
  instructions: "Use tools when needed.",
  model: "gpt",
  tools: [lookup],
})

const runtime = new AgentRuntime({ provider: "openai" })
const result = await runtime.run(assistant, "Find record 42")
```

## Agent par décorateur

```ts
import { Agent, AgentTool, AgentGuardrail } from "raiton/framework"

@Agent({ name: "support", instructions: "Answer support questions." })
export class SupportAgent {
  @AgentTool({ name: "order", description: "Read an order" })
  order(input: { id: string }) {
    return this.orders.get(input.id)
  }

  @AgentGuardrail({ name: "allow" })
  allow() {
    return { allowed: true }
  }
}
```

Les fichiers `*.agent.ts` sont découverts par le scan. Chaque outil peut porter
`inputSchema`, `outputSchema`, `scopes` et `destructive`, ce qui permet de le
relier aux règles MCP et à l'audit.

## Mémoire, guardrails et usage

- `AgentMemory` : chargement et sauvegarde de l'historique
  (`MemoryAgentMemory` est fourni pour les tests).
- `AgentGuardrail` : phases `before-run`, `before-tool` et `after-response`.
- `AiUsageStore` : tokens, coût et modèle par run et par agent.

```ts
const runtime = new AgentRuntime({
  provider: "openai",
  memory: new MemoryAgentMemory(),
  usageStore: myUsageStore,
  onTrace: (event) => tracer(event),
})
```

Les guardrails peuvent refuser un run ou un outil avant son exécution, et
enrichir la réponse après coup. Une trace expurgée est émise pour chaque étape.

## CLI

```bash
bun raiton agent list --json
bun raiton agent inspect support
```

Les agents, outils et guardrails sont exposés dans le manifeste
(`manifest.agents`), ce qui permet aux clients IA de les découvrir sans lire le
code source.

## Voir aussi

- [MCP](/docs/mcp) et [MCP guide](/docs/mcp-guide)
- [Configuration](/docs/configuration#ia-et-agents)
- [Manifeste et introspection](/docs/manifest)
- [Vault](/docs/vault) — protéger les clés d'API
