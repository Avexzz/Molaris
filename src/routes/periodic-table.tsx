import { createFileRoute } from "@tanstack/react-router";
import { ArcanePanel, PageHeader } from "@/components/ArcanePanel";
import { AssetFrame } from "@/components/AssetFrame";
import { useState, useRef, useCallback, useMemo } from "react";
import { X, Search } from "lucide-react";
import { ELEMENTS } from "@/data/elements";
import type { ChemicalElement, ElementCategory } from "@/data/types";
import { useTranslation } from "@/lib/i18n";

export const Route = createFileRoute("/periodic-table")({
  head: () => ({
    meta: [
      { title: "Periodic Table — Molaris" },
      { name: "description", content: "Browse the elements with atomic numbers and masses." },
    ],
  }),
  component: PeriodicTablePage,
});

const CAT_STRIPE: Record<ElementCategory, string> = {
  "alkali-metal": "bg-danger",
  "alkaline-earth-metal": "bg-highlight",
  "transition-metal": "bg-muted-foreground/40",
  "post-transition-metal": "bg-cyan",
  metalloid: "bg-copper",
  nonmetal: "bg-positive",
  halogen: "bg-positive/70",
  "noble-gas": "bg-accent",
  lanthanide: "bg-copper-light",
  actinide: "bg-danger/70",
};

const CAT_TEXT: Record<ElementCategory, string> = {
  "alkali-metal": "text-danger",
  "alkaline-earth-metal": "text-highlight",
  "transition-metal": "text-foreground",
  "post-transition-metal": "text-cyan",
  metalloid: "text-copper",
  nonmetal: "text-positive",
  halogen: "text-positive",
  "noble-gas": "text-accent",
  lanthanide: "text-copper-light",
  actinide: "text-danger",
};

// Grid positions: [row, col] (1-indexed)
// Main table: rows 1-7, cols 1-18
// Lanthanides: row 9, cols 3-17
// Actinides: row 10, cols 3-17
type GridPos = { row: number; col: number };

const GRID_POSITIONS: Record<number, GridPos> = {
  1: { row: 1, col: 1 },
  2: { row: 1, col: 18 },
  3: { row: 2, col: 1 },
  4: { row: 2, col: 2 },
  5: { row: 2, col: 13 },
  6: { row: 2, col: 14 },
  7: { row: 2, col: 15 },
  8: { row: 2, col: 16 },
  9: { row: 2, col: 17 },
  10: { row: 2, col: 18 },
  11: { row: 3, col: 1 },
  12: { row: 3, col: 2 },
  13: { row: 3, col: 13 },
  14: { row: 3, col: 14 },
  15: { row: 3, col: 15 },
  16: { row: 3, col: 16 },
  17: { row: 3, col: 17 },
  18: { row: 3, col: 18 },
  19: { row: 4, col: 1 },
  20: { row: 4, col: 2 },
  21: { row: 4, col: 3 },
  22: { row: 4, col: 4 },
  23: { row: 4, col: 5 },
  24: { row: 4, col: 6 },
  25: { row: 4, col: 7 },
  26: { row: 4, col: 8 },
  27: { row: 4, col: 9 },
  28: { row: 4, col: 10 },
  29: { row: 4, col: 11 },
  30: { row: 4, col: 12 },
  31: { row: 4, col: 13 },
  32: { row: 4, col: 14 },
  33: { row: 4, col: 15 },
  34: { row: 4, col: 16 },
  35: { row: 4, col: 17 },
  36: { row: 4, col: 18 },
  37: { row: 5, col: 1 },
  38: { row: 5, col: 2 },
  39: { row: 5, col: 3 },
  40: { row: 5, col: 4 },
  41: { row: 5, col: 5 },
  42: { row: 5, col: 6 },
  43: { row: 5, col: 7 },
  44: { row: 5, col: 8 },
  45: { row: 5, col: 9 },
  46: { row: 5, col: 10 },
  47: { row: 5, col: 11 },
  48: { row: 5, col: 12 },
  49: { row: 5, col: 13 },
  50: { row: 5, col: 14 },
  51: { row: 5, col: 15 },
  52: { row: 5, col: 16 },
  53: { row: 5, col: 17 },
  54: { row: 5, col: 18 },
  55: { row: 6, col: 1 },
  56: { row: 6, col: 2 },
  // La-Lu go to lanthanide row
  72: { row: 6, col: 4 },
  73: { row: 6, col: 5 },
  74: { row: 6, col: 6 },
  75: { row: 6, col: 7 },
  76: { row: 6, col: 8 },
  77: { row: 6, col: 9 },
  78: { row: 6, col: 10 },
  79: { row: 6, col: 11 },
  80: { row: 6, col: 12 },
  81: { row: 6, col: 13 },
  82: { row: 6, col: 14 },
  83: { row: 6, col: 15 },
  84: { row: 6, col: 16 },
  85: { row: 6, col: 17 },
  86: { row: 6, col: 18 },
  87: { row: 7, col: 1 },
  88: { row: 7, col: 2 },
  // Ac-Lr go to actinide row
  104: { row: 7, col: 4 },
  105: { row: 7, col: 5 },
  106: { row: 7, col: 6 },
  107: { row: 7, col: 7 },
  108: { row: 7, col: 8 },
  109: { row: 7, col: 9 },
  110: { row: 7, col: 10 },
  111: { row: 7, col: 11 },
  112: { row: 7, col: 12 },
  113: { row: 7, col: 13 },
  114: { row: 7, col: 14 },
  115: { row: 7, col: 15 },
  116: { row: 7, col: 16 },
  117: { row: 7, col: 17 },
  118: { row: 7, col: 18 },
  // Lanthanides (57-71): row 9, cols 3-17
  57: { row: 9, col: 3 },
  58: { row: 9, col: 4 },
  59: { row: 9, col: 5 },
  60: { row: 9, col: 6 },
  61: { row: 9, col: 7 },
  62: { row: 9, col: 8 },
  63: { row: 9, col: 9 },
  64: { row: 9, col: 10 },
  65: { row: 9, col: 11 },
  66: { row: 9, col: 12 },
  67: { row: 9, col: 13 },
  68: { row: 9, col: 14 },
  69: { row: 9, col: 15 },
  70: { row: 9, col: 16 },
  71: { row: 9, col: 17 },
  // Actinides (89-103): row 10, cols 3-17
  89: { row: 10, col: 3 },
  90: { row: 10, col: 4 },
  91: { row: 10, col: 5 },
  92: { row: 10, col: 6 },
  93: { row: 10, col: 7 },
  94: { row: 10, col: 8 },
  95: { row: 10, col: 9 },
  96: { row: 10, col: 10 },
  97: { row: 10, col: 11 },
  98: { row: 10, col: 12 },
  99: { row: 10, col: 13 },
  100: { row: 10, col: 14 },
  101: { row: 10, col: 15 },
  102: { row: 10, col: 16 },
  103: { row: 10, col: 17 },
};

// Group labels for column headers
const GROUP_LABELS = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "11",
  "12",
  "13",
  "14",
  "15",
  "16",
  "17",
  "18",
];

function PeriodicTablePage() {
  const { t } = useTranslation();
  const catLabels = t((d) => d.periodicTable.categories);
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<ChemicalElement | null>(null);
  const [focusedIdx, setFocusedIdx] = useState<number>(-1);
  const gridRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    if (!q.trim()) return ELEMENTS;
    const needle = q.toLowerCase();
    return ELEMENTS.filter(
      (e) =>
        e.name.toLowerCase().includes(needle) ||
        e.symbol.toLowerCase().includes(needle) ||
        String(e.atomicNumber) === needle,
    );
  }, [q]);

  const filteredSet = useMemo(() => new Set(filtered.map((e) => e.atomicNumber)), [filtered]);

  const elementAtPosition = useCallback((row: number, col: number): ChemicalElement | undefined => {
    return ELEMENTS.find((el) => {
      const pos = GRID_POSITIONS[el.atomicNumber];
      return pos && pos.row === row && pos.col === col;
    });
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent, el: ChemicalElement, idx: number) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setSelected(el);
      } else if (e.key === "Escape") {
        setSelected(null);
      } else if (
        e.key === "ArrowRight" ||
        e.key === "ArrowLeft" ||
        e.key === "ArrowUp" ||
        e.key === "ArrowDown"
      ) {
        e.preventDefault();
        const pos = GRID_POSITIONS[el.atomicNumber];
        if (!pos) return;
        let nextRow = pos.row;
        let nextCol = pos.col;
        if (e.key === "ArrowRight") nextCol++;
        else if (e.key === "ArrowLeft") nextCol--;
        else if (e.key === "ArrowUp") nextRow--;
        else if (e.key === "ArrowDown") nextRow++;
        const next = elementAtPosition(nextRow, nextCol);
        if (next) {
          const nextIdx = ELEMENTS.findIndex((e2) => e2.atomicNumber === next.atomicNumber);
          setFocusedIdx(nextIdx);
          const btn = gridRef.current?.querySelector(
            `[data-z="${next.atomicNumber}"]`,
          ) as HTMLElement;
          btn?.focus();
        }
      }
    },
    [elementAtPosition],
  );

  // Build grid cells: 10 rows x 18 cols
  const rows = 10;
  const cols = 18;
  const gridCells: React.ReactNode[] = [];

  for (let r = 1; r <= rows; r++) {
    for (let c = 1; c <= cols; c++) {
      const el = elementAtPosition(r, c);
      if (el) {
        const isVisible = filteredSet.has(el.atomicNumber);
        const isSelected = selected?.atomicNumber === el.atomicNumber;
        gridCells.push(
          <button
            key={el.atomicNumber}
            data-z={el.atomicNumber}
            onClick={() => setSelected(el)}
            onKeyDown={(e) => handleKeyDown(e, el, ELEMENTS.indexOf(el))}
            tabIndex={isVisible ? 0 : -1}
            aria-label={`${el.name}, symbol ${el.symbol}, atomic number ${el.atomicNumber}`}
            className={`group relative border bg-panel-elevated p-1.5 text-left transition-colors duration-150 focus:outline-none focus:ring-1 focus:ring-cyan ${
              isVisible ? "hover:border-copper pixel-corner" : "opacity-20 pointer-events-none"
            } ${CAT_TEXT[el.category]} ${isSelected ? "border-cyan arcane-glow" : "border-border"}`}
          >
            <div className={`absolute left-0 top-0 h-full w-0.5 ${CAT_STRIPE[el.category]}`} />
            <div className="flex items-baseline justify-between font-mono text-2xs text-muted-foreground-dim">
              <span>{el.atomicNumber}</span>
              <span className="text-2xs">
                {el.atomicWeight !== null ? el.atomicWeight : `#${el.referenceMassNumber}`}
              </span>
            </div>
            <div className="mt-0.5 font-mono text-sm font-semibold leading-tight">{el.symbol}</div>
            <div className="mt-0.5 truncate text-2xs text-muted-foreground-dim">{el.name}</div>
          </button>,
        );
      } else {
        // Empty cell
        gridCells.push(<div key={`empty-${r}-${c}`} />);
      }
    }
  }

  return (
    <>
      <PageHeader
        title={t((d) => d.periodicTable.pageTitle)}
        description={t((d) => d.periodicTable.pageDescription)}
        actions={
          <div className="relative">
            <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground-dim" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t((d) => d.periodicTable.searchPlaceholder)}
              aria-label={t((d) => d.periodicTable.searchAriaLabel)}
              className="density-control w-56 border border-border bg-panel-elevated pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground-dim focus:border-cyan focus:outline-none"
            />
          </div>
        }
      />

      {/* Category legend */}
      <div className="mb-3 flex flex-wrap gap-3 font-mono text-2xs tracking-wider text-muted-foreground-dim">
        {(Object.keys(catLabels) as ElementCategory[]).map((cat) => (
          <div key={cat} className="flex items-center gap-1.5">
            <span className={`inline-block h-2 w-2 ${CAT_STRIPE[cat]}`} />
            <span>{catLabels[cat]}</span>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        {/* Element grid */}
        <ArcanePanel
          title={t((d) => d.periodicTable.elements)}
          hint={t((d) => d.periodicTable.shownOf(filtered.length))}
          variant="screen"
        >
          {/* Group numbers header */}
          <div className="density-panel">
            <div className="mb-1 grid grid-cols-[repeat(18,minmax(0,1fr))] gap-px">
              {GROUP_LABELS.map((g) => (
                <div key={g} className="text-center font-mono text-2xs text-muted-foreground-dim">
                  {g}
                </div>
              ))}
            </div>

            {/* Main table grid */}
            <div
              ref={gridRef}
              role="grid"
              aria-label={t((d) => d.periodicTable.pageTitle)}
              className="grid grid-cols-[repeat(18,minmax(0,1fr))] gap-px"
            >
              {gridCells}
            </div>

            {/* Lanthanide/Actinide separator */}
            <div className="mt-2 grid grid-cols-[repeat(18,minmax(0,1fr))] gap-px">
              <div className="col-span-2" />
              <div className="col-span-2 flex items-center justify-center font-mono text-2xs text-muted-foreground-dim">
                57-71
              </div>
              <div className="col-span-13" />
            </div>
            <div className="grid grid-cols-[repeat(18,minmax(0,1fr))] gap-px">
              <div className="col-span-2" />
              <div className="col-span-2 flex items-center justify-center font-mono text-2xs text-muted-foreground-dim">
                89-103
              </div>
              <div className="col-span-13" />
            </div>
          </div>
        </ArcanePanel>

        {/* Detail panel */}
        <ArcanePanel
          title={t((d) => d.periodicTable.inspection)}
          hint={selected ? selected.symbol : t((d) => d.periodicTable.selectAnElement)}
          variant="specimen"
          actions={
            selected && (
              <button
                onClick={() => setSelected(null)}
                aria-label={t((d) => d.periodicTable.closeDetail)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )
          }
        >
          {selected ? (
            <div className="density-panel space-y-3">
              {/* Specimen frame */}
              <AssetFrame
                src={`/assets/elements/${selected.symbol.toLowerCase()}.png`}
                width={240}
                height={80}
                className="mx-auto"
                fallback={
                  <div className="flex h-20 w-60 items-center justify-center border border-border bg-panel-inner">
                    <div className="text-center">
                      <div
                        className={`font-mono text-3xl font-bold ${CAT_TEXT[selected.category]}`}
                      >
                        {selected.symbol}
                      </div>
                      <div className="font-mono text-2xs text-muted-foreground-dim">
                        {t((d) => d.periodicTable.specimenFrame)}
                      </div>
                    </div>
                  </div>
                }
              />

              <div className="flex items-baseline justify-between">
                <div className={`font-mono text-4xl font-bold ${CAT_TEXT[selected.category]}`}>
                  {selected.symbol}
                </div>
                <div className="text-right font-mono text-2xs tracking-widest text-muted-foreground-dim">
                  <div>Z &middot; {selected.atomicNumber}</div>
                  <div>
                    {selected.atomicWeight !== null
                      ? `${selected.atomicWeight} u`
                      : `#${selected.referenceMassNumber} (ref)`}
                  </div>
                </div>
              </div>

              <div className="text-sm text-foreground">{selected.name}</div>

              {/* Info grid */}
              <div className="border border-border bg-panel-inner p-2.5">
                <dl className="grid grid-cols-[80px_1fr] gap-y-1 font-mono text-2xs">
                  <dt className="text-muted-foreground-dim">
                    {t((d) => d.periodicTable.category)}
                  </dt>
                  <dd className={`${CAT_TEXT[selected.category]}`}>
                    {catLabels[selected.category]}
                  </dd>
                  <dt className="text-muted-foreground-dim">{t((d) => d.periodicTable.mass)}</dt>
                  <dd className="text-foreground">
                    {selected.atomicWeight !== null ? (
                      `${selected.atomicWeight} u`
                    ) : (
                      <span className="text-highlight">
                        {t((d) =>
                          d.periodicTable.referenceIsotope(selected.referenceMassNumber ?? 0),
                        )}
                      </span>
                    )}
                  </dd>
                  <dt className="text-muted-foreground-dim">{t((d) => d.periodicTable.group)}</dt>
                  <dd className="text-foreground">
                    {selected.group ?? t((d) => d.periodicTable.notAvailable)}
                  </dd>
                  <dt className="text-muted-foreground-dim">{t((d) => d.periodicTable.period)}</dt>
                  <dd className="text-foreground">{selected.period}</dd>
                  <dt className="text-muted-foreground-dim">{t((d) => d.periodicTable.number)}</dt>
                  <dd className="text-foreground">{selected.atomicNumber}</dd>
                </dl>
              </div>

              {selected.atomicWeight === null && (
                <p className="text-2xs text-highlight/80">
                  {t((d) => d.periodicTable.noStandardWeight)}
                </p>
              )}
            </div>
          ) : (
            <div className="density-panel grid min-h-[200px] place-items-center border border-dashed border-border bg-panel-inner/50 text-center">
              <div>
                <svg
                  width="48"
                  height="48"
                  viewBox="0 0 48 48"
                  className="mx-auto mb-2 text-muted-foreground-dim"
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
                  <circle cx="42" cy="24" r="1.5" fill="currentColor" opacity="0.4" />
                  <circle cx="6" cy="24" r="1.5" fill="currentColor" opacity="0.4" />
                  <circle cx="24" cy="6" r="1.5" fill="currentColor" opacity="0.4" />
                  <circle cx="24" cy="42" r="1.5" fill="currentColor" opacity="0.4" />
                </svg>
                <p className="text-xs text-muted-foreground">
                  {t((d) => d.periodicTable.clickToInspect)}
                </p>
              </div>
            </div>
          )}
        </ArcanePanel>
      </div>
    </>
  );
}
