/**
 * Significant-figure counting and rounding for measured quantities.
 *
 * Standard textbook rule: every non-zero digit is significant; zeros
 * between non-zero digits are significant; leading zeros never are;
 * trailing zeros are significant only when the number carries a decimal
 * point. Scientific notation only counts the mantissa.
 */

export function countSignificantFigures(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) return 0;

  const sciMatch = trimmed.match(/^([+-]?\d*\.?\d+)[eE][+-]?\d+$/);
  const mantissa = sciMatch ? sciMatch[1] : trimmed;
  const cleaned = mantissa.replace(/^[+-]/, "");
  if (!/\d/.test(cleaned)) return 0;

  const hasDecimal = cleaned.includes(".");
  const digits = cleaned.replace(".", "");
  const firstSignificant = digits.search(/[1-9]/);

  if (firstSignificant === -1) return 1; // "0", "0.00", etc.

  const significantPart = digits.slice(firstSignificant);
  if (hasDecimal) return significantPart.length;

  const withoutTrailingZeros = significantPart.replace(/0+$/, "");
  return withoutTrailingZeros.length || 1;
}

/** The smallest sig-fig count among a set of raw measurement strings. */
export function minSignificantFigures(values: string[]): number {
  const counts = values.map(countSignificantFigures).filter((n) => n > 0);
  return counts.length === 0 ? 0 : Math.min(...counts);
}

export function roundToSignificantFigures(value: number, sigFigs: number): number {
  if (!Number.isFinite(value) || value === 0 || sigFigs <= 0) return value;
  const magnitude = Math.floor(Math.log10(Math.abs(value)));
  const factor = Math.pow(10, sigFigs - 1 - magnitude);
  return Math.round(value * factor) / factor;
}

export function formatSignificantFigures(value: number, sigFigs: number): string {
  if (!Number.isFinite(value)) return "—";
  if (sigFigs <= 0) return value.toString();
  const rounded = roundToSignificantFigures(value, sigFigs);
  if (rounded === 0) return (0).toFixed(Math.max(0, sigFigs - 1));
  const magnitude = Math.floor(Math.log10(Math.abs(rounded)));
  const decimals = Math.max(0, sigFigs - 1 - magnitude);
  return rounded.toFixed(decimals);
}
