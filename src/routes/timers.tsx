import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Play, Pause, RotateCcw, Plus, Trash2, Pencil, Check } from "lucide-react";
import { ArcanePanel, PageHeader } from "@/components/ArcanePanel";
import { StatusLamp } from "@/components/StatusLamp";
import { PixelButton } from "@/components/PixelButton";
import { useTranslation } from "@/lib/i18n";
import {
  addTimer,
  currentSeconds,
  removeTimer,
  renameTimer,
  resetTimer,
  toggleTimer,
  useTimers,
  type TimerEntry,
} from "@/lib/stores";

export const Route = createFileRoute("/timers")({
  head: () => ({
    meta: [
      { title: "Timers — Molaris" },
      { name: "description", content: "Reaction timers with start, pause and reset controls." },
    ],
  }),
  component: TimersPage,
});

function TimersPage() {
  const { t } = useTranslation();
  const [{ list }] = useTimers();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const i = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(i);
  }, []);

  return (
    <>
      <PageHeader
        title={t((d) => d.timers.pageTitle)}
        description={t((d) => d.timers.pageDescription)}
        actions={
          <PixelButton variant="copper" onClick={() => addTimer()}>
            <Plus className="h-3.5 w-3.5" /> {t((d) => d.timers.newTimer)}
          </PixelButton>
        }
      />

      {list.length === 0 && (
        <ArcanePanel title={t((d) => d.timers.pageTitle)} hint={t((d) => d.timers.none)}>
          <div className="grid min-h-[200px] place-items-center border border-dashed border-border bg-panel-inner/50 text-center">
            <p className="text-xs text-muted-foreground">
              {t((d) => d.timers.noneBodyPrefix)} <em>{t((d) => d.timers.newTimer)}</em>{" "}
              {t((d) => d.timers.noneBodySuffix)}
            </p>
          </div>
        </ArcanePanel>
      )}

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {list.map((timerItem) => (
          <TimerCard key={timerItem.id} timerItem={timerItem} now={now} />
        ))}
      </div>
    </>
  );
}

function TimerCard({ timerItem, now }: { timerItem: TimerEntry; now: number }) {
  const { t } = useTranslation();
  const running = timerItem.startedAt !== null;
  const seconds = currentSeconds(timerItem, now);
  const [editing, setEditing] = useState(false);
  const [draftLabel, setDraftLabel] = useState(timerItem.label);

  const saveLabel = () => {
    const trimmed = draftLabel.trim();
    if (trimmed && trimmed !== timerItem.label) renameTimer(timerItem.id, trimmed);
    setEditing(false);
  };

  return (
    <div className="relative border border-border bg-panel p-3">
      {/* Top accent line for running timers */}
      {running && <div className="absolute top-0 left-0 h-0.5 w-full bg-cyan/40" />}

      {/* Label plate */}
      <div className="mb-2 flex items-center justify-between gap-2">
        {editing ? (
          <form
            className="flex min-w-0 flex-1 items-center gap-1"
            onSubmit={(e) => {
              e.preventDefault();
              saveLabel();
            }}
          >
            <input
              autoFocus
              value={draftLabel}
              onChange={(e) => setDraftLabel(e.target.value)}
              onBlur={saveLabel}
              className="min-w-0 flex-1 border border-cyan/40 bg-panel-inner px-1.5 py-0.5 text-xs text-foreground focus:outline-none"
            />
            <button
              type="submit"
              className="text-muted-foreground hover:text-cyan"
              aria-label={t((d) => d.timers.renameAriaLabel)}
            >
              <Check className="h-3 w-3" />
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => {
              setDraftLabel(timerItem.label);
              setEditing(true);
            }}
            className="group flex min-w-0 flex-1 items-center gap-1.5 text-left"
            title={t((d) => d.timers.renameAriaLabel)}
          >
            <span className="truncate text-xs font-medium text-foreground">{timerItem.label}</span>
            <Pencil className="h-2.5 w-2.5 shrink-0 text-muted-foreground-dim transition-colors group-hover:text-muted-foreground-dim" />
          </button>
        )}
        <StatusLamp color={running ? "cyan" : "off"} pulse={running} />
      </div>

      {/* Timer display — instrument screen style */}
      <div className="relative border border-border bg-panel-inner px-3 py-3 text-center">
        {/* Corner marks */}
        <div className="pointer-events-none absolute left-0 top-0 h-2 w-2 border-l border-t border-accent/20" />
        <div className="pointer-events-none absolute right-0 top-0 h-2 w-2 border-r border-t border-accent/20" />
        <div className="pointer-events-none absolute bottom-0 left-0 h-2 w-2 border-b border-l border-accent/20" />
        <div className="pointer-events-none absolute bottom-0 right-0 h-2 w-2 border-b border-r border-accent/20" />

        {/* Calibration ticks above display */}
        <div className="absolute top-0 left-2 right-2 flex justify-between">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="h-1 w-px bg-border/40" />
          ))}
        </div>

        <div
          className={`font-mono text-3xl tracking-wider ${
            running ? "text-cyan" : "text-foreground"
          }`}
        >
          {fmt(seconds)}
        </div>

        {/* Calibration ticks below display */}
        <div className="absolute bottom-0 left-2 right-2 flex justify-between">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="h-1 w-px bg-border/40" />
          ))}
        </div>
      </div>

      {/* Status + controls */}
      <div className="mt-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <StatusLamp color={running ? "green" : "off"} size={3} />
          <span
            className={`font-mono text-2xs tracking-[0.15em] ${
              running ? "text-positive" : "text-muted-foreground-dim"
            }`}
          >
            {running ? t((d) => d.timers.running) : t((d) => d.timers.paused)}
          </span>
        </div>

        <div className="flex gap-1">
          <button
            onClick={() => toggleTimer(timerItem.id)}
            className="grid h-7 w-7 place-items-center border border-border text-muted-foreground transition-colors duration-150 hover:border-cyan hover:text-cyan"
          >
            {running ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          </button>
          <button
            onClick={() => resetTimer(timerItem.id)}
            className="grid h-7 w-7 place-items-center border border-border text-muted-foreground transition-colors duration-150 hover:border-copper hover:text-copper"
            aria-label={t((d) => d.timers.resetAriaLabel)}
          >
            <RotateCcw className="h-3 w-3" />
          </button>
          <button
            onClick={() => {
              if (window.confirm(t((d) => d.timers.deleteConfirm(timerItem.label))))
                removeTimer(timerItem.id);
            }}
            className="grid h-7 w-7 place-items-center border border-border text-muted-foreground transition-colors duration-150 hover:border-danger hover:text-danger"
            aria-label={t((d) => d.timers.deleteAriaLabel)}
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>
  );
}

function fmt(s: number) {
  const h = Math.floor(s / 3600)
    .toString()
    .padStart(2, "0");
  const m = Math.floor((s % 3600) / 60)
    .toString()
    .padStart(2, "0");
  const sec = (s % 60).toString().padStart(2, "0");
  return `${h}:${m}:${sec}`;
}
