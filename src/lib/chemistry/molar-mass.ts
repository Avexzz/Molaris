import { ELEMENTS, lookupElement } from "../../data/elements";
import type { ChemicalElement } from "../../data/types";
import { parseFormula } from "./formula-parser";
import type { ParsedTerm, ParsedFormula, MolarMassResult, MolarMassComposition } from "./types";
export type { MolarMassResult } from "./types";

function getEffectiveMass(el: ChemicalElement): number {
  if (el.atomicWeight !== null) return el.atomicWeight;
  if (el.referenceMassNumber !== undefined) return el.referenceMassNumber;
  return 0;
}

function collectAtoms(
  terms: ParsedTerm[],
  multiplier: number,
  acc: Map<string, number>,
  warnings: string[],
): void {
  for (const term of terms) {
    if (term.kind === "element") {
      const el = lookupElement(term.symbol);
      if (!el) {
        throw new Error(`Unknown element symbol: '${term.symbol}'`);
      }
      const count = term.multiplier * multiplier;
      const existing = acc.get(term.symbol) ?? 0;
      acc.set(term.symbol, existing + count);
      if (el.atomicWeight === null && el.referenceMassNumber !== undefined) {
        const warn = `${el.symbol} (${el.name}): using reference isotope mass number ${el.referenceMassNumber} (no standard atomic weight)`;
        if (!warnings.includes(warn)) warnings.push(warn);
      }
    } else if (term.kind === "group") {
      collectAtoms(term.sequence, multiplier * term.multiplier, acc, warnings);
    }
  }
}

function evaluateTermCount(term: ParsedTerm): number {
  if (term.kind === "element") return term.multiplier;
  let inner = 0;
  for (const t of term.sequence) {
    inner += evaluateTermCount(t);
  }
  return inner * term.multiplier;
}

function buildNormalizedFormula(term: ParsedTerm): string {
  if (term.kind === "element") {
    return term.multiplier > 1 ? `${term.symbol}${term.multiplier}` : term.symbol;
  }
  const inner = term.sequence.map(buildNormalizedFormula).join("");
  return `(${inner})${term.multiplier > 1 ? term.multiplier : ""}`;
}

function buildNormalizedSegment(coefficient: number, sequence: ParsedTerm[]): string {
  const body = sequence.map(buildNormalizedFormula).join("");
  return coefficient > 1 ? `${coefficient}${body}` : body;
}

function buildNormalizedAst(ast: ParsedFormula): string {
  if ("kind" in ast && ast.kind === "hydrate") {
    return `${buildNormalizedSegment(ast.left.coefficient, ast.left.sequence)}${ast.dot}${buildNormalizedSegment(ast.right.coefficient, ast.right.sequence)}`;
  }
  const segment = ast as { coefficient: number; sequence: ParsedTerm[] };
  return buildNormalizedSegment(segment.coefficient, segment.sequence);
}

export function calculateMolarMass(formula: string): MolarMassResult {
  const { ast } = parseFormula(formula);
  const warnings: string[] = [];
  const atomCounts = new Map<string, number>();

  if ("kind" in ast && ast.kind === "hydrate") {
    collectAtoms(ast.left.sequence, ast.left.coefficient, atomCounts, warnings);
    collectAtoms(ast.right.sequence, ast.right.coefficient, atomCounts, warnings);
  } else {
    const segment = ast as { coefficient: number; sequence: ParsedTerm[] };
    collectAtoms(segment.sequence, segment.coefficient, atomCounts, warnings);
  }

  const normalizedFormula = buildNormalizedAst(ast);

  const composition: MolarMassComposition[] = [];
  let totalMass = 0;

  for (const [symbol, count] of atomCounts) {
    const el = lookupElement(symbol);
    if (!el) throw new Error(`Unknown element symbol: '${symbol}'`);

    const atomicMass = getEffectiveMass(el);
    const subtotal = atomicMass * count;
    totalMass += subtotal;

    composition.push({
      symbol: el.symbol,
      name: el.name,
      atomicMass,
      atomCount: count,
      subtotal,
      massPercentage: 0,
      usesReferenceMass: el.atomicWeight === null && el.referenceMassNumber !== undefined,
    });
  }

  for (const item of composition) {
    item.massPercentage = totalMass > 0 ? (item.subtotal / totalMass) * 100 : 0;
  }

  composition.sort((a, b) => {
    const numA = ELEMENTS.find((e) => e.symbol === a.symbol)?.atomicNumber ?? 0;
    const numB = ELEMENTS.find((e) => e.symbol === b.symbol)?.atomicNumber ?? 0;
    return numA - numB;
  });

  return { normalizedFormula, totalMass, composition, warnings };
}
