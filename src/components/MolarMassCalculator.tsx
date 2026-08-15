import { useCallback, useEffect, useRef, useState } from "react";
import { Atom, AlertTriangle, Trash2 } from "lucide-react";
import { InstrumentScreen } from "./InstrumentScreen";
import { ArcanePanel } from "./ArcanePanel";
import { calculateMolarMass, type MolarMassResult } from "@/lib/chemistry/molar-mass";
import { useTranslation } from "@/lib/i18n";
import { useLocalStorage } from "@/lib/hooks/useLocalStorage";

type HistoryItem = {
  formula: string;
  normalizedFormula: string;
  result: MolarMassResult;
  timestamp: string;
  hasReferenceWarning: boolean;
};

const HISTORY_KEY = "molaris.molarMass.history.v1";
const MAX_HISTORY = 12;

export function MolarMassCalculator() {
  const { t } = useTranslation();
  const [formula, setFormula] = useState("");
  const [result, setResult] = useState<MolarMassResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useLocalStorage<HistoryItem[]>(HISTORY_KEY, []);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const calculate = useCallback(
    (value: string) => {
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
          return [item, ...prev.filter((h) => h.formula !== trimmed)].slice(0, MAX_HISTORY);
        });
      } catch (e) {
        setResult(null);
        setError(e instanceof Error ? e.message : "Unknown error");
      }
    },
    [setHistory],
  );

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
      return prev.filter((_, i) => i !== idx);
    });
  };

  const handleClearHistory = () => {
    if (window.confirm(t((d) => d.molarMass.clearAllConfirm))) {
      setHistory([]);
    }
  };

  const handleCopyResult = (r: MolarMassResult, idx: number) => {
    const text = `${r.normalizedFormula}: ${r.totalMass.toFixed(4)} g/mol`;
    navigator.clipboard?.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  return (
    <div className="space-y-4">
      {/* Main display - analytical balance style */}
      <ArcanePanel
        title={t((d) => d.molarMass.massAnalysis)}
        hint={t((d) => d.molarMass.analyticalBalance)}
        variant="instrument"
        serial="MA-001"
      >
        <InstrumentScreen label={t((d) => d.molarMass.calcEngine)} className="p-4">
          <form onSubmit={handleSubmit}>
            {/* Main readout display */}
            <div className="mb-3 border border-border bg-[#060A0F] px-4 py-3 shadow-inner">
              <div className="flex items-center justify-between">
                <span className="font-mono text-2xs tracking-[0.18em] text-muted-foreground-dim">
                  {t((d) => d.molarMass.sample)}
                </span>
                <span className="font-mono text-2xs tracking-[0.18em] text-muted-foreground-dim">
                  {t((d) => d.molarMass.awaitingInput)}
                </span>
              </div>
              <div className="mt-1 flex items-baseline gap-3">
                <input
                  ref={inputRef}
                  value={formula}
                  onChange={(e) => setFormula(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") handleClear();
                  }}
                  placeholder={t((d) => d.molarMass.placeholder)}
                  className="flex-1 bg-transparent font-mono text-lg text-foreground placeholder:text-muted-foreground-dim"
                  aria-label="Chemical formula"
                  data-command-target="formula"
                  aria-describedby={error ? "formula-error" : undefined}
                  aria-invalid={!!error}
                />
                <span className="font-mono text-sm text-muted-foreground-dim">=</span>
                <div className="min-w-[140px] text-right font-mono text-lg">
                  {result ? (
                    <span className="text-cyan">{result.totalMass.toFixed(4)}</span>
                  ) : (
                    <span className="text-muted-foreground-dim">-.-----</span>
                  )}
                  {result && <span className="ml-1 text-2xs text-cyan/60">g/mol</span>}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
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
              <span className="font-mono text-2xs tracking-[0.18em] text-muted-foreground-dim">
                {t((d) => d.molarMass.sampleLabels)}
              </span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {t((d) => d.molarMass.examples).map((ex) => (
                  <button
                    key={ex.formula}
                    type="button"
                    onClick={() => handleExample(ex.formula)}
                    className="border border-border bg-panel-elevated px-2 py-1 font-mono text-2xs text-muted-foreground transition-colors hover:border-cyan/30 hover:text-cyan"
                  >
                    {ex.label} <span className="text-muted-foreground-dim">{ex.formula}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </InstrumentScreen>
      </ArcanePanel>

      {/* Result details */}
      {result && (
        <div className="fade-in">
          <ArcanePanel
            title={t((d) => d.molarMass.composition)}
            hint={result.normalizedFormula}
            variant="instrument"
            serial="CP-001"
          >
            <div className="density-panel">
              {/* Normalized formula */}
              <div className="mb-3 border border-border bg-[#060A0F] px-3 py-2">
                <span className="font-mono text-2xs tracking-[0.15em] text-muted-foreground-dim">
                  {t((d) => d.molarMass.normalized)}
                </span>
                <div className="mt-0.5 font-mono text-sm text-cyan">{result.normalizedFormula}</div>
              </div>

              {/* Warnings */}
              {result.warnings.map((w, i) => (
                <div
                  key={i}
                  className="mb-2 flex items-start gap-2 border border-copper-light/30 bg-copper-light/5 px-3 py-1.5 text-2xs text-copper-light"
                  role="status"
                  aria-live="polite"
                >
                  <Atom className="mt-0.5 h-3 w-3 shrink-0" />
                  <span>{w}</span>
                </div>
              ))}

              {/* Composition table with mass bars */}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="font-mono text-2xs tracking-[0.15em] text-muted-foreground-dim px-2 py-1.5">
                        {t((d) => d.molarMass.tableElement)}
                      </th>
                      <th className="font-mono text-2xs tracking-[0.15em] text-muted-foreground-dim px-2 py-1.5 text-right">
                        {t((d) => d.molarMass.tableMass)}
                      </th>
                      <th className="font-mono text-2xs tracking-[0.15em] text-muted-foreground-dim px-2 py-1.5 text-right">
                        {t((d) => d.molarMass.tableCount)}
                      </th>
                      <th className="font-mono text-2xs tracking-[0.15em] text-muted-foreground-dim px-2 py-1.5 text-right">
                        {t((d) => d.molarMass.tableSubtotal)}
                      </th>
                      <th className="font-mono text-2xs tracking-[0.15em] text-muted-foreground-dim px-2 py-1.5 text-right">
                        {t((d) => d.molarMass.tableMassPercent)}
                      </th>
                      <th className="w-20 px-2 py-1.5"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.composition.map((item) => (
                      <tr key={item.symbol} className="border-b border-border/30">
                        <td className="px-2 py-1.5">
                          <span className="font-mono text-xs font-semibold text-foreground">
                            {item.symbol}
                          </span>
                          <span className="ml-1.5 text-2xs text-muted-foreground-dim">
                            {item.name}
                          </span>
                          {item.usesReferenceMass && (
                            <span className="ml-1 inline-block border border-copper-light/30 px-1 font-mono text-2xs text-copper-light">
                              {t((d) => d.molarMass.reference)}
                            </span>
                          )}
                        </td>
                        <td className="px-2 py-1.5 text-right font-mono text-xs text-foreground">
                          {item.atomicMass.toFixed(4)}
                        </td>
                        <td className="px-2 py-1.5 text-right font-mono text-xs text-foreground">
                          {item.atomCount}
                        </td>
                        <td className="px-2 py-1.5 text-right font-mono text-xs text-foreground">
                          {item.subtotal.toFixed(4)}
                        </td>
                        <td className="px-2 py-1.5 text-right font-mono text-xs text-foreground">
                          {item.massPercentage.toFixed(2)}%
                        </td>
                        <td className="px-2 py-1.5">
                          <div className="mass-bar">
                            <div
                              className="mass-bar-fill"
                              style={{ width: `${item.massPercentage}%` }}
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-copper/20">
                      <td
                        colSpan={3}
                        className="px-2 py-1.5 font-mono text-2xs tracking-[0.15em] text-muted-foreground-dim"
                      >
                        {t((d) => d.molarMass.total)}
                      </td>
                      <td className="px-2 py-1.5 text-right font-mono text-xs font-semibold text-cyan">
                        {result.totalMass.toFixed(4)}
                      </td>
                      <td className="px-2 py-1.5 text-right font-mono text-xs text-foreground">
                        {result.composition
                          .reduce((sum, c) => sum + c.massPercentage, 0)
                          .toFixed(2)}
                        %
                      </td>
                      <td className="px-2 py-1.5"></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </ArcanePanel>
        </div>
      )}

      {/* History as tape register */}
      <ArcanePanel
        title={t((d) => d.molarMass.benchRecord)}
        hint={`${history.length} / ${MAX_HISTORY}`}
        variant="ledger"
        serial="HR-001"
        actions={
          history.length > 0 ? (
            <button
              type="button"
              onClick={handleClearHistory}
              className="flex items-center gap-1 text-2xs text-muted-foreground-dim transition-colors hover:text-danger"
            >
              <Trash2 className="h-3 w-3" />
              {t((d) => d.common.clear)}
            </button>
          ) : undefined
        }
      >
        {history.length === 0 ? (
          <div className="density-panel grid min-h-[80px] place-items-center text-center text-xs text-muted-foreground-dim">
            {t((d) => d.molarMass.noCalculations)}
          </div>
        ) : (
          <div className="density-panel space-y-1">
            {history.map((item, idx) => (
              <div
                key={`${item.formula}-${item.timestamp}`}
                className="group flex items-center gap-3 border border-border/50 bg-panel-elevated/50 px-3 py-2 transition-colors hover:border-copper/20"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-foreground">{item.formula}</span>
                    {item.hasReferenceWarning && (
                      <span className="border border-copper-light/30 px-1 font-mono text-2xs text-copper-light">
                        {t((d) => d.molarMass.reference)}
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 font-mono text-2xs text-cyan/60">
                    {item.normalizedFormula} = {item.result.totalMass.toFixed(4)} g/mol
                  </div>
                </div>
                <span className="shrink-0 font-mono text-2xs text-muted-foreground-dim">
                  {item.timestamp}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyResult(item.result, idx)}
                  className={`shrink-0 border border-border/50 px-1.5 py-0.5 font-mono text-2xs transition-opacity ${
                    copiedIdx === idx
                      ? "text-cyan opacity-100"
                      : "text-muted-foreground-dim opacity-0 group-hover:opacity-100 hover:text-cyan"
                  }`}
                  title={t((d) => d.common.copyResult)}
                >
                  {copiedIdx === idx ? "COPIED" : t((d) => d.common.copy).toUpperCase()}
                </button>
                <button
                  type="button"
                  onClick={() => handleReuse(item.formula)}
                  className="shrink-0 border border-border/50 px-1.5 py-0.5 font-mono text-2xs text-muted-foreground-dim opacity-0 transition-opacity group-hover:opacity-100 hover:text-copper"
                  title={t((d) => d.molarMass.reuseFormula)}
                >
                  {t((d) => d.common.use).toUpperCase()}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteHistory(idx)}
                  className="shrink-0 border border-border/50 px-1.5 py-0.5 font-mono text-2xs text-muted-foreground-dim opacity-0 transition-opacity group-hover:opacity-100 hover:text-danger"
                  title={t((d) => d.molarMass.deleteFromHistory)}
                >
                  {t((d) => d.common.del).toUpperCase()}
                </button>
              </div>
            ))}
          </div>
        )}
      </ArcanePanel>
    </div>
  );
}
