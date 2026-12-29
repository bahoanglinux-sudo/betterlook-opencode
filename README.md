# betterlook-opencode

[![Version](https://img.shields.io/badge/version-1.1.0-7dd3fc?style=flat-square)](./package.json)
[![License: MIT](https://img.shields.io/badge/license-MIT-4ade80?style=flat-square)](./LICENSE)
[![Node.js](https://img.shields.io/badge/node-%3E%3D18-93c5fd?style=flat-square)](https://nodejs.org)
[![Dependencies](https://img.shields.io/badge/dependencies-0-e4e4e7?style=flat-square)](./package.json)

Refined themes, balanced frosted glass surfaces, real-time PC hardware telemetry HUD, interactive **Click-to-Unlock** boot screens, and an in-app **BetterLook Studio** for **OpenCode Desktop** (Electron). Zero external npm dependencies.
<img width="1493" height="883" alt="{6A357764-1A30-4227-A6AF-5DDAC7256E60}" src="https://github.com/user-attachments/assets/63cb7a52-f8ca-4312-8e6b-d1afc3cdfcd3" />
## Features

- **8 Curated Themes** — `Obsidian Glass`, `Phosphor Mono`, `Amber Instrument`, `Nordic Frost`, `Sakura Ink`, `Tokyo Midnight`, `Ember Carbon`, and `Stealth Mono`, plus custom accent colors, surface opacity/blur controls, and 3 panel contrast presets (`Clear`, `Balanced`, `Readable`).
- **4 Interactive Click-to-Unlock Boot Screens** — Defaults to **Minimal Glass** (Apple/macOS-inspired frosted lock with live clock, subtle wallpaper echo, and an animated key-slide unlock pill), while `Matrix Lock`, `Cipher Vault`, and `Fingerprint Scan` remain one click away. Every lock screen requires explicit click or `Enter`/`Space` to unlock.
- **Live Backgrounds & Custom Wallpapers** — 5 GPU-friendly procedural canvas backgrounds (`Dot Field`, `Deep Drift`, `Ambient Silk`, `Perspective Grid`, `Fluid Waves`) or upload your own `PNG`, `JPG`, `WebP`, `GIF`, `MP4`, or `WebM` (stored locally in IndexedDB) with Fit (`Cover`/`Contain`), Focal Position (`Center`/`Top`/`Bottom`), Dim, Blur, Vignette, and Auto-Dim in Chat.
- **Opt-In PC Hardware Monitor HUD** — Off by default; enable in **Layout** for a draggable, collapsible pill/card with per-metric toggles (`CPU % / GHz / sparkline`, `RAM GB or %`, `GPU % / °C / VRAM / Power W / Fan %` via non-blocking `nvidia-smi`, `Disk free/total`, and `Uptime`), configurable `1s / 2s / 5s` refresh interval, and automatic amber/red high-load alerts.
- **6 Procedural Web Audio Click Sounds & Focus Tools** — Synthesized zero-file click sounds (`Soft Tactile`, `Mechanical Thock`, `Crisp Clicky`, `Cyber Pulse`, `Glass Tap`, `Water Drop`) with volume slider, live Preview button, and `UI Controls` vs `All Clicks` scope, alongside a Focus Pomodoro Timer, procedural ambient audio (`Soft Rain` / `Brown Noise`), and deep layout controls (font scale, corner radius, chat width, sidebar width, compact sidebar).
- **Safe, Zero-Dependency ASAR Patcher** — Pure Node.js (`>=18`) surgical patcher with automatic pristine backup (`app.asar.oc-skin.bak`), 1-command revert, and auto-repatch after OpenCode updates.

## Quick Start

### Run with `npx` (no install)

```bash
# 1. Preview everything safely in your browser (does not touch OpenCode)
npx betterlook-opencode demo

# 2. Check OpenCode Desktop install, backup, and telemetry readiness
npx betterlook-opencode doctor

# 3. Apply BetterLook to OpenCode Desktop (close OpenCode first)
npx betterlook-opencode apply

# 4. Launch OpenCode Desktop (auto-repatches if OpenCode updated)
npx betterlook-opencode launch

# 5. Restore original OpenCode anytime
npx betterlook-opencode revert
```

> If installed globally (`npm install -g betterlook-opencode`), you can also use the shorter `betterlook` alias (e.g., `betterlook apply`, `betterlook launch`).

### Local Development

```bash
git clone https://github.com/betterlook-opencode/betterlook-opencode.git
cd betterlook-opencode

# Preview interactive demo at http://127.0.0.1:4173/demo/index.html
npm run demo

# Run tests & diagnostics
npm test
npm run doctor

# Apply / launch / revert against your local OpenCode Desktop
npm run apply
npm run launch
npm run revert
```

## CLI Reference

| Command | `npx` Usage | Local Script | Description |
| --- | --- | --- | --- |
| `apply` | `npx betterlook-opencode apply` | `npm run apply` | Backs up `app.asar` to `app.asar.oc-skin.bak` and injects the skin runtime and PC telemetry bridge. |
| `revert` | `npx betterlook-opencode revert` | `npm run revert` | Restores the pristine original `app.asar` from backup and removes the backup file. |
| `status` | `npx betterlook-opencode status` | `npm run status` | Shows OpenCode install path, app version, skin & telemetry injection state, and backup status. |
| `doctor` | `npx betterlook-opencode doctor` | `npm run doctor` | Checks Node version, OpenCode Electron path, Electron ASAR integrity fuse, backup readiness, and live hardware telemetry. |
| `launch` | `npx betterlook-opencode launch` | `npm run launch` | Auto-repatches if OpenCode was updated, then launches OpenCode Desktop. |
| `demo` | `npx betterlook-opencode demo` | `npm run demo` | Starts the local interactive preview server at `http://127.0.0.1:4173/demo/index.html`. |

### CLI Options

- `--path <OpenCodeDir|app.asar>` (or `-p`) — Specify a custom OpenCode Desktop directory or `app.asar` path if auto-detection cannot locate it.
- `--help` (or `-h`) — Print command usage and shortcuts.

## Inside OpenCode Desktop

Open **BetterLook Studio** anytime by pressing **`Alt+S`** or clicking the draggable `36px` frosted icon button.

### Studio Tabs

1. **Theme** — Switch between all 8 curated themes, adjust **Panel Contrast** (`Clear` / `Balanced` / `Readable`), pick a custom accent color, and tune surface opacity and blur.
2. **Layout** — Fine-tune font scale, UI corner radius, chat max width, sidebar width, compact sidebar, opt-in **PC Hardware HUD** (off by default, with `1s / 2s / 5s` refresh rate, `GB` / `%` RAM format, and per-metric toggles for `CPU`, `RAM`, `GPU`, `Disk`, `Uptime`), Focus Pomodoro Timer, and the quick shortcuts card.
3. **Wallpaper** — Choose from 5 live canvas backgrounds or upload custom media (`PNG`/`JPG`/`WebP`/`GIF`/`MP4`/`WebM`), set **Fit** (`Cover`/`Contain`) and **Focal Position** (`Center`/`Top`/`Bottom`), tune Dim/Blur/Vignette, toggle Auto-Dim in Chat, and toggle Lock Screen Wallpaper Echo.
4. **Motion** — Select and preview any of the 4 Boot Lock screens (**Minimal Glass** default, `Matrix Lock`, `Cipher Vault`, `Fingerprint Scan`, or `Off`), configure **6 Click Sound styles** (`Soft Tactile`, `Mechanical Thock`, `Crisp Clicky`, `Cyber Pulse`, `Glass Tap`, `Water Drop`) with volume slider, live **Preview** button, and `UI Controls` / `All Clicks` trigger scope, enable Ambient Focus Audio (`Soft Rain` / `Brown Noise`) with volume control, and toggle cursor/interaction effects.

### Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Alt+S` | Open / close **BetterLook Studio** |
| `Alt+K` | Open Raycast-style **Quick Command Palette** (fuzzy search themes, locks, HUD, contrast, ambient audio, Zen) |
| `Alt+Z` | Instant **Zen Mode** toggle (temporarily disables all visual effects for pure focus) |
| `Alt+L` | Lock workspace immediately with your selected Boot Unlock screen |
| `Escape` | Close BetterLook Studio or Command Palette |

## Updating, Uninstalling & Safety

- **Pristine Backup**: Before patching `app.asar`, `apply` saves an untouched copy at `app.asar.oc-skin.bak`. Subsequent runs always patch from that clean backup so repeated applies never bloat the archive.
- **Surviving OpenCode Updates**: When OpenCode Desktop updates and replaces `app.asar`, run `npx betterlook-opencode launch` (or `npx betterlook-opencode apply`) to refresh the backup and re-apply the skin cleanly. Your saved theme settings and uploaded wallpapers remain intact.
- **Clean Uninstall**: Close OpenCode Desktop and run `npx betterlook-opencode revert`. This restores the exact original `app.asar` byte-for-byte.
- **Diagnostics**: Run `npx betterlook-opencode doctor` to verify Node `>=18`, inspect Electron's ASAR integrity fuse state, confirm installation paths, and test live CPU/RAM/Disk/GPU telemetry.
- **Local-Only & Zero Telemetry Outbound**: No external network calls, no analytics, and zero runtime dependencies. Preferences live in `localStorage` (`oc_skin_config_v1`) and custom wallpapers stay locally in IndexedDB (`oc_skin_media_db`).

## Architecture

```text
betterlook-opencode/
├── src/
│   ├── cli.js                  # CLI commands: apply, revert, status, doctor, launch, demo
│   ├── demo-server.js          # Zero-dependency HTTP preview server
│   ├── config/
│   │   └── presets.js          # Shared config schema, 8 theme presets, boot/background modes
│   ├── patcher/
│   │   ├── asar.js             # Pure Node.js surgical ASAR reader & writer
│   │   ├── locator.js          # OpenCode Desktop installation auto-detector
│   │   └── telemetry.js        # Main-process CPU, RAM, Disk & non-blocking nvidia-smi GPU collector
│   └── runtime/
│       ├── skin.css            # Frosted glass surfaces, contrast tiers & layout variables
│       ├── icons.js            # 24x24 Lucide-style inline SVG icon registry
│       ├── fx.js               # 60fps live canvas backgrounds, wallpapers, ripples, click SFX & ambient audio
│       ├── boot.js             # 4 interactive Click-to-Unlock boot screens
│       ├── widgets.js          # PC Hardware HUD, Pomodoro timer, Command Palette & toasts
│       └── runtime.js          # BetterLook Studio UI, shortcuts, IndexedDB & state orchestration
├── demo/
│   └── index.html              # Standalone interactive browser preview
└── tests/
    └── asar.test.js            # Automated test suite for ASAR patcher, CLI & package contract
```

## Contributing

Contributions are welcome — see [CONTRIBUTING.md](./CONTRIBUTING.md) for guides on adding theme presets, SVG icons, or boot lock screens and running the test suite.

## License

MIT — see [LICENSE](./LICENSE).
