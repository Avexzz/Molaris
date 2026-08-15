/**
 * Sealed bench records: the traceability argument.
 *
 * A calculation nobody can audit is worth very little in a laboratory. When a
 * preparation is sealed, everything that produced it — the inputs, the recipe,
 * the reagent lot consumed, the engine version — is frozen into one payload,
 * canonicalized, and hashed with SHA-256. Re-hash the payload later and either
 * the digest matches or the record was edited after the fact. There is no third
 * outcome.
 *
 * Canonicalization is the load-bearing part: JSON.stringify does not guarantee
 * key order across engines or code paths, so two identical records could hash
 * differently. `canonicalize` sorts every object key recursively and drops
 * undefined values, so the digest depends on the data and nothing else.
 */

import { makeStore } from "./stores";
import { APP_VERSION } from "./version";
import type { PrepInput, PrepResult } from "./chemistry/prep";
import type { ReagentUnit } from "./inventory";

/** Bumped whenever a change to the engines would alter a stored result. */
export const RECORD_SCHEMA_VERSION = 1;

export type RecordKind = "preparation";

export type ConsumedLot = {
  reagentId: string;
  name: string;
  lot: string;
  amount: number;
  unit: ReagentUnit;
};

/**
 * The part that gets hashed. Nothing outside this object may influence the
 * digest, and nothing inside it may change after sealing.
 */
export type RecordPayload = {
  kind: RecordKind;
  schemaVersion: number;
  appVersion: string;
  /** Epoch ms the record was sealed. */
  sealedAt: number;
  /** Operator-supplied label, e.g. "EXP-024 titrant". */
  title: string;
  input: PrepInput;
  result: PrepResult;
  consumed: ConsumedLot | null;
  notes: string;
};

export type BenchRecord = {
  id: string;
  payload: RecordPayload;
  /** Lowercase hex SHA-256 of the canonical payload. */
  hash: string;
};

export type SealError =
  { code: "digest-unavailable" } | { code: "invalid-payload"; reason: string };

export function isSealError(value: BenchRecord | SealError): value is SealError {
  return "code" in value;
}

/* ---------------------------------------------------------- canonicalization */

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

/**
 * Deterministic JSON: keys sorted, undefined dropped, non-finite numbers
 * rejected. Two payloads with the same data always produce the same string,
 * whichever order the fields were built in.
 */
export function canonicalize(value: unknown): string {
  return JSON.stringify(normalize(value));
}

function normalize(value: unknown): Json {
  if (value === null) return null;

  if (Array.isArray(value)) {
    // Array order is meaningful — recipe steps are a sequence — so it is kept.
    return value.map((v) => normalize(v));
  }

  switch (typeof value) {
    case "number":
      if (!Number.isFinite(value)) {
        throw new Error("Cannot seal a record containing a non-finite number");
      }
      return value;
    case "string":
    case "boolean":
      return value;
    case "undefined":
      return null;
    case "object": {
      const source = value as Record<string, unknown>;
      const out: { [key: string]: Json } = {};
      for (const key of Object.keys(source).sort()) {
        // An absent key and a key set to undefined must hash the same way.
        if (source[key] === undefined) continue;
        out[key] = normalize(source[key]);
      }
      return out;
    }
    default:
      throw new Error(`Cannot seal a record containing a ${typeof value}`);
  }
}

/* ------------------------------------------------------------------ hashing */

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** True when this runtime can produce a digest at all. */
export function canSeal(): boolean {
  return typeof globalThis.crypto?.subtle?.digest === "function";
}

/**
 * SHA-256 of the canonical form of `payload`, as lowercase hex.
 *
 * Uses `crypto.subtle`, which the renderer and the Electron shell both provide
 * over the app's local origin. A record that cannot be hashed is not sealed —
 * an unverifiable "sealed" record would be worse than none.
 */
export async function hashPayload(payload: unknown): Promise<string> {
  const bytes = new TextEncoder().encode(canonicalize(payload));
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return toHex(digest);
}

/* ------------------------------------------------------------------ sealing */

export type SealInput = {
  title: string;
  input: PrepInput;
  result: PrepResult;
  consumed?: ConsumedLot | null;
  notes?: string;
  /** Epoch ms; defaults to now. Injected so tests are deterministic. */
  sealedAt?: number;
};

/** Builds the payload without hashing it, so a preview can show what will be sealed. */
export function buildPayload(input: SealInput): RecordPayload {
  return {
    kind: "preparation",
    schemaVersion: RECORD_SCHEMA_VERSION,
    appVersion: APP_VERSION,
    sealedAt: input.sealedAt ?? Date.now(),
    title: input.title.trim() || "Untitled preparation",
    input: input.input,
    result: input.result,
    consumed: input.consumed ?? null,
    notes: input.notes ?? "",
  };
}

export async function sealRecord(input: SealInput): Promise<BenchRecord | SealError> {
  if (!canSeal()) return { code: "digest-unavailable" };

  const payload = buildPayload(input);
  let hash: string;
  try {
    hash = await hashPayload(payload);
  } catch (error) {
    return {
      code: "invalid-payload",
      reason: error instanceof Error ? error.message : "unknown",
    };
  }

  // The digest is the identity: two identical preparations sealed at different
  // instants differ by `sealedAt`, so their ids differ too.
  return { id: hash.slice(0, 16), payload, hash };
}

/** Re-hashes a record and reports whether it still matches its seal. */
export async function verifyRecord(record: BenchRecord): Promise<boolean> {
  if (!canSeal()) return false;
  try {
    return (await hashPayload(record.payload)) === record.hash;
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------ exports */

function formatQuantity(value: number, decimals: number): string {
  return value.toFixed(decimals);
}

/**
 * Markdown for the lab notebook. Deliberately plain: it has to survive being
 * pasted into whatever the lab already uses.
 */
export function toMarkdown(record: BenchRecord): string {
  const { payload } = record;
  const r = payload.result;
  const lines: string[] = [];

  lines.push(`# ${payload.title}`);
  lines.push("");
  lines.push(`- **Sealed:** ${new Date(payload.sealedAt).toISOString()}`);
  lines.push(`- **Molaris:** v${payload.appVersion} (record schema ${payload.schemaVersion})`);
  lines.push(`- **Route:** ${r.route}`);
  lines.push(
    `- **Target:** ${formatQuantity(r.targetVolumeMl, 1)} mL at ${formatQuantity(r.targetMolarity, 6)} mol/L`,
  );
  lines.push(`- **Achieved:** ${formatQuantity(r.achievedMolarity, 6)} mol/L`);
  lines.push(
    `- **Combined uncertainty:** ${(r.uncertainty.combinedRelative * 100).toFixed(3)} % relative`,
  );
  if (payload.consumed) {
    const c = payload.consumed;
    lines.push(
      `- **Consumed:** ${formatQuantity(c.amount, 4)} ${c.unit} of ${c.name} (lot ${c.lot})`,
    );
  }
  lines.push("");

  lines.push("## Procedure");
  lines.push("");
  for (const step of r.steps) {
    const quantity = step.quantity
      ? ` — ${formatQuantity(step.quantity.value, step.quantity.unit === "g" ? 4 : 2)} ${step.quantity.unit}`
      : "";
    const glassware = step.glassware ? ` [${step.glassware.id}]` : "";
    lines.push(`${step.index + 1}. ${step.action}${quantity}${glassware}`);
  }
  lines.push("");

  if (r.warnings.length > 0) {
    lines.push("## Warnings");
    lines.push("");
    for (const w of r.warnings) {
      lines.push(`- **${w.severity}:** ${w.code}`);
    }
    lines.push("");
  }

  if (payload.notes.trim()) {
    lines.push("## Notes");
    lines.push("");
    lines.push(payload.notes.trim());
    lines.push("");
  }

  lines.push("## Seal");
  lines.push("");
  lines.push("```");
  lines.push(`sha256 ${record.hash}`);
  lines.push("```");
  lines.push("");
  lines.push(
    "_Re-hash the canonical payload of the exported JSON to verify this record was not edited._",
  );

  return lines.join("\n");
}

/** The full record as JSON — this is the form `verifyRecord` can check. */
export function toJson(record: BenchRecord): string {
  return JSON.stringify(record, null, 2);
}

export type ImportError = { code: "malformed-json" } | { code: "not-a-record" };

export function isImportError(value: BenchRecord | ImportError): value is ImportError {
  return "code" in value;
}

/** Parses an exported record back. Verification is a separate, explicit step. */
export function fromJson(text: string): BenchRecord | ImportError {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { code: "malformed-json" };
  }

  if (typeof parsed !== "object" || parsed === null) return { code: "not-a-record" };
  const candidate = parsed as Partial<BenchRecord>;
  if (
    typeof candidate.id !== "string" ||
    typeof candidate.hash !== "string" ||
    typeof candidate.payload !== "object" ||
    candidate.payload === null
  ) {
    return { code: "not-a-record" };
  }

  return candidate as BenchRecord;
}

/* -------------------------------------------------------------------- store */

const recordsInitial: { list: BenchRecord[] } = { list: [] };

const recordsStore = makeStore<{ list: BenchRecord[] }>("molaris.records.v1", recordsInitial);

export function useRecords() {
  return recordsStore.use();
}

export function listRecords(): BenchRecord[] {
  return recordsStore.get().list;
}

export function getRecord(id: string): BenchRecord | undefined {
  return recordsStore.get().list.find((r) => r.id === id);
}

/** Files a sealed record, newest first. Re-filing the same seal is a no-op. */
export function storeRecord(record: BenchRecord) {
  recordsStore.set((s) =>
    s.list.some((r) => r.hash === record.hash) ? s : { list: [record, ...s.list] },
  );
}

export function removeRecord(id: string) {
  recordsStore.set((s) => ({ list: s.list.filter((r) => r.id !== id) }));
}
