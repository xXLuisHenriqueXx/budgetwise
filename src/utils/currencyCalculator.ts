import { ValidationError } from "@/services/errors";
import { parseCurrencyInputToCents } from "@/utils/currency";

const VALID_OPERAND_REGEX = /^(?:R\$\s*)?[\d.,]+$/i;

/**
 * Avalia expressões simples de soma e subtração monetária em pt-BR
 * (ex.: "18,50 + 12,00" -> 3050, "100,00 - 15,50" -> 8450)
 * operando exclusivamente em centavos inteiros, sem ponto flutuante.
 */
export function evaluateCurrencyExpressionToCents(expression: string): number {
  const trimmed = expression.trim();
  if (trimmed.length === 0) {
    throw new ValidationError({
      amountCents: "Informe uma expressão numérica válida.",
    });
  }

  if (/^[+-]/.test(trimmed) || /[+-]$/.test(trimmed)) {
    throw new ValidationError({
      amountCents: "Expressão incompleta. Informe um valor antes e depois do operador.",
    });
  }

  if (/[+-]\s*[+-]/.test(trimmed)) {
    throw new ValidationError({
      amountCents: "Expressão inválida com operadores consecutivos.",
    });
  }

  const tokens = trimmed.split(/\s*([+-])\s*/);
  if (tokens.length === 0 || tokens.length % 2 === 0) {
    throw new ValidationError({
      amountCents: "Expressão monetária inválida.",
    });
  }

  let runningTotalCents = 0;
  let currentOperator: "+" | "-" = "+";

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i].trim();

    if (i % 2 === 1) {
      if (token !== "+" && token !== "-") {
        throw new ValidationError({
          amountCents: "Use apenas os operadores + e - na calculadora.",
        });
      }
      currentOperator = token;
      continue;
    }

    if (!VALID_OPERAND_REGEX.test(token)) {
      throw new ValidationError({
        amountCents: `Valor inválido na expressão: "${token}".`,
      });
    }

    const operandCents = parseCurrencyInputToCents(token);
    if (operandCents <= 0 && !/^(?:R\$\s*)?0+(?:[.,]0{1,2})?$/i.test(token)) {
      throw new ValidationError({
        amountCents: `Valor monetário inválido: "${token}".`,
      });
    }

    runningTotalCents =
      currentOperator === "+"
        ? runningTotalCents + operandCents
        : runningTotalCents - operandCents;

    if (!Number.isSafeInteger(runningTotalCents)) {
      throw new ValidationError({
        amountCents: "O resultado excede o limite suportado.",
      });
    }
  }

  if (runningTotalCents <= 0) {
    throw new ValidationError({
      amountCents: "O resultado do cálculo deve ser maior que zero.",
    });
  }

  return runningTotalCents;
}

/**
 * Divide um valor inteiro em centavos por 2 (atalho ÷2), arredondando para inteiro.
 */
export function divideCentsByTwo(amountCents: number): number {
  if (!Number.isInteger(amountCents) || amountCents <= 0) {
    throw new ValidationError({
      amountCents: "Informe um valor maior que zero antes de dividir por 2.",
    });
  }

  return Math.round(amountCents / 2);
}
