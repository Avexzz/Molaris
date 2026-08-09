/**
 * Concentration engine: converts the units a reagent bottle is actually
 * labelled with into mol/L, which is the only unit the prep engine works in.
 *
 * This is the conversion that turns a stock bottle into something usable:
 * a bottle of concentrated HCl says "37% m/m, d = 1.19 g/mL", never "12.06 M",
 * so every prep from stock starts here.
 *
 * The meaning of `density` depends on the unit being converted, and the
 * distinction matters:
 *   - percent m/m, molal, ppm, ppb  -> density of the *solution*
 *   - percent v/v                   -> density of the *pure solute*
 * Each conversion records which one it used in `assumptions`, so a result can
 * always be audited back to its premises.
 */

export type ConcentrationKind =
  "molar" | "percentMass" | "percentVolume" | "ppm" | "ppb" | "normal" | "molal";

export type ConcentrationSpec =
  | { kind: "molar"; value: number }
  | { kind: "percentMass"; value: number }
  | { kind: "percentVolume"; value: number }
  | { kind: "ppm"; value: number }
  | { kind: "ppb"; value: number }
  | { kind: "normal"; value: number; equivalents: number }
  | { kind: "molal"; value: number };

export type ConcentrationContext = {
  /** g/mol — required by every conversion except molar and normal. */
  molarMass: number;
  /** g/mL — see the module note for which density each unit expects. */
  density?: number;
};

/**
 * Premises a conversion had to adopt, as structured codes rather than prose:
 * the UI renders them through the EN/PT dictionaries, and a sealed record
 * stores them verbatim so a result can be audited later.
 */
export type ConcentrationAssumption =
  | { code: "solution-density" }
  | { code: "solute-density" }
  | { code: "assumed-density"; density: number }
  | { code: "equivalents"; equivalents: number };

export type ConcentrationErrorCode =
  | "invalid-value"
  | "invalid-molar-mass"
  | "missing-density"
  | "invalid-density"
  | "invalid-equivalents";

export type ConcentrationError = { code: ConcentrationErrorCode };

export type ConcentrationConversion = {
  /** mol/L */
  molarity: number;
  spec: ConcentrationSpec;
  /** Human-readable substitution, e.g. "10 x 37 x 1.19 / 36.458". */
  expression: string;
  assumptions: ConcentrationAssumption[];
};

/** Density assumed for dilute aqueous solutions when none is supplied. */
export const DEFAULT_AQUEOUS_DENSITY = 1.0;

export const CONCENTRATION_UNIT_LABEL: Record<ConcentrationKind, string> = {
  molar: "mol/L",
  percentMass: "% m/m",
  percentVolume: "% v/v",
  ppm: "ppm",
  ppb: "ppb",
  normal: "N",
  molal: "mol/kg",
};

/** Units that cannot be resolved without a density value. */
export const REQUIRES_DENSITY: ConcentrationKind[] = ["percentMass", "percentVolume", "molal"];

export function isConcentrationError(
  value: ConcentrationConversion | ConcentrationError,
): value is ConcentrationError {
  return "code" in value;
}

function round(value: number, decimals: number): string {
  return Number(value.toFixed(decimals)).toString();
}

export function toMolarity(
  spec: ConcentrationSpec,
  ctx: ConcentrationContext,
): ConcentrationConversion | ConcentrationError {
  if (!Number.isFinite(spec.value) || spec.value < 0) {
    return { code: "invalid-value" };
  }

  // Molarity and normality never touch the molar mass, so they are resolved
  // before the molar-mass guard — a bottle labelled 1 N does not need a formula.
  if (spec.kind === "molar") {
    return {
      molarity: spec.value,
      spec,
      expression: `${round(spec.value, 6)} mol/L`,
      assumptions: [],
    };
  }

  if (spec.kind === "normal") {
    if (!Number.isFinite(spec.equivalents) || spec.equivalents <= 0) {
      return { code: "invalid-equivalents" };
    }
    return {
      molarity: spec.value / spec.equivalents,
      spec,
      expression: `${round(spec.value, 6)} N / ${spec.equivalents} eq`,
      assumptions: [{ code: "equivalents", equivalents: spec.equivalents }],
    };
  }

  const { molarMass } = ctx;
  if (!Number.isFinite(molarMass) || molarMass <= 0) {
    return { code: "invalid-molar-mass" };
  }

  const assumptions: ConcentrationAssumption[] = [];
  let density = ctx.density;

  if (REQUIRES_DENSITY.includes(spec.kind)) {
    if (density === undefined) return { code: "missing-density" };
  } else if (density === undefined) {
    // ppm/ppb are mass ratios; without a density we fall back to water and say so.
    density = DEFAULT_AQUEOUS_DENSITY;
    assumptions.push({ code: "assumed-density", density: DEFAULT_AQUEOUS_DENSITY });
  }

  if (!Number.isFinite(density) || density <= 0) {
    return { code: "invalid-density" };
  }

  switch (spec.kind) {
    case "percentMass": {
      // 1 L weighs 1000*d g; solute is (%/100) of that; divide by molar mass.
      assumptions.push({ code: "solution-density" });
      return {
        molarity: (10 * spec.value * density) / molarMass,
        spec,
        expression: `10 x ${round(spec.value, 4)} x ${round(density, 4)} / ${round(molarMass, 4)}`,
        assumptions,
      };
    }

    case "percentVolume": {
      // Volume percent only becomes a mole count once the pure solute's own
      // density converts its volume into a mass.
      assumptions.push({ code: "solute-density" });
      return {
        molarity: (10 * spec.value * density) / molarMass,
        spec,
        expression: `10 x ${round(spec.value, 4)} x ${round(density, 4)} / ${round(molarMass, 4)}`,
        assumptions,
      };
    }

    case "ppm": {
      // ppm = mg solute per kg solution.
      return {
        molarity: (spec.value * density) / (1000 * molarMass),
        spec,
        expression: `${round(spec.value, 4)} x ${round(density, 4)} / (1000 x ${round(molarMass, 4)})`,
        assumptions,
      };
    }

    case "ppb": {
      return {
        molarity: (spec.value * density) / (1e6 * molarMass),
        spec,
        expression: `${round(spec.value, 4)} x ${round(density, 4)} / (1e6 x ${round(molarMass, 4)})`,
        assumptions,
      };
    }

    case "molal": {
      // Molality is per kg of *solvent*, so the solute's own mass has to be
      // added back before the mixture has a volume: 1 kg solvent + m*MM g solute.
      const totalMassGrams = 1000 + spec.value * molarMass;
      assumptions.push({ code: "solution-density" });
      return {
        molarity: (1000 * spec.value * density) / totalMassGrams,
        spec,
        expression: `1000 x ${round(spec.value, 6)} x ${round(density, 4)} / (1000 + ${round(
          spec.value * molarMass,
          4,
        )})`,
        assumptions,
      };
    }
  }
}
