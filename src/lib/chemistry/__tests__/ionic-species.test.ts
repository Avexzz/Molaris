import { describe, expect, it } from "vitest";
import { parseChargedSpecies, formatChargedSpecies } from "../ionic-species";

describe("parseChargedSpecies", () => {
  it("parses a neutral formula with no charge", () => {
    const result = parseChargedSpecies("H2O");
    if ("message" in result) throw new Error(result.message);
    expect(result.charge).toBe(0);
    expect(result.formula).toBe("H2O");
    expect(result.atoms.get("H")).toBe(2);
    expect(result.atoms.get("O")).toBe(1);
  });

  it("parses a bare single positive charge", () => {
    const result = parseChargedSpecies("Fe+");
    if ("message" in result) throw new Error(result.message);
    expect(result.charge).toBe(1);
    expect(result.formula).toBe("Fe");
  });

  it("parses a bare single negative charge", () => {
    const result = parseChargedSpecies("Cl-");
    if ("message" in result) throw new Error(result.message);
    expect(result.charge).toBe(-1);
    expect(result.formula).toBe("Cl");
  });

  it("parses a caret-form charge with magnitude", () => {
    const result = parseChargedSpecies("Fe^2+");
    if ("message" in result) throw new Error(result.message);
    expect(result.charge).toBe(2);
    expect(result.formula).toBe("Fe");
  });

  it("parses a polyatomic anion with magnitude 2", () => {
    const result = parseChargedSpecies("SO4^2-");
    if ("message" in result) throw new Error(result.message);
    expect(result.charge).toBe(-2);
    expect(result.formula).toBe("SO4");
    expect(result.atoms.get("S")).toBe(1);
    expect(result.atoms.get("O")).toBe(4);
  });

  it("parses dichromate with a subscript immediately before the charge", () => {
    const result = parseChargedSpecies("Cr2O7^2-");
    if ("message" in result) throw new Error(result.message);
    expect(result.charge).toBe(-2);
    expect(result.formula).toBe("Cr2O7");
    expect(result.atoms.get("Cr")).toBe(2);
    expect(result.atoms.get("O")).toBe(7);
  });

  it("parses permanganate with a bare charge (digit belongs to the formula, not the charge)", () => {
    const result = parseChargedSpecies("MnO4-");
    if ("message" in result) throw new Error(result.message);
    expect(result.charge).toBe(-1);
    expect(result.formula).toBe("MnO4");
  });

  it("treats a bare trailing sign as magnitude 1 even after a digit", () => {
    // "Fe3+" is read as the formula "Fe3" (three iron atoms) with charge +1 —
    // charges above 1 require the '^' form ("Fe^3+") to stay unambiguous.
    const result = parseChargedSpecies("Fe3+");
    if ("message" in result) throw new Error(result.message);
    expect(result.charge).toBe(1);
    expect(result.formula).toBe("Fe3");
  });

  it("recognizes the electron pseudo-species", () => {
    const result = parseChargedSpecies("e-");
    if ("message" in result) throw new Error(result.message);
    expect(result.isElectron).toBe(true);
    expect(result.charge).toBe(-1);
  });

  it("rejects an empty species", () => {
    const result = parseChargedSpecies("   ");
    expect("message" in result).toBe(true);
  });
});

describe("formatChargedSpecies", () => {
  it("omits the charge marker for neutral species", () => {
    expect(formatChargedSpecies("H2O", 0)).toBe("H2O");
  });

  it("formats magnitude-1 charges without a digit", () => {
    expect(formatChargedSpecies("Cl", -1)).toBe("Cl^-");
    expect(formatChargedSpecies("Fe", 1)).toBe("Fe^+");
  });

  it("formats higher-magnitude charges with a digit", () => {
    expect(formatChargedSpecies("SO4", -2)).toBe("SO4^2-");
    expect(formatChargedSpecies("Fe", 3)).toBe("Fe^3+");
  });
});
