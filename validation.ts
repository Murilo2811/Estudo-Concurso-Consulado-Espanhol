/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Helper centralizado de validação de entrada para os endpoints da API.
 */

export interface FieldError {
  field: string;
  message: string;
}

export const AREA_ID_MAX = 100;   // slugs de área são curtos
export const SEARCH_MAX  = 500;   // searchTerms e query controlados pelo usuário
export const LANGUAGE_MAX = 5;    // "pt" ou "es"

/**
 * Valida que o valor é uma string não-vazia dentro do limite de comprimento.
 * Retorna FieldError ou null.
 */
export function validateString(
  value: unknown,
  field: string,
  maxLength: number
): FieldError | null {
  if (typeof value !== "string") {
    return { field, message: `${field} deve ser uma string.` };
  }
  if (value.trim().length === 0) {
    return { field, message: `${field} não pode ser vazio.` };
  }
  if (value.length > maxLength) {
    return { field, message: `${field} excede o limite de ${maxLength} caracteres.` };
  }
  return null;
}

/**
 * Valida que o valor é um dos literais permitidos.
 * Retorna FieldError ou null.
 */
export function validateEnum(
  value: unknown,
  field: string,
  allowed: readonly string[]
): FieldError | null {
  if (typeof value !== "string" || !allowed.includes(value)) {
    return {
      field,
      message: `${field} deve ser um de: ${allowed.join(", ")}.`,
    };
  }
  return null;
}
