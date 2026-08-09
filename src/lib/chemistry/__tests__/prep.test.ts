import { describe, expect, it } from "vitest";
import { isPrepError, planPreparation, type PrepResult } from "../prep";
import { calculateMolarMass } from "../molar-mass";

function expectOk(result: ReturnType<typeof planPreparation>): PrepResult {
  if (isPrepError(result)) {
    throw new Error(`Unexpected error: ${JSON.stringify(result)}`);
  }
  return result;
}

function hasWarning(result: PrepResult, code: string): boolean {
  return result.warnings.some((w) => w.code === code);
}

const NAOH = calculateMolarMass("NaOH").totalMass; // 39.997
const CUSO4_5H2O = calculateMolarMass("CuSO4*5H2O").totalMass; // 249.677

describe("preparation engine", () => {
  describe("from a solid", () => {
    it("prepares 250 mL of 0.5 mol/L NaOH from a 97% reagent", () => {
      // The plan's anchor case: m = 0.5 * 0.250 * 39.997 / 0.97.
      const r = expectOk(
        planPreparation({
          source: { kind: "solid", formula: "NaOH", purity: 0.97 },
          target: { concentration: { kind: "molar", value: 0.5 }, volumeMl: 250 },
        }),
      );

      expect(r.route).toBe("from-solid");
      expect(r.massToWeighG).toBeCloseTo((0.5 * 0.25 * NAOH) / 0.97, 10);
      expect(r.massToWeighG).toBeCloseTo(5.1543, 3);
      expect(r.flask.item.capacity).toBe(250);
      expect(r.preparedVolumeMl).toBe(250);
    });

    it("rounds the mass to what the balance can read", () => {
      const r = expectOk(
        planPreparation({
          source: { kind: "solid", formula: "NaOH", purity: 0.97 },
          target: { concentration: { kind: "molar", value: 0.5 }, volumeMl: 250 },
        }),
      );
      // Analytical balance reads to 0.0001 g.
      expect(r.practicalMassG).toBeCloseTo(5.1543, 6);
      expect(hasWarning(r, "rounded-quantity")).toBe(true);
    });

    it("reports the concentration actually achieved after rounding", () => {
      const r = expectOk(
        planPreparation({
          source: { kind: "solid", formula: "NaOH", purity: 0.97 },
          target: { concentration: { kind: "molar", value: 0.5 }, volumeMl: 250 },
        }),
      );
      expect(r.achievedMolarity).toBeCloseTo(0.5, 4);
      expect(r.achievedMolarity).not.toBe(r.targetMolarity);
    });

    it("warns that a hygroscopic strong base is exothermic on dissolution", () => {
      const r = expectOk(
        planPreparation({
          source: { kind: "solid", formula: "NaOH", purity: 0.97 },
          target: { concentration: { kind: "molar", value: 0.5 }, volumeMl: 250 },
        }),
      );
      expect(hasWarning(r, "strongly-exothermic")).toBe(true);
      expect(hasWarning(r, "deliquescent")).toBe(true);
      expect(hasWarning(r, "purity-corrected")).toBe(true);
    });

    it("weighs the hydrate but counts the moles as anhydrous", () => {
      // 100 mL of 0.1 M CuSO4 from the pentahydrate: 0.01 mol * 249.681.
      const r = expectOk(
        planPreparation({
          source: {
            kind: "solid",
            formula: "CuSO4",
            hydrateFormula: "CuSO4*5H2O",
            purity: 1,
          },
          target: { concentration: { kind: "molar", value: 0.1 }, volumeMl: 100 },
        }),
      );

      expect(r.massToWeighG).toBeCloseTo(0.01 * CUSO4_5H2O, 10);
      expect(r.massToWeighG).toBeCloseTo(2.4968, 3);
      expect(r.solute.molarMass).toBeCloseTo(159.602, 2);
      expect(r.solute.weighedMolarMass).toBeCloseTo(CUSO4_5H2O, 10);
      expect(hasWarning(r, "hydrate-basis")).toBe(true);
    });

    it("flags a mass below the minimum weighable on the chosen balance", () => {
      // 0.1 mmol of NaOH is ~4 mg: far under the 0.14 g an analytical balance
      // needs for 0.1% accuracy.
      const r = expectOk(
        planPreparation({
          source: { kind: "solid", formula: "NaOH", purity: 1 },
          target: { concentration: { kind: "molar", value: 0.001 }, volumeMl: 100 },
        }),
      );
      const warning = r.warnings.find((w) => w.code === "below-minimum-weighable");
      expect(warning).toBeDefined();
      expect(warning?.severity).toBe("danger");
      // It should say how much volume would put the weighing back in range.
      expect(Number(warning?.data?.suggestedVolumeMl)).toBeGreaterThan(100);
    });

    it("steps up to the next standard flask for a non-standard volume", () => {
      const r = expectOk(
        planPreparation({
          source: { kind: "solid", formula: "NaCl", purity: 1 },
          target: { concentration: { kind: "molar", value: 0.1 }, volumeMl: 300 },
        }),
      );
      expect(r.flask.item.capacity).toBe(500);
      expect(r.preparedVolumeMl).toBe(500);
      expect(r.targetVolumeMl).toBe(300);
      expect(hasWarning(r, "non-standard-flask")).toBe(true);
    });

    it("orders the steps as weigh, dissolve, transfer, make up", () => {
      const r = expectOk(
        planPreparation({
          source: { kind: "solid", formula: "NaCl", purity: 1 },
          target: { concentration: { kind: "molar", value: 0.1 }, volumeMl: 250 },
        }),
      );
      expect(r.steps.map((s) => s.action)).toEqual([
        "weigh",
        "dissolve",
        "transfer-to-flask",
        "make-up",
        "homogenize",
        "label",
      ]);
    });

    it("propagates balance and flask tolerances into the uncertainty", () => {
      const r = expectOk(
        planPreparation({
          source: { kind: "solid", formula: "NaCl", purity: 1 },
          target: { concentration: { kind: "molar", value: 0.1 }, volumeMl: 250 },
        }),
      );
      expect(r.uncertainty.sources).toHaveLength(2);
      expect(r.uncertainty.combinedRelative).toBeGreaterThan(0);
      expect(r.uncertainty.combinedAbsolute).toBeGreaterThan(0);
    });

    it("rejects an impossible purity", () => {
      expect(
        planPreparation({
          source: { kind: "solid", formula: "NaOH", purity: 0 },
          target: { concentration: { kind: "molar", value: 0.5 }, volumeMl: 250 },
        }),
      ).toEqual({ code: "invalid-purity", purity: 0 });
    });

    it("rejects an unknown formula instead of throwing", () => {
      const result = planPreparation({
        source: { kind: "solid", formula: "Xx9", purity: 1 },
        target: { concentration: { kind: "molar", value: 0.1 }, volumeMl: 100 },
      });
      expect(result).toEqual({ code: "unknown-formula", formula: "Xx9" });
    });
  });

  describe("from a stock solution", () => {
    it("converts a 37% m/m HCl bottle and pipettes from it", () => {
      // The canonical bench case from the plan.
      const r = expectOk(
        planPreparation({
          source: {
            kind: "stock",
            formula: "HCl",
            concentration: { kind: "percentMass", value: 37 },
            density: 1.19,
          },
          target: { concentration: { kind: "molar", value: 0.1 }, volumeMl: 500 },
        }),
      );

      expect(r.route).toBe("from-stock");
      expect(r.stockMolarity).toBeCloseTo(12.077, 3);
      // V1 = 0.1 * 500 / 12.077 = 4.140 mL
      expect(r.volumeToTransferMl).toBeCloseTo(4.14, 2);
      expect(r.flask.item.capacity).toBe(500);
    });

    it("raises the acid-into-water warning as a danger", () => {
      const r = expectOk(
        planPreparation({
          source: {
            kind: "stock",
            formula: "HCl",
            concentration: { kind: "percentMass", value: 37 },
            density: 1.19,
          },
          target: { concentration: { kind: "molar", value: 0.1 }, volumeMl: 500 },
        }),
      );
      const warning = r.warnings.find((w) => w.code === "acid-into-water");
      expect(warning?.severity).toBe("danger");
      // Danger first: the operator must see it before the informational noise.
      expect(r.warnings[0].severity).toBe("danger");
    });

    it("pre-fills the flask with solvent before the acid goes in", () => {
      const r = expectOk(
        planPreparation({
          source: {
            kind: "stock",
            formula: "HCl",
            concentration: { kind: "percentMass", value: 37 },
            density: 1.19,
          },
          target: { concentration: { kind: "molar", value: 0.1 }, volumeMl: 500 },
        }),
      );
      expect(r.steps[0].action).toBe("prefill-solvent");
      expect(r.steps[1].action).toBe("transfer-stock");
    });

    it("uses a burette when no volumetric pipette matches", () => {
      const r = expectOk(
        planPreparation({
          source: {
            kind: "stock",
            formula: "HCl",
            concentration: { kind: "percentMass", value: 37 },
            density: 1.19,
          },
          target: { concentration: { kind: "molar", value: 0.1 }, volumeMl: 500 },
        }),
      );
      expect(r.transfer?.item.kind).toBe("burette");
      expect(hasWarning(r, "inexact-transfer")).toBe(true);
    });

    it("prefers a volumetric pipette when the volume lands on a mark", () => {
      // 1 M stock, 100 mL of 0.05 M -> exactly 5 mL.
      const r = expectOk(
        planPreparation({
          source: { kind: "stock", formula: "NaCl", concentration: { kind: "molar", value: 1 } },
          target: { concentration: { kind: "molar", value: 0.05 }, volumeMl: 100 },
        }),
      );
      expect(r.transfer?.item.kind).toBe("volumetric-pipette");
      expect(r.transfer?.exact).toBe(true);
      expect(r.practicalVolumeMl).toBeCloseTo(5, 10);
      expect(hasWarning(r, "inexact-transfer")).toBe(false);
    });

    it("accepts a stock labelled in normality without a density", () => {
      const r = expectOk(
        planPreparation({
          source: {
            kind: "stock",
            formula: "H2SO4",
            concentration: { kind: "normal", value: 1, equivalents: 2 },
          },
          target: { concentration: { kind: "molar", value: 0.1 }, volumeMl: 100 },
        }),
      );
      expect(r.stockMolarity).toBeCloseTo(0.5, 10);
      expect(r.volumeToTransferMl).toBeCloseTo(20, 10);
    });

    it("applies the stock assay to its effective concentration", () => {
      const full = expectOk(
        planPreparation({
          source: { kind: "stock", formula: "NaCl", concentration: { kind: "molar", value: 1 } },
          target: { concentration: { kind: "molar", value: 0.1 }, volumeMl: 100 },
        }),
      );
      const assayed = expectOk(
        planPreparation({
          source: {
            kind: "stock",
            formula: "NaCl",
            concentration: { kind: "molar", value: 1 },
            purity: 0.9,
          },
          target: { concentration: { kind: "molar", value: 0.1 }, volumeMl: 100 },
        }),
      );
      expect(assayed.stockMolarity).toBeCloseTo(0.9, 10);
      // A weaker stock needs more of it.
      expect(assayed.volumeToTransferMl!).toBeGreaterThan(full.volumeToTransferMl!);
      expect(hasWarning(assayed, "purity-corrected")).toBe(true);
    });

    it("refuses a target more concentrated than the stock", () => {
      const result = planPreparation({
        source: { kind: "stock", formula: "NaCl", concentration: { kind: "molar", value: 0.1 } },
        target: { concentration: { kind: "molar", value: 1 }, volumeMl: 100 },
      });
      expect(isPrepError(result)).toBe(true);
      expect((result as { code: string }).code).toBe("target-exceeds-source");
    });

    it("refuses a %m/m stock with no density instead of guessing", () => {
      const result = planPreparation({
        source: {
          kind: "stock",
          formula: "HCl",
          concentration: { kind: "percentMass", value: 37 },
        },
        target: { concentration: { kind: "molar", value: 0.1 }, volumeMl: 500 },
      });
      expect(result).toEqual({ code: "source-concentration", cause: "missing-density" });
    });
  });

  describe("serial dilution", () => {
    it("routes to serial dilution when a single transfer is impractical", () => {
      // 100 mL of 1e-5 M from 12 M is a factor of 1.2e6 — the plan's case 3.
      const r = expectOk(
        planPreparation({
          source: { kind: "stock", formula: "HCl", concentration: { kind: "molar", value: 12 } },
          target: { concentration: { kind: "molar", value: 1e-5 }, volumeMl: 100 },
        }),
      );

      expect(r.route).toBe("serial-dilution");
      expect(r.serial).toBeDefined();
      expect(r.serial!.totalFactor).toBeCloseTo(1.2e6, 0);
      expect(r.serial!.stages.length).toBeGreaterThanOrEqual(2);
      expect(hasWarning(r, "serial-dilution-required")).toBe(true);
    });

    it("keeps every stage transfer physically pipettable", () => {
      const r = expectOk(
        planPreparation({
          source: { kind: "stock", formula: "HCl", concentration: { kind: "molar", value: 12 } },
          target: { concentration: { kind: "molar", value: 1e-5 }, volumeMl: 100 },
        }),
      );
      for (const stage of r.serial!.stages) {
        expect(stage.transferMl).toBeGreaterThanOrEqual(0.002);
        expect(stage.transfer.item).toBeDefined();
      }
    });

    it("multiplies out to the requested total factor", () => {
      const r = expectOk(
        planPreparation({
          source: { kind: "stock", formula: "HCl", concentration: { kind: "molar", value: 12 } },
          target: { concentration: { kind: "molar", value: 1e-5 }, volumeMl: 100 },
        }),
      );
      const { factorPerStage, stages, totalFactor } = r.serial!;
      expect(Math.pow(factorPerStage, stages.length)).toBeCloseTo(totalFactor, 0);
    });

    it("ends the last stage exactly at the target concentration", () => {
      const r = expectOk(
        planPreparation({
          source: { kind: "stock", formula: "HCl", concentration: { kind: "molar", value: 12 } },
          target: { concentration: { kind: "molar", value: 1e-5 }, volumeMl: 100 },
        }),
      );
      const last = r.serial!.stages[r.serial!.stages.length - 1];
      expect(last.toMolarity).toBeCloseTo(1e-5, 12);
      expect(r.achievedMolarity).toBeCloseTo(1e-5, 12);
    });

    it("still carries the acid-into-water warning", () => {
      const r = expectOk(
        planPreparation({
          source: { kind: "stock", formula: "HCl", concentration: { kind: "molar", value: 12 } },
          target: { concentration: { kind: "molar", value: 1e-5 }, volumeMl: 100 },
        }),
      );
      expect(hasWarning(r, "acid-into-water")).toBe(true);
    });

    it("accumulates uncertainty from every stage", () => {
      const r = expectOk(
        planPreparation({
          source: { kind: "stock", formula: "HCl", concentration: { kind: "molar", value: 12 } },
          target: { concentration: { kind: "molar", value: 1e-5 }, volumeMl: 100 },
        }),
      );
      // Two contributions per stage: the transfer and the make-up.
      expect(r.uncertainty.sources).toHaveLength(r.serial!.stages.length * 2);
    });

    it("emits a full step block per stage", () => {
      const r = expectOk(
        planPreparation({
          source: { kind: "stock", formula: "HCl", concentration: { kind: "molar", value: 12 } },
          target: { concentration: { kind: "molar", value: 1e-5 }, volumeMl: 100 },
        }),
      );
      // 4 steps per stage plus a single closing label step.
      expect(r.steps).toHaveLength(r.serial!.stages.length * 4 + 1);
      expect(r.steps[r.steps.length - 1].action).toBe("label");
      expect(r.steps[0].stage).toBe(1);
    });
  });

  describe("validation", () => {
    it("rejects a non-positive target volume", () => {
      expect(
        planPreparation({
          source: { kind: "solid", formula: "NaCl", purity: 1 },
          target: { concentration: { kind: "molar", value: 0.1 }, volumeMl: 0 },
        }),
      ).toEqual({ code: "invalid-target-volume", volumeMl: 0 });
    });

    it("rejects a volume beyond the largest flask", () => {
      expect(
        planPreparation({
          source: { kind: "solid", formula: "NaCl", purity: 1 },
          target: { concentration: { kind: "molar", value: 0.1 }, volumeMl: 5000 },
        }),
      ).toEqual({ code: "volume-too-large", volumeMl: 5000 });
    });

    it("rejects a zero target concentration", () => {
      expect(
        planPreparation({
          source: { kind: "solid", formula: "NaCl", purity: 1 },
          target: { concentration: { kind: "molar", value: 0 }, volumeMl: 100 },
        }),
      ).toEqual({ code: "invalid-target-concentration" });
    });

    it("surfaces the target conversion's own error code", () => {
      expect(
        planPreparation({
          source: { kind: "solid", formula: "NaCl", purity: 1 },
          target: { concentration: { kind: "percentMass", value: 5 }, volumeMl: 100 },
        }),
      ).toEqual({ code: "target-concentration", cause: "missing-density" });
    });
  });
});
