import { describe, expect, it } from "vitest";
import { solveDilution, type DilutionResult } from "../dilution";

function expectResult(result: ReturnType<typeof solveDilution>): DilutionResult {
  if ("code" in result) throw new Error(`Unexpected error: ${result.code}`);
  return result;
}

describe("dilution engine", () => {
  it("solves for v2 given c1, v1, c2", () => {
    const result = expectResult(solveDilution({ target: "v2", c1: 12, v1: 50, c2: 1 }));
    expect(result.v2).toBeCloseTo(600, 10);
    expect(result.value).toBeCloseTo(600, 10);
  });

  it("solves for c2 given c1, v1, v2", () => {
    const result = expectResult(solveDilution({ target: "c2", c1: 2, v1: 10, v2: 200 }));
    expect(result.c2).toBeCloseTo(0.1, 10);
  });

  it("solves for v1 given c1, c2, v2", () => {
    const result = expectResult(solveDilution({ target: "v1", c1: 6, c2: 0.5, v2: 500 }));
    expect(result.v1).toBeCloseTo(41.666666666666664, 8);
  });

  it("solves for c1 given v1, c2, v2", () => {
    const result = expectResult(solveDilution({ target: "c1", v1: 25, c2: 2, v2: 100 }));
    expect(result.c1).toBeCloseTo(8, 10);
  });

  it("rejects an unspecified target", () => {
    const result = solveDilution({ target: "" as never });
    expect(result).toEqual({ code: "select-unknown" });
  });

  it("reports missing values", () => {
    const result = solveDilution({ target: "v2", c1: 1, v1: 1 });
    expect(result).toEqual({ code: "missing-values" });
  });

  it("rejects zero or negative known values", () => {
    expect(solveDilution({ target: "v2", c1: -1, v1: 1, c2: 1 })).toEqual({
      code: "invalid-value",
      field: "c1",
    });
    expect(solveDilution({ target: "v2", c1: 1, v1: 0, c2: 1 })).toEqual({
      code: "invalid-value",
      field: "v1",
    });
  });
});
