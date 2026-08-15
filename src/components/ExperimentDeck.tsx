import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Beaker,
  ClipboardList,
  Clock,
  FileText,
  FlaskConical,
  Lock,
  Plus,
  ShieldCheck,
  Sigma,
  Timer as TimerIcon,
  Trash2,
  X,
} from "lucide-react";
import { ArcanePanel, ModuleBadge } from "@/components/ArcanePanel";
import { EmptyState } from "@/components/EmptyState";
import { PixelButton } from "@/components/PixelButton";
import { StatusLamp } from "@/components/StatusLamp";
import { useTranslation, type Dictionary } from "@/lib/i18n";
import { useNotes } from "@/lib/stores";
import { useRecords } from "@/lib/bench-record";
import {
  EXPERIMENT_STAGES,
  advanceExperiment,
  createExperiment,
  elapsedSeconds,
  isClosed,
  logExperimentEvent,
  nextStage,
  removeExperiment,
  setActiveExperiment,
  stageIndex,
  unlinkNoteFromExperiment,
  updateExperiment,
  useExperiments,
  type EventKind,
  type Experiment,
  type ExperimentStage,
} from "@/lib/experiment";

const KIND_ICONS: Record<EventKind, typeof FileText> = {
  stage: ArrowRight,
  observation: ClipboardList,
  reagent: Beaker,
  calculation: Sigma,
  timer: TimerIcon,
  note: FileText,
  seal: ShieldCheck,
};

const KIND_TONES: Record<EventKind, string> = {
  stage: "text-cyan",
  observation: "text-muted-foreground",
  reagent: "text-copper",
  calculation: "text-cyan",
  timer: "text-violet",
  note: "text-copper-light",
  seal: "text-positive",
};

function stageLabel(d: Dictionary, stage: ExperimentStage): string {
  return d.experiment.stages[stage];
}

function clock(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

export function ExperimentDeck() {
  const { t } = useTranslation();
  const [{ list, activeId }] = useExperiments();

  const active = useMemo(
    () => list.find((e) => e.id === activeId) ?? list[0] ?? null,
    [list, activeId],
  );

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
      <div className="space-y-4">
        {active ? (
          <ActiveRun experiment={active} />
        ) : (
          <ArcanePanel
            title={t((d) => d.experiment.activeRun)}
            hint={t((d) => d.common.none)}
            variant="instrument"
            serial="EX-001"
          >
            <EmptyState icon={FlaskConical} className="min-h-[240px]">
              {t((d) => d.experiment.noRunsBody)}
            </EmptyState>
          </ArcanePanel>
        )}
      </div>

      <RunList list={list} activeId={active?.id ?? null} />
    </div>
  );
}

/* ------------------------------------------------------------------ run list */

function RunList({ list, activeId }: { list: Experiment[]; activeId: string | null }) {
  const { t } = useTranslation();

  return (
    <ArcanePanel
      title={t((d) => d.experiment.runs)}
      hint={t((d) => d.experiment.runsHint(list.length))}
      variant="ledger"
      serial="EX-004"
      className="self-start"
    >
      <div className="mb-2">
        <PixelButton
          variant="copper"
          size="sm"
          className="w-full"
          onClick={() =>
            createExperiment({
              code: `EXP-${String(list.length + 1).padStart(3, "0")}`,
              title: "",
            })
          }
        >
          <Plus className="h-3.5 w-3.5" /> {t((d) => d.experiment.newRun)}
        </PixelButton>
      </div>

      {list.length === 0 ? (
        <p className="border border-dashed border-border px-3 py-6 text-center text-xs text-muted-foreground">
          {t((d) => d.experiment.noRuns)}
        </p>
      ) : (
        <ul className="space-y-0.5">
          {list.map((run) => {
            const selected = run.id === activeId;
            return (
              <li key={run.id}>
                <button
                  type="button"
                  onClick={() => setActiveExperiment(run.id)}
                  className={`w-full border px-3 py-2 text-left transition-colors duration-150 ${
                    selected
                      ? "border-l-2 border-l-copper border-y border-r-border bg-panel-elevated"
                      : "border-transparent hover:border-border hover:bg-panel-elevated/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-2xs tracking-[0.16em] text-copper">
                      {run.code}
                    </span>
                    <StatusLamp color={isClosed(run) ? "green" : "cyan"} size={3} />
                  </div>
                  <div className="mt-1 truncate text-xs text-foreground">
                    {run.title || t((d) => d.labNotes.untitled)}
                  </div>
                  <div className="mt-1 font-mono text-2xs text-muted-foreground-dim">
                    {t((d) => stageLabel(d, run.stage))}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </ArcanePanel>
  );
}

/* ---------------------------------------------------------------- active run */

function ActiveRun({ experiment }: { experiment: Experiment }) {
  const { t } = useTranslation();
  const closed = isClosed(experiment);
  const next = nextStage(experiment.stage);

  return (
    <>
      <ArcanePanel
        title={t((d) => d.experiment.activeRun)}
        hint={experiment.code}
        variant="instrument"
        serial="EX-001"
        actions={
          next && !closed ? (
            <PixelButton
              variant="accent"
              size="sm"
              onClick={() => advanceExperiment(experiment.id)}
            >
              {t((d) => d.experiment.advanceTo(stageLabel(d, next)))}
              <ArrowRight className="h-3.5 w-3.5" />
            </PixelButton>
          ) : (
            <span className="inline-flex items-center gap-1.5 font-mono text-2xs tracking-[0.16em] text-positive">
              <Lock className="h-3 w-3" /> {t((d) => d.experiment.stages.sealed)}
            </span>
          )
        }
      >
        <Identity experiment={experiment} />
        <StageRail stage={experiment.stage} />
        <RunClock experiment={experiment} />
        {closed && (
          <p className="mt-3 border border-positive/30 bg-positive/5 px-3 py-2 text-2xs text-positive">
            {t((d) => d.experiment.sealedNotice)}
          </p>
        )}
      </ArcanePanel>

      <Reagents experiment={experiment} />
      <Timeline experiment={experiment} />
      <Artefacts experiment={experiment} />
    </>
  );
}

/**
 * Code, title and objective, edited in place. Debounced by 250ms the same way
 * the note editor is — a keystroke per localStorage write would be one write per
 * character, and the run list re-renders off the same store.
 */
function Identity({ experiment }: { experiment: Experiment }) {
  const { t } = useTranslation();
  const closed = isClosed(experiment);
  const [code, setCode] = useState(experiment.code);
  const [title, setTitle] = useState(experiment.title);
  const [objective, setObjective] = useState(experiment.objective);

  useEffect(() => {
    setCode(experiment.code);
    setTitle(experiment.title);
    setObjective(experiment.objective);
  }, [experiment.id, experiment.code, experiment.title, experiment.objective]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      if (
        code !== experiment.code ||
        title !== experiment.title ||
        objective !== experiment.objective
      ) {
        updateExperiment(experiment.id, { code, title, objective });
      }
    }, 250);
    return () => window.clearTimeout(id);
  }, [
    code,
    title,
    objective,
    experiment.id,
    experiment.code,
    experiment.title,
    experiment.objective,
  ]);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          disabled={closed}
          placeholder={t((d) => d.experiment.codePlaceholder)}
          aria-label={t((d) => d.experiment.codePlaceholder)}
          className="density-control w-28 border border-border bg-panel-inner px-3 font-mono text-2xs tracking-[0.16em] text-copper focus:border-cyan disabled:opacity-60"
        />
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={closed}
          placeholder={t((d) => d.experiment.titlePlaceholder)}
          aria-label={t((d) => d.experiment.titlePlaceholder)}
          className="density-control min-w-0 flex-1 border border-border bg-panel-inner px-3 text-xs text-foreground focus:border-cyan disabled:opacity-60"
        />
      </div>

      <div className="border border-border bg-panel-inner">
        <div className="flex items-center gap-2 border-b border-border px-3 py-1">
          <span className="inline-block h-1 w-1 bg-copper" />
          <span className="font-mono text-2xs tracking-[0.18em] text-muted-foreground-dim">
            {t((d) => d.experiment.objective)}
          </span>
        </div>
        <textarea
          value={objective}
          onChange={(e) => setObjective(e.target.value)}
          disabled={closed}
          placeholder={t((d) => d.experiment.objectivePlaceholder)}
          aria-label={t((d) => d.experiment.objective)}
          className="min-h-[60px] w-full bg-transparent px-3 py-2 text-xs leading-relaxed text-foreground placeholder:text-muted-foreground-dim disabled:opacity-60"
        />
      </div>
    </div>
  );
}

function StageRail({ stage }: { stage: ExperimentStage }) {
  const { t } = useTranslation();
  const current = stageIndex(stage);

  return (
    <div className="mt-3">
      <div className="mb-1.5 font-mono text-2xs tracking-[0.18em] text-muted-foreground-dim">
        {t((d) => d.experiment.stageRail)}
      </div>
      <ol className="flex items-stretch gap-1">
        {EXPERIMENT_STAGES.map((s, i) => {
          const done = i < current;
          const here = i === current;
          return (
            <li key={s} className="min-w-0 flex-1">
              <div
                className={`h-1 ${done ? "bg-cyan/50" : here ? "bg-cyan" : "bg-border"}`}
                aria-hidden="true"
              />
              <div
                className={`mt-1 truncate font-mono text-2xs tracking-[0.14em] ${
                  here ? "text-cyan" : done ? "text-muted-foreground" : "text-muted-foreground-dim"
                }`}
              >
                {t((d) => stageLabel(d, s))}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Ticks once a second while the run is open; frozen runs render a static time. */
function RunClock({ experiment }: { experiment: Experiment }) {
  const { t } = useTranslation();
  const [now, setNow] = useState(() => Date.now());
  const live = experiment.startedAt !== null && experiment.closedAt === null;

  useEffect(() => {
    if (!live) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [live]);

  const seconds = elapsedSeconds(experiment, now);

  return (
    <div className="mt-3 flex items-center gap-2 border-t border-border pt-2">
      <Clock className="h-3 w-3 text-muted-foreground-dim" />
      <span className="font-mono text-2xs tracking-[0.18em] text-muted-foreground-dim">
        {t((d) => d.experiment.elapsed)}
      </span>
      <span className={`font-mono text-xs ${live ? "text-cyan" : "text-muted-foreground"}`}>
        {experiment.startedAt === null ? t((d) => d.experiment.notStarted) : clock(seconds)}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ reagents */

function Reagents({ experiment }: { experiment: Experiment }) {
  const { t } = useTranslation();
  const closed = isClosed(experiment);
  const [draft, setDraft] = useState("");

  const add = () => {
    const name = draft.trim();
    if (!name || experiment.reagents.includes(name)) return;
    updateExperiment(experiment.id, { reagents: [...experiment.reagents, name] });
    logExperimentEvent(experiment.id, { kind: "reagent", summary: name });
    setDraft("");
  };

  return (
    <ArcanePanel
      title={t((d) => d.experiment.reagents)}
      hint={String(experiment.reagents.length)}
      variant="cartridge"
      serial="EX-002"
    >
      {experiment.reagents.length === 0 ? (
        <p className="text-xs text-muted-foreground">{t((d) => d.experiment.noReagents)}</p>
      ) : (
        <ul className="flex flex-wrap gap-1.5">
          {experiment.reagents.map((name) => (
            <li
              key={name}
              className="inline-flex items-center gap-1.5 border border-border bg-panel-inner px-2 py-1 font-mono text-2xs text-foreground"
            >
              <Beaker className="h-3 w-3 text-copper" />
              {name}
              {!closed && (
                <button
                  type="button"
                  aria-label={t((d) => d.experiment.removeReagent(name))}
                  onClick={() =>
                    updateExperiment(experiment.id, {
                      reagents: experiment.reagents.filter((r) => r !== name),
                    })
                  }
                  className="text-muted-foreground-dim transition-colors hover:text-danger"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {!closed && (
        <div className="mt-2 flex gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
            placeholder={t((d) => d.experiment.reagentPlaceholder)}
            aria-label={t((d) => d.experiment.reagentPlaceholder)}
            className="density-control min-w-0 flex-1 border border-border bg-panel-inner px-3 font-mono text-2xs text-foreground placeholder:text-muted-foreground-dim focus:border-cyan"
          />
          <PixelButton size="sm" onClick={add} disabled={!draft.trim()}>
            <Plus className="h-3.5 w-3.5" /> {t((d) => d.common.add)}
          </PixelButton>
        </div>
      )}
    </ArcanePanel>
  );
}

/* ------------------------------------------------------------------ timeline */

function Timeline({ experiment }: { experiment: Experiment }) {
  const { t } = useTranslation();
  const closed = isClosed(experiment);
  const [draft, setDraft] = useState("");
  const logRef = useRef<HTMLOListElement>(null);

  const log = () => {
    const summary = draft.trim();
    if (!summary) return;
    logExperimentEvent(experiment.id, { kind: "observation", summary });
    setDraft("");
  };

  // scrollTop on the list itself, not scrollIntoView on a sentinel inside it.
  // scrollIntoView walks every scrollable ancestor, so on mount it also scrolled
  // <main> far enough to slide the page header up under the top bar.
  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [experiment.events.length]);

  return (
    <ArcanePanel
      title={t((d) => d.experiment.timeline)}
      hint={t((d) => d.experiment.timelineHint(experiment.events.length))}
      variant="terminal"
      serial="EX-003"
    >
      {experiment.events.length === 0 ? (
        <p className="text-xs text-muted-foreground">{t((d) => d.experiment.noEvents)}</p>
      ) : (
        <ol ref={logRef} className="max-h-[320px] space-y-0.5 overflow-y-auto">
          {experiment.events.map((event) => {
            const Icon = KIND_ICONS[event.kind];
            const summary =
              event.kind === "stage"
                ? t((d) => stageLabel(d, event.summary as ExperimentStage))
                : event.summary;
            return (
              <li
                key={event.id}
                className="grid grid-cols-[64px_20px_1fr] items-start gap-2 border-b border-border/40 py-1.5 last:border-0"
              >
                <span className="font-mono text-2xs text-muted-foreground-dim">
                  {new Date(event.at).toLocaleTimeString()}
                </span>
                <Icon className={`mt-0.5 h-3 w-3 ${KIND_TONES[event.kind]}`} aria-hidden="true" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-mono text-2xs tracking-[0.14em] text-muted-foreground-dim">
                      {t((d) => d.experiment.kinds[event.kind])}
                    </span>
                    <span className="text-xs text-foreground">{summary}</span>
                  </div>
                  {event.detail && (
                    <p className="mt-0.5 break-all font-mono text-2xs text-muted-foreground-dim">
                      {event.detail}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {!closed && (
        <div className="mt-2 flex gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                log();
              }
            }}
            placeholder={t((d) => d.experiment.observationPlaceholder)}
            aria-label={t((d) => d.experiment.observationPlaceholder)}
            className="density-control min-w-0 flex-1 border border-border bg-panel-inner px-3 text-xs text-foreground placeholder:text-muted-foreground-dim focus:border-cyan"
          />
          <PixelButton variant="copper" size="sm" onClick={log} disabled={!draft.trim()}>
            {t((d) => d.experiment.logIt)}
          </PixelButton>
        </div>
      )}
    </ArcanePanel>
  );
}

/* ----------------------------------------------------------------- artefacts */

function Artefacts({ experiment }: { experiment: Experiment }) {
  const { t } = useTranslation();
  const [{ list: notes }] = useNotes();
  const [{ list: records }] = useRecords();

  const linkedNotes = experiment.noteIds.map((id) => ({
    id,
    note: notes.find((n) => n.id === id) ?? null,
  }));
  const linkedRecords = experiment.recordHashes.map((hash) => ({
    hash,
    record: records.find((r) => r.hash === hash) ?? null,
  }));

  const empty = linkedNotes.length === 0 && linkedRecords.length === 0;

  return (
    <ArcanePanel
      title={t((d) => d.experiment.artefacts)}
      hint={String(linkedNotes.length + linkedRecords.length)}
      variant="specimen"
      serial="EX-005"
    >
      {empty ? (
        <p className="text-xs text-muted-foreground">{t((d) => d.experiment.noArtefacts)}</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {linkedNotes.length > 0 && (
            <div>
              <div className="mb-1.5 font-mono text-2xs tracking-[0.18em] text-muted-foreground-dim">
                {t((d) => d.experiment.linkedNotes)}
              </div>
              <ul className="space-y-1">
                {linkedNotes.map(({ id, note }) => (
                  <li
                    key={id}
                    className="flex items-center justify-between gap-2 border border-border bg-panel-inner px-2 py-1.5"
                  >
                    {note ? (
                      <Link
                        to="/lab-notes"
                        search={{ note: id }}
                        className="min-w-0 flex-1 truncate text-xs text-foreground hover:text-cyan"
                      >
                        {note.title || t((d) => d.labNotes.untitled)}
                      </Link>
                    ) : (
                      <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground-dim">
                        {t((d) => d.experiment.missingNote)}
                      </span>
                    )}
                    <button
                      type="button"
                      aria-label={t((d) => d.experiment.unlink)}
                      onClick={() => unlinkNoteFromExperiment(experiment.id, id)}
                      className="shrink-0 text-muted-foreground-dim transition-colors hover:text-danger"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {linkedRecords.length > 0 && (
            <div>
              <div className="mb-1.5 font-mono text-2xs tracking-[0.18em] text-muted-foreground-dim">
                {t((d) => d.experiment.linkedRecords)}
              </div>
              <ul className="space-y-1">
                {linkedRecords.map(({ hash, record }) => (
                  <li key={hash} className="border border-border bg-panel-inner px-2 py-1.5">
                    <div className="flex items-center gap-1.5">
                      <ShieldCheck className="h-3 w-3 shrink-0 text-positive" />
                      <Link
                        to="/records"
                        className="min-w-0 flex-1 truncate text-xs text-foreground hover:text-cyan"
                      >
                        {record?.payload.title ?? t((d) => d.experiment.openRecord)}
                      </Link>
                    </div>
                    <div className="mt-0.5 truncate font-mono text-2xs text-muted-foreground-dim">
                      {hash.slice(0, 24)}…
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="mt-3 flex justify-end border-t border-border pt-2">
        <PixelButton
          variant="danger"
          size="sm"
          onClick={() => {
            if (window.confirm(t((d) => d.experiment.deleteConfirm(experiment.code)))) {
              removeExperiment(experiment.id);
            }
          }}
          aria-label={t((d) => d.experiment.deleteAriaLabel)}
        >
          <Trash2 className="h-3.5 w-3.5" /> {t((d) => d.common.delete)}
        </PixelButton>
      </div>
    </ArcanePanel>
  );
}
