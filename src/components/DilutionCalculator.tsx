import { useCallback, useState } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import { InstrumentScreen } from "./InstrumentScreen";
import { ArcanePanel } from "./ArcanePanel";
import { PixelFlask } from "./pixel/PixelAssets";
import { useTranslation } from "@/lib/i18n";
import { solveDilution, type DilutionResult, type DilutionTarget } from "@/lib/chemistry/dilution";
import {
  minSignificantFigures,
  formatSignificantFigures,
} from "@/lib/chemistry/significant-figures";

type FieldValues = { c1: string; v1: string; c2: string; v2: string };

type HistoryItem = {
  target: DilutionTarget;
  values: FieldValues;
  value: number;
  timestamp: string;
};

const HISTORY_KEY = "molaris.dilution.history.v1";
const MAX_HISTORY = 12;
const FIELDS: DilutionTarget[] = ["c1", "v1", "c2", "v2"];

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

export function DilutionCalculator() {
  const { t } = useTranslation();
  const [target, setTarget] = useState<DilutionTarget>("v2");
  const [values, setValues] = useState<FieldValues>({ c1: "", v1: "", c2: "", v2: "" });
  const [result, setResult] = useState<DilutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>(loadHistory);

  const fieldLabels: Record<DilutionTarget, string> = {
    c1: t((d) => d.dilution.concentration1),
    v1: t((d) => d.dilution.volume1),
    c2: t((d) => d.dilution.concentration2),
    v2: t((d) => d.dilution.volume2),
  };
  const errorFieldLabels: Record<DilutionTarget, string> = {
    c1: t((d) => d.dilution.errors.concentration1),
    v1: t((d) => d.dilution.errors.volume1),
    c2: t((d) => d.dilution.errors.concentration2),
    v2: t((d) => d.dilution.errors.volume2),
  };

  const calculate = useCallback(() => {
    const numeric: Record<DilutionTarget, number | undefined> = {
      c1: values.c1.trim() === "" ? undefined : Number(values.c1),
      v1: values.v1.trim() === "" ? undefined : Number(values.v1),
      c2: values.c2.trim() === "" ? undefined : Number(values.c2),
      v2: values.v2.trim() === "" ? undefined : Number(values.v2),
    };
    const outcome = solveDilution({ target, ...numeric });
    if ("code" in outcome) {
      setResult(null);
      if (outcome.code === "select-unknown") setError(t((d) => d.dilution.errors.selectUnknown));
      else if (outcome.code === "missing-values")
        setError(t((d) => d.dilution.errors.needThreeValues));
      else if (outcome.field)
        setError(t((d) => d.dilution.errors.mustBePositive(errorFieldLabels[outcome.field!])));
      return;
    }
    setResult(outcome);
    setError(null);
    const item: HistoryItem = {
      target,
      values: { ...values },
      value: outcome.value,
      timestamp: new Date().toLocaleString(),
    };
    setHistory((prev) => {
      const next = [item, ...prev].slice(0, MAX_HISTORY);
      saveHistory(next);
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, values]);

  const handleClear = () => {
    setValues({ c1: "", v1: "", c2: "", v2: "" });
    setResult(null);
    setError(null);
  };

  const handleExample = (example: {
    target: DilutionTarget;
    c1: string;
    v1: string;
    c2: string;
    v2: string;
  }) => {
    setTarget(example.target);
    setValues({ c1: example.c1, v1: example.v1, c2: example.c2, v2: example.v2 });
    setResult(null);
    setError(null);
  };

  const handleClearHistory = () => {
    if (window.confirm(t((d) => d.dilution.clearAllConfirm))) {
      setHistory([]);
      saveHistory([]);
    }
  };

  return (
    <div className="space-y-4">
      <ArcanePanel
        title={t((d) => d.dilution.title)}
        hint={t((d) => d.dilution.hint)}
        variant="instrument"
        serial="DL-001"
      >
        <InstrumentScreen label={t((d) => d.dilution.calcEngine)} className="p-4">
          <div className="mb-3">
            <span className="mb-1 block font-mono text-[9px] tracking-[0.15em] text-muted-foreground/60">
              {t((d) => d.dilution.solveFor)}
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
            {FIELDS.map((field) => (
              <label key={field} className="block">
                <span className="mb-1 block font-mono text-[9px] tracking-[0.15em] text-muted-foreground/60">
                  {fieldLabels[field]}
                </span>
                <input
                  type="number"
                  step="any"
                  disabled={target === field}
                  value={values[field]}
                  onChange={(e) => setValues((v) => ({ ...v, [field]: e.target.value }))}
                  placeholder={target === field ? t((d) => d.dilution.unknown) : "0.000"}
                  className="density-control w-full border border-border bg-panel-inner px-3 font-mono text-sm text-foreground placeholder:text-muted-foreground/30 focus:border-cyan focus:outline-none disabled:opacity-40"
                />
              </label>
            ))}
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
                <PixelFlask size={14} className="text-copper/70" />
                <span className="font-mono text-[8px] tracking-[0.2em] text-muted-foreground/40">
                  {t((d) => d.dilution.sampleLabels)}
                </span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {t((d) => d.dilution.examples).map((ex) => (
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
          title={t((d) => d.dilution.resultLabel)}
          hint={fieldLabels[result.target]}
          variant="monitor"
          serial="DL-002"
        >
          <div className="density-panel">
            <div className="yield-readout">
              <span>{fieldLabels[result.target].toUpperCase()}</span>
              <strong>{formatNumber(result.value)}</strong>
              {(() => {
                const sigFigs = minSignificantFigures(
                  FIELDS.filter((f) => f !== result.target).map((f) => values[f]),
                );
                return sigFigs > 0 ? (
                  <em>
                    {t((d) => d.common.measuredPrecision)} ·{" "}
                    {formatSignificantFigures(result.value, sigFigs)} (
                    {t((d) => d.common.sigFigs(sigFigs))})
                  </em>
                ) : null;
              })()}
            </div>
            <div className="mt-3 border border-border bg-panel-inner">
              <div className="border-b border-border px-3 py-1.5">
                <span className="font-mono text-[9px] tracking-[0.15em] text-muted-foreground/60">
                  {t((d) => d.dilution.stepsTitle)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-4">
                {FIELDS.map((field) => (
                  <div key={field} className="border border-border/60 bg-background/50 px-2 py-1.5">
                    <div className="font-mono text-[8px] text-muted-foreground/50">
                      {field.toUpperCase()}
                    </div>
                    <div
                      className={`mt-0.5 font-mono text-xs ${
                        field === result.target ? "text-cyan" : "text-foreground"
                      }`}
                    >
                      {formatNumber(result[field])}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </ArcanePanel>
      )}

      <ArcanePanel
        title={t((d) => d.dilution.benchRecord)}
        hint={`${history.length} / ${MAX_HISTORY}`}
        variant="ledger"
        serial="DL-003"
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
            {t((d) => d.dilution.noCalculations)}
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
