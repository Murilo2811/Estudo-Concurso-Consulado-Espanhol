/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Utilitários puros do servidor — sem dependências de Express ou efeitos colaterais.
 * Extraídos aqui para que possam ser importados em testes sem iniciar o servidor.
 */

/**
 * Recebe o objeto de resposta a ser enviado ao cliente e adiciona
 * os campos de degradação de forma não-destrutiva (preserva campos existentes).
 * Retorna o mesmo objeto com `degraded: true` e `source: "fallback"`.
 */
export function markFallback<T extends Record<string, unknown>>(
  payload: T,
  reason: string
): T & { degraded: true; source: "fallback" } {
  return { ...payload, degraded: true as const, source: "fallback" as const };
}
