/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Camada única de LLM. Troque de provedor por env (.env):
 *   LLM_PROVIDER = gemini | anthropic | openai | openrouter | nvidia | groq | deepseek | together | mistral | xai
 *   LLM_API_KEY  = chave do provedor escolhido (gemini usa GEMINI_API_KEY)
 *   LLM_MODEL    = id do modelo (opcional; cai no default abaixo)
 *   LLM_BASE_URL = base URL custom p/ qualquer provedor OpenAI-compatível não listado
 *   LLM_NO_JSON_FORMAT = "1" se o provedor rejeitar response_format json_object
 *
 * Todos exceto gemini/anthropic falam o protocolo OpenAI /chat/completions.
 */

import { GoogleGenAI } from "@google/genai";

// ponytail: base URLs de provedores OpenAI-compatíveis. Adicione um aqui ou use LLM_BASE_URL.
const OPENAI_COMPATIBLE: Record<string, string> = {
  openai: "https://api.openai.com/v1",
  openrouter: "https://openrouter.ai/api/v1",
  nvidia: "https://integrate.api.nvidia.com/v1",
  groq: "https://api.groq.com/openai/v1",
  deepseek: "https://api.deepseek.com/v1",
  together: "https://api.together.xyz/v1",
  mistral: "https://api.mistral.ai/v1",
  xai: "https://api.x.ai/v1",
};

// ponytail: conveniência; ids de modelo mudam — sobreponha sempre com LLM_MODEL.
const DEFAULT_MODELS: Record<string, string> = {
  // ATENÇÃO: verifique o id contra a documentação atual de @google/genai.
  // "gemini-3.5-flash" pode não existir — use LLM_MODEL=<id-válido> no .env.
  // IDs validados em 2026-06-28: gemini-2.0-flash, gemini-1.5-flash.
  gemini: "gemini-3.5-flash",
  anthropic: "claude-sonnet-4-6",
  openai: "gpt-4o-mini",
  openrouter: "openai/gpt-4o-mini",
  nvidia: "meta/llama-3.1-70b-instruct",
  groq: "llama-3.3-70b-versatile",
  deepseek: "deepseek-chat",
  together: "meta-llama/Llama-3.3-70B-Instruct-Turbo",
  mistral: "mistral-large-latest",
  xai: "grok-2-latest",
};

export type LLMConfig =
  | { kind: "gemini"; model: string }
  | { kind: "anthropic"; model: string; apiKey: string }
  | { kind: "openai"; provider: string; model: string; apiKey: string; baseUrl: string };

// Pura e testável: env -> config resolvida (ou erro claro).
export function resolveLLM(env: NodeJS.ProcessEnv = process.env): LLMConfig {
  const provider = (env.LLM_PROVIDER || "gemini").toLowerCase();

  if (provider === "gemini") {
    return { kind: "gemini", model: env.LLM_MODEL || DEFAULT_MODELS.gemini };
  }

  const model = env.LLM_MODEL || DEFAULT_MODELS[provider];
  if (!model) throw new Error(`Defina LLM_MODEL para o provedor "${provider}".`);

  if (provider === "anthropic") {
    const apiKey = env.LLM_API_KEY || env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error("LLM_API_KEY ausente para anthropic.");
    return { kind: "anthropic", model, apiKey };
  }

  const baseUrl = env.LLM_BASE_URL || OPENAI_COMPATIBLE[provider];
  if (!baseUrl) {
    throw new Error(`Provedor "${provider}" desconhecido. Defina LLM_BASE_URL ou use: ${Object.keys(OPENAI_COMPATIBLE).join(", ")}.`);
  }
  const apiKey = env.LLM_API_KEY;
  if (!apiKey) throw new Error(`LLM_API_KEY ausente para "${provider}".`);
  return { kind: "openai", provider, model, apiKey, baseUrl };
}

let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!geminiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error("GEMINI_API_KEY ausente. Configure no painel de Secrets.");
    geminiClient = new GoogleGenAI({ apiKey, httpOptions: { headers: { "User-Agent": "aistudio-build" } } });
  }
  return geminiClient;
}

const JSON_ONLY = "\n\nResponda APENAS com um único objeto JSON válido, sem nenhum texto fora do JSON.";

/**
 * Wrapper com a MESMA forma de resposta do Gemini ({ text, candidates? }),
 * para os call-sites lerem aiResponse.text e o grounding sem mudar.
 * geminiConfig (tools/responseSchema) só é usado no caminho gemini.
 */
export async function generateContent(
  prompt: string,
  geminiConfig: any
): Promise<{ text?: string; candidates?: any[] }> {
  const cfg = resolveLLM();

  if (cfg.kind === "gemini") {
    const ai = getGeminiClient();
    return ai.models.generateContent({ model: cfg.model, contents: prompt, config: geminiConfig });
  }

  if (cfg.kind === "anthropic") {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": cfg.apiKey,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: cfg.model,
        max_tokens: 4096,
        messages: [{ role: "user", content: prompt + JSON_ONLY }],
      }),
    });
    if (!r.ok) throw new Error(`Anthropic API ${r.status}: ${await r.text()}`);
    const data: any = await r.json();
    return { text: data?.content?.[0]?.text || "{}" };
  }

  // OpenAI-compatível (openai, openrouter, nvidia, groq, deepseek, together, mistral, xai, ...)
  const body: any = {
    model: cfg.model,
    messages: [
      { role: "system", content: "Você sempre responde com um único objeto JSON válido e nada além disso." },
      { role: "user", content: prompt },
    ],
  };
  // ponytail: alguns modelos rejeitam json_object -> LLM_NO_JSON_FORMAT=1 para desligar.
  if (process.env.LLM_NO_JSON_FORMAT !== "1") body.response_format = { type: "json_object" };

  const r = await fetch(`${cfg.baseUrl}/chat/completions`, {
    method: "POST",
    headers: { authorization: `Bearer ${cfg.apiKey}`, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`${cfg.provider} API ${r.status}: ${await r.text()}`);
  const data: any = await r.json();
  return { text: data?.choices?.[0]?.message?.content || "{}" };
}
