/**
 * The experiment spine (M-04).
 *
 * Every other module here is a calculator: you hand it numbers, it hands back an
 * answer, and the answer evaporates when you navigate away. That is fine for a
 * molar mass and useless for what a bench actually produces — a run, with an
 * objective declared before the first weighing and a trail behind it.
 *
 * An experiment is that trail. It carries an append-only event log, a stage that
 * only moves forward, and references out to artefacts the other modules already
 * own: notes (R-01) and sealed records (R-03). References, not copies — a note
 * edited later still reads correctly from the run, and a sealed record stays
 * frozen because sealing froze it, not because this module hid it.
 *
 * Everything here is pure except the store at the bottom. `now` is a parameter
 * rather than a `Date.now()` call so the log can be replayed and tested.
 */

import { makeStore } from "./stores";

/** Forward-only. `sealed` is terminal: a run with a seal behind it is history. */
export const EXPERIMENT_STAGES = ["planned", "prep", "running", "review", "sealed"] as const;

export type ExperimentStage = (typeof EXPERIMENT_STAGES)[number];

export type EventKind =
  "stage" | "observation" | "reagent" | "calculation" | "timer" | "note" | "seal";

export type ExperimentEvent = {
  id: string;
  at: number;
  kind: EventKind;
  summary: string;
  /** Operator text or a rendered figure. Displayed verbatim, never parsed. */
  detail?: string;
  /** The artefact this points at: a note id, a record hash, a timer id. */
  ref?: string;
};

export type Experiment = {
  id: string;
  code: string;
  title: string;
  objective: string;
  reagents: string[];
  stage: ExperimentStage;
  createdAt: number;
  /** Set when the run first reaches `running`, so elapsed time is real time. */
  startedAt: number | null;
  closedAt: number | null;
  noteIds: string[];
  recordHashes: string[];
  events: ExperimentEvent[];
};

/* ------------------------------------------------------------------- stages */

export function stageIndex(stage: ExperimentStage): number {
  return EXPERIMENT_STAGES.indexOf(stage);
}

export function nextStage(stage: ExperimentStage): ExperimentStage | null {
  return EXPERIMENT_STAGES[stageIndex(stage) + 1] ?? null;
}

/** 0 at `planned`, 1 at `sealed`. Drives the stage rail's fill. */
export function stageProgress(stage: ExperimentStage): number {
  return stageIndex(stage) / (EXPERIMENT_STAGES.length - 1);
}

export function isClosed(experiment: Experiment): boolean {
  return experiment.stage === "sealed";
}

/**
 * Wall-clock the run has been open, in seconds. Counts from the moment it first
 * reached `running` — a draft that sat in `planned` for a week did not run for a
 * week — and stops at `closedAt` once sealed.
 */
export function elapsedSeconds(experiment: Experiment, now: number): number {
  if (experiment.startedAt === null) return 0;
  const end = experiment.closedAt ?? now;
  return Math.max(0, Math.floor((end - experiment.startedAt) / 1000));
}

/* ------------------------------------------------------------------- events */

let eventCounter = 0;

/**
 * Ids are `at` plus a per-session counter. Two events logged inside the same
 * millisecond — a stage change that also files a note — would otherwise collide
 * and React would drop one of them from the timeline.
 */
function eventId(at: number): string {
  eventCounter += 1;
  return `e-${at}-${eventCounter}`;
}

export type NewEvent = {
  kind: EventKind;
  summary: string;
  detail?: string;
  ref?: string;
};

/** Appends one event. Newest last: the log reads top-down like a bench sheet. */
export function withEvent(experiment: Experiment, event: NewEvent, now: number): Experiment {
  return {
    ...experiment,
    events: [
      ...experiment.events,
      {
        id: eventId(now),
        at: now,
        kind: event.kind,
        summary: event.summary,
        ...(event.detail ? { detail: event.detail } : {}),
        ...(event.ref ? { ref: event.ref } : {}),
      },
    ],
  };
}

/**
 * Moves the run one stage on and logs the move. Refuses at `sealed` rather than
 * clamping silently, so a caller that keeps advancing gets the same experiment
 * back and the log does not fill with no-op entries.
 */
export function advanceStage(experiment: Experiment, now: number): Experiment {
  const next = nextStage(experiment.stage);
  if (next === null) return experiment;

  const moved: Experiment = {
    ...experiment,
    stage: next,
    startedAt: next === "running" && experiment.startedAt === null ? now : experiment.startedAt,
    closedAt: next === "sealed" ? now : experiment.closedAt,
  };

  return withEvent(moved, { kind: "stage", summary: next }, now);
}

/* -------------------------------------------------------------------- store */

export type ExperimentState = {
  list: Experiment[];
  activeId: string | null;
};

const seedCreatedAt = Date.now() - 1000 * 60 * 42;

/**
 * One seeded run, for the same reason the notes and timers stores seed: an
 * empty deck teaches nobody what the module is for. It starts at `prep` with a
 * short log so the timeline has something to render.
 */
const experimentsInitial: ExperimentState = {
  list: [
    {
      id: "exp-024",
      code: "EXP-024",
      title: "Neutralization of acetic acid with NaOH",
      objective: "Titrate 25.0 mL of CH₃COOH against standardized NaOH to endpoint pH 8.2.",
      reagents: ["CH₃COOH", "NaOH", "H₂O"],
      stage: "prep",
      createdAt: seedCreatedAt,
      startedAt: null,
      closedAt: null,
      noteIds: ["seed-exp024"],
      recordHashes: [],
      events: [
        { id: "e-seed-1", at: seedCreatedAt, kind: "stage", summary: "planned" },
        {
          id: "e-seed-2",
          at: seedCreatedAt + 1000 * 60 * 6,
          kind: "note",
          summary: "EXP-024 · Neutralization draft",
          ref: "seed-exp024",
        },
        {
          id: "e-seed-3",
          at: seedCreatedAt + 1000 * 60 * 11,
          kind: "stage",
          summary: "prep",
        },
      ],
    },
  ],
  activeId: "exp-024",
};

const store = makeStore<ExperimentState>("molaris.experiments.v1", experimentsInitial);

export function useExperiments() {
  return store.use();
}

export function listExperiments(): Experiment[] {
  return store.get().list;
}

export function getExperiment(id: string): Experiment | undefined {
  return store.get().list.find((e) => e.id === id);
}

export function getActiveExperiment(): Experiment | undefined {
  const { list, activeId } = store.get();
  return list.find((e) => e.id === activeId);
}

export function setActiveExperiment(id: string | null) {
  store.set((s) => ({ ...s, activeId: id }));
}

/** Applies `fn` to one run and writes the result. Unknown id is a no-op. */
function mutate(id: string, fn: (experiment: Experiment) => Experiment) {
  store.set((s) => ({
    ...s,
    list: s.list.map((e) => (e.id === id ? fn(e) : e)),
  }));
}

export function createExperiment(draft: {
  code: string;
  title: string;
  objective?: string;
  reagents?: string[];
}): Experiment {
  const now = Date.now();
  const experiment: Experiment = {
    id: `x-${now}`,
    code: draft.code.trim() || "EXP-000",
    title: draft.title.trim() || "Untitled run",
    objective: draft.objective?.trim() ?? "",
    reagents: draft.reagents ?? [],
    stage: "planned",
    createdAt: now,
    startedAt: null,
    closedAt: null,
    noteIds: [],
    recordHashes: [],
    events: [],
  };
  const seeded = withEvent(experiment, { kind: "stage", summary: "planned" }, now);
  // New run becomes the active one — you made it because you are about to run it.
  store.set((s) => ({ list: [seeded, ...s.list], activeId: seeded.id }));
  return seeded;
}

export function updateExperiment(
  id: string,
  patch: Partial<Pick<Experiment, "code" | "title" | "objective" | "reagents">>,
) {
  mutate(id, (e) => ({ ...e, ...patch }));
}

export function logExperimentEvent(id: string, event: NewEvent, now = Date.now()) {
  mutate(id, (e) => withEvent(e, event, now));
}

export function advanceExperiment(id: string, now = Date.now()) {
  mutate(id, (e) => advanceStage(e, now));
}

/** Links a note and logs it. Linking the same note twice logs nothing. */
export function linkNoteToExperiment(id: string, noteId: string, title: string) {
  mutate(id, (e) => {
    if (e.noteIds.includes(noteId)) return e;
    const now = Date.now();
    return withEvent(
      { ...e, noteIds: [...e.noteIds, noteId] },
      { kind: "note", summary: title, ref: noteId },
      now,
    );
  });
}

export function unlinkNoteFromExperiment(id: string, noteId: string) {
  mutate(id, (e) => ({ ...e, noteIds: e.noteIds.filter((n) => n !== noteId) }));
}

/** Attaches a sealed record. The hash is the reference — that is the whole point. */
export function attachRecordToExperiment(id: string, hash: string, title: string) {
  mutate(id, (e) => {
    if (e.recordHashes.includes(hash)) return e;
    const now = Date.now();
    return withEvent(
      { ...e, recordHashes: [...e.recordHashes, hash] },
      { kind: "seal", summary: title, detail: hash, ref: hash },
      now,
    );
  });
}

export function removeExperiment(id: string) {
  store.set((s) => {
    const list = s.list.filter((e) => e.id !== id);
    return { list, activeId: s.activeId === id ? (list[0]?.id ?? null) : s.activeId };
  });
}
