/**
 * Ideal gas engine: solves PV = nRT for any one missing variable given
 * the other three, with unit conversion for pressure and temperature.
 */

export const R_L_ATM_PER_MOL_K = 0.0820573660809596;

export type PressureUnit = "atm" | "kPa" | "mmHg";
export type VolumeUnit = "L" | "mL";
export type TemperatureUnit = "K" | "C";

export const PRESSURE_UNITS: PressureUnit[] = ["atm", "kPa", "mmHg"];
export const VOLUME_UNITS: VolumeUnit[] = ["L", "mL"];
export const TEMPERATURE_UNITS: TemperatureUnit[] = ["K", "C"];

function pressureToAtm(value: number, unit: PressureUnit): number {
  switch (unit) {
    case "atm":
      return value;
    case "kPa":
      return value / 101.325;
    case "mmHg":
      return value / 760;
  }
}

function atmToPressure(value: number, unit: PressureUnit): number {
  switch (unit) {
    case "atm":
      return value;
    case "kPa":
      return value * 101.325;
    case "mmHg":
      return value * 760;
  }
}

function volumeToLiters(value: number, unit: VolumeUnit): number {
  return unit === "L" ? value : value / 1000;
}

function litersToVolume(value: number, unit: VolumeUnit): number {
  return unit === "L" ? value : value * 1000;
}

function temperatureToKelvin(value: number, unit: TemperatureUnit): number {
  return unit === "K" ? value : value + 273.15;
}

function kelvinToTemperature(value: number, unit: TemperatureUnit): number {
  return unit === "K" ? value : value - 273.15;
}

export type GasTarget = "p" | "v" | "n" | "t";

export type GasInput = {
  target: GasTarget;
  p?: number;
  pUnit: PressureUnit;
  v?: number;
  vUnit: VolumeUnit;
  n?: number;
  t?: number;
  tUnit: TemperatureUnit;
};

export type GasStep = {
  label: string;
  expression: string;
  value: number;
  unit: string;
};

export type GasResult = {
  target: GasTarget;
  p: number;
  pUnit: PressureUnit;
  v: number;
  vUnit: VolumeUnit;
  n: number;
  t: number;
  tUnit: TemperatureUnit;
  value: number;
  steps: GasStep[];
};

export type GasErrorCode =
  "select-unknown" | "missing-values" | "invalid-value" | "below-absolute-zero";

export type GasError = {
  code: GasErrorCode;
  field?: "p" | "v" | "n" | "t";
};

export function solveIdealGas(input: GasInput): GasResult | GasError {
  const { target } = input;
  if (!(["p", "v", "n", "t"] as GasTarget[]).includes(target)) {
    return { code: "select-unknown" };
  }

  const requiredFields = (["p", "v", "n", "t"] as GasTarget[]).filter((f) => f !== target);
  for (const field of requiredFields) {
    const raw = input[field];
    if (raw === undefined) {
      return { code: "missing-values" };
    }
    if (!Number.isFinite(raw)) {
      return { code: "invalid-value", field };
    }
    if (field === "t") {
      const kelvin = temperatureToKelvin(raw, input.tUnit);
      if (kelvin <= 0) {
        return { code: "below-absolute-zero", field: "t" };
      }
    } else if (raw <= 0) {
      return { code: "invalid-value", field };
    }
  }

  let pAtm = input.p !== undefined ? pressureToAtm(input.p, input.pUnit) : undefined;
  let vL = input.v !== undefined ? volumeToLiters(input.v, input.vUnit) : undefined;
  let n = input.n;
  let tK = input.t !== undefined ? temperatureToKelvin(input.t, input.tUnit) : undefined;

  const R = R_L_ATM_PER_MOL_K;

  switch (target) {
    case "p":
      pAtm = (n! * R * tK!) / vL!;
      break;
    case "v":
      vL = (n! * R * tK!) / pAtm!;
      break;
    case "n":
      n = (pAtm! * vL!) / (R * tK!);
      break;
    case "t":
      tK = (pAtm! * vL!) / (n! * R);
      break;
  }

  if (tK! <= 0) {
    return { code: "below-absolute-zero", field: "t" };
  }

  const p = atmToPressure(pAtm!, input.pUnit);
  const v = litersToVolume(vL!, input.vUnit);
  const t = kelvinToTemperature(tK!, input.tUnit);

  const value = { p, v, n: n!, t }[target];

  const steps: GasStep[] = [
    { label: "P", expression: `${pAtm!.toPrecision(8)} atm`, value: pAtm!, unit: "atm" },
    { label: "V", expression: `${vL!.toPrecision(8)} L`, value: vL!, unit: "L" },
    { label: "n", expression: `${n!.toPrecision(8)} mol`, value: n!, unit: "mol" },
    { label: "T", expression: `${tK!.toPrecision(8)} K`, value: tK!, unit: "K" },
    {
      label: "R",
      expression: "0.0820574 L atm / (mol K)",
      value: R,
      unit: "L atm / (mol K)",
    },
  ];

  return {
    target,
    p,
    pUnit: input.pUnit,
    v,
    vUnit: input.vUnit,
    n: n!,
    t,
    tUnit: input.tUnit,
    value,
    steps,
  };
}
