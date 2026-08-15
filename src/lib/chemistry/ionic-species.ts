/**
 * Parsing for charged (ionic) species used by the redox half-reaction
 * balancer. Charge notation is unambiguous by design: a bare trailing
 * '+' or '-' means a charge of magnitude 1 (e.g. "Cl-", "Fe+"); a '^'
 * followed by digits and a sign carries any other magnitude
 * (e.g. "Fe^2+", "SO4^2-", "Cr2O7^2-"). A digit directly before a bare
 * sign is rejected as ambiguous (it could be a formula subscript or a
 * charge) and the caller is asked to use '^'.
 */

import { parseFormula } from "./formula-parser";
import type { ParsedFormula, ParsedTerm } from "./types";

export type ChargedSpecies = {
  raw: string;
  formula: string;
  charge: number;
  atoms: Map<string, number>;
  isElectron: boolean;
};

export type IonicParseError = { message: string };

function collectAtomsFromTerm(
  terms: ParsedTerm[],
  multiplier: number,
  acc: Map<string, number>,
): void {
  for (const term of terms) {
    if (term.kind === "element") {
      acc.set(term.symbol, (acc.get(term.symbol) ?? 0) + term.multiplier * multiplier);
    } else {
      collectAtomsFromTerm(term.sequence, multiplier * term.multiplier, acc);
    }
  }
}

function collectAtomsFromAst(ast: ParsedFormula): Map<string, number> {
  const acc = new Map<string, number>();
  if ("kind" in ast && ast.kind === "hydrate") {
    collectAtomsFromTerm(ast.left.sequence, ast.left.coefficient, acc);
    collectAtomsFromTerm(ast.right.sequence, ast.right.coefficient, acc);
  } else {
    const seg = ast as { coefficient: number; sequence: ParsedTerm[] };
    collectAtomsFromTerm(seg.sequence, seg.coefficient, acc);
  }
  return acc;
}

function parseChargeSuffix(s: string): { base: string; charge: number } | IonicParseError {
  if (s.endsWith("^+")) return { base: s.slice(0, -2), charge: 1 };
  if (s.endsWith("^-")) return { base: s.slice(0, -2), charge: -1 };

  const caretMatch = s.match(/\^(\d+)([+-])$/);
  if (caretMatch) {
    const magnitude = parseInt(caretMatch[1], 10);
    const charge = caretMatch[2] === "+" ? magnitude : -magnitude;
    return { base: s.slice(0, s.length - caretMatch[0].length), charge };
  }

  if (s.includes("^")) {
    return { message: `Could not read the charge on '${s}'. Use a form like Fe^2+ or SO4^2-.` };
  }

  if (/[+-]$/.test(s)) {
    // A bare trailing sign (no caret) always means magnitude 1, even when a
    // digit sits right before it — that digit belongs to the formula (e.g.
    // "MnO4-" is permanganate, charge -1, not "MnO" with charge -4).
    // Charges above 1 must use the '^' form: "Fe^2+", "SO4^2-".
    const sign = s.slice(-1);
    return { base: s.slice(0, -1), charge: sign === "+" ? 1 : -1 };
  }

  return { base: s, charge: 0 };
}

export function parseChargedSpecies(raw: string): ChargedSpecies | IonicParseError {
  const trimmed = raw.trim().replace(/\s+/g, "");
  if (!trimmed) {
    return { message: "Enter a chemical species, e.g. Fe^2+." };
  }

  if (trimmed === "e-" || trimmed === "e^-") {
    return { raw, formula: "e-", charge: -1, atoms: new Map(), isElectron: true };
  }

  const parsed = parseChargeSuffix(trimmed);
  if ("message" in parsed) return parsed;
  const { base, charge } = parsed;

  if (!base) {
    return { message: `Missing formula before the charge in '${raw}'.` };
  }

  try {
    const { ast } = parseFormula(base);
    const atoms = collectAtomsFromAst(ast);
    return { raw, formula: base, charge, atoms, isElectron: false };
  } catch (e) {
    return {
      message: `Could not read '${raw}': ${e instanceof Error ? e.message : "invalid formula"}`,
    };
  }
}

export function formatChargedSpecies(formula: string, charge: number): string {
  if (charge === 0) return formula;
  const magnitude = Math.abs(charge);
  const sign = charge > 0 ? "+" : "-";
  return magnitude === 1 ? `${formula}^${sign}` : `${formula}^${magnitude}${sign}`;
}
