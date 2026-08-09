import { AlertTriangle, Info, ShieldAlert } from "lucide-react";
import {
  BURETTES,
  GRADUATED_CYLINDERS,
  MICROPIPETTES,
  VOLUMETRIC_FLASKS,
  VOLUMETRIC_PIPETTES,
  type GlasswareItem,
} from "@/lib/chemistry/glassware";
import type {
  PrepResult,
  PrepSeverity,
  PrepStep,
  PrepWarning,
  SerialStage,
} from "@/lib/chemistry/prep";
import { formatRelative, formatWithUncertainty } from "@/lib/chemistry/uncertainty";
import { useTranslation } from "@/lib/i18n";
import { PixelGlasswareIcon, PixelStepIcon } from "@/components/pixel/PixelGlassware";

/* ------------------------------------------------------------------ helpers */

/** Trailing zeros carry a precision claim the number may not support. */
function trim(value: number, decimals: number): string {
  return Number(value.toFixed(decimals)).toString();
}

function volume(value: number): string {
  if (value < 0.01) return value.toPrecision(2);
  return trim(value, value < 1 ? 4 : 2);
}

function mass(value: number): string {
  return trim(value, 4);
}

const CATALOGUE: GlasswareItem[] = [
  ...VOLUMETRIC_FLASKS,
  ...VOLUMETRIC_PIPETTES,
  ...MICROPIPETTES,
  ...BURETTES,
  ...GRADUATED_CYLINDERS,
];

/**
 * Glassware named through the dictionaries rather than through
 * `describeGlassware()`, which returns English prose.
 */
export function useGlasswareName() {
  const { t } = useTranslation();
  return (item: GlasswareItem) => {
    const kind = t((d) => d.prep.glassware[item.kind]);
    const capacity =
      item.kind === "micropipette"
        ? item.id.replace("micro-", "").toUpperCase()
        : `${item.capacity} mL`;
    return `${kind} ${capacity}`;
  };
}

const SEVERITY_STYLE: Record<PrepSeverity, string> = {
  danger: "border-danger/40 bg-danger/8 text-danger",
  caution: "border-copper/40 bg-copper/8 text-copper",
  info: "border-cyan/30 bg-cyan/5 text-cyan",
};

const SEVERITY_ICON: Record<PrepSeverity, typeof AlertTriangle> = {
  danger: ShieldAlert,
  caution: AlertTriangle,
  info: Info,
};

/* ----------------------------------------------------------------- warnings */

/**
 * The one-line specifics under a warning's body: the numbers the engine
 * measured, assembled by the dictionaries so neither language hardcodes a
 * sentence in the other's word order.
 */
function useWarningDetail() {
  const { t } = useTranslation();
  const glasswareName = useGlasswareName();

  return (warning: PrepWarning): string | null => {
    const d = warning.data;
    if (!d) return null;
    const n = (key: string) => Number(d[key] ?? 0);
    const s = (key: string) => String(d[key] ?? "");

    switch (warning.code) {
      case "below-minimum-weighable":
        return t((x) =>
          x.prep.warningDetail.belowMinimumWeighable(
            mass(n("mass")),
            mass(n("minimumMass")),
            volume(n("suggestedVolumeMl")),
          ),
        );
      case "non-standard-flask":
        return t((x) =>
          x.prep.warningDetail.nonStandardFlask(volume(n("requested")), volume(n("prepared"))),
        );
      case "inexact-transfer": {
        const item = CATALOGUE.find((g) => g.id === s("device"));
        const device = item ? glasswareName(item) : s("device");
        return t((x) => x.prep.warningDetail.inexactTransfer(volume(n("volume")), device));
      }
      case "rounded-quantity": {
        const unit = s("unit") || "mL";
        const format = unit === "g" ? mass : volume;
        return t((x) =>
          x.prep.warningDetail.roundedQuantity(format(n("exact")), format(n("practical")), unit),
        );
      }
      case "high-uncertainty":
        return t((x) =>
          x.prep.warningDetail.highUncertainty(formatRelative(n("relative")), s("dominant")),
        );
      case "hydrate-basis":
        return t((x) =>
          x.prep.warningDetail.hydrateBasis(
            s("weighed"),
            s("counted"),
            trim(n("weighedMolarMass"), 3),
          ),
        );
      case "purity-corrected":
        return t((x) => x.prep.warningDetail.purityCorrected(trim(n("percent"), 2)));
      case "serial-dilution-required":
        return t((x) =>
          x.prep.warningDetail.serialDilution(
            trim(n("factor"), 1),
            String(n("stages")),
            trim(n("factorPerStage"), 1),
          ),
        );
      default:
        return null;
    }
  };
}

export function WarningBanner({ warning }: { warning: PrepWarning }) {
  const { t } = useTranslation();
  const detail = useWarningDetail()(warning);
  const Icon = SEVERITY_ICON[warning.severity];

  return (
    <div
      className={`flex gap-2 border px-3 py-2 ${SEVERITY_STYLE[warning.severity]}`}
      role={warning.severity === "danger" ? "alert" : undefined}
    >
      <Icon size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 space-y-1">
        <p className="font-mono text-[10px] tracking-wider uppercase">
          {t((d) => d.prep.warnings[warning.code].title)}
        </p>
        <p className="text-xs leading-relaxed text-foreground/80">
          {t((d) => d.prep.warnings[warning.code].body)}
        </p>
        {detail && <p className="font-mono text-[10px] opacity-70">{detail}</p>}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------- steps */

function StepRow({
  step,
  warnings,
  glasswareName,
}: {
  step: PrepStep;
  warnings: PrepWarning[];
  glasswareName: (item: GlasswareItem) => string;
}) {
  const { t } = useTranslation();
  const quantity = step.quantity;
  const format = quantity?.unit === "g" ? mass : volume;
  // A step inherits the accent of the worst thing said about it.
  const worst = warnings.some((w) => w.severity === "danger")
    ? "danger"
    : warnings.length > 0
      ? "caution"
      : null;

  return (
    <li className="relative flex gap-3 border-b border-border/40 py-2 last:border-b-0">
      {worst && (
        <span
          aria-hidden="true"
          className={`absolute top-0 bottom-0 -left-3 w-0.5 ${
            worst === "danger" ? "bg-danger" : "bg-copper"
          }`}
        />
      )}
      <span className="mt-0.5 font-mono text-[10px] text-muted-foreground/50 tabular-nums">
        {String(step.index + 1).padStart(2, "0")}
      </span>
      <PixelStepIcon
        action={step.action}
        kind={step.glassware?.kind}
        size={18}
        className="mt-0.5 shrink-0 text-muted-foreground/70"
      />
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-xs text-foreground">
          {t((d) => d.prep.steps[step.action])}
          {step.stage !== undefined && (
            <span className="ml-2 font-mono text-[10px] text-violet">
              {t((d) => d.prep.stage)} {step.stage}
            </span>
          )}
        </p>
        {step.glassware && (
          <p className="font-mono text-[10px] text-muted-foreground/60">
            {glasswareName(step.glassware)}
            {step.glassware.class === "A" && ` · ${t((d) => d.prep.glassware.classA)}`}
          </p>
        )}
      </div>
      {quantity && (
        <div className="shrink-0 text-right">
          <p className="font-mono text-sm text-cyan tabular-nums">
            {quantity.approximate && (
              <span className="mr-1 text-[10px] text-muted-foreground/60">
                {t((d) => d.prep.recipe.approximately)}
              </span>
            )}
            {format(quantity.value)}
            <span className="ml-1 text-[10px] text-muted-foreground/60">{quantity.unit}</span>
          </p>
          {quantity.tolerance !== undefined && quantity.tolerance > 0 && (
            <p className="font-mono text-[10px] text-muted-foreground/50 tabular-nums">
              ± {format(quantity.tolerance)} {quantity.unit}
            </p>
          )}
        </div>
      )}
    </li>
  );
}

/* ------------------------------------------------------------ serial ladder */

function SerialLadder({ stages }: { stages: SerialStage[] }) {
  const { t } = useTranslation();

  return (
    <ol className="space-y-1">
      {stages.map((stage) => (
        <li
          key={stage.stage}
          className="flex items-center gap-2 border border-violet/25 bg-violet/5 px-2 py-1.5"
        >
          <span className="font-mono text-[10px] text-violet">
            {t((d) => d.prep.stage)} {stage.stage}
          </span>
          <span className="font-mono text-[11px] text-foreground/80 tabular-nums">
            {stage.fromMolarity.toPrecision(3)} → {stage.toMolarity.toPrecision(3)} mol/L
          </span>
          <span className="ml-auto font-mono text-[10px] text-muted-foreground/60 tabular-nums">
            {volume(stage.transferMl)} mL → {volume(stage.finalVolumeMl)} mL
          </span>
          <PixelGlasswareIcon
            kind={stage.flask.item.kind}
            size={14}
            className="shrink-0 text-muted-foreground/50"
          />
        </li>
      ))}
    </ol>
  );
}

/* --------------------------------------------------------------------- card */

/**
 * The recipe as something you can follow at the bench: numbered steps, the
 * glassware each one needs, the tolerance it carries, and a risk band down the
 * side of any step the engine flagged.
 */
export function RecipeCard({ result }: { result: PrepResult }) {
  const { t } = useTranslation();
  const glasswareName = useGlasswareName();

  const stepWarnings = (index: number) => result.warnings.filter((w) => w.stepIndex === index);
  const generalWarnings = result.warnings.filter((w) => w.stepIndex === undefined);

  return (
    <div className="space-y-4">
      {result.warnings.length > 0 && (
        <div className="space-y-1.5">
          {[...generalWarnings, ...result.warnings.filter((w) => w.stepIndex !== undefined)].map(
            (warning, index) => (
              <WarningBanner key={`${warning.code}-${index}`} warning={warning} />
            ),
          )}
        </div>
      )}

      {result.serial && (
        <section className="space-y-1.5">
          <p className="font-mono text-[10px] tracking-wider text-muted-foreground/60 uppercase">
            {t((d) => d.prep.recipe.routes["serial-dilution"])}
          </p>
          <SerialLadder stages={result.serial.stages} />
        </section>
      )}

      <section className="space-y-1.5">
        <p className="font-mono text-[10px] tracking-wider text-muted-foreground/60 uppercase">
          {t((d) => d.prep.recipe.procedure)}
        </p>
        <ol className="pl-3">
          {result.steps.map((step) => (
            <StepRow
              key={step.index}
              step={step}
              warnings={stepWarnings(step.index)}
              glasswareName={glasswareName}
            />
          ))}
        </ol>
      </section>

      <section className="space-y-1.5">
        <p className="font-mono text-[10px] tracking-wider text-muted-foreground/60 uppercase">
          {t((d) => d.prep.recipe.budgetTitle)}
        </p>
        <ul className="space-y-1">
          {result.uncertainty.sources.map((source) => {
            // Quadrature: each source's share of the variance, not of the sum.
            const share =
              result.uncertainty.combinedRelative > 0
                ? (source.relative / result.uncertainty.combinedRelative) ** 2
                : 0;
            return (
              <li key={source.label} className="flex items-center gap-2">
                <span className="w-40 shrink-0 truncate font-mono text-[10px] text-muted-foreground/70">
                  {source.label}
                </span>
                <span
                  aria-hidden="true"
                  className="h-1.5 bg-cyan/60"
                  style={{ width: `${Math.max(2, share * 100)}%` }}
                />
                <span className="ml-auto font-mono text-[10px] text-muted-foreground/60 tabular-nums">
                  {formatRelative(source.relative)}
                </span>
              </li>
            );
          })}
        </ul>
        {result.uncertainty.dominantSource && (
          <p className="font-mono text-[10px] text-muted-foreground/50">
            {t((d) => d.prep.recipe.dominatedBy)}: {result.uncertainty.dominantSource.label} ·{" "}
            {formatWithUncertainty(
              result.uncertainty.value,
              result.uncertainty.combinedAbsolute,
              "mol/L",
            )}
          </p>
        )}
      </section>

      {result.assumptions.length > 0 && (
        <section className="space-y-1">
          <p className="font-mono text-[10px] tracking-wider text-muted-foreground/60 uppercase">
            {t((d) => d.prep.recipe.assumptionsTitle)}
          </p>
          <ul className="space-y-0.5">
            {result.assumptions.map((assumption, index) => (
              <li key={`${assumption.code}-${index}`} className="text-[11px] text-muted-foreground">
                · {t((d) => d.prep.assumptions[assumption.code])}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
