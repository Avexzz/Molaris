/**
 * Local GHS hazard dataset for common bench reagents.
 *
 * This exists so a recipe can warn *before* the user starts pouring: acid into
 * water rather than the reverse, a hygroscopic solid that needs a dry balance,
 * a strong base whose dissolution boils the beaker. Nothing here is a
 * substitute for the supplier's safety data sheet, and the UI says so.
 *
 * Hazard traits are the machine-readable part the prep engine reasons over;
 * pictograms and H/P phrases are for display. Keys are normalized formulas as
 * produced by `calculateMolarMass().normalizedFormula`.
 */

export type GhsPictogram =
  | "explosive"
  | "flammable"
  | "oxidizing"
  | "compressed-gas"
  | "corrosive"
  | "toxic"
  | "harmful"
  | "health-hazard"
  | "environmental";

/**
 * Traits the prep engine acts on. Everything here changes the generated
 * procedure or raises a warning — nothing is decorative.
 */
export type HazardTraits = {
  /** Concentrated acid: dilution must go acid-into-water. */
  concentratedAcid?: boolean;
  /** Strong base: dissolution is strongly exothermic. */
  strongBase?: boolean;
  /** Dissolving or diluting releases significant heat. */
  exothermic?: boolean;
  /** Absorbs atmospheric water; mass drifts on the balance. */
  hygroscopic?: boolean;
  /** Absorbs enough water to liquefy; cannot be weighed as a dry solid. */
  deliquescent?: boolean;
  /** Loses water of hydration on standing; assay drifts. */
  effloresces?: boolean;
  /** Light-sensitive: store and prepare in amber glass. */
  lightSensitive?: boolean;
  /** Volatile enough to require a fume hood. */
  volatile?: boolean;
  /** Strong oxidizer: keep away from organics and reducing agents. */
  oxidizer?: boolean;
  /** Acutely toxic. */
  toxic?: boolean;
  /** Reacts violently with water. */
  waterReactive?: boolean;
  /** Not a primary standard — solutions need titrimetric standardization. */
  requiresStandardization?: boolean;
};

export type GhsEntry = {
  /** Normalized formula, as produced by the molar-mass engine. */
  formula: string;
  name: string;
  pictograms: GhsPictogram[];
  /** GHS hazard statement codes, e.g. "H314". */
  hazardStatements: string[];
  /** GHS precautionary statement codes, e.g. "P280". */
  precautionaryStatements: string[];
  traits: HazardTraits;
};

const ENTRIES: GhsEntry[] = [
  {
    formula: "HCl",
    name: "Hydrochloric acid",
    pictograms: ["corrosive", "harmful"],
    hazardStatements: ["H290", "H314", "H335"],
    precautionaryStatements: ["P260", "P280", "P303+P361+P353", "P305+P351+P338"],
    traits: {
      concentratedAcid: true,
      exothermic: true,
      volatile: true,
      requiresStandardization: true,
    },
  },
  {
    formula: "H2SO4",
    name: "Sulfuric acid",
    pictograms: ["corrosive"],
    hazardStatements: ["H290", "H314"],
    precautionaryStatements: ["P260", "P280", "P303+P361+P353", "P305+P351+P338"],
    traits: {
      concentratedAcid: true,
      exothermic: true,
      hygroscopic: true,
      requiresStandardization: true,
    },
  },
  {
    formula: "HNO3",
    name: "Nitric acid",
    pictograms: ["corrosive", "oxidizing"],
    hazardStatements: ["H272", "H290", "H314"],
    precautionaryStatements: ["P210", "P280", "P303+P361+P353"],
    traits: {
      concentratedAcid: true,
      exothermic: true,
      oxidizer: true,
      lightSensitive: true,
      volatile: true,
      requiresStandardization: true,
    },
  },
  {
    formula: "H3PO4",
    name: "Phosphoric acid",
    pictograms: ["corrosive"],
    hazardStatements: ["H290", "H314"],
    precautionaryStatements: ["P280", "P305+P351+P338"],
    traits: { concentratedAcid: true, hygroscopic: true, requiresStandardization: true },
  },
  {
    formula: "CH3COOH",
    name: "Acetic acid",
    pictograms: ["corrosive", "flammable"],
    hazardStatements: ["H226", "H290", "H314"],
    precautionaryStatements: ["P210", "P280", "P303+P361+P353"],
    traits: { concentratedAcid: true, volatile: true, requiresStandardization: true },
  },
  {
    formula: "NaOH",
    name: "Sodium hydroxide",
    pictograms: ["corrosive"],
    hazardStatements: ["H290", "H314"],
    precautionaryStatements: ["P260", "P280", "P301+P330+P331", "P305+P351+P338"],
    traits: {
      strongBase: true,
      exothermic: true,
      hygroscopic: true,
      deliquescent: true,
      requiresStandardization: true,
    },
  },
  {
    formula: "KOH",
    name: "Potassium hydroxide",
    pictograms: ["corrosive", "harmful"],
    hazardStatements: ["H290", "H302", "H314"],
    precautionaryStatements: ["P260", "P280", "P301+P330+P331"],
    traits: {
      strongBase: true,
      exothermic: true,
      hygroscopic: true,
      deliquescent: true,
      requiresStandardization: true,
    },
  },
  {
    formula: "NH3",
    name: "Ammonia solution",
    pictograms: ["corrosive", "harmful", "environmental"],
    hazardStatements: ["H314", "H335", "H400"],
    precautionaryStatements: ["P261", "P273", "P280", "P305+P351+P338"],
    traits: { volatile: true, requiresStandardization: true },
  },
  {
    formula: "NaCl",
    name: "Sodium chloride",
    pictograms: [],
    hazardStatements: [],
    precautionaryStatements: [],
    traits: {},
  },
  {
    formula: "KCl",
    name: "Potassium chloride",
    pictograms: [],
    hazardStatements: [],
    precautionaryStatements: [],
    traits: {},
  },
  {
    formula: "Na2CO3",
    name: "Sodium carbonate",
    pictograms: ["harmful"],
    hazardStatements: ["H319"],
    precautionaryStatements: ["P280", "P305+P351+P338"],
    traits: { hygroscopic: true },
  },
  {
    formula: "NaHCO3",
    name: "Sodium bicarbonate",
    pictograms: [],
    hazardStatements: [],
    precautionaryStatements: [],
    traits: {},
  },
  {
    formula: "KHC8H4O4",
    name: "Potassium hydrogen phthalate",
    pictograms: [],
    hazardStatements: [],
    precautionaryStatements: [],
    traits: {},
  },
  {
    formula: "CuSO4·5H2O",
    name: "Copper(II) sulfate pentahydrate",
    pictograms: ["harmful", "environmental"],
    hazardStatements: ["H302", "H315", "H319", "H410"],
    precautionaryStatements: ["P273", "P280", "P302+P352"],
    traits: { effloresces: true },
  },
  {
    formula: "CuSO4",
    name: "Copper(II) sulfate (anhydrous)",
    pictograms: ["harmful", "environmental"],
    hazardStatements: ["H302", "H315", "H319", "H410"],
    precautionaryStatements: ["P273", "P280"],
    traits: { hygroscopic: true },
  },
  {
    formula: "KMnO4",
    name: "Potassium permanganate",
    pictograms: ["oxidizing", "harmful", "environmental"],
    hazardStatements: ["H272", "H302", "H410"],
    precautionaryStatements: ["P210", "P220", "P273"],
    traits: {
      oxidizer: true,
      lightSensitive: true,
      requiresStandardization: true,
    },
  },
  {
    formula: "K2Cr2O7",
    name: "Potassium dichromate",
    pictograms: ["oxidizing", "toxic", "health-hazard", "environmental", "corrosive"],
    hazardStatements: ["H272", "H301", "H317", "H340", "H350", "H410"],
    precautionaryStatements: ["P201", "P210", "P273", "P280", "P308+P313"],
    traits: { oxidizer: true, toxic: true },
  },
  {
    formula: "AgNO3",
    name: "Silver nitrate",
    pictograms: ["oxidizing", "corrosive", "environmental"],
    hazardStatements: ["H272", "H290", "H314", "H410"],
    precautionaryStatements: ["P210", "P273", "P280", "P305+P351+P338"],
    traits: { oxidizer: true, lightSensitive: true },
  },
  {
    formula: "I2",
    name: "Iodine",
    pictograms: ["harmful", "health-hazard", "environmental"],
    hazardStatements: ["H302", "H312", "H315", "H319", "H332", "H372", "H400"],
    precautionaryStatements: ["P273", "P280", "P302+P352"],
    traits: { volatile: true, lightSensitive: true, requiresStandardization: true },
  },
  {
    formula: "Na2S2O3·5H2O",
    name: "Sodium thiosulfate pentahydrate",
    pictograms: [],
    hazardStatements: [],
    precautionaryStatements: [],
    traits: { effloresces: true, requiresStandardization: true },
  },
  {
    formula: "H2O2",
    name: "Hydrogen peroxide",
    pictograms: ["oxidizing", "corrosive", "harmful"],
    hazardStatements: ["H271", "H302", "H314", "H332"],
    precautionaryStatements: ["P210", "P220", "P280", "P305+P351+P338"],
    traits: { oxidizer: true, lightSensitive: true, requiresStandardization: true },
  },
  {
    formula: "CaCl2",
    name: "Calcium chloride",
    pictograms: ["harmful"],
    hazardStatements: ["H319"],
    precautionaryStatements: ["P280", "P305+P351+P338"],
    traits: { hygroscopic: true, deliquescent: true, exothermic: true },
  },
  {
    formula: "NaNO3",
    name: "Sodium nitrate",
    pictograms: ["oxidizing", "harmful"],
    hazardStatements: ["H272", "H319"],
    precautionaryStatements: ["P210", "P220", "P280"],
    traits: { oxidizer: true, hygroscopic: true },
  },
  {
    formula: "EDTA",
    name: "EDTA disodium salt",
    pictograms: ["harmful"],
    hazardStatements: ["H319", "H332"],
    precautionaryStatements: ["P280", "P305+P351+P338"],
    traits: {},
  },
  {
    formula: "C2H6O",
    name: "Ethanol",
    pictograms: ["flammable", "harmful"],
    hazardStatements: ["H225", "H319"],
    precautionaryStatements: ["P210", "P233", "P280"],
    traits: { volatile: true },
  },
  {
    formula: "CH4O",
    name: "Methanol",
    pictograms: ["flammable", "toxic", "health-hazard"],
    hazardStatements: ["H225", "H301", "H311", "H331", "H370"],
    precautionaryStatements: ["P210", "P233", "P280", "P302+P352"],
    traits: { volatile: true, toxic: true },
  },
];

const INDEX = new Map<string, GhsEntry>();
for (const entry of ENTRIES) {
  INDEX.set(normalizeKey(entry.formula), entry);
}

function normalizeKey(formula: string): string {
  // The tokenizer accepts "·", "*", ".", "•" and "⋅" as the hydrate separator
  // and the molar-mass engine normalizes them all back to "·". Strip every
  // variant plus whitespace so a lookup works on raw user input too.
  return formula.replace(/[·*.•⋅\s]/g, "").toLowerCase();
}

export const GHS_ENTRIES: readonly GhsEntry[] = ENTRIES;

/** Hazard entry for a formula, or undefined when the reagent is not catalogued. */
export function lookupHazard(formula: string): GhsEntry | undefined {
  return INDEX.get(normalizeKey(formula));
}

/** Traits for a formula, defaulting to "nothing known" rather than throwing. */
export function hazardTraits(formula: string): HazardTraits {
  return lookupHazard(formula)?.traits ?? {};
}

/** True when a solid's mass cannot be trusted on an open balance. */
export function needsDryHandling(traits: HazardTraits): boolean {
  return Boolean(traits.hygroscopic || traits.deliquescent || traits.effloresces);
}
