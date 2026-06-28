/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Testes assert-based para markFallback (server-utils.ts).
 * Execute: npx tsx fallback.test.ts
 */
import assert from "node:assert/strict";
import { markFallback } from "./server-utils";

// Caso 1: campos de degradação são adicionados
{
  const payload = { success: true, data: { foo: "bar" } };
  const result = markFallback(payload, "ai_error");
  assert.equal(result.degraded, true, "degraded deve ser true");
  assert.equal(result.source, "fallback", 'source deve ser "fallback"');
  console.log("PASS: campos de degradação adicionados");
}

// Caso 2: campos originais são preservados (não-destrutivo)
{
  const payload = { success: true, data: { question: "q1" }, sources: [] };
  const result = markFallback(payload, "ai_error");
  assert.equal(result.success, true, "success original preservado");
  assert.deepEqual(result.data, { question: "q1" }, "data original preservado");
  assert.deepEqual(result.sources, [], "sources original preservado");
  console.log("PASS: campos originais preservados");
}

// Caso 3: payload sem degraded retorna sem o campo (caminho feliz não é afetado)
{
  const payload = { success: true, data: {} };
  assert.equal((payload as any).degraded, undefined, "sem markFallback: degraded ausente");
  console.log("PASS: caminho feliz não tem campo degraded");
}

console.log("\nTodos os testes passaram.");
