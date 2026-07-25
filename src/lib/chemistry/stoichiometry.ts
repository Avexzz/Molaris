/**
 * Pure stoichiometry engine.
 *
 * The UI passes measured reagent quantities here; this module delegates
 * balancing and molar-mass work to the existing chemistry engines.
 */

import { balanceEquation, type BalancedResult } from "./equation-balancer";
import { calculateMolarMass } from "./molar-mass";
import { parseChargedSpecies } from "./ionic-species";

// A charge does not meaningfully change a species' molar mass (electron mass
// is negligible), so strip any "^2+"/"^-" suffix before costing it out.
function molarMassOfSpecies(formula: string): ReturnType<typeof calculateMolarMass> {
  const charged = parseChargedSpecies(formula);
  const bareFormula = "message" in charged || charged.isElectron ? formula : charged.formula;
  return calculateMolarMass(bareFormula);
}

export const STOICHIOMETRY_UNITS = ["mol", "mmol", "g", "kg"] as const;
export type Unit = (typeof STOICHIOMETRY_UNITS)[number];

export type ReagentInput = {
  formula: string;
  amount: number;
  unit: Unit;
};

export type ConversionStep = {
  label: string;
  expression: string;
  value: number;
  unit: string;
};

export type ReagentDetail = {
  formula: string;
  coefficient: number;
  molarMass: number;
  inputAmount: number;
  inputUnit: Unit;
  inputMol: number;
  inputMassG: number;
  normalizedExtent: number;
  isLimiting: boolean;
  excessMol: number;
  excessMassG: number;
};

export type StoichiometryResult = {
  balanced: BalancedResult;
  mode: "single" | "multi";
  targetSpecies: string;
  targetCoefficient: number;
  targetMolarMass: number;
  targetMol: number;
  targetMassG: number;
  theoreticalYieldG: number;
  actualYieldG: number | null;
  percentYield: number | null;
  limitingReagent: string;
  limitingReagents: string[];
  reactionExtent: number;
  reagentDetails: ReagentDetail[];
  steps: ConversionStep[];
  assumptions: string[];
  warnings: string[];
};

export type StoichiometryError = {
  message: string;
  code:
    | "invalid-equation"
    | "invalid-amount"
    | "invalid-yield"
    | "invalid-species"
    | "invalid-target"
    | "duplicate-reagent"
    | "invalid-unit";
};

export type MultiReagentInput = {
  equation: string;
  reagents: ReagentInput[];
  targetFormula: string;
  actualYield?: number;
};

type ReactionContext = {
  balanced: BalancedResult;
  reagents: string[];
  products: string[];
  coefficients: Map<string, number>;
};

const EPSILON = 1e-10;

function error(message: string, code: StoichiometryError["code"]): StoichiometryError {
  return { message, code };
}

function normalizeFormula(formula: string): string {
  return formula.trim().replace(/\s+/g, "");
}

function getReactionContext(equation: string): ReactionContext | StoichiometryError {
  const balanced = balanceEquation(equation);
  if ("message" in balanced) {
    return error(balanced.message, "invalid-equation");
  }

  const coefficients = new Map<string, number>();
  [...balanced.reagents, ...balanced.products].forEach((formula, index) => {
    coefficients.set(normalizeFormula(formula), balanced.coefficients[index]);
  });

  return {
    balanced,
    reagents: balanced.reagents.map(normalizeFormula),
    products: balanced.products.map(normalizeFormula),
    coefficients,
  };
}

function isUnit(value: string): value is Unit {
  return STOICHIOMETRY_UNITS.includes(value as Unit);
}

function validateAmount(amount: number, label: string): StoichiometryError | null {
  if (!Number.isFinite(amount) || amount <= 0) {
    return error(`${label} must be a finite number greater than zero`, "invalid-amount");
  }
  return null;
}

function validateActualYield(actualYield: number | undefined): StoichiometryError | null {
  if (actualYield === undefined) return null;
  if (!Number.isFinite(actualYield) || actualYield < 0) {
    return error(
      "Actual yield must be a finite number equal to or greater than zero",
      "invalid-yield",
    );
  }
  return null;
}

export function amountToMoles(amount: number, unit: Unit, molarMass: number): number {
  switch (unit) {
    case "mol":
      return amount;
    case "mmol":
      return amount / 1000;
    case "g":
      return amount / molarMass;
    case "kg":
      return (amount * 1000) / molarMass;
  }
}

export function molesToAmount(moles: number, unit: Unit, molarMass: number): number {
  switch (unit) {
    case "mol":
      return moles;
    case "mmol":
      return moles * 1000;
    case "g":
      return moles * molarMass;
    case "kg":
      return (moles * molarMass) / 1000;
  }
}

function measuredReagent(
  input: ReagentInput,
  context: ReactionContext,
): ReagentDetail | StoichiometryError {
  const formula = normalizeFormula(input.formula);
  if (!context.reagents.includes(formula)) {
    return error(
      `'${input.formula}' is not a reagent in this reaction. Reagents: ${context.reagents.join(", ")}`,
      "invalid-species",
    );
  }
  if (!isUnit(input.unit)) {
    return error(`Unsupported unit '${String(input.unit)}'`, "invalid-unit");
  }
  const amountError = validateAmount(input.amount, `Amount for ${formula}`);
  if (amountError) return amountError;

  let molarMass: number;
  try {
    molarMass = molarMassOfSpecies(formula).totalMass;
  } catch (caught) {
    return error(
      `Could not calculate the molar mass of '${formula}': ${
        caught instanceof Error ? caught.message : "unknown formula"
      }`,
      "invalid-species",
    );
  }

  const coefficient = context.coefficients.get(formula);
  if (!coefficient) {
    return error(`Missing stoichiometric coefficient for '${formula}'`, "invalid-equation");
  }

  const inputMol = amountToMoles(input.amount, input.unit, molarMass);
  return {
    formula,
    coefficient,
    molarMass,
    inputAmount: input.amount,
    inputUnit: input.unit,
    inputMol,
    inputMassG: inputMol * molarMass,
    normalizedExtent: inputMol / coefficient,
    isLimiting: false,
    excessMol: 0,
    excessMassG: 0,
  };
}

function targetData(
  formula: string,
  context: ReactionContext,
): { formula: string; coefficient: number; molarMass: number } | StoichiometryError {
  const normalized = normalizeFormula(formula);
  if (!context.products.includes(normalized)) {
    return error(
      `'${formula}' is not a product in this reaction. Products: ${context.products.join(", ")}`,
      "invalid-target",
    );
  }

  const coefficient = context.coefficients.get(normalized);
  if (!coefficient) {
    return error(`Missing stoichiometric coefficient for '${normalized}'`, "invalid-equation");
  }

  try {
    return {
      formula: normalized,
      coefficient,
      molarMass: molarMassOfSpecies(normalized).totalMass,
    };
  } catch (caught) {
    return error(
      `Could not calculate the molar mass of '${normalized}': ${
        caught instanceof Error ? caught.message : "unknown formula"
      }`,
      "invalid-target",
    );
  }
}

function finishCalculation({
  context,
  measured,
  targetFormula,
  actualYield,
}: {
  context: ReactionContext;
  measured: ReagentDetail[];
  targetFormula: string;
  actualYield?: number;
}): StoichiometryResult | StoichiometryError {
  const yieldError = validateActualYield(actualYield);
  if (yieldError) return yieldError;

  const target = targetData(targetFormula, context);
  if ("message" in target) return target;

  const reactionExtent = Math.min(...measured.map((reagent) => reagent.normalizedExtent));
  const limitingReagents = measured
    .filter((reagent) => Math.abs(reagent.normalizedExtent - reactionExtent) <= EPSILON)
    .map((reagent) => reagent.formula);

  const reagentDetails = measured.map((reagent) => {
    const consumedMol = reactionExtent * reagent.coefficient;
    const excessMol = Math.max(0, reagent.inputMol - consumedMol);
    return {
      ...reagent,
      isLimiting: limitingReagents.includes(reagent.formula),
      excessMol,
      excessMassG: excessMol * reagent.molarMass,
    };
  });

  const targetMol = reactionExtent * target.coefficient;
  const targetMassG = targetMol * target.molarMass;
  const percentYield = actualYield === undefined ? null : (actualYield / targetMassG) * 100;
  const assumptions: string[] = [];
  const warnings = [...context.balanced.warnings];
  const provided = new Set(measured.map((reagent) => reagent.formula));
  const omitted = context.reagents.filter((formula) => !provided.has(formula));

  if (omitted.length > 0) {
    assumptions.push(
      `${omitted.join(", ")} ${omitted.length === 1 ? "is" : "are"} assumed in excess.`,
    );
  }
  if (percentYield !== null && percentYield > 100 + EPSILON) {
    warnings.push(
      "Actual yield is above theoretical yield; verify units, purity, and measurement.",
    );
  }

  const steps: ConversionStep[] = measured.map((reagent) => ({
    label: `${reagent.formula} to amount of substance`,
    expression:
      reagent.inputUnit === "mol"
        ? `${reagent.inputAmount} mol`
        : reagent.inputUnit === "mmol"
          ? `${reagent.inputAmount} mmol ÷ 1000`
          : reagent.inputUnit === "kg"
            ? `${reagent.inputAmount} kg × 1000 ÷ ${reagent.molarMass.toFixed(5)} g/mol`
            : `${reagent.inputAmount} g ÷ ${reagent.molarMass.toFixed(5)} g/mol`,
    value: reagent.inputMol,
    unit: "mol",
  }));

  steps.push(
    {
      label: "Reaction extent",
      expression: `min(n ÷ coefficient) = ${reactionExtent.toPrecision(8)}`,
      value: reactionExtent,
      unit: "reaction mol",
    },
    {
      label: `${target.formula} amount`,
      expression: `${reactionExtent.toPrecision(8)} × ${target.coefficient}`,
      value: targetMol,
      unit: "mol",
    },
    {
      label: `${target.formula} theoretical mass`,
      expression: `${targetMol.toPrecision(8)} mol × ${target.molarMass.toFixed(5)} g/mol`,
      value: targetMassG,
      unit: "g",
    },
  );

  if (actualYield !== undefined && percentYield !== null) {
    steps.push({
      label: "Percent yield",
      expression: `${actualYield} g ÷ ${targetMassG.toPrecision(8)} g × 100`,
      value: percentYield,
      unit: "%",
    });
  }

  return {
    balanced: context.balanced,
    mode: measured.length > 1 ? "multi" : "single",
    targetSpecies: target.formula,
    targetCoefficient: target.coefficient,
    targetMolarMass: target.molarMass,
    targetMol,
    targetMassG,
    theoreticalYieldG: targetMassG,
    actualYieldG: actualYield ?? null,
    percentYield,
    limitingReagent: limitingReagents[0],
    limitingReagents,
    reactionExtent,
    reagentDetails,
    steps,
    assumptions,
    warnings,
  };
}

export function calculateStoichiometry(
  equation: string,
  known: ReagentInput,
  targetFormula: string,
  actualYield?: number,
): StoichiometryResult | StoichiometryError {
  const context = getReactionContext(equation);
  if ("message" in context) return context;

  const measured = measuredReagent(known, context);
  if ("message" in measured) return measured;

  return finishCalculation({
    context,
    measured: [measured],
    targetFormula,
    actualYield,
  });
}

export function calculateMultiReagent(
  input: MultiReagentInput,
): StoichiometryResult | StoichiometryError {
  const context = getReactionContext(input.equation);
  if ("message" in context) return context;

  if (input.reagents.length === 0) {
    return error("Add at least one measured reagent", "invalid-species");
  }

  const seen = new Set<string>();
  const measured: ReagentDetail[] = [];
  for (const reagent of input.reagents) {
    const formula = normalizeFormula(reagent.formula);
    if (seen.has(formula)) {
      return error(`Reagent '${formula}' was added more than once`, "duplicate-reagent");
    }
    seen.add(formula);

    const detail = measuredReagent(reagent, context);
    if ("message" in detail) return detail;
    measured.push(detail);
  }

  return finishCalculation({
    context,
    measured,
    targetFormula: input.targetFormula,
    actualYield: input.actualYield,
  });
}
