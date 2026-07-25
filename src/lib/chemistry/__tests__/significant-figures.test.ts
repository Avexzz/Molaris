import { describe, expect, it } from "vitest";
import {
  countSignificantFigures,
  minSignificantFigures,
  roundToSignificantFigures,
  formatSignificantFigures,
} from "../significant-figures";

describe("countSignificantFigures", () => {
  it("counts plain integers without a decimal, ignoring trailing zeros", () => {
    expect(countSignificantFigures("1200")).toBe(2);
    expect(countSignificantFigures("50")).toBe(1);
    expect(countSignificantFigures("105")).toBe(3);
  });

  it("counts trailing zeros as significant once a decimal point is present", () => {
    expect(countSignificantFigures("120.")).toBe(3);
    expect(countSignificantFigures("5.00")).toBe(3);
    expect(countSignificantFigures("100.0")).toBe(4);
  });

  it("ignores leading zeros", () => {
    expect(countSignificantFigures("0.0012")).toBe(2);
    expect(countSignificantFigures("0.0120")).toBe(3);
  });

  it("counts captive zeros between non-zero digits", () => {
    expect(countSignificantFigures("1002")).toBe(4);
    expect(countSignificantFigures("10.02")).toBe(4);
  });

  it("counts only the mantissa in scientific notation", () => {
    expect(countSignificantFigures("1.20e3")).toBe(3);
    expect(countSignificantFigures("6e5")).toBe(1);
  });

  it("returns 0 for empty or non-numeric input", () => {
    expect(countSignificantFigures("")).toBe(0);
    expect(countSignificantFigures("abc")).toBe(0);
  });
});

describe("minSignificantFigures", () => {
  it("returns the smallest count across several measurements", () => {
    expect(minSignificantFigures(["12.50", "3", "6.022"])).toBe(1);
    expect(minSignificantFigures(["12.50", "6.022"])).toBe(4);
  });
});

describe("roundToSignificantFigures", () => {
  it("rounds to the requested number of significant figures", () => {
    expect(roundToSignificantFigures(3.14159, 3)).toBeCloseTo(3.14, 10);
    expect(roundToSignificantFigures(123456, 2)).toBe(120000);
    expect(roundToSignificantFigures(0.0004567, 2)).toBeCloseTo(0.00046, 10);
  });

  it("leaves zero and non-finite values untouched", () => {
    expect(roundToSignificantFigures(0, 3)).toBe(0);
    expect(roundToSignificantFigures(Infinity, 3)).toBe(Infinity);
  });
});

describe("formatSignificantFigures", () => {
  it("pads trailing zeros to show the correct precision", () => {
    expect(formatSignificantFigures(5, 3)).toBe("5.00");
    expect(formatSignificantFigures(3.14159, 3)).toBe("3.14");
  });

  it("handles values that need zero decimal places", () => {
    expect(formatSignificantFigures(123456, 2)).toBe("120000");
  });
});
