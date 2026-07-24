import { useCallback, useEffect, useRef, useState } from "react";
import { Atom, AlertTriangle, Trash2 } from "lucide-react";
import { InstrumentScreen } from "./InstrumentScreen";
import { ArcanePanel, ModuleBadge } from "./ArcanePanel";
import { calculateMolarMass, type MolarMassResult } from "@/lib/chemistry/molar-mass";

type HistoryItem = {
  formula: string;
  normalizedFormula: string;
  result: MolarMassResult;
  timestamp: string;
  hasReferenceWarning: boolean;
};

const HISTORY_KEY = "molaris.molarMass.history.v1";
const MAX_HISTORY = 12;

const EXAMPLES = [
  { label: "Water", formula: "H2O" },
  { label: "Glucose", formula: "C6H12O6" },
  { label: "Sulfuric acid", formula: "H2SO4" },
  { label: "Calcium hydroxide", formula: "Ca(OH)2" },
  { label: "Copper sulfate pentahydrate", formula: "CuSO4*5H2O" },
  { label: "Potassium ferrocyanide", formula: "K4[Fe(CN)6]" },
];

function loadHistory(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_HISTORY);
  } catch {
    return [];
  }
}

function saveHistory(items: HistoryItem[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items));
  } catch {
    // localStorage full or unavailable
  }
}

export function MolarMassCalculator() {
  const [formula, setFormula] = useState("");
  const [result, setResult] = useState<MolarMassResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>(loadHistory);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const calculate = useCallback((value: string) => {
    const trimmed = value.trim();
    if (!trimmed) {
      setResult(null);
      setError(null);
      return;
    }
    try {
      const r = calculateMolarMass(trimmed);
      setResult(r);
      setError(null);

      const item: HistoryItem = {
        formula: trimmed,
        normalizedFormula: r.normalizedFormula,
        result: r,
        timestamp: new Date().toLocaleString(),
        hasReferenceWarning: r.warnings.length > 0,
      };
      setHistory((prev) => {
        const next = [item, ...prev.filter((h) => h.formula !== trimmed)].slice(0, MAX_HISTORY);
        saveHistory(next);
        return next;
      });
    } catch (e) {
      setResult(null);
      setError(e instanceof Error ? e.message : "Unknown error");
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    calculate(formula);
  };

  const handleClear = () => {
    setFormula("");
    setResult(null);
    setError(null);
    inputRef.current?.focus();
  };

  const handleExample = (f: string) => {
    setFormula(f);
    calculate(f);
  };

  const handleReuse = (f: string) => {
    setFormula(f);
    calculate(f);
  };

  const handleDeleteHistory = (idx: number) => {
    setHistory((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      saveHistory(next);
      return next;
    });
  };

  const handleClearHistory = () => {
    if (window.confirm("Clear all calculation history?")) {
      setHistory([]);
      saveHistory([]);
    }
  };

  const handleCopyResult = (r: MolarMassResult) => {
    const text = `${r.normalizedFormula}: ${r.totalMass.toFixed(4)} g/mol`;
    navigator.clipboard?.writeText(text);
  };

  return (
    <div className="space-y-4">
      {/* Input panel */}
      <ArcanePanel title="MOLAR MASS" hint="formula calculator">
        <InstrumentScreen label="CALC-ENGINE" className="p-4">
          <form onSubmit={handleSubmit}>
            <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr] md:items-end">
              <label className="block">
                <span className="mb-1 block font-mono text-[9px] tracking-[0.15em] text-muted-foreground/60">
                  FORMULA
                </span>
                <input
                  ref={inputRef}
                  value={formula}
                  onChange={(e) => setFormula(e.target.value)}
                  placeholder="e.g. H2SO4"
                  className="density-control w-full border border-border bg-panel-inner px-3 text-xs text-foreground font-mono placeholder:text-muted-foreground/40 focus:border-cyan focus:outline-none"
                  aria-label="Chemical formula"
                  aria-describedby={error ? "formula-error" : undefined}
                  aria-invalid={!!error}
                />
              </label>
              <div className="hidden font-mono text-muted-foreground/40 md:block">=</div>
              <div className="block">
                <span className="mb-1 block font-mono text-[9px] tracking-[0.15em] text-muted-foreground/60">
                  RESULT
                </span>
                <div className="density-control flex w-full items-center border border-border bg-panel-inner px-3 font-mono text-xs">
                  {result ? (
                    <span className="text-cyan">{result.totalMass.toFixed(4)} g/mol</span>
                  ) : (
                    <span className="text-muted-foreground/40">--</span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <button
                type="submit"
                className="density-control border border-copper/40 bg-copper/10 px-4 text-xs text-copper transition-colors hover:bg-copper/20"
              >
                Calculate
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="density-control border border-border px-3 text-xs text-muted-foreground transition-colors hover:text-foreground"
              >
                Clear
              </button>
            </div>
          </form>

          {/* Error */}
          {error && (
            <div
              id="formula-error"
              role="alert"
              aria-live="assertive"
              className="mt-3 flex items-start gap-2 border border-danger/30 bg-danger/5 px-3 py-2 text-xs text-danger"
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Examples */}
          {!result && !error && (
            <div className="mt-3">
              <span className="font-mono text-[8px] tracking-[0.2em] text-muted-foreground/50">
                EXAMPLES
              </span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {EXAMPLES.map((ex) => (
                  <button
                    key={ex.formula}
                    type="button"
                    onClick={() => handleExample(ex.formula)}
                    className="border border-border bg-panel-elevated px-2 py-1 font-mono text-[10px] text-muted-foreground transition-colors hover:border-cyan/40 hover:text-cyan"
                  >
                    {ex.label} <span className="text-muted-foreground/50">{ex.formula}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </InstrumentScreen>
      </ArcanePanel>

      {/* Result details */}
      {result && (
        <ArcanePanel title="COMPOSITION" hint={result.normalizedFormula}>
          <div className="density-panel">
            {/* Normalized formula */}
            <div className="mb-3 border border-border bg-panel-inner px-3 py-2">
              <span className="font-mono text-[9px] tracking-[0.15em] text-muted-foreground/60">
                NORMALIZED
              </span>
              <div className="mt-0.5 font-mono text-sm text-cyan">{result.normalizedFormula}</div>
            </div>

            {/* Warnings */}
            {result.warnings.map((w, i) => (
              <div
                key={i}
                className="mb-2 flex items-start gap-2 border border-highlight/30 bg-highlight/5 px-3 py-1.5 text-[10px] text-highlight"
                role="status"
                aria-live="polite"
              >
                <Atom className="mt-0.5 h-3 w-3 shrink-0" />
                <span>{w}</span>
              </div>
            ))}

            {/* Composition table */}
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-border">
                    <th className="font-mono text-[9px] tracking-[0.15em] text-muted-foreground/60 px-2 py-1.5">
                      ELEMENT
                    </th>
                    <th className="font-mono text-[9px] tracking-[0.15em] text-muted-foreground/60 px-2 py-1.5 text-right">
                      MASS (u)
                    </th>
                    <th className="font-mono text-[9px] tracking-[0.15em] text-muted-foreground/60 px-2 py-1.5 text-right">
                      COUNT
                    </th>
                    <th className="font-mono text-[9px] tracking-[0.15em] text-muted-foreground/60 px-2 py-1.5 text-right">
                      SUBTOTAL
                    </th>
                    <th className="font-mono text-[9px] tracking-[0.15em] text-muted-foreground/60 px-2 py-1.5 text-right">
                      MASS %
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {result.composition.map((item) => (
                    <tr key={item.symbol} className="border-b border-border/50">
                      <td className="px-2 py-1.5">
                        <span className="font-mono text-xs font-semibold text-foreground">
                          {item.symbol}
                        </span>
                        <span className="ml-1.5 text-[10px] text-muted-foreground/60">
                          {item.name}
                        </span>
                        {item.usesReferenceMass && (
                          <span className="ml-1 inline-block border border-highlight/30 px-1 font-mono text-[7px] text-highlight">
                            REF
                          </span>
                        )}
                      </td>
                      <td className="px-2 py-1.5 text-right font-mono text-[11px] text-foreground">
                        {item.atomicMass.toFixed(4)}
                      </td>
                      <td className="px-2 py-1.5 text-right font-mono text-[11px] text-foreground">
                        {item.atomCount}
                      </td>
                      <td className="px-2 py-1.5 text-right font-mono text-[11px] text-foreground">
                        {item.subtotal.toFixed(4)}
                      </td>
                      <td className="px-2 py-1.5 text-right font-mono text-[11px] text-foreground">
                        {item.massPercentage.toFixed(2)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-copper/30">
                    <td
                      colSpan={3}
                      className="px-2 py-1.5 font-mono text-[9px] tracking-[0.15em] text-muted-foreground/60"
                    >
                      TOTAL
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono text-xs font-semibold text-cyan">
                      {result.totalMass.toFixed(4)}
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono text-[11px] text-foreground">
                      {result.composition.reduce((sum, c) => sum + c.massPercentage, 0).toFixed(2)}%
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </ArcanePanel>
      )}

      {/* History */}
      <ArcanePanel
        title="HISTORY"
        hint={`${history.length} / ${MAX_HISTORY}`}
        actions={
          history.length > 0 ? (
            <button
              type="button"
              onClick={handleClearHistory}
              className="flex items-center gap-1 text-[10px] text-muted-foreground/60 transition-colors hover:text-danger"
            >
              <Trash2 className="h-3 w-3" />
              Clear
            </button>
          ) : undefined
        }
      >
        {history.length === 0 ? (
          <div className="density-panel grid min-h-[80px] place-items-center text-center text-xs text-muted-foreground/50">
            No calculations yet.
          </div>
        ) : (
          <div className="density-panel space-y-1">
            {history.map((item, idx) => (
              <div
                key={`${item.formula}-${item.timestamp}`}
                className="group flex items-center gap-3 border border-border bg-panel-elevated px-3 py-2 transition-colors hover:border-copper/30"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-foreground">{item.formula}</span>
                    {item.hasReferenceWarning && (
                      <span className="border border-highlight/30 px-1 font-mono text-[7px] text-highlight">
                        REF
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 font-mono text-[10px] text-muted-foreground/60">
                    {item.normalizedFormula} = {item.result.totalMass.toFixed(4)} g/mol
                  </div>
                </div>
                <span className="shrink-0 font-mono text-[9px] text-muted-foreground/40">
                  {item.timestamp}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyResult(item.result)}
                  className="shrink-0 border border-border px-1.5 py-0.5 font-mono text-[8px] text-muted-foreground/60 opacity-0 transition-opacity group-hover:opacity-100 hover:text-cyan"
                  title="Copy result"
                >
                  COPY
                </button>
                <button
                  type="button"
                  onClick={() => handleReuse(item.formula)}
                  className="shrink-0 border border-border px-1.5 py-0.5 font-mono text-[8px] text-muted-foreground/60 opacity-0 transition-opacity group-hover:opacity-100 hover:text-copper"
                  title="Reuse formula"
                >
                  USE
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteHistory(idx)}
                  className="shrink-0 border border-border px-1.5 py-0.5 font-mono text-[8px] text-muted-foreground/60 opacity-0 transition-opacity group-hover:opacity-100 hover:text-danger"
                  title="Delete from history"
                >
                  DEL
                </button>
              </div>
            ))}
          </div>
        )}
      </ArcanePanel>
    </div>
  );
}
