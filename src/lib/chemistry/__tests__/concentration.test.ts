import { describe, expect, it } from "vitest";
import { isConcentrationError, toMolarity, type ConcentrationConversion } from "../concentration";
import { calculateMolarMass } from "../molar-mass";

function expectOk(result: ReturnType<typeof toMolarity>): ConcentrationConversion {
  if (isConcentrationError(result)) {
    throw new Error(`Unexpected error: ${result.code}`);
  }
  return result;
}

const HCL = calculateMolarMass("HCl").totalMass; // 36.458
const NAOH = calculateMolarMass("NaOH").totalMass; // 39.997
const H2SO4 = calculateMolarMass("H2SO4").totalMass; // 98.072

describe("concentration engine", () => {
  describe("molar", () => {
    it("passes molarity through unchanged", () => {
      const r = expectOk(toMolarity({ kind: "molar", value: 0.1 }, { molarMass: HCL }));
      expect(r.molarity).toBeCloseTo(0.1, 12);
      expect(r.assumptions).toEqual([]);
    });

    it("does not require a molar mass", () => {
      const r = expectOk(toMolarity({ kind: "molar", value: 2 }, { molarMass: 0 }));
      expect(r.molarity).toBe(2);
    });
  });

  describe("percent m/m", () => {
    it("converts a concentrated HCl bottle to molarity", () => {
      // The canonical bench case: 37% m/m, d = 1.19 g/mL.
      const r = expectOk(
        toMolarity({ kind: "percentMass", value: 37 }, { molarMass: HCL, density: 1.19 }),
      );
      expect(r.molarity).toBeCloseTo((10 * 37 * 1.19) / HCL, 10);
      expect(r.molarity).toBeCloseTo(12.077, 3);
    });

    it("converts a concentrated sulfuric acid bottle", () => {
      // 98% m/m, d = 1.84 g/mL -> ~18.4 M
      const r = expectOk(
        toMolarity({ kind: "percentMass", value: 98 }, { molarMass: H2SO4, density: 1.84 }),
      );
      expect(r.molarity).toBeCloseTo(18.39, 2);
    });

    it("records that the density is the solution density", () => {
      const r = expectOk(
        toMolarity({ kind: "percentMass", value: 37 }, { molarMass: HCL, density: 1.19 }),
      );
      expect(r.assumptions).toContainEqual({ code: "solution-density" });
    });

    it("refuses to guess a density", () => {
      expect(toMolarity({ kind: "percentMass", value: 37 }, { molarMass: HCL })).toEqual({
        code: "missing-density",
      });
    });
  });

  describe("percent v/v", () => {
    it("uses the density of the pure solute", () => {
      const r = expectOk(
        toMolarity({ kind: "percentVolume", value: 50 }, { molarMass: 46.068, density: 0.789 }),
      );
      expect(r.molarity).toBeCloseTo((10 * 50 * 0.789) / 46.068, 10);
      expect(r.assumptions).toContainEqual({ code: "solute-density" });
    });
  });

  describe("normality", () => {
    it("halves a diprotic acid", () => {
      const r = expectOk(
        toMolarity({ kind: "normal", value: 1, equivalents: 2 }, { molarMass: H2SO4 }),
      );
      expect(r.molarity).toBeCloseTo(0.5, 12);
      expect(r.assumptions).toContainEqual({ code: "equivalents", equivalents: 2 });
    });

    it("leaves a monoprotic acid unchanged", () => {
      const r = expectOk(
        toMolarity({ kind: "normal", value: 0.25, equivalents: 1 }, { molarMass: HCL }),
      );
      expect(r.molarity).toBeCloseTo(0.25, 12);
    });

    it("rejects a non-positive equivalent count", () => {
      expect(
        toMolarity({ kind: "normal", value: 1, equivalents: 0 }, { molarMass: H2SO4 }),
      ).toEqual({ code: "invalid-equivalents" });
    });
  });

  describe("ppm and ppb", () => {
    it("converts ppm assuming water when no density is given", () => {
      const r = expectOk(toMolarity({ kind: "ppm", value: 1000 }, { molarMass: NAOH }));
      expect(r.molarity).toBeCloseTo(1000 / (1000 * NAOH), 12);
      expect(r.assumptions).toContainEqual({ code: "assumed-density", density: 1.0 });
    });

    it("scales ppb a thousand times below ppm", () => {
      const ppm = expectOk(toMolarity({ kind: "ppm", value: 1 }, { molarMass: NAOH }));
      const ppb = expectOk(toMolarity({ kind: "ppb", value: 1 }, { molarMass: NAOH }));
      expect(ppm.molarity / ppb.molarity).toBeCloseTo(1000, 6);
    });

    it("honours an explicit density", () => {
      const r = expectOk(
        toMolarity({ kind: "ppm", value: 500 }, { molarMass: NAOH, density: 1.05 }),
      );
      expect(r.molarity).toBeCloseTo((500 * 1.05) / (1000 * NAOH), 12);
    });
  });

  describe("molality", () => {
    it("accounts for the solute mass in the total solution mass", () => {
      // 1 molal NaOH: 1000 g water + 39.997 g solute.
      const r = expectOk(
        toMolarity({ kind: "molal", value: 1 }, { molarMass: NAOH, density: 1.04 }),
      );
      expect(r.molarity).toBeCloseTo((1000 * 1 * 1.04) / (1000 + NAOH), 10);
      // Always below the naive value that ignores the solute's own mass.
      expect(r.molarity).toBeLessThan(1.04);
    });

    it("requires a density", () => {
      expect(toMolarity({ kind: "molal", value: 1 }, { molarMass: NAOH })).toEqual({
        code: "missing-density",
      });
    });
  });

  describe("validation", () => {
    it("rejects negative and non-finite values", () => {
      expect(toMolarity({ kind: "molar", value: -1 }, { molarMass: HCL })).toEqual({
        code: "invalid-value",
      });
      expect(toMolarity({ kind: "molar", value: Number.NaN }, { molarMass: HCL })).toEqual({
        code: "invalid-value",
      });
    });

    it("rejects a non-positive molar mass where one is needed", () => {
      expect(
        toMolarity({ kind: "percentMass", value: 37 }, { molarMass: 0, density: 1.19 }),
      ).toEqual({ code: "invalid-molar-mass" });
    });

    it("rejects a non-positive density", () => {
      expect(
        toMolarity({ kind: "percentMass", value: 37 }, { molarMass: HCL, density: 0 }),
      ).toEqual({ code: "invalid-density" });
    });

    it("accepts zero as a legitimate concentration", () => {
      const r = expectOk(toMolarity({ kind: "molar", value: 0 }, { molarMass: HCL }));
      expect(r.molarity).toBe(0);
    });
  });
});
