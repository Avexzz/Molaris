<p align="center">
  <img src="./docs/molaris-cover.svg" width="100%" alt="Molaris — offline chemistry calculator and pixel-art laboratory" />
</p>

<h1 align="center">Molaris</h1>

<p align="center">
  <strong>An offline chemistry calculator and Electron desktop laboratory for molar mass, stoichiometry, equation balancing, dilution, gas laws and redox.</strong>
</p>

<p align="center">
  <a href="https://github.com/Avexzz/Molaris/actions/workflows/quality.yml">
    <img src="https://github.com/Avexzz/Molaris/actions/workflows/quality.yml/badge.svg" alt="Molaris quality checks" />
  </a>
  <img src="https://img.shields.io/badge/version-0.6.0-c78657?style=flat-square" alt="Molaris version 0.6.0" />
  <img src="https://img.shields.io/badge/tests-154-64e6df?style=flat-square" alt="154 deterministic chemistry tests" />
  <img src="https://img.shields.io/badge/runtime-Electron-8b78c6?style=flat-square" alt="Electron desktop application" />
  <img src="https://img.shields.io/badge/data-local_only-66c59a?style=flat-square" alt="Local-only offline data" />
  <img src="https://img.shields.io/badge/languages-EN_%2F_PT-d8c7a7?style=flat-square" alt="English and Portuguese interface" />
</p>

<p align="center">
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

Molaris turns common chemistry calculations into a focused local workbench.
It combines deterministic calculation engines, visible worked steps and a
searchable 118-element periodic table inside a distinctive pixel-alchemy
interface — now joined by GLIM, a small pixel-art lab familiar living in a
glowing specimen jar.

There are no accounts, cloud dependencies, remote fonts, analytics or
simulated answers. The application and its calculation history remain usable
without an internet connection.

## Why Molaris?

- **One chemistry workbench:** formulas, reactions, stoichiometry, solutions,
  gases and redox calculations live in the same interface.
- **Auditable results:** engines expose conversions, coefficients, limiting
  reagents and intermediate reasoning instead of returning only a final value.
- **Local-first desktop design:** data is stored on the device and the renderer
  is packaged through an isolated Electron shell.
- **Built for learning and practical work:** useful to chemistry students,
  teachers, laboratory learners and developers exploring scientific software.
- **An interface with a point of view:** dark instrument panels, copper rails,
  cyan status lights and original low-frame pixel art replace the usual generic
  calculator layout.

## Chemistry instruments

| Instrument                     | What it solves                  | Notable capabilities                                                                                                        |
| ------------------------------ | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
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

## Current release — 0.6.0

The equation balancer now conserves charge as well as atoms, so full ionic
equations (`Ag^+ + Cl^- -> AgCl`) balance directly instead of requiring a
half-reaction split. Dilution, Ideal Gas and Stoichiometry show a
measured-precision readout based on the significant figures you actually
typed, and the lab has a resident: GLIM, living in a glowing specimen jar on
the Overview page.

The chemistry suite contains **154 deterministic tests**, executed on every
push and pull request through GitHub Actions.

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

Molaris is designed to work without an internet connection. Preferences and
calculation history are stored locally. The application does not require
authentication, a remote database, telemetry, cloud synchronization or an
external API.

## Roadmap

- Multi-species half-reaction balancing
- Broader original pixel-art scene variety and instrument animations
- More stable laboratory notes and reaction timers

## Português

O **Molaris** é um aplicativo desktop offline de química para Windows, com
calculadora de massa molar, balanceamento de equações químicas e iônicas,
estequiometria, reagente limitante, rendimento, diluição, lei dos gases
ideais, reações redox e tabela periódica completa. A interface está
disponível em português e inglês, e os dados permanecem armazenados
localmente no computador.

## Release history

See [CHANGELOG.md](./CHANGELOG.md) for the complete build history.

<p align="center">
  <img src="./docs/pixel-divider.svg" width="78%" alt="" />
</p>

<p align="center">
  <sub>Local chemistry, visible reasoning, no cloud required.</sub>
</p>
