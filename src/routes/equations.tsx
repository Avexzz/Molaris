import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Sigma, AlertTriangle, Trash2, Copy, ArrowRight } from "lucide-react";
import { ArcanePanel, ModuleBadge, PageHeader } from "@/components/ArcanePanel";
import { InstrumentScreen } from "@/components/InstrumentScreen";
import { RedoxBalancer } from "@/components/RedoxBalancer";
import { balanceEquation, type BalancedResult } from "@/lib/chemistry/equation-balancer";
import { useTranslation } from "@/lib/i18n";

export const Route = createFileRoute("/equations")({
  head: () => ({
    meta: [
      { title: "Equations — Molaris" },
      { name: "description", content: "Balance chemical equations and inspect reagent ratios." },
    ],
  }),
  component: EquationsPage,
});

type HistoryItem = {
  id: string;
  original: string;
  normalized: string;
  coefficients: number[];
  timestamp: string;
  warnings: string[];
};

const HISTORY_KEY = "molaris.equations.history.v1";
const MAX_HISTORY = 20;

const EXAMPLE_FORMULAS = [
  "H2 + O2 -> H2O",
  "CH4 + O2 -> CO2 + H2O",
  "Fe + O2 -> Fe2O3",
  "Al + HCl -> AlCl3 + H2",
  "Ca(OH)2 + H3PO4 -> Ca3(PO4)2 + H2O",
  "CuSO4*5H2O -> CuSO4 + H2O",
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
    /* noop */
  }
}

function EquationsPage() {
  const { t } = useTranslation();
  const [mode, setMode] = useState<"molecular" | "redox">("molecular");
  const [value, setValue] = useState("");
  const [result, setResult] = useState<BalancedResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>(loadHistory);
  const inputRef = useRef<HTMLInputElement>(null);

  const EXAMPLES = t((d) => d.equations.examples).map((copy, i) => ({
    ...copy,
    formula: EXAMPLE_FORMULAS[i],
  }));

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const balance = useCallback((input: string) => {
    const trimmed = input.trim();
    if (!trimmed) {
      setResult(null);
      setError(null);
      return;
    }
    const r = balanceEquation(trimmed);
    if ("message" in r) {
      setResult(null);
      setError(r.message);
      return;
    }
    setResult(r);
    setError(null);

    const item: HistoryItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      original: r.original,
      normalized: r.normalized,
      coefficients: r.coefficients,
      timestamp: new Date().toLocaleString(),
      warnings: r.warnings,
    };
    setHistory((prev) => {
      const next = [item, ...prev.filter((h) => h.original !== r.original)].slice(0, MAX_HISTORY);
      saveHistory(next);
      return next;
    });
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    balance(value);
  };

  const handleClear = () => {
    setValue("");
    setResult(null);
    setError(null);
    inputRef.current?.focus();
  };

  const handleExample = (f: string) => {
    setValue(f);
    balance(f);
  };

  const handleReuse = (f: string) => {
    setValue(f);
    balance(f);
  };

  const handleCopyResult = (r: BalancedResult) => {
    navigator.clipboard?.writeText(r.normalized);
  };

  const handleDeleteHistory = (idx: number) => {
    setHistory((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      saveHistory(next);
      return next;
    });
  };

  const handleClearHistory = () => {
    if (window.confirm(t((d) => d.equations.clearHistoryConfirm))) {
      setHistory([]);
      saveHistory([]);
    }
  };

  return (
    <>
      <PageHeader
        title={t((d) => d.equations.pageTitle)}
        description={t((d) => d.equations.pageDescription)}
        actions={
          mode === "molecular" ? (
            <button
              type="button"
              onClick={handleClear}
              className="density-control flex items-center gap-1.5 border border-copper/40 bg-copper/10 px-3 text-xs text-copper transition-colors hover:bg-copper/20"
            >
              <Sigma className="h-3.5 w-3.5" /> {t((d) => d.equations.newEquation)}
            </button>
          ) : undefined
        }
      />

      {/* Mode toggle */}
      <div className="mb-4 inline-flex border border-border bg-panel-elevated">
        {(["molecular", "redox"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`px-4 py-1.5 font-mono text-[10px] uppercase tracking-wider transition-colors ${
              mode === m
                ? "bg-copper/15 text-copper"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {m === "molecular"
              ? t((d) => d.equations.modeMolecular)
              : t((d) => d.equations.modeRedox)}
          </button>
        ))}
      </div>

      {mode === "redox" ? (
        <RedoxBalancer />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
          {/* Main balancer area */}
          <div className="space-y-4">
            <ArcanePanel
              title={t((d) => d.equations.balancer)}
              hint={t((d) => d.equations.inputHint)}
              variant="instrument"
            >
              <InstrumentScreen label="EQN-ENGINE" className="p-4">
                <form onSubmit={handleSubmit}>
                  <label className="block">
                    <span className="mb-1 block font-mono text-[9px] tracking-[0.15em] text-muted-foreground/60">
                      {t((d) => d.equations.reactionLabel)}
                    </span>
                    <input
                      ref={inputRef}
                      value={value}
                      onChange={(e) => setValue(e.target.value)}
                      placeholder={t((d) => d.equations.placeholder)}
                      aria-label="Chemical equation"
                      data-command-target="equation"
                      aria-describedby={error ? "equation-error" : undefined}
                      aria-invalid={!!error}
                      className="density-control w-full border border-border bg-panel-inner px-3 font-mono text-sm text-foreground placeholder:text-muted-foreground/40 focus:border-cyan focus:outline-none"
                    />
                  </label>

                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="submit"
                      className="density-control border border-copper/40 bg-copper/10 px-4 text-xs text-copper transition-colors hover:bg-copper/20"
                    >
                      {t((d) => d.equations.balanceEquation)}
                    </button>
                    <button
                      type="button"
                      onClick={handleClear}
                      className="density-control border border-border px-3 text-xs text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {t((d) => d.equations.clear)}
                    </button>
                  </div>
                </form>

                {/* Error */}
                {error && (
                  <div
                    id="equation-error"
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
                      {t((d) => d.equations.examplesHeading)}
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

            {/* Result */}
            {result && (
              <ArcanePanel title={t((d) => d.equations.result)} hint={result.normalized}>
                <div className="density-panel">
                  {/* Balanced equation */}
                  <div className="mb-3 border border-border bg-panel-inner px-3 py-3">
                    <span className="font-mono text-[9px] tracking-[0.15em] text-muted-foreground/60">
                      {t((d) => d.equations.balanced)}
                    </span>
                    <div className="mt-1 flex items-center gap-2 font-mono text-sm">
                      {result.reagents.map((r, i) => {
                        const coeff = result.coefficients[i];
                        return (
                          <span key={`r-${i}`} className="flex items-center gap-1">
                            {i > 0 && <span className="text-muted-foreground/40">+</span>}
                            {coeff > 1 && (
                              <span className="font-semibold text-copper">{coeff}</span>
                            )}
                            <span className="text-foreground">{r}</span>
                          </span>
                        );
                      })}
                      <ArrowRight className="h-4 w-4 text-copper/60" />
                      {result.products.map((p, i) => {
                        const idx = result.reagents.length + i;
                        const coeff = result.coefficients[idx];
                        return (
                          <span key={`p-${i}`} className="flex items-center gap-1">
                            {i > 0 && <span className="text-muted-foreground/40">+</span>}
                            {coeff > 1 && (
                              <span className="font-semibold text-copper">{coeff}</span>
                            )}
                            <span className="text-cyan">{p}</span>
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mb-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyResult(result)}
                      className="flex items-center gap-1 border border-border px-2 py-1 font-mono text-[10px] text-muted-foreground transition-colors hover:text-cyan"
                    >
                      <Copy className="h-3 w-3" /> {t((d) => d.equations.copyResult)}
                    </button>
                    {result.warnings.length > 0 && (
                      <ModuleBadge tone="planned">
                        {t((d) => d.equations.warningsCount(result.warnings.length))}
                      </ModuleBadge>
                    )}
                  </div>

                  {/* Conservation table */}
                  <div className="border border-border bg-panel-inner">
                    <div className="border-b border-border px-3 py-1.5">
                      <span className="font-mono text-[9px] tracking-[0.15em] text-muted-foreground/60">
                        {t((d) => d.equations.elementConservation)}
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left">
                        <thead>
                          <tr className="border-b border-border">
                            <th className="px-3 py-1.5 font-mono text-[9px] tracking-[0.15em] text-muted-foreground/60">
                              {t((d) => d.equations.tableElement)}
                            </th>
                            <th className="px-3 py-1.5 text-right font-mono text-[9px] tracking-[0.15em] text-muted-foreground/60">
                              {t((d) => d.equations.tableReactants)}
                            </th>
                            <th className="px-3 py-1.5 text-right font-mono text-[9px] tracking-[0.15em] text-muted-foreground/60">
                              {t((d) => d.equations.tableProducts)}
                            </th>
                            <th className="px-3 py-1.5 text-right font-mono text-[9px] tracking-[0.15em] text-muted-foreground/60">
                              {t((d) => d.equations.tableStatus)}
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {result.elements.map((el) => {
                            const left = result.leftCounts.get(el) ?? 0;
                            const right = result.rightCounts.get(el) ?? 0;
                            const ok = left === right;
                            return (
                              <tr key={el} className="border-b border-border/50">
                                <td className="px-3 py-1.5 font-mono text-xs font-semibold text-foreground">
                                  {el}
                                </td>
                                <td className="px-3 py-1.5 text-right font-mono text-[11px] text-foreground">
                                  {left}
                                </td>
                                <td className="px-3 py-1.5 text-right font-mono text-[11px] text-foreground">
                                  {right}
                                </td>
                                <td className="px-3 py-1.5 text-right">
                                  {ok ? (
                                    <span className="font-mono text-[9px] text-positive">
                                      {t((d) => d.equations.statusOk)}
                                    </span>
                                  ) : (
                                    <span className="font-mono text-[9px] text-danger">
                                      {t((d) => d.equations.statusMismatch)}
                                    </span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    <div className="border-t border-border px-3 py-1.5">
                      {result.isConserved ? (
                        <span className="font-mono text-[9px] text-positive">
                          {t((d) => d.equations.allConserved)}
                        </span>
                      ) : (
                        <span className="font-mono text-[9px] text-danger">
                          {t((d) => d.equations.conservationFailed)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </ArcanePanel>
            )}
          </div>

          {/* History ledger */}
          <ArcanePanel
            title={t((d) => d.equations.history)}
            hint={`${history.length} / ${MAX_HISTORY}`}
            variant="ledger"
            actions={
              history.length > 0 ? (
                <button
                  type="button"
                  onClick={handleClearHistory}
                  className="flex items-center gap-1 text-[10px] text-muted-foreground/60 transition-colors hover:text-danger"
                >
                  <Trash2 className="h-3 w-3" />
                  {t((d) => d.equations.clear)}
                </button>
              ) : undefined
            }
          >
            {history.length === 0 ? (
              <div className="density-panel grid min-h-[80px] place-items-center text-center text-xs text-muted-foreground/50">
                {t((d) => d.equations.noEquations)}
              </div>
            ) : (
              <div className="density-panel space-y-1">
                {history.map((item) => (
                  <div
                    key={item.id}
                    className="group border border-border bg-panel-elevated px-3 py-2 transition-colors hover:border-copper/30"
                  >
                    <div className="flex items-center justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-mono text-[10px] text-foreground">
                          {item.original}
                        </div>
                        <div className="mt-0.5 truncate font-mono text-[9px] text-cyan">
                          {item.normalized}
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-[9px] text-muted-foreground/40">
                        {item.timestamp}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => handleReuse(item.original)}
                        className="border border-border px-1.5 py-0.5 font-mono text-[8px] text-muted-foreground/60 hover:text-copper"
                        title={t((d) => d.equations.reuseEquation)}
                      >
                        {t((d) => d.common.use).toUpperCase()}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteHistory(history.indexOf(item))}
                        className="border border-border px-1.5 py-0.5 font-mono text-[8px] text-muted-foreground/60 hover:text-danger"
                        title={t((d) => d.equations.deleteFromHistory)}
                      >
                        {t((d) => d.common.del).toUpperCase()}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ArcanePanel>
        </div>
      )}
    </>
  );
}
