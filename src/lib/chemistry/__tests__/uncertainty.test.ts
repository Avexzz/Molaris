import { describe, expect, it } from "vitest";
import {
  BALANCE_READABILITY,
  formatRelative,
  formatWithUncertainty,
  minimumWeighableMass,
  propagate,
  weighingUncertainty,
} from "../uncertainty";

describe("uncertainty engine", () => {
  describe("propagation", () => {
    it("combines relative uncertainties in quadrature", () => {
      const budget = propagate(0.1, [
        { label: "pipette", value: 5, absolute: 0.015 },
        { label: "flask", value: 500, absolute: 0.2 },
      ]);

      const expected = Math.sqrt((0.015 / 5) ** 2 + (0.2 / 500) ** 2);
      expect(budget.combinedRelative).toBeCloseTo(expected, 12);
      expect(budget.combinedAbsolute).toBeCloseTo(0.1 * expected, 12);
    });

    it("produces the canonical HCl bench figure", () => {
      // 5 mL pipette into a 500 mL flask, target 0.1 mol/L.
      const budget = propagate(0.1, [
        { label: "pipette", value: 5, absolute: 0.015 },
        { label: "flask", value: 500, absolute: 0.2 },
      ]);
      expect(formatWithUncertainty(budget.value, budget.combinedAbsolute, "mol/L")).toBe(
        "0.1000 ± 0.0003 mol/L",
      );
    });

    it("identifies the dominant instrument", () => {
      const budget = propagate(0.1, [
        { label: "pipette", value: 5, absolute: 0.015 },
        { label: "flask", value: 500, absolute: 0.2 },
      ]);
      // The pipette contributes 0.30%, the flask only 0.04%.
      expect(budget.dominantSource?.label).toBe("pipette");
    });

    it("is dominated by the balance when the mass is small", () => {
      const budget = propagate(0.01, [
        { label: "balance", value: 0.02, absolute: weighingUncertainty("analytical") },
        { label: "flask", value: 100, absolute: 0.08 },
      ]);
      expect(budget.dominantSource?.label).toBe("balance");
    });

    it("ignores contributions with a zero or non-finite value", () => {
      const budget = propagate(1, [
        { label: "real", value: 10, absolute: 0.1 },
        { label: "zero", value: 0, absolute: 0.1 },
        { label: "nan", value: Number.NaN, absolute: 0.1 },
      ]);
      expect(budget.sources).toHaveLength(1);
      expect(budget.combinedRelative).toBeCloseTo(0.01, 12);
    });

    it("returns a zero budget with no contributions", () => {
      const budget = propagate(5, []);
      expect(budget.combinedRelative).toBe(0);
      expect(budget.combinedAbsolute).toBe(0);
      expect(budget.dominantSource).toBeNull();
    });

    it("treats negative absolutes as magnitudes", () => {
      const budget = propagate(1, [{ label: "x", value: 10, absolute: -0.1 }]);
      expect(budget.combinedRelative).toBeCloseTo(0.01, 12);
    });
  });

  describe("weighing", () => {
    it("counts readability twice for a mass by difference", () => {
      expect(weighingUncertainty("analytical")).toBeCloseTo(
        Math.SQRT2 * BALANCE_READABILITY.analytical,
        15,
      );
    });

    it("derives a minimum weighable mass for 0.1% accuracy", () => {
      // sqrt(2) * 0.0001 g / 0.001 = 0.1414 g on an analytical balance.
      expect(minimumWeighableMass("analytical")).toBeCloseTo(0.1414, 4);
      expect(minimumWeighableMass("toploading")).toBeCloseTo(14.142, 3);
    });

    it("scales the minimum mass with the accuracy demanded", () => {
      expect(minimumWeighableMass("analytical", 0.01)).toBeLessThan(
        minimumWeighableMass("analytical", 0.001),
      );
    });
  });

  describe("formatting", () => {
    it("rounds the uncertainty to one significant figure and matches decimals", () => {
      expect(formatWithUncertainty(0.09998, 0.00071, "mol/L")).toBe("0.1000 ± 0.0007 mol/L");
      expect(formatWithUncertainty(5.1543, 0.0021, "g")).toBe("5.154 ± 0.002 g");
    });

    it("omits the unit when none is given", () => {
      expect(formatWithUncertainty(1.234, 0.01)).toBe("1.23 ± 0.01");
    });

    it("falls back to plain precision without a usable uncertainty", () => {
      expect(formatWithUncertainty(1.23456, 0)).toBe("1.235");
      expect(formatWithUncertainty(1.23456, Number.NaN)).toBe("1.235");
    });

    it("handles a non-finite value", () => {
      expect(formatWithUncertainty(Number.NaN, 0.1, "g")).toBe("— g");
    });

    it("formats relative uncertainty as a percentage", () => {
      expect(formatRelative(0.003)).toBe("0.30%");
      expect(formatRelative(0)).toBe("0%");
      expect(formatRelative(0.00001)).toMatch(/e-/);
    });
  });
});
