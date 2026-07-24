import type { ChemicalElement } from "../../data/types";

export type { ChemicalElement, ElementCategory } from "../../data/types";

export type Token =
  | { type: "element"; value: string; start: number; end: number }
  | { type: "number"; value: number; start: number; end: number }
  | { type: "lparen"; value?: undefined; start: number; end: number }
  | { type: "rparen"; value?: undefined; start: number; end: number }
  | { type: "lbracket"; value?: undefined; start: number; end: number }
  | { type: "rbracket"; value?: undefined; start: number; end: number }
  | { type: "dot"; value?: undefined; start: number; end: number }
  | { type: "eof"; value?: undefined; start: number; end: number };

export type ParsedFormula =
  { kind: "hydrate"; left: ParsedSegment; right: ParsedSegment; dot: "·" | "." } | ParsedSegment;

export type ParsedSegment = {
  coefficient: number;
  sequence: ParsedTerm[];
};

export type ParsedTerm =
  | { kind: "element"; symbol: string; multiplier: number }
  | { kind: "group"; sequence: ParsedTerm[]; multiplier: number };

export type MolarMassComposition = {
  symbol: string;
  name: string;
  atomicMass: number;
  atomCount: number;
  subtotal: number;
  massPercentage: number;
  usesReferenceMass: boolean;
};

export type MolarMassResult = {
  normalizedFormula: string;
  totalMass: number;
  composition: MolarMassComposition[];
  warnings: string[];
};

export type FormulaError = {
  message: string;
  position?: number;
};

export function createElementTerm(
  symbol: string,
  multiplier: number,
  _element: ChemicalElement,
): ParsedTerm {
  return { kind: "element", symbol, multiplier };
}
