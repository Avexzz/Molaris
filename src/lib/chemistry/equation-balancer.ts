/**
 * Chemical equation balancer using exact BigInt arithmetic.
 *
 * Algorithm: build a stoichiometric matrix, find its null space via
 * Gaussian elimination over rationals (BigInt numerator/denominator),
 * then scale to the smallest positive integer coefficients.
 */

import { parseFormula } from "./formula-parser";
import { parseChargedSpecies, formatChargedSpecies } from "./ionic-species";
import type { ParsedTerm, ParsedFormula } from "./types";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type EquationSide = "reagent" | "product";

export type SpeciesInfo = {
  formula: string;
  side: EquationSide;
  elementCounts: Map<string, number>;
  charge: number;
};

export type BalancedResult = {
  original: string;
  normalized: string;
  reagents: string[];
  products: string[];
  coefficients: number[];
  elements: string[];
  leftCounts: Map<string, number>;
  rightCounts: Map<string, number>;
  isConserved: boolean;
  warnings: string[];
  durationMs: number;
};

export type EquationError = {
  message: string;
};

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const MAX_INPUT_LENGTH = 500;
const MAX_SPECIES = 30;
const MAX_ELEMENTS = 50;
const MAX_COEFFICIENT = 10000;

// ---------------------------------------------------------------------------
// Helpers: collect atoms from AST
// ---------------------------------------------------------------------------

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

function buildNormalizedTerm(term: ParsedTerm): string {
  if (term.kind === "element") {
    return term.multiplier > 1 ? `${term.symbol}${term.multiplier}` : term.symbol;
  }
  const inner = term.sequence.map(buildNormalizedTerm).join("");
  return `(${inner})${term.multiplier > 1 ? term.multiplier : ""}`;
}

function buildNormalizedFormula(ast: ParsedFormula): string {
  if ("kind" in ast && ast.kind === "hydrate") {
    const left = ast.left.sequence.map(buildNormalizedTerm).join("");
    const right = ast.right.sequence.map(buildNormalizedTerm).join("");
    return `${left}${ast.dot}${right}`;
  }
  const seg = ast as { coefficient: number; sequence: ParsedTerm[] };
  return seg.sequence.map(buildNormalizedTerm).join("");
}

// ---------------------------------------------------------------------------
// Equation parsing
// ---------------------------------------------------------------------------

function splitEquation(input: string):
  | {
      leftStr: string;
      rightStr: string;
      arrow: string;
    }
  | EquationError {
  const trimmed = input.trim();
  if (!trimmed) return { message: "Empty equation" };

  const arrowPatterns: Array<{ pattern: string; label: string }> = [
    { pattern: "\u21CC", label: "\u21CC" },
    { pattern: "=>", label: "=>" },
    { pattern: "\u2192", label: "\u2192" },
    { pattern: "->", label: "->" },
  ];

  let firstMatch: { index: number; length: number; label: string } | null = null;
  let matchCount = 0;
  let detectedArrows: string[] = [];

  for (const { pattern, label } of arrowPatterns) {
    const idx = trimmed.indexOf(pattern);
    if (idx !== -1) {
      matchCount++;
      detectedArrows.push(label);
      if (!firstMatch || idx < firstMatch.index) {
        firstMatch = { index: idx, length: pattern.length, label };
      }
    }
  }

  // Also check single "=" but not "=>" or "->"
  if (matchCount === 0) {
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx !== -1) {
      matchCount = 1;
      detectedArrows = ["="];
      firstMatch = { index: eqIdx, length: 1, label: "=" };
    }
  }

  if (matchCount === 0) return { message: "No arrow found. Use ->, =>, =, →, or ⇌" };
  if (matchCount > 1) {
    return { message: `Multiple arrows found: ${detectedArrows.join(", ")}. Use only one.` };
  }

  if (!firstMatch) return { message: "No arrow found" };

  const leftStr = trimmed.slice(0, firstMatch.index).trim();
  const rightStr = trimmed.slice(firstMatch.index + firstMatch.length).trim();

  if (!leftStr) return { message: "No reagents (left side is empty)" };
  if (!rightStr) return { message: "No products (right side is empty)" };

  return { leftStr, rightStr, arrow: firstMatch.label };
}

function splitSpecies(sideStr: string): string[] | EquationError {
  // A '+' only separates species when it has whitespace before it. A '+'
  // glued directly onto the previous character (Na+, Fe^2+) is a charge, not
  // a separator — chemists always write the separator with surrounding
  // spaces, so this stays unambiguous.
  const parts = sideStr.split(/(?<=\s)\+\s*/);
  const result: string[] = [];
  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) return { message: "Empty species in equation" };
    result.push(trimmed);
  }
  return result;
}

function stripUserCoefficient(raw: string): string | EquationError {
  const value = raw.trim();
  const match = value.match(/^([+-]?\d+(?:\.\d+)?)\s*(.*)$/);
  if (!match) return value;

  const coefficientText = match[1];
  const formula = match[2].trim();

  if (coefficientText.startsWith("-")) {
    return { message: "Equation coefficients cannot be negative" };
  }
  if (coefficientText.startsWith("+")) {
    return { message: "Do not prefix equation coefficients with '+'" };
  }
  if (coefficientText.includes(".")) {
    return { message: "Equation coefficients must be whole numbers" };
  }
  if (Number(coefficientText) === 0) {
    return { message: "Equation coefficients cannot be zero" };
  }
  if (!formula) {
    return { message: "Missing chemical formula after coefficient" };
  }

  return formula;
}

// ---------------------------------------------------------------------------
// Null space via Gaussian elimination (BigInt exact arithmetic)
// ---------------------------------------------------------------------------

type BigFraction = { num: bigint; den: bigint };

function bf(n: bigint, d: bigint = 1n): BigFraction {
  if (d === 0n) throw new Error("Division by zero");
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  const g = gcdBigInt(n < 0n ? -n : n, d);
  return { num: n / g, den: d / g };
}

function bfAdd(a: BigFraction, b: BigFraction): BigFraction {
  return bf(a.num * b.den + b.num * a.den, a.den * b.den);
}

function bfMul(a: BigFraction, b: BigFraction): BigFraction {
  return bf(a.num * b.num, a.den * b.den);
}

function bfNeg(a: BigFraction): BigFraction {
  return { num: -a.num, den: a.den };
}

function bfIsZero(a: BigFraction): boolean {
  return a.num === 0n;
}

function gcdBigInt(a: bigint, b: bigint): bigint {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b !== 0n) {
    const t = b;
    b = a % b;
    a = t;
  }
  return a === 0n ? 1n : a;
}

function lcmBigInt(a: bigint, b: bigint): bigint {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  return (a / gcdBigInt(a, b)) * b;
}

/**
 * Find the null space of a matrix over BigFraction.
 * Returns an array of basis vectors (each as BigFraction[]).
 * The matrix is rows × cols.
 */
function nullSpace(matrix: BigFraction[][]): BigFraction[][] {
  const rows = matrix.length;
  if (rows === 0) return [];
  const cols = matrix[0].length;

  // Augmented matrix (we track column pivots)
  const mat: BigFraction[][] = matrix.map((r) => [...r]);
  const pivotCols: number[] = [];
  let row = 0;

  for (let col = 0; col < cols && row < rows; col++) {
    // Find pivot
    let pivotRow = -1;
    for (let r = row; r < rows; r++) {
      if (!bfIsZero(mat[r][col])) {
        pivotRow = r;
        break;
      }
    }
    if (pivotRow === -1) continue;

    // Swap rows
    [mat[row], mat[pivotRow]] = [mat[pivotRow], mat[row]];

    // Scale pivot row
    const pivot = mat[row][col];
    for (let c = col; c < cols; c++) {
      mat[row][c] = bfDiv(mat[row][c], pivot);
    }

    // Eliminate
    for (let r = 0; r < rows; r++) {
      if (r === row) continue;
      if (bfIsZero(mat[r][col])) continue;
      const factor = mat[r][col];
      for (let c = col; c < cols; c++) {
        mat[r][c] = bfSub(mat[r][c], bfMul(factor, mat[row][c]));
      }
    }

    pivotCols.push(col);
    row++;
  }

  // Find free columns
  const freeCols: number[] = [];
  for (let c = 0; c < cols; c++) {
    if (!pivotCols.includes(c)) freeCols.push(c);
  }

  if (freeCols.length === 0) return [];

  const basis: BigFraction[][] = [];

  for (const freeCol of freeCols) {
    const vec: BigFraction[] = Array.from({ length: cols }, () => bf(0n));
    vec[freeCol] = bf(1n);

    for (let i = 0; i < pivotCols.length; i++) {
      const pc = pivotCols[i];
      // Find which row corresponds to this pivot
      // After RREF, row i has pivot at pivotCols[i]
      if (i < row) {
        vec[pc] = bfNeg(mat[i][freeCol]);
      }
    }

    basis.push(vec);
  }

  return basis;
}

function bfDiv(a: BigFraction, b: BigFraction): BigFraction {
  return bfMul(a, bf(b.den, b.num));
}

function bfSub(a: BigFraction, b: BigFraction): BigFraction {
  return bfAdd(a, bfNeg(b));
}

// ---------------------------------------------------------------------------
// Main balancer
// ---------------------------------------------------------------------------

export function balanceEquation(input: string): BalancedResult | EquationError {
  const t0 = performance.now();

  if (!input || !input.trim()) {
    return { message: "Empty equation" };
  }
  if (input.trim().length > MAX_INPUT_LENGTH) {
    return { message: `Input exceeds maximum length of ${MAX_INPUT_LENGTH} characters` };
  }

  // Split equation
  const split = splitEquation(input);
  if ("message" in split) return split;
  const { leftStr, rightStr, arrow } = split;

  // Split species
  const leftParts = splitSpecies(leftStr);
  if (!Array.isArray(leftParts)) return leftParts;
  const rightParts = splitSpecies(rightStr);
  if (!Array.isArray(rightParts)) return rightParts;

  if (leftParts.length + rightParts.length > MAX_SPECIES) {
    return { message: `Too many species (max ${MAX_SPECIES})` };
  }

  // Parse each species, stripping any user-provided leading coefficient
  const allSpecies: SpeciesInfo[] = [];
  const warnings: string[] = [];

  for (const rawFormula of leftParts) {
    const stripped = stripUserCoefficient(rawFormula);
    if (typeof stripped !== "string") {
      return { message: `Error in reagent '${rawFormula}': ${stripped.message}` };
    }
    const charged = parseChargedSpecies(stripped);
    if ("message" in charged) {
      return { message: `Error in reagent '${rawFormula}': ${charged.message}` };
    }
    if (charged.isElectron) {
      allSpecies.push({
        formula: "e-",
        side: "reagent",
        elementCounts: new Map(),
        charge: charged.charge,
      });
      continue;
    }
    try {
      const { ast } = parseFormula(charged.formula);
      const elementCounts = collectAtomsFromAst(ast);
      const formula = formatChargedSpecies(charged.formula, charged.charge);
      allSpecies.push({ formula, side: "reagent", elementCounts, charge: charged.charge });
    } catch (e) {
      return {
        message: `Error in reagent '${rawFormula}': ${
          e instanceof Error ? e.message : "parse error"
        }`,
      };
    }
  }

  for (const rawFormula of rightParts) {
    const stripped = stripUserCoefficient(rawFormula);
    if (typeof stripped !== "string") {
      return { message: `Error in product '${rawFormula}': ${stripped.message}` };
    }
    const charged = parseChargedSpecies(stripped);
    if ("message" in charged) {
      return { message: `Error in product '${rawFormula}': ${charged.message}` };
    }
    if (charged.isElectron) {
      allSpecies.push({
        formula: "e-",
        side: "product",
        elementCounts: new Map(),
        charge: charged.charge,
      });
      continue;
    }
    try {
      const { ast } = parseFormula(charged.formula);
      const elementCounts = collectAtomsFromAst(ast);
      const formula = formatChargedSpecies(charged.formula, charged.charge);
      allSpecies.push({ formula, side: "product", elementCounts, charge: charged.charge });
    } catch (e) {
      return {
        message: `Error in product '${rawFormula}': ${
          e instanceof Error ? e.message : "parse error"
        }`,
      };
    }
  }

  // Collect all elements
  const elementSet = new Set<string>();
  for (const sp of allSpecies) {
    for (const el of sp.elementCounts.keys()) {
      elementSet.add(el);
    }
  }
  const elements = [...elementSet].sort();

  if (elements.length > MAX_ELEMENTS) {
    return { message: `Too many distinct elements (max ${MAX_ELEMENTS})` };
  }

  // Check: each element must appear on both sides
  const leftElements = new Set<string>();
  const rightElements = new Set<string>();
  for (const sp of allSpecies) {
    for (const el of sp.elementCounts.keys()) {
      if (sp.side === "reagent") leftElements.add(el);
      else rightElements.add(el);
    }
  }
  for (const el of elements) {
    if (!leftElements.has(el)) {
      return { message: `Element '${el}' appears only in products, not in reagents` };
    }
    if (!rightElements.has(el)) {
      return { message: `Element '${el}' appears only in reagents, not in products` };
    }
  }

  // Build stoichiometric matrix
  // Rows = elements plus one charge-conservation row, columns = species
  // Reagent species: positive counts
  // Product species: negative counts (so null space gives balance)
  const nRows = elements.length;
  const nCols = allSpecies.length;

  const mat: BigFraction[][] = [];
  for (let i = 0; i < nRows; i++) {
    const row: BigFraction[] = [];
    for (let j = 0; j < nCols; j++) {
      const count = allSpecies[j].elementCounts.get(elements[i]) ?? 0;
      const sign = allSpecies[j].side === "reagent" ? 1n : -1n;
      row.push(bf(BigInt(count) * sign));
    }
    mat.push(row);
  }

  const chargeRow: BigFraction[] = [];
  for (let j = 0; j < nCols; j++) {
    const sign = allSpecies[j].side === "reagent" ? 1n : -1n;
    chargeRow.push(bf(BigInt(allSpecies[j].charge) * sign));
  }
  mat.push(chargeRow);

  // Find null space
  const basis = nullSpace(mat);

  if (basis.length === 0) {
    return { message: "This equation cannot be balanced" };
  }

  if (basis.length > 1) {
    return {
      message: "Underdetermined system: this equation has multiple independent balancing solutions",
    };
  }

  // Take the first (and only) basis vector
  const rawCoeffs = basis[0];

  // Check all coefficients have the same sign
  // We need all positive. If some are negative, flip the whole vector.
  let hasPositive = false;
  let hasNegative = false;
  for (const c of rawCoeffs) {
    if (c.num > 0n) hasPositive = true;
    if (c.num < 0n) hasNegative = true;
  }

  if (hasPositive && hasNegative) {
    return { message: "This equation cannot be balanced" };
  }

  // Convert to integers: multiply by LCM of denominators
  let lcm = 1n;
  for (const c of rawCoeffs) {
    lcm = lcmBigInt(lcm, c.den);
  }

  let intCoeffs = rawCoeffs.map((c) => {
    const v = (c.num * lcm) / c.den;
    return v < 0n ? -v : v;
  });

  // Simplify by GCD
  let g = intCoeffs[0];
  for (let i = 1; i < intCoeffs.length; i++) {
    g = gcdBigInt(g, intCoeffs[i]);
  }
  if (g > 1n) {
    intCoeffs = intCoeffs.map((c) => c / g);
  }

  // Validate: no zero coefficients, all positive
  for (let i = 0; i < intCoeffs.length; i++) {
    if (intCoeffs[i] <= 0n) {
      return { message: "This equation cannot be balanced" };
    }
    if (intCoeffs[i] > BigInt(MAX_COEFFICIENT)) {
      return { message: `Coefficients exceed maximum of ${MAX_COEFFICIENT}` };
    }
  }

  // Verify conservation
  const leftCounts = new Map<string, number>();
  const rightCounts = new Map<string, number>();
  let leftCharge = 0;
  let rightCharge = 0;
  for (let j = 0; j < allSpecies.length; j++) {
    const coeff = Number(intCoeffs[j]);
    for (const [el, count] of allSpecies[j].elementCounts) {
      if (allSpecies[j].side === "reagent") {
        leftCounts.set(el, (leftCounts.get(el) ?? 0) + count * coeff);
      } else {
        rightCounts.set(el, (rightCounts.get(el) ?? 0) + count * coeff);
      }
    }
    const chargeContribution = allSpecies[j].charge * coeff;
    if (allSpecies[j].side === "reagent") leftCharge += chargeContribution;
    else rightCharge += chargeContribution;
  }

  const hasCharge = allSpecies.some((s) => s.charge !== 0);
  if (hasCharge) {
    leftCounts.set("±", leftCharge);
    rightCounts.set("±", rightCharge);
    elements.push("±");
  }

  let isConserved = true;
  for (const el of elements) {
    if ((leftCounts.get(el) ?? 0) !== (rightCounts.get(el) ?? 0)) {
      isConserved = false;
      break;
    }
  }

  // Build normalized equation string
  const leftFormulas = allSpecies
    .filter((s) => s.side === "reagent")
    .map((s, i) => {
      const coeff = Number(intCoeffs[i]);
      return coeff > 1 ? `${coeff}${s.formula}` : s.formula;
    });
  const rightFormulas = allSpecies
    .filter((s) => s.side === "product")
    .map((s, i) => {
      const idx = allSpecies.filter((ss) => ss.side === "reagent").length + i;
      const coeff = Number(intCoeffs[idx]);
      return coeff > 1 ? `${coeff}${s.formula}` : s.formula;
    });

  const normalized = `${leftFormulas.join(" + ")} ${arrow} ${rightFormulas.join(" + ")}`;

  const durationMs = performance.now() - t0;

  return {
    original: input.trim(),
    normalized,
    reagents: allSpecies.filter((s) => s.side === "reagent").map((s) => s.formula),
    products: allSpecies.filter((s) => s.side === "product").map((s) => s.formula),
    coefficients: intCoeffs.map(Number),
    elements,
    leftCounts,
    rightCounts,
    isConserved,
    warnings,
    durationMs,
  };
}
