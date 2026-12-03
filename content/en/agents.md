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

`defineProvider(provider, { aliases })` registers the provider and returns it
unchanged. `useProvider(name?)` resolves a provider (the first registered one by
default) and `providers()` lists the available providers. `AiProviderRegistry`
exposes the same operations statically: `register()`, `get()`, `resolve()`,
`list()`, `unregister()` and `clear()`.

### `AiProvider` contract

| Member | Required | Role |
|---|---|---|
| `name` | yes | Unique provider identity |
| `chat(request, context?)` | yes | Text generation and tool calls |
| `embed?(request, context?)` | no | Embeddings for a string or array |
| `stream?(request, context?)` | no | Async iterable of chunks |
| `models?()` | no | Supported model catalog |
| `health?()` | no | `ok`, `degraded` or `down` state |

A `chat` request carries `model`, `messages`, `tools`, `temperature`,
`maxTokens`, `stream` and `metadata`. A response contains `model`, `message`,
`toolCalls`, `usage`, `finishReason` and optionally the raw provider response.
The full types (`AiChatRequest`, `AiChatResponse`, `AiEmbeddingRequest`,
`AiEmbeddingResponse`, `AiStreamChunk`, `AiModelInfo`, `AiUsage`) are exported by
`raiton/types`.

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

| Option | Default | Role |
|---|---|---|
| `ai.enabled` | `false` | Enable the AI gateway |
| `ai.provider` | — | Default provider |
| `ai.model` | — | Default model |
| `ai.providers` | — | Per-provider configuration (`type`, `apiKeyEnv`, `baseUrl`, `model`, `options`) |
| `ai.defaults` | — | `temperature`, `maxTokens` and `timeoutMs` |
| `ai.usage.enabled` | `true` | Track tokens, cost and model |
| `ai.usage.currency` | — | Cost currency |
| `ai.store` | — | Custom `AiUsageStore` (runtime object, not JSON) |
| `agents.enabled` | `true` | Enable the agent runtime |
| `agents.maxSteps` | `8` | Maximum tool turns |
| `agents.timeoutMs` | — | Declared time budget (not enforced automatically by `AgentRuntime`) |
| `agents.defaultProvider` | — | Default agent provider |
| `agents.defaultModel` | — | Default agent model |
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

`defineAgent(agent, { register })` and `defineTool(tool, { register })` register
in the global store by default; `register: false` keeps the definition local.
`defineGuardrail(guardrail)` validates and returns the guardrail.

An agent definition accepts:

| Field | Role |
|---|---|
| `name` | Unique identity |
| `description` | Human-readable description |
| `instructions` | System message added to the run |
| `model` / `provider` | Preferred model and provider |
| `tools` | Tool names or definitions |
| `maxSteps` | Maximum turns |
| `memory` | Dedicated `AgentMemory` |
| `guardrails` | Dedicated guardrails |
| `metadata` | Free-form data passed to tools and traces |

### Agent runtime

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

`run(agent, input, options)` accepts a registered name or a definition. The
runtime loads memory, adds system instructions, runs `before-run` guardrails,
loops over `chat()` and tools until a final answer, then runs `after-response`
guardrails and records usage. The `AgentRunResult` contains `runId`, `agent`,
`output`, `messages`, `steps`, `usage`, `startedAt` and `finishedAt`.

`AgentRuntime` also exposes `registry` (tools) and `usage` (store). Traces cover
`run.start`, `step.start`, `provider.response`, `tool.start`, `tool.end`,
`run.end` and `run.error`.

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

| Decorator | Options |
|---|---|
| `@Agent` | `name`, `description`, `instructions`, `model`, `provider`, `maxSteps`, `metadata` |
| `@AgentTool` | `name`, `description`, `inputSchema`, `outputSchema`, `scopes`, `destructive` |
| `@AgentGuardrail` | `name` |

An `@Agent()` class is an injectable singleton: its methods can inject services,
and its tools run with `this`. Declaring a tool or guardrail twice fails at
startup.

## Memory, guardrails and usage

- `AgentMemory`: load and save history (`MemoryAgentMemory` ships for tests).
- `AgentGuardrail`: `before-run`, `before-tool` and `after-response` phases.
- `AiUsageStore`: tokens, cost and model per run and per agent.
- `AgentRegistry`: global registry; `getAgent(name)` and `listAgents()` read it.
  `AgentTools` / `AgentToolRegistry` register tools, and `MemoryAgentStore`
  provides an isolated store for tests.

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

`ScriptedAiProvider` replays a queue of responses and provides deterministic
`chat`, `embed` and `stream`. `createAgentHarness(provider)` isolates the store,
tools and usage store from the global runtime. `MemoryAiUsageStore` exposes
`record()`, `total()`, `list()` and `clear()`.

## Stable errors

| Code | Cause |
|---|---|
| `AI_PROVIDER_INVALID` | Provider without a name or `chat()` |
| `AI_PROVIDER_NOT_FOUND` | Requested provider not found |
| `AI_REQUEST_FAILED` | Provider call failure |
| `AGENT_NOT_FOUND` | Agent absent from the store |
| `AGENT_PROVIDER_MISSING` | No provider resolved for the run |
| `AGENT_TOOL_NOT_FOUND` | Declared or called tool not found |
| `AGENT_GUARDRAIL_BLOCKED` | Guardrail rejected the run or tool |
| `AGENT_MAX_STEPS` | No final answer after `maxSteps` |
| `AGENT_RUN_FAILED` | Invalid agent, tool or guardrail definition |

## See also

- [Application ports](/docs/ports) and [Modules](/docs/modules)
- [MCP](/docs/mcp) and [MCP guide](/docs/mcp-guide)
- [Configuration](/docs/configuration#ai-and-agents)
- [Manifest and introspection](/docs/manifest)
- [Vault](/docs/vault) — protect API keys
