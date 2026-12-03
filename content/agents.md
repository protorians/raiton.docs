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

`defineProvider(provider, { aliases })` enregistre le fournisseur et renvoie
l'instance inchangée. `useProvider(name?)` résout un fournisseur (le premier
enregistré par défaut) et `providers()` liste les fournisseurs disponibles.
`AiProviderRegistry` expose les mêmes opérations en statique : `register()`,
`get()`, `resolve()`, `list()`, `unregister()` et `clear()`.

### Contrat `AiProvider`

| Membre | Obligatoire | Rôle |
|---|---|---|
| `name` | oui | Identité unique du fournisseur |
| `chat(request, context?)` | oui | Génération de texte et appels d'outils |
| `embed?(request, context?)` | non | Embeddings d'un texte ou d'un tableau |
| `stream?(request, context?)` | non | Flux asynchrone de chunks |
| `models?()` | non | Catalogue des modèles supportés |
| `health?()` | non | État `ok`, `degraded` ou `down` |

Une requête `chat` porte `model`, `messages`, `tools`, `temperature`,
`maxTokens`, `stream` et `metadata`. Une réponse contient `model`, `message`,
`toolCalls`, `usage`, `finishReason` et éventuellement la réponse brute du
fournisseur. Les types complets (`AiChatRequest`, `AiChatResponse`,
`AiEmbeddingRequest`, `AiEmbeddingResponse`, `AiStreamChunk`, `AiModelInfo`,
`AiUsage`) sont exportés par `raiton/types`.

## Configuration

```ts
// raiton.config.ts
export default {
  ai: {
    enabled: true,
    provider: "openai",
    model: "gpt",
    providers: {
      openai: {
        type: "openai",
        apiKeyEnv: "OPENAI_API_KEY",
        baseUrl: "https://api.openai.com/v1",
        model: "gpt",
        options: { organization: "acme" },
      },
    },
    defaults: { temperature: 0.2, maxTokens: 2_000, timeoutMs: 30_000 },
    usage: { enabled: true, currency: "USD" },
  },
  agents: {
    enabled: true,
    maxSteps: 8,
    timeoutMs: 60_000,
    defaultProvider: "openai",
    defaultModel: "gpt",
    expose: { http: false, mcp: false },
  },
}
```

| Option | Défaut | Rôle |
|---|---|---|
| `ai.enabled` | `false` | Active la passerelle IA |
| `ai.provider` | — | Fournisseur par défaut |
| `ai.model` | — | Modèle par défaut |
| `ai.providers` | — | Configuration par fournisseur (`type`, `apiKeyEnv`, `baseUrl`, `model`, `options`) |
| `ai.defaults` | — | `temperature`, `maxTokens` et `timeoutMs` |
| `ai.usage.enabled` | `true` | Comptabilise tokens, coût et modèle |
| `ai.usage.currency` | — | Devise des coûts |
| `ai.store` | — | `AiUsageStore` personnalisé (objet runtime, pas JSON) |
| `agents.enabled` | `true` | Active le runtime d'agents |
| `agents.maxSteps` | `8` | Nombre maximal de tours d'outils |
| `agents.timeoutMs` | — | Budget de temps déclaré (non appliqué automatiquement par `AgentRuntime`) |
| `agents.defaultProvider` | — | Fournisseur par défaut des agents |
| `agents.defaultModel` | — | Modèle par défaut des agents |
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

`defineAgent(agent, { register })` et `defineTool(tool, { register })`
enregistrent par défaut dans le store global ; `register: false` garde la
définition locale. `defineGuardrail(guardrail)` valide et renvoie le guardrail.

Une définition d'agent accepte :

| Champ | Rôle |
|---|---|
| `name` | Identité unique |
| `description` | Description lisible |
| `instructions` | Message système ajouté au run |
| `model` / `provider` | Modèle et fournisseur préférés |
| `tools` | Noms ou définitions d'outils |
| `maxSteps` | Nombre maximal de tours |
| `memory` | `AgentMemory` dédiée |
| `guardrails` | Guardrails dédiés |
| `metadata` | Données libres transmises aux outils et traces |

### Runtime d'agent

```ts
const runtime = new AgentRuntime({
  provider: "openai",
  model: "gpt",
  maxSteps: 8,
  memory: new MemoryAgentMemory(),
  guardrails: [rateLimitGuardrail],
  usageStore: myUsageStore,
  onTrace: (event) => tracer(event),
})

const result = await runtime.run("support", "Where is order 42?", {
  metadata: { principal: user },
  signal: abortController.signal,
})
```

`run(agent, input, options)` accepte un nom enregistré ou une définition. Le
runtime charge la mémoire, ajoute les instructions système, exécute les
guardrails `before-run`, boucle sur `chat()` et les outils jusqu'à une réponse
finale, puis applique les guardrails `after-response` et enregistre l'usage. Le
résultat `AgentRunResult` contient `runId`, `agent`, `output`, `messages`,
`steps`, `usage`, `startedAt` et `finishedAt`.

`AgentRuntime` expose aussi `registry` (outils) et `usage` (store). Les traces
couvrent `run.start`, `step.start`, `provider.response`, `tool.start`,
`tool.end`, `run.end` et `run.error`.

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

| Décorateur | Options |
|---|---|
| `@Agent` | `name`, `description`, `instructions`, `model`, `provider`, `maxSteps`, `metadata` |
| `@AgentTool` | `name`, `description`, `inputSchema`, `outputSchema`, `scopes`, `destructive` |
| `@AgentGuardrail` | `name` |

Une classe `@Agent()` est un singleton injectable : ses méthodes peuvent
injecter des services, et ses outils s'exécutent avec `this`. Un outil ou un
guardrail déclaré deux fois lève une erreur au démarrage.

## Mémoire, guardrails et usage

- `AgentMemory` : chargement et sauvegarde de l'historique
  (`MemoryAgentMemory` est fourni pour les tests).
- `AgentGuardrail` : phases `before-run`, `before-tool` et `after-response`.
- `AiUsageStore` : tokens, coût et modèle par run et par agent.
- `AgentRegistry` : registre global ; `getAgent(name)` et `listAgents()` le
  lisent. `AgentTools` / `AgentToolRegistry` registrent les outils, et
  `MemoryAgentStore` fournit un store isolé pour les tests.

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

## Tests

```ts
import { createAgentHarness, createScriptedProvider } from "raiton/framework"

const provider = createScriptedProvider([
  {
    model: "test",
    message: { role: "assistant", content: "Done" },
    finishReason: "stop",
  },
])

const { runtime, store, tools, usage } = createAgentHarness(provider)
store.register({ name: "test", instructions: "Answer briefly." })
const result = await runtime.run("test", "Hello")
```

`ScriptedAiProvider` rejoue une file de réponses et fournit `chat`, `embed` et
`stream` déterministes. `createAgentHarness(provider)` isole le store, les outils
et le store d'usage du runtime global. `MemoryAiUsageStore` expose `record()`,
`total()`, `list()` et `clear()`.

## Erreurs stables

| Code | Cause |
|---|---|
| `AI_PROVIDER_INVALID` | Fournisseur sans nom ou sans `chat()` |
| `AI_PROVIDER_NOT_FOUND` | Fournisseur demandé introuvable |
| `AI_REQUEST_FAILED` | Échec d'un appel au fournisseur |
| `AGENT_NOT_FOUND` | Agent inconnu du store |
| `AGENT_PROVIDER_MISSING` | Aucun fournisseur résolu pour le run |
| `AGENT_TOOL_NOT_FOUND` | Outil déclaré ou appelé introuvable |
| `AGENT_GUARDRAIL_BLOCKED` | Guardrail refusant le run ou l'outil |
| `AGENT_MAX_STEPS` | Aucune réponse finale après `maxSteps` |
| `AGENT_RUN_FAILED` | Définition d'agent, d'outil ou de guardrail invalide |

## Voir aussi

- [Ports applicatifs](/docs/ports) et [Modules](/docs/modules)
- [MCP](/docs/mcp) et [MCP guide](/docs/mcp-guide)
- [Configuration](/docs/configuration#ia-et-agents)
- [Manifeste et introspection](/docs/manifest)
- [Vault](/docs/vault) — protéger les clés d'API
