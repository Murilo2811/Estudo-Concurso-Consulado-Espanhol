/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Testes do helper de validação de entrada.
 * Rodar: npx tsx validation.test.ts
 */
import assert from "node:assert";
import { validateString, validateEnum, AREA_ID_MAX, SEARCH_MAX } from "./validation";

// --- validateString ---

// string válida passa
assert.strictEqual(validateString("visados", "areaId", AREA_ID_MAX), null);

// não-string é rejeitada
assert.ok(validateString(123, "areaId", AREA_ID_MAX) !== null, "número deve falhar");
assert.ok(validateString(null, "areaId", AREA_ID_MAX) !== null, "null deve falhar");
assert.ok(validateString(undefined, "areaId", AREA_ID_MAX) !== null, "undefined deve falhar");
assert.ok(validateString({}, "areaId", AREA_ID_MAX) !== null, "objeto deve falhar");

// string vazia (só espaços) é rejeitada
assert.ok(validateString("   ", "areaId", AREA_ID_MAX) !== null, "espaços devem falhar");

// string acima do limite é rejeitada
const longa = "a".repeat(SEARCH_MAX + 1);
assert.ok(validateString(longa, "query", SEARCH_MAX) !== null, "string longa deve falhar");

// string exatamente no limite passa
const noLimite = "a".repeat(SEARCH_MAX);
assert.strictEqual(validateString(noLimite, "query", SEARCH_MAX), null);

// --- validateEnum ---

// valor permitido passa
assert.strictEqual(validateEnum("pt", "language", ["pt", "es"]), null);
assert.strictEqual(validateEnum("es", "language", ["pt", "es"]), null);

// valor fora do conjunto é rejeitado
assert.ok(validateEnum("fr", "language", ["pt", "es"]) !== null, "fr deve falhar");
assert.ok(validateEnum("", "language", ["pt", "es"]) !== null, "vazio deve falhar");
assert.ok(validateEnum(null, "language", ["pt", "es"]) !== null, "null deve falhar");

// --- mensagens de erro têm o nome do campo ---
const err = validateString(42, "meuCampo", 100);
assert.ok(err?.message.includes("meuCampo"), "mensagem deve conter nome do campo");

console.log("OK: validação de entrada de endpoints");
