function formatIntegerWithThousands(integerPart: number): string {
  return String(integerPart).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function splitCents(amountCents: number): {
  isNegative: boolean;
  reais: number;
  cents: string;
} {
  if (!Number.isFinite(amountCents)) {
    return { isNegative: false, reais: 0, cents: "00" };
  }

  const normalized = Math.round(amountCents);
  const isNegative = normalized < 0;
  const absCents = Math.abs(normalized);
  const reais = Math.floor(absCents / 100);
  const cents = String(absCents % 100).padStart(2, "0");

  return { isNegative, reais, cents };
}

function toSafeCents(integerDigits: string, decimalDigits: string): number {
  const normalizedInteger = integerDigits === "" ? "0" : integerDigits;
  const normalizedDecimal = decimalDigits.padEnd(2, "0");

  if (!/^\d+$/.test(normalizedInteger) || !/^\d{2}$/.test(normalizedDecimal)) {
    return 0;
  }

  const combined = Number(`${normalizedInteger}${normalizedDecimal}`);
  if (!Number.isSafeInteger(combined)) {
    return 0;
  }

  return combined;
}

/**
 * Formata um valor inteiro em centavos para moeda BRL ("R$ 1.234,56")
 * sem usar divisão em ponto flutuante.
 */
export function formatCurrency(amountCents: number): string {
  const { isNegative, reais, cents } = splitCents(amountCents);
  const formattedReais = formatIntegerWithThousands(reais);
  const prefix = isNegative ? "-R$ " : "R$ ";
  return `${prefix}${formattedReais},${cents}`;
}

/**
 * Converte entradas monetárias textuais (ex.: "183,50", "R$ 1.250,90", "59.90", "100")
 * para centavos inteiros usando parsing puramente textual/inteiro.
 * Retorna 0 para strings vazias ou inválidas.
 */
export function parseCurrencyInputToCents(raw: string): number {
  const cleaned = raw.trim().replace(/^R\$\s*/i, "").trim();

  if (cleaned === "" || !/^[\d.,]+$/.test(cleaned)) {
    return 0;
  }

  const hasComma = cleaned.includes(",");
  const hasDot = cleaned.includes(".");

  if (hasComma && hasDot) {
    const lastComma = cleaned.lastIndexOf(",");
    const lastDot = cleaned.lastIndexOf(".");
    const decimalSep = lastComma > lastDot ? "," : ".";
    const thousandSep = decimalSep === "," ? "." : ",";

    const parts = cleaned.split(decimalSep);
    if (parts.length !== 2) {
      return 0;
    }

    const [rawInteger, rawDecimal] = parts;
    if (
      rawDecimal.length < 1 ||
      rawDecimal.length > 2 ||
      !/^\d+$/.test(rawDecimal)
    ) {
      return 0;
    }

    const thousandRegex =
      thousandSep === "." ? /^\d{1,3}(\.\d{3})+$/ : /^\d{1,3}(,\d{3})+$/;
    if (!thousandRegex.test(rawInteger)) {
      return 0;
    }

    return toSafeCents(rawInteger.replaceAll(thousandSep, ""), rawDecimal);
  }

  if (hasComma) {
    const parts = cleaned.split(",");
    if (parts.length === 2) {
      const [rawInteger, rawDecimal] = parts;
      if (
        rawDecimal.length < 1 ||
        rawDecimal.length > 2 ||
        !/^\d*$/.test(rawInteger) ||
        !/^\d+$/.test(rawDecimal)
      ) {
        return 0;
      }

      if (rawInteger === "" && rawDecimal === "") {
        return 0;
      }

      return toSafeCents(rawInteger, rawDecimal);
    }

    if (/^\d{1,3}(,\d{3})+$/.test(cleaned)) {
      return toSafeCents(cleaned.replaceAll(",", ""), "00");
    }

    return 0;
  }

  if (hasDot) {
    const parts = cleaned.split(".");
    if (parts.length === 2) {
      const [rawInteger, rawFraction] = parts;
      if (
        (rawFraction.length === 1 || rawFraction.length === 2) &&
        /^\d*$/.test(rawInteger) &&
        /^\d+$/.test(rawFraction)
      ) {
        return toSafeCents(rawInteger, rawFraction);
      }

      if (
        rawFraction.length === 3 &&
        /^[1-9]\d{0,2}$/.test(rawInteger) &&
        /^\d{3}$/.test(rawFraction)
      ) {
        return toSafeCents(`${rawInteger}${rawFraction}`, "00");
      }

      return 0;
    }

    if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
      return toSafeCents(cleaned.replaceAll(".", ""), "00");
    }

    return 0;
  }

  return toSafeCents(cleaned, "00");
}

/**
 * Formata centavos inteiros para preenchimento em campos de edição (ex.: 5990 -> "59,90").
 */
export function formatCentsToInput(amountCents: number): string {
  const { isNegative, reais, cents } = splitCents(amountCents);
  const sign = isNegative ? "-" : "";
  return `${sign}${reais},${cents}`;
}
