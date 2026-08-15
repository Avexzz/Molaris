/**
 * Glassware catalogue with real Class A tolerances.
 *
 * A recipe that says "measure 4.15 mL" is useless without saying what to
 * measure it *with* — and the choice of vessel is what determines how good
 * the final concentration can possibly be. These tolerances (ASTM E288 for
 * volumetric flasks, ASTM E969 for transfer pipettes, ASTM E287 for burettes)
 * feed directly into the uncertainty engine.
 *
 * Volumes are millilitres throughout.
 */

export type GlasswareKind =
  "volumetric-flask" | "volumetric-pipette" | "burette" | "graduated-cylinder" | "micropipette";

export type GlasswareClass = "A" | "adjustable";

export type GlasswareItem = {
  id: string;
  kind: GlasswareKind;
  /** Nominal capacity in mL. */
  capacity: number;
  /**
   * Tolerance at nominal capacity, in mL for fixed glassware and as a
   * fraction (0.008 = 0.8%) for adjustable devices — see `relative`.
   */
  tolerance: number;
  /** When true, `tolerance` is a fraction of the volume actually set. */
  relative?: boolean;
  /** Smallest volume the device can deliver, for adjustable devices. */
  minVolume?: number;
  class: GlasswareClass;
};

/** ASTM E288 Class A volumetric flasks. */
export const VOLUMETRIC_FLASKS: GlasswareItem[] = [
  { id: "flask-10", kind: "volumetric-flask", capacity: 10, tolerance: 0.02, class: "A" },
  { id: "flask-25", kind: "volumetric-flask", capacity: 25, tolerance: 0.03, class: "A" },
  { id: "flask-50", kind: "volumetric-flask", capacity: 50, tolerance: 0.05, class: "A" },
  { id: "flask-100", kind: "volumetric-flask", capacity: 100, tolerance: 0.08, class: "A" },
  { id: "flask-200", kind: "volumetric-flask", capacity: 200, tolerance: 0.1, class: "A" },
  { id: "flask-250", kind: "volumetric-flask", capacity: 250, tolerance: 0.12, class: "A" },
  { id: "flask-500", kind: "volumetric-flask", capacity: 500, tolerance: 0.2, class: "A" },
  { id: "flask-1000", kind: "volumetric-flask", capacity: 1000, tolerance: 0.3, class: "A" },
  { id: "flask-2000", kind: "volumetric-flask", capacity: 2000, tolerance: 0.5, class: "A" },
];

/** ASTM E969 Class A transfer (volumetric) pipettes. */
export const VOLUMETRIC_PIPETTES: GlasswareItem[] = [
  { id: "pipette-1", kind: "volumetric-pipette", capacity: 1, tolerance: 0.006, class: "A" },
  { id: "pipette-2", kind: "volumetric-pipette", capacity: 2, tolerance: 0.006, class: "A" },
  { id: "pipette-3", kind: "volumetric-pipette", capacity: 3, tolerance: 0.01, class: "A" },
  { id: "pipette-4", kind: "volumetric-pipette", capacity: 4, tolerance: 0.01, class: "A" },
  { id: "pipette-5", kind: "volumetric-pipette", capacity: 5, tolerance: 0.015, class: "A" },
  { id: "pipette-10", kind: "volumetric-pipette", capacity: 10, tolerance: 0.02, class: "A" },
  { id: "pipette-15", kind: "volumetric-pipette", capacity: 15, tolerance: 0.025, class: "A" },
  { id: "pipette-20", kind: "volumetric-pipette", capacity: 20, tolerance: 0.03, class: "A" },
  { id: "pipette-25", kind: "volumetric-pipette", capacity: 25, tolerance: 0.03, class: "A" },
  { id: "pipette-50", kind: "volumetric-pipette", capacity: 50, tolerance: 0.05, class: "A" },
  { id: "pipette-100", kind: "volumetric-pipette", capacity: 100, tolerance: 0.08, class: "A" },
];

/** Air-displacement micropipettes, typical manufacturer accuracy at full scale. */
export const MICROPIPETTES: GlasswareItem[] = [
  {
    id: "micro-p20",
    kind: "micropipette",
    capacity: 0.02,
    minVolume: 0.002,
    tolerance: 0.01,
    relative: true,
    class: "adjustable",
  },
  {
    id: "micro-p200",
    kind: "micropipette",
    capacity: 0.2,
    minVolume: 0.02,
    tolerance: 0.008,
    relative: true,
    class: "adjustable",
  },
  {
    id: "micro-p1000",
    kind: "micropipette",
    capacity: 1,
    minVolume: 0.1,
    tolerance: 0.007,
    relative: true,
    class: "adjustable",
  },
];

/** ASTM E287 Class A burettes. */
export const BURETTES: GlasswareItem[] = [
  { id: "burette-10", kind: "burette", capacity: 10, tolerance: 0.02, class: "A" },
  { id: "burette-25", kind: "burette", capacity: 25, tolerance: 0.03, class: "A" },
  { id: "burette-50", kind: "burette", capacity: 50, tolerance: 0.05, class: "A" },
];

/** Class A graduated cylinders — the fallback when nothing else fits. */
export const GRADUATED_CYLINDERS: GlasswareItem[] = [
  { id: "cylinder-10", kind: "graduated-cylinder", capacity: 10, tolerance: 0.1, class: "A" },
  { id: "cylinder-25", kind: "graduated-cylinder", capacity: 25, tolerance: 0.17, class: "A" },
  { id: "cylinder-50", kind: "graduated-cylinder", capacity: 50, tolerance: 0.25, class: "A" },
  { id: "cylinder-100", kind: "graduated-cylinder", capacity: 100, tolerance: 0.5, class: "A" },
  { id: "cylinder-250", kind: "graduated-cylinder", capacity: 250, tolerance: 1, class: "A" },
  { id: "cylinder-500", kind: "graduated-cylinder", capacity: 500, tolerance: 2, class: "A" },
  { id: "cylinder-1000", kind: "graduated-cylinder", capacity: 1000, tolerance: 3, class: "A" },
];

/**
 * Smallest volume any device in the catalogue can deliver (2 µL, the bottom
 * of a P20). Below this, a single transfer is not physically meaningful and
 * the prep engine must route through a serial dilution instead.
 */
export const MIN_PRACTICAL_TRANSFER_ML = 0.002;

/**
 * Largest single-step dilution factor worth attempting. Beyond this, even a
 * perfectly executed transfer carries so much relative error that standard
 * practice is to step down through intermediate solutions.
 */
export const MAX_SINGLE_STEP_DILUTION_FACTOR = 1000;

export type GlasswareErrorCode = "invalid-volume" | "volume-too-small" | "volume-too-large";

export type GlasswareError = { code: GlasswareErrorCode; volumeMl?: number };

export type FlaskSelection = {
  item: GlasswareItem;
  /** True when a standard flask matches the target volume exactly. */
  exact: boolean;
};

export type TransferSelection = {
  item: GlasswareItem;
  /** Absolute tolerance in mL at the requested volume. */
  tolerance: number;
  /** True when a fixed-volume device matches the requested volume exactly. */
  exact: boolean;
};

export function isGlasswareError(
  value: { code: GlasswareErrorCode } | object,
): value is GlasswareError {
  return "code" in value;
}

/** Absolute tolerance in mL for `item` when used at `volumeMl`. */
export function toleranceAt(item: GlasswareItem, volumeMl: number): number {
  return item.relative ? item.tolerance * volumeMl : item.tolerance;
}

/**
 * The flask a solution should be made up in. Prefers an exact capacity match;
 * otherwise returns the next size up, flagged as inexact so the caller can
 * warn that the target volume is not a standard flask size.
 */
export function selectFlask(volumeMl: number): FlaskSelection | GlasswareError {
  if (!Number.isFinite(volumeMl) || volumeMl <= 0) {
    return { code: "invalid-volume", volumeMl };
  }

  const exact = VOLUMETRIC_FLASKS.find((f) => Math.abs(f.capacity - volumeMl) < 1e-9);
  if (exact) return { item: exact, exact: true };

  const larger = VOLUMETRIC_FLASKS.find((f) => f.capacity > volumeMl);
  if (larger) return { item: larger, exact: false };

  return { code: "volume-too-large", volumeMl };
}

/**
 * The most accurate device that can deliver `volumeMl`.
 *
 * Preference order is accuracy-first: an exact-capacity volumetric pipette
 * beats everything, then a micropipette in range, then a burette, then a
 * graduated cylinder. A volumetric pipette is only used at its nominal
 * capacity — that is the single volume it is calibrated for.
 */
export function selectTransferDevice(volumeMl: number): TransferSelection | GlasswareError {
  if (!Number.isFinite(volumeMl) || volumeMl <= 0) {
    return { code: "invalid-volume", volumeMl };
  }
  if (volumeMl < MIN_PRACTICAL_TRANSFER_ML) {
    return { code: "volume-too-small", volumeMl };
  }

  const exactPipette = VOLUMETRIC_PIPETTES.find((p) => Math.abs(p.capacity - volumeMl) < 1e-9);
  if (exactPipette) {
    return { item: exactPipette, tolerance: exactPipette.tolerance, exact: true };
  }

  // Micropipettes cover the sub-millilitre range far better than any burette.
  const micro = MICROPIPETTES.find(
    (m) => volumeMl >= (m.minVolume ?? 0) && volumeMl <= m.capacity + 1e-12,
  );
  if (micro) {
    return { item: micro, tolerance: toleranceAt(micro, volumeMl), exact: false };
  }

  const burette = BURETTES.find((b) => b.capacity >= volumeMl);
  if (burette) {
    return { item: burette, tolerance: burette.tolerance, exact: false };
  }

  const cylinder = GRADUATED_CYLINDERS.find((c) => c.capacity >= volumeMl);
  if (cylinder) {
    return { item: cylinder, tolerance: cylinder.tolerance, exact: false };
  }

  return { code: "volume-too-large", volumeMl };
}

/** Human-readable name, e.g. "volumetric pipette 5 mL (Class A)". */
export function describeGlassware(item: GlasswareItem): string {
  const capacity =
    item.capacity < 1 ? `${Math.round(item.capacity * 1000)} µL` : `${item.capacity} mL`;
  const suffix = item.class === "A" ? " (Class A)" : "";
  switch (item.kind) {
    case "volumetric-flask":
      return `volumetric flask ${capacity}${suffix}`;
    case "volumetric-pipette":
      return `volumetric pipette ${capacity}${suffix}`;
    case "burette":
      return `burette ${capacity}${suffix}`;
    case "graduated-cylinder":
      return `graduated cylinder ${capacity}${suffix}`;
    case "micropipette":
      return `micropipette ${capacity}`;
  }
}
