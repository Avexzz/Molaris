import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Search, CornerDownLeft } from "lucide-react";

type Command = {
  id: string;
  label: string;
  hint: string;
  to: string;
  action?: "navigate" | "focus-formula" | "focus-equation" | "open-stoichiometry";
};

const COMMANDS: Command[] = [
  { id: "overview", label: "Overview", hint: "Lab deck and quick actions", to: "/" },
  {
    id: "molar-mass",
    label: "Molar Mass",
    hint: "Calculate molar mass from a formula",
    to: "/calculators",
    action: "navigate",
  },
  {
    id: "stoichiometry",
    label: "Stoichiometry Bench",
    hint: "Limiting reagent, excess and yield",
    to: "/calculators",
    action: "open-stoichiometry",
  },
  {
    id: "calc",
    label: "Calculators",
    hint: "Molar mass, stoichiometry and planned instruments",
    to: "/calculators",
  },
  {
    id: "new-formula",
    label: "New Formula",
    hint: "Start a new molar mass calculation",
    to: "/calculators",
    action: "focus-formula",
  },
  { id: "eq", label: "Equations", hint: "Balance chemical equations", to: "/equations" },
  {
    id: "new-equation",
    label: "New Equation",
    hint: "Start a new equation balance",
    to: "/equations",
    action: "focus-equation",
  },
  {
    id: "pt",
    label: "Periodic Table",
    hint: "Browse all 118 elements",
    to: "/periodic-table",
  },
  { id: "notes", label: "Lab Notes", hint: "Research archive", to: "/lab-notes" },
  { id: "timers", label: "Timers", hint: "Reaction chronometers", to: "/timers" },
  { id: "settings", label: "Settings", hint: "Instrument configuration", to: "/settings" },
];

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    }
    const openPalette = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("molaris:open-command-palette", openPalette);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("molaris:open-command-palette", openPalette);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQ("");
      setIdx(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return COMMANDS;
    return COMMANDS.filter(
      (c) => c.label.toLowerCase().includes(needle) || c.hint.toLowerCase().includes(needle),
    );
  }, [q]);

  if (!open) return null;

  const run = (c: Command) => {
    setOpen(false);
    if (c.action === "focus-formula") {
      navigate({ to: c.to });
      setTimeout(() => {
        const input = document.querySelector<HTMLInputElement>(
          'input[aria-label="Chemical formula"]',
        );
        input?.focus();
      }, 100);
    } else if (c.action === "focus-equation") {
      navigate({ to: c.to });
      setTimeout(() => {
        const input = document.querySelector<HTMLInputElement>(
          'input[aria-label="Chemical equation"]',
        );
        input?.focus();
      }, 100);
    } else if (c.action === "open-stoichiometry") {
      navigate({ to: c.to });
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent("molaris:open-stoichiometry"));
        window.dispatchEvent(new CustomEvent("molaris:focus-stoichiometry"));
      }, 100);
    } else {
      navigate({ to: c.to });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-background/80 pt-[15vh]"
      onClick={() => setOpen(false)}
      role="dialog"
      aria-label="Command palette"
    >
      <div
        className="w-full max-w-lg overflow-hidden border border-border bg-panel shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with copper accent line */}
        <div className="h-0.5 bg-copper/40" />

        <div className="flex items-center gap-2 border-b border-border px-3 py-2.5">
          <Search className="h-4 w-4 text-copper" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setIdx(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setIdx((i) => Math.min(i + 1, results.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setIdx((i) => Math.max(i - 1, 0));
              } else if (e.key === "Enter") {
                e.preventDefault();
                if (results[idx]) run(results[idx]);
              }
            }}
            placeholder="Jump to module..."
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <kbd className="font-mono text-[10px] text-muted-foreground">ESC</kbd>
        </div>

        <ul className="max-h-80 overflow-y-auto py-1">
          {results.length === 0 && (
            <li className="px-3 py-6 text-center text-xs text-muted-foreground">No matches.</li>
          )}
          {results.map((c, i) => (
            <li key={c.id}>
              <button
                type="button"
                onMouseEnter={() => setIdx(i)}
                onClick={() => run(c)}
                className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm transition-colors duration-100 ${
                  i === idx
                    ? "bg-panel-elevated text-foreground"
                    : "text-muted-foreground hover:bg-panel-elevated/50"
                }`}
              >
                <span>
                  <span className="text-foreground">{c.label}</span>
                  <span className="ml-2 text-xs text-muted-foreground/70">{c.hint}</span>
                </span>
                {i === idx && <CornerDownLeft className="h-3.5 w-3.5 text-cyan" />}
              </button>
            </li>
          ))}
        </ul>

        <footer className="flex items-center justify-between border-t border-border px-3 py-1.5 font-mono text-[9px] text-muted-foreground/60">
          <span>UP/DOWN navigate · ENTER open</span>
          <span>CTRL+K</span>
        </footer>
      </div>
    </div>
  );
}
