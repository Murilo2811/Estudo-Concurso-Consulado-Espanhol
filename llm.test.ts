/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Self-check do roteamento de provedor. Rodar: npx tsx llm.test.ts
 */
import assert from "node:assert";
import { resolveLLM } from "./llm";

// default -> gemini
assert.deepStrictEqual(resolveLLM({} as any), { kind: "gemini", model: "gemini-3.5-flash" });

// openrouter (OpenAI-compatível) com chave
assert.deepStrictEqual(
  resolveLLM({ LLM_PROVIDER: "openrouter", LLM_API_KEY: "k", LLM_MODEL: "x/y" } as any),
  { kind: "openai", provider: "openrouter", model: "x/y", apiKey: "k", baseUrl: "https://openrouter.ai/api/v1" }
);

// anthropic nativo
assert.deepStrictEqual(
  resolveLLM({ LLM_PROVIDER: "anthropic", LLM_API_KEY: "k", LLM_MODEL: "claude-x" } as any),
  { kind: "anthropic", model: "claude-x", apiKey: "k" }
);

// base URL custom para provedor desconhecido
assert.strictEqual(
  resolveLLM({ LLM_PROVIDER: "minha-llm", LLM_API_KEY: "k", LLM_MODEL: "m", LLM_BASE_URL: "https://x/v1" } as any).kind,
  "openai"
);

// erros claros
assert.throws(() => resolveLLM({ LLM_PROVIDER: "openai" } as any), /LLM_API_KEY ausente/);
assert.throws(() => resolveLLM({ LLM_PROVIDER: "desconhecido", LLM_API_KEY: "k", LLM_MODEL: "m" } as any), /desconhecido/);

console.log("OK: roteamento de provedor de LLM");
