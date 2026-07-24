import { useCallback, useState } from "react";
import { AlertTriangle, ArrowRight, Copy, Trash2 } from "lucide-react";
import { ArcanePanel, ModuleBadge } from "./ArcanePanel";
import { InstrumentScreen } from "./InstrumentScreen";
import { PixelSpark } from "./pixel/PixelAssets";
import { useTranslation } from "@/lib/i18n";
import { balanceRedox, type Medium, type RedoxResult } from "@/lib/chemistry/redox-balancer";

type Draft = {
  medium: Medium;
  oxFrom: string;
  oxTo: string;
  redFrom: string;
  redTo: string;
};

type HistoryItem = { draft: Draft; equationText: string; timestamp: string };

const HISTORY_KEY = "molaris.redox.history.v1";
const MAX_HISTORY = 12;
const EMPTY_DRAFT: Draft = { medium: "acidic", oxFrom: "", oxTo: "", redFrom: "", redTo: "" };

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

export function RedoxBalancer() {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [result, setResult] = useState<RedoxResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>(loadHistory);

  const balance = useCallback(() => {
    const outcome = balanceRedox(
      draft.oxFrom,
      draft.oxTo,
      draft.redFrom,
      draft.redTo,
      draft.medium,
    );
    if ("message" in outcome) {
      setResult(null);
      setError(outcome.message);
      return;
    }
    setResult(outcome);
    setError(null);
    const item: HistoryItem = {
      draft: { ...draft },
      equationText: outcome.equationText,
      timestamp: new Date().toLocaleString(),
    };
    setHistory((prev) => {
      const next = [item, ...prev].slice(0, MAX_HISTORY);
      saveHistory(next);
      return next;
    });
  }, [draft]);

  const handleClear = () => {
    setDraft(EMPTY_DRAFT);
    setResult(null);
    setError(null);
  };

  const handleExample = (ex: {
    oxFrom: string;
    oxTo: string;
    redFrom: string;
    redTo: string;
    medium: Medium;
  }) => {
    setDraft({ ...ex });
    setResult(null);
    setError(null);
  };

  const handleReuse = (d: Draft) => {
    setDraft(d);
    setResult(null);
    setError(null);
  };

  const handleClearHistory = () => {
    if (window.confirm(t((d) => d.redox.clearHistoryConfirm))) {
      setHistory([]);
      saveHistory([]);
    }
  };

  const handleCopy = () => {
    if (!result) return;
    navigator.clipboard?.writeText(result.equationText);
  };

  return (
    <div className="space-y-4">
      <ArcanePanel
        title={t((d) => d.equations.modeRedox)}
        hint="ion-electron method"
        variant="instrument"
        serial="RX-001"
      >
        <InstrumentScreen label="REDOX-ENGINE" className="p-4">
          <p className="mb-3 text-[11px] leading-relaxed text-muted-foreground">
            {t((d) => d.redox.intro)}
          </p>

          <div className="mb-3">
            <span className="mb-1 block font-mono text-[9px] tracking-[0.15em] text-muted-foreground/60">
              {t((d) => d.redox.medium)}
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {(["acidic", "basic"] as Medium[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDraft((d) => ({ ...d, medium: m }))}
                  className={`border px-3 py-1.5 font-mono text-xs transition-colors duration-150 ${
                    draft.medium === m
                      ? "border-cyan bg-cyan/10 text-cyan"
                      : "border-border bg-panel-elevated text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {m === "acidic" ? t((d) => d.redox.acidic) : t((d) => d.redox.basic)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="border border-border bg-panel-inner p-3">
              <div className="mb-2 font-mono text-[9px] tracking-[0.18em] text-copper">
                {t((d) => d.redox.oxidationHalf)}
              </div>
              <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
                <label className="block">
                  <span className="mb-1 block font-mono text-[8px] text-muted-foreground/60">
                    {t((d) => d.redox.from)}
                  </span>
                  <input
                    value={draft.oxFrom}
                    onChange={(e) => setDraft((d) => ({ ...d, oxFrom: e.target.value }))}
                    placeholder={t((d) => d.redox.fromPlaceholder)}
                    className="density-control w-full border border-border bg-background px-2 font-mono text-xs text-foreground placeholder:text-muted-foreground/30 focus:border-cyan focus:outline-none"
                  />
                </label>
                <ArrowRight className="mb-2 h-3.5 w-3.5 text-muted-foreground/40" />
                <label className="block">
                  <span className="mb-1 block font-mono text-[8px] text-muted-foreground/60">
                    {t((d) => d.redox.to)}
                  </span>
                  <input
                    value={draft.oxTo}
                    onChange={(e) => setDraft((d) => ({ ...d, oxTo: e.target.value }))}
                    placeholder={t((d) => d.redox.toPlaceholderOx)}
                    className="density-control w-full border border-border bg-background px-2 font-mono text-xs text-foreground placeholder:text-muted-foreground/30 focus:border-cyan focus:outline-none"
                  />
                </label>
              </div>
            </div>

            <div className="border border-border bg-panel-inner p-3">
              <div className="mb-2 font-mono text-[9px] tracking-[0.18em] text-cyan">
                {t((d) => d.redox.reductionHalf)}
              </div>
              <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
                <label className="block">
                  <span className="mb-1 block font-mono text-[8px] text-muted-foreground/60">
                    {t((d) => d.redox.from)}
                  </span>
                  <input
                    value={draft.redFrom}
                    onChange={(e) => setDraft((d) => ({ ...d, redFrom: e.target.value }))}
                    placeholder={t((d) => d.redox.fromPlaceholderRed)}
                    className="density-control w-full border border-border bg-background px-2 font-mono text-xs text-foreground placeholder:text-muted-foreground/30 focus:border-cyan focus:outline-none"
                  />
                </label>
                <ArrowRight className="mb-2 h-3.5 w-3.5 text-muted-foreground/40" />
                <label className="block">
                  <span className="mb-1 block font-mono text-[8px] text-muted-foreground/60">
                    {t((d) => d.redox.to)}
                  </span>
                  <input
                    value={draft.redTo}
                    onChange={(e) => setDraft((d) => ({ ...d, redTo: e.target.value }))}
                    placeholder={t((d) => d.redox.toPlaceholderRed)}
                    className="density-control w-full border border-border bg-background px-2 font-mono text-xs text-foreground placeholder:text-muted-foreground/30 focus:border-cyan focus:outline-none"
                  />
                </label>
              </div>
            </div>
          </div>

          <p className="mt-2 font-mono text-[9px] text-muted-foreground/50">
            {t((d) => d.redox.chargeHint)}
          </p>

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={balance}
              className="density-control border border-copper/40 bg-copper/10 px-4 text-xs text-copper transition-colors hover:bg-copper/20"
            >
              {t((d) => d.redox.balance)}
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="density-control border border-border px-3 text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              {t((d) => d.redox.clear)}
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
                <PixelSpark size={12} className="text-cyan/70" />
                <span className="font-mono text-[8px] tracking-[0.2em] text-muted-foreground/40">
                  {t((d) => d.redox.examplesHeading)}
                </span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {t((d) => d.redox.examples).map((ex) => (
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

          <p className="mt-3 font-mono text-[9px] leading-relaxed text-muted-foreground/40">
            {t((d) => d.redox.scopeNote)}
          </p>
        </InstrumentScreen>
      </ArcanePanel>

      {result && (
        <>
          <ArcanePanel
            title={t((d) => d.redox.halfReactionsTitle)}
            variant="cartridge"
            serial="RX-002"
          >
            <div className="density-panel space-y-2">
              <div className="border-l-2 border-copper bg-copper/5 px-3 py-2">
                <div className="mb-1 flex items-center gap-2">
                  <ModuleBadge tone="planned">{t((d) => d.redox.oxidation)}</ModuleBadge>
                  <span className="font-mono text-[9px] text-muted-foreground/50">
                    {result.oxidation.electronCount} {t((d) => d.redox.electronsTransferred)}
                  </span>
                </div>
                <span className="font-mono text-xs text-foreground">
                  {result.oxidation.equationText}
                </span>
              </div>
              <div className="border-l-2 border-cyan bg-cyan/5 px-3 py-2">
                <div className="mb-1 flex items-center gap-2">
                  <ModuleBadge tone="accent">{t((d) => d.redox.reduction)}</ModuleBadge>
                  <span className="font-mono text-[9px] text-muted-foreground/50">
                    {result.reduction.electronCount} {t((d) => d.redox.electronsTransferred)}
                  </span>
                </div>
                <span className="font-mono text-xs text-foreground">
                  {result.reduction.equationText}
                </span>
              </div>
            </div>
          </ArcanePanel>

          <ArcanePanel
            title={t((d) => d.redox.fullEquation)}
            variant="monitor"
            serial="RX-003"
            actions={
              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center gap-1 font-mono text-[9px] text-muted-foreground hover:text-cyan"
              >
                <Copy className="h-3 w-3" />
                {t((d) => d.redox.copyResult)}
              </button>
            }
          >
            <div className="density-panel">
              <div className="border border-border bg-panel-inner px-3 py-3">
                <div className="flex flex-wrap items-center gap-2 font-mono text-sm">
                  {result.reactants.map((term, i) => (
                    <span key={term.key} className="flex items-center gap-1">
                      {i > 0 && <span className="text-muted-foreground/40">+</span>}
                      {term.coefficient > 1 && (
                        <span className="font-semibold text-copper">{term.coefficient}</span>
                      )}
                      <span className="text-foreground">{term.label}</span>
                    </span>
                  ))}
                  <ArrowRight className="h-4 w-4 text-copper/60" />
                  {result.products.map((term, i) => (
                    <span key={term.key} className="flex items-center gap-1">
                      {i > 0 && <span className="text-muted-foreground/40">+</span>}
                      {term.coefficient > 1 && (
                        <span className="font-semibold text-copper">{term.coefficient}</span>
                      )}
                      <span className="text-cyan">{term.label}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </ArcanePanel>
        </>
      )}

      <ArcanePanel
        title={t((d) => d.redox.history)}
        hint={`${history.length} / ${MAX_HISTORY}`}
        variant="ledger"
        serial="RX-004"
        actions={
          history.length > 0 ? (
            <button
              type="button"
              onClick={handleClearHistory}
              className="flex items-center gap-1 text-[10px] text-muted-foreground/60 transition-colors hover:text-danger"
            >
              <Trash2 className="h-3 w-3" />
              {t((d) => d.redox.clear)}
            </button>
          ) : undefined
        }
      >
        {history.length === 0 ? (
          <div className="density-panel grid min-h-[80px] place-items-center text-center text-xs text-muted-foreground/40">
            {t((d) => d.redox.noEquations)}
          </div>
        ) : (
          <div className="density-panel space-y-1">
            {history.map((item, idx) => (
              <button
                key={`${item.timestamp}-${idx}`}
                type="button"
                onClick={() => handleReuse(item.draft)}
                className="w-full border border-border bg-panel-elevated px-3 py-2 text-left transition-colors hover:border-copper/30"
              >
                <div className="truncate font-mono text-[10px] text-foreground">
                  {item.equationText}
                </div>
                <div className="mt-0.5 font-mono text-[9px] text-muted-foreground/40">
                  {item.timestamp}
                </div>
              </button>
            ))}
          </div>
        )}
      </ArcanePanel>
    </div>
  );
}
