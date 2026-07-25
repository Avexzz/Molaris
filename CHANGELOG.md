# Changelog

All notable public changes to Molaris are recorded here.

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
