import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { Plus, Download, Trash2, FileText, Search, Link2, Check } from "lucide-react";
import { ArcanePanel, ModuleBadge, PageHeader } from "@/components/ArcanePanel";
import { EmptyState } from "@/components/EmptyState";
import { PixelButton } from "@/components/PixelButton";
import { StatusLamp } from "@/components/StatusLamp";
import { desktop } from "@/lib/desktop";
import { addNote, removeNote, updateNote, useNotes, type Note } from "@/lib/stores";
import { linkNoteToExperiment, useExperiments } from "@/lib/experiment";
import { useTranslation } from "@/lib/i18n";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";

const searchSchema = z.object({ note: z.string().optional() });

export const Route = createFileRoute("/lab-notes")({
  head: () => ({
    meta: [
      { title: "Lab Notes — Molaris" },
      {
        name: "description",
        content: "A local notebook for experiment logs, observations and procedures.",
      },
    ],
  }),
  validateSearch: searchSchema,
  component: LabNotesPage,
});

function LabNotesPage() {
  const { t } = useTranslation();
  const [{ list }] = useNotes();
  const search = useSearch({ from: "/lab-notes" });
  const navigate = useNavigate({ from: "/lab-notes" });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    if (search.note && list.some((n) => n.id === search.note)) {
      setSelectedId(search.note);
    } else if (!selectedId && list.length > 0) {
      setSelectedId(list[0].id);
    } else if (selectedId && !list.some((n) => n.id === selectedId)) {
      setSelectedId(list[0]?.id ?? null);
    }
  }, [search.note, list, selectedId]);

  const selected = useMemo(() => list.find((n) => n.id === selectedId) ?? null, [list, selectedId]);

  const filtered = useMemo(() => {
    if (!filter.trim()) return list;
    const q = filter.toLowerCase();
    return list.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.tag.toLowerCase().includes(q) ||
        n.body.toLowerCase().includes(q),
    );
  }, [list, filter]);

  const create = () => {
    const n = addNote();
    setSelectedId(n.id);
    navigate({ search: { note: n.id } });
  };

  const exportNote = () => {
    if (!selected) return;
    const safe = selected.title.replace(/[^\w.-]+/g, "-").toLowerCase();
    desktop.saveFile(`${safe || "note"}.md`, `# ${selected.title}\n\n${selected.body}`);
  };

  return (
    <>
      <PageHeader
        title={t((d) => d.labNotes.pageTitle)}
        description={t((d) => d.labNotes.pageDescription)}
        actions={
          <div className="flex gap-2">
            <LinkToRunButton note={selected} />
            <PixelButton variant="default" onClick={exportNote} disabled={!selected}>
              <Download className="h-3.5 w-3.5" /> {t((d) => d.labNotes.exportButton)}
            </PixelButton>
            <PixelButton variant="copper" onClick={create}>
              <Plus className="h-3.5 w-3.5" /> {t((d) => d.labNotes.newNote)}
            </PixelButton>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        {/* Note list */}
        <ArcanePanel
          title={t((d) => d.labNotes.archive)}
          hint={t((d) => d.labNotes.entries(list.length))}
          variant="terminal"
        >
          {/* Search input */}
          <div className="mb-2">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-muted-foreground-dim" />
              <input
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder={t((d) => d.labNotes.searchPlaceholder)}
                className="w-full border border-border bg-panel-inner py-1.5 pl-7 pr-2 font-mono text-2xs text-foreground placeholder:text-muted-foreground-dim focus:border-cyan"
              />
            </div>
          </div>

          <ul className="space-y-0.5">
            {filtered.map((n) => (
              <li key={n.id}>
                <button
                  onClick={() => {
                    setSelectedId(n.id);
                    navigate({ search: { note: n.id } });
                  }}
                  className={`w-full border px-3 py-2 text-left transition-colors duration-150 ${
                    selectedId === n.id
                      ? "border-l-2 border-l-copper border-y border-r-border bg-panel-elevated"
                      : "border-transparent hover:border-border hover:bg-panel-elevated/50"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <FileText className="h-3 w-3 shrink-0 text-muted-foreground-dim" />
                    <div className="truncate text-xs text-foreground">
                      {n.title || t((d) => d.labNotes.untitled)}
                    </div>
                  </div>
                  <div className="mt-1 flex items-center justify-between font-mono text-2xs text-muted-foreground-dim">
                    <span>{timeAgo(n.updatedAt, t)}</span>
                    <ModuleBadge>{n.tag}</ModuleBadge>
                  </div>
                </button>
              </li>
            ))}
            {filtered.length === 0 && list.length > 0 && (
              <li className="border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground">
                {t((d) => d.labNotes.noMatches)}
              </li>
            )}
            {list.length === 0 && (
              <li className="border border-dashed border-border px-3 py-6 text-center text-xs text-muted-foreground">
                {t((d) => d.labNotes.noNotes)}
              </li>
            )}
          </ul>
        </ArcanePanel>

        {/* Editor */}
        <ArcanePanel
          title={t((d) => d.labNotes.editor)}
          hint={selected ? t((d) => d.labNotes.editing) : t((d) => d.labNotes.noSelection)}
          variant="instrument"
        >
          {selected ? (
            <NoteEditor
              key={selected.id}
              note={selected}
              onDelete={() => removeNote(selected.id)}
            />
          ) : (
            <EmptyState icon={FileText} className="min-h-[320px]">
              {t((d) => d.labNotes.emptyStateBodyPrefix)} <em>{t((d) => d.labNotes.newNote)}</em>{" "}
              {t((d) => d.labNotes.emptyStateBodySuffix)}
            </EmptyState>
          )}
        </ArcanePanel>
      </div>
    </>
  );
}

function NoteEditor({ note, onDelete }: { note: Note; onDelete: () => void }) {
  const { t } = useTranslation();
  const [title, setTitle] = useState(note.title);
  const [body, setBody] = useState(note.body);
  const [tag, setTag] = useState(note.tag);

  useEffect(() => {
    setTitle(note.title);
    setBody(note.body);
    setTag(note.tag);
  }, [note.id, note.title, note.body, note.tag]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      if (title !== note.title || body !== note.body || tag !== note.tag) {
        updateNote(note.id, { title, body, tag });
      }
    }, 250);
    return () => window.clearTimeout(id);
  }, [title, body, tag, note.id, note.title, note.body, note.tag]);

  return (
    <div className="space-y-3">
      {/* Header with title, tag, and actions */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t((d) => d.labNotes.titlePlaceholder)}
          className="density-control min-w-0 flex-1 border border-border bg-panel-inner px-3 text-xs text-foreground focus:border-cyan"
        />
        <input
          value={tag}
          onChange={(e) => setTag(e.target.value)}
          placeholder={t((d) => d.labNotes.tagPlaceholder)}
          className="density-control w-24 border border-border bg-panel-inner px-3 font-mono text-2xs text-muted-foreground focus:border-cyan"
        />
        <PixelButton
          variant="danger"
          size="sm"
          onClick={() => {
            if (
              window.confirm(
                t((d) => d.labNotes.deleteConfirm(note.title || t((dd) => dd.labNotes.untitled))),
              )
            )
              onDelete();
          }}
          aria-label={t((d) => d.labNotes.deleteAriaLabel)}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </PixelButton>
      </div>

      {/* Technical sheet textarea */}
      <div className="border border-border bg-panel-inner">
        <div className="flex items-center justify-between border-b border-border px-3 py-1">
          <div className="flex items-center gap-2">
            <span className="inline-block h-1 w-1 bg-copper" />
            <span className="font-mono text-2xs tracking-[0.18em] text-muted-foreground-dim">
              {t((d) => d.labNotes.researchNotes)}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <StatusLamp color="green" size={3} />
            <span className="font-mono text-2xs tracking-wider text-muted-foreground-dim">
              {t((d) => d.labNotes.autosaved)}
            </span>
          </div>
        </div>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={t((d) => d.labNotes.bodyPlaceholder)}
          className="min-h-[280px] w-full bg-transparent px-3 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground-dim"
        />
      </div>

      <div className="flex items-center justify-end">
        <div className="font-mono text-2xs tracking-widest text-muted-foreground-dim">
          {t((d) => d.labNotes.updated)} · {new Date(note.updatedAt).toLocaleString()}
        </div>
      </div>
    </div>
  );
}

/**
 * Attaches the open note to whatever run is active, so a bench note written
 * during a run stays findable from the run rather than only from the archive.
 * Hidden entirely when there is no run — a button that can never do anything is
 * worse than no button.
 */
function LinkToRunButton({ note }: { note: Note | null }) {
  const { t } = useTranslation();
  const [{ list, activeId }] = useExperiments();
  const run = list.find((e) => e.id === activeId) ?? list[0] ?? null;

  if (!run || !note) return null;

  const linked = run.noteIds.includes(note.id);

  return (
    <PixelButton
      variant={linked ? "ghost" : "default"}
      onClick={() => linkNoteToExperiment(run.id, note.id, note.title || note.id)}
      disabled={linked}
      title={run.code}
    >
      {linked ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
      {linked ? t((d) => d.experiment.linkedToRun) : t((d) => d.experiment.linkToRun)}
    </PixelButton>
  );
}

function timeAgo(ts: number, t: ReturnType<typeof useTranslation>["t"]): string {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return t((d) => d.labNotes.timeAgo.justNow);
  const m = Math.floor(s / 60);
  if (m < 60) return t((d) => d.labNotes.timeAgo.minutesAgo(m));
  const h = Math.floor(m / 60);
  if (h < 24) return t((d) => d.labNotes.timeAgo.hoursAgo(h));
  const dd = Math.floor(h / 24);
  return t((d) => d.labNotes.timeAgo.daysAgo(dd));
}
