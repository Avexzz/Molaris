<p align="center">
  <img src="./docs/molaris-cover.svg" width="100%" alt="Molaris — Arcane Lab OS" />
</p>

<p align="center">
  <a href="https://github.com/Avexzz/Molaris/actions/workflows/quality.yml">
    <img src="https://github.com/Avexzz/Molaris/actions/workflows/quality.yml/badge.svg" alt="Quality checks" />
  </a>
  &nbsp;
  <code>v0.1.0</code>
  &nbsp;
  <code>LOCAL FIRST</code>
  &nbsp;
  <code>WINDOWS</code>
</p>

<p align="center">
  A local desktop workbench for chemistry, designed like a restrained
  retrofuturist laboratory instrument.
</p>

---

## Foundation release

`0.1.0` is deliberately the interface shell. It establishes the desktop frame,
visual language and module architecture without presenting unfinished chemistry
engines as working tools.

| Available now | Queued for the next phase |
| --- | --- |
| Vite client-side application | Molar-mass and formula parser |
| Frameless Electron window | Equation balancing |
| Local navigation and command palette | Stoichiometry and dilution |
| Density and reduced-motion preferences | Stable notes and reaction timers |
| Offline architecture and local state | Original pixel-art asset set |

## Interface DNA

Molaris uses graphite instrument panels, bone-white type, copper controls and
cyan status light. The visual system is intentionally compact: sharp edges,
technical labels, subtle scanlines and low-cost CSS motion.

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
npm run build
```

Every push and pull request runs the same checks through GitHub Actions.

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
public/            local static assets
src/components/    application shell and visual primitives
src/lib/           local state, preferences and desktop bridge
src/routes/        instrument modules
src/styles.css     palette, density system, textures and motion
```

The renderer uses `contextIsolation: true`, `nodeIntegration: false` and a
narrow IPC bridge for window and file operations. Navigation uses hash history
so packaged routes work from `file://`.

## Data and privacy

Molaris is designed to keep workspace data on the device. Preferences and
prototype state use versioned local storage. There is no authentication,
database, telemetry or required network connection.

## Release notes

See [CHANGELOG.md](./CHANGELOG.md) for the public build history.
