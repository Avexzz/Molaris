<p align="center">
  <img src="./docs/molaris-cover.svg" width="100%" alt="Molaris — offline chemistry calculator and pixel-art laboratory" />
</p>

<h1 align="center">Molaris</h1>

<p align="center">
  <strong>An offline chemistry bench OS. Declare the solution you need; get the procedure for the bottle you actually own, with a real ± and a sealed record.</strong>
</p>

<p align="center">
  <a href="https://github.com/Avexzz/Molaris/actions/workflows/quality.yml">
    <img src="https://github.com/Avexzz/Molaris/actions/workflows/quality.yml/badge.svg" alt="Molaris quality checks" />
  </a>
  <img src="https://img.shields.io/badge/version-0.8.0-c78657?style=flat-square" alt="Molaris version 0.8.0" />
  <img src="https://img.shields.io/badge/tests-308-64e6df?style=flat-square" alt="308 deterministic chemistry tests" />
  <img src="https://img.shields.io/badge/runtime-Electron-8b78c6?style=flat-square" alt="Electron desktop application" />
  <img src="https://img.shields.io/badge/data-local_only-66c59a?style=flat-square" alt="Local-only offline data" />
  <img src="https://img.shields.io/badge/languages-EN_%2F_PT-d8c7a7?style=flat-square" alt="English and Portuguese interface" />
</p>

<p align="center">
  <a href="#the-problem">The problem</a>
  ·
  <a href="#the-prep-deck">Prep Deck</a>
  ·
  <a href="#the-experiment">Experiment</a>
  ·
  <a href="#chemistry-instruments">Instruments</a>
  ·
  <a href="#quick-start">Quick start</a>
  ·
  <a href="#desktop-build">Desktop build</a>
  ·
  <a href="#architecture">Architecture</a>
  ·
  <a href="#português">Português</a>
</p>

<p align="center">
  <img src="./docs/pixel-divider.svg" width="78%" alt="" />
</p>

## The problem

An analyst needs 500 mL of 0.1 mol/L HCl. On the shelf there is a bottle of
37% m/m, d = 1.19 g/mL. To reach the volume to pipette they have to convert
% m/m plus density into molarity, apply `C₁V₁ = C₂V₂`, pick glassware whose
tolerance is good enough for the number of digits they are about to claim,
remember that the acid goes into the water and never the reverse, and copy the
whole thing into a notebook by hand.

That is done on paper or in a spreadsheet. It is a daily source of error and
rework, and it leaves no auditable trail.

Molaris runs that whole path:

```text
TARGET  ─▶  RECIPE  ─▶  EXECUTION  ─▶  SEALED RECORD
```

You declare what you want. It builds the procedure from the bottle that
actually exists on your shelf, tells you what can go wrong, propagates the
uncertainty of the instruments you will really use, and seals the result with
a SHA-256 digest so a result cannot be quietly edited after the fact.

## The Prep Deck

**Target.** Volume, concentration, unit — mol/L, % m/m, % v/v, ppm, ppb,
normality or molality — and the balance you will weigh on.

**Source.** A bottle picked off the inventory, or entered by hand. A solid with
a purity, optionally a hydrate. A stock solution with a label concentration and
a density.

**Recipe.** The engine picks the route:

- **From a solid** — `m = C · V · MM / purity`. When the bottle is a hydrate it
  weighs against the **hydrate** molar mass while keeping the moles on the
  anhydrous basis, and says so.
- **From a stock** — converts the label into mol/L (37% m/m at d = 1.19 g/mL
  resolves to 12.077 mol/L) and solves the dilution.
- **Serial dilution** — when the volume to transfer is not pipettable, it
  refuses to ask for 0.04 mL and lays out the intermediate steps instead.

Each step carries its glassware, its Class A tolerance, and a risk band when a
warning applies. Eighteen warnings are modelled, from acid-into-water ordering
and exotherms to hygroscopy, sub-weighable masses and non-standard flasks.

**A true ±.** Not a digit count — root-sum-of-squares propagation over the real
tolerances of the flask, the pipette and the balance. A 5 mL Class A pipette
(± 0.015 mL) into a 500 mL Class A flask (± 0.20 mL) gives
`0.1000 ± 0.0003 mol/L`. The deck also draws the variance budget, so you can see
which instrument dominates the error instead of guessing — here the pipette owns
98% of it, and buying a better flask would change nothing.

**Sealed record.** Sealing the preparation writes an immutable entry: inputs,
result, engine versions, timestamp, lot consumed, and a SHA-256 digest of the
canonicalized payload. The bottle is drawn down by exactly what was used. The
ledger re-verifies any record against its stored seal and marks a broken one as
broken. Export to Markdown or JSON; re-import and the hash still has to match.

## The experiment

Everything above is a calculator: numbers in, answer out, answer gone when you
navigate away. That is fine for a molar mass and useless for what a bench
actually produces — a run, with an objective declared before the first weighing
and a trail behind it.

An experiment carries a stage that only moves forward:

```text
PLANNED  ─▶  PREP  ─▶  RUNNING  ─▶  REVIEW  ─▶  SEALED
```

and an append-only event log beneath it. Stage changes, observations you type at
the bench, reagents added, notes filed, records sealed — each one timestamped,
in order, never edited.

Artefacts are held by **reference**, not copied. A lab note linked to a run is
still the note: edit it later and the run reads the new text. A sealed record
attached to a run stays frozen because sealing froze it, not because the run
hid it. Sealing a preparation on the Prep Deck files it against whichever run is
active, so nothing is recorded twice.

Once a run reaches `sealed` it is history: every editing control disables, and
the elapsed clock stops at the moment of sealing rather than counting forever.

## Chemistry instruments

| Instrument                     | What it solves                  | Notable capabilities                                                                                                        |
| ------------------------------ | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| **Experiment log**             | A run from objective to seal    | Forward-only stages, append-only event log, live elapsed clock, notes and sealed records held by reference                  |
| **Prep Deck**                  | Target solution → procedure     | Concentration conversion, Class A glassware selection, propagated uncertainty, 18 safety warnings, serial-dilution fallback |
| **Reagent shelf**              | What is actually in the lab     | Purity, density, lot, expiry, stock concentration, GHS pictograms, drawn down when a preparation is sealed                  |
| **Sealed ledger**              | Traceability                    | SHA-256 digest over a canonicalized payload, re-verification, Markdown and JSON export and import                           |
| **Molar mass calculator**      | Molecular and formula mass      | Recursive formula parser, Unicode subscripts, composition and mass percentage                                               |
| **Chemical equation balancer** | Molecular and ionic equations   | Exact rational linear algebra, charge conservation for ionic species, smallest integer coefficients                         |
| **Stoichiometry calculator**   | Reagent-to-product calculations | Multiple measured reagents, limiting/co-limiting reagent, excess, theoretical and percent yield, measured-precision readout |
| **Dilution calculator**        | `C₁V₁ = C₂V₂`                   | Solves for any variable, examples, local history and measured-precision readout                                             |
| **Ideal gas calculator**       | `PV = nRT`                      | atm/kPa/mmHg, L/mL and K/°C conversions, measured-precision readout                                                         |
| **Redox balancer**             | Ionic half-reactions            | Ion-electron method with acidic and basic medium support                                                                    |
| **Periodic table**             | All 118 chemical elements       | Search by name, symbol or atomic number, keyboard navigation and element details                                            |

<p align="center">
  <img src="./docs/transmutation-apparatus.png" width="240" alt="Original Molaris four-frame pixel-art transmutation apparatus" />
</p>

## GLIM

The lab familiar is not decoration. GLIM has five states — idle, thinking,
alert, pleased, hazard — and reacts to what is on the bench: it goes to hazard
when you build a concentrated acid dilution, thinks while the seal is being
computed, and is pleased when the record is filed. The reaction carries an
`aria-live` caption, so it is never information conveyed by pixels alone.

The desktop build opens with a CRT boot sequence — scanlines, `MOLARIS BENCH OS`,
the engines reporting in. Desktop only, once per launch, and skipped entirely
under Reduce Motion.

## Current release — 0.8.0

0.7.0 gave the bench a workflow. 0.8.0 gives it a **run** to hang that workflow
on: an experiment with forward-only stages (`planned → prep → running → review →
sealed`), an append-only event log, and notes and sealed records held by
reference rather than copied — a note edited later still reads correctly from the
run, and a sealed record stays frozen because sealing froze it. Sealing a
preparation files it against the active run automatically.

The release also ships the visual identity properly: real pixel fonts bundled
from npm instead of a CSS stack hoping something was installed, a six-step type
scale, deduped design tokens, and keyboard focus that is visible again on every
control.

The suite contains **308 deterministic tests**, executed on every push and pull
request through GitHub Actions. Anchor cases are verifiable by hand: HCl 37% m/m
at d = 1.19 → 12.077 M; solid NaOH at 97% for 250 mL of 0.5 M → 5.1543 g;
CuSO₄·5H₂O for 100 mL of 0.1 M → 2.4968 g.

## Quick start

### Requirements

- Node.js 22 or newer
- npm

### Browser renderer

```bash
git clone https://github.com/Avexzz/Molaris.git
cd Molaris
npm install
npm run dev
```

Open `http://127.0.0.1:8080`.

### Electron development

Keep the renderer running and start the desktop shell in another terminal:

```bash
npm run dev:electron
```

The native window controls are exposed only inside Electron.

## Desktop build

Create an unpacked desktop application:

```bash
npm run build:dir
```

Build the Windows package:

```bash
npm run build:win
```

The Windows target uses `electron-builder`. Packaging is best performed on
Windows or a Windows CI runner.

## Validate the project

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

## Architecture

| Layer             | Technology                   | Responsibility                                                      |
| ----------------- | ---------------------------- | ------------------------------------------------------------------- |
| Renderer          | React 19, TypeScript, Vite 8 | Client-side interface and instrument modules                        |
| Routing           | TanStack Router              | Hash-based navigation compatible with `file://`                     |
| Desktop           | Electron 39                  | Frameless local application shell                                   |
| Security boundary | Isolated preload + IPC       | Window and file operations without exposing Node.js to the renderer |
| Styling           | Tailwind CSS 4 + project CSS | Density system, instrument panels, textures and reduced motion      |
| Validation        | Vitest, ESLint, TypeScript   | Deterministic chemistry tests and project quality checks            |
| Storage           | Versioned `localStorage`     | Preferences and calculation history                                 |

```text
electron/          main process and isolated preload bridge
public/            local static assets and pixel-art sprites
src/components/    application shell, instruments and visual primitives
src/data/          complete 118-element periodic dataset
src/lib/chemistry/ deterministic chemistry engines
src/lib/           local state, preferences, i18n and desktop bridge
src/routes/        application modules
src/styles.css     palette, density system, textures and motion
```

The Electron window uses `contextIsolation: true`, `nodeIntegration: false`
and a narrow IPC bridge. Navigation uses hash history so packaged routes work
from `file://`.

## Offline data and privacy

Molaris is designed to work without an internet connection. Preferences,
inventory, sealed records and calculation history are stored locally in the
browser's `localStorage`. The application does not require authentication, a
remote database, telemetry, cloud synchronization or an external API.

All chemistry engines are deterministic: the same inputs always produce the same
result, verified by 308 automated tests.

## Roadmap

**Phase 2 — v0.9.0 "Simulation Deck"**

- Titration engine: pH curves solved by charge + mass balance for any
  acid-base pair, with automatic indicator suggestion
- Kinetics engine: RK4 integration for 0/1/2 and consecutive reactions,
  Arrhenius, and time-to-conversion
- Equilibrium engine: ICE table solved by Newton-Raphson, quotient Q and
  Le Chatelier shift direction
- Beer-Lambert: calibration curve from serial dilution, LOD/LOQ, and inverse
  reading with uncertainty
- CRT-style plotting in SVG without a charting library

**Phase 3 — Polish**

- `docs/ARCHITECTURE.md` with the dependency graph between engines
- `CONTRIBUTING.md` and `SECURITY.md`
- A recorded walkthrough of the Prep Deck for the README

## Português

O **Molaris** é um sistema operacional de bancada, offline, para química. Você
declara a solução que precisa — 500 mL de HCl 0,1 mol/L — e ele monta o
procedimento a partir do frasco que existe de verdade na sua prateleira: 37% m/m
com d = 1,19 g/mL viram 12,077 mol/L, ele escolhe a vidraria Classe A adequada,
propaga a incerteza real dos instrumentos (`0,1000 ± 0,0003 mol/L`), avisa que
ácido vai na água e nunca o contrário, desconta o frasco, e sela o registro com
um resumo SHA-256 que prova que o resultado não foi editado depois.

Também inclui calculadora de massa molar, balanceamento de equações químicas e
iônicas, estequiometria com reagente limitante e rendimento, diluição, lei dos
gases ideais, reações redox e tabela periódica completa. A interface está
disponível em português e inglês, e todos os dados permanecem armazenados
localmente no computador.

A partir da versão 0.8.0 existe também o **registro de experimento**: um
experimento com etapas que só avançam (planejado → preparo → em curso → revisão
→ selado) e um registro de eventos só de acréscimo. As notas de laboratório e os
registros selados ficam presos ao experimento por referência, não por cópia — uma
nota editada depois continua sendo lida corretamente pelo experimento, e um
registro selado permanece congelado porque o selo o congelou. Selar um preparo na
bancada o arquiva automaticamente no experimento ativo.

## License

MIT — see [LICENSE](./LICENSE).

## Release history

See [CHANGELOG.md](./CHANGELOG.md) for the complete build history.

<p align="center">
  <img src="./docs/pixel-divider.svg" width="78%" alt="" />
</p>

<p align="center">
  <sub>Local chemistry, visible reasoning, no cloud required.</sub>
</p>
