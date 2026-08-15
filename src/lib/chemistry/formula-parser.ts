import type { Token, ParsedFormula, ParsedSegment, ParsedTerm } from "./types";
import { tokenize } from "./formula-tokenizer";
import { lookupElement } from "../../data/elements";

const MAX_FORMULA_LENGTH = 200;
const MAX_GROUP_DEPTH = 20;
const MAX_MULTIPLIER = 999;
const MAX_COEFFICIENT = 999;

/**
 * Non-ASCII characters the tokenizer knows how to normalize: unicode sub- and
 * superscript digits, and the hydrate separators. Everything else outside
 * ASCII is rejected up front as unsupported notation.
 *
 * The separators matter for round-tripping: `calculateMolarMass` emits "·" in
 * `normalizedFormula`, so without them a normalized hydrate could not be fed
 * back into the parser.
 */
const SUPPORTED_NON_ASCII = /[₀-₉²³¹⁰-⁹·•⋅]/g;

function tokenValue(t: Token): string | number {
  if (t.type === "element") return t.value;
  if (t.type === "number") return t.value;
  return "";
}

export type ParseResult = {
  ast: ParsedFormula;
  normalizedInput: string;
};

class Parser {
  private tokens: Token[];
  private pos = 0;
  private depth = 0;
  private charCount = 0;

  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  private peek(): Token {
    return this.tokens[this.pos] ?? { type: "eof", start: 0, end: 0 };
  }

  private advance(): Token {
    const t = this.tokens[this.pos];
    this.pos++;
    return t;
  }

  private expect(type: Token["type"]): Token {
    const t = this.peek();
    if (t.type !== type) {
      const names: Record<string, string> = {
        lparen: "'('",
        rparen: "')'",
        lbracket: "'['",
        rbracket: "']'",
        dot: "'·' or '.'",
        number: "number",
        element: "element symbol",
        eof: "end of formula",
      };
      const expected = names[type] ?? type;
      const found = t.type === "eof" ? "end of formula" : `'${tokenValue(t)}'`;
      throw new Error(`Expected ${expected} but found ${found} at position ${t.start + 1}`);
    }
    return this.advance();
  }

  parse(): ParseResult {
    const result = this.parseFormula();
    if (this.peek().type !== "eof") {
      const t = this.peek();
      throw new Error(`Unexpected token '${tokenValue(t)}' at position ${t.start + 1}`);
    }
    return result;
  }

  private parseFormula(): ParseResult {
    const left = this.parseSegment();
    if (this.peek().type === "dot") {
      const dotToken = this.advance();
      const right = this.parseSegment();
      return {
        ast: { kind: "hydrate", left, right, dot: "·" as const },
        normalizedInput: "",
      };
    }
    return { ast: left, normalizedInput: "" };
  }

  private parseSegment(): ParsedSegment {
    let coefficient = 1;
    if (this.peek().type === "number") {
      const n = this.advance();
      const numVal = n.type === "number" ? n.value : 0;
      if (numVal === 0) throw new Error("Coefficient cannot be zero");
      if (numVal > MAX_COEFFICIENT) {
        throw new Error(`Coefficient ${numVal} exceeds maximum of ${MAX_COEFFICIENT}`);
      }
      coefficient = numVal;
    }
    const sequence = this.parseSequence();
    return { coefficient, sequence };
  }

  private parseSequence(): ParsedTerm[] {
    const terms: ParsedTerm[] = [];
    while (this.isTermStart()) {
      terms.push(this.parseTerm());
    }
    if (terms.length === 0) {
      throw new Error("Empty group: expected at least one element or subgroup");
    }
    return terms;
  }

  private isTermStart(): boolean {
    const t = this.peek();
    return t.type === "element" || t.type === "lparen" || t.type === "lbracket";
  }

  private parseTerm(): ParsedTerm {
    const t = this.peek();
    if (t.type === "lparen" || t.type === "lbracket") {
      return this.parseGroup();
    }
    return this.parseElementTerm();
  }

  private parseElementTerm(): ParsedTerm {
    const el = this.expect("element");
    const elVal = el.type === "element" ? el.value : "";
    if (!lookupElement(elVal)) {
      throw new Error(`Unknown element symbol: '${elVal}' at position ${el.start + 1}`);
    }
    this.charCount++;
    let multiplier = 1;
    if (this.peek().type === "number") {
      const n = this.advance();
      const numVal = n.type === "number" ? n.value : 0;
      if (numVal === 0) throw new Error("Multiplier cannot be zero");
      if (numVal > MAX_MULTIPLIER) {
        throw new Error(`Multiplier ${numVal} exceeds maximum of ${MAX_MULTIPLIER}`);
      }
      multiplier = numVal;
      this.charCount += String(numVal).length;
    }
    return { kind: "element", symbol: elVal, multiplier };
  }

  private parseGroup(): ParsedTerm {
    const open = this.advance();
    const openType = open.type;
    const closingType = openType === "lparen" ? "rparen" : "rbracket";
    const closingName = openType === "lparen" ? ")" : "]";

    this.depth++;
    if (this.depth > MAX_GROUP_DEPTH) {
      throw new Error(`Group nesting depth exceeds maximum of ${MAX_GROUP_DEPTH}`);
    }

    const sequence = this.parseSequence();

    if (this.peek().type === "eof") {
      throw new Error(
        `Unclosed '${openType === "lparen" ? "(" : "["}': expected '${closingName}' before end of formula`,
      );
    }

    const closing = this.peek();
    if (closing.type !== closingType) {
      if (closing.type === "rparen" && closingType === "rbracket") {
        throw new Error(
          `Mismatched brackets: expected ']' but found ')' at position ${closing.start + 1}`,
        );
      }
      if (closing.type === "rbracket" && closingType === "rparen") {
        throw new Error(
          `Mismatched brackets: expected ')' but found ']' at position ${closing.start + 1}`,
        );
      }
      const expected = closingType === "rparen" ? ")" : "]";
      throw new Error(
        `Expected '${expected}' but found '${closing.type}' at position ${closing.start + 1}`,
      );
    }
    this.advance();
    this.depth--;

    let multiplier = 1;
    if (this.peek().type === "number") {
      const n = this.advance();
      const numVal = n.type === "number" ? n.value : 0;
      if (numVal === 0) throw new Error("Multiplier cannot be zero");
      if (numVal > MAX_MULTIPLIER) {
        throw new Error(`Multiplier ${numVal} exceeds maximum of ${MAX_MULTIPLIER}`);
      }
      multiplier = numVal;
    }

    return { kind: "group", sequence, multiplier };
  }
}

export function parseFormula(input: string): ParseResult {
  if (!input || !input.trim()) {
    throw new Error("Empty formula: please enter a chemical formula");
  }
  const trimmed = input.trim();
  if (trimmed.length > MAX_FORMULA_LENGTH) {
    throw new Error(`Formula exceeds maximum length of ${MAX_FORMULA_LENGTH} characters`);
  }

  // Reject only the non-ASCII the tokenizer cannot make sense of, so that a
  // normalized hydrate ("CuSO4\u00b75H2O") parses as readily as the typed form.
  if (/[\u0080-\uffff]/.test(trimmed.replace(SUPPORTED_NON_ASCII, ""))) {
    throw new Error("Isotopic notation is not yet supported");
  }
  if (/^\^/.test(trimmed) || /\^/.test(trimmed)) {
    throw new Error("Isotopic notation is not yet supported");
  }
  if (trimmed.includes("+") || trimmed.includes("-")) {
    if (/[\u207A\u207B\u208A\u208B]/.test(trimmed)) {
      throw new Error("Ionic charge notation is not yet supported");
    }
    if (/[A-Za-z0-9)\]]+[+-]/.test(trimmed) || /[+-][A-Za-z0-9()]/.test(trimmed)) {
      throw new Error("Ionic charge notation is not yet supported");
    }
  }

  const { tokens, normalizedInput } = tokenize(trimmed);
  const parser = new Parser(tokens);
  const { ast } = parser.parse();
  return { ast, normalizedInput };
}
