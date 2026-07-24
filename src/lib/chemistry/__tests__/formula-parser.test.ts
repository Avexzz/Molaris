import { describe, it, expect } from "vitest";
import { parseFormula } from "../formula-parser";

describe("parseFormula", () => {
  describe("valid formulas", () => {
    it("parses a simple element", () => {
      const { ast } = parseFormula("H");
      expect(ast).toEqual({
        coefficient: 1,
        sequence: [{ kind: "element", symbol: "H", multiplier: 1 }],
      });
    });

    it("parses element with multiplier", () => {
      const { ast } = parseFormula("H2");
      expect(ast).toEqual({
        coefficient: 1,
        sequence: [{ kind: "element", symbol: "H", multiplier: 2 }],
      });
    });

    it("parses H2O", () => {
      const { ast } = parseFormula("H2O");
      expect(ast).toEqual({
        coefficient: 1,
        sequence: [
          { kind: "element", symbol: "H", multiplier: 2 },
          { kind: "element", symbol: "O", multiplier: 1 },
        ],
      });
    });

    it("parses CO2", () => {
      const { ast } = parseFormula("CO2");
      expect(ast).toEqual({
        coefficient: 1,
        sequence: [
          { kind: "element", symbol: "C", multiplier: 1 },
          { kind: "element", symbol: "O", multiplier: 2 },
        ],
      });
    });

    it("parses H2SO4", () => {
      const { ast } = parseFormula("H2SO4");
      expect(ast).toEqual({
        coefficient: 1,
        sequence: [
          { kind: "element", symbol: "H", multiplier: 2 },
          { kind: "element", symbol: "S", multiplier: 1 },
          { kind: "element", symbol: "O", multiplier: 4 },
        ],
      });
    });

    it("parses Ca(OH)2", () => {
      const { ast } = parseFormula("Ca(OH)2");
      expect(ast).toEqual({
        coefficient: 1,
        sequence: [
          { kind: "element", symbol: "Ca", multiplier: 1 },
          {
            kind: "group",
            sequence: [
              { kind: "element", symbol: "O", multiplier: 1 },
              { kind: "element", symbol: "H", multiplier: 1 },
            ],
            multiplier: 2,
          },
        ],
      });
    });

    it("parses Al2(SO4)3", () => {
      const { ast } = parseFormula("Al2(SO4)3");
      expect(ast).toEqual({
        coefficient: 1,
        sequence: [
          { kind: "element", symbol: "Al", multiplier: 2 },
          {
            kind: "group",
            sequence: [
              { kind: "element", symbol: "S", multiplier: 1 },
              { kind: "element", symbol: "O", multiplier: 4 },
            ],
            multiplier: 3,
          },
        ],
      });
    });

    it("parses K4[Fe(CN)6]", () => {
      const { ast } = parseFormula("K4[Fe(CN)6]");
      expect(ast).toEqual({
        coefficient: 1,
        sequence: [
          { kind: "element", symbol: "K", multiplier: 4 },
          {
            kind: "group",
            sequence: [
              { kind: "element", symbol: "Fe", multiplier: 1 },
              {
                kind: "group",
                sequence: [
                  { kind: "element", symbol: "C", multiplier: 1 },
                  { kind: "element", symbol: "N", multiplier: 1 },
                ],
                multiplier: 6,
              },
            ],
            multiplier: 1,
          },
        ],
      });
    });

    it("parses CuSO4·5H2O (hydrate with dot)", () => {
      const { ast } = parseFormula("CuSO4*5H2O");
      expect(ast).toEqual({
        kind: "hydrate",
        left: {
          coefficient: 1,
          sequence: [
            { kind: "element", symbol: "Cu", multiplier: 1 },
            { kind: "element", symbol: "S", multiplier: 1 },
            { kind: "element", symbol: "O", multiplier: 4 },
          ],
        },
        right: {
          coefficient: 5,
          sequence: [
            { kind: "element", symbol: "H", multiplier: 2 },
            { kind: "element", symbol: "O", multiplier: 1 },
          ],
        },
        dot: "·",
      });
    });

    it("parses coefficient before formula", () => {
      const { ast } = parseFormula("2H2O");
      expect(ast).toEqual({
        coefficient: 2,
        sequence: [
          { kind: "element", symbol: "H", multiplier: 2 },
          { kind: "element", symbol: "O", multiplier: 1 },
        ],
      });
    });

    it("parses nested parentheses", () => {
      const { ast } = parseFormula("((H))2");
      expect(ast).toEqual({
        coefficient: 1,
        sequence: [
          {
            kind: "group",
            sequence: [
              {
                kind: "group",
                sequence: [{ kind: "element", symbol: "H", multiplier: 1 }],
                multiplier: 1,
              },
            ],
            multiplier: 2,
          },
        ],
      });
    });
  });

  describe("Unicode subscript support", () => {
    it("parses H₂O", () => {
      const { ast } = parseFormula("H\u2082O");
      expect(ast).toEqual({
        coefficient: 1,
        sequence: [
          { kind: "element", symbol: "H", multiplier: 2 },
          { kind: "element", symbol: "O", multiplier: 1 },
        ],
      });
    });

    it("parses C₆H₁₂O₆", () => {
      const { ast } = parseFormula("C\u2086H\u2081\u2082O\u2086");
      expect(ast).toEqual({
        coefficient: 1,
        sequence: [
          { kind: "element", symbol: "C", multiplier: 6 },
          { kind: "element", symbol: "H", multiplier: 12 },
          { kind: "element", symbol: "O", multiplier: 6 },
        ],
      });
    });
  });

  describe("error cases", () => {
    it("throws on empty formula", () => {
      expect(() => parseFormula("")).toThrow("Empty formula");
    });

    it("throws on whitespace-only formula", () => {
      expect(() => parseFormula("   ")).toThrow("Empty formula");
    });

    it("throws on unknown element", () => {
      expect(() => parseFormula("Xy")).toThrow("Unknown element");
    });

    it("throws on unclosed parenthesis", () => {
      expect(() => parseFormula("(H2O")).toThrow("Unclosed");
    });

    it("throws on unclosed bracket", () => {
      expect(() => parseFormula("[Fe(CN)6")).toThrow("Unclosed");
    });

    it("throws on mismatched brackets", () => {
      expect(() => parseFormula("(H2O]")).toThrow("Mismatched");
    });

    it("throws on zero multiplier", () => {
      expect(() => parseFormula("H0")).toThrow("Multiplier cannot be zero");
    });

    it("throws on zero coefficient", () => {
      expect(() => parseFormula("0H2O")).toThrow("Coefficient cannot be zero");
    });

    it("throws on empty group", () => {
      expect(() => parseFormula("()2")).toThrow("Empty group");
    });

    it("throws on invalid character", () => {
      expect(() => parseFormula("H2@O")).toThrow("Invalid character");
    });

    it("throws on formula too long", () => {
      const long = "H".repeat(201);
      expect(() => parseFormula(long)).toThrow("exceeds maximum length");
    });

    it("throws on excessive nesting", () => {
      const deep = "(".repeat(21) + "H" + ")".repeat(21);
      expect(() => parseFormula(deep)).toThrow("exceeds maximum");
    });

    it("throws on isotopic notation", () => {
      expect(() => parseFormula("^12C")).toThrow("Isotopic notation");
    });

    it("throws on ionic charge", () => {
      expect(() => parseFormula("Na+")).toThrow("Ionic charge");
    });

    it("throws on trailing parenthesis", () => {
      expect(() => parseFormula("H2O(")).toThrow();
    });
  });
});
