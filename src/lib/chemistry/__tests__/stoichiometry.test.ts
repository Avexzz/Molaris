import { describe, expect, it } from "vitest";
import {
  amountToMoles,
  calculateMultiReagent,
  calculateStoichiometry,
  molesToAmount,
} from "../stoichiometry";

function expectResult(result: ReturnType<typeof calculateStoichiometry>) {
  if ("message" in result) throw new Error(result.message);
  return result;
}

describe("stoichiometry engine", () => {
  describe("unit conversions", () => {
    it("converts mol without changing the amount", () => {
      expect(amountToMoles(2, "mol", 18)).toBe(2);
    });

    it("converts mmol to mol", () => {
      expect(amountToMoles(2500, "mmol", 18)).toBe(2.5);
    });

    it("converts grams to mol", () => {
      expect(amountToMoles(36, "g", 18)).toBe(2);
    });

    it("converts kilograms to mol", () => {
      expect(amountToMoles(0.036, "kg", 18)).toBe(2);
    });

    it("converts mol back to every supported unit", () => {
      expect(molesToAmount(2, "mol", 18)).toBe(2);
      expect(molesToAmount(2, "mmol", 18)).toBe(2000);
      expect(molesToAmount(2, "g", 18)).toBe(36);
      expect(molesToAmount(2, "kg", 18)).toBe(0.036);
    });
  });

  describe("single measured reagent", () => {
    it("uses the 2:2 ratio for water synthesis", () => {
      const result = expectResult(
        calculateStoichiometry(
          "2H2 + O2 -> 2H2O",
          { formula: "H2", amount: 1, unit: "mol" },
          "H2O",
        ),
      );
      expect(result.targetMol).toBeCloseTo(1, 10);
      expect(result.targetMassG).toBeCloseTo(18.015, 2);
      expect(result.assumptions).toEqual(["O2 is assumed in excess."]);
    });

    it("uses the 1:2 ratio for ammonia", () => {
      const result = expectResult(
        calculateStoichiometry(
          "N2 + 3H2 -> 2NH3",
          { formula: "N2", amount: 1, unit: "mol" },
          "NH3",
        ),
      );
      expect(result.targetMol).toBeCloseTo(2, 10);
    });

    it("converts a calcium carbonate mass through moles", () => {
      const result = expectResult(
        calculateStoichiometry(
          "CaCO3 -> CaO + CO2",
          { formula: "CaCO3", amount: 100.086, unit: "g" },
          "CO2",
        ),
      );
      expect(result.targetMol).toBeCloseTo(1, 3);
      expect(result.targetMassG).toBeCloseTo(44.009, 2);
    });

    it("preserves precision until the display layer", () => {
      const result = expectResult(
        calculateStoichiometry(
          "2H2 + O2 -> 2H2O",
          { formula: "H2", amount: 1.23456789, unit: "mol" },
          "H2O",
        ),
      );
      expect(result.targetMol).toBe(1.23456789);
      expect(result.steps[0].value).toBe(1.23456789);
    });

    it("accepts an actual yield of zero", () => {
      const result = expectResult(
        calculateStoichiometry(
          "2H2 + O2 -> 2H2O",
          { formula: "H2", amount: 2, unit: "mol" },
          "H2O",
          0,
        ),
      );
      expect(result.percentYield).toBe(0);
    });

    it("calculates percent yield", () => {
      const result = expectResult(
        calculateStoichiometry(
          "2H2 + O2 -> 2H2O",
          { formula: "H2", amount: 2, unit: "mol" },
          "H2O",
          30,
        ),
      );
      expect(result.percentYield).toBeCloseTo(83.26, 1);
    });

    it("warns when actual yield exceeds theoretical yield", () => {
      const result = expectResult(
        calculateStoichiometry(
          "2H2 + O2 -> 2H2O",
          { formula: "H2", amount: 1, unit: "mol" },
          "H2O",
          25,
        ),
      );
      expect(result.warnings.join(" ")).toMatch(/above theoretical/i);
    });
  });

  describe("multiple measured reagents", () => {
    it("finds hydrogen as the limiting reagent", () => {
      const result = calculateMultiReagent({
        equation: "2H2 + O2 -> 2H2O",
        reagents: [
          { formula: "H2", amount: 2, unit: "mol" },
          { formula: "O2", amount: 10, unit: "mol" },
        ],
        targetFormula: "H2O",
      });
      if ("message" in result) throw new Error(result.message);
      expect(result.limitingReagent).toBe("H2");
      expect(result.targetMol).toBeCloseTo(2, 10);
    });

    it("finds oxygen as the limiting reagent", () => {
      const result = calculateMultiReagent({
        equation: "2H2 + O2 -> 2H2O",
        reagents: [
          { formula: "H2", amount: 10, unit: "mol" },
          { formula: "O2", amount: 1, unit: "mol" },
        ],
        targetFormula: "H2O",
      });
      if ("message" in result) throw new Error(result.message);
      expect(result.limitingReagent).toBe("O2");
      expect(result.targetMol).toBeCloseTo(2, 10);
    });

    it("calculates the amount of excess reagent remaining", () => {
      const result = calculateMultiReagent({
        equation: "2H2 + O2 -> 2H2O",
        reagents: [
          { formula: "H2", amount: 5, unit: "mol" },
          { formula: "O2", amount: 1, unit: "mol" },
        ],
        targetFormula: "H2O",
      });
      if ("message" in result) throw new Error(result.message);
      const hydrogen = result.reagentDetails.find((item) => item.formula === "H2");
      expect(hydrogen?.excessMol).toBeCloseTo(3, 10);
      expect(hydrogen?.inputMassG).toBeCloseTo(10.08, 2);
    });

    it("recognizes stoichiometric co-limiting quantities", () => {
      const result = calculateMultiReagent({
        equation: "N2 + 3H2 -> 2NH3",
        reagents: [
          { formula: "N2", amount: 1, unit: "mol" },
          { formula: "H2", amount: 3, unit: "mol" },
        ],
        targetFormula: "NH3",
      });
      if ("message" in result) throw new Error(result.message);
      expect(result.limitingReagents).toEqual(["N2", "H2"]);
      expect(result.reagentDetails.every((item) => item.excessMol === 0)).toBe(true);
    });

    it("states when an omitted reactant is assumed in excess", () => {
      const result = calculateMultiReagent({
        equation: "CH4 + 2O2 -> CO2 + 2H2O",
        reagents: [{ formula: "CH4", amount: 1, unit: "mol" }],
        targetFormula: "CO2",
      });
      if ("message" in result) throw new Error(result.message);
      expect(result.assumptions).toEqual(["O2 is assumed in excess."]);
    });
  });

  describe("validation", () => {
    const reaction = "2H2 + O2 -> 2H2O";

    it("rejects an empty equation", () => {
      expect(
        calculateStoichiometry("", { formula: "H2", amount: 1, unit: "mol" }, "H2O"),
      ).toMatchObject({ code: "invalid-equation" });
    });

    it("rejects zero and negative quantities", () => {
      expect(
        calculateStoichiometry(reaction, { formula: "H2", amount: 0, unit: "mol" }, "H2O"),
      ).toMatchObject({ code: "invalid-amount" });
      expect(
        calculateStoichiometry(reaction, { formula: "H2", amount: -1, unit: "mol" }, "H2O"),
      ).toMatchObject({ code: "invalid-amount" });
    });

    it("rejects NaN and infinite quantities", () => {
      expect(
        calculateStoichiometry(reaction, { formula: "H2", amount: Number.NaN, unit: "mol" }, "H2O"),
      ).toMatchObject({ code: "invalid-amount" });
      expect(
        calculateStoichiometry(
          reaction,
          { formula: "H2", amount: Number.POSITIVE_INFINITY, unit: "mol" },
          "H2O",
        ),
      ).toMatchObject({ code: "invalid-amount" });
    });

    it("rejects a product entered as a measured reagent", () => {
      expect(
        calculateStoichiometry(reaction, { formula: "H2O", amount: 1, unit: "mol" }, "H2O"),
      ).toMatchObject({ code: "invalid-species" });
    });

    it("rejects a reagent selected as target output", () => {
      expect(
        calculateStoichiometry(reaction, { formula: "H2", amount: 1, unit: "mol" }, "O2"),
      ).toMatchObject({ code: "invalid-target" });
    });

    it("rejects duplicate reagent measurements", () => {
      expect(
        calculateMultiReagent({
          equation: reaction,
          reagents: [
            { formula: "H2", amount: 1, unit: "mol" },
            { formula: "H2", amount: 2, unit: "mol" },
          ],
          targetFormula: "H2O",
        }),
      ).toMatchObject({ code: "duplicate-reagent" });
    });

    it("rejects a negative actual yield", () => {
      expect(
        calculateStoichiometry(reaction, { formula: "H2", amount: 1, unit: "mol" }, "H2O", -1),
      ).toMatchObject({ code: "invalid-yield" });
    });

    it("returns the equation balancer limitation for ionic reactions", () => {
      const result = calculateStoichiometry(
        "Na+ + Cl- -> NaCl",
        { formula: "Na", amount: 1, unit: "mol" },
        "NaCl",
      );
      expect(result).toMatchObject({ code: "invalid-equation" });
      expect("message" in result && result.message).toMatch(/ionic|redox/i);
    });
  });
});
