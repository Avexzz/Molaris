/**
 * Dilution engine: solves C1V1 = C2V2 for any one missing variable given
 * the other three. Units are left to the caller — the equation is a pure
 * ratio, so concentration and volume just need to be consistent within
 * each side.
 */

export type DilutionTarget = "c1" | "v1" | "c2" | "v2";

export type DilutionInput = {
  target: DilutionTarget;
  c1?: number;
  v1?: number;
  c2?: number;
  v2?: number;
};

export type DilutionStep = {
  label: DilutionTarget | "result";
  expression: string;
  value: number;
};

export type DilutionResult = {
  target: DilutionTarget;
  value: number;
  c1: number;
  v1: number;
  c2: number;
  v2: number;
  steps: DilutionStep[];
};

export type DilutionErrorCode = "select-unknown" | "missing-values" | "invalid-value";

export type DilutionError = {
  code: DilutionErrorCode;
  field?: DilutionTarget;
};

const FIELDS: DilutionTarget[] = ["c1", "v1", "c2", "v2"];

export function solveDilution(input: DilutionInput): DilutionResult | DilutionError {
  const { target } = input;
  if (!FIELDS.includes(target)) {
    return { code: "select-unknown" };
  }

  const known: Record<DilutionTarget, number | undefined> = {
    c1: input.c1,
    v1: input.v1,
    c2: input.c2,
    v2: input.v2,
  };

  for (const field of FIELDS) {
    if (field === target) continue;
    if (known[field] === undefined) {
      return { code: "missing-values" };
    }
    const value = known[field] as number;
    if (!Number.isFinite(value) || value <= 0) {
      return { code: "invalid-value", field };
    }
  }

  let { c1, v1, c2, v2 } = known as Record<DilutionTarget, number>;

  switch (target) {
    case "c1":
      c1 = (c2 * v2) / v1;
      break;
    case "v1":
      v1 = (c2 * v2) / c1;
      break;
    case "c2":
      c2 = (c1 * v1) / v2;
      break;
    case "v2":
      v2 = (c1 * v1) / c2;
      break;
  }

  const solvedValue = { c1, v1, c2, v2 }[target];

  const steps: DilutionStep[] = [
    { label: "c1", expression: "C1", value: c1 },
    { label: "v1", expression: "V1", value: v1 },
    { label: "c2", expression: "C2", value: c2 },
    { label: "v2", expression: "V2", value: v2 },
    { label: "result", expression: "C1 x V1 = C2 x V2", value: solvedValue },
  ];

  return { target, value: solvedValue, c1, v1, c2, v2, steps };
}
