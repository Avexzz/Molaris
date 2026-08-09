/**
 * Preparation engine: turns "I need 500 mL of 0.1 mol/L HCl" into a procedure
 * a technician can execute, from the bottle that actually exists on the shelf.
 *
 * This is the module the whole Prep Deck exists for. Everything else in
 * `chemistry/` answers one question; this one strings the answers together:
 *
 *   target + source -> route -> glassware -> steps -> uncertainty -> warnings
 *
 * It never throws and never emits prose — every outcome is a structured code
 * the UI renders through the EN/PT dictionaries.
 */

import {
  isConcentrationError,
  toMolarity,
  type ConcentrationAssumption,
  type ConcentrationErrorCode,
  type ConcentrationSpec,
} from "./concentration";
import { solveDilution } from "./dilution";
import { hazardTraits, type HazardTraits } from "./ghs";
import {
  MAX_SINGLE_STEP_DILUTION_FACTOR,
  MIN_PRACTICAL_TRANSFER_ML,
  selectFlask,
  selectTransferDevice,
  toleranceAt,
  type FlaskSelection,
  type GlasswareItem,
  type TransferSelection,
} from "./glassware";
import { calculateMolarMass } from "./molar-mass";
import {
  BALANCE_READABILITY,
  minimumWeighableMass,
  propagate,
  weighingUncertainty,
  type BalanceKind,
  type UncertaintyBudget,
} from "./uncertainty";

/* ------------------------------------------------------------------ input */

export type PrepSource =
  | {
      kind: "solid";
      /** Formula the moles are counted on, e.g. "CuSO4". */
      formula: string;
      /** Assay as a fraction: 0.97 for a 97% reagent. */
      purity: number;
      /**
       * Formula actually sitting on the balance when it differs from the one
       * the moles are counted on, e.g. "CuSO4·5H2O". The mass is computed from
       * this, the moles from `formula`.
       */
      hydrateFormula?: string;
    }
  | {
      kind: "stock";
      formula: string;
      /** Whatever the bottle label says — %m/m, N, mol/L, ppm... */
      concentration: ConcentrationSpec;
      /** g/mL, required by %m/m, %v/v and molal labels. */
      density?: number;
      /** Assay as a fraction, when the label is not already assay-corrected. */
      purity?: number;
    };

export type PrepTarget = {
  concentration: ConcentrationSpec;
  volumeMl: number;
  /** Density of the *target* solution, needed only for %m/m or molal targets. */
  density?: number;
};

export type PrepInput = {
  source: PrepSource;
  target: PrepTarget;
  /** Defaults to an analytical balance. */
  balance?: BalanceKind;
};

/* ----------------------------------------------------------------- output */

export type PrepRoute = "from-solid" | "from-stock" | "serial-dilution";

export type PrepStepAction =
  | "weigh"
  | "dissolve"
  | "prefill-solvent"
  | "transfer-to-flask"
  | "transfer-stock"
  | "make-up"
  | "homogenize"
  | "label";

export type PrepQuantity = {
  value: number;
  unit: "g" | "mL";
  /** Instrument tolerance on this quantity, in the same unit. */
  tolerance?: number;
  /** True when the amount is deliberately loose (a rinse, a partial fill). */
  approximate?: boolean;
};

export type PrepStep = {
  index: number;
  action: PrepStepAction;
  quantity?: PrepQuantity;
  glassware?: GlasswareItem;
  /** 1-based serial-dilution stage this step belongs to, when applicable. */
  stage?: number;
};

export type PrepWarningCode =
  | "acid-into-water"
  | "strongly-exothermic"
  | "hygroscopic"
  | "deliquescent"
  | "efflorescent"
  | "light-sensitive"
  | "volatile-fume-hood"
  | "oxidizer"
  | "toxic"
  | "requires-standardization"
  | "below-minimum-weighable"
  | "non-standard-flask"
  | "inexact-transfer"
  | "rounded-quantity"
  | "high-uncertainty"
  | "hydrate-basis"
  | "purity-corrected"
  | "serial-dilution-required";

export type PrepSeverity = "danger" | "caution" | "info";

export type PrepWarning = {
  code: PrepWarningCode;
  severity: PrepSeverity;
  /** Step the warning is anchored to, when it belongs to one. */
  stepIndex?: number;
  /** Numbers the translated message interpolates. */
  data?: Record<string, number | string>;
};

export type SerialStage = {
  /** 1-based. */
  stage: number;
  fromMolarity: number;
  toMolarity: number;
  /** Volume of the previous solution to transfer, in mL. */
  transferMl: number;
  transfer: TransferSelection;
  flask: FlaskSelection;
  /** Volume the stage is made up to, in mL. */
  finalVolumeMl: number;
};

export type SerialPlan = {
  /** Overall dilution factor, stock -> target. */
  totalFactor: number;
  /** Factor applied at each stage. */
  factorPerStage: number;
  stages: SerialStage[];
};

export type PrepResult = {
  route: PrepRoute;
  solute: {
    formula: string;
    molarMass: number;
    /** Formula placed on the balance, when it differs (a hydrate). */
    weighedFormula?: string;
    weighedMolarMass?: number;
  };
  /** mol/L, as asked for. */
  targetMolarity: number;
  /** mL, as asked for. */
  targetVolumeMl: number;
  /**
   * mL the recipe actually makes. Differs from `targetVolumeMl` only when the
   * requested volume is not a standard flask size, and then a
   * `non-standard-flask` warning explains it.
   */
  preparedVolumeMl: number;
  flask: FlaskSelection;
  steps: PrepStep[];
  /** Exact mass required, in grams (solid route). */
  massToWeighG?: number;
  /** Mass rounded to what the balance can actually read. */
  practicalMassG?: number;
  /** Exact stock volume required, in mL (single-step stock route). */
  volumeToTransferMl?: number;
  /** Volume rounded to what the chosen device can actually deliver. */
  practicalVolumeMl?: number;
  transfer?: TransferSelection;
  /** mol/L of the stock, once its label has been converted. */
  stockMolarity?: number;
  serial?: SerialPlan;
  /** mol/L actually obtained after rounding to instrument resolution. */
  achievedMolarity: number;
  uncertainty: UncertaintyBudget;
  warnings: PrepWarning[];
  assumptions: ConcentrationAssumption[];
};

export type PrepError =
  | { code: "unknown-formula"; formula: string }
  | { code: "invalid-purity"; purity: number }
  | { code: "invalid-target-volume"; volumeMl: number }
  | { code: "invalid-target-concentration" }
  | { code: "target-concentration"; cause: ConcentrationErrorCode }
  | { code: "source-concentration"; cause: ConcentrationErrorCode }
  | { code: "volume-too-large"; volumeMl: number }
  | { code: "target-exceeds-source"; targetMolarity: number; sourceMolarity: number }
  | { code: "mass-below-balance-resolution"; massG: number; balance: BalanceKind }
  | { code: "serial-dilution-impossible"; factor: number }
  | { code: "dilution-failed"; cause: string };

export function isPrepError(value: PrepResult | PrepError): value is PrepError {
  return "code" in value;
}

/* --------------------------------------------------------------- internals */

/** Most stages a serial dilution is allowed to grow to before we give up. */
const MAX_SERIAL_STAGES = 6;

/** Relative uncertainty above which the result stops being analytical-grade. */
const HIGH_UNCERTAINTY_THRESHOLD = 0.01;

const SEVERITY_ORDER: Record<PrepSeverity, number> = { danger: 0, caution: 1, info: 2 };

/**
 * Smallest increment a device can actually be set or read to, in mL.
 * A volumetric pipette delivers one volume only, so it has no increment —
 * the number on the glass *is* the volume.
 */
function deliveryResolution(item: GlasswareItem): number {
  switch (item.kind) {
    case "volumetric-pipette":
    case "volumetric-flask":
      return 0;
    case "burette":
      return 0.01;
    case "graduated-cylinder":
      return item.capacity >= 100 ? 1 : 0.1;
    case "micropipette":
      // P20 reads to 0.02 µL, P200 to 0.2 µL, P1000 to 1 µL.
      if (item.capacity <= 0.02) return 0.00002;
      if (item.capacity <= 0.2) return 0.0002;
      return 0.001;
  }
}

/** Snap `value` to a multiple of `step`, without float dust in the result. */
function roundTo(value: number, step: number): number {
  if (!(step > 0)) return value;
  const decimals = Math.max(0, Math.ceil(-Math.log10(step)));
  return Number((Math.round(value / step) * step).toFixed(decimals + 2));
}

function molarMassOf(formula: string): number | PrepError {
  try {
    const result = calculateMolarMass(formula);
    if (!(result.totalMass > 0)) return { code: "unknown-formula", formula };
    return result.totalMass;
  } catch {
    // `calculateMolarMass` is the one engine in the project that throws;
    // every caller has to convert that back into a code.
    return { code: "unknown-formula", formula };
  }
}

function normalizedFormulaOf(formula: string): string | undefined {
  try {
    return calculateMolarMass(formula).normalizedFormula;
  } catch {
    return undefined;
  }
}

/** Hazard traits for the first formula the GHS dataset recognises. */
function traitsFor(...formulas: Array<string | undefined>): HazardTraits {
  for (const formula of formulas) {
    if (!formula) continue;
    const traits = hazardTraits(formula);
    if (Object.keys(traits).length > 0) return traits;
    const normalized = normalizedFormulaOf(formula);
    if (normalized) {
      const viaNormalized = hazardTraits(normalized);
      if (Object.keys(viaNormalized).length > 0) return viaNormalized;
    }
  }
  return {};
}

/** Hazard warnings that depend only on the reagent, not on the route. */
function hazardWarnings(traits: HazardTraits, route: PrepRoute): PrepWarning[] {
  const warnings: PrepWarning[] = [];
  const fromSolid = route === "from-solid";

  if (traits.strongBase && fromSolid) {
    warnings.push({ code: "strongly-exothermic", severity: "danger" });
  } else if (traits.exothermic && !traits.concentratedAcid) {
    warnings.push({ code: "strongly-exothermic", severity: "caution" });
  }

  if (fromSolid) {
    if (traits.deliquescent) warnings.push({ code: "deliquescent", severity: "caution" });
    else if (traits.hygroscopic) warnings.push({ code: "hygroscopic", severity: "caution" });
    if (traits.effloresces) warnings.push({ code: "efflorescent", severity: "caution" });
  }

  if (traits.toxic) warnings.push({ code: "toxic", severity: "danger" });
  if (traits.oxidizer) warnings.push({ code: "oxidizer", severity: "caution" });
  if (traits.volatile) warnings.push({ code: "volatile-fume-hood", severity: "caution" });
  if (traits.lightSensitive) warnings.push({ code: "light-sensitive", severity: "info" });
  if (traits.requiresStandardization) {
    warnings.push({ code: "requires-standardization", severity: "info" });
  }

  return warnings;
}

function sortWarnings(warnings: PrepWarning[]): PrepWarning[] {
  return [...warnings].sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
}

/**
 * The flask the solution is made up in.
 *
 * A volumetric flask is accurate at one mark and nowhere else, so a request for
 * 300 mL cannot be honoured as written. The engine steps up to the next
 * standard size and prepares that volume instead, flagging the substitution
 * rather than silently making a worse 300 mL.
 */
function resolveVessel(
  volumeMl: number,
): { flask: FlaskSelection; preparedVolumeMl: number; warning?: PrepWarning } | PrepError {
  const flask = selectFlask(volumeMl);
  if ("code" in flask) {
    if (flask.code === "volume-too-large") return { code: "volume-too-large", volumeMl };
    return { code: "invalid-target-volume", volumeMl };
  }

  if (flask.exact) return { flask, preparedVolumeMl: volumeMl };

  return {
    flask,
    preparedVolumeMl: flask.item.capacity,
    warning: {
      code: "non-standard-flask",
      severity: "caution",
      data: { requested: volumeMl, prepared: flask.item.capacity },
    },
  };
}

/* ------------------------------------------------------------------ engine */

export function planPreparation(input: PrepInput): PrepResult | PrepError {
  const { source, target } = input;
  const balance: BalanceKind = input.balance ?? "analytical";

  if (!Number.isFinite(target.volumeMl) || target.volumeMl <= 0) {
    return { code: "invalid-target-volume", volumeMl: target.volumeMl };
  }

  const soluteMolarMass = molarMassOf(source.formula);
  if (typeof soluteMolarMass !== "number") return soluteMolarMass;

  // Target label -> mol/L. A %m/m target needs the target solution's density.
  const targetConversion = toMolarity(target.concentration, {
    molarMass: soluteMolarMass,
    density: target.density,
  });
  if (isConcentrationError(targetConversion)) {
    return { code: "target-concentration", cause: targetConversion.code };
  }
  const targetMolarity = targetConversion.molarity;
  if (!(targetMolarity > 0)) return { code: "invalid-target-concentration" };

  const vessel = resolveVessel(target.volumeMl);
  if ("code" in vessel) return vessel;

  const assumptions: ConcentrationAssumption[] = [...targetConversion.assumptions];

  if (source.kind === "solid") {
    return planFromSolid({
      input,
      source,
      balance,
      soluteMolarMass,
      targetMolarity,
      vessel,
      assumptions,
    });
  }
  return planFromStock({ input, source, soluteMolarMass, targetMolarity, vessel, assumptions });
}

type Vessel = { flask: FlaskSelection; preparedVolumeMl: number; warning?: PrepWarning };

/* ------------------------------------------------------------- solid route */

function planFromSolid(ctx: {
  input: PrepInput;
  source: Extract<PrepSource, { kind: "solid" }>;
  balance: BalanceKind;
  soluteMolarMass: number;
  targetMolarity: number;
  vessel: Vessel;
  assumptions: ConcentrationAssumption[];
}): PrepResult | PrepError {
  const { source, balance, soluteMolarMass, targetMolarity, vessel, assumptions } = ctx;
  const { flask, preparedVolumeMl } = vessel;

  const purity = source.purity;
  if (!Number.isFinite(purity) || purity <= 0 || purity > 1.5) {
    return { code: "invalid-purity", purity };
  }

  // The moles come from the anhydrous formula; the mass on the balance comes
  // from whatever is actually in the bottle, hydrate water included.
  let weighedMolarMass = soluteMolarMass;
  if (source.hydrateFormula) {
    const hydrateMass = molarMassOf(source.hydrateFormula);
    if (typeof hydrateMass !== "number") return hydrateMass;
    weighedMolarMass = hydrateMass;
  }

  const litres = preparedVolumeMl / 1000;
  const moles = targetMolarity * litres;
  const massToWeighG = (moles * weighedMolarMass) / purity;

  const readability = BALANCE_READABILITY[balance];
  const practicalMassG = roundTo(massToWeighG, readability);
  // A mass that rounds to zero has no recipe at all — the balance cannot
  // register it, so there is nothing to warn about, only to refuse.
  if (!(practicalMassG > 0)) {
    return { code: "mass-below-balance-resolution", massG: massToWeighG, balance };
  }
  const achievedMolarity = (practicalMassG * purity) / (weighedMolarMass * litres);

  const massUncertainty = weighingUncertainty(balance);
  const uncertainty = propagate(achievedMolarity, [
    { label: `balance:${balance}`, value: practicalMassG, absolute: massUncertainty },
    { label: flask.item.id, value: preparedVolumeMl, absolute: flask.item.tolerance },
  ]);

  const traits = traitsFor(source.hydrateFormula, source.formula);
  const warnings: PrepWarning[] = [...hazardWarnings(traits, "from-solid")];
  if (vessel.warning) warnings.push(vessel.warning);

  const steps: PrepStep[] = [
    {
      index: 0,
      action: "weigh",
      quantity: { value: practicalMassG, unit: "g", tolerance: massUncertainty },
    },
    {
      index: 1,
      action: "dissolve",
      quantity: { value: roundTo(preparedVolumeMl / 2, 1), unit: "mL", approximate: true },
    },
    { index: 2, action: "transfer-to-flask", glassware: flask.item },
    {
      index: 3,
      action: "make-up",
      glassware: flask.item,
      quantity: {
        value: preparedVolumeMl,
        unit: "mL",
        tolerance: flask.item.tolerance,
      },
    },
    { index: 4, action: "homogenize", glassware: flask.item },
    { index: 5, action: "label" },
  ];

  const minimumMass = minimumWeighableMass(balance);
  if (practicalMassG < minimumMass) {
    // Below this the balance, not the glassware, sets the accuracy. The fix is
    // to make a more concentrated stock and dilute it, so we say how much
    // volume would put the weighing back in range.
    const suggestedVolumeMl = (minimumMass * purity * 1000) / (weighedMolarMass * targetMolarity);
    warnings.push({
      code: "below-minimum-weighable",
      severity: "danger",
      stepIndex: 0,
      data: {
        mass: practicalMassG,
        minimumMass,
        balance,
        suggestedVolumeMl: Number(suggestedVolumeMl.toFixed(1)),
      },
    });
  }

  if (source.hydrateFormula) {
    warnings.push({
      code: "hydrate-basis",
      severity: "info",
      stepIndex: 0,
      data: {
        weighed: source.hydrateFormula,
        counted: source.formula,
        weighedMolarMass: Number(weighedMolarMass.toFixed(4)),
      },
    });
  }

  if (purity < 1) {
    warnings.push({
      code: "purity-corrected",
      severity: "info",
      stepIndex: 0,
      data: { purity, percent: Number((purity * 100).toFixed(2)) },
    });
  }

  if (Math.abs(practicalMassG - massToWeighG) > 1e-12) {
    warnings.push({
      code: "rounded-quantity",
      severity: "info",
      stepIndex: 0,
      data: { exact: massToWeighG, practical: practicalMassG, unit: "g" },
    });
  }

  if (uncertainty.combinedRelative > HIGH_UNCERTAINTY_THRESHOLD) {
    warnings.push({
      code: "high-uncertainty",
      severity: "caution",
      data: {
        relative: uncertainty.combinedRelative,
        dominant: uncertainty.dominantSource?.label ?? "",
      },
    });
  }

  return {
    route: "from-solid",
    solute: {
      formula: source.formula,
      molarMass: soluteMolarMass,
      weighedFormula: source.hydrateFormula,
      weighedMolarMass: source.hydrateFormula ? weighedMolarMass : undefined,
    },
    targetMolarity,
    targetVolumeMl: ctx.input.target.volumeMl,
    preparedVolumeMl,
    flask,
    steps,
    massToWeighG,
    practicalMassG,
    achievedMolarity,
    uncertainty,
    warnings: sortWarnings(warnings),
    assumptions,
  };
}

/* ------------------------------------------------------------- stock route */

function planFromStock(ctx: {
  input: PrepInput;
  source: Extract<PrepSource, { kind: "stock" }>;
  soluteMolarMass: number;
  targetMolarity: number;
  vessel: Vessel;
  assumptions: ConcentrationAssumption[];
}): PrepResult | PrepError {
  const { source, soluteMolarMass, targetMolarity, vessel } = ctx;
  const { flask, preparedVolumeMl } = vessel;

  const purity = source.purity ?? 1;
  if (!Number.isFinite(purity) || purity <= 0 || purity > 1.5) {
    return { code: "invalid-purity", purity };
  }

  const stockConversion = toMolarity(source.concentration, {
    molarMass: soluteMolarMass,
    density: source.density,
  });
  if (isConcentrationError(stockConversion)) {
    return { code: "source-concentration", cause: stockConversion.code };
  }

  const assumptions = [...ctx.assumptions, ...stockConversion.assumptions];
  const stockMolarity = stockConversion.molarity * purity;

  if (!(stockMolarity > 0)) {
    return { code: "source-concentration", cause: "invalid-value" };
  }
  if (targetMolarity > stockMolarity) {
    return { code: "target-exceeds-source", targetMolarity, sourceMolarity: stockMolarity };
  }

  const traits = traitsFor(source.formula);
  const factor = stockMolarity / targetMolarity;

  const dilution = solveDilution({
    target: "v1",
    c1: stockMolarity,
    c2: targetMolarity,
    v2: preparedVolumeMl,
  });
  if ("code" in dilution) return { code: "dilution-failed", cause: dilution.code };

  const volumeToTransferMl = dilution.value;

  // Either too small to pipette or too large a jump for one step: the recipe
  // has to walk down through intermediate solutions instead.
  if (volumeToTransferMl < MIN_PRACTICAL_TRANSFER_ML || factor > MAX_SINGLE_STEP_DILUTION_FACTOR) {
    return planSerial({
      ...ctx,
      stockMolarity,
      factor,
      traits,
      assumptions,
    });
  }

  const provisional = selectTransferDevice(volumeToTransferMl);
  if ("code" in provisional) {
    if (provisional.code === "volume-too-small") {
      return planSerial({ ...ctx, stockMolarity, factor, traits, assumptions });
    }
    return { code: "volume-too-large", volumeMl: volumeToTransferMl };
  }

  const resolution = deliveryResolution(provisional.item);
  const practicalVolumeMl =
    resolution > 0 ? roundTo(volumeToTransferMl, resolution) : volumeToTransferMl;

  // Rounding to what the device can read may land exactly on a volumetric
  // pipette's mark (4.999 mL becomes 5.00 mL) — and a pipette beats a burette
  // on tolerance, so re-select against the volume actually being delivered.
  const reselected = selectTransferDevice(practicalVolumeMl);
  const transfer = "code" in reselected ? provisional : reselected;

  const transferTolerance = toleranceAt(transfer.item, practicalVolumeMl);
  const achievedMolarity = (stockMolarity * practicalVolumeMl) / preparedVolumeMl;

  const uncertainty = propagate(achievedMolarity, [
    { label: transfer.item.id, value: practicalVolumeMl, absolute: transferTolerance },
    { label: flask.item.id, value: preparedVolumeMl, absolute: flask.item.tolerance },
  ]);

  const warnings: PrepWarning[] = [...hazardWarnings(traits, "from-stock")];
  if (vessel.warning) warnings.push(vessel.warning);

  const steps: PrepStep[] = [
    {
      index: 0,
      action: "prefill-solvent",
      glassware: flask.item,
      quantity: { value: roundTo(preparedVolumeMl / 2, 1), unit: "mL", approximate: true },
    },
    {
      index: 1,
      action: "transfer-stock",
      glassware: transfer.item,
      quantity: { value: practicalVolumeMl, unit: "mL", tolerance: transferTolerance },
    },
    {
      index: 2,
      action: "make-up",
      glassware: flask.item,
      quantity: { value: preparedVolumeMl, unit: "mL", tolerance: flask.item.tolerance },
    },
    { index: 3, action: "homogenize", glassware: flask.item },
    { index: 4, action: "label" },
  ];

  // The single most consequential thing this engine says out loud: a
  // concentrated acid poured into an empty flask, then topped with water,
  // boils and spits back at the operator.
  if (traits.concentratedAcid) {
    warnings.push({ code: "acid-into-water", severity: "danger", stepIndex: 0 });
  }

  if (!transfer.exact) {
    warnings.push({
      code: "inexact-transfer",
      severity: "caution",
      stepIndex: 1,
      data: { volume: practicalVolumeMl, device: transfer.item.id },
    });
  }

  if (Math.abs(practicalVolumeMl - volumeToTransferMl) > 1e-12) {
    warnings.push({
      code: "rounded-quantity",
      severity: "info",
      stepIndex: 1,
      data: { exact: volumeToTransferMl, practical: practicalVolumeMl, unit: "mL" },
    });
  }

  if (purity < 1) {
    warnings.push({
      code: "purity-corrected",
      severity: "info",
      data: { purity, percent: Number((purity * 100).toFixed(2)) },
    });
  }

  if (uncertainty.combinedRelative > HIGH_UNCERTAINTY_THRESHOLD) {
    warnings.push({
      code: "high-uncertainty",
      severity: "caution",
      data: {
        relative: uncertainty.combinedRelative,
        dominant: uncertainty.dominantSource?.label ?? "",
      },
    });
  }

  return {
    route: "from-stock",
    solute: { formula: source.formula, molarMass: soluteMolarMass },
    targetMolarity,
    targetVolumeMl: ctx.input.target.volumeMl,
    preparedVolumeMl,
    flask,
    steps,
    volumeToTransferMl,
    practicalVolumeMl,
    transfer,
    stockMolarity,
    achievedMolarity,
    uncertainty,
    warnings: sortWarnings(warnings),
    assumptions,
  };
}

/* ------------------------------------------------------------ serial route */

function planSerial(ctx: {
  input: PrepInput;
  source: Extract<PrepSource, { kind: "stock" }>;
  soluteMolarMass: number;
  targetMolarity: number;
  vessel: Vessel;
  stockMolarity: number;
  factor: number;
  traits: HazardTraits;
  assumptions: ConcentrationAssumption[];
}): PrepResult | PrepError {
  const { source, soluteMolarMass, targetMolarity, vessel, stockMolarity, factor, traits } = ctx;
  const { flask, preparedVolumeMl } = vessel;

  // Fewest stages that keep every single step under the ceiling; grow from
  // there until no transfer is too small to pipette. More stages always means
  // a gentler per-stage factor, so this converges upward.
  const minStages = Math.max(
    1,
    Math.ceil(Math.log(factor) / Math.log(MAX_SINGLE_STEP_DILUTION_FACTOR)),
  );

  let stages: SerialStage[] | null = null;
  let factorPerStage = 0;

  for (let n = minStages; n <= MAX_SERIAL_STAGES; n += 1) {
    const perStage = Math.pow(factor, 1 / n);
    const attempt: SerialStage[] = [];
    let ok = true;
    let current = stockMolarity;

    for (let i = 1; i <= n; i += 1) {
      const stageVolume = preparedVolumeMl;
      const transferMl = stageVolume / perStage;
      if (transferMl < MIN_PRACTICAL_TRANSFER_ML) {
        ok = false;
        break;
      }

      const transfer = selectTransferDevice(transferMl);
      if ("code" in transfer) {
        ok = false;
        break;
      }

      const stageFlask = selectFlask(stageVolume);
      if ("code" in stageFlask) {
        ok = false;
        break;
      }

      const next = i === n ? targetMolarity : current / perStage;
      attempt.push({
        stage: i,
        fromMolarity: current,
        toMolarity: next,
        transferMl,
        transfer,
        flask: stageFlask,
        finalVolumeMl: stageVolume,
      });
      current = next;
    }

    if (ok && attempt.length === n) {
      stages = attempt;
      factorPerStage = perStage;
      break;
    }
  }

  if (!stages) return { code: "serial-dilution-impossible", factor };

  // Every stage carries its own transfer and make-up error into the next one.
  const contributions = stages.flatMap((stage) => [
    {
      label: `${stage.transfer.item.id}@${stage.stage}`,
      value: stage.transferMl,
      absolute: toleranceAt(stage.transfer.item, stage.transferMl),
    },
    {
      label: `${stage.flask.item.id}@${stage.stage}`,
      value: stage.finalVolumeMl,
      absolute: stage.flask.item.tolerance,
    },
  ]);
  const uncertainty = propagate(targetMolarity, contributions);

  const warnings: PrepWarning[] = [...hazardWarnings(traits, "serial-dilution")];
  if (vessel.warning) warnings.push(vessel.warning);
  warnings.push({
    code: "serial-dilution-required",
    severity: "caution",
    data: {
      factor: Number(factor.toPrecision(4)),
      stages: stages.length,
      factorPerStage: Number(factorPerStage.toPrecision(4)),
    },
  });
  if (traits.concentratedAcid) {
    warnings.push({ code: "acid-into-water", severity: "danger", stepIndex: 0 });
  }
  if (uncertainty.combinedRelative > HIGH_UNCERTAINTY_THRESHOLD) {
    warnings.push({
      code: "high-uncertainty",
      severity: "caution",
      data: {
        relative: uncertainty.combinedRelative,
        dominant: uncertainty.dominantSource?.label ?? "",
      },
    });
  }

  const steps: PrepStep[] = [];
  for (const stage of stages) {
    steps.push({
      index: steps.length,
      stage: stage.stage,
      action: "prefill-solvent",
      glassware: stage.flask.item,
      quantity: { value: roundTo(stage.finalVolumeMl / 2, 1), unit: "mL", approximate: true },
    });
    steps.push({
      index: steps.length,
      stage: stage.stage,
      action: "transfer-stock",
      glassware: stage.transfer.item,
      quantity: {
        value: stage.transferMl,
        unit: "mL",
        tolerance: toleranceAt(stage.transfer.item, stage.transferMl),
      },
    });
    steps.push({
      index: steps.length,
      stage: stage.stage,
      action: "make-up",
      glassware: stage.flask.item,
      quantity: {
        value: stage.finalVolumeMl,
        unit: "mL",
        tolerance: stage.flask.item.tolerance,
      },
    });
    steps.push({
      index: steps.length,
      stage: stage.stage,
      action: "homogenize",
      glassware: stage.flask.item,
    });
  }
  steps.push({ index: steps.length, action: "label" });

  return {
    route: "serial-dilution",
    solute: { formula: source.formula, molarMass: soluteMolarMass },
    targetMolarity,
    targetVolumeMl: ctx.input.target.volumeMl,
    preparedVolumeMl,
    flask,
    steps,
    stockMolarity,
    serial: { totalFactor: factor, factorPerStage, stages },
    achievedMolarity: targetMolarity,
    uncertainty,
    warnings: sortWarnings(warnings),
    assumptions: ctx.assumptions,
  };
}
