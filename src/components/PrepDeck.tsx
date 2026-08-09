import { useMemo, useState } from "react";
import { AlertTriangle, FlaskConical, Lock, Sparkles } from "lucide-react";
import { Link } from "@tanstack/react-router";
import {
  CONCENTRATION_UNIT_LABEL,
  REQUIRES_DENSITY,
  type ConcentrationKind,
  type ConcentrationSpec,
} from "@/lib/chemistry/concentration";
import {
  isPrepError,
  planPreparation,
  type PrepInput,
  type PrepResult,
  type PrepSource,
} from "@/lib/chemistry/prep";
import {
  BALANCE_READABILITY,
  formatRelative,
  formatWithUncertainty,
  type BalanceKind,
} from "@/lib/chemistry/uncertainty";
import {
  consumeReagent,
  consumptionUnit,
  isConsumeError,
  planConsumption,
  toPrepSource,
  useInventory,
  type Reagent,
} from "@/lib/inventory";
import {
  isSealError,
  sealRecord,
  storeRecord,
  type ConsumedLot,
  type SealError,
} from "@/lib/bench-record";
import { attachRecordToExperiment, getActiveExperiment } from "@/lib/experiment";
import { useTranslation } from "@/lib/i18n";
import { usePreferences } from "@/lib/preferences";
import { ArcanePanel, ModuleBadge, SectionDivider } from "@/components/ArcanePanel";
import { InstrumentScreen } from "@/components/InstrumentScreen";
import { RecipeCard, useGlasswareName } from "@/components/RecipeCard";
import { PixelFamiliar, type FamiliarMood } from "@/components/pixel/PixelAssets";
import { PixelGlasswareIcon } from "@/components/pixel/PixelGlassware";

/* ------------------------------------------------------------------ styling */

const INPUT =
  "density-control w-full border border-border bg-panel-inner px-3 font-mono text-sm text-foreground placeholder:text-muted-foreground-dim focus:border-cyan disabled:opacity-40";

const LABEL = "mb-1 block font-mono text-2xs tracking-wider text-muted-foreground uppercase";

const PRIMARY =
  "density-control border border-copper/40 bg-copper/10 px-4 text-xs text-copper hover:bg-copper/20 disabled:cursor-not-allowed disabled:opacity-40";

const GHOST =
  "density-control border border-border px-3 text-xs text-muted-foreground hover:border-cyan/40 hover:text-cyan";

/* ------------------------------------------------------------------ helpers */

const KIND_ORDER: ConcentrationKind[] = [
  "molar",
  "normal",
  "percentMass",
  "percentVolume",
  "ppm",
  "ppb",
  "molal",
];

const BALANCE_ORDER: BalanceKind[] = ["analytical", "precision", "toploading"];

/** Empty and unparseable both mean "not given"; the engines reject NaN cleanly. */
function num(text: string): number {
  const value = Number(text.trim().replace(",", "."));
  return text.trim() === "" ? Number.NaN : value;
}

function optional(text: string): number | undefined {
  const value = num(text);
  return Number.isFinite(value) ? value : undefined;
}

function trim(value: number, decimals: number): string {
  return Number(value.toFixed(decimals)).toString();
}

/** The state behind one concentration entry, in either panel. */
type SpecDraft = {
  value: string;
  kind: ConcentrationKind;
  equivalents: string;
};

function buildSpec(draft: SpecDraft): ConcentrationSpec {
  const value = num(draft.value);
  if (draft.kind === "normal") {
    return { kind: "normal", value, equivalents: num(draft.equivalents) };
  }
  return { kind: draft.kind, value } as ConcentrationSpec;
}

/* ------------------------------------------------------------- spec control */

function ConcentrationField({
  draft,
  onChange,
  label,
}: {
  draft: SpecDraft;
  onChange: (next: SpecDraft) => void;
  label: string;
}) {
  const { t } = useTranslation();

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <div className="flex-1">
          <label className={LABEL} htmlFor={`spec-${label}`}>
            {label}
          </label>
          <input
            id={`spec-${label}`}
            className={INPUT}
            inputMode="decimal"
            value={draft.value}
            onChange={(event) => onChange({ ...draft, value: event.target.value })}
            placeholder="0.1"
          />
        </div>
        <div className="w-28">
          <label className={LABEL} htmlFor={`unit-${label}`}>
            {t((d) => d.prep.target.unit)}
          </label>
          <select
            id={`unit-${label}`}
            className={INPUT}
            value={draft.kind}
            onChange={(event) =>
              onChange({ ...draft, kind: event.target.value as ConcentrationKind })
            }
          >
            {KIND_ORDER.map((kind) => (
              <option key={kind} value={kind}>
                {CONCENTRATION_UNIT_LABEL[kind]}
              </option>
            ))}
          </select>
        </div>
      </div>
      {draft.kind === "normal" && (
        <div>
          <label className={LABEL} htmlFor={`eq-${label}`}>
            {t((d) => d.prep.target.equivalents)}
          </label>
          <input
            id={`eq-${label}`}
            className={INPUT}
            inputMode="numeric"
            value={draft.equivalents}
            onChange={(event) => onChange({ ...draft, equivalents: event.target.value })}
            placeholder="1"
          />
        </div>
      )}
    </div>
  );
}

/* --------------------------------------------------------------- shelf pick */

function ShelfPicker({
  reagents,
  selectedId,
  onSelect,
}: {
  reagents: Reagent[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}) {
  const { t } = useTranslation();

  if (reagents.length === 0) {
    return (
      <p className="border border-border bg-panel-inner px-3 py-2 text-xs text-muted-foreground">
        {t((d) => d.prep.source.empty)}
      </p>
    );
  }

  return (
    <div className="grid gap-1.5 sm:grid-cols-2">
      {reagents.map((reagent) => {
        const active = reagent.id === selectedId;
        return (
          <button
            key={reagent.id}
            type="button"
            onClick={() => onSelect(active ? null : reagent.id)}
            className={`border px-2.5 py-2 text-left transition-colors ${
              active
                ? "border-cyan/60 bg-cyan/8"
                : "border-border bg-panel-inner hover:border-cyan/30"
            }`}
          >
            <p className="truncate text-xs text-foreground">{reagent.name}</p>
            <p className="font-mono text-2xs text-cyan/80">{reagent.formula}</p>
            <p className="font-mono text-2xs text-muted-foreground-dim tabular-nums">
              {trim(reagent.quantity, 2)} {reagent.unit} · {t((d) => d.inventory.lot)} {reagent.lot}
            </p>
          </button>
        );
      })}
    </div>
  );
}

/* --------------------------------------------------------------------- deck */

type SourceMode = "shelf" | "manual";

/**
 * TARGET → RECIPE → SEALED RECORD.
 *
 * The deck holds no chemistry of its own: it collects a `PrepInput`, hands it
 * to `planPreparation`, and renders whatever comes back — result or error code.
 */
export function PrepDeck() {
  const { t } = useTranslation();
  const glasswareName = useGlasswareName();
  const [inventory] = useInventory();
  const [prefs] = usePreferences();

  const [volumeMl, setVolumeMl] = useState("250");
  const [targetSpec, setTargetSpec] = useState<SpecDraft>({
    value: "0.5",
    kind: "molar",
    equivalents: "1",
  });
  const [targetDensity, setTargetDensity] = useState("");
  const [balance, setBalance] = useState<BalanceKind>("analytical");

  const [sourceMode, setSourceMode] = useState<SourceMode>("shelf");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sourceKind, setSourceKind] = useState<"solid" | "stock">("solid");
  const [formula, setFormula] = useState("NaOH");
  const [purity, setPurity] = useState("97");
  const [hydrate, setHydrate] = useState("");
  const [sourceSpec, setSourceSpec] = useState<SpecDraft>({
    value: "37",
    kind: "percentMass",
    equivalents: "1",
  });
  const [sourceDensity, setSourceDensity] = useState("1.19");

  const [plan, setPlan] = useState<PrepResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastInput, setLastInput] = useState<PrepInput | null>(null);

  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [sealing, setSealing] = useState(false);
  const [sealed, setSealed] = useState<string | null>(null);
  const [sealError, setSealErrorState] = useState<string | null>(null);

  const selected = useMemo(
    () => inventory.list.find((r) => r.id === selectedId) ?? null,
    [inventory.list, selectedId],
  );

  const targetNeedsDensity = REQUIRES_DENSITY.includes(targetSpec.kind);
  const sourceNeedsDensity = REQUIRES_DENSITY.includes(sourceSpec.kind);

  function buildSource(): PrepSource {
    if (sourceMode === "shelf" && selected) return toPrepSource(selected);
    if (sourceKind === "stock") {
      return {
        kind: "stock",
        formula: formula.trim(),
        concentration: buildSpec(sourceSpec),
        density: optional(sourceDensity),
      };
    }
    return {
      kind: "solid",
      formula: formula.trim(),
      purity: num(purity) / 100,
      ...(hydrate.trim() ? { hydrateFormula: hydrate.trim() } : {}),
    };
  }

  function handlePlan() {
    setSealed(null);
    setSealErrorState(null);

    const input: PrepInput = {
      source: buildSource(),
      target: {
        concentration: buildSpec(targetSpec),
        volumeMl: num(volumeMl),
        density: optional(targetDensity),
      },
      balance,
    };

    const result = planPreparation(input);
    if (isPrepError(result)) {
      setPlan(null);
      setLastInput(null);
      setError(t((d) => d.prep.errors[result.code]));
      return;
    }

    setError(null);
    setPlan(result);
    setLastInput(input);
  }

  function handleClear() {
    setPlan(null);
    setLastInput(null);
    setError(null);
    setSealed(null);
    setSealErrorState(null);
    setTitle("");
    setNotes("");
  }

  /** What sealing this plan will draw out of the selected bottle, if any. */
  const consumption = useMemo(() => {
    if (!plan || !selected || sourceMode !== "shelf") return null;
    const unit = consumptionUnit(selected);
    const amount = unit === "g" ? plan.practicalMassG : plan.practicalVolumeMl;
    if (amount === undefined) return null;
    const result = planConsumption(selected, amount, unit);
    return { amount, unit, result };
  }, [plan, selected, sourceMode]);

  async function handleSeal() {
    if (!plan || !lastInput) return;
    setSealing(true);
    setSealErrorState(null);

    let consumed: ConsumedLot | null = null;
    if (consumption && !isConsumeError(consumption.result) && selected) {
      consumed = {
        reagentId: selected.id,
        name: selected.name,
        lot: selected.lot,
        amount: consumption.result.consumed,
        unit: consumption.result.unit,
      };
    }

    const record = await sealRecord({
      title,
      input: lastInput,
      result: plan,
      consumed,
      notes,
    });

    if (isSealError(record)) {
      setSealing(false);
      setSealErrorState(t((d) => d.records.errors[(record as SealError).code]));
      return;
    }

    storeRecord(record);
    // A preparation belongs to whatever run is open, so the run's log gets the
    // seal without the operator having to file it twice. Read at seal time, not
    // subscribed: which run is active when you press the button is the answer.
    const run = getActiveExperiment();
    if (run) attachRecordToExperiment(run.id, record.hash, record.payload.title);
    // The bottle is only drawn down once the record that justifies it exists.
    if (consumed && selected) {
      consumeReagent(selected.id, consumption?.amount ?? 0, consumption?.unit ?? "g");
    }

    setSealing(false);
    setSealed(record.id);
  }

  const canSeal = plan !== null && !sealing;

  /**
   * What GLIM makes of the current state. It reads the plan the same way the
   * operator does: a danger warning outranks everything, a sealed record is
   * worth celebrating, and an unplanned deck is just waiting.
   */
  const mood: FamiliarMood = useMemo(() => {
    if (sealing) return "thinking";
    if (sealed) return "pleased";
    if (!plan) return "idle";
    if (plan.warnings.some((w) => w.severity === "danger")) return "hazard";
    if (plan.warnings.some((w) => w.severity === "caution")) return "alert";
    return "pleased";
  }, [plan, sealing, sealed]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <PixelFamiliar size={40} mood={mood} reduced={prefs.reducedMotion} />
        <div>
          <p className="font-mono text-2xs tracking-[0.18em] text-copper/70 uppercase">
            {t((d) => d.prep.thesis)}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground" aria-live="polite">
            {t((d) => d.prep.familiar[mood])}
          </p>
        </div>
      </div>

      {/* items-start: the shelf column is a lot taller than the target form, and
          stretching both to match left ~100px of empty panel under the target. */}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {/* ------------------------------------------------------------ target */}
        <ArcanePanel
          title={t((d) => d.prep.target.title)}
          hint={t((d) => d.prep.target.hint)}
          variant="instrument"
          serial="PR-001"
        >
          <InstrumentScreen label={t((d) => d.prep.target.title)} className="space-y-3 p-4">
            <div>
              <label className={LABEL} htmlFor="target-volume">
                {t((d) => d.prep.target.volume)}
              </label>
              <input
                id="target-volume"
                className={INPUT}
                inputMode="decimal"
                value={volumeMl}
                onChange={(event) => setVolumeMl(event.target.value)}
                placeholder="250"
              />
            </div>

            <ConcentrationField
              draft={targetSpec}
              onChange={setTargetSpec}
              label={t((d) => d.prep.target.concentration)}
            />

            {targetNeedsDensity && (
              <div>
                <label className={LABEL} htmlFor="target-density">
                  {t((d) => d.prep.target.density)}
                </label>
                <input
                  id="target-density"
                  className={INPUT}
                  inputMode="decimal"
                  value={targetDensity}
                  onChange={(event) => setTargetDensity(event.target.value)}
                  placeholder="1.00"
                />
                <p className="mt-1 font-mono text-2xs text-muted-foreground-dim">
                  {t((d) => d.prep.target.densityHint)}
                </p>
              </div>
            )}

            <div>
              <label className={LABEL} htmlFor="balance">
                {t((d) => d.prep.target.balance)}
              </label>
              <select
                id="balance"
                className={INPUT}
                value={balance}
                onChange={(event) => setBalance(event.target.value as BalanceKind)}
              >
                {BALANCE_ORDER.map((kind) => (
                  <option key={kind} value={kind}>
                    {t((d) => d.prep.target.balanceOptions[kind])}
                  </option>
                ))}
              </select>
              <p className="mt-1 font-mono text-2xs text-muted-foreground-dim tabular-nums">
                d = {BALANCE_READABILITY[balance]} g
              </p>
            </div>
          </InstrumentScreen>
        </ArcanePanel>

        {/* ------------------------------------------------------------ source */}
        <ArcanePanel
          title={t((d) => d.prep.source.title)}
          hint={t((d) => d.prep.source.hint)}
          variant="cartridge"
          serial="PR-002"
        >
          <div className="space-y-3">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setSourceMode("shelf")}
                className={`${GHOST} ${sourceMode === "shelf" ? "border-cyan/60 text-cyan" : ""}`}
              >
                {t((d) => d.prep.source.fromShelf)}
              </button>
              <button
                type="button"
                onClick={() => setSourceMode("manual")}
                className={`${GHOST} ${sourceMode === "manual" ? "border-cyan/60 text-cyan" : ""}`}
              >
                {t((d) => d.prep.source.manual)}
              </button>
            </div>

            {sourceMode === "shelf" ? (
              <ShelfPicker
                reagents={inventory.list}
                selectedId={selectedId}
                onSelect={setSelectedId}
              />
            ) : (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <div className="w-32">
                    <label className={LABEL} htmlFor="source-kind">
                      {t((d) => d.prep.source.kind)}
                    </label>
                    <select
                      id="source-kind"
                      className={INPUT}
                      value={sourceKind}
                      onChange={(event) => setSourceKind(event.target.value as "solid" | "stock")}
                    >
                      <option value="solid">{t((d) => d.prep.source.solid)}</option>
                      <option value="stock">{t((d) => d.prep.source.stock)}</option>
                    </select>
                  </div>
                  <div className="flex-1">
                    <label className={LABEL} htmlFor="source-formula">
                      {t((d) => d.prep.source.formula)}
                    </label>
                    <input
                      id="source-formula"
                      className={INPUT}
                      value={formula}
                      onChange={(event) => setFormula(event.target.value)}
                      placeholder="NaOH"
                    />
                  </div>
                </div>

                {sourceKind === "solid" ? (
                  <>
                    <div>
                      <label className={LABEL} htmlFor="source-purity">
                        {t((d) => d.prep.source.purity)}
                      </label>
                      <input
                        id="source-purity"
                        className={INPUT}
                        inputMode="decimal"
                        value={purity}
                        onChange={(event) => setPurity(event.target.value)}
                        placeholder="99.5"
                      />
                    </div>
                    <div>
                      <label className={LABEL} htmlFor="source-hydrate">
                        {t((d) => d.prep.source.hydrate)}
                      </label>
                      <input
                        id="source-hydrate"
                        className={INPUT}
                        value={hydrate}
                        onChange={(event) => setHydrate(event.target.value)}
                        placeholder="CuSO4·5H2O"
                      />
                      <p className="mt-1 font-mono text-2xs text-muted-foreground-dim">
                        {t((d) => d.prep.source.hydrateHint)}
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <ConcentrationField
                      draft={sourceSpec}
                      onChange={setSourceSpec}
                      label={t((d) => d.prep.source.stockConcentration)}
                    />
                    {sourceNeedsDensity && (
                      <div>
                        <label className={LABEL} htmlFor="source-density">
                          {t((d) => d.prep.source.stockDensity)}
                        </label>
                        <input
                          id="source-density"
                          className={INPUT}
                          inputMode="decimal"
                          value={sourceDensity}
                          onChange={(event) => setSourceDensity(event.target.value)}
                          placeholder="1.19"
                        />
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            <SectionDivider />

            <div className="flex gap-2">
              <button type="button" className={PRIMARY} onClick={handlePlan}>
                <FlaskConical size={12} className="mr-1.5 inline" aria-hidden="true" />
                {t((d) => d.prep.actions.plan)}
              </button>
              <button type="button" className={GHOST} onClick={handleClear}>
                {t((d) => d.prep.actions.clear)}
              </button>
            </div>

            {error && (
              <div
                role="alert"
                aria-live="assertive"
                className="flex items-start gap-2 border border-danger/30 bg-danger/5 px-3 py-2 text-xs text-danger"
              >
                <AlertTriangle size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}
          </div>
        </ArcanePanel>
      </div>

      {/* ------------------------------------------------------------- recipe */}
      <ArcanePanel
        title={t((d) => d.prep.recipe.title)}
        hint={t((d) => d.prep.recipe.hint)}
        variant="monitor"
        serial="PR-003"
        actions={
          plan && (
            <ModuleBadge tone="accent">{t((d) => d.prep.recipe.routes[plan.route])}</ModuleBadge>
          )
        }
      >
        {!plan ? (
          <p className="text-xs text-muted-foreground">{t((d) => d.prep.recipe.empty)}</p>
        ) : (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Readout
                label={t((d) => d.prep.recipe.achieved)}
                value={formatWithUncertainty(
                  plan.achievedMolarity,
                  plan.uncertainty.combinedAbsolute,
                )}
                unit="mol/L"
                accent
              />
              <Readout
                label={t((d) => d.prep.recipe.combined)}
                value={formatRelative(plan.uncertainty.combinedRelative)}
                unit={t((d) => d.prep.recipe.relative)}
              />
              <Readout
                label={t((d) => d.prep.recipe.molarMass)}
                value={trim(plan.solute.molarMass, 4)}
                unit="g/mol"
              />
              <Readout
                label={t((d) => d.prep.recipe.preparedVolume)}
                value={trim(plan.preparedVolumeMl, 2)}
                unit="mL"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 border border-border bg-panel-inner px-3 py-2">
              <PixelGlasswareIcon kind={plan.flask.item.kind} size={18} className="text-cyan/70" />
              <span className="font-mono text-xs text-foreground/80">
                {glasswareName(plan.flask.item)}
              </span>
              <span className="font-mono text-2xs text-muted-foreground-dim tabular-nums">
                ± {plan.flask.item.tolerance} mL
              </span>
              {plan.solute.weighedFormula && (
                <span className="ml-auto font-mono text-2xs text-violet">
                  {t((d) => d.prep.recipe.weighedAs)} {plan.solute.weighedFormula}
                </span>
              )}
              {plan.stockMolarity !== undefined && (
                <span className="ml-auto font-mono text-2xs text-copper tabular-nums">
                  {t((d) => d.prep.recipe.stockStrength)} {plan.stockMolarity.toPrecision(4)} mol/L
                </span>
              )}
            </div>

            <RecipeCard result={plan} />
          </div>
        )}
      </ArcanePanel>

      {/* --------------------------------------------------------------- seal */}
      {plan && (
        <ArcanePanel
          title={t((d) => d.records.pageTitle)}
          hint={t((d) => d.prep.actions.deductNotice)}
          variant="ledger"
          serial="PR-004"
        >
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL} htmlFor="record-title">
                  {t((d) => d.prep.actions.titleLabel)}
                </label>
                <input
                  id="record-title"
                  className={INPUT}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder={t((d) => d.prep.actions.titlePlaceholder)}
                />
              </div>
              <div>
                <label className={LABEL} htmlFor="record-notes">
                  {t((d) => d.prep.actions.notes)}
                </label>
                <input
                  id="record-notes"
                  className={INPUT}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder={t((d) => d.prep.actions.notesPlaceholder)}
                />
              </div>
            </div>

            {consumption && selected && (
              <p className="font-mono text-2xs text-muted-foreground-dim tabular-nums">
                {t((d) => d.records.consumed)}: {trim(consumption.amount, 4)} {consumption.unit} ·{" "}
                {selected.name} · {t((d) => d.inventory.lot)} {selected.lot}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className={PRIMARY} onClick={handleSeal} disabled={!canSeal}>
                <Lock size={12} className="mr-1.5 inline" aria-hidden="true" />
                {sealing ? t((d) => d.prep.actions.sealing) : t((d) => d.prep.actions.seal)}
              </button>
              {sealed && (
                <>
                  <span className="flex items-center gap-1.5 font-mono text-xs text-cyan">
                    <Sparkles size={12} aria-hidden="true" />
                    {t((d) => d.prep.actions.sealed)} · {sealed}
                  </span>
                  <Link to="/records" className={GHOST}>
                    {t((d) => d.prep.actions.viewRecords)}
                  </Link>
                </>
              )}
            </div>

            {sealError && (
              <div
                role="alert"
                className="border border-danger/30 bg-danger/5 px-3 py-2 text-xs text-danger"
              >
                {sealError}
              </div>
            )}
          </div>
        </ArcanePanel>
      )}
    </div>
  );
}

function Readout({
  label,
  value,
  unit,
  accent = false,
}: {
  label: string;
  value: string;
  unit?: string;
  accent?: boolean;
}) {
  return (
    <div className="yield-readout">
      <span>{label}</span>
      <strong className={accent ? "text-cyan" : undefined}>{value}</strong>
      {unit && <em>{unit}</em>}
    </div>
  );
}
