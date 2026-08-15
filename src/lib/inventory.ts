/**
 * Reagent inventory: the shelf the Prep Deck actually reads from.
 *
 * This is what separates a calculator from a lab system. A calculator asks the
 * user to type "37% m/m, d = 1.19"; a lab system knows that bottle exists, that
 * it is lot 22F-118, that it was opened forty days ago, and that it holds
 * 2.5 L. Picking the bottle fills the recipe in, sealing the record takes the
 * quantity back out, and an expired lot stops the run before it starts.
 *
 * Pure helpers (`checkReagent`, `planConsumption`, `toPrepSource`) take every
 * input explicitly so they can be tested without a browser; the store-bound
 * wrappers below are the only part that touches localStorage.
 */

import { makeStore } from "./stores";
import type { ConcentrationSpec } from "./chemistry/concentration";
import type { PrepSource } from "./chemistry/prep";
import { hazardTraits, needsDryHandling } from "./chemistry/ghs";

export type ReagentUnit = "g" | "mL";

export type Reagent = {
  id: string;
  name: string;
  /** As printed on the label, hydrate included: "CuSO4·5H2O". */
  formula: string;
  lot: string;
  /** Assay as a fraction, 0 < purity <= 1. */
  purity: number;
  /** g/mL — of the solution for a stock, of the solid for a powder. */
  density?: number;
  /** Present only for liquid stocks; a solid has no concentration. */
  concentration?: ConcentrationSpec;
  /** Amount left in the bottle. */
  quantity: number;
  unit: ReagentUnit;
  openedAt: number | null;
  expiresAt: number | null;
  location: string;
};

const DAY_MS = 86_400_000;

/** How close to the expiry date a lot starts being flagged. */
export const EXPIRY_WARNING_DAYS = 30;

/**
 * How long a hygroscopic or efflorescent solid stays trustworthy once the seal
 * is broken. A jar of NaOH open for a year has taken on water and CO2, and its
 * stated assay no longer describes what is on the balance.
 */
export const OPEN_SHELF_LIFE_DAYS = 365;

export type InventoryWarningCode =
  "expired" | "expires-soon" | "insufficient-stock" | "low-stock" | "stale-open" | "no-expiry-date";

export type InventorySeverity = "danger" | "caution" | "info";

export type InventoryWarning = {
  code: InventoryWarningCode;
  severity: InventorySeverity;
  /** Numbers the translated message interpolates. */
  data?: Record<string, number | string>;
};

const SEVERITY_ORDER: Record<InventorySeverity, number> = {
  danger: 0,
  caution: 1,
  info: 2,
};

function sortWarnings(warnings: InventoryWarning[]): InventoryWarning[] {
  return [...warnings].sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
}

/* ------------------------------------------------------------------ helpers */

/** Hydrate separators the formula tokenizer accepts. */
const HYDRATE_SEPARATOR = /[·*.•⋅]/;

/**
 * Splits "CuSO4·5H2O" into the part the moles are counted on and the whole
 * thing that goes on the balance. A formula with no separator is its own
 * anhydrous form.
 */
export function splitHydrate(formula: string): { anhydrous: string; hydrate?: string } {
  const trimmed = formula.trim();
  const match = HYDRATE_SEPARATOR.exec(trimmed);
  if (!match) return { anhydrous: trimmed };
  const anhydrous = trimmed.slice(0, match.index).trim();
  if (!anhydrous) return { anhydrous: trimmed };
  return { anhydrous, hydrate: trimmed };
}

/**
 * Converts between the unit a recipe asks for and the unit the bottle is
 * measured in. Returns null when the two differ and no density bridges them —
 * guessing one would silently corrupt the stock count.
 */
export function convertAmount(
  amount: number,
  from: ReagentUnit,
  to: ReagentUnit,
  density?: number,
): number | null {
  if (from === to) return amount;
  if (density === undefined || !Number.isFinite(density) || density <= 0) return null;
  // g -> mL divides by density; mL -> g multiplies by it.
  return from === "g" ? amount / density : amount * density;
}

function daysBetween(from: number, to: number): number {
  return (to - from) / DAY_MS;
}

/* ------------------------------------------------------------------- checks */

export type ReagentCheckOptions = {
  /** Amount the recipe intends to take out of this bottle. */
  needed?: { amount: number; unit: ReagentUnit };
  /** Epoch ms; defaults to now. Injected so tests are deterministic. */
  now?: number;
};

/**
 * Everything worth telling the operator about this bottle before they use it,
 * as structured codes — the dictionaries turn them into sentences.
 */
export function checkReagent(
  reagent: Reagent,
  options: ReagentCheckOptions = {},
): InventoryWarning[] {
  const now = options.now ?? Date.now();
  const warnings: InventoryWarning[] = [];

  if (reagent.expiresAt === null) {
    warnings.push({ code: "no-expiry-date", severity: "info" });
  } else {
    const days = daysBetween(now, reagent.expiresAt);
    if (days < 0) {
      warnings.push({
        code: "expired",
        severity: "danger",
        data: { daysOverdue: Math.ceil(-days), expiresAt: reagent.expiresAt },
      });
    } else if (days <= EXPIRY_WARNING_DAYS) {
      warnings.push({
        code: "expires-soon",
        severity: "caution",
        data: { daysLeft: Math.floor(days), expiresAt: reagent.expiresAt },
      });
    }
  }

  // A jar that drinks the atmosphere stops matching its own label once it has
  // been open long enough, whatever the printed expiry says.
  if (reagent.openedAt !== null && needsDryHandling(hazardTraits(reagent.formula))) {
    const openDays = daysBetween(reagent.openedAt, now);
    if (openDays > OPEN_SHELF_LIFE_DAYS) {
      warnings.push({
        code: "stale-open",
        severity: "caution",
        data: { openDays: Math.floor(openDays) },
      });
    }
  }

  if (options.needed) {
    const needed = convertAmount(
      options.needed.amount,
      options.needed.unit,
      reagent.unit,
      reagent.density,
    );
    if (needed !== null) {
      if (needed > reagent.quantity) {
        warnings.push({
          code: "insufficient-stock",
          severity: "danger",
          data: {
            needed,
            available: reagent.quantity,
            unit: reagent.unit,
            shortBy: needed - reagent.quantity,
          },
        });
      } else if (reagent.quantity - needed < needed) {
        // Enough for this run, not for the next one like it.
        warnings.push({
          code: "low-stock",
          severity: "caution",
          data: { remaining: reagent.quantity - needed, unit: reagent.unit },
        });
      }
    }
  }

  return sortWarnings(warnings);
}

/** True when this lot must not be used without an explicit override. */
export function isExpired(reagent: Reagent, now: number = Date.now()): boolean {
  return reagent.expiresAt !== null && reagent.expiresAt < now;
}

/* --------------------------------------------------------------- consumption */

export type ConsumeError =
  | { code: "unknown-reagent"; id: string }
  | { code: "invalid-amount"; amount: number }
  | { code: "unit-mismatch"; from: ReagentUnit; to: ReagentUnit }
  | { code: "insufficient-stock"; needed: number; available: number; unit: ReagentUnit }
  | { code: "expired-lot"; lot: string; expiresAt: number };

export type ConsumePlan = {
  /** Amount deducted, expressed in the bottle's own unit. */
  consumed: number;
  unit: ReagentUnit;
  remaining: number;
  /** The bottle as it will look after the deduction. */
  next: Reagent;
  warnings: InventoryWarning[];
};

export type ConsumeOptions = {
  /** Use a lot past its expiry date anyway — the caller owns that decision. */
  allowExpired?: boolean;
  now?: number;
};

export function isConsumeError(value: ConsumePlan | ConsumeError): value is ConsumeError {
  return "code" in value;
}

/**
 * Works out the deduction without touching the store, so the Prep Deck can show
 * what sealing the record will cost before the user commits to it.
 */
export function planConsumption(
  reagent: Reagent,
  amount: number,
  unit: ReagentUnit,
  options: ConsumeOptions = {},
): ConsumePlan | ConsumeError {
  const now = options.now ?? Date.now();

  if (!Number.isFinite(amount) || amount <= 0) {
    return { code: "invalid-amount", amount };
  }

  if (!options.allowExpired && isExpired(reagent, now)) {
    return { code: "expired-lot", lot: reagent.lot, expiresAt: reagent.expiresAt as number };
  }

  const consumed = convertAmount(amount, unit, reagent.unit, reagent.density);
  if (consumed === null) {
    return { code: "unit-mismatch", from: unit, to: reagent.unit };
  }

  if (consumed > reagent.quantity) {
    return {
      code: "insufficient-stock",
      needed: consumed,
      available: reagent.quantity,
      unit: reagent.unit,
    };
  }

  // Float dust would leave 1e-14 g in an emptied bottle; the shelf should read
  // zero. Six decimals is finer than any balance in the catalogue.
  const remaining = Number((reagent.quantity - consumed).toFixed(6));

  return {
    consumed,
    unit: reagent.unit,
    remaining,
    next: { ...reagent, quantity: remaining, openedAt: reagent.openedAt ?? now },
    warnings: checkReagent(reagent, { needed: { amount, unit }, now }),
  };
}

/* ------------------------------------------------------------ prep bridge */

/**
 * Turns a shelf bottle into the source the prep engine plans from. A labelled
 * hydrate is split so the moles come from the anhydrous formula while the mass
 * comes from what is actually weighed.
 */
export function toPrepSource(reagent: Reagent): PrepSource {
  if (reagent.concentration) {
    return {
      kind: "stock",
      formula: splitHydrate(reagent.formula).anhydrous,
      concentration: reagent.concentration,
      density: reagent.density,
      ...(reagent.purity !== 1 ? { purity: reagent.purity } : {}),
    };
  }

  const { anhydrous, hydrate } = splitHydrate(reagent.formula);
  return {
    kind: "solid",
    formula: anhydrous,
    purity: reagent.purity,
    ...(hydrate ? { hydrateFormula: hydrate } : {}),
  };
}

/** The unit a recipe will draw this bottle down in. */
export function consumptionUnit(reagent: Reagent): ReagentUnit {
  return reagent.concentration ? "mL" : "g";
}

/* -------------------------------------------------------------------- store */

/**
 * Seed dates are relative to first load so the demo shelf always shows the same
 * spread of states, however long after the build it is opened.
 */
const SEED_NOW = Date.now();

/**
 * A shelf that already has something on it: the app should be usable the
 * second it opens, and the seeded lots cover the states the UI has to render —
 * healthy, expiring, expired, unopened.
 */
const inventoryInitial: { list: Reagent[] } = {
  list: [
    {
      id: "seed-naoh",
      name: "Sodium hydroxide pellets",
      formula: "NaOH",
      lot: "22F-118",
      purity: 0.97,
      quantity: 480,
      unit: "g",
      openedAt: SEED_NOW - 200 * DAY_MS,
      expiresAt: SEED_NOW + 400 * DAY_MS,
      location: "Shelf A-2",
    },
    {
      id: "seed-hcl",
      name: "Hydrochloric acid 37%",
      formula: "HCl",
      lot: "23K-902",
      purity: 1,
      density: 1.19,
      concentration: { kind: "percentMass", value: 37 },
      quantity: 2350,
      unit: "mL",
      openedAt: SEED_NOW - 40 * DAY_MS,
      expiresAt: SEED_NOW + 120 * DAY_MS,
      location: "Acid cabinet",
    },
    {
      id: "seed-h2so4",
      name: "Sulfuric acid 98%",
      formula: "H2SO4",
      lot: "23B-441",
      purity: 1,
      density: 1.84,
      concentration: { kind: "percentMass", value: 98 },
      quantity: 900,
      unit: "mL",
      openedAt: SEED_NOW - 300 * DAY_MS,
      expiresAt: SEED_NOW + 18 * DAY_MS,
      location: "Acid cabinet",
    },
    {
      id: "seed-cuso4",
      name: "Copper(II) sulfate pentahydrate",
      formula: "CuSO4·5H2O",
      lot: "24A-007",
      purity: 0.99,
      quantity: 250,
      unit: "g",
      openedAt: null,
      expiresAt: SEED_NOW + 700 * DAY_MS,
      location: "Shelf B-1",
    },
    {
      id: "seed-nacl",
      name: "Sodium chloride, analytical",
      formula: "NaCl",
      lot: "23H-556",
      purity: 0.999,
      quantity: 1000,
      unit: "g",
      openedAt: SEED_NOW - 90 * DAY_MS,
      expiresAt: null,
      location: "Shelf A-1",
    },
    {
      id: "seed-kmno4",
      name: "Potassium permanganate",
      formula: "KMnO4",
      lot: "21D-330",
      purity: 0.99,
      quantity: 85,
      unit: "g",
      openedAt: SEED_NOW - 500 * DAY_MS,
      expiresAt: SEED_NOW - 12 * DAY_MS,
      location: "Shelf C-3 (amber)",
    },
  ],
};

const inventoryStore = makeStore<{ list: Reagent[] }>("molaris.inventory.v1", inventoryInitial);

export function useInventory() {
  return inventoryStore.use();
}

export function listReagents(): Reagent[] {
  return inventoryStore.get().list;
}

export function getReagent(id: string): Reagent | undefined {
  return inventoryStore.get().list.find((r) => r.id === id);
}

export function addReagent(reagent: Omit<Reagent, "id">): Reagent {
  const created: Reagent = { ...reagent, id: `r-${Date.now()}` };
  inventoryStore.set((s) => ({ list: [created, ...s.list] }));
  return created;
}

export function updateReagent(id: string, patch: Partial<Omit<Reagent, "id">>) {
  inventoryStore.set((s) => ({
    list: s.list.map((r) => (r.id === id ? { ...r, ...patch } : r)),
  }));
}

export function removeReagent(id: string) {
  inventoryStore.set((s) => ({ list: s.list.filter((r) => r.id !== id) }));
}

/**
 * Deducts a prepared recipe from the shelf. Refuses an expired lot unless the
 * caller overrides it, and never lets a bottle go negative.
 */
export function consumeReagent(
  id: string,
  amount: number,
  unit: ReagentUnit,
  options: ConsumeOptions = {},
): ConsumePlan | ConsumeError {
  const reagent = getReagent(id);
  if (!reagent) return { code: "unknown-reagent", id };

  const plan = planConsumption(reagent, amount, unit, options);
  if (isConsumeError(plan)) return plan;

  inventoryStore.set((s) => ({
    list: s.list.map((r) => (r.id === id ? plan.next : r)),
  }));
  return plan;
}

/** Puts stock back — an undone seal, or a fresh bottle of the same lot. */
export function restockReagent(id: string, amount: number) {
  if (!Number.isFinite(amount) || amount <= 0) return;
  inventoryStore.set((s) => ({
    list: s.list.map((r) =>
      r.id === id ? { ...r, quantity: Number((r.quantity + amount).toFixed(6)) } : r,
    ),
  }));
}
