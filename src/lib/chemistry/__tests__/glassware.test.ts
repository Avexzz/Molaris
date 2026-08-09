import { describe, expect, it } from "vitest";
import {
  MAX_SINGLE_STEP_DILUTION_FACTOR,
  MIN_PRACTICAL_TRANSFER_ML,
  describeGlassware,
  selectFlask,
  selectTransferDevice,
  toleranceAt,
  type FlaskSelection,
  type TransferSelection,
} from "../glassware";

function expectFlask(result: ReturnType<typeof selectFlask>): FlaskSelection {
  if ("code" in result) throw new Error(`Unexpected error: ${result.code}`);
  return result;
}

function expectTransfer(result: ReturnType<typeof selectTransferDevice>): TransferSelection {
  if ("code" in result) throw new Error(`Unexpected error: ${result.code}`);
  return result;
}

describe("glassware catalogue", () => {
  describe("flask selection", () => {
    it("matches a standard volume exactly", () => {
      const r = expectFlask(selectFlask(500));
      expect(r.exact).toBe(true);
      expect(r.item.capacity).toBe(500);
      expect(r.item.tolerance).toBe(0.2);
    });

    it("steps up to the next size for a non-standard volume", () => {
      const r = expectFlask(selectFlask(300));
      expect(r.exact).toBe(false);
      expect(r.item.capacity).toBe(500);
    });

    it("rejects a volume beyond the largest flask", () => {
      expect(selectFlask(5000)).toEqual({ code: "volume-too-large", volumeMl: 5000 });
    });

    it("rejects non-positive volumes", () => {
      expect(selectFlask(0)).toEqual({ code: "invalid-volume", volumeMl: 0 });
      expect(selectFlask(-5)).toEqual({ code: "invalid-volume", volumeMl: -5 });
    });
  });

  describe("transfer device selection", () => {
    it("prefers an exact-capacity volumetric pipette", () => {
      const r = expectTransfer(selectTransferDevice(5));
      expect(r.item.kind).toBe("volumetric-pipette");
      expect(r.exact).toBe(true);
      expect(r.tolerance).toBe(0.015);
    });

    it("falls back to a burette for a non-standard millilitre volume", () => {
      // 4.15 mL is the HCl bench case — no volumetric pipette is calibrated
      // for it, so an adjustable-reading device has to be used.
      const r = expectTransfer(selectTransferDevice(4.15));
      expect(r.exact).toBe(false);
      expect(r.item.kind).toBe("burette");
      expect(r.item.capacity).toBe(10);
    });

    it("uses a micropipette below one millilitre", () => {
      const r = expectTransfer(selectTransferDevice(0.15));
      expect(r.item.kind).toBe("micropipette");
      expect(r.item.id).toBe("micro-p200");
      // Relative tolerance: 0.8% of 0.15 mL.
      expect(r.tolerance).toBeCloseTo(0.0012, 10);
    });

    it("picks the smallest micropipette that covers the volume", () => {
      expect(expectTransfer(selectTransferDevice(0.005)).item.id).toBe("micro-p20");
      expect(expectTransfer(selectTransferDevice(0.5)).item.id).toBe("micro-p1000");
    });

    it("refuses a volume below the smallest deliverable amount", () => {
      const tiny = MIN_PRACTICAL_TRANSFER_ML / 2;
      expect(selectTransferDevice(tiny)).toEqual({ code: "volume-too-small", volumeMl: tiny });
    });

    it("accepts exactly the minimum practical transfer", () => {
      const r = expectTransfer(selectTransferDevice(MIN_PRACTICAL_TRANSFER_ML));
      expect(r.item.kind).toBe("micropipette");
    });

    it("uses a graduated cylinder for large non-standard volumes", () => {
      const r = expectTransfer(selectTransferDevice(320));
      expect(r.item.kind).toBe("graduated-cylinder");
      expect(r.item.capacity).toBe(500);
    });
  });

  describe("tolerance", () => {
    it("returns fixed tolerance unchanged", () => {
      const r = expectTransfer(selectTransferDevice(5));
      expect(toleranceAt(r.item, 5)).toBe(0.015);
    });

    it("scales relative tolerance with the volume set", () => {
      const r = expectTransfer(selectTransferDevice(0.15));
      expect(toleranceAt(r.item, 0.1)).toBeCloseTo(0.0008, 10);
      expect(toleranceAt(r.item, 0.2)).toBeCloseTo(0.0016, 10);
    });
  });

  it("keeps a sane single-step dilution ceiling", () => {
    expect(MAX_SINGLE_STEP_DILUTION_FACTOR).toBeGreaterThan(1);
  });

  describe("labels", () => {
    it("describes millilitre glassware", () => {
      const r = expectFlask(selectFlask(500));
      expect(describeGlassware(r.item)).toBe("volumetric flask 500 mL (Class A)");
    });

    it("describes sub-millilitre devices in microlitres", () => {
      const r = expectTransfer(selectTransferDevice(0.15));
      expect(describeGlassware(r.item)).toBe("micropipette 200 µL");
    });
  });
});
