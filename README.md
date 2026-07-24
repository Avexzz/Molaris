<p align="center">
  <img src="./docs/molaris-cover.svg" width="100%" alt="Molaris — a tiny pixel laboratory" />
</p>

<p align="center">
  <a href="https://github.com/Avexzz/Molaris/actions/workflows/quality.yml">
    <img src="https://github.com/Avexzz/Molaris/actions/workflows/quality.yml/badge.svg" alt="Quality checks" />
  </a>
  &nbsp;
  <code>v0.4.0</code>
  &nbsp;
  <code>LOCAL FIRST</code>
  &nbsp;
  <code>WINDOWS</code>
</p>

<p align="center">
  A tiny offline chemistry workbench built like a cozy midnight laboratory.
</p>

<p align="center">
  <img src="./docs/pixel-divider.svg" width="78%" alt="" />
</p>

## Stoichiometry, now measured instead of mocked

`0.4.0` adds a real stoichiometry bench on top of the molar-mass and equation
engines. It accepts one or more measured reagent feeds, finds the limiting
reagent, reports excess material, calculates theoretical recovery and can
compare it with an actual yield.

<p align="center">
  <img src="./docs/transmutation-apparatus.png" width="240" alt="Original Molaris pixel-art transmutation apparatus" />
</p>

| Available now                          | Queued for the next phase        |
| -------------------------------------- | -------------------------------- |
| Molar-mass formula calculator          | Dilution calculator              |
| Complete 118-element periodic table    | Ideal gas calculator             |
| Chemical equation balancer             | Redox balancing (half-reactions) |
| Stoichiometry and limiting reagents    | Extended ionic reactions         |
| Theoretical and percent yield          | Measurement uncertainty          |
| Element search and keyboard navigation | Stable notes and reaction timers |
| Versioned local calculation history    |                                  |
| Original four-frame pixel apparatus    |                                  |
| Vite client-side application           |                                  |
| Frameless Electron window              |                                  |
| Density and reduced-motion preferences |                                  |
| Offline architecture and local state   |                                  |

## Interface DNA

Molaris pairs a dark laboratory instrument interface with original pixel-art
specimens. Graphite panels, bone-white type, copper controls and cyan status
lights keep it technical without turning it into a generic dashboard.

The repository does not ship remote fonts, analytics, accounts, cloud sync or
simulated chemical answers.

## Run the renderer

```bash
npm install
npm run dev
```

The browser fallback opens at `http://127.0.0.1:8080`.

## Run the desktop shell

Keep the renderer running, then open a second terminal:

```bash
npm run dev:electron
```

Desktop window controls only appear inside Electron.

## Validate the project

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

The current suite contains 99 deterministic tests. Every push and pull request
runs the same checks through GitHub Actions.

## Package for Windows

```bash
npm run build:dir
npm run build:win
```

`build:dir` creates an unpacked desktop build. `build:win` creates the Windows
installer through electron-builder and is best run on Windows or a Windows CI
runner.

## Architecture

```text
electron/          main process and isolated preload bridge
public/            local static assets and the four-frame apparatus sprite
src/components/    application shell and visual primitives
src/data/          periodic table dataset (118 elements)
src/lib/           local state, preferences, desktop bridge and chemistry engine
src/routes/        instrument modules
src/styles.css     palette, density system, textures and motion
```

The renderer uses `contextIsolation: true`, `nodeIntegration: false` and a
narrow IPC bridge for window and file operations. Navigation uses hash history
so packaged routes work from `file://`.

## Data and privacy

Molaris is designed to keep workspace data on the device. Preferences,
calculation history and periodic data are stored locally. There is no
authentication, database, telemetry or required network connection.

## Release notes

See [CHANGELOG.md](./CHANGELOG.md) for the public build history.

<p align="center">
  <img src="./docs/pixel-divider.svg" width="78%" alt="" />
</p>
