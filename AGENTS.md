# AGENTS.md

## Critical Rules

- **NEVER commit without explicit user approval** - Always wait for the user to confirm before running `git commit`
- **NEVER push without explicit user approval** - Always wait for the user to confirm before running `git push`

## Project Overview

Sundial is a VS Code extension that automatically changes themes and settings based on sunrise/sunset times, system appearance, or manual time preferences. It helps reduce eye strain by switching between light and dark themes at appropriate times.

## Development Commands

**Important**: This project uses **pnpm**. vsce (the VS Code Extension CLI) does not natively support pnpm ([issue #421](https://github.com/microsoft/vscode-vsce/issues/421)), but that only affects dependency collection. Because Sundial is bundled with esbuild (deps inlined into `dist/extension.js`, `node_modules` excluded via `.vscodeignore`), every `vsce package`/`publish` call must pass `--no-dependencies`, which sidesteps the issue entirely.

### Node.js Version

Use **proto** for Node version management. The version is pinned in `.prototools`:

- `proto install` - Install the pinned Node version
- `proto pin node <version> --to local` - Pin a new version locally

### Build & Development

- `pnpm install` - Install dependencies
- `pnpm run dev` - Watch mode compilation using esbuild (runs `esbuild.js --watch`, includes source maps)
- `pnpm run compile` - One-time compilation (development build with source maps)
- `pnpm run package` - Minified production build (runs `esbuild.js --production`, no source maps)

### Code Quality

- `pnpm run check` - Run oxlint and oxfmt checks
- `pnpm run format` - Auto-fix lint issues with oxlint and format with oxfmt

### Testing

- `pnpm test` - Run all tests (unit + integration) in VS Code Extension Host
- Unit tests: `src/test/unit/` - Pure function tests, no VS Code API
- Integration tests: `src/test/integration/` - Tests requiring VS Code API or network

### Debugging

- Use VS Code's debugger with "Launch Extension" configuration to test the extension in a new Extension Host window
- Make changes to source files and they will auto-compile in dev mode

### Releasing

- `pnpm run release` - Uses release-it to create tags, releases, and changelog
- Publishing the draft GitHub release runs `.github/workflows/release.yml`, which publishes to the VS Code Marketplace (`vsce publish --oidc`) and Open VSX (`ovsx publish --trusted-publishing`) via trusted publishing, without stored tokens
- Run vsce/ovsx with `pnpm dlx` (pinned version): under pnpm 12, `pnpx` only runs local bins
- Follows conventional commits specification (validated via commitlint)

## Architecture

### Core Components

**extension.ts** (Entry Point)

- Exports `activate()` and `deactivate()` lifecycle hooks
- Registers VS Code commands for manual theme switching
- Sets up event listeners (window state changes, editor changes, config changes)
- Creates a singleton `Sundial` instance

**sundial.ts** (Main Controller)

- `Sundial` class manages the entire extension lifecycle
- Stores enabled state in VS Code's global state (`sundial.enabled`)
- Runs interval-based checks to determine if theme should change
- Creates status bar icon for manual toggling
- Core method: `check()` - determines current time (day/night) and applies appropriate theme

**editor.ts** (Theme & Settings Manager)

- `changeToDay()` / `changeToNight()` - Apply theme and settings for each time period
- Uses VS Code's `workbench.preferredLightColorTheme` and `workbench.preferredDarkColorTheme`
- `applySettings()` - Applies custom VS Code settings for day/night from `sundial.daySettings` and `sundial.nightSettings`
- `toggleTheme()` - Manual toggle between themes (disables automation)

**sensors/** (Time Detection)

- `latlong.ts` - Uses `suncalc` library with manual latitude/longitude settings
- `autolocale.ts` - Fetches geolocation via ip-api.com (HTTPS) and calculates sunrise/sunset
- Both return `Tides` interface with sunrise/sunset Date objects

### Settings Priority Order

The extension checks settings in this order (first match wins):

1. `sundial.latitude` + `sundial.longitude` → uses suncalc
2. `sundial.autoLocale` → fetches location from ip-api.com
3. `sundial.sunrise` + `sundial.sunset` → manual 24h time strings

### Key Behaviors

- **Automation disable**: Using any manual command (toggle, switch to day/night), or picking a theme other than the preferred light/dark ones by hand (`isManualTheme`, via the `workbench.colorTheme` config event), disables automatic checks until settings change or extension is re-enabled
- **Logging**: `log` is a `LogOutputChannel`; state changes log at Info, per-check details at Debug
- **Interval checking**: Extension checks time every X minutes (configured via `sundial.interval`, default 5 minutes)
- **Variable offsets**: `sundial.dayVariable` and `sundial.nightVariable` allow shifting theme changes X minutes before/after sunrise/sunset
- **Event-based checks**: Also checks when window gains focus
- **Status bar**: Shows `$(color-mode)` icon that toggles theme on click (also disables automation); always created on activation, dimmed while automation is disabled

### Extension Context

The `Sundial` class uses a static `extensionContext` property set during `activate()` to access VS Code's global state for persistence across sessions.

## Build System

Uses **esbuild** via `esbuild.js` for fast bundling, following VS Code's recommended setup:

- Output directories: `out/` for tsc, `dist/` for esbuild bundled extension
- Bundles all TypeScript into single `dist/extension.js` file
- Targets ES2022 with ESM format (`package.json` has `"type": "module"`; output is ESM, loaded by the extension host via `import()` on VS Code ≥1.100)
- External: vscode module (provided by VS Code runtime)
- Banner with extension metadata injected from package.json
- Development builds include source maps (`sourcemap: !production`)
- Production builds are minified without source maps
- Watch mode includes problem matcher plugin for better IDE integration
- `sourcesContent: false` to reduce bundle size

## Code Style

- Uses **oxlint** for linting (configured in `.oxlintrc.json`) and **oxfmt** for formatting (defaults; respects `.editorconfig`)
- Type-aware linting and type checking run inside oxlint on the **tsrs** backend (`typeAware`/`typeCheck` in `.oxlintrc.json`); there is no separate `tsc` step
- Git hooks via **lefthook** run oxlint + oxfmt on pre-commit
- **No `.js` extensions** in TypeScript imports (using `moduleResolution: "bundler"`)
- **ESM throughout** - `package.json` sets `"type": "module"`; the extension bundles to ESM (`dist/extension.js`) and the config files (`esbuild.js`, `.vscode-test.js`) are ESM using `import`/`export` and `import.meta.dirname`

## Bumping the minimum supported VS Code version

When `engines.vscode` is raised, the following versions must be re-aligned with what the target VS Code release ships with — otherwise we lose runtime/type accuracy:

- Node version in `.prototools` (VS Code bundles a specific Node)
- `@types/node` major (match the bundled Node)
- `@types/vscode` minimum (match `engines.vscode`)
- TypeScript target/lib in `tsconfig.json` (match the TS version VS Code bundles)

Cross-check via the VS Code release notes for the target version.

## Important Notes

- Minimum VS Code version: 1.118.0
- Users must set `"window.autoDetectColorScheme": false` to avoid conflicts with VS Code's built-in theme switching
- Extension activates on `onStartupFinished` event
- Package size: ~40KB (minified production build)
- Settings applied via `sundial.daySettings` and `sundial.nightSettings` must mirror properties or they won't properly toggle back and forth
