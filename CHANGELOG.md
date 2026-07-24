# Changelog

All notable public changes to Molaris are recorded here.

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
