---
title: "Agents and AI"
description: "Declare an AI provider, agents, tools, memory, guardrails and track model usage."
section: fonctionnalites
order: 46
since: "6.20"
---

Raiton provides the contracts and the runtime, not an LLM provider. A
`@raiton/ai` package implements `AiProvider`; applications then declare agents
and tools.

## Provider

```ts
import { defineProvider } from "raiton/framework"

export const provider = defineProvider({
  name: "openai",
  async chat(request) {
    // HTTP call, streaming, usage…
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

| Option | Default | Role |
|---|---|---|
| `ai.enabled` | `false` | Enable the AI gateway |
| `ai.provider` | — | Default provider |
| `ai.providers` | — | Per-provider configuration |
| `ai.usage.enabled` | `true` | Track tokens, cost and model |
| `agents.enabled` | `true` | Enable the agent runtime |
| `agents.maxSteps` | `8` | Maximum tool turns |
| `agents.expose.http` | `false` | Expose agents to the HTTP runtime |
| `agents.expose.mcp` | `false` | Expose agents to MCP clients |

## Programmatic agent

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

## Decorated agent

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

`*.agent.ts` files are discovered by the scan. Each tool can carry
`inputSchema`, `outputSchema`, `scopes` and `destructive`, connecting it to MCP
rules and audit.

## Memory, guardrails and usage

- `AgentMemory`: load and save history (`MemoryAgentMemory` ships for tests).
- `AgentGuardrail`: `before-run`, `before-tool` and `after-response` phases.
- `AiUsageStore`: tokens, cost and model per run and per agent.

```ts
const runtime = new AgentRuntime({
  provider: "openai",
  memory: new MemoryAgentMemory(),
  usageStore: myUsageStore,
  onTrace: (event) => tracer(event),
})
```

Guardrails can reject a run or a tool before execution and enrich the response
afterwards. A redacted trace is emitted for every step.

## CLI

```bash
bun raiton agent list --json
bun raiton agent inspect support
```

Agents, tools and guardrails are exposed in the manifest (`manifest.agents`),
so AI clients can discover them without reading the source code.

## See also

- [MCP](/docs/mcp) and [MCP guide](/docs/mcp-guide)
- [Configuration](/docs/configuration#ai-and-agents)
- [Manifest and introspection](/docs/manifest)
- [Vault](/docs/vault) — protect API keys
