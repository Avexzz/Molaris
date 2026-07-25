import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Check, Copy, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { ArcanePanel, ModuleBadge } from "./ArcanePanel";
import { InstrumentScreen } from "./InstrumentScreen";
import { PixelButton } from "./PixelButton";
import {
  PixelBalance,
  PixelFlask,
  PixelMolecule,
  PixelSpark,
  TransmutationApparatus,
} from "./pixel/PixelAssets";
import { balanceEquation, type BalancedResult } from "@/lib/chemistry/equation-balancer";
import {
  calculateMultiReagent,
  type ReagentInput,
  type StoichiometryResult,
  type Unit,
} from "@/lib/chemistry/stoichiometry";
import { useTranslation } from "@/lib/i18n";
import {
  minSignificantFigures,
  formatSignificantFigures,
} from "@/lib/chemistry/significant-figures";

type ReagentDraft = {
  id: string;
  formula: string;
  amount: string;
  unit: Unit;
};

type WorkbenchDraft = {
  equation: string;
  reagents: ReagentDraft[];
  targetFormula: string;
  actualYield: string;
};

type HistoryItem = {
  id: string;
  createdAt: string;
  draft: WorkbenchDraft;
  balancedEquation: string;
  targetMassG: number;
  targetMol: number;
  limitingReagent: string;
  percentYield: number | null;
};

type StoredWorkbench = {
  draft: WorkbenchDraft;
  history: HistoryItem[];
};

const STORAGE_KEY = "molaris.stoichiometry.v1";
const MAX_HISTORY = 12;
const UNITS: Unit[] = ["mol", "mmol", "g", "kg"];

const EMPTY_DRAFT: WorkbenchDraft = {
  equation: "",
  reagents: [],
  targetFormula: "",
  actualYield: "",
};

const EXAMPLE_DATA: Array<{
  equation: string;
  reagents: Array<Omit<ReagentDraft, "id">>;
  targetFormula: string;
}> = [
  {
    equation: "2H2 + O2 -> 2H2O",
    reagents: [
      { formula: "H2", amount: "2", unit: "mol" },
      { formula: "O2", amount: "1", unit: "mol" },
    ],
    targetFormula: "H2O",
  },
  {
    equation: "N2 + 3H2 -> 2NH3",
    reagents: [
      { formula: "N2", amount: "1", unit: "mol" },
      { formula: "H2", amount: "2", unit: "mol" },
    ],
    targetFormula: "NH3",
  },
  {
    equation: "CaCO3 -> CaO + CO2",
    reagents: [{ formula: "CaCO3", amount: "100", unit: "g" }],
    targetFormula: "CO2",
  },
];

function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function readStoredWorkbench(): StoredWorkbench {
  if (typeof window === "undefined") {
    return { draft: EMPTY_DRAFT, history: [] };
  }
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "") as Partial<StoredWorkbench>;
    return {
      draft:
        parsed.draft &&
        typeof parsed.draft.equation === "string" &&
        Array.isArray(parsed.draft.reagents)
          ? parsed.draft
          : EMPTY_DRAFT,
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, MAX_HISTORY) : [],
    };
  } catch {
    return { draft: EMPTY_DRAFT, history: [] };
  }
}

function isBalanced(value: ReturnType<typeof balanceEquation> | null): value is BalancedResult {
  return value !== null && !("message" in value);
}

function formatNumber(value: number, digits = 6) {
  if (!Number.isFinite(value)) return "—";
  const magnitude = Math.abs(value);
  if (magnitude !== 0 && (magnitude >= 1e6 || magnitude < 1e-4)) {
    return value.toExponential(4);
  }
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: digits }).format(value);
}

export function StoichiometryWorkbench() {
  const { t } = useTranslation();
  const EXAMPLES = t((d) => d.stoichiometry.examples).map((copy, i) => ({
    ...copy,
    ...EXAMPLE_DATA[i],
  }));
  const initial = useMemo(readStoredWorkbench, []);
  const [draft, setDraft] = useState<WorkbenchDraft>(initial.draft);
  const [history, setHistory] = useState<HistoryItem[]>(initial.history);
  const [result, setResult] = useState<StoichiometryResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [activation, setActivation] = useState(0);
  const equationRef = useRef<HTMLInputElement>(null);

  const balance = useMemo(
    () => (draft.equation.trim() ? balanceEquation(draft.equation) : null),
    [draft.equation],
  );
  const balanced = isBalanced(balance) ? balance : null;
  const balanceError = balance && "message" in balance ? balance.message : null;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ draft, history }));
    } catch {
      // The workbench still functions when storage is unavailable.
    }
  }, [draft, history]);

  useEffect(() => {
    const focus = () => equationRef.current?.focus();
    window.addEventListener("molaris:focus-stoichiometry", focus);
    return () => window.removeEventListener("molaris:focus-stoichiometry", focus);
  }, []);

  useEffect(() => {
    if (!balanced) return;
    setDraft((current) => {
      const valid = current.reagents.filter((item) => balanced.reagents.includes(item.formula));
      const reagents =
        valid.length > 0
          ? valid
          : [
              {
                id: createId(),
                formula: balanced.reagents[0],
                amount: "",
                unit: "mol" as Unit,
              },
            ];
      const targetFormula = balanced.products.includes(current.targetFormula)
        ? current.targetFormula
        : balanced.products[0];
      if (reagents === current.reagents && targetFormula === current.targetFormula) return current;
      return { ...current, reagents, targetFormula };
    });
  }, [balanced]);

  const selectedReagents = new Set(draft.reagents.map((item) => item.formula));
  const remainingReagents =
    balanced?.reagents.filter((formula) => !selectedReagents.has(formula)) ?? [];

  function setEquation(equation: string) {
    setDraft((current) => ({ ...current, equation }));
    setResult(null);
    setError(null);
  }

  function updateReagent(id: string, patch: Partial<ReagentDraft>) {
    setDraft((current) => ({
      ...current,
      reagents: current.reagents.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
    setResult(null);
    setError(null);
  }

  function addReagent() {
    const formula = remainingReagents[0];
    if (!formula) return;
    setDraft((current) => ({
      ...current,
      reagents: [...current.reagents, { id: createId(), formula, amount: "", unit: "mol" }],
    }));
  }

  function removeReagent(id: string) {
    setDraft((current) => ({
      ...current,
      reagents: current.reagents.filter((item) => item.id !== id),
    }));
    setResult(null);
  }

  function loadExample(example: (typeof EXAMPLES)[number]) {
    setDraft({
      equation: example.equation,
      reagents: example.reagents.map((item) => ({ ...item, id: createId() })),
      targetFormula: example.targetFormula,
      actualYield: "",
    });
    setResult(null);
    setError(null);
  }

  function resetWorkbench() {
    setDraft(EMPTY_DRAFT);
    setResult(null);
    setError(null);
    setCopied(false);
    requestAnimationFrame(() => equationRef.current?.focus());
  }

  function calculate() {
    if (!balanced) {
      setError(balanceError ?? t((d) => d.stoichiometry.errors.invalidReaction));
      return;
    }
    if (draft.reagents.length === 0) {
      setError(t((d) => d.stoichiometry.errors.needReagent));
      return;
    }

    const reagents: ReagentInput[] = [];
    for (const reagent of draft.reagents) {
      const amount = Number(reagent.amount);
      if (!reagent.amount.trim() || !Number.isFinite(amount) || amount <= 0) {
        setError(t((d) => d.stoichiometry.errors.needPositiveAmount(reagent.formula)));
        return;
      }
      reagents.push({ formula: reagent.formula, amount, unit: reagent.unit });
    }

    const actualYield = draft.actualYield.trim() === "" ? undefined : Number(draft.actualYield);
    if (actualYield !== undefined && (!Number.isFinite(actualYield) || actualYield < 0)) {
      setError(t((d) => d.stoichiometry.errors.invalidYield));
      return;
    }

    const calculated = calculateMultiReagent({
      equation: draft.equation,
      reagents,
      targetFormula: draft.targetFormula,
      actualYield,
    });
    if ("message" in calculated) {
      setResult(null);
      setError(calculated.message);
      return;
    }

    setResult(calculated);
    setError(null);
    setCopied(false);
    setActivation((value) => value + 1);

    const historyItem: HistoryItem = {
      id: createId(),
      createdAt: new Date().toISOString(),
      draft,
      balancedEquation: calculated.balanced.normalized,
      targetMassG: calculated.targetMassG,
      targetMol: calculated.targetMol,
      limitingReagent: calculated.limitingReagent,
      percentYield: calculated.percentYield,
    };
    setHistory((current) => {
      const next = [historyItem, ...current].slice(0, MAX_HISTORY);
      queueMicrotask(() => window.dispatchEvent(new Event("molaris:stoichiometry-updated")));
      return next;
    });
  }

  function reuseHistory(item: HistoryItem) {
    setDraft(item.draft);
    setResult(null);
    setError(null);
    requestAnimationFrame(() => equationRef.current?.focus());
  }

  async function copyResult() {
    if (!result) return;
    const text = [
      result.balanced.normalized,
      `${formatNumber(result.targetMol)} mol ${result.targetSpecies}`,
      `${formatNumber(result.targetMassG)} g ${result.targetSpecies}`,
      `${t((d) => d.stoichiometry.limitingCell)}: ${result.limitingReagents.join(", ")}`,
      result.percentYield === null
        ? null
        : `${t((d) => d.stoichiometry.yieldCell)}: ${formatNumber(result.percentYield, 2)}%`,
    ]
      .filter(Boolean)
      .join("\n");
    await navigator.clipboard?.writeText(text);
    setCopied(true);
  }

  return (
    <div className="mt-4 space-y-4">
      <ArcanePanel
        title={t((d) => d.stoichiometry.reactionDeck)}
        hint={t((d) => d.stoichiometry.balanceBeforeMeasurement)}
        variant="instrument"
        serial="ST-040-A"
      >
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_230px]">
          <InstrumentScreen label={t((d) => d.stoichiometry.equationFeed)} className="p-4">
            <label className="block">
              <span className="mb-1 block font-mono text-[9px] tracking-[0.18em] text-muted-foreground/60">
                {t((d) => d.stoichiometry.molecularReaction)}
              </span>
              <div className="flex items-stretch gap-2">
                <input
                  ref={equationRef}
                  aria-label="Stoichiometry equation"
                  value={draft.equation}
                  onChange={(event) => setEquation(event.target.value)}
                  placeholder={t((d) => d.stoichiometry.placeholder)}
                  className="density-control min-w-0 flex-1 border border-border bg-background px-3 font-mono text-sm text-foreground placeholder:text-muted-foreground/35 focus:border-cyan focus:outline-none"
                />
                <div
                  className={`grid w-10 place-items-center border ${
                    balanced
                      ? "border-positive/30 bg-positive/5 text-positive"
                      : "border-border bg-panel-elevated text-muted-foreground/40"
                  }`}
                >
                  {balanced ? <Check className="h-4 w-4" /> : <PixelBalance size={22} />}
                </div>
              </div>
            </label>

            {balanced && (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-l-2 border-cyan bg-cyan/5 px-3 py-2">
                <ModuleBadge tone="positive">{t((d) => d.stoichiometry.balanced)}</ModuleBadge>
                <span className="font-mono text-xs text-cyan">{balanced.normalized}</span>
              </div>
            )}
            {balanceError && (
              <p className="mt-2 font-mono text-[10px] leading-relaxed text-danger">
                {balanceError}
              </p>
            )}
          </InstrumentScreen>

          <div className="stoich-example-bank">
            <div className="mb-2 flex items-center gap-2">
              <PixelMolecule size={20} className="text-copper" />
              <span className="font-mono text-[8px] tracking-[0.2em] text-muted-foreground/60">
                {t((d) => d.stoichiometry.calibrationSamples)}
              </span>
            </div>
            <div className="space-y-1.5">
              {EXAMPLES.map((example, index) => (
                <button
                  key={example.name}
                  type="button"
                  onClick={() => loadExample(example)}
                  className="group flex w-full items-center gap-2 border border-border bg-panel-inner px-2 py-2 text-left hover:border-copper/40"
                >
                  <span className="font-mono text-[8px] text-copper/60">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="text-[10px] text-muted-foreground group-hover:text-foreground">
                    {example.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </ArcanePanel>

      {balanced && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(300px,.85fr)]">
          <ArcanePanel
            title={t((d) => d.stoichiometry.reagentBench)}
            hint={t((d) => d.stoichiometry.measuredInputs)}
            variant="cartridge"
            serial="ST-040-B"
            actions={
              <PixelButton
                size="sm"
                variant="copper"
                onClick={addReagent}
                disabled={remainingReagents.length === 0}
              >
                <Plus className="h-3 w-3" />
                {t((d) => d.stoichiometry.addReagent)}
              </PixelButton>
            }
          >
            <div className="space-y-2">
              {draft.reagents.map((reagent, index) => (
                <div key={reagent.id} className="reagent-cartridge">
                  <div className="reagent-cartridge-index">
                    <PixelFlask size={24} className="text-copper" />
                    <span>{String(index + 1).padStart(2, "0")}</span>
                  </div>
                  <label>
                    <span>{t((d) => d.stoichiometry.species)}</span>
                    <select
                      aria-label={`Reagent ${index + 1} species`}
                      value={reagent.formula}
                      onChange={(event) =>
                        updateReagent(reagent.id, { formula: event.target.value })
                      }
                    >
                      {balanced.reagents.map((formula) => (
                        <option
                          key={formula}
                          value={formula}
                          disabled={formula !== reagent.formula && selectedReagents.has(formula)}
                        >
                          {formula}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span>{t((d) => d.stoichiometry.amount)}</span>
                    <input
                      aria-label={`${reagent.formula} amount`}
                      type="number"
                      min="0"
                      step="any"
                      value={reagent.amount}
                      onChange={(event) =>
                        updateReagent(reagent.id, { amount: event.target.value })
                      }
                      placeholder="0.000"
                    />
                  </label>
                  <label>
                    <span>{t((d) => d.stoichiometry.unit)}</span>
                    <select
                      aria-label={`${reagent.formula} unit`}
                      value={reagent.unit}
                      onChange={(event) =>
                        updateReagent(reagent.id, { unit: event.target.value as Unit })
                      }
                    >
                      {UNITS.map((unit) => (
                        <option key={unit} value={unit}>
                          {unit}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    aria-label={`Remove ${reagent.formula}`}
                    onClick={() => removeReagent(reagent.id)}
                    className="reagent-remove"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}

              {draft.reagents.length === 0 && (
                <button
                  type="button"
                  onClick={addReagent}
                  className="w-full border border-dashed border-border p-4 font-mono text-[10px] text-muted-foreground hover:border-copper/40 hover:text-copper"
                >
                  {t((d) => d.stoichiometry.addMeasuredReagent)}
                </button>
              )}
            </div>
          </ArcanePanel>

          <ArcanePanel
            title={t((d) => d.stoichiometry.targetChannel)}
            hint={t((d) => d.stoichiometry.productAndRecovery)}
            variant="specimen"
            serial="ST-040-C"
          >
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
              <label className="stoich-field">
                <span>{t((d) => d.stoichiometry.targetProduct)}</span>
                <select
                  value={draft.targetFormula}
                  onChange={(event) => {
                    setDraft((current) => ({
                      ...current,
                      targetFormula: event.target.value,
                    }));
                    setResult(null);
                  }}
                >
                  {balanced.products.map((formula) => (
                    <option key={formula} value={formula}>
                      {formula}
                    </option>
                  ))}
                </select>
              </label>
              <label className="stoich-field">
                <span>{t((d) => d.stoichiometry.actualYield)}</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={draft.actualYield}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      actualYield: event.target.value,
                    }))
                  }
                  placeholder={t((d) => d.stoichiometry.actualYieldPlaceholder)}
                />
              </label>
              <div className="flex flex-wrap gap-2 sm:col-span-2 xl:col-span-1">
                <PixelButton variant="accent" onClick={calculate} className="flex-1">
                  <PixelSpark />
                  {t((d) => d.stoichiometry.transmuteData)}
                </PixelButton>
                <PixelButton variant="ghost" onClick={resetWorkbench}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t((d) => d.common.clear)}
                </PixelButton>
              </div>
            </div>
          </ArcanePanel>
        </div>
      )}

      {error && (
        <div
          role="alert"
          aria-live="assertive"
          className="flex items-start gap-2 border border-danger/35 bg-danger/5 px-3 py-2 text-xs text-danger"
        >
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="stoich-results">
          <ArcanePanel
            title={t((d) => d.stoichiometry.yieldInstrument)}
            hint={
              result.mode === "multi"
                ? t((d) => d.stoichiometry.limitingAnalysis)
                : t((d) => d.stoichiometry.singleFeedModel)
            }
            variant="monitor"
            serial="ST-040-D"
            actions={
              <button
                type="button"
                onClick={copyResult}
                className="flex items-center gap-1 font-mono text-[9px] text-muted-foreground hover:text-cyan"
              >
                {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copied ? t((d) => d.stoichiometry.copied) : t((d) => d.stoichiometry.copy)}
              </button>
            }
          >
            <div className="grid items-center gap-4 lg:grid-cols-[210px_minmax(0,1fr)]">
              <div className="apparatus-stage">
                <TransmutationApparatus key={activation} active size={190} className="mx-auto" />
                <span>{t((d) => d.stoichiometry.frameSequence)}</span>
              </div>

              <div>
                <div className="yield-readout">
                  <span>{t((d) => d.stoichiometry.theoreticalRecovery)}</span>
                  <strong>
                    {formatNumber(result.targetMassG)}
                    <small>g</small>
                  </strong>
                  <em>{result.targetSpecies}</em>
                  {(() => {
                    const sigFigs = minSignificantFigures(draft.reagents.map((r) => r.amount));
                    return sigFigs > 0 ? (
                      <em>
                        {t((d) => d.common.measuredPrecision)} ·{" "}
                        {formatSignificantFigures(result.targetMassG, sigFigs)} g (
                        {t((d) => d.common.sigFigs(sigFigs))})
                      </em>
                    ) : null;
                  })()}
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  <ResultCell
                    label={t((d) => d.stoichiometry.amountCell)}
                    value={`${formatNumber(result.targetMol)} mol`}
                  />
                  <ResultCell
                    label={t((d) => d.stoichiometry.limitingCell)}
                    value={result.limitingReagents.join(" + ")}
                    tone="copper"
                  />
                  <ResultCell
                    label={t((d) => d.stoichiometry.yieldCell)}
                    value={
                      result.percentYield === null
                        ? t((d) => d.stoichiometry.theoretical)
                        : `${formatNumber(result.percentYield, 2)}%`
                    }
                    tone={result.percentYield === null ? undefined : "positive"}
                  />
                </div>
              </div>
            </div>

            <div className="mt-4 grid gap-2 md:grid-cols-2">
              {result.reagentDetails.map((reagent) => (
                <div key={reagent.formula} className="reagent-result">
                  <div>
                    <span>{reagent.formula}</span>
                    <ModuleBadge tone={reagent.isLimiting ? "danger" : "positive"}>
                      {reagent.isLimiting
                        ? t((d) => d.stoichiometry.limiting)
                        : t((d) => d.stoichiometry.excess)}
                    </ModuleBadge>
                  </div>
                  <p>
                    {reagent.isLimiting
                      ? t((d) => d.stoichiometry.feedOnly(formatNumber(reagent.inputMol)))
                      : t((d) =>
                          d.stoichiometry.feedRemaining(
                            formatNumber(reagent.inputMol),
                            `${formatNumber(reagent.excessMol)} mol / ${formatNumber(reagent.excessMassG)} g`,
                          ),
                        )}
                  </p>
                </div>
              ))}
            </div>

            {[...result.assumptions, ...result.warnings].length > 0 && (
              <div className="mt-3 border-l-2 border-copper bg-copper/5 px-3 py-2">
                {[...result.assumptions, ...result.warnings].map((message) => (
                  <p
                    key={message}
                    className="font-mono text-[9px] leading-relaxed text-copper-light"
                  >
                    · {message}
                  </p>
                ))}
              </div>
            )}
          </ArcanePanel>

          <ArcanePanel
            title={t((d) => d.stoichiometry.calculationLedger)}
            hint={t((d) => d.stoichiometry.ledgerHint)}
            variant="ledger"
            serial="ST-040-E"
          >
            <ol className="calculation-ledger">
              {result.steps.map((step, index) => (
                <li key={`${step.label}-${index}`}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <div>
                    <strong>{step.label}</strong>
                    <code>{step.expression}</code>
                  </div>
                  <output>
                    {formatNumber(step.value)} {step.unit}
                  </output>
                </li>
              ))}
            </ol>
          </ArcanePanel>
        </div>
      )}

      {history.length > 0 && (
        <ArcanePanel
          title={t((d) => d.stoichiometry.benchMemory)}
          hint={t((d) => d.stoichiometry.localRecords(history.length))}
          variant="terminal"
          serial="ST-040-F"
          actions={
            <button
              type="button"
              onClick={() => {
                setHistory([]);
                queueMicrotask(() =>
                  window.dispatchEvent(new Event("molaris:stoichiometry-updated")),
                );
              }}
              className="flex items-center gap-1 font-mono text-[9px] text-muted-foreground hover:text-danger"
            >
              <Trash2 className="h-3 w-3" />
              {t((d) => d.common.clear).toUpperCase()}
            </button>
          }
        >
          <div className="grid gap-2 lg:grid-cols-2">
            {history.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => reuseHistory(item)}
                className="history-cartridge"
              >
                <div>
                  <span>{item.balancedEquation}</span>
                  <time>{new Date(item.createdAt).toLocaleString()}</time>
                </div>
                <strong>
                  {formatNumber(item.targetMassG)} g<small>{item.draft.targetFormula}</small>
                </strong>
              </button>
            ))}
          </div>
        </ArcanePanel>
      )}
    </div>
  );
}

function ResultCell({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "copper" | "positive";
}) {
  const toneClass =
    tone === "copper" ? "text-copper" : tone === "positive" ? "text-positive" : "text-cyan";
  return (
    <div className="border border-border bg-background/65 px-3 py-2">
      <span className="font-mono text-[8px] tracking-[0.18em] text-muted-foreground/50">
        {label}
      </span>
      <strong className={`mt-1 block font-mono text-[11px] ${toneClass}`}>{value}</strong>
    </div>
  );
}
