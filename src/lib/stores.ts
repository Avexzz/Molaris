// Local, versioned stores backed by localStorage. Each store exposes a
// React hook + imperative helpers so multiple screens stay in sync without
// prop drilling. Everything stays on this device.

import { useEffect, useState } from "react";

const isBrowser = typeof window !== "undefined";

export function makeStore<T>(key: string, initial: T) {
  const listeners = new Set<(v: T) => void>();
  let state: T | null = null;

  function read(): T {
    if (!isBrowser) return initial;
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return initial;
      return { ...(initial as object), ...JSON.parse(raw) } as T;
    } catch {
      return initial;
    }
  }

  function ensure(): T {
    if (state === null) state = read();
    return state;
  }

  function write(v: T) {
    state = v;
    try {
      window.localStorage.setItem(key, JSON.stringify(v));
    } catch {
      /* noop */
    }
    listeners.forEach((l) => l(v));
  }

  function get(): T {
    return ensure();
  }

  function set(updater: T | ((prev: T) => T)) {
    const prev = ensure();
    const next = typeof updater === "function" ? (updater as (p: T) => T)(prev) : updater;
    write(next);
  }

  function use(): [T, (updater: T | ((prev: T) => T)) => void] {
    const [value, setValue] = useState<T>(() => (isBrowser ? ensure() : initial));
    useEffect(() => {
      setValue(ensure());
      const l = (v: T) => setValue(v);
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    }, []);
    return [value, set];
  }

  return { get, set, use };
}

// --- Timers -----------------------------------------------------------------

export type TimerEntry = {
  id: string;
  label: string;
  elapsed: number; // seconds accumulated while paused
  startedAt: number | null; // epoch ms if running
};

const timersInitial: { list: TimerEntry[] } = {
  list: [
    { id: "seed-reflux", label: "Reflux", elapsed: 724, startedAt: null },
    { id: "seed-cooling", label: "Cooling", elapsed: 227, startedAt: null },
  ],
};

const timersStore = makeStore<{ list: TimerEntry[] }>("molaris.timers.v1", timersInitial);

export function useTimers() {
  return timersStore.use();
}

export function currentSeconds(t: TimerEntry, now: number): number {
  if (t.startedAt === null) return t.elapsed;
  return t.elapsed + Math.max(0, Math.floor((now - t.startedAt) / 1000));
}

export function addTimer(label?: string) {
  timersStore.set((s) => ({
    list: [
      ...s.list,
      {
        id: `t-${Date.now()}`,
        label: label ?? `Timer ${s.list.length + 1}`,
        elapsed: 0,
        startedAt: null,
      },
    ],
  }));
}

export function toggleTimer(id: string) {
  const now = Date.now();
  timersStore.set((s) => ({
    list: s.list.map((t) => {
      if (t.id !== id) return t;
      if (t.startedAt === null) return { ...t, startedAt: now };
      return {
        ...t,
        elapsed: currentSeconds(t, now),
        startedAt: null,
      };
    }),
  }));
}

export function resetTimer(id: string) {
  timersStore.set((s) => ({
    list: s.list.map((t) => (t.id === id ? { ...t, elapsed: 0, startedAt: null } : t)),
  }));
}

export function renameTimer(id: string, label: string) {
  timersStore.set((s) => ({
    list: s.list.map((t) => (t.id === id ? { ...t, label } : t)),
  }));
}

export function removeTimer(id: string) {
  timersStore.set((s) => ({ list: s.list.filter((t) => t.id !== id) }));
}

// --- Notes ------------------------------------------------------------------

export type Note = {
  id: string;
  title: string;
  body: string;
  tag: string;
  updatedAt: number;
};

const notesInitial: { list: Note[] } = {
  list: [
    {
      id: "seed-exp024",
      title: "EXP-024 · Neutralization draft",
      body: "# EXP-024\n\nTitration of acetic acid with NaOH.\nTarget endpoint pH 8.2.\n\n- Reagents: CH3COOH, NaOH, H2O\n- Notes: bench draft, unsaved.",
      tag: "titration",
      updatedAt: Date.now() - 1000 * 60 * 15,
    },
    {
      id: "seed-reflux",
      title: "Reflux setup checklist",
      body: "# Reflux\n\n1. Assemble condenser\n2. Check joints\n3. Start cooling water",
      tag: "procedure",
      updatedAt: Date.now() - 1000 * 60 * 60 * 24,
    },
    {
      id: "seed-aliquot",
      title: "Aliquot preparation notes",
      body: "# Aliquot\n\nLabel every vial. Record volumes and timestamps.",
      tag: "prep",
      updatedAt: Date.now() - 1000 * 60 * 60 * 24 * 3,
    },
  ],
};

const notesStore = makeStore<{ list: Note[] }>("molaris.notes.v1", notesInitial);

export function useNotes() {
  return notesStore.use();
}

export function addNote(): Note {
  const note: Note = {
    id: `n-${Date.now()}`,
    title: "Untitled note",
    body: "",
    tag: "note",
    updatedAt: Date.now(),
  };
  notesStore.set((s) => ({ list: [note, ...s.list] }));
  return note;
}

export function updateNote(id: string, patch: Partial<Omit<Note, "id">>) {
  notesStore.set((s) => ({
    list: s.list.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: Date.now() } : n)),
  }));
}

export function removeNote(id: string) {
  notesStore.set((s) => ({ list: s.list.filter((n) => n.id !== id) }));
}

// --- Current experiment -----------------------------------------------------

export type Experiment = {
  code: string;
  title: string;
  summary: string;
  reagents: string[];
  status: "draft" | "archived";
  linkedNoteId: string | null;
};

const experimentInitial: Experiment = {
  code: "EXP-024",
  title: "Neutralization of acetic acid with NaOH",
  summary:
    "Titration draft. Target endpoint pH 8.2. Bench notes and reagent list are stored locally.",
  reagents: ["CH₃COOH", "NaOH", "H₂O"],
  status: "draft",
  linkedNoteId: "seed-exp024",
};

const experimentStore = makeStore<Experiment>("molaris.experiment.v1", experimentInitial);

export function useExperiment() {
  return experimentStore.use();
}

export function archiveExperiment() {
  experimentStore.set((e) => ({ ...e, status: "archived" }));
}
