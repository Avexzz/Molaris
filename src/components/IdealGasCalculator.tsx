import { useCallback, useState } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import { InstrumentScreen } from "./InstrumentScreen";
import { ArcanePanel } from "./ArcanePanel";
import { PixelThermometer } from "./pixel/PixelAssets";
import { useTranslation } from "@/lib/i18n";
import {
  solveIdealGas,
  PRESSURE_UNITS,
  VOLUME_UNITS,
  TEMPERATURE_UNITS,
  type GasResult,
  type GasTarget,
  type PressureUnit,
  type VolumeUnit,
  type TemperatureUnit,
} from "@/lib/chemistry/ideal-gas";
import {
  minSignificantFigures,
  formatSignificantFigures,
} from "@/lib/chemistry/significant-figures";

type FieldValues = { p: string; v: string; n: string; t: string };
type Units = { pUnit: PressureUnit; vUnit: VolumeUnit; tUnit: TemperatureUnit };

type HistoryItem = {
  target: GasTarget;
  values: FieldValues;
  units: Units;
  value: number;
  timestamp: string;
};

const HISTORY_KEY = "molaris.idealGas.history.v1";
const MAX_HISTORY = 12;
const FIELDS: GasTarget[] = ["p", "v", "n", "t"];

function loadHistory(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_HISTORY) : [];
  } catch {
    return [];
  }
}

function saveHistory(items: HistoryItem[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items));
  } catch {
    /* noop */
  }
}

function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return "—";
  const magnitude = Math.abs(value);
  if (magnitude !== 0 && (magnitude >= 1e6 || magnitude < 1e-4)) {
    return value.toExponential(4);
  }
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 6 }).format(value);
}

export function IdealGasCalculator() {
  const { t } = useTranslation();
  const [target, setTarget] = useState<GasTarget>("v");
  const [values, setValues] = useState<FieldValues>({ p: "", v: "", n: "", t: "" });
  const [units, setUnits] = useState<Units>({ pUnit: "atm", vUnit: "L", tUnit: "K" });
  const [result, setResult] = useState<GasResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>(loadHistory);

  const fieldLabels: Record<GasTarget, string> = {
    p: t((d) => d.idealGas.pressure),
    v: t((d) => d.idealGas.volume),
    n: t((d) => d.idealGas.moles),
    t: t((d) => d.idealGas.temperature),
  };
  const errorFieldLabels: Record<GasTarget, string> = {
    p: t((d) => d.idealGas.errors.pressure),
    v: t((d) => d.idealGas.errors.volume),
    n: t((d) => d.idealGas.errors.moles),
    t: t((d) => d.idealGas.errors.temperature),
  };

  const calculate = useCallback(() => {
    const numeric = {
      p: values.p.trim() === "" ? undefined : Number(values.p),
      v: values.v.trim() === "" ? undefined : Number(values.v),
      n: values.n.trim() === "" ? undefined : Number(values.n),
      t: values.t.trim() === "" ? undefined : Number(values.t),
    };
    const outcome = solveIdealGas({
      target,
      ...numeric,
      pUnit: units.pUnit,
      vUnit: units.vUnit,
      tUnit: units.tUnit,
    });
    if ("code" in outcome) {
      setResult(null);
      if (outcome.code === "select-unknown") setError(t((d) => d.idealGas.errors.selectUnknown));
      else if (outcome.code === "missing-values")
        setError(t((d) => d.idealGas.errors.needThreeValues));
      else if (outcome.code === "below-absolute-zero")
        setError(t((d) => d.idealGas.errors.temperatureBelowZero));
      else if (outcome.field)
        setError(t((d) => d.idealGas.errors.mustBePositive(errorFieldLabels[outcome.field!])));
      return;
    }
    setResult(outcome);
    setError(null);
    const item: HistoryItem = {
      target,
      values: { ...values },
      units: { ...units },
      value: outcome.value,
      timestamp: new Date().toLocaleString(),
    };
    setHistory((prev) => {
      const next = [item, ...prev].slice(0, MAX_HISTORY);
      saveHistory(next);
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, values, units]);

  const handleClear = () => {
    setValues({ p: "", v: "", n: "", t: "" });
    setResult(null);
    setError(null);
  };

  const handleExample = (example: {
    target: GasTarget;
    p: string;
    pUnit: PressureUnit;
    v: string;
    n: string;
    t: string;
    tUnit: TemperatureUnit;
  }) => {
    setTarget(example.target);
    setValues({ p: example.p, v: example.v, n: example.n, t: example.t });
    setUnits((u) => ({ ...u, pUnit: example.pUnit, tUnit: example.tUnit }));
    setResult(null);
    setError(null);
  };

  const handleClearHistory = () => {
    if (window.confirm(t((d) => d.idealGas.clearAllConfirm))) {
      setHistory([]);
      saveHistory([]);
    }
  };

  const resultUnit: Record<GasTarget, string> = {
    p: result?.pUnit ?? units.pUnit,
    v: result?.vUnit ?? units.vUnit,
    n: "mol",
    t: result?.tUnit ?? units.tUnit,
  };

  return (
    <div className="space-y-4">
      <ArcanePanel
        title={t((d) => d.idealGas.title)}
        hint={t((d) => d.idealGas.hint)}
        variant="instrument"
        serial="IG-001"
      >
        <InstrumentScreen label={t((d) => d.idealGas.calcEngine)} className="p-4">
          <div className="mb-3">
            <span className="mb-1 block font-mono text-[9px] tracking-[0.15em] text-muted-foreground/60">
              {t((d) => d.idealGas.solveFor)}
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {FIELDS.map((field) => (
                <button
                  key={field}
                  type="button"
                  onClick={() => {
                    setTarget(field);
                    setResult(null);
                    setError(null);
                  }}
                  className={`border px-2 py-1.5 font-mono text-[10px] uppercase transition-colors duration-150 ${
                    target === field
                      ? "border-cyan bg-cyan/10 text-cyan"
                      : "border-border bg-panel-elevated text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {field.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block font-mono text-[9px] tracking-[0.15em] text-muted-foreground/60">
                {fieldLabels.p}
              </span>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  step="any"
                  disabled={target === "p"}
                  value={values.p}
                  onChange={(e) => setValues((v) => ({ ...v, p: e.target.value }))}
                  placeholder={target === "p" ? t((d) => d.idealGas.unknown) : "0.000"}
                  className="density-control w-full min-w-0 flex-1 border border-border bg-panel-inner px-3 font-mono text-sm text-foreground placeholder:text-muted-foreground/30 focus:border-cyan focus:outline-none disabled:opacity-40"
                />
                <select
                  value={units.pUnit}
                  onChange={(e) =>
                    setUnits((u) => ({ ...u, pUnit: e.target.value as PressureUnit }))
                  }
                  className="density-control border border-border bg-panel-inner px-2 font-mono text-xs text-foreground focus:border-cyan focus:outline-none"
                >
                  {PRESSURE_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </label>

            <label className="block">
              <span className="mb-1 block font-mono text-[9px] tracking-[0.15em] text-muted-foreground/60">
                {fieldLabels.v}
              </span>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  step="any"
                  disabled={target === "v"}
                  value={values.v}
                  onChange={(e) => setValues((v) => ({ ...v, v: e.target.value }))}
                  placeholder={target === "v" ? t((d) => d.idealGas.unknown) : "0.000"}
                  className="density-control w-full min-w-0 flex-1 border border-border bg-panel-inner px-3 font-mono text-sm text-foreground placeholder:text-muted-foreground/30 focus:border-cyan focus:outline-none disabled:opacity-40"
                />
                <select
                  value={units.vUnit}
                  onChange={(e) => setUnits((u) => ({ ...u, vUnit: e.target.value as VolumeUnit }))}
                  className="density-control border border-border bg-panel-inner px-2 font-mono text-xs text-foreground focus:border-cyan focus:outline-none"
                >
                  {VOLUME_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </label>

            <label className="block">
              <span className="mb-1 block font-mono text-[9px] tracking-[0.15em] text-muted-foreground/60">
                {fieldLabels.n}
              </span>
              <input
                type="number"
                step="any"
                disabled={target === "n"}
                value={values.n}
                onChange={(e) => setValues((v) => ({ ...v, n: e.target.value }))}
                placeholder={target === "n" ? t((d) => d.idealGas.unknown) : "0.000"}
                className="density-control w-full border border-border bg-panel-inner px-3 font-mono text-sm text-foreground placeholder:text-muted-foreground/30 focus:border-cyan focus:outline-none disabled:opacity-40"
              />
            </label>

            <label className="block">
              <span className="mb-1 block font-mono text-[9px] tracking-[0.15em] text-muted-foreground/60">
                {fieldLabels.t}
              </span>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  step="any"
                  disabled={target === "t"}
                  value={values.t}
                  onChange={(e) => setValues((v) => ({ ...v, t: e.target.value }))}
                  placeholder={target === "t" ? t((d) => d.idealGas.unknown) : "0.000"}
                  className="density-control w-full min-w-0 flex-1 border border-border bg-panel-inner px-3 font-mono text-sm text-foreground placeholder:text-muted-foreground/30 focus:border-cyan focus:outline-none disabled:opacity-40"
                />
                <select
                  value={units.tUnit}
                  onChange={(e) =>
                    setUnits((u) => ({ ...u, tUnit: e.target.value as TemperatureUnit }))
                  }
                  className="density-control border border-border bg-panel-inner px-2 font-mono text-xs text-foreground focus:border-cyan focus:outline-none"
                >
                  {TEMPERATURE_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </label>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={calculate}
              className="density-control border border-copper/40 bg-copper/10 px-4 text-xs text-copper transition-colors hover:bg-copper/20"
            >
              {t((d) => d.common.calculate)}
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="density-control border border-border px-3 text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              {t((d) => d.common.clear)}
            </button>
          </div>

          {error && (
            <div
              role="alert"
              aria-live="assertive"
              className="mt-3 flex items-start gap-2 border border-danger/30 bg-danger/5 px-3 py-2 text-xs text-danger"
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!result && !error && (
            <div className="mt-3">
              <div className="flex items-center gap-1.5">
                <PixelThermometer size={14} className="text-copper/70" />
                <span className="font-mono text-[8px] tracking-[0.2em] text-muted-foreground/40">
                  {t((d) => d.idealGas.sampleLabels)}
                </span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {t((d) => d.idealGas.examples).map((ex) => (
                  <button
                    key={ex.label}
                    type="button"
                    onClick={() => handleExample(ex)}
                    className="border border-border bg-panel-elevated px-2 py-1 font-mono text-[10px] text-muted-foreground transition-colors hover:border-cyan/30 hover:text-cyan"
                  >
                    {ex.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </InstrumentScreen>
      </ArcanePanel>

      {result && (
        <ArcanePanel
          title={t((d) => d.idealGas.resultLabel)}
          hint={fieldLabels[result.target]}
          variant="monitor"
          serial="IG-002"
        >
          <div className="density-panel">
            <div className="yield-readout">
              <span>{fieldLabels[result.target].toUpperCase()}</span>
              <strong>
                {formatNumber(result.value)}
                <small>{resultUnit[result.target]}</small>
              </strong>
              {(() => {
                const sigFigs = minSignificantFigures(
                  FIELDS.filter((f) => f !== result.target).map((f) => values[f]),
                );
                return sigFigs > 0 ? (
                  <em>
                    {t((d) => d.common.measuredPrecision)} ·{" "}
                    {formatSignificantFigures(result.value, sigFigs)} {resultUnit[result.target]} (
                    {t((d) => d.common.sigFigs(sigFigs))})
                  </em>
                ) : null;
              })()}
            </div>
            <div className="mt-3 border border-border bg-panel-inner">
              <div className="border-b border-border px-3 py-1.5">
                <span className="font-mono text-[9px] tracking-[0.15em] text-muted-foreground/60">
                  {t((d) => d.idealGas.stepsTitle)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-4">
                <GasFieldCell
                  label="P"
                  value={formatNumber(result.p)}
                  unit={result.pUnit}
                  active={result.target === "p"}
                />
                <GasFieldCell
                  label="V"
                  value={formatNumber(result.v)}
                  unit={result.vUnit}
                  active={result.target === "v"}
                />
                <GasFieldCell
                  label="n"
                  value={formatNumber(result.n)}
                  unit="mol"
                  active={result.target === "n"}
                />
                <GasFieldCell
                  label="T"
                  value={formatNumber(result.t)}
                  unit={result.tUnit}
                  active={result.target === "t"}
                />
              </div>
            </div>
          </div>
        </ArcanePanel>
      )}

      <ArcanePanel
        title={t((d) => d.idealGas.benchRecord)}
        hint={`${history.length} / ${MAX_HISTORY}`}
        variant="ledger"
        serial="IG-003"
        actions={
          history.length > 0 ? (
            <button
              type="button"
              onClick={handleClearHistory}
              className="flex items-center gap-1 text-[10px] text-muted-foreground/50 transition-colors hover:text-danger"
            >
              <Trash2 className="h-3 w-3" />
              {t((d) => d.common.clear)}
            </button>
          ) : undefined
        }
      >
        {history.length === 0 ? (
          <div className="density-panel grid min-h-[80px] place-items-center text-center text-xs text-muted-foreground/40">
            {t((d) => d.idealGas.noCalculations)}
          </div>
        ) : (
          <div className="density-panel space-y-1">
            {history.map((item, idx) => (
              <div
                key={`${item.timestamp}-${idx}`}
                className="flex items-center justify-between border border-border/50 bg-panel-elevated/50 px-3 py-2"
              >
                <div className="font-mono text-xs text-foreground">
                  {fieldLabels[item.target]} = {formatNumber(item.value)}
                </div>
                <span className="font-mono text-[9px] text-muted-foreground/30">
                  {item.timestamp}
                </span>
              </div>
            ))}
          </div>
        )}
      </ArcanePanel>
    </div>
  );
}

function GasFieldCell({
  label,
  value,
  unit,
  active,
}: {
  label: string;
  value: string;
  unit: string;
  active: boolean;
}) {
  return (
    <div className="border border-border/60 bg-background/50 px-2 py-1.5">
      <div className="font-mono text-[8px] text-muted-foreground/50">{label}</div>
      <div className={`mt-0.5 font-mono text-xs ${active ? "text-cyan" : "text-foreground"}`}>
        {value} <span className="text-muted-foreground/40">{unit}</span>
      </div>
    </div>
  );
}
