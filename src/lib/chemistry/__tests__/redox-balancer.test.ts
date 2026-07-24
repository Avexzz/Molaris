import { describe, expect, it } from "vitest";
import { balanceHalfReaction, balanceRedox, type RedoxResult } from "../redox-balancer";

function term(result: RedoxResult, key: string) {
  return result.reactants.find((t) => t.key === key) ?? result.products.find((t) => t.key === key);
}

describe("balanceHalfReaction", () => {
  it("balances a simple oxidation with no O/H involved", () => {
    const result = balanceHalfReaction("Fe^2+", "Fe^3+", "acidic");
    if ("message" in result) throw new Error(result.message);
    expect(result.type).toBe("oxidation");
    expect(result.electronCount).toBe(1);
    expect(result.equationText).toBe("Fe^2+ -> Fe^3+ + e-");
  });

  it("balances permanganate reduction in acidic medium", () => {
    const result = balanceHalfReaction("MnO4^-", "Mn^2+", "acidic");
    if ("message" in result) throw new Error(result.message);
    expect(result.type).toBe("reduction");
    expect(result.electronCount).toBe(5);
    expect(result.reactant.coefficient).toBe(1);
    expect(result.reactant.hydronium).toBe(8);
    expect(result.product.water).toBe(4);
    expect(result.equationText).toBe("MnO4^- + 8H+ + 5e- -> Mn^2+ + 4H2O");
  });

  it("balances dichromate reduction with a 1:2 species ratio", () => {
    const result = balanceHalfReaction("Cr2O7^2-", "Cr^3+", "acidic");
    if ("message" in result) throw new Error(result.message);
    expect(result.reactant.coefficient).toBe(1);
    expect(result.product.coefficient).toBe(2);
    expect(result.reactant.hydronium).toBe(14);
    expect(result.product.water).toBe(7);
    expect(result.electronCount).toBe(6);
    expect(result.equationText).toBe("Cr2O7^2- + 14H+ + 6e- -> 2Cr^3+ + 7H2O");
  });

  it("balances permanganate reduction to MnO2 in basic medium", () => {
    const result = balanceHalfReaction("MnO4^-", "MnO2", "basic");
    if ("message" in result) throw new Error(result.message);
    expect(result.type).toBe("reduction");
    expect(result.electronCount).toBe(3);
    expect(result.reactant.water).toBe(2);
    expect(result.product.hydroxide).toBe(4);
    expect(result.equationText).toBe("MnO4^- + 2H2O + 3e- -> MnO2 + 4OH-");
  });

  it("rejects a species pair with no shared anchor element", () => {
    const result = balanceHalfReaction("Fe^2+", "Cu^2+", "acidic");
    expect("message" in result).toBe(true);
  });

  it("rejects a pair with no electron transfer", () => {
    const result = balanceHalfReaction("Na^+", "Na^+", "acidic");
    expect("message" in result).toBe(true);
  });
});

describe("balanceRedox", () => {
  it("combines iron oxidation with permanganate reduction", () => {
    const result = balanceRedox("Fe^2+", "Fe^3+", "MnO4^-", "Mn^2+", "acidic");
    if ("message" in result) throw new Error(result.message);
    expect(result.electronsTransferred).toBe(5);

    const fe2 = term(result, "species:Fe:2");
    const fe3 = term(result, "species:Fe:3");
    const mno4 = term(result, "species:MnO4:-1");
    const mn2 = term(result, "species:Mn:2");
    const hplus = term(result, "H+");
    const water = term(result, "H2O");
    const electron = term(result, "e-");

    expect(fe2?.coefficient).toBe(5);
    expect(fe3?.coefficient).toBe(5);
    expect(mno4?.coefficient).toBe(1);
    expect(mn2?.coefficient).toBe(1);
    expect(hplus?.coefficient).toBe(8);
    expect(water?.coefficient).toBe(4);
    expect(electron).toBeUndefined();

    expect(result.reactants.some((t) => t.key === "species:Fe:2")).toBe(true);
    expect(result.products.some((t) => t.key === "species:Fe:3")).toBe(true);
  });

  it("combines iodide oxidation with permanganate reduction in basic medium", () => {
    const result = balanceRedox("I^-", "I2", "MnO4^-", "MnO2", "basic");
    if ("message" in result) throw new Error(result.message);

    // Oxidation: 2I- -> I2 + 2e- (x3). Reduction: MnO4- + 2H2O + 3e- -> MnO2 + 4OH- (x2).
    expect(result.electronsTransferred).toBe(6);
    const iodide = term(result, "species:I:-1");
    const iodine = term(result, "species:I2:0");
    const mno4 = term(result, "species:MnO4:-1");
    const mno2 = term(result, "species:MnO2:0");

    expect(iodide?.coefficient).toBe(6);
    expect(iodine?.coefficient).toBe(3);
    expect(mno4?.coefficient).toBe(2);
    expect(mno2?.coefficient).toBe(2);
  });

  it("rejects two half-reactions that are both oxidations", () => {
    const result = balanceRedox("Fe^2+", "Fe^3+", "Cu^+", "Cu^2+", "acidic");
    expect("message" in result).toBe(true);
  });

  it("surfaces a parse error from an invalid species", () => {
    const result = balanceRedox("Xx^2+", "Xx^3+", "MnO4^-", "Mn^2+", "acidic");
    expect("message" in result).toBe(true);
  });
});
