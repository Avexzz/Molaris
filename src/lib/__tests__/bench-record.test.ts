import { describe, expect, it } from "vitest";
import {
  buildPayload,
  canonicalize,
  fromJson,
  hashPayload,
  isImportError,
  isSealError,
  sealRecord,
  toJson,
  toMarkdown,
  verifyRecord,
  type BenchRecord,
} from "../bench-record";
import { isPrepError, planPreparation, type PrepInput, type PrepResult } from "../chemistry/prep";

// A fixed instant so the digest of a given preparation is reproducible.
const SEALED_AT = 1_700_000_000_000;

const NAOH_INPUT: PrepInput = {
  source: { kind: "solid", formula: "NaOH", purity: 0.97 },
  target: { concentration: { kind: "molar", value: 0.5 }, volumeMl: 250 },
};

function prepResult(input: PrepInput = NAOH_INPUT): PrepResult {
  const result = planPreparation(input);
  if (isPrepError(result)) {
    throw new Error(`Unexpected prep error: ${JSON.stringify(result)}`);
  }
  return result;
}

async function seal(overrides: Partial<Parameters<typeof sealRecord>[0]> = {}) {
  const record = await sealRecord({
    title: "EXP-024 titrant",
    input: NAOH_INPUT,
    result: prepResult(),
    sealedAt: SEALED_AT,
    ...overrides,
  });
  if (isSealError(record)) throw new Error(`Unexpected seal error: ${record.code}`);
  return record;
}

describe("bench records", () => {
  describe("canonicalization", () => {
    it("does not depend on the order the keys were built in", () => {
      expect(canonicalize({ b: 2, a: 1 })).toBe(canonicalize({ a: 1, b: 2 }));
      expect(canonicalize({ b: 2, a: 1 })).toBe('{"a":1,"b":2}');
    });

    it("sorts nested keys too", () => {
      expect(canonicalize({ outer: { z: 1, a: 2 } })).toBe('{"outer":{"a":2,"z":1}}');
    });

    it("treats an absent key and an undefined key as the same data", () => {
      expect(canonicalize({ a: 1, b: undefined })).toBe(canonicalize({ a: 1 }));
    });

    it("keeps array order, because recipe steps are a sequence", () => {
      expect(canonicalize([1, 2])).not.toBe(canonicalize([2, 1]));
    });

    it("refuses a non-finite number rather than hashing a lie", () => {
      expect(() => canonicalize({ value: Number.POSITIVE_INFINITY })).toThrow();
      expect(() => canonicalize({ value: Number.NaN })).toThrow();
    });
  });

  describe("sealing", () => {
    it("produces a 64-character hex digest", async () => {
      const record = await seal();
      expect(record.hash).toMatch(/^[0-9a-f]{64}$/);
      expect(record.id).toBe(record.hash.slice(0, 16));
    });

    it("verifies against its own payload", async () => {
      const record = await seal();
      expect(await verifyRecord(record)).toBe(true);
    });

    it("gives the same digest for the same preparation sealed at the same instant", async () => {
      const a = await seal();
      const b = await seal();
      expect(b.hash).toBe(a.hash);
    });

    it("gives a different digest once the instant differs", async () => {
      const a = await seal();
      const b = await seal({ sealedAt: SEALED_AT + 1 });
      expect(b.hash).not.toBe(a.hash);
    });

    it("fails verification after the result is edited", async () => {
      const record = await seal();
      const tampered: BenchRecord = {
        ...record,
        payload: {
          ...record.payload,
          result: { ...record.payload.result, achievedMolarity: 0.6 },
        },
      };
      expect(await verifyRecord(tampered)).toBe(false);
    });

    it("fails verification after the notes are edited", async () => {
      const record = await seal({ notes: "weighed on balance 2" });
      const tampered: BenchRecord = {
        ...record,
        payload: { ...record.payload, notes: "weighed on balance 3" },
      };
      expect(await verifyRecord(tampered)).toBe(false);
    });

    it("falls back to a placeholder title rather than sealing a blank one", () => {
      const payload = buildPayload({
        title: "   ",
        input: NAOH_INPUT,
        result: prepResult(),
        sealedAt: SEALED_AT,
      });
      expect(payload.title).toBe("Untitled preparation");
    });

    it("records the consumed lot inside the hashed payload", async () => {
      const consumed = {
        reagentId: "seed-naoh",
        name: "Sodium hydroxide pellets",
        lot: "22F-118",
        amount: 5.1543,
        unit: "g" as const,
      };
      const withLot = await seal({ consumed });
      const withoutLot = await seal();
      expect(withLot.payload.consumed).toEqual(consumed);
      // Changing which bottle was used has to change the seal.
      expect(withLot.hash).not.toBe(withoutLot.hash);
    });

    it("hashes the payload, not the wrapper", async () => {
      const record = await seal();
      expect(await hashPayload(record.payload)).toBe(record.hash);
    });
  });

  describe("export and reimport", () => {
    it("survives a JSON round trip with the seal intact", async () => {
      const record = await seal({ notes: "bench run 1" });
      const reimported = fromJson(toJson(record));
      if (isImportError(reimported)) throw new Error(`Unexpected import error: ${reimported.code}`);
      expect(reimported.hash).toBe(record.hash);
      expect(await verifyRecord(reimported)).toBe(true);
    });

    it("rejects text that is not JSON", () => {
      expect(fromJson("not json at all")).toEqual({ code: "malformed-json" });
    });

    it("rejects JSON that is not a record", () => {
      expect(fromJson('{"foo":1}')).toEqual({ code: "not-a-record" });
      expect(fromJson("null")).toEqual({ code: "not-a-record" });
      expect(fromJson("[]")).toEqual({ code: "not-a-record" });
    });

    it("writes markdown carrying the recipe, the seal and the lot", async () => {
      const record = await seal({
        consumed: {
          reagentId: "seed-naoh",
          name: "Sodium hydroxide pellets",
          lot: "22F-118",
          amount: 5.1543,
          unit: "g",
        },
        notes: "balance calibrated same day",
      });
      const md = toMarkdown(record);

      expect(md).toContain("# EXP-024 titrant");
      expect(md).toContain(`sha256 ${record.hash}`);
      expect(md).toContain("from-solid");
      expect(md).toContain("22F-118");
      expect(md).toContain("balance calibrated same day");
      // Every recipe step must appear, numbered.
      expect(md).toContain("1. weigh");
      expect(md).toContain("6. label");
    });

    it("omits the notes section when nothing was written", async () => {
      const record = await seal({
        title: "Plain saline",
        input: {
          source: { kind: "solid", formula: "NaCl", purity: 1 },
          target: { concentration: { kind: "molar", value: 0.1 }, volumeMl: 250 },
        },
        result: prepResult({
          source: { kind: "solid", formula: "NaCl", purity: 1 },
          target: { concentration: { kind: "molar", value: 0.1 }, volumeMl: 250 },
        }),
      });
      const md = toMarkdown(record);
      expect(md).toContain("## Procedure");
      expect(md).not.toContain("## Notes");
    });
  });
});
