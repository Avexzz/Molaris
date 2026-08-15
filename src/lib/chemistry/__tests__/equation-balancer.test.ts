import { describe, it, expect } from "vitest";
import { balanceEquation } from "../equation-balancer";

function expectBalanced(input: string) {
  const result = balanceEquation(input);
  if ("message" in result) throw new Error(`Unexpected error: ${result.message}`);
  expect(result.isConserved).toBe(true);
  return result;
}

describe("balanceEquation", () => {
  describe("standard equations", () => {
    it("H2 + O2 -> H2O", () => {
      const r = expectBalanced("H2 + O2 -> H2O");
      expect(r.coefficients).toEqual([2, 1, 2]);
      expect(r.elements).toContain("H");
      expect(r.elements).toContain("O");
    });

    it("CH4 + O2 -> CO2 + H2O", () => {
      const r = expectBalanced("CH4 + O2 -> CO2 + H2O");
      expect(r.coefficients).toEqual([1, 2, 1, 2]);
    });

    it("C2H6 + O2 -> CO2 + H2O", () => {
      const r = expectBalanced("C2H6 + O2 -> CO2 + H2O");
      expect(r.coefficients).toEqual([2, 7, 4, 6]);
    });

    it("Fe + O2 -> Fe2O3", () => {
      const r = expectBalanced("Fe + O2 -> Fe2O3");
      expect(r.coefficients).toEqual([4, 3, 2]);
    });

    it("Al + HCl -> AlCl3 + H2", () => {
      const r = expectBalanced("Al + HCl -> AlCl3 + H2");
      expect(r.coefficients).toEqual([2, 6, 2, 3]);
    });

    it("Ca(OH)2 + H3PO4 -> Ca3(PO4)2 + H2O", () => {
      const r = expectBalanced("Ca(OH)2 + H3PO4 -> Ca3(PO4)2 + H2O");
      expect(r.coefficients).toEqual([3, 2, 1, 6]);
    });

    it("K4[Fe(CN)6] + KMnO4 + H2O -> K3[Fe(CN)6] + MnO2 + KOH", () => {
      const r = expectBalanced("K4[Fe(CN)6] + KMnO4 + H2O -> K3[Fe(CN)6] + MnO2 + KOH");
      expect(r.coefficients).toEqual([3, 1, 2, 3, 1, 4]);
    });

    it("CuSO4*5H2O -> CuSO4 + H2O", () => {
      const r = expectBalanced("CuSO4*5H2O -> CuSO4 + H2O");
      expect(r.coefficients).toEqual([1, 1, 5]);
    });
  });

  describe("user-provided coefficients are normalized", () => {
    it("2H2 + O2 -> 2H2O normalizes to [2, 1, 2]", () => {
      const r = expectBalanced("2H2 + O2 -> 2H2O");
      expect(r.coefficients).toEqual([2, 1, 2]);
      expect(r.normalized).toBe("2H2 + O2 -> 2H2O");
      expect(r.reagents).toEqual(["H2", "O2"]);
      expect(r.products).toEqual(["H2O"]);
    });

    it("4H2 + 2O2 -> 4H2O simplifies to [2, 1, 2]", () => {
      const r = expectBalanced("4H2 + 2O2 -> 4H2O");
      expect(r.coefficients).toEqual([2, 1, 2]);
      expect(r.normalized).toBe("2H2 + O2 -> 2H2O");
    });

    it("rejects a zero coefficient", () => {
      const r = balanceEquation("0H2 + O2 -> H2O");
      expect(r).toMatchObject({ message: expect.stringContaining("zero") });
    });

    it("rejects a negative coefficient", () => {
      const r = balanceEquation("-2H2 + O2 -> H2O");
      expect(r).toMatchObject({ message: expect.stringContaining("negative") });
    });

    it("rejects a decimal coefficient", () => {
      const r = balanceEquation("1.5H2 + O2 -> H2O");
      expect(r).toMatchObject({ message: expect.stringContaining("whole numbers") });
    });
  });

  describe("arrow styles", () => {
    it("=> arrow", () => {
      const r = expectBalanced("H2 + O2 => H2O");
      expect(r.isConserved).toBe(true);
    });

    it("= arrow", () => {
      const r = expectBalanced("H2 + O2 = H2O");
      expect(r.isConserved).toBe(true);
    });

    it("→ arrow", () => {
      const r = expectBalanced("H2 + O2 → H2O");
      expect(r.isConserved).toBe(true);
    });

    it("⇌ arrow", () => {
      const r = expectBalanced("H2 + O2 ⇌ H2O");
      expect(r.isConserved).toBe(true);
    });
  });

  describe("conservation verification", () => {
    it("all elements conserved in complex equation", () => {
      const r = expectBalanced("Ca(OH)2 + H3PO4 -> Ca3(PO4)2 + H2O");
      for (const el of r.elements) {
        expect(r.leftCounts.get(el)).toBe(r.rightCounts.get(el));
      }
    });

    it("all elements conserved in ferrocyanide equation", () => {
      const r = expectBalanced("K4[Fe(CN)6] + KMnO4 + H2O -> K3[Fe(CN)6] + MnO2 + KOH");
      for (const el of r.elements) {
        expect(r.leftCounts.get(el)).toBe(r.rightCounts.get(el));
      }
    });
  });

  describe("error cases", () => {
    it("empty equation", () => {
      const r = balanceEquation("");
      expect(r).toHaveProperty("message");
    });

    it("no arrow", () => {
      const r = balanceEquation("H2 + O2");
      expect(r).toHaveProperty("message");
    });

    it("multiple arrows", () => {
      const r = balanceEquation("H2 + O2 -> H2O -> CO2");
      expect(r).toHaveProperty("message");
    });

    it("unknown element", () => {
      const r = balanceEquation("Xy + O2 -> XyO2");
      expect(r).toHaveProperty("message");
    });

    it("element only on one side", () => {
      const r = balanceEquation("H2O + CO2 -> H2O");
      expect(r).toHaveProperty("message");
    });

    it("rejects charge that does not conserve across the equation", () => {
      const r = balanceEquation("Na^+ + Cl^- -> NaCl^+");
      expect(r).toHaveProperty("message");
    });

    it("input too long", () => {
      const r = balanceEquation("H2 + O2 -> H2O " + "O2 + ".repeat(100));
      expect(r).toHaveProperty("message");
    });
  });

  describe("ionic equations (charge conservation)", () => {
    it("balances a 1:1:1 precipitation with charge already conserved", () => {
      const r = expectBalanced("Ag^+ + Cl^- -> AgCl");
      expect(r.coefficients).toEqual([1, 1, 1]);
      expect(r.reagents).toEqual(["Ag^+", "Cl^-"]);
      expect(r.products).toEqual(["AgCl"]);
    });

    it("balances a precipitation needing a 2:1 species ratio", () => {
      const r = expectBalanced("Pb^2+ + I^- -> PbI2");
      expect(r.coefficients).toEqual([1, 2, 1]);
    });

    it("balances a full ionic redox equation, matching the half-reaction result", () => {
      const r = expectBalanced("Fe^2+ + MnO4^- + H^+ -> Fe^3+ + Mn^2+ + H2O");
      expect(r.coefficients).toEqual([5, 1, 8, 5, 1, 4]);
    });

    it("accepts the electron pseudo-species", () => {
      const r = expectBalanced("Fe^2+ -> Fe^3+ + e-");
      expect(r.coefficients).toEqual([1, 1, 1]);
    });

    it("includes a charge row in the conservation table only when charges are present", () => {
      const neutral = expectBalanced("H2 + O2 -> H2O");
      expect(neutral.elements).not.toContain("±");

      const ionic = expectBalanced("Ag^+ + Cl^- -> AgCl");
      expect(ionic.elements).toContain("±");
      expect(ionic.leftCounts.get("±")).toBe(0);
      expect(ionic.rightCounts.get("±")).toBe(0);
    });
  });
});
