/**
 * Uncertainty propagation for prepared solutions.
 *
 * Significant figures (see `significant-figures.ts`) describe how precisely a
 * number was *written down*. This module describes how precisely a solution
 * can actually be made, given the instruments used to make it — a different
 * and more useful question.
 *
 * For a quotient or product of independent quantities, relative uncertainties
 * combine in quadrature (root sum of squares):
 *
 *     (u_C/C)^2 = (u_a/a)^2 + (u_b/b)^2 + ...
 *
 * That is the only rule here; everything else is bookkeeping about which
 * instrument contributed which term.
 */

export type UncertaintySource = {
  /** Short label, e.g. "volumetric flask 500 mL". */
  label: string;
  /** Measured value in its own unit (mL, g, ...). */
  value: number;
  /** Absolute uncertainty in the same unit. */
  absolute: number;
  /** Contribution to the combined relative uncertainty. */
  relative: number;
};

export type UncertaintyBudget = {
  sources: UncertaintySource[];
  /** Combined relative uncertainty (dimensionless fraction). */
  combinedRelative: number;
  /** Combined absolute uncertainty, in the unit of the propagated quantity. */
  combinedAbsolute: number;
  /** The quantity the budget describes, e.g. the achieved concentration. */
  value: number;
  /**
   * Which source dominates the budget. Useful UI signal: it tells the user
   * which instrument to upgrade if the result is not good enough.
   */
  dominantSource: UncertaintySource | null;
};

/** Readability of common balances, in grams. */
export const BALANCE_READABILITY = {
  analytical: 0.0001,
  precision: 0.001,
  toploading: 0.01,
} as const;

export type BalanceKind = keyof typeof BALANCE_READABILITY;

/**
 * Uncertainty of a single weighing, in grams.
 *
 * A mass by difference is two readings (tare and gross), so the readability
 * contributes twice in quadrature: u = sqrt(2) * readability.
 */
export function weighingUncertainty(kind: BalanceKind): number {
  return Math.SQRT2 * BALANCE_READABILITY[kind];
}

/**
 * Smallest mass that can be weighed on `kind` while keeping the weighing's own
 * relative uncertainty at or below `maxRelative` (default 0.1%). Below this,
 * the balance — not the glassware — becomes the limiting instrument.
 */
export function minimumWeighableMass(kind: BalanceKind, maxRelative = 0.001): number {
  return weighingUncertainty(kind) / maxRelative;
}

/**
 * Combine independent absolute uncertainties on quantities that multiply or
 * divide into `value`.
 */
export function propagate(
  value: number,
  contributions: Array<{ label: string; value: number; absolute: number }>,
): UncertaintyBudget {
  const sources: UncertaintySource[] = contributions
    .filter((c) => Number.isFinite(c.value) && c.value !== 0 && Number.isFinite(c.absolute))
    .map((c) => ({
      label: c.label,
      value: c.value,
      absolute: Math.abs(c.absolute),
      relative: Math.abs(c.absolute / c.value),
    }));

  const combinedRelative = Math.sqrt(sources.reduce((sum, s) => sum + s.relative * s.relative, 0));

  const dominantSource =
    sources.length === 0
      ? null
      : sources.reduce((best, s) => (s.relative > best.relative ? s : best), sources[0]);

  return {
    sources,
    combinedRelative,
    combinedAbsolute: Math.abs(value) * combinedRelative,
    value,
    dominantSource,
  };
}

/**
 * Format a value with its uncertainty, rounding the uncertainty to one
 * significant figure and matching the value to that decimal place — the
 * standard metrological convention (0.1000 ± 0.0007, not 0.09998 ± 0.00071).
 */
export function formatWithUncertainty(value: number, absolute: number, unit?: string): string {
  const suffix = unit ? ` ${unit}` : "";

  if (!Number.isFinite(value)) return `—${suffix}`;
  if (!Number.isFinite(absolute) || absolute <= 0) {
    return `${value.toPrecision(4)}${suffix}`;
  }

  const roundedUncertainty = Number(absolute.toPrecision(1));
  const decimals = Math.max(0, -Math.floor(Math.log10(roundedUncertainty)));

  return `${value.toFixed(decimals)} ± ${roundedUncertainty.toFixed(decimals)}${suffix}`;
}

/** Relative uncertainty as a percentage string, e.g. "0.07%". */
export function formatRelative(relative: number): string {
  if (!Number.isFinite(relative)) return "—";
  const percent = relative * 100;
  if (percent === 0) return "0%";
  if (percent < 0.01) return `${percent.toExponential(1)}%`;
  return `${percent.toPrecision(2)}%`;
}
