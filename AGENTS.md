# Scorestorm

TypeScript pnpm monorepo for music notation rendering and editing.

## Packages

- `packages/core` — Score model (`src/model`), commands (`src/commands`), graphical layout (`src/graphical`), page/horizontal layouts (`src/layouts`), and `RenderManager.ts`.
- `packages/musicxml-importer` — MusicXML/MNX import via `mnxconverter` (companion repo at `~/projects/mnxconverter-ts`).
- `packages/svg-renderer` / `packages/canvas-renderer` — `IRenderer` implementations.
- `full-featured-editor` — React + Mantine + Tabler icons editor app (Vite).
- `e2e` — Playwright visual regression tests (0-tolerance PNG snapshots).

## Architecture

- **Render pipeline (`RenderManager.render`)**: `buildGraphical()` -> `calculateLineBreaks()` -> `calculateXPositions()` -> `calculatePageBreaks()` -> `renderPage()`.
- **Coordinates & units**:
  - `settings.unit = fontSize / 4` (1 staff space).
  - `verticalShift` is in staff spaces relative to the middle staff line (positive = downward; 1 diatonic step = `0.5`).
  - `barlineHeight = 4 * unit + staffLineThickness`; `midStave = barlineHeight / 2`.
- **Mutations**: All model changes go through `ICommand` (`execute` / `undo` / `redo`).

## Commands

- Build / lint / test (from repo root): `pnpm build`, `pnpm lint`, `pnpm test`
  - Core unit tests only: `pnpm --filter @score-storm/core test` (or `cd packages/core && npx vitest --run`).
  - Vitest globals (`describe`, `it`, `expect`) are enabled, but import `vi` explicitly from `"vitest"` to satisfy ESLint `no-undef`.
- E2E tests (from repo root):
  - Full suite: `pnpm e2e`
  - Single spec: `pnpm --filter e2e e2e -- --project=features tests/features/<name>.spec.ts`
  - If Playwright reports missing browsers, prefix with `PLAYWRIGHT_BROWSERS_PATH="$HOME/Library/Caches/ms-playwright"` (only needed when the shell overrides this env var, e.g. in agent sandboxes).
  - Note: `chromium-canvas` (`default-score.spec.ts`) has an occasional flake; re-run if it fails alone.

## Workflow & Guardrails

- **Git**: Do not run `git commit` or `git push` — the user commits manually (Conventional Commits).
- **Snapshots**: Never run Playwright `--update-snapshots` without explicit user approval.
- **Formatting**: Several existing files are not Prettier-clean; do not reformat untouched lines.
- **Tests**: Keep unit tests focused on what was asked or directly changed; avoid speculative test files.
