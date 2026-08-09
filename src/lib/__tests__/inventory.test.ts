import { describe, expect, it } from "vitest";
import {
  checkReagent,
  consumptionUnit,
  convertAmount,
  isConsumeError,
  isExpired,
  planConsumption,
  splitHydrate,
  toPrepSource,
  type Reagent,
} from "../inventory";

const DAY = 86_400_000;
// A fixed clock: every expiry case below is measured against this instant, so
// the suite cannot drift with the wall clock.
const NOW = 1_700_000_000_000;

function reagent(patch: Partial<Reagent> = {}): Reagent {
  return {
    id: "r-test",
    name: "Sodium chloride",
    formula: "NaCl",
    lot: "TEST-1",
    purity: 1,
    quantity: 500,
    unit: "g",
    openedAt: null,
    expiresAt: NOW + 100 * DAY,
    location: "Shelf A-1",
    ...patch,
  };
}

describe("inventory", () => {
  describe("hydrate labels", () => {
    it("splits a hydrate into anhydrous and weighed forms", () => {
      expect(splitHydrate("CuSO4·5H2O")).toEqual({
        anhydrous: "CuSO4",
        hydrate: "CuSO4·5H2O",
      });
    });

    it("accepts the asterisk and dot separators too", () => {
      expect(splitHydrate("CuSO4*5H2O").anhydrous).toBe("CuSO4");
      expect(splitHydrate("Na2S2O3.5H2O").anhydrous).toBe("Na2S2O3");
    });

    it("leaves a plain formula alone", () => {
      expect(splitHydrate("NaOH")).toEqual({ anhydrous: "NaOH" });
    });
  });

  describe("unit conversion", () => {
    it("passes through a matching unit without needing a density", () => {
      expect(convertAmount(5, "g", "g")).toBe(5);
    });

    it("bridges mass and volume with the density", () => {
      expect(convertAmount(10, "mL", "g", 1.19)).toBeCloseTo(11.9, 10);
      expect(convertAmount(11.9, "g", "mL", 1.19)).toBeCloseTo(10, 10);
    });

    it("refuses to guess when no density bridges the units", () => {
      expect(convertAmount(10, "mL", "g")).toBeNull();
      expect(convertAmount(10, "mL", "g", 0)).toBeNull();
    });
  });

  describe("checks", () => {
    it("flags an expired lot as a danger", () => {
      const warnings = checkReagent(reagent({ expiresAt: NOW - 12 * DAY }), { now: NOW });
      const expired = warnings.find((w) => w.code === "expired");
      expect(expired?.severity).toBe("danger");
      expect(expired?.data?.daysOverdue).toBe(12);
      // Danger sorts first so the operator sees it before anything else.
      expect(warnings[0].code).toBe("expired");
    });

    it("warns ahead of the expiry date", () => {
      const warnings = checkReagent(reagent({ expiresAt: NOW + 18 * DAY }), { now: NOW });
      const soon = warnings.find((w) => w.code === "expires-soon");
      expect(soon?.severity).toBe("caution");
      expect(soon?.data?.daysLeft).toBe(18);
    });

    it("says nothing about a lot well inside its date", () => {
      const warnings = checkReagent(reagent({ expiresAt: NOW + 400 * DAY }), { now: NOW });
      expect(warnings).toEqual([]);
    });

    it("notes a lot with no expiry date at all", () => {
      const warnings = checkReagent(reagent({ expiresAt: null }), { now: NOW });
      expect(warnings).toEqual([{ code: "no-expiry-date", severity: "info" }]);
    });

    it("flags a hygroscopic jar left open too long", () => {
      const warnings = checkReagent(reagent({ formula: "NaOH", openedAt: NOW - 500 * DAY }), {
        now: NOW,
      });
      const stale = warnings.find((w) => w.code === "stale-open");
      expect(stale?.severity).toBe("caution");
      expect(stale?.data?.openDays).toBe(500);
    });

    it("does not age a stable solid the same way", () => {
      // NaCl carries no hygroscopic trait, so an open jar stays trustworthy.
      const warnings = checkReagent(reagent({ openedAt: NOW - 500 * DAY }), { now: NOW });
      expect(warnings.some((w) => w.code === "stale-open")).toBe(false);
    });

    it("flags a request larger than the bottle holds", () => {
      const warnings = checkReagent(reagent({ quantity: 4 }), {
        needed: { amount: 5.15, unit: "g" },
        now: NOW,
      });
      const short = warnings.find((w) => w.code === "insufficient-stock");
      expect(short?.severity).toBe("danger");
      expect(Number(short?.data?.shortBy)).toBeCloseTo(1.15, 6);
    });

    it("warns when the bottle would not survive a second run", () => {
      const warnings = checkReagent(reagent({ quantity: 8 }), {
        needed: { amount: 5, unit: "g" },
        now: NOW,
      });
      expect(warnings.some((w) => w.code === "low-stock")).toBe(true);
    });

    it("converts the requested amount into the bottle's unit before comparing", () => {
      // 10 mL of a d = 1.19 liquid is 11.9 g — within a 500 g bottle.
      const warnings = checkReagent(reagent({ density: 1.19 }), {
        needed: { amount: 10, unit: "mL" },
        now: NOW,
      });
      expect(warnings.some((w) => w.code === "insufficient-stock")).toBe(false);
    });
  });

  describe("consumption", () => {
    it("deducts the amount and reports what is left", () => {
      const plan = planConsumption(reagent({ quantity: 500 }), 5.1543, "g", { now: NOW });
      if (isConsumeError(plan)) throw new Error(`Unexpected error: ${plan.code}`);
      expect(plan.consumed).toBeCloseTo(5.1543, 6);
      expect(plan.remaining).toBeCloseTo(494.8457, 6);
      expect(plan.next.quantity).toBe(plan.remaining);
    });

    it("leaves an emptied bottle at exactly zero", () => {
      const plan = planConsumption(reagent({ quantity: 0.3 }), 0.1, "g", { now: NOW });
      if (isConsumeError(plan)) throw new Error(`Unexpected error: ${plan.code}`);
      // 0.3 - 0.1 is 0.19999999999999998 in binary floating point.
      expect(plan.remaining).toBe(0.2);
    });

    it("stamps the open date on a bottle used for the first time", () => {
      const plan = planConsumption(reagent({ openedAt: null }), 10, "g", { now: NOW });
      if (isConsumeError(plan)) throw new Error(`Unexpected error: ${plan.code}`);
      expect(plan.next.openedAt).toBe(NOW);
    });

    it("keeps the original open date on a bottle already in use", () => {
      const opened = NOW - 40 * DAY;
      const plan = planConsumption(reagent({ openedAt: opened }), 10, "g", { now: NOW });
      if (isConsumeError(plan)) throw new Error(`Unexpected error: ${plan.code}`);
      expect(plan.next.openedAt).toBe(opened);
    });

    it("refuses an expired lot", () => {
      const expires = NOW - 12 * DAY;
      const result = planConsumption(reagent({ expiresAt: expires }), 10, "g", { now: NOW });
      expect(result).toEqual({ code: "expired-lot", lot: "TEST-1", expiresAt: expires });
    });

    it("uses an expired lot when the operator overrides it", () => {
      const result = planConsumption(reagent({ expiresAt: NOW - 12 * DAY }), 10, "g", {
        now: NOW,
        allowExpired: true,
      });
      expect(isConsumeError(result)).toBe(false);
      // The warning still travels with the plan — overriding is not silencing.
      if (!isConsumeError(result)) {
        expect(result.warnings.some((w) => w.code === "expired")).toBe(true);
      }
    });

    it("refuses to take more than the bottle holds", () => {
      const result = planConsumption(reagent({ quantity: 4 }), 5, "g", { now: NOW });
      expect(result).toEqual({
        code: "insufficient-stock",
        needed: 5,
        available: 4,
        unit: "g",
      });
    });

    it("refuses a mismatched unit with no density", () => {
      const result = planConsumption(reagent(), 5, "mL", { now: NOW });
      expect(result).toEqual({ code: "unit-mismatch", from: "mL", to: "g" });
    });

    it("rejects a non-positive amount", () => {
      expect(planConsumption(reagent(), 0, "g", { now: NOW })).toEqual({
        code: "invalid-amount",
        amount: 0,
      });
    });
  });

  describe("prep bridge", () => {
    it("turns a solid bottle into a solid source carrying its assay", () => {
      expect(toPrepSource(reagent({ formula: "NaOH", purity: 0.97 }))).toEqual({
        kind: "solid",
        formula: "NaOH",
        purity: 0.97,
      });
    });

    it("weighs the hydrate but counts the anhydrous moles", () => {
      const source = toPrepSource(reagent({ formula: "CuSO4·5H2O", purity: 0.99 }));
      expect(source).toEqual({
        kind: "solid",
        formula: "CuSO4",
        purity: 0.99,
        hydrateFormula: "CuSO4·5H2O",
      });
    });

    it("turns a liquid bottle into a stock source with its label intact", () => {
      const source = toPrepSource(
        reagent({
          formula: "HCl",
          density: 1.19,
          concentration: { kind: "percentMass", value: 37 },
          unit: "mL",
          quantity: 2350,
        }),
      );
      expect(source).toEqual({
        kind: "stock",
        formula: "HCl",
        concentration: { kind: "percentMass", value: 37 },
        density: 1.19,
      });
    });

    it("carries a stock assay only when it is not unity", () => {
      const source = toPrepSource(
        reagent({
          formula: "NaCl",
          purity: 0.9,
          concentration: { kind: "molar", value: 1 },
          unit: "mL",
        }),
      );
      expect(source).toEqual({
        kind: "stock",
        formula: "NaCl",
        concentration: { kind: "molar", value: 1 },
        density: undefined,
        purity: 0.9,
      });
    });

    it("draws solids in grams and stocks in millilitres", () => {
      expect(consumptionUnit(reagent())).toBe("g");
      expect(consumptionUnit(reagent({ concentration: { kind: "molar", value: 1 } }))).toBe("mL");
    });
  });

  describe("expiry predicate", () => {
    it("is false for a dated lot still in range and for an undated one", () => {
      expect(isExpired(reagent({ expiresAt: NOW + DAY }), NOW)).toBe(false);
      expect(isExpired(reagent({ expiresAt: null }), NOW)).toBe(false);
    });

    it("is true past the date", () => {
      expect(isExpired(reagent({ expiresAt: NOW - DAY }), NOW)).toBe(true);
    });
  });
});
