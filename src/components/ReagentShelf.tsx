import { useMemo, useState } from "react";
import { AlertTriangle, Info, Pencil, Plus, ShieldAlert, Trash2 } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import {
  CONCENTRATION_UNIT_LABEL,
  type ConcentrationKind,
  type ConcentrationSpec,
} from "@/lib/chemistry/concentration";
import { lookupHazard } from "@/lib/chemistry/ghs";
import {
  addReagent,
  checkReagent,
  removeReagent,
  restockReagent,
  updateReagent,
  useInventory,
  type InventorySeverity,
  type InventoryWarning,
  type Reagent,
  type ReagentUnit,
} from "@/lib/inventory";
import { useTranslation } from "@/lib/i18n";
import { ArcanePanel } from "@/components/ArcanePanel";
import { GhsPictogramRow } from "@/components/pixel/PixelGhs";
import { PixelBeaker, PixelVolumetricFlask } from "@/components/pixel/PixelGlassware";

/* ------------------------------------------------------------------ styling */

const INPUT =
  "density-control w-full border border-border bg-panel-inner px-3 font-mono text-sm text-foreground placeholder:text-muted-foreground/30 focus:border-cyan focus:outline-none";

const LABEL = "mb-1 block font-mono text-[10px] tracking-wider text-muted-foreground/70 uppercase";

const PRIMARY =
  "density-control border border-copper/40 bg-copper/10 px-4 text-xs text-copper hover:bg-copper/20";

const GHOST =
  "density-control border border-border px-3 text-xs text-muted-foreground hover:border-cyan/40 hover:text-cyan";

const SEVERITY_STYLE: Record<InventorySeverity, string> = {
  danger: "border-danger/40 bg-danger/8 text-danger",
  caution: "border-copper/40 bg-copper/8 text-copper",
  info: "border-border bg-panel-inner text-muted-foreground",
};

const SEVERITY_ICON: Record<InventorySeverity, typeof AlertTriangle> = {
  danger: ShieldAlert,
  caution: AlertTriangle,
  info: Info,
};

const KIND_ORDER: ConcentrationKind[] = [
  "molar",
  "normal",
  "percentMass",
  "percentVolume",
  "ppm",
  "ppb",
  "molal",
];

/* ------------------------------------------------------------------ helpers */

function trim(value: number, decimals: number): string {
  return Number(value.toFixed(decimals)).toString();
}

function num(text: string): number {
  return Number(text.trim().replace(",", "."));
}

function toDateInput(epoch: number | null): string {
  if (epoch === null) return "";
  return new Date(epoch).toISOString().slice(0, 10);
}

function fromDateInput(text: string): number | null {
  if (!text.trim()) return null;
  const parsed = Date.parse(`${text}T00:00:00Z`);
  return Number.isFinite(parsed) ? parsed : null;
}

/** The numbers a warning's one-liner interpolates, assembled by the dictionary. */
function useInventoryDetail() {
  const { t } = useTranslation();

  return (warning: InventoryWarning): string | null => {
    const d = warning.data;
    if (!d) return null;
    const n = (key: string) => Number(d[key] ?? 0);
    const s = (key: string) => String(d[key] ?? "");

    switch (warning.code) {
      case "expired":
        return t((x) => x.inventory.warningDetail.expired(String(n("daysOverdue"))));
      case "expires-soon":
        return t((x) => x.inventory.warningDetail.expiresSoon(String(n("daysLeft"))));
      case "insufficient-stock":
        return t((x) =>
          x.inventory.warningDetail.insufficientStock(trim(n("shortBy"), 3), s("unit")),
        );
      case "low-stock":
        return t((x) => x.inventory.warningDetail.lowStock(trim(n("remaining"), 3), s("unit")));
      case "stale-open":
        return t((x) => x.inventory.warningDetail.staleOpen(String(n("openDays"))));
      default:
        return null;
    }
  };
}

/* ------------------------------------------------------------------- bottle */

/**
 * A bottle drawn as a bottle: the fill bar is the actual remaining fraction
 * against the largest amount this lot has been seen holding, so a shelf scan
 * reads at a glance.
 */
function BottleCard({ reagent, onEdit }: { reagent: Reagent; onEdit: (r: Reagent) => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const detail = useInventoryDetail();
  const warnings = useMemo(() => checkReagent(reagent), [reagent]);
  const worst = warnings.find((w) => w.severity === "danger") ?? warnings[0] ?? null;
  const hazard = lookupHazard(reagent.formula);

  // No original quantity is stored, so the bar is relative to a sensible full
  // bottle: whichever is larger, what is left or a round nominal size.
  const nominal = Math.max(reagent.quantity, reagent.unit === "g" ? 500 : 1000);
  const fill = Math.max(0.02, Math.min(1, reagent.quantity / nominal));

  const Icon = reagent.concentration ? PixelBeaker : PixelVolumetricFlask;

  return (
    <div className="relative border border-border bg-panel p-3">
      {worst?.severity === "danger" && (
        <div aria-hidden="true" className="absolute top-0 left-0 h-0.5 w-full bg-danger/60" />
      )}

      <div className="mb-2 flex items-start gap-2">
        <Icon size={22} className="mt-0.5 shrink-0 text-cyan/70" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-foreground">{reagent.name}</p>
          <p className="font-mono text-[11px] text-cyan/80">{reagent.formula}</p>
        </div>
        <div className="flex shrink-0 gap-1">
          <button
            type="button"
            onClick={() => onEdit(reagent)}
            aria-label={t((d) => d.inventory.edit)}
            className="grid h-6 w-6 place-items-center border border-border text-muted-foreground transition-colors hover:border-cyan hover:text-cyan"
          >
            <Pencil className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm(t((d) => d.inventory.removeConfirm(reagent.name)))) {
                removeReagent(reagent.id);
              }
            }}
            aria-label={t((d) => d.common.delete)}
            className="grid h-6 w-6 place-items-center border border-border text-muted-foreground transition-colors hover:border-danger hover:text-danger"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* fill level */}
      <div className="mb-2">
        <div className="flex items-baseline justify-between">
          <span className="font-mono text-[9px] tracking-wider text-muted-foreground/60 uppercase">
            {t((d) => d.inventory.remaining)}
          </span>
          <span className="font-mono text-sm text-foreground tabular-nums">
            {trim(reagent.quantity, 2)}
            <span className="ml-1 text-[10px] text-muted-foreground/60">{reagent.unit}</span>
          </span>
        </div>
        <div className="mt-1 h-1.5 w-full border border-border bg-panel-inner">
          <div
            aria-hidden="true"
            className={`h-full ${worst?.severity === "danger" ? "bg-danger/70" : "bg-cyan/60"}`}
            style={{ width: `${fill * 100}%` }}
          />
        </div>
      </div>

      <dl className="mb-2 space-y-0.5 font-mono text-[10px] text-muted-foreground/70">
        <div className="flex justify-between gap-2">
          <dt>{t((d) => d.inventory.lot)}</dt>
          <dd className="truncate text-foreground/70">{reagent.lot || "—"}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt>{t((d) => d.inventory.assay)}</dt>
          <dd className="text-foreground/70 tabular-nums">{trim(reagent.purity * 100, 2)}%</dd>
        </div>
        {reagent.concentration && (
          <div className="flex justify-between gap-2">
            <dt>{t((d) => d.inventory.label)}</dt>
            <dd className="text-foreground/70 tabular-nums">
              {reagent.concentration.value} {CONCENTRATION_UNIT_LABEL[reagent.concentration.kind]}
            </dd>
          </div>
        )}
        <div className="flex justify-between gap-2">
          <dt>{t((d) => d.inventory.expires)}</dt>
          <dd className="text-foreground/70 tabular-nums">
            {reagent.expiresAt === null
              ? t((d) => d.inventory.noExpiry)
              : toDateInput(reagent.expiresAt)}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt>{t((d) => d.inventory.location)}</dt>
          <dd className="truncate text-foreground/70">{reagent.location || "—"}</dd>
        </div>
      </dl>

      {hazard && hazard.pictograms.length > 0 && (
        <GhsPictogramRow
          className="mb-2"
          pictograms={hazard.pictograms}
          size={18}
          label={(p) => t((d) => d.ghs.pictograms[p])}
        />
      )}

      {worst && (
        <div className={`mb-2 flex gap-1.5 border px-2 py-1.5 ${SEVERITY_STYLE[worst.severity]}`}>
          {(() => {
            const Badge = SEVERITY_ICON[worst.severity];
            return <Badge size={12} className="mt-0.5 shrink-0" aria-hidden="true" />;
          })()}
          <div className="min-w-0">
            <p className="font-mono text-[9px] tracking-wider uppercase">
              {t((d) => d.inventory.warnings[worst.code].title)}
            </p>
            {detail(worst) && <p className="font-mono text-[9px] opacity-70">{detail(worst)}</p>}
          </div>
        </div>
      )}

      <div className="flex gap-1.5">
        <button
          type="button"
          className={GHOST}
          onClick={() => navigate({ to: "/prep" })}
          title={t((d) => d.inventory.useInPrep)}
        >
          {t((d) => d.inventory.useInPrep)}
        </button>
        <button
          type="button"
          className={GHOST}
          onClick={() => {
            const answer = window.prompt(t((d) => d.inventory.restockPrompt));
            if (answer === null) return;
            const amount = num(answer);
            if (Number.isFinite(amount) && amount > 0) restockReagent(reagent.id, amount);
          }}
        >
          {t((d) => d.inventory.restock)}
        </button>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------- form */

type Draft = {
  name: string;
  formula: string;
  lot: string;
  purity: string;
  density: string;
  quantity: string;
  unit: ReagentUnit;
  location: string;
  expiresAt: string;
  isStock: boolean;
  concentrationValue: string;
  concentrationKind: ConcentrationKind;
  equivalents: string;
};

const EMPTY_DRAFT: Draft = {
  name: "",
  formula: "",
  lot: "",
  purity: "99",
  density: "",
  quantity: "",
  unit: "g",
  location: "",
  expiresAt: "",
  isStock: false,
  concentrationValue: "",
  concentrationKind: "molar",
  equivalents: "1",
};

function toDraft(reagent: Reagent): Draft {
  return {
    name: reagent.name,
    formula: reagent.formula,
    lot: reagent.lot,
    purity: String(Number((reagent.purity * 100).toFixed(4))),
    density: reagent.density === undefined ? "" : String(reagent.density),
    quantity: String(reagent.quantity),
    unit: reagent.unit,
    location: reagent.location,
    expiresAt: toDateInput(reagent.expiresAt),
    isStock: reagent.concentration !== undefined,
    concentrationValue: reagent.concentration ? String(reagent.concentration.value) : "",
    concentrationKind: reagent.concentration?.kind ?? "molar",
    equivalents:
      reagent.concentration?.kind === "normal" ? String(reagent.concentration.equivalents) : "1",
  };
}

function buildConcentration(draft: Draft): ConcentrationSpec | undefined {
  if (!draft.isStock) return undefined;
  const value = num(draft.concentrationValue);
  if (!Number.isFinite(value)) return undefined;
  if (draft.concentrationKind === "normal") {
    return { kind: "normal", value, equivalents: num(draft.equivalents) };
  }
  return { kind: draft.concentrationKind, value } as ConcentrationSpec;
}

function BottleForm({
  draft,
  editingId,
  onChange,
  onCancel,
  onSaved,
}: {
  draft: Draft;
  editingId: string | null;
  onChange: (next: Draft) => void;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const [invalid, setInvalid] = useState(false);

  function handleSave() {
    const quantity = num(draft.quantity);
    const named = draft.name.trim() !== "" && draft.formula.trim() !== "";
    if (!named || !Number.isFinite(quantity) || quantity <= 0) {
      setInvalid(true);
      return;
    }

    const purity = num(draft.purity);
    const density = num(draft.density);
    const fields = {
      name: draft.name.trim(),
      formula: draft.formula.trim(),
      lot: draft.lot.trim(),
      purity: Number.isFinite(purity) && purity > 0 ? purity / 100 : 1,
      density: Number.isFinite(density) && density > 0 ? density : undefined,
      concentration: buildConcentration(draft),
      quantity,
      unit: draft.unit,
      location: draft.location.trim(),
      expiresAt: fromDateInput(draft.expiresAt),
    };

    if (editingId) {
      updateReagent(editingId, fields);
    } else {
      addReagent({ ...fields, openedAt: null });
    }
    setInvalid(false);
    onSaved();
  }

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    onChange({ ...draft, [key]: value });

  return (
    <ArcanePanel
      title={t((d) => d.inventory.form.title)}
      hint={t((d) => d.inventory.form.hint)}
      variant="specimen"
      serial="IN-002"
    >
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={LABEL} htmlFor="r-name">
              {t((d) => d.inventory.form.name)}
            </label>
            <input
              id="r-name"
              className={INPUT}
              value={draft.name}
              onChange={(event) => set("name", event.target.value)}
              placeholder={t((d) => d.inventory.form.namePlaceholder)}
            />
          </div>
          <div>
            <label className={LABEL} htmlFor="r-formula">
              {t((d) => d.inventory.form.formula)}
            </label>
            <input
              id="r-formula"
              className={INPUT}
              value={draft.formula}
              onChange={(event) => set("formula", event.target.value)}
              placeholder={t((d) => d.inventory.form.formulaPlaceholder)}
            />
            <p className="mt-1 font-mono text-[10px] text-muted-foreground/50">
              {t((d) => d.inventory.form.formulaHint)}
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-4">
          <div>
            <label className={LABEL} htmlFor="r-lot">
              {t((d) => d.inventory.form.lot)}
            </label>
            <input
              id="r-lot"
              className={INPUT}
              value={draft.lot}
              onChange={(event) => set("lot", event.target.value)}
            />
          </div>
          <div>
            <label className={LABEL} htmlFor="r-purity">
              {t((d) => d.inventory.form.purity)}
            </label>
            <input
              id="r-purity"
              className={INPUT}
              inputMode="decimal"
              value={draft.purity}
              onChange={(event) => set("purity", event.target.value)}
            />
          </div>
          <div>
            <label className={LABEL} htmlFor="r-quantity">
              {t((d) => d.inventory.form.quantity)}
            </label>
            <input
              id="r-quantity"
              className={INPUT}
              inputMode="decimal"
              value={draft.quantity}
              onChange={(event) => set("quantity", event.target.value)}
            />
          </div>
          <div>
            <label className={LABEL} htmlFor="r-unit">
              {t((d) => d.inventory.form.unit)}
            </label>
            <select
              id="r-unit"
              className={INPUT}
              value={draft.unit}
              onChange={(event) => set("unit", event.target.value as ReagentUnit)}
            >
              <option value="g">g</option>
              <option value="mL">mL</option>
            </select>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className={LABEL} htmlFor="r-density">
              {t((d) => d.inventory.form.density)}
            </label>
            <input
              id="r-density"
              className={INPUT}
              inputMode="decimal"
              value={draft.density}
              onChange={(event) => set("density", event.target.value)}
            />
          </div>
          <div>
            <label className={LABEL} htmlFor="r-location">
              {t((d) => d.inventory.form.location)}
            </label>
            <input
              id="r-location"
              className={INPUT}
              value={draft.location}
              onChange={(event) => set("location", event.target.value)}
              placeholder={t((d) => d.inventory.form.locationPlaceholder)}
            />
          </div>
          <div>
            <label className={LABEL} htmlFor="r-expires">
              {t((d) => d.inventory.form.expiresAt)}
            </label>
            <input
              id="r-expires"
              type="date"
              className={INPUT}
              value={draft.expiresAt}
              onChange={(event) => set("expiresAt", event.target.value)}
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-foreground">
          <input
            type="checkbox"
            checked={draft.isStock}
            onChange={(event) => set("isStock", event.target.checked)}
            className="accent-cyan"
          />
          {t((d) => d.inventory.form.isStock)}
        </label>

        {draft.isStock && (
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className={LABEL} htmlFor="r-conc">
                {t((d) => d.inventory.form.concentration)}
              </label>
              <input
                id="r-conc"
                className={INPUT}
                inputMode="decimal"
                value={draft.concentrationValue}
                onChange={(event) => set("concentrationValue", event.target.value)}
              />
            </div>
            <div>
              <label className={LABEL} htmlFor="r-conc-kind">
                {t((d) => d.inventory.form.unit)}
              </label>
              <select
                id="r-conc-kind"
                className={INPUT}
                value={draft.concentrationKind}
                onChange={(event) =>
                  set("concentrationKind", event.target.value as ConcentrationKind)
                }
              >
                {KIND_ORDER.map((kind) => (
                  <option key={kind} value={kind}>
                    {CONCENTRATION_UNIT_LABEL[kind]}
                  </option>
                ))}
              </select>
            </div>
            {draft.concentrationKind === "normal" && (
              <div>
                <label className={LABEL} htmlFor="r-eq">
                  {t((d) => d.prep.target.equivalents)}
                </label>
                <input
                  id="r-eq"
                  className={INPUT}
                  inputMode="numeric"
                  value={draft.equivalents}
                  onChange={(event) => set("equivalents", event.target.value)}
                />
              </div>
            )}
          </div>
        )}

        {invalid && (
          <p
            role="alert"
            className="border border-danger/30 bg-danger/5 px-3 py-2 text-xs text-danger"
          >
            {t((d) => d.inventory.form.invalid)}
          </p>
        )}

        <div className="flex gap-2">
          <button type="button" className={PRIMARY} onClick={handleSave}>
            {t((d) => d.inventory.form.save)}
          </button>
          <button type="button" className={GHOST} onClick={onCancel}>
            {t((d) => d.inventory.form.cancel)}
          </button>
        </div>
      </div>
    </ArcanePanel>
  );
}

/* -------------------------------------------------------------------- shelf */

export function ReagentShelf() {
  const { t } = useTranslation();
  const [inventory] = useInventory();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  function startNew() {
    setEditingId(null);
    setDraft(EMPTY_DRAFT);
  }

  function startEdit(reagent: Reagent) {
    setEditingId(reagent.id);
    setDraft(toDraft(reagent));
  }

  function close() {
    setDraft(null);
    setEditingId(null);
  }

  return (
    <div className="space-y-4">
      <ArcanePanel
        title={t((d) => d.inventory.pageTitle)}
        hint={t((d) => d.inventory.countLabel(inventory.list.length))}
        variant="frame"
        serial="IN-001"
        actions={
          <button type="button" className={PRIMARY} onClick={startNew}>
            <Plus size={12} className="mr-1.5 inline" aria-hidden="true" />
            {t((d) => d.inventory.addReagent)}
          </button>
        }
      >
        {inventory.list.length === 0 ? (
          <div className="grid min-h-[160px] place-items-center border border-dashed border-border bg-panel-inner/50 text-center">
            <div>
              <p className="text-xs text-muted-foreground">{t((d) => d.inventory.empty)}</p>
              <p className="mt-1 font-mono text-[10px] text-muted-foreground/50">
                {t((d) => d.inventory.emptyHint)}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {inventory.list.map((reagent) => (
              <BottleCard key={reagent.id} reagent={reagent} onEdit={startEdit} />
            ))}
          </div>
        )}
      </ArcanePanel>

      {draft && (
        <BottleForm
          draft={draft}
          editingId={editingId}
          onChange={setDraft}
          onCancel={close}
          onSaved={close}
        />
      )}
    </div>
  );
}
