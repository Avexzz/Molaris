# Changelog

All notable public changes to Molaris are recorded here.

## 0.8.0 — The Experiment Spine & a Real Typeface

0.7.0 gave the bench a workflow. This release gives it a **run** to hang that
workflow on, and finally ships the visual identity with actual fonts instead of
a CSS stack hoping something pixel-ish was installed.

### Experiment tracking (M-04)

- Added `src/lib/experiment.ts` (`molaris.experiments.v1`) — a run with a
  forward-only stage (`planned → prep → running → review → sealed`), an
  append-only event log, and references out to the artefacts other modules own.
  References, not copies: a note edited later still reads correctly from the run,
  and a sealed record stays frozen because sealing froze it, not because this
  module hid it. Everything is pure except the store; `now` is a parameter rather
  than a `Date.now()` call, so a log can be replayed and tested.
- Event ids carry a per-session counter. Two events logged inside the same
  millisecond — a stage change that also files a note — would otherwise collide,
  and React would drop one of them from the timeline.
- `sealed` is terminal. `advanceStage` returns the same run rather than clamping
  silently, so a caller that keeps advancing does not fill the log with no-ops.
- Elapsed time counts from the moment the run first reached `running` (a draft
  that sat in `planned` for a week did not run for a week) and freezes at
  `closedAt` once sealed.
- Added `src/routes/experiment.tsx` and `ExperimentDeck.tsx` — identity, stage
  rail, live clock, reagent chips, timeline and artefacts. Every editing control
  disables once the run is sealed.
- Sealing a preparation on the Prep Deck now files the record against the active
  run, so the operator does not record the same thing twice.
- Lab Notes gained a link-to-run action. It hides when there is no run: a control
  that can never do anything is worse than no control.
- 17 tests over the stage rail, elapsed time and the event log.

### Visual identity

- Real fonts, loaded from npm via `@fontsource` and bundled: Press Start 2P for
  display, JetBrains Mono for body and data. The pixel look no longer depends on
  what the operator happens to have installed.
- Rebuilt the type scale into six deliberate steps and raised the body size —
  the interface was rendering long reagent names at a size that dared you to
  read them.
- Reduced texture: scanlines and noise pulled back to where they read as
  atmosphere rather than interference, and the radius contradictions removed so a
  pixel corner is a pixel corner everywhere.
- Deduped the design tokens. Several colours existed twice under different names
  and had already begun to drift apart.
- Fixed text contrast throughout; the dimmest muted tone was failing against the
  panel background.

### Accessibility

- Keyboard focus is visible again on every interactive control — it had been
  suppressed globally by a reset and never restored.
- Added a skip link to the main content.
- The Command Palette was missing four routes that had shipped without it
  (Experiment, Prep Deck, Inventory, Sealed Records).

### Fixes

- The asset probe reported success on any HTTP response, so a server returning an
  HTML error page counted as a loaded sprite. It now checks the content type, and
  the phantom PNG entries it had been masking are gone.
- Swapped the hand-rolled icon set for `lucide-react`, which the project already
  depended on.
- The experiment timeline scrolled a sentinel into view on mount, which walks
  every scrollable ancestor and slid the page header under the top bar.
- `ArcanePanel`'s serial number sits inside the padding band, so a panel whose
  content reached its bottom edge crowded the serial. The band is reserved now.
- Prep Deck and Experiment Deck columns size to their own content instead of
  stretching to match the tallest neighbour, which had been leaving ~100px of
  empty panel under the shorter one.
- Dropped the vestigial flat `Experiment` type from `stores.ts`. It had no
  consumers, and its storage key was singular, so old data is ignored rather than
  misread by the new module.

### Elsewhere

- Full EN/PT translation of M-04 — still no loose string in a component.
- Updated version to 0.8.0.

## 0.7.0 — Prep Deck & Sealed Records

The release where Molaris stops being a set of calculators and becomes a bench
workflow: `TARGET → RECIPE → EXECUTION → SEALED RECORD`.

### Engines

- Added `src/lib/chemistry/concentration.ts` — converts molarity, % m/m, % v/v, ppm,
  ppb, normality and molality into mol/L, reporting each premise it had to assume
  (density of the solution, density of the solute, the aqueous default of 1 g/mL,
  the equivalents used) instead of hiding it. HCl 37% m/m at d = 1.19 g/mL resolves
  to 12.077 mol/L.
- Added `src/lib/chemistry/glassware.ts` — a Class A catalogue with real tolerances:
  volumetric flasks (10–2000 mL), volumetric pipettes (1–50 mL), burettes, graduated
  cylinders and micropipettes. `selectFlask` and `selectTransferDevice` pick the right
  vessel or refuse a volume that cannot be delivered honestly.
- Added `src/lib/chemistry/uncertainty.ts` — root-sum-of-squares propagation over the
  tolerances of the glassware and balance actually used, so a preparation reports a
  true `0.1000 ± 0.0003 mol/L` (5 mL Class A pipette into a 500 mL Class A flask)
  derived from instruments rather than a digit count. Each source also carries its
  share of the combined variance, which the UI draws as a budget bar: you can see
  which instrument dominates the error.
- Added `src/lib/chemistry/prep.ts` — the solution-preparation engine. From a solid it
  computes `m = C · V · MM / purity` (250 mL of 0.5 M NaOH from a 97% reagent → 5.1543 g),
  using the **hydrate** molar mass when the bottle is a hydrate while keeping the moles on
  the anhydrous basis (100 mL of 0.1 M CuSO₄ from the pentahydrate → 2.4968 g). From a
  stock it converts the label into mol/L and reuses `solveDilution`. When the volume to
  transfer is not pipettable it switches to a serial-dilution route rather than asking
  for 0.04 mL.
- Added `src/lib/chemistry/ghs.ts` — a local hazard dataset for common bench reagents:
  GHS pictograms, condensed H/P statements, and the traits the engine acts on
  (hygroscopic, deliquescent, efflorescent, light-sensitive, volatile, oxidizer, toxic,
  strongly exothermic, requires standardization). No network, no API — a versioned data
  file, in the spirit of `src/data/elements.ts`.
- 18 preparation warnings, each with severity: acid-into-water ordering, exotherms,
  hygroscopy, below-minimum-weighable mass, non-standard flask, inexact transfer,
  hydrate basis, purity correction, and high propagated uncertainty.

### Inventory

- Added `src/lib/inventory.ts` (`molaris.inventory.v1`) — a persisted reagent shelf.
  Picking a bottle pre-fills purity, density and stock concentration; sealing a
  preparation draws the bottle down by what was actually used.
- The shelf raises its own warnings: expired lot, expiring soon, insufficient stock,
  low stock, a bottle open too long, and a missing expiry date.
- Added `src/routes/inventory.tsx` and `ReagentShelf.tsx` — a grid of bottles with
  visual fill level, expiry badges and GHS pictograms drawn in the house pixel style.

### Sealed records

- Added `src/lib/bench-record.ts` (`molaris.records.v1`) — every sealed preparation
  becomes an immutable record: inputs, result, engine versions, timestamp, lot
  consumed, and a **SHA-256 digest** of the canonicalized payload via `crypto.subtle`.
  Canonicalization sorts keys recursively, drops `undefined` and rejects non-finite
  numbers, so the same preparation always hashes the same way.
- Added `src/routes/records.tsx` and `RecordsLedger.tsx` — the sealed ledger, with
  re-verification against the stored digest, export to Markdown and JSON, and import.
  A record whose contents no longer match its seal is shown as broken, not silently
  accepted.

### Prep Deck

- Added `src/routes/prep.tsx` and `PrepDeck.tsx` — target, source and recipe in three
  instrument panels, plus `RecipeCard.tsx`: every step illustrated with its glassware
  sprite, its tolerance, and a risk band when a warning applies.

### Pixel art

- **GLIM now reacts.** The lab familiar gained five states — `idle`, `thinking`,
  `alert`, `pleased`, `hazard` — with eyes, mouth, aura colour and accents changing.
  It goes to hazard when you build an acid dilution and is pleased when the record
  seals. A character instead of an ornament, with an `aria-live` caption so the
  reaction is not purely visual.
- Added pixel glassware sprites (volumetric flask, pipette, burette, beaker,
  graduated cylinder, spatula, watch glass) and the nine GHS pictograms drawn in the
  house `crispEdges` style.
- Added a CRT boot sequence on the desktop build: scanlines, `MOLARIS BENCH OS`, and
  the engines reporting in. Desktop only, once per launch, and skipped entirely under
  Reduce Motion.

### Elsewhere

- Full EN/PT translation of every new module — the project still has no loose string
  in a component.
- The Overview hero now states the thesis instead of counting instruments.
- Updated version to 0.7.0.

## 0.6.0 — Ionic Equations & a Living Lab

- Extended the molecular equation balancer to accept charged species (`Fe^2+`, `SO4^2-`,
  `Cr2O7^2-`) and conserve charge as an extra row in the linear system, alongside atoms.
- Added a charge ("±") row to the element-conservation table, shown only when a species
  in the equation carries a charge.
- Fixed species splitting so a charge symbol glued to a formula (`Na+`) is no longer
  mistaken for the `+` equation separator.
- Taught the stoichiometry engine to cost charged species by their neutral-atom mass.
- Added significant-figure counting and propagation (`src/lib/chemistry/significant-figures.ts`)
  and a "measured precision" readout on Dilution, Ideal Gas and Stoichiometry results.
- Wired up inline timer renaming (the store already supported it; the UI didn't expose it).
- Fixed a layout bug in the density-toggle switches where the knob had no base position
  and rendered outside the track.
- Redesigned the lab companion as a proper pixel-art creature (expressive eyes, blush,
  a small smile) living in a glowing "specimen jar," instead of a small icon stuck in a
  corner.
- Added a hand-drawn pixel bitmap wordmark for the MOLARIS logotype.
- Added a subtle animated ambient-glow layer behind the whole app shell, and rebalanced
  panel variants on the Overview page so panels read as distinct instruments rather than
  repeated boxes.
- Expanded the deterministic automated suite to 154 tests.
- Updated version to 0.6.0.

## 0.5.0 — Dilution, Gas & Redox

- Added a dilution engine (C1V1 = C2V2) that solves for any of the four variables.
- Added an ideal-gas engine (PV = nRT) with atm/kPa/mmHg, L/mL and K/°C unit conversion.
- Added a redox half-reaction balancer using the ion-electron method: balances oxygen with
  water, hydrogen with H+ (acidic) or H2O/OH- (basic), and charge with electrons, then
  combines both half-reactions into a full balanced ionic equation.
- Added unambiguous ionic-species parsing (`Fe^2+`, `SO4^2-`, `Cr2O7^2-`, bare `Cl-`/`Na+`).
- Wired Dilution and Ideal Gas into the Calculators page as ready instruments.
- Added a Molecular/Redox mode toggle to the Equations page.
- Added a full English/Portuguese interface with a persisted language preference, a
  language switcher in Settings and a quick toggle in the top bar. Language defaults to
  the device locale on first run.
- Added pixel-art icon accents (flask, thermometer, spark) to the new instrument panels.
- Fixed a stale hardcoded version number (0.1.0) shown in the Workspace menu.
- Expanded the deterministic automated suite to 138 tests.
- Updated version to 0.5.0.

## 0.4.0 — Stoichiometry Bench

- Added a pure TypeScript stoichiometry engine built on the existing balancer and molar-mass engine.
- Added mol, mmol, g and kg measurement conversions without rounding intermediate values.
- Added multi-reagent limiting analysis, co-limiting detection and excess material calculations.
- Added theoretical recovery, actual yield and percent-yield calculations.
- Added explicit assumptions when unmeasured reactants are treated as excess.
- Added validation for invalid, duplicate, non-reagent and non-finite measurements.
- Added a responsive reagent bench, target channel, calculation ledger and reusable local history.
- Added a real Overview record count backed by versioned local state.
- Added an original transparent four-frame pixel-art transmutation apparatus.
- Added low-frame sprite animation that fully respects Reduce Motion.
- Expanded the deterministic automated suite to 99 tests.
- Updated version to 0.4.0.

## 0.3.1 — Visual Identity Pass

- Established the "pixel alchemy laboratory" visual identity.
- Updated color palette: deeper blues, warmer copper, cooler cyan, violet accent.
- Evolved ArcanePanel with instrument, ledger, monitor, cartridge, specimen, terminal variants.
- Transformed sidebar into an instrument rack with module tags and status lamps.
- Redesigned TopBar as an instrument frame with integrated status.
- Enhanced ReactionCore with calibration ring, pixel segments, measurement marks.
- Added Molaris flask logo SVG.
- Added mass bars for molar-mass composition display.
- Added brushed-metal, copper-rail, instrument-glow textures.
- Added step-based animations: lamp-pulse, bubble, sparkle, blink.
- Updated all panels with instrument-style shadows and copper corner marks.
- Updated text personality: SAMPLE LABELS, BENCH RECORD, MASS ANALYSIS, etc.
- Normalized user-provided equation coefficients without duplicating them in output.
- Added explicit validation for zero, negative and decimal equation coefficients.
- Expanded the complete automated suite to 74 tests.
- Updated version to 0.3.1.

## 0.3.0 — Chemical Equation Balancer

- Implemented a deterministic chemical equation balancer using exact BigInt linear algebra.
- Added Gaussian elimination with rational arithmetic for null-space computation.
- Supports arrows: ->, =>, =, →, ⇌.
- Accepts parentheses, brackets, hydrates and user-provided coefficients.
- Normalizes user coefficients to smallest integer ratio.
- Validates element conservation with side-by-side comparison.
- Added calculation history with reuse, copy and clear actions.
- Updated Command Palette with New Equation action.
- Updated Overview to reflect three READY engines.
- Added 23 equation-balancer tests (71 total).
- Updated version to 0.3.0.

## 0.2.0 — Molar Mass Core

- Added complete 118-element periodic dataset with IUPAC 2021 standard atomic weights.
- Implemented a recursive-descent chemical formula parser with Unicode subscript support.
- Added molar-mass calculator with composition breakdown, mass percentages and reference-isotope warnings.
- Replaced the sample periodic table with a full 18-column grid including lanthanides and actinides.
- Added element search by name, symbol and atomic number.
- Added keyboard navigation and ARIA labels to the periodic table.
- Added calculation history with reuse, copy and clear actions.
- Updated the Command Palette with Molar Mass, Periodic Table and New Formula actions.
- Updated the Overview to reflect READY engines and 118-element dataset status.
- Added Vitest test suite for formula parsing and molar-mass calculations.
- Updated version to 0.2.0.

## 0.1.0 — Foundation

- Established the React, Vite and TypeScript client-side renderer.
- Added the isolated Electron desktop shell and native window controls.
- Introduced the Arcane Lab visual system and responsive application shell.
- Added hash-based navigation and the keyboard command palette.
- Added density and reduced-motion preferences.
- Marked unfinished chemistry engines as planned instead of simulating results.
- Removed remote fonts, hosted services and runtime network dependencies.
- Added lint, typecheck and production-build validation.
