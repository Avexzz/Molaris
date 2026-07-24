import { describe, it, expect } from "vitest";
import { calculateMolarMass } from "../molar-mass";

describe("calculateMolarMass", () => {
  const TOLERANCE = 0.01;

  describe("standard formulas", () => {
    it("H2O ≈ 18.015", () => {
      const result = calculateMolarMass("H2O");
      expect(result.totalMass).toBeCloseTo(18.015, 2);
      expect(result.normalizedFormula).toBe("H2O");
      expect(result.composition).toHaveLength(2);
    });

    it("CO2 ≈ 44.009", () => {
      const result = calculateMolarMass("CO2");
      expect(result.totalMass).toBeCloseTo(44.009, 2);
    });

    it("H2SO4 ≈ 98.072", () => {
      const result = calculateMolarMass("H2SO4");
      expect(result.totalMass).toBeCloseTo(98.072, 2);
    });

    it("NaCl ≈ 58.440", () => {
      const result = calculateMolarMass("NaCl");
      expect(result.totalMass).toBeCloseTo(58.44, 2);
    });

    it("C6H12O6 ≈ 180.156", () => {
      const result = calculateMolarMass("C6H12O6");
      expect(result.totalMass).toBeCloseTo(180.156, 2);
    });

    it("Ca(OH)2 ≈ 74.092", () => {
      const result = calculateMolarMass("Ca(OH)2");
      expect(result.totalMass).toBeCloseTo(74.092, 2);
    });

    it("Al2(SO4)3 ≈ 342.132", () => {
      const result = calculateMolarMass("Al2(SO4)3");
      expect(result.totalMass).toBeCloseTo(342.132, 2);
    });

    it("CuSO4·5H2O ≈ 249.677", () => {
      const result = calculateMolarMass("CuSO4*5H2O");
      expect(result.totalMass).toBeCloseTo(249.677, 2);
    });

    it("K4[Fe(CN)6] ≈ 368.346", () => {
      const result = calculateMolarMass("K4[Fe(CN)6]");
      expect(result.totalMass).toBeCloseTo(368.346, 2);
    });
  });

  describe("Unicode subscript formulas", () => {
    it("H₂O ≈ 18.015", () => {
      const result = calculateMolarMass("H\u2082O");
      expect(result.totalMass).toBeCloseTo(18.015, 2);
    });

    it("C₆H₁₂O₆ ≈ 180.156", () => {
      const result = calculateMolarMass("C\u2086H\u2081\u2082O\u2086");
      expect(result.totalMass).toBeCloseTo(180.156, 2);
    });
  });

  describe("hydrate variants", () => {
    it("CuSO4.5H2O (dot separator) ≈ 249.677", () => {
      const result = calculateMolarMass("CuSO4.5H2O");
      expect(result.totalMass).toBeCloseTo(249.677, 2);
    });
  });

  describe("mass percentages", () => {
    it("H2O mass percentages sum to ~100%", () => {
      const result = calculateMolarMass("H2O");
      const sum = result.composition.reduce((acc, c) => acc + c.massPercentage, 0);
      expect(sum).toBeCloseTo(100, 0);
    });

    it("H2O oxygen percentage is ~88.8%", () => {
      const result = calculateMolarMass("H2O");
      const o = result.composition.find((c) => c.symbol === "O");
      expect(o).toBeDefined();
      expect(o!.massPercentage).toBeCloseTo(88.81, 1);
    });
  });

  describe("composition details", () => {
    it("H2O has correct atom counts", () => {
      const result = calculateMolarMass("H2O");
      const h = result.composition.find((c) => c.symbol === "H");
      const o = result.composition.find((c) => c.symbol === "O");
      expect(h?.atomCount).toBe(2);
      expect(o?.atomCount).toBe(1);
    });

    it("H2O elements are sorted by atomic number", () => {
      const result = calculateMolarMass("H2O");
      expect(result.composition[0].symbol).toBe("H");
      expect(result.composition[1].symbol).toBe("O");
    });
  });

  describe("reference mass warnings", () => {
    it("warns for Tc (no standard atomic weight)", () => {
      const result = calculateMolarMass("TcCl4");
      expect(result.warnings.length).toBeGreaterThan(0);
      expect(result.warnings[0]).toContain("Tc");
      const tc = result.composition.find((c) => c.symbol === "Tc");
      expect(tc?.usesReferenceMass).toBe(true);
    });
  });

  describe("error handling", () => {
    it("throws on empty formula", () => {
      expect(() => calculateMolarMass("")).toThrow("Empty formula");
    });

    it("throws on unknown element", () => {
      expect(() => calculateMolarMass("Xy")).toThrow("Unknown element");
    });

    it("throws on unclosed parenthesis", () => {
      expect(() => calculateMolarMass("(H2O")).toThrow("Unclosed");
    });
  });
});
