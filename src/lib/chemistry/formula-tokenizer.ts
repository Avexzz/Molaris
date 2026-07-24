import type { Token } from "./types";

const SUBSCRIPT_MAP: Record<string, string> = {
  "\u2080": "0",
  "\u2081": "1",
  "\u2082": "2",
  "\u2083": "3",
  "\u2084": "4",
  "\u2085": "5",
  "\u2086": "6",
  "\u2087": "7",
  "\u2088": "8",
  "\u2089": "9",
};

const SUPERSCRIPT_MAP: Record<string, string> = {
  "\u00B9": "1",
  "\u00B2": "2",
  "\u00B3": "3",
  "\u2070": "0",
  "\u2071": "1",
  "\u2072": "2",
  "\u2073": "3",
  "\u2074": "4",
  "\u2075": "5",
  "\u2076": "6",
  "\u2077": "7",
  "\u2078": "8",
  "\u2079": "9",
};

function normalizeUnicode(input: string): string {
  let result = "";
  for (const ch of input) {
    if (SUBSCRIPT_MAP[ch] !== undefined) {
      result += SUBSCRIPT_MAP[ch];
    } else if (SUPERSCRIPT_MAP[ch] !== undefined) {
      result += SUPERSCRIPT_MAP[ch];
    } else if (ch === "\u00B7" || ch === "\u22C5") {
      result += "*";
    } else if (ch === "\u2022") {
      result += "*";
    } else {
      result += ch;
    }
  }
  return result;
}

export type TokenizeResult = {
  tokens: Token[];
  normalizedInput: string;
};

export function tokenize(input: string): TokenizeResult {
  const normalized = normalizeUnicode(input);
  const tokens: Token[] = [];
  let pos = 0;

  while (pos < normalized.length) {
    const ch = normalized[pos];
    const start = pos;

    if (ch === "(") {
      tokens.push({ type: "lparen", start, end: start + 1 });
      pos++;
    } else if (ch === ")") {
      tokens.push({ type: "rparen", start, end: start + 1 });
      pos++;
    } else if (ch === "[") {
      tokens.push({ type: "lbracket", start, end: start + 1 });
      pos++;
    } else if (ch === "]") {
      tokens.push({ type: "rbracket", start, end: start + 1 });
      pos++;
    } else if (ch === "*" || ch === ".") {
      tokens.push({ type: "dot", start, end: start + 1 });
      pos++;
    } else if (ch >= "0" && ch <= "9") {
      let num = "";
      while (pos < normalized.length && normalized[pos] >= "0" && normalized[pos] <= "9") {
        num += normalized[pos];
        pos++;
      }
      tokens.push({ type: "number", value: parseInt(num, 10), start, end: pos });
    } else if (ch >= "A" && ch <= "Z") {
      let sym = ch;
      pos++;
      while (pos < normalized.length && normalized[pos] >= "a" && normalized[pos] <= "z") {
        sym += normalized[pos];
        pos++;
      }
      tokens.push({ type: "element", value: sym, start, end: pos });
    } else if (ch === " " || ch === "\t") {
      pos++;
    } else {
      throw new Error(`Invalid character: '${ch}' at position ${start + 1}`);
    }
  }

  tokens.push({ type: "eof", start: pos, end: pos });
  return { tokens, normalizedInput: normalized };
}
