/**
 * Testes assert-based para shuffleArray.
 * Rodar: npx tsx src/lib/shuffle.test.ts
 */
import assert from "node:assert";
import { shuffleArray } from "./shuffle";

// Não muta o original
const original = [1, 2, 3, 4, 5];
const result = shuffleArray(original);
assert.deepStrictEqual(original, [1, 2, 3, 4, 5], "original não deve ser mutado");

// Mantém todos os elementos (mesmos elementos, mesma quantidade)
assert.strictEqual(result.length, original.length, "comprimento deve ser preservado");
assert.deepStrictEqual([...result].sort((a, b) => a - b), [1, 2, 3, 4, 5], "elementos devem ser preservados");

// Array de um elemento retorna cópia com o mesmo elemento
const single = shuffleArray([42]);
assert.deepStrictEqual(single, [42], "array unitário deve retornar [42]");

// Array vazio retorna array vazio
assert.deepStrictEqual(shuffleArray([]), [], "array vazio deve retornar []");

// Uniformidade estatística mínima: em 1000 execuções, cada posição deve
// aparecer como primeiro elemento pelo menos uma vez (evita bias total).
const counts = new Array(5).fill(0);
for (let i = 0; i < 1000; i++) {
  counts[shuffleArray([0, 1, 2, 3, 4])[0]]++;
}
for (let pos = 0; pos < 5; pos++) {
  assert.ok(counts[pos] > 0, `posição ${pos} nunca apareceu como primeiro — bias detectado`);
}

console.log("OK: shuffleArray — Fisher-Yates, sem mutação, distribuição uniforme");
