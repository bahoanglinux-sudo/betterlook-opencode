# Contributing to betterlook-opencode

Thank you for contributing to `betterlook-opencode`! This project is intentionally **zero-dependency** (pure Node.js `>=18` + vanilla HTML/CSS/JS) so it installs instantaneously and stays easy to audit.

## Development Setup

No `npm install` is required — only Node.js `>=18`:

```bash
git clone https://github.com/betterlook-opencode/betterlook-opencode.git
cd betterlook-opencode

# Start interactive browser preview at http://127.0.0.1:4173/demo/index.html
npm run demo

# Run the automated test suite
npm test
```

## Core Principles

- **Zero npm dependencies**: Use Node built-ins (`fs`, `path`, `os`, `http`, `child_process`) and standard Web APIs (Canvas, IndexedDB, Web Audio API for procedural click/ambient SFX) only.
- **Backward-compatible persistence**: Never rename `STORAGE_KEY` (`oc_skin_config_v1`), `DB_NAME` (`oc_skin_media_db`), or the backup filename (`app.asar.oc-skin.bak`).
- **Explicit interaction & clean contrast**: Keep frosted glass surfaces readable over bright wallpapers, avoid neon glare/AI-slop visuals, and clean up every timer, `requestAnimationFrame`, and event listener on unmount.

---

## Adding a New Theme Preset

Because the browser runtime loads plain scripts without a bundler, presets are kept in sync in two files:

1. **`src/config/presets.js`** — Add your preset object under `PRESETS["your-theme-id"]` with:
   - `name`, `surfaceRgb` (`"R, G, B"`), `accent`, `accentSecondary`, `planAccent`
   - `bootMode`, `bgMode`, `bgDim`, `bgBlur`, `bgVignette`
   - `surfaceOpacity`, `surfaceBlur`, `autoDimOnChat`, and interaction defaults
2. **`src/runtime/runtime.js`** — Add the matching entry to the browser-side `PRESETS` map so it appears in BetterLook Studio (`Alt+S`) and the Quick Command Palette (`Alt+K`).
3. Verify readability in `npm run demo` across all three Panel Contrast modes (`Clear`, `Balanced`, `Readable`) and with a bright custom wallpaper.

## Adding a New SVG Icon

All UI icons live in **`src/runtime/icons.js`**:

1. Add a camelCase entry to `ICON_BODIES` containing the inner SVG primitives only (`<path>`, `<circle>`, `<rect>`, `<line>`, `<polyline>`).
2. Follow the Lucide 24×24 convention (`viewBox="0 0 24 24"`, `stroke="currentColor"`, `stroke-width="1.75"`, round caps and joins — these attributes are applied automatically by `SVG_ATTRS`).
3. Reference the icon in runtime modules via `window.__OC_SKIN_ICON__(name, size, extraClass)`.

## Adding a New Boot Unlock Screen

1. **`src/config/presets.js`** — Register the mode constant in `BOOT_MODES` (e.g., `MY_LOCK: "my-lock"`).
2. **`src/runtime/boot.js`** — Implement the renderer inside `window.__OC_SKIN_BOOT__`:
   - Must include an opaque backdrop layer (`#07080a` base, with optional blurred/dimmed `bootWallpaperEcho` if `getWallpaperUrl` returns an image) so underlying OpenCode UI never bleeds through.
   - Must require explicit user interaction (click or `Enter`/`Space`) to unlock — never auto-unlock.
   - Must remove `#oc-skin-boot-host` and clean up all intervals, `requestAnimationFrame` loops, and listeners when unlocked.
   - Add the mode to the bottom-right mode switcher pill.
3. **`src/runtime/runtime.js` & `src/runtime/widgets.js`** — Add the new mode to the Studio **Motion** tab selector and the `Alt+K` Command Palette.
4. **`demo/index.html`** — Add a preview trigger button in the demo sidebar so the screen can be tested quickly.

---

## Verification Checklist

Before opening a pull request, run:

```bash
# 1. Syntax-check all JavaScript files
node --check src/cli.js src/demo-server.js src/config/presets.js src/patcher/asar.js src/patcher/locator.js src/patcher/telemetry.js src/runtime/icons.js src/runtime/fx.js src/runtime/boot.js src/runtime/widgets.js src/runtime/runtime.js

# 2. Run unit & integration tests
npm test

# 3. Inspect CLI diagnostics
npm run doctor

# 4. Visually test in the browser preview
npm run demo
```

## Pull Requests

- Use Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `test:`).
- Keep PRs focused and include screenshots or a short clip for visual changes.
