import { createFileRoute } from "@tanstack/react-router";
import { ArcanePanel, ModuleBadge, PageHeader } from "@/components/ArcanePanel";
import { AssetFrame } from "@/components/AssetFrame";
import { useState } from "react";
import { X } from "lucide-react";

export const Route = createFileRoute("/periodic-table")({
  head: () => ({
    meta: [
      { title: "Periodic Table — Molaris" },
      { name: "description", content: "Browse the elements with atomic numbers and masses." },
    ],
  }),
  component: PeriodicTablePage,
});

type Element = {
  n: number;
  s: string;
  name: string;
  m: number;
  cat: "nonmetal" | "noble" | "alkali" | "halogen" | "metal";
};

const SAMPLE: Element[] = [
  { n: 1, s: "H", name: "Hydrogen", m: 1.008, cat: "nonmetal" },
  { n: 2, s: "He", name: "Helium", m: 4.003, cat: "noble" },
  { n: 3, s: "Li", name: "Lithium", m: 6.94, cat: "alkali" },
  { n: 6, s: "C", name: "Carbon", m: 12.011, cat: "nonmetal" },
  { n: 7, s: "N", name: "Nitrogen", m: 14.007, cat: "nonmetal" },
  { n: 8, s: "O", name: "Oxygen", m: 15.999, cat: "nonmetal" },
  { n: 11, s: "Na", name: "Sodium", m: 22.99, cat: "alkali" },
  { n: 17, s: "Cl", name: "Chlorine", m: 35.45, cat: "halogen" },
  { n: 26, s: "Fe", name: "Iron", m: 55.845, cat: "metal" },
  { n: 29, s: "Cu", name: "Copper", m: 63.546, cat: "metal" },
  { n: 47, s: "Ag", name: "Silver", m: 107.868, cat: "metal" },
  { n: 79, s: "Au", name: "Gold", m: 196.967, cat: "metal" },
];

const CAT_STRIPE: Record<Element["cat"], string> = {
  nonmetal: "bg-cyan",
  noble: "bg-highlight",
  alkali: "bg-danger",
  halogen: "bg-positive",
  metal: "bg-muted-foreground/40",
};

const CAT_TEXT: Record<Element["cat"], string> = {
  nonmetal: "text-cyan",
  noble: "text-highlight",
  alkali: "text-danger",
  halogen: "text-positive",
  metal: "text-foreground",
};

const CAT_LABELS: Record<Element["cat"], string> = {
  nonmetal: "Nonmetal",
  noble: "Noble Gas",
  alkali: "Alkali Metal",
  halogen: "Halogen",
  metal: "Transition Metal",
};

function PeriodicTablePage() {
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Element | null>(null);
  const list = SAMPLE.filter(
    (e) =>
      e.name.toLowerCase().includes(q.toLowerCase()) || e.s.toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <>
      <PageHeader
        title="Periodic Table"
        description="A local reference of the elements. Search by symbol or name."
        actions={
          <div className="relative">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search element..."
              className="density-control w-56 border border-border bg-panel-elevated pl-3 pr-8 text-xs text-foreground placeholder:text-muted-foreground/40 focus:border-cyan focus:outline-none"
            />
          </div>
        }
      />

      {/* Category legend */}
      <div className="mb-3 flex flex-wrap gap-3 font-mono text-[9px] tracking-wider text-muted-foreground/60">
        {(["nonmetal", "noble", "alkali", "halogen", "metal"] as const).map((cat) => (
          <div key={cat} className="flex items-center gap-1.5">
            <span className={`inline-block h-2 w-2 ${CAT_STRIPE[cat]}`} />
            <span>{CAT_LABELS[cat]}</span>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        {/* Element grid */}
        <ArcanePanel title="ELEMENTS" hint={`${list.length} shown · full table planned`}>
          <div className="grid grid-cols-4 gap-1 sm:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10">
            {list.map((el) => (
              <button
                key={el.n}
                onClick={() => setSelected(el)}
                className={`group relative border bg-panel-elevated p-2 text-left transition-colors duration-150 hover:border-copper pixel-corner ${
                  CAT_TEXT[el.cat]
                } ${selected?.n === el.n ? "border-cyan arcane-glow" : "border-border"}`}
              >
                {/* Category stripe — 2px solid */}
                <div className={`absolute left-0 top-0 h-full w-0.5 ${CAT_STRIPE[el.cat]}`} />

                <div className="flex items-baseline justify-between font-mono text-[9px] text-muted-foreground/60">
                  <span>{el.n}</span>
                  <span>{el.m}</span>
                </div>
                <div className="mt-0.5 font-mono text-lg font-semibold leading-tight">{el.s}</div>
                <div className="mt-0.5 text-[9px] text-muted-foreground/60">{el.name}</div>
              </button>
            ))}
            {list.length === 0 && (
              <div className="col-span-full py-8 text-center text-xs text-muted-foreground">
                No match. Try a different symbol.
              </div>
            )}
          </div>
        </ArcanePanel>

        {/* Detail panel */}
        <ArcanePanel
          title="INSPECTION"
          hint={selected ? selected.s : "select an element"}
          actions={
            selected && (
              <button
                onClick={() => setSelected(null)}
                aria-label="Close detail"
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )
          }
        >
          {selected ? (
            <div className="space-y-3">
              {/* Specimen frame */}
              <AssetFrame
                src={`/assets/elements/${selected.s.toLowerCase()}.png`}
                width={240}
                height={80}
                className="mx-auto"
                fallback={
                  <div className="flex h-20 w-60 items-center justify-center border border-border bg-panel-inner">
                    <div className="text-center">
                      <div className={`font-mono text-3xl font-bold ${CAT_TEXT[selected.cat]}`}>
                        {selected.s}
                      </div>
                      <div className="font-mono text-[8px] text-muted-foreground/40">
                        SPECIMEN FRAME
                      </div>
                    </div>
                  </div>
                }
              />

              <div className="flex items-baseline justify-between">
                <div className={`font-mono text-4xl font-bold ${CAT_TEXT[selected.cat]}`}>
                  {selected.s}
                </div>
                <div className="text-right font-mono text-[9px] tracking-widest text-muted-foreground/60">
                  <div>Z · {selected.n}</div>
                  <div>{selected.m} u</div>
                </div>
              </div>

              <div className="text-sm text-foreground">{selected.name}</div>

              {/* Info grid */}
              <div className="border border-border bg-panel-inner p-2.5">
                <dl className="grid grid-cols-[80px_1fr] gap-y-1 font-mono text-[10px]">
                  <dt className="text-muted-foreground/60">CATEGORY</dt>
                  <dd className={`capitalize ${CAT_TEXT[selected.cat]}`}>{selected.cat}</dd>
                  <dt className="text-muted-foreground/60">MASS</dt>
                  <dd className="text-foreground">{selected.m} u</dd>
                  <dt className="text-muted-foreground/60">NUMBER</dt>
                  <dd className="text-foreground">{selected.n}</dd>
                </dl>
              </div>

              <p className="text-[10px] text-muted-foreground/50">
                Extended properties arrive with the full periodic table module.
              </p>
            </div>
          ) : (
            <div className="grid min-h-[200px] place-items-center border border-dashed border-border bg-panel-inner/50 text-center">
              <div>
                <svg
                  width="48"
                  height="48"
                  viewBox="0 0 48 48"
                  className="mx-auto mb-2 text-muted-foreground/20"
                >
                  <circle
                    cx="24"
                    cy="24"
                    r="18"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="0.5"
                  />
                  <circle
                    cx="24"
                    cy="24"
                    r="10"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="0.5"
                    strokeDasharray="2 2"
                  />
                  <circle cx="24" cy="24" r="3" fill="currentColor" opacity="0.3" />
                  {/* Electron dots */}
                  <circle cx="42" cy="24" r="1.5" fill="currentColor" opacity="0.4" />
                  <circle cx="6" cy="24" r="1.5" fill="currentColor" opacity="0.4" />
                  <circle cx="24" cy="6" r="1.5" fill="currentColor" opacity="0.4" />
                  <circle cx="24" cy="42" r="1.5" fill="currentColor" opacity="0.4" />
                </svg>
                <p className="text-xs text-muted-foreground">Click any element to inspect.</p>
              </div>
            </div>
          )}
        </ArcanePanel>
      </div>
    </>
  );
}
