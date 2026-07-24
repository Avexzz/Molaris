import { describe, expect, it } from "vitest";
import { solveIdealGas, type GasResult } from "../ideal-gas";

function expectResult(result: ReturnType<typeof solveIdealGas>): GasResult {
  if ("code" in result) throw new Error(`Unexpected error: ${result.code}`);
  return result;
}

describe("ideal gas engine", () => {
  it("computes STP molar volume close to 22.414 L", () => {
    const result = expectResult(
      solveIdealGas({
        target: "v",
        p: 1,
        pUnit: "atm",
        n: 1,
        t: 273.15,
        tUnit: "K",
        vUnit: "L",
      }),
    );
    expect(result.v).toBeCloseTo(22.414, 2);
  });

  it("solves for n given p, v, t", () => {
    const result = expectResult(
      solveIdealGas({
        target: "n",
        p: 1.02,
        pUnit: "atm",
        v: 2.5,
        vUnit: "L",
        t: 295,
        tUnit: "K",
      }),
    );
    expect(result.n).toBeCloseTo(0.10534, 4);
  });

  it("agrees between kPa and atm pressure units", () => {
    const inAtm = expectResult(
      solveIdealGas({ target: "v", p: 1, pUnit: "atm", n: 1, t: 300, tUnit: "K", vUnit: "L" }),
    );
    const inKpa = expectResult(
      solveIdealGas({
        target: "v",
        p: 101.325,
        pUnit: "kPa",
        n: 1,
        t: 300,
        tUnit: "K",
        vUnit: "L",
      }),
    );
    expect(inKpa.v).toBeCloseTo(inAtm.v, 8);
  });

  it("converts Celsius to Kelvin before solving", () => {
    const inKelvin = expectResult(
      solveIdealGas({ target: "p", n: 1, v: 10, vUnit: "L", t: 298.15, tUnit: "K", pUnit: "atm" }),
    );
    const inCelsius = expectResult(
      solveIdealGas({ target: "p", n: 1, v: 10, vUnit: "L", t: 25, tUnit: "C", pUnit: "atm" }),
    );
    expect(inCelsius.p).toBeCloseTo(inKelvin.p, 8);
  });

  it("round-trips solving for p from a previously solved v", () => {
    const solvedV = expectResult(
      solveIdealGas({ target: "v", p: 3, pUnit: "atm", n: 2, t: 310, tUnit: "K", vUnit: "L" }),
    );
    const solvedP = expectResult(
      solveIdealGas({
        target: "p",
        v: solvedV.v,
        vUnit: "L",
        n: 2,
        t: 310,
        tUnit: "K",
        pUnit: "atm",
      }),
    );
    expect(solvedP.p).toBeCloseTo(3, 8);
  });

  it("rejects an unspecified target", () => {
    expect(solveIdealGas({ target: "" as never, pUnit: "atm", vUnit: "L", tUnit: "K" })).toEqual({
      code: "select-unknown",
    });
  });

  it("reports missing values", () => {
    expect(
      solveIdealGas({ target: "p", n: 1, t: 300, tUnit: "K", pUnit: "atm", vUnit: "L" }),
    ).toEqual({ code: "missing-values" });
  });

  it("rejects non-positive known values", () => {
    expect(
      solveIdealGas({
        target: "p",
        n: -1,
        v: 1,
        t: 300,
        tUnit: "K",
        pUnit: "atm",
        vUnit: "L",
      }),
    ).toEqual({ code: "invalid-value", field: "n" });
  });

  it("rejects temperatures below absolute zero", () => {
    expect(
      solveIdealGas({
        target: "p",
        n: 1,
        v: 1,
        t: -300,
        tUnit: "C",
        pUnit: "atm",
        vUnit: "L",
      }),
    ).toEqual({ code: "below-absolute-zero", field: "t" });
  });
});
