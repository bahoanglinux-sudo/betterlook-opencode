(() => {
  "use strict";

  if (window.__OC_CYBER_SKIN_LOADED__) return;
  window.__OC_CYBER_SKIN_LOADED__ = true;

  const SKIN_VERSION = "1.1.0";
  const STORAGE_KEY = "oc_skin_config_v1";
  const DB_NAME = "oc_skin_media_db";
  const DB_STORE = "wallpapers";
  const MEDIA_KEY = "active_wallpaper";

  const PRESETS = {
    "obsidian-glass": {
      name: "Obsidian Glass",
      surfaceRgb: "12, 12, 15",
      accent: "#7dd3fc",
      accentSecondary: "#e4e4e7",
      planAccent: "#fbbf24",
      bootMode: "slide-glass",
      bgMode: "dot-field",
      bgDim: 0.44,
      bgBlur: 0,
      bgVignette: 0.36,
      surfaceOpacity: 0.68,
      surfaceBlur: 16,
      autoDimOnChat: true,
      glassPrompt: true,
      statusGlow: true,
      cursorSpotlight: true,
      cursorHalo: false,
      clickBurst: true,
      typingPulse: true,
      sfxEnabled: false
    },
    "phosphor-mono": {
      name: "Phosphor Mono",
      surfaceRgb: "9, 14, 11",
      accent: "#4ade80",
      accentSecondary: "#86efac",
      planAccent: "#facc15",
      bootMode: "matrix-lock",
      bgMode: "dot-field",
      bgDim: 0.48,
      bgBlur: 0,
      bgVignette: 0.42,
      surfaceOpacity: 0.72,
      surfaceBlur: 14,
      autoDimOnChat: true,
      glassPrompt: true,
      statusGlow: true,
      cursorSpotlight: true,
      cursorHalo: false,
      clickBurst: true,
      typingPulse: true,
      sfxEnabled: false
    },
    "amber-instrument": {
      name: "Amber Instrument",
      surfaceRgb: "15, 13, 11",
      accent: "#f59e0b",
      accentSecondary: "#fde68a",
      planAccent: "#38bdf8",
      bootMode: "cipher-vault",
      bgMode: "topo-grid",
      bgDim: 0.46,
      bgBlur: 0,
      bgVignette: 0.4,
      surfaceOpacity: 0.72,
      surfaceBlur: 14,
      autoDimOnChat: true,
      glassPrompt: true,
      statusGlow: true,
      cursorSpotlight: true,
      cursorHalo: false,
      clickBurst: true,
      typingPulse: true,
      sfxEnabled: false
    },
    "nordic-frost": {
      name: "Nordic Frost",
      surfaceRgb: "12, 16, 23",
      accent: "#93c5fd",
      accentSecondary: "#cbd5e1",
      planAccent: "#fcd34d",
      bootMode: "cipher-vault",
      bgMode: "mesh-glow",
      bgDim: 0.38,
      bgBlur: 4,
      bgVignette: 0.3,
      surfaceOpacity: 0.62,
      surfaceBlur: 18,
      autoDimOnChat: true,
      glassPrompt: true,
      statusGlow: true,
      cursorSpotlight: true,
      cursorHalo: true,
      clickBurst: true,
      typingPulse: true,
      sfxEnabled: false
    },
    "sakura-ink": {
      name: "Sakura Ink",
      surfaceRgb: "15, 12, 18",
      accent: "#f472b6",
      accentSecondary: "#fbcfe8",
      planAccent: "#fbbf24",
      bootMode: "cipher-vault",
      bgMode: "starfield",
      bgDim: 0.4,
      bgBlur: 2,
      bgVignette: 0.34,
      surfaceOpacity: 0.62,
      surfaceBlur: 18,
      autoDimOnChat: true,
      glassPrompt: true,
      statusGlow: true,
      cursorSpotlight: true,
      cursorHalo: true,
      clickBurst: true,
      typingPulse: true,
      sfxEnabled: false
    },
    "tokyo-midnight": {
      name: "Tokyo Midnight",
      surfaceRgb: "12, 16, 27",
      accent: "#818cf8",
      accentSecondary: "#c7d2fe",
      planAccent: "#fbbf24",
      bootMode: "fingerprint-scan",
      bgMode: "fluid-waves",
      bgDim: 0.42,
      bgBlur: 2,
      bgVignette: 0.36,
      surfaceOpacity: 0.66,
      surfaceBlur: 18,
      autoDimOnChat: true,
      glassPrompt: true,
      statusGlow: true,
      cursorSpotlight: true,
      cursorHalo: false,
      clickBurst: true,
      typingPulse: true,
      sfxEnabled: false
    },
    "ember-carbon": {
      name: "Ember Carbon",
      surfaceRgb: "17, 14, 13",
      accent: "#fb923c",
      accentSecondary: "#fed7aa",
      planAccent: "#38bdf8",
      bootMode: "fingerprint-scan",
      bgMode: "topo-grid",
      bgDim: 0.46,
      bgBlur: 0,
      bgVignette: 0.4,
      surfaceOpacity: 0.72,
      surfaceBlur: 15,
      autoDimOnChat: true,
      glassPrompt: true,
      statusGlow: true,
      cursorSpotlight: true,
      cursorHalo: false,
      clickBurst: true,
      typingPulse: true,
      sfxEnabled: false
    },
    "stealth-mono": {
      name: "Stealth Mono",
      surfaceRgb: "11, 11, 13",
      accent: "#a1a1aa",
      accentSecondary: "#e4e4e7",
      planAccent: "#eab308",
      bootMode: "off",
      bgMode: "none",
      bgDim: 0.72,
      bgBlur: 0,
      bgVignette: 0.2,
      surfaceOpacity: 0.86,
      surfaceBlur: 8,
      autoDimOnChat: true,
      glassPrompt: false,
      statusGlow: true,
      cursorSpotlight: false,
      cursorHalo: false,
      clickBurst: false,
      typingPulse: false,
      sfxEnabled: false
    }
  };

  const LEGACY_PRESET_MAP = {
    "cyber-minimal": "obsidian-glass",
    "antigravity-glow": "nordic-frost",
    "matrix-ops": "phosphor-mono",
    "stealth-focus": "stealth-mono"
  };

  const LEGACY_BG_MAP = {
    "cyber-grid": "topo-grid",
    particles: "dot-field",
    aurora: "mesh-glow"
  };

  const CLICK_SOUND_STYLES = [
    { id: "soft-tactile", label: "Soft Tactile" },
    { id: "mechanical-thock", label: "Mechanical Thock" },
    { id: "crisp-clicky", label: "Crisp Clicky" },
    { id: "cyber-pulse", label: "Cyber Pulse" },
    { id: "glass-tap", label: "Glass Tap" },
    { id: "water-drop", label: "Water Drop" }
  ];

  const DEFAULT_CONFIG = Object.assign(
    {
      preset: "obsidian-glass",
      zenMode: false,
      reduceMotion: false,
      fontScale: 100,
      uiRadius: 12,
      chatMaxWidth: 820,
      sidebarWidth: 248,
      compactSidebar: false,
      hudWidget: false,
      hudCompact: false,
      hudPos: null,
      hudIntervalMs: 2000,
      hudShowCpu: true,
      hudShowRam: true,
      hudRamFormat: "gb",
      hudShowGpu: true,
      hudShowDisk: true,
      hudShowUptime: true,
      pomodoroEnabled: false,
      ambientSound: "off",
      ambientVolume: 0.25,
      clickSoundStyle: "soft-tactile",
      clickSoundVolume: 0.45,
      clickSoundScope: "ui-only",
      bgFit: "cover",
      bgPosition: "center",
      panelContrast: "balanced",
      bootWallpaperEcho: true,
      customMediaName: "",
      customMediaType: "",
      fabPos: null
    },
    PRESETS["obsidian-glass"]
  );

  // =========================================================================
  // Helpers & Config Migration
  // =========================================================================
  function icon(name, size = 16, extraClass = "") {
    if (typeof window.__OC_SKIN_ICON__ === "function") {
      return window.__OC_SKIN_ICON__(name, size, extraClass);
    }
    const cls = extraClass ? ` class="${extraClass}"` : "";
    return `<svg${cls} width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="7"/></svg>`;
  }

  function hexToRgb(hex) {
    const clean = String(hex || "#7dd3fc").replace("#", "").trim();
    const full = clean.length === 3
      ? clean.split("").map((c) => c + c).join("")
      : clean.padEnd(6, "0").slice(0, 6);
    const num = parseInt(full, 16);
    if (Number.isNaN(num)) return "125, 211, 252";
    return `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;
  }

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function migrateConfig(rawObj) {
    const parsed = Object.assign({}, rawObj || {});
    if (parsed.preset && LEGACY_PRESET_MAP[parsed.preset]) {
      parsed.preset = LEGACY_PRESET_MAP[parsed.preset];
    }
    if (parsed.bgMode && LEGACY_BG_MAP[parsed.bgMode]) {
      parsed.bgMode = LEGACY_BG_MAP[parsed.bgMode];
    }
    const basePreset = PRESETS[parsed.preset] || PRESETS["obsidian-glass"];
    const merged = Object.assign({}, DEFAULT_CONFIG, basePreset, parsed);
    if (!merged.surfaceRgb) merged.surfaceRgb = basePreset.surfaceRgb;
    merged.fontScale = clamp(Number(merged.fontScale) || 100, 90, 115);
    merged.uiRadius = clamp(Number(merged.uiRadius) || 12, 6, 18);
    merged.chatMaxWidth = clamp(Number(merged.chatMaxWidth) || 820, 680, 1100);
    merged.sidebarWidth = clamp(Number(merged.sidebarWidth) || 248, 210, 320);
    merged.ambientVolume = clamp(
      merged.ambientVolume != null ? Number(merged.ambientVolume) : 0.25,
      0,
      1
    );
    if (merged.bgFit !== "cover" && merged.bgFit !== "contain") {
      merged.bgFit = "cover";
    }
    if (merged.bgPosition !== "center" && merged.bgPosition !== "top" && merged.bgPosition !== "bottom") {
      merged.bgPosition = "center";
    }
    if (
      merged.panelContrast !== "clear" &&
      merged.panelContrast !== "balanced" &&
      merged.panelContrast !== "readable"
    ) {
      merged.panelContrast = "balanced";
    }
    if (typeof merged.bootWallpaperEcho !== "boolean") {
      merged.bootWallpaperEcho = true;
    }
    const intervalNum = Number(merged.hudIntervalMs);
    merged.hudIntervalMs = intervalNum === 1000 || intervalNum === 2000 || intervalNum === 5000 ? intervalNum : 2000;
    merged.hudRamFormat = merged.hudRamFormat === "pct" ? "pct" : "gb";
    ["hudShowCpu", "hudShowRam", "hudShowGpu", "hudShowDisk", "hudShowUptime"].forEach((k) => {
      if (typeof merged[k] !== "boolean") merged[k] = true;
    });
    const validStyleIds = CLICK_SOUND_STYLES.map((s) => s.id);
    if (!validStyleIds.includes(merged.clickSoundStyle)) {
      merged.clickSoundStyle = "soft-tactile";
    }
    merged.clickSoundVolume = clamp(
      merged.clickSoundVolume != null ? Number(merged.clickSoundVolume) : 0.45,
      0.05,
      1
    );
    merged.clickSoundScope = merged.clickSoundScope === "everywhere" ? "everywhere" : "ui-only";
    return merged;
  }

  function loadConfig() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return Object.assign({}, DEFAULT_CONFIG);
      return migrateConfig(JSON.parse(raw));
    } catch {
      return Object.assign({}, DEFAULT_CONFIG);
    }
  }

  function saveConfig(cfg) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
    } catch {
      // Ignore storage quota errors
    }
  }

  let config = loadConfig();
  let hasActiveChat = false;
  let currentMediaUrl = null;
  let studioRefreshFn = null;
  let setStudioOpenFn = null;
  let studioOpen = false;

  function getFx() {
    return window.__OC_SKIN_FX__ || null;
  }

  function getBoot() {
    return window.__OC_SKIN_BOOT__ || null;
  }

  function getWidgets() {
    return window.__OC_SKIN_WIDGETS__ || null;
  }

  function showToast(message) {
    const widgets = getWidgets();
    if (widgets && typeof widgets.showToast === "function") {
      widgets.showToast(message);
    }
  }

  const boundSfx = {
    click() {
      const fx = getFx();
      if (fx && fx.sfx && typeof fx.sfx.click === "function") fx.sfx.click(config);
    },
    stage(step) {
      const fx = getFx();
      if (fx && fx.sfx && typeof fx.sfx.stage === "function") fx.sfx.stage(step, config);
    },
    unlock() {
      const fx = getFx();
      if (fx && fx.sfx && typeof fx.sfx.unlock === "function") fx.sfx.unlock(config);
    }
  };

  // =========================================================================
  // IndexedDB Media Store (Image / GIF / MP4 / WebM persisted across restarts)
  // =========================================================================
  function openMediaDb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error("IndexedDB unavailable"));
        return;
      }
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(DB_STORE)) {
          db.createObjectStore(DB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function saveCustomMedia(file) {
    const db = await openMediaDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, "readwrite");
      tx.objectStore(DB_STORE).put(
        { blob: file, name: file.name, type: file.type },
        MEDIA_KEY
      );
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function loadCustomMedia() {
    try {
      const db = await openMediaDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(DB_STORE, "readonly");
        const req = tx.objectStore(DB_STORE).get(MEDIA_KEY);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch {
      return null;
    }
  }

  async function clearCustomMedia() {
    try {
      const db = await openMediaDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(DB_STORE, "readwrite");
        tx.objectStore(DB_STORE).delete(MEDIA_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // Ignore cleanup errors
    }
  }

  async function applyCustomMediaFromDb() {
    const record = await loadCustomMedia();
    const fx = getFx();
    if (!record || !record.blob) {
      if (fx && fx.updateMediaVisibility) fx.updateMediaVisibility(null, "", config);
      return;
    }
    if (currentMediaUrl) URL.revokeObjectURL(currentMediaUrl);
    currentMediaUrl = URL.createObjectURL(record.blob);
    config.customMediaName = record.name || "Custom Media";
    config.customMediaType = record.type || "";
    if (fx && fx.updateMediaVisibility) {
      fx.updateMediaVisibility(currentMediaUrl, config.customMediaType, config);
    }
    if (studioRefreshFn) studioRefreshFn();
  }

  // =========================================================================
  // CSS Theme & Layout Sync
  // =========================================================================
  function syncThemeClasses() {
    const root = document.documentElement;
    root.classList.add("oc-skin-enabled");
    root.classList.toggle("oc-skin-zen", Boolean(config.zenMode));
    root.classList.toggle("oc-skin-glass", Boolean(config.glassPrompt));
    root.classList.toggle("oc-skin-glow", Boolean(config.statusGlow));
    root.classList.toggle("oc-skin-no-spotlight", !config.cursorSpotlight);
    root.classList.toggle("oc-skin-reduce", Boolean(config.reduceMotion));
    root.classList.toggle("oc-skin-compact-sidebar", Boolean(config.compactSidebar));

    const contrast = config.panelContrast || "balanced";
    root.classList.toggle("oc-skin-contrast-clear", contrast === "clear");
    root.classList.toggle("oc-skin-contrast-balanced", contrast === "balanced");
    root.classList.toggle("oc-skin-contrast-readable", contrast === "readable");

    root.style.setProperty("--oc-surface-rgb", config.surfaceRgb || "12, 12, 15");
    root.style.setProperty("--oc-surface-alpha", String(clamp(Number(config.surfaceOpacity) || 0.68, 0.25, 0.94)));
    root.style.setProperty("--oc-surface-blur", `${clamp(Number(config.surfaceBlur) || 16, 0, 28)}px`);
    root.style.setProperty("--oc-accent", config.accent);
    root.style.setProperty("--oc-accent-rgb", hexToRgb(config.accent));
    root.style.setProperty("--oc-accent-2", config.accentSecondary);
    root.style.setProperty("--oc-accent-2-rgb", hexToRgb(config.accentSecondary));
    root.style.setProperty("--oc-plan", config.planAccent);
    root.style.setProperty("--oc-plan-rgb", hexToRgb(config.planAccent));

    const effectiveDim = clamp(
      Number(config.bgDim) + (config.autoDimOnChat && hasActiveChat ? 0.2 : 0),
      0,
      0.92
    );
    root.style.setProperty("--oc-bg-dim", effectiveDim.toFixed(2));
    root.style.setProperty("--oc-bg-blur", `${clamp(Number(config.bgBlur) || 0, 0, 20)}px`);
    root.style.setProperty("--oc-bg-vignette", String(clamp(Number(config.bgVignette ?? 0.36), 0, 0.85)));

    root.style.setProperty("--oc-radius", `${clamp(Number(config.uiRadius) || 12, 6, 18)}px`);
    root.style.setProperty("--oc-font-scale", (clamp(Number(config.fontScale) || 100, 90, 115) / 100).toFixed(2));
    root.style.setProperty("--oc-chat-max-w", `${clamp(Number(config.chatMaxWidth) || 820, 680, 1100)}px`);
    root.style.setProperty("--oc-sidebar-w", `${clamp(Number(config.sidebarWidth) || 248, 210, 320)}px`);
  }

  function commitAll() {
    saveConfig(config);
    syncThemeClasses();
    const fx = getFx();
    if (fx && fx.updateMediaVisibility) {
      fx.updateMediaVisibility(currentMediaUrl, config.customMediaType, config);
    }
    if (fx && fx.ambient && typeof fx.ambient.update === "function") {
      fx.ambient.update(config);
    }
    const widgets = getWidgets();
    if (widgets && typeof widgets.sync === "function") {
      widgets.sync();
    }
    if (studioRefreshFn) studioRefreshFn();
  }

  function applyPresetById(id) {
    if (!PRESETS[id]) return;
    const keepCustomBg = config.bgMode === "custom" && Boolean(currentMediaUrl);
    const savedMediaName = config.customMediaName;
    const savedMediaType = config.customMediaType;
    Object.assign(config, PRESETS[id], {
      preset: id,
      zenMode: false,
      customMediaName: savedMediaName,
      customMediaType: savedMediaType
    });
    if (keepCustomBg) config.bgMode = "custom";
    commitAll();
  }

  function showBootLock(mode) {
    const boot = getBoot();
    if (!boot || typeof boot.show !== "function") return;
    const targetMode = mode || (config.bootMode === "off" ? "slide-glass" : config.bootMode);
    const widgets = getWidgets();
    if (setStudioOpenFn) setStudioOpenFn(false);
    if (widgets && typeof widgets.togglePalette === "function") widgets.togglePalette(false);
    boot.show({
      mode: targetMode,
      config,
      version: SKIN_VERSION,
      sfx: boundSfx,
      saveConfig: () => saveConfig(config),
      onModeChange: (nextMode) => {
        config.bootMode = nextMode;
        saveConfig(config);
        if (studioRefreshFn) studioRefreshFn();
      },
      getTelemetrySummary: () => (widgets && typeof widgets.getSummary === "function" ? widgets.getSummary() : ""),
      getWallpaperUrl: () => (config.bgMode === "custom" ? currentMediaUrl : null)
    });
  }

  function toggleZenMode() {
    config.zenMode = !config.zenMode;
    commitAll();
    showToast(config.zenMode ? "Zen Mode On" : "Zen Mode Off");
  }

  // =========================================================================
  // 4-Tab Raycast-Style Theme Studio (Shadow DOM Isolated)
  // =========================================================================
  function createSkinStudio() {
    const host = document.createElement("div");
    host.id = "oc-skin-studio-host";
    host.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:2147483500;";
    document.body.appendChild(host);
    const shadow = host.attachShadow({ mode: "open" });

    shadow.innerHTML = `
      <style>
        * { box-sizing: border-box; font-family: Inter, ui-sans-serif, system-ui, -apple-system, sans-serif; }
        svg { display: block; flex-shrink: 0; }

        .fab {
          position: fixed;
          right: 18px;
          bottom: 18px;
          width: 36px;
          height: 36px;
          border-radius: 50%;
          border: 1px solid rgba(255, 255, 255, 0.14);
          background: rgba(16, 16, 20, 0.78);
          color: #e4e4e7;
          cursor: grab;
          display: flex;
          align-items: center;
          justify-content: center;
          pointer-events: auto;
          touch-action: none;
          user-select: none;
          backdrop-filter: blur(14px) saturate(140%);
          -webkit-backdrop-filter: blur(14px) saturate(140%);
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.08);
          transition: opacity 160ms ease, border-color 160ms ease, background 160ms ease, transform 160ms ease;
          z-index: 4;
        }
        .fab.hidden {
          opacity: 0;
          pointer-events: none;
          transform: scale(0.86);
        }
        .fab:hover {
          border-color: var(--accent, #7dd3fc);
          background: rgba(24, 24, 30, 0.88);
          transform: translateY(-1px);
        }
        .fab.dragging { cursor: grabbing; transform: scale(1.04); }
        .fab-dot {
          position: absolute;
          top: 6px;
          right: 6px;
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: var(--accent, #7dd3fc);
        }

        .backdrop {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.36);
          opacity: 0;
          pointer-events: none;
          transition: opacity 200ms ease;
          z-index: 2;
        }
        .backdrop.open { opacity: 1; pointer-events: auto; }

        .drawer {
          position: fixed;
          top: 12px;
          right: 12px;
          bottom: 12px;
          width: 360px;
          max-width: calc(100vw - 24px);
          border-radius: 14px;
          pointer-events: auto;
          background: rgba(13, 13, 17, 0.9);
          border: 1px solid rgba(255, 255, 255, 0.09);
          backdrop-filter: blur(24px) saturate(145%);
          -webkit-backdrop-filter: blur(24px) saturate(145%);
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.07),
            0 24px 64px rgba(0, 0, 0, 0.65);
          color: #e4e4e7;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          transform: translateX(112%);
          transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
          z-index: 3;
        }
        .drawer.open { transform: translateX(0); }

        .header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 14px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.07);
        }
        .title-group { display: flex; align-items: center; gap: 7px; }
        .title-ico { color: var(--accent, #7dd3fc); display: inline-flex; }
        .title { font-size: 13px; font-weight: 600; color: #f4f4f5; }
        .shortcut-badge {
          font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace;
          font-size: 10px;
          color: #71717a;
          padding: 2px 6px;
          border-radius: 5px;
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid rgba(255, 255, 255, 0.08);
        }
        .header-actions { display: flex; align-items: center; gap: 5px; }
        .zen-btn {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 4px 8px;
          border-radius: 6px;
          font-size: 11px;
          font-weight: 500;
          border: 1px solid rgba(255, 255, 255, 0.1);
          background: rgba(255, 255, 255, 0.04);
          color: #a1a1aa;
          cursor: pointer;
        }
        .zen-btn:hover { background: rgba(255, 255, 255, 0.08); color: #f4f4f5; }
        .zen-btn.active {
          border-color: rgba(251, 191, 36, 0.45);
          background: rgba(251, 191, 36, 0.12);
          color: #fcd34d;
        }
        .close-btn {
          width: 26px;
          height: 26px;
          border-radius: 6px;
          border: none;
          background: transparent;
          color: #a1a1aa;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .close-btn:hover { background: rgba(255, 255, 255, 0.08); color: #f4f4f5; }

        .tabs {
          display: grid;
          grid-template-columns: 0.92fr 0.95fr 1.18fr 0.95fr;
          gap: 2px;
          margin: 10px 12px 0;
          padding: 3px;
          border-radius: 9px;
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid rgba(255, 255, 255, 0.06);
        }
        .tab-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          padding: 6px 3px;
          border-radius: 7px;
          border: none;
          background: transparent;
          color: #a1a1aa;
          font-size: 10.75px;
          font-weight: 500;
          white-space: nowrap;
          cursor: pointer;
          transition: background 140ms ease, color 140ms ease;
        }
        .tab-btn:hover { color: #e4e4e7; }
        .tab-btn.active {
          background: rgba(255, 255, 255, 0.1);
          color: #f4f4f5;
        }
        .tab-btn.active svg { color: var(--accent, #7dd3fc); }

        .body {
          flex: 1;
          overflow-y: auto;
          padding: 14px;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }
        .body::-webkit-scrollbar { width: 5px; }
        .body::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.12); border-radius: 999px; }

        .pane { display: none; flex-direction: column; gap: 14px; }
        .pane.active { display: flex; }

        .section-label {
          font-size: 10.5px;
          font-weight: 600;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          color: #71717a;
          margin-bottom: 6px;
        }

        .preset-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; }
        .preset-card {
          padding: 8px 9px;
          border-radius: 9px;
          text-align: left;
          cursor: pointer;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.08);
          color: #d4d4d8;
          font-size: 11.5px;
          font-weight: 500;
          display: flex;
          align-items: center;
          gap: 7px;
          transition: background 140ms ease, border-color 140ms ease, color 140ms ease;
        }
        .preset-card:hover { background: rgba(255, 255, 255, 0.06); color: #f4f4f5; }
        .preset-card.active {
          background: rgba(255, 255, 255, 0.08);
          border-color: var(--accent, #7dd3fc);
          color: #f4f4f5;
        }
        .swatches { display: inline-flex; align-items: center; flex-shrink: 0; }
        .swatch {
          width: 9px;
          height: 9px;
          border-radius: 50%;
          border: 1px solid rgba(0, 0, 0, 0.45);
        }
        .swatch + .swatch { margin-left: -3px; }
        .preset-name {
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 5px 0;
          font-size: 12px;
          color: #d4d4d8;
        }
        .row-label {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          min-width: 0;
        }
        .row-ico { color: #71717a; display: inline-flex; }
        .row-val {
          font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace;
          font-size: 11px;
          color: #71717a;
          font-variant-numeric: tabular-nums;
        }

        select, .btn {
          background: rgba(255, 255, 255, 0.05);
          color: #f4f4f5;
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 7px;
          padding: 6px 9px;
          font-size: 11.5px;
          font-weight: 500;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          transition: background 140ms ease, border-color 140ms ease;
        }
        select option { background: #141418; color: #f4f4f5; }
        .btn:hover, select:hover { background: rgba(255, 255, 255, 0.09); border-color: rgba(255, 255, 255, 0.16); }
        .btn-accent {
          background: rgba(255, 255, 255, 0.08);
          border-color: rgba(255, 255, 255, 0.18);
          color: #f4f4f5;
        }
        .btn-danger { color: #fca5a5; border-color: rgba(248, 113, 113, 0.28); }
        .inline-actions { display: flex; gap: 7px; flex-wrap: wrap; }
        .media-badge {
          font-size: 11px;
          color: #71717a;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        input[type="range"] {
          width: 122px;
          accent-color: var(--accent, #7dd3fc);
          cursor: pointer;
        }
        input[type="color"] {
          width: 30px;
          height: 22px;
          border: 1px solid rgba(255, 255, 255, 0.16);
          border-radius: 5px;
          background: transparent;
          cursor: pointer;
          padding: 0;
        }

        .toggle {
          position: relative;
          width: 32px;
          height: 18px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.12);
          border: none;
          cursor: pointer;
          transition: background 160ms ease;
          flex-shrink: 0;
        }
        .toggle::after {
          content: "";
          position: absolute;
          top: 2.5px;
          left: 2.5px;
          width: 13px;
          height: 13px;
          border-radius: 50%;
          background: #e4e4e7;
          transition: transform 160ms cubic-bezier(0.22, 1, 0.36, 1), background 160ms ease;
        }
        .toggle.on { background: var(--accent, #7dd3fc); }
        .toggle.on::after { transform: translateX(14px); background: #09090b; }

        .segmented {
          display: grid;
          gap: 3px;
          padding: 3px;
          border-radius: 8px;
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid rgba(255, 255, 255, 0.07);
        }
        .segmented.cols-2 { grid-template-columns: repeat(2, 1fr); }
        .segmented.cols-3 { grid-template-columns: repeat(3, 1fr); }
        .seg-btn {
          padding: 5px 6px;
          border-radius: 6px;
          border: 1px solid transparent;
          background: transparent;
          color: #a1a1aa;
          font-size: 11px;
          font-weight: 500;
          cursor: pointer;
          transition: background 140ms ease, color 140ms ease, border-color 140ms ease;
        }
        .seg-btn:hover { color: #e4e4e7; }
        .seg-btn.active {
          background: rgba(255, 255, 255, 0.1);
          border-color: rgba(255, 255, 255, 0.12);
          color: #f4f4f5;
        }

        .shortcuts-card {
          display: flex;
          flex-direction: column;
          gap: 6px;
          padding: 9px 10px;
          border-radius: 9px;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.07);
        }
        .shortcut-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 11.5px;
          color: #a1a1aa;
        }

        .sub-card {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin: 6px 0 8px;
          padding: 9px 10px;
          border-radius: 9px;
          background: rgba(255, 255, 255, 0.025);
          border: 1px solid rgba(255, 255, 255, 0.07);
        }
        .sub-card.collapsed { display: none; }
        .chip-group {
          display: flex;
          flex-wrap: wrap;
          gap: 5px;
        }
        .chip-btn {
          padding: 4px 8px;
          border-radius: 999px;
          border: 1px solid rgba(255, 255, 255, 0.1);
          background: rgba(255, 255, 255, 0.03);
          color: #a1a1aa;
          font-size: 10.5px;
          font-weight: 500;
          cursor: pointer;
          transition: background 140ms ease, border-color 140ms ease, color 140ms ease;
        }
        .chip-btn:hover { background: rgba(255, 255, 255, 0.07); color: #e4e4e7; }
        .chip-btn.on {
          background: rgba(255, 255, 255, 0.1);
          border-color: var(--accent, #7dd3fc);
          color: #f4f4f5;
        }
        .inline-control {
          display: inline-flex;
          align-items: center;
          gap: 5px;
        }

        .footer {
          padding: 10px 12px;
          border-top: 1px solid rgba(255, 255, 255, 0.07);
          display: flex;
          flex-direction: column;
          gap: 7px;
        }
        .footer-row {
          display: flex;
          gap: 6px;
          justify-content: space-between;
        }
        .footer .btn { flex: 1; justify-content: center; padding: 6px 8px; }
        .palette-btn {
          width: 100%;
          justify-content: space-between !important;
          padding: 7px 10px !important;
          background: rgba(255, 255, 255, 0.04);
        }
        .palette-btn-left { display: inline-flex; align-items: center; gap: 6px; }
      </style>

      <button class="fab" id="fab" title="BetterLook Studio · Alt+S" aria-label="Open BetterLook Studio">
        ${icon("sliders", 15)}
        <span class="fab-dot"></span>
      </button>

      <div class="backdrop" id="backdrop"></div>
      <aside class="drawer" id="drawer" aria-label="BetterLook Studio">
        <div class="header">
          <div class="title-group">
            <span class="title-ico">${icon("sliders", 14)}</span>
            <span class="title">BetterLook Studio</span>
            <span class="shortcut-badge">v${SKIN_VERSION}</span>
          </div>
          <div class="header-actions">
            <button class="zen-btn" id="zenBtn" title="Toggle Zen Mode (Alt+Z)">${icon("eye", 12)}<span id="zenBtnLabel">Zen</span></button>
            <button class="close-btn" id="closeBtn" aria-label="Close BetterLook Studio">${icon("x", 15)}</button>
          </div>
        </div>

        <div class="tabs" id="tabs">
          <button class="tab-btn active" data-tab="theme">${icon("palette", 12)}<span>Theme</span></button>
          <button class="tab-btn" data-tab="layout">${icon("layout", 12)}<span>Layout</span></button>
          <button class="tab-btn" data-tab="wallpaper">${icon("image", 12)}<span>Wallpaper</span></button>
          <button class="tab-btn" data-tab="motion">${icon("sparkles", 12)}<span>Motion</span></button>
        </div>

        <div class="body">
          <!-- TAB 1: THEME -->
          <div class="pane active" data-pane="theme">
            <div>
              <div class="section-label">Curated Themes</div>
              <div class="preset-grid" id="presetGrid"></div>
            </div>
            <div>
              <div class="section-label">Panel Contrast</div>
              <div class="segmented cols-3" id="contrastGroup" role="radiogroup" aria-label="Panel Contrast">
                <button type="button" class="seg-btn" data-contrast="clear">Clear</button>
                <button type="button" class="seg-btn" data-contrast="balanced">Balanced</button>
                <button type="button" class="seg-btn" data-contrast="readable">Readable</button>
              </div>
            </div>
            <div>
              <div class="section-label">Surface &amp; Accent</div>
              <div class="row">
                <span class="row-label"><span class="row-ico">${icon("palette", 13)}</span><span>Custom Accent</span></span>
                <input type="color" id="accentPicker" aria-label="Custom Accent Color" />
              </div>
              <div class="row">
                <span class="row-label"><span class="row-ico">${icon("layers", 13)}</span><span>Surface Opacity <span class="row-val" id="surfaceOpacityVal">68%</span></span></span>
                <input type="range" id="surfaceOpacitySlider" min="0.25" max="0.92" step="0.01" />
              </div>
              <div class="row">
                <span class="row-label"><span class="row-ico">${icon("sparkles", 13)}</span><span>Surface Blur <span class="row-val" id="surfaceBlurVal">16px</span></span></span>
                <input type="range" id="surfaceBlurSlider" min="0" max="28" step="1" />
              </div>
            </div>
          </div>

          <!-- TAB 2: LAYOUT -->
          <div class="pane" data-pane="layout">
            <div>
              <div class="section-label">Typography &amp; Geometry</div>
              <div class="row">
                <span class="row-label"><span class="row-ico">${icon("type", 13)}</span><span>Font Scale <span class="row-val" id="fontScaleVal">100%</span></span></span>
                <input type="range" id="fontScaleSlider" min="90" max="115" step="1" />
              </div>
              <div class="row">
                <span class="row-label"><span class="row-ico">${icon("layers", 13)}</span><span>Corner Radius <span class="row-val" id="uiRadiusVal">12px</span></span></span>
                <input type="range" id="uiRadiusSlider" min="6" max="18" step="1" />
              </div>
              <div class="row">
                <span class="row-label"><span class="row-ico">${icon("layout", 13)}</span><span>Chat Width <span class="row-val" id="chatMaxWidthVal">820px</span></span></span>
                <input type="range" id="chatMaxWidthSlider" min="680" max="1100" step="10" />
              </div>
              <div class="row">
                <span class="row-label"><span class="row-ico">${icon("layout", 13)}</span><span>Sidebar Width <span class="row-val" id="sidebarWidthVal">248px</span></span></span>
                <input type="range" id="sidebarWidthSlider" min="210" max="320" step="4" />
              </div>
            </div>

            <div>
              <div class="section-label">Workspace &amp; Widgets</div>
              <div class="row">
                <span class="row-label"><span class="row-ico">${icon("layout", 13)}</span><span>Compact Sidebar</span></span>
                <button class="toggle" id="compactSidebarToggle" aria-label="Compact Sidebar"></button>
              </div>
              <div class="row">
                <span class="row-label"><span class="row-ico">${icon("activity", 13)}</span><span>PC Hardware HUD</span></span>
                <button class="toggle" id="hudWidgetToggle" aria-label="PC Hardware HUD"></button>
              </div>
              <div class="sub-card" id="hudOptionsCard">
                <div class="row" style="padding:2px 0;">
                  <span class="row-label"><span class="row-ico">${icon("clock", 12)}</span><span>Refresh Rate</span></span>
                  <div class="segmented cols-3" id="hudIntervalGroup" style="width:136px;">
                    <button type="button" class="seg-btn" data-hud-interval="1000">1s</button>
                    <button type="button" class="seg-btn" data-hud-interval="2000">2s</button>
                    <button type="button" class="seg-btn" data-hud-interval="5000">5s</button>
                  </div>
                </div>
                <div class="row" style="padding:2px 0;">
                  <span class="row-label"><span class="row-ico">${icon("memory", 12)}</span><span>RAM Display</span></span>
                  <div class="segmented cols-2" id="hudRamFmtGroup" style="width:110px;">
                    <button type="button" class="seg-btn" data-ram-fmt="gb">GB</button>
                    <button type="button" class="seg-btn" data-ram-fmt="pct">%</button>
                  </div>
                </div>
                <div>
                  <div class="section-label" style="margin-bottom:5px;">Visible Metrics</div>
                  <div class="chip-group" id="hudMetricChips">
                    <button type="button" class="chip-btn" data-hud-metric="hudShowCpu">CPU</button>
                    <button type="button" class="chip-btn" data-hud-metric="hudShowRam">RAM</button>
                    <button type="button" class="chip-btn" data-hud-metric="hudShowGpu">GPU</button>
                    <button type="button" class="chip-btn" data-hud-metric="hudShowDisk">Disk</button>
                    <button type="button" class="chip-btn" data-hud-metric="hudShowUptime">Uptime</button>
                  </div>
                </div>
              </div>
              <div class="row">
                <span class="row-label"><span class="row-ico">${icon("timer", 13)}</span><span>Focus Timer</span></span>
                <button class="toggle" id="pomodoroToggle" aria-label="Focus Timer"></button>
              </div>
            </div>

            <div>
              <div class="section-label">Shortcuts</div>
              <div class="shortcuts-card">
                <div class="shortcut-row">
                  <span class="row-label"><span class="row-ico">${icon("sliders", 12)}</span><span>BetterLook Studio</span></span>
                  <span class="shortcut-badge">Alt+S</span>
                </div>
                <div class="shortcut-row">
                  <span class="row-label"><span class="row-ico">${icon("command", 12)}</span><span>Command Palette</span></span>
                  <span class="shortcut-badge">Alt+K</span>
                </div>
                <div class="shortcut-row">
                  <span class="row-label"><span class="row-ico">${icon("eyeOff", 12)}</span><span>Zen Mode</span></span>
                  <span class="shortcut-badge">Alt+Z</span>
                </div>
                <div class="shortcut-row">
                  <span class="row-label"><span class="row-ico">${icon("lock", 12)}</span><span>Lock Workspace</span></span>
                  <span class="shortcut-badge">Alt+L</span>
                </div>
              </div>
            </div>
          </div>

          <!-- TAB 3: WALLPAPER -->
          <div class="pane" data-pane="wallpaper">
            <div>
              <div class="section-label">Background Source</div>
              <div class="row">
                <span class="row-label"><span class="row-ico">${icon("image", 13)}</span><span>Mode</span></span>
                <select id="bgModeSelect" aria-label="Background Mode">
                  <option value="dot-field">Dot Field</option>
                  <option value="starfield">Deep Drift</option>
                  <option value="mesh-glow">Ambient Silk</option>
                  <option value="topo-grid">Perspective Grid</option>
                  <option value="fluid-waves">Fluid Waves</option>
                  <option value="custom">Custom Media</option>
                  <option value="none">None</option>
                </select>
              </div>
              <div class="inline-actions" style="margin-top:6px;">
                <label class="btn btn-accent">
                  ${icon("upload", 13)}
                  <span>Upload Image / GIF / MP4</span>
                  <input type="file" id="mediaUpload" accept="image/*,video/mp4,video/webm" hidden />
                </label>
                <button class="btn btn-danger" id="clearMediaBtn">${icon("trash", 13)}<span>Clear</span></button>
              </div>
              <div class="media-badge" id="mediaBadge" style="margin-top:6px;">No custom wallpaper loaded</div>
            </div>

            <div>
              <div class="section-label">Framing</div>
              <div class="row">
                <span class="row-label"><span class="row-ico">${icon("maximize2", 13)}</span><span>Fit</span></span>
                <div class="segmented cols-2" id="bgFitGroup" style="width:144px;">
                  <button type="button" class="seg-btn" data-bg-fit="cover">Cover</button>
                  <button type="button" class="seg-btn" data-bg-fit="contain">Contain</button>
                </div>
              </div>
              <div class="row">
                <span class="row-label"><span class="row-ico">${icon("layout", 13)}</span><span>Position</span></span>
                <div class="segmented cols-3" id="bgPosGroup" style="width:176px;">
                  <button type="button" class="seg-btn" data-bg-pos="center">Center</button>
                  <button type="button" class="seg-btn" data-bg-pos="top">Top</button>
                  <button type="button" class="seg-btn" data-bg-pos="bottom">Bottom</button>
                </div>
              </div>
            </div>

            <div>
              <div class="section-label">Atmosphere</div>
              <div class="row">
                <span class="row-label"><span class="row-ico">${icon("moon", 13)}</span><span>Dim <span class="row-val" id="dimVal">44%</span></span></span>
                <input type="range" id="dimSlider" min="0" max="0.9" step="0.02" />
              </div>
              <div class="row">
                <span class="row-label"><span class="row-ico">${icon("sparkles", 13)}</span><span>Blur <span class="row-val" id="blurVal">0px</span></span></span>
                <input type="range" id="blurSlider" min="0" max="20" step="1" />
              </div>
              <div class="row">
                <span class="row-label"><span class="row-ico">${icon("eye", 13)}</span><span>Vignette <span class="row-val" id="vignetteVal">36%</span></span></span>
                <input type="range" id="vignetteSlider" min="0" max="0.85" step="0.02" />
              </div>
              <div class="row">
                <span class="row-label"><span class="row-ico">${icon("eyeOff", 13)}</span><span>Auto-Dim in Chat</span></span>
                <button class="toggle" id="autoDimToggle" aria-label="Auto-Dim in Chat"></button>
              </div>
              <div class="row">
                <span class="row-label"><span class="row-ico">${icon("lock", 13)}</span><span>Lock Screen Wallpaper Echo</span></span>
                <button class="toggle" id="bootEchoToggle" aria-label="Lock Screen Wallpaper Echo"></button>
              </div>
            </div>
          </div>

          <!-- TAB 4: MOTION -->
          <div class="pane" data-pane="motion">
            <div>
              <div class="section-label">Boot Unlock Screen</div>
              <div class="row">
                <span class="row-label"><span class="row-ico">${icon("lock", 13)}</span><span>Style</span></span>
                <select id="bootModeSelect" aria-label="Boot Unlock Style">
                  <option value="slide-glass">Minimal Glass</option>
                  <option value="matrix-lock">Matrix Lock</option>
                  <option value="cipher-vault">Cipher Vault</option>
                  <option value="fingerprint-scan">Fingerprint Scan</option>
                  <option value="off">Off</option>
                </select>
              </div>
              <div class="inline-actions" style="margin-top:6px;">
                <button class="btn btn-accent" id="testLockBtn">${icon("lock", 13)}<span>Preview Lock</span></button>
              </div>
            </div>

            <div>
              <div class="section-label">Audio &amp; Click Sounds</div>
              <div class="row">
                <span class="row-label"><span class="row-ico">${icon("volume2", 13)}</span><span>Click Sound</span></span>
                <button class="toggle" id="clickSoundToggle" aria-label="Click Sound"></button>
              </div>
              <div class="row">
                <span class="row-label"><span class="row-ico">${icon("volume1", 13)}</span><span>Style</span></span>
                <div class="inline-control">
                  <select id="clickStyleSelect" aria-label="Click Sound Style">
                    ${CLICK_SOUND_STYLES.map((s) => `<option value="${s.id}">${s.label}</option>`).join("")}
                  </select>
                  <button type="button" class="btn" id="previewClickBtn" title="Preview Click Sound" style="padding:5px 8px;">
                    ${icon("play", 11)}<span>Preview</span>
                  </button>
                </div>
              </div>
              <div class="row">
                <span class="row-label"><span class="row-ico">${icon("volume2", 13)}</span><span>Click Volume <span class="row-val" id="clickVolVal">45%</span></span></span>
                <input type="range" id="clickVolSlider" min="0.05" max="1" step="0.05" />
              </div>
              <div class="row">
                <span class="row-label"><span class="row-ico">${icon("zap", 13)}</span><span>Trigger Scope</span></span>
                <div class="segmented cols-2" id="clickScopeGroup" style="width:166px;">
                  <button type="button" class="seg-btn" data-click-scope="ui-only">UI Controls</button>
                  <button type="button" class="seg-btn" data-click-scope="everywhere">All Clicks</button>
                </div>
              </div>
            </div>

            <div>
              <div class="section-label">Ambient Focus Audio</div>
              <div class="row">
                <span class="row-label"><span class="row-ico" id="ambientIco">${icon("volume2", 13)}</span><span>Soundscape</span></span>
                <select id="ambientSoundSelect" aria-label="Ambient Focus Audio">
                  <option value="off">Off</option>
                  <option value="rain">Soft Rain</option>
                  <option value="brown-noise">Brown Noise</option>
                </select>
              </div>
              <div class="row">
                <span class="row-label"><span class="row-ico">${icon("volume2", 13)}</span><span>Volume <span class="row-val" id="ambientVolVal">25%</span></span></span>
                <input type="range" id="ambientVolSlider" min="0" max="1" step="0.05" />
              </div>
            </div>

            <div>
              <div class="section-label">Interactions</div>
              <div id="fxToggles"></div>
            </div>
          </div>
        </div>

        <div class="footer">
          <button class="btn palette-btn" id="openPaletteBtn">
            <span class="palette-btn-left">${icon("command", 13)}<span>Command Palette</span></span>
            <span class="shortcut-badge">Alt+K</span>
          </button>
          <div class="footer-row">
            <button class="btn" id="exportBtn">${icon("download", 12)}<span>Export</span></button>
            <label class="btn">
              ${icon("upload", 12)}
              <span>Import</span>
              <input type="file" id="importInput" accept="application/json" hidden />
            </label>
            <button class="btn btn-danger" id="resetBtn">${icon("rotateCcw", 12)}<span>Reset</span></button>
          </div>
        </div>
      </aside>
    `;

    const fab = shadow.getElementById("fab");
    const drawer = shadow.getElementById("drawer");
    const backdrop = shadow.getElementById("backdrop");
    const closeBtn = shadow.getElementById("closeBtn");
    const zenBtn = shadow.getElementById("zenBtn");
    const zenBtnLabel = shadow.getElementById("zenBtnLabel");
    const tabBtns = Array.from(shadow.querySelectorAll(".tab-btn"));
    const panes = Array.from(shadow.querySelectorAll(".pane"));
    const presetGrid = shadow.getElementById("presetGrid");
    const contrastBtns = Array.from(shadow.querySelectorAll("[data-contrast]"));
    const accentPicker = shadow.getElementById("accentPicker");
    const surfaceOpacitySlider = shadow.getElementById("surfaceOpacitySlider");
    const surfaceOpacityVal = shadow.getElementById("surfaceOpacityVal");
    const surfaceBlurSlider = shadow.getElementById("surfaceBlurSlider");
    const surfaceBlurVal = shadow.getElementById("surfaceBlurVal");

    // Layout refs
    const fontScaleSlider = shadow.getElementById("fontScaleSlider");
    const fontScaleVal = shadow.getElementById("fontScaleVal");
    const uiRadiusSlider = shadow.getElementById("uiRadiusSlider");
    const uiRadiusVal = shadow.getElementById("uiRadiusVal");
    const chatMaxWidthSlider = shadow.getElementById("chatMaxWidthSlider");
    const chatMaxWidthVal = shadow.getElementById("chatMaxWidthVal");
    const sidebarWidthSlider = shadow.getElementById("sidebarWidthSlider");
    const sidebarWidthVal = shadow.getElementById("sidebarWidthVal");
    const compactSidebarToggle = shadow.getElementById("compactSidebarToggle");
    const hudWidgetToggle = shadow.getElementById("hudWidgetToggle");
    const hudOptionsCard = shadow.getElementById("hudOptionsCard");
    const hudIntervalBtns = Array.from(shadow.querySelectorAll("[data-hud-interval]"));
    const hudRamFmtBtns = Array.from(shadow.querySelectorAll("[data-ram-fmt]"));
    const hudMetricBtns = Array.from(shadow.querySelectorAll("[data-hud-metric]"));
    const pomodoroToggle = shadow.getElementById("pomodoroToggle");

    // Wallpaper refs
    const bgModeSelect = shadow.getElementById("bgModeSelect");
    const mediaUpload = shadow.getElementById("mediaUpload");
    const clearMediaBtn = shadow.getElementById("clearMediaBtn");
    const mediaBadge = shadow.getElementById("mediaBadge");
    const bgFitBtns = Array.from(shadow.querySelectorAll("[data-bg-fit]"));
    const bgPosBtns = Array.from(shadow.querySelectorAll("[data-bg-pos]"));
    const dimSlider = shadow.getElementById("dimSlider");
    const dimVal = shadow.getElementById("dimVal");
    const blurSlider = shadow.getElementById("blurSlider");
    const blurVal = shadow.getElementById("blurVal");
    const vignetteSlider = shadow.getElementById("vignetteSlider");
    const vignetteVal = shadow.getElementById("vignetteVal");
    const autoDimToggle = shadow.getElementById("autoDimToggle");
    const bootEchoToggle = shadow.getElementById("bootEchoToggle");

    // Motion & Audio refs
    const bootModeSelect = shadow.getElementById("bootModeSelect");
    const testLockBtn = shadow.getElementById("testLockBtn");
    const clickSoundToggle = shadow.getElementById("clickSoundToggle");
    const clickStyleSelect = shadow.getElementById("clickStyleSelect");
    const previewClickBtn = shadow.getElementById("previewClickBtn");
    const clickVolSlider = shadow.getElementById("clickVolSlider");
    const clickVolVal = shadow.getElementById("clickVolVal");
    const clickScopeBtns = Array.from(shadow.querySelectorAll("[data-click-scope]"));
    const ambientSoundSelect = shadow.getElementById("ambientSoundSelect");
    const ambientIco = shadow.getElementById("ambientIco");
    const ambientVolSlider = shadow.getElementById("ambientVolSlider");
    const ambientVolVal = shadow.getElementById("ambientVolVal");
    const fxToggles = shadow.getElementById("fxToggles");

    // Footer refs
    const openPaletteBtn = shadow.getElementById("openPaletteBtn");
    const exportBtn = shadow.getElementById("exportBtn");
    const importInput = shadow.getElementById("importInput");
    const resetBtn = shadow.getElementById("resetBtn");

    const toggleDefs = [
      { key: "glassPrompt", label: "Glass Surfaces", ico: "layers" },
      { key: "statusGlow", label: "Status Border", ico: "zap" },
      { key: "cursorSpotlight", label: "Pointer Glow", ico: "sparkles" },
      { key: "cursorHalo", label: "Spring Cursor Halo", ico: "sparkles" },
      { key: "clickBurst", label: "Click Ripple", ico: "zap" },
      { key: "typingPulse", label: "Typing Pulse", ico: "terminal" },
      { key: "reduceMotion", label: "Reduce Motion", ico: "eyeOff" }
    ];

    function applyFabPosition() {
      if (config.fabPos && typeof config.fabPos.left === "number" && typeof config.fabPos.top === "number") {
        const left = clamp(config.fabPos.left, 8, Math.max(8, window.innerWidth - 44));
        const top = clamp(config.fabPos.top, 8, Math.max(8, window.innerHeight - 44));
        fab.style.left = `${left}px`;
        fab.style.top = `${top}px`;
        fab.style.right = "auto";
        fab.style.bottom = "auto";
      } else {
        fab.style.left = "";
        fab.style.top = "";
        fab.style.right = "18px";
        fab.style.bottom = "18px";
      }
    }

    let isOpen = false;
    function setOpen(next) {
      isOpen = Boolean(next);
      studioOpen = isOpen;
      drawer.classList.toggle("open", isOpen);
      backdrop.classList.toggle("open", isOpen);
      fab.classList.toggle("hidden", isOpen);
      if (isOpen) renderStudioState();
      const widgets = getWidgets();
      if (widgets && typeof widgets.sync === "function") widgets.sync();
    }
    setStudioOpenFn = setOpen;

    function setTab(tabName) {
      tabBtns.forEach((b) => b.classList.toggle("active", b.getAttribute("data-tab") === tabName));
      panes.forEach((p) => p.classList.toggle("active", p.getAttribute("data-pane") === tabName));
    }

    function renderStudioState() {
      host.style.setProperty("--accent", config.accent);
      drawer.style.setProperty("--accent", config.accent);
      fab.style.setProperty("--accent", config.accent);
      applyFabPosition();

      zenBtn.classList.toggle("active", Boolean(config.zenMode));
      zenBtnLabel.textContent = config.zenMode ? "Zen On" : "Zen";

      // Theme tab
      presetGrid.innerHTML = Object.entries(PRESETS)
        .map(([id, p]) => `
          <button class="preset-card ${config.preset === id ? "active" : ""}" data-preset="${id}">
            <span class="swatches">
              <span class="swatch" style="background:${p.accent};"></span>
              <span class="swatch" style="background:${p.accentSecondary};"></span>
            </span>
            <span class="preset-name">${p.name}</span>
          </button>
        `)
        .join("");

      presetGrid.querySelectorAll("[data-preset]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-preset");
          boundSfx.click();
          applyPresetById(id);
        });
      });

      accentPicker.value = config.accent;
      contrastBtns.forEach((btn) => {
        btn.classList.toggle("active", btn.getAttribute("data-contrast") === (config.panelContrast || "balanced"));
      });
      surfaceOpacitySlider.value = String(config.surfaceOpacity);
      surfaceOpacityVal.textContent = `${Math.round(Number(config.surfaceOpacity) * 100)}%`;
      surfaceBlurSlider.value = String(config.surfaceBlur);
      surfaceBlurVal.textContent = `${config.surfaceBlur}px`;

      // Layout tab
      fontScaleSlider.value = String(config.fontScale);
      fontScaleVal.textContent = `${config.fontScale}%`;
      uiRadiusSlider.value = String(config.uiRadius);
      uiRadiusVal.textContent = `${config.uiRadius}px`;
      chatMaxWidthSlider.value = String(config.chatMaxWidth);
      chatMaxWidthVal.textContent = `${config.chatMaxWidth}px`;
      sidebarWidthSlider.value = String(config.sidebarWidth);
      sidebarWidthVal.textContent = `${config.sidebarWidth}px`;
      compactSidebarToggle.classList.toggle("on", Boolean(config.compactSidebar));
      hudWidgetToggle.classList.toggle("on", Boolean(config.hudWidget));
      hudOptionsCard.classList.toggle("collapsed", !config.hudWidget);
      hudIntervalBtns.forEach((btn) => {
        btn.classList.toggle("active", Number(btn.getAttribute("data-hud-interval")) === Number(config.hudIntervalMs || 2000));
      });
      hudRamFmtBtns.forEach((btn) => {
        btn.classList.toggle("active", btn.getAttribute("data-ram-fmt") === (config.hudRamFormat || "gb"));
      });
      hudMetricBtns.forEach((btn) => {
        const key = btn.getAttribute("data-hud-metric");
        btn.classList.toggle("on", config[key] !== false);
      });
      pomodoroToggle.classList.toggle("on", Boolean(config.pomodoroEnabled));

      // Wallpaper tab
      bgModeSelect.value = config.bgMode;
      bgFitBtns.forEach((btn) => {
        btn.classList.toggle("active", btn.getAttribute("data-bg-fit") === (config.bgFit || "cover"));
      });
      bgPosBtns.forEach((btn) => {
        btn.classList.toggle("active", btn.getAttribute("data-bg-pos") === (config.bgPosition || "center"));
      });
      dimSlider.value = String(config.bgDim);
      dimVal.textContent = `${Math.round(Number(config.bgDim) * 100)}%`;
      blurSlider.value = String(config.bgBlur);
      blurVal.textContent = `${config.bgBlur}px`;
      vignetteSlider.value = String(config.bgVignette ?? 0.36);
      vignetteVal.textContent = `${Math.round(Number(config.bgVignette ?? 0.36) * 100)}%`;
      autoDimToggle.classList.toggle("on", Boolean(config.autoDimOnChat));
      bootEchoToggle.classList.toggle("on", config.bootWallpaperEcho !== false);
      mediaBadge.textContent = config.customMediaName
        ? `Loaded: ${config.customMediaName}`
        : "No custom wallpaper loaded";

      // Motion & Audio tab
      bootModeSelect.value = config.bootMode;
      clickSoundToggle.classList.toggle("on", Boolean(config.sfxEnabled));
      clickStyleSelect.value = config.clickSoundStyle || "soft-tactile";
      const clickVol = config.clickSoundVolume != null ? Number(config.clickSoundVolume) : 0.45;
      clickVolSlider.value = String(clickVol);
      clickVolVal.textContent = `${Math.round(clickVol * 100)}%`;
      clickScopeBtns.forEach((btn) => {
        btn.classList.toggle("active", btn.getAttribute("data-click-scope") === (config.clickSoundScope || "ui-only"));
      });

      ambientSoundSelect.value = config.ambientSound || "off";
      const ambIconName = config.ambientSound === "rain"
        ? "cloudRain"
        : config.ambientSound === "brown-noise"
          ? "wind"
          : "volumeX";
      ambientIco.innerHTML = icon(ambIconName, 13);
      ambientVolSlider.value = String(config.ambientVolume ?? 0.25);
      ambientVolVal.textContent = `${Math.round((config.ambientVolume ?? 0.25) * 100)}%`;

      fxToggles.innerHTML = toggleDefs
        .map((t) => `
          <div class="row">
            <span class="row-label"><span class="row-ico">${icon(t.ico, 13)}</span><span>${t.label}</span></span>
            <button class="toggle ${config[t.key] ? "on" : ""}" data-toggle="${t.key}" aria-label="${t.label}"></button>
          </div>
        `)
        .join("");

      fxToggles.querySelectorAll("[data-toggle]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const key = btn.getAttribute("data-toggle");
          config[key] = !config[key];
          boundSfx.click();
          commitAll();
        });
      });
    }

    studioRefreshFn = renderStudioState;

    // Draggable FAB (>5px moves & saves position; <5px toggles drawer)
    let dragState = null;
    fab.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      const rect = fab.getBoundingClientRect();
      dragState = {
        id: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        origLeft: rect.left,
        origTop: rect.top,
        moved: false
      };
      fab.setPointerCapture(e.pointerId);
    });

    fab.addEventListener("pointermove", (e) => {
      if (!dragState || e.pointerId !== dragState.id) return;
      const dx = e.clientX - dragState.startX;
      const dy = e.clientY - dragState.startY;
      if (!dragState.moved && Math.hypot(dx, dy) > 5) {
        dragState.moved = true;
        fab.classList.add("dragging");
      }
      if (dragState.moved) {
        const left = clamp(dragState.origLeft + dx, 8, Math.max(8, window.innerWidth - 44));
        const top = clamp(dragState.origTop + dy, 8, Math.max(8, window.innerHeight - 44));
        fab.style.left = `${left}px`;
        fab.style.top = `${top}px`;
        fab.style.right = "auto";
        fab.style.bottom = "auto";
        config.fabPos = { left, top };
      }
    });

    fab.addEventListener("pointerup", (e) => {
      if (!dragState || e.pointerId !== dragState.id) return;
      const wasMoved = dragState.moved;
      dragState = null;
      fab.classList.remove("dragging");
      if (wasMoved) {
        saveConfig(config);
      } else {
        boundSfx.click();
        setOpen(!isOpen);
      }
    });

    tabBtns.forEach((b) => {
      b.addEventListener("click", () => setTab(b.getAttribute("data-tab")));
    });

    backdrop.addEventListener("click", () => setOpen(false));
    closeBtn.addEventListener("click", () => setOpen(false));

    zenBtn.addEventListener("click", () => {
      boundSfx.click();
      toggleZenMode();
    });

    // Theme controls
    contrastBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        config.panelContrast = btn.getAttribute("data-contrast") || "balanced";
        boundSfx.click();
        commitAll();
      });
    });

    accentPicker.addEventListener("input", () => {
      config.accent = accentPicker.value;
      config.preset = "custom";
      commitAll();
    });

    surfaceOpacitySlider.addEventListener("input", () => {
      config.surfaceOpacity = parseFloat(surfaceOpacitySlider.value);
      commitAll();
    });

    surfaceBlurSlider.addEventListener("input", () => {
      config.surfaceBlur = parseInt(surfaceBlurSlider.value, 10) || 0;
      commitAll();
    });

    // Layout controls
    fontScaleSlider.addEventListener("input", () => {
      config.fontScale = parseInt(fontScaleSlider.value, 10) || 100;
      commitAll();
    });

    uiRadiusSlider.addEventListener("input", () => {
      config.uiRadius = parseInt(uiRadiusSlider.value, 10) || 12;
      commitAll();
    });

    chatMaxWidthSlider.addEventListener("input", () => {
      config.chatMaxWidth = parseInt(chatMaxWidthSlider.value, 10) || 820;
      commitAll();
    });

    sidebarWidthSlider.addEventListener("input", () => {
      config.sidebarWidth = parseInt(sidebarWidthSlider.value, 10) || 248;
      commitAll();
    });

    compactSidebarToggle.addEventListener("click", () => {
      config.compactSidebar = !config.compactSidebar;
      boundSfx.click();
      commitAll();
    });

    hudWidgetToggle.addEventListener("click", () => {
      config.hudWidget = !config.hudWidget;
      boundSfx.click();
      commitAll();
    });

    hudIntervalBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        config.hudIntervalMs = Number(btn.getAttribute("data-hud-interval")) || 2000;
        boundSfx.click();
        commitAll();
      });
    });

    hudRamFmtBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        config.hudRamFormat = btn.getAttribute("data-ram-fmt") === "pct" ? "pct" : "gb";
        boundSfx.click();
        commitAll();
      });
    });

    hudMetricBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-hud-metric");
        config[key] = config[key] === false;
        boundSfx.click();
        commitAll();
      });
    });

    pomodoroToggle.addEventListener("click", () => {
      config.pomodoroEnabled = !config.pomodoroEnabled;
      boundSfx.click();
      commitAll();
    });

    // Wallpaper controls
    bgModeSelect.addEventListener("change", () => {
      config.bgMode = bgModeSelect.value;
      commitAll();
    });

    bgFitBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        config.bgFit = btn.getAttribute("data-bg-fit") || "cover";
        boundSfx.click();
        commitAll();
      });
    });

    bgPosBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        config.bgPosition = btn.getAttribute("data-bg-pos") || "center";
        boundSfx.click();
        commitAll();
      });
    });

    mediaUpload.addEventListener("change", async () => {
      const file = mediaUpload.files && mediaUpload.files[0];
      if (!file) return;
      try {
        await saveCustomMedia(file);
        if (currentMediaUrl) URL.revokeObjectURL(currentMediaUrl);
        currentMediaUrl = URL.createObjectURL(file);
        config.customMediaName = file.name;
        config.customMediaType = file.type;
        config.bgMode = "custom";
        commitAll();
      } catch (err) {
        mediaBadge.textContent = `Upload failed: ${err.message}`;
      }
      mediaUpload.value = "";
    });

    clearMediaBtn.addEventListener("click", async () => {
      await clearCustomMedia();
      if (currentMediaUrl) {
        URL.revokeObjectURL(currentMediaUrl);
        currentMediaUrl = null;
      }
      config.customMediaName = "";
      config.customMediaType = "";
      if (config.bgMode === "custom") config.bgMode = "dot-field";
      commitAll();
    });

    dimSlider.addEventListener("input", () => {
      config.bgDim = parseFloat(dimSlider.value);
      commitAll();
    });

    blurSlider.addEventListener("input", () => {
      config.bgBlur = parseInt(blurSlider.value, 10) || 0;
      commitAll();
    });

    vignetteSlider.addEventListener("input", () => {
      config.bgVignette = parseFloat(vignetteSlider.value);
      commitAll();
    });

    autoDimToggle.addEventListener("click", () => {
      config.autoDimOnChat = !config.autoDimOnChat;
      boundSfx.click();
      commitAll();
    });

    bootEchoToggle.addEventListener("click", () => {
      config.bootWallpaperEcho = !config.bootWallpaperEcho;
      boundSfx.click();
      commitAll();
    });

    // Motion & Audio controls
    bootModeSelect.addEventListener("change", () => {
      config.bootMode = bootModeSelect.value;
      commitAll();
    });

    testLockBtn.addEventListener("click", () => {
      const modeToTest = config.bootMode === "off" ? "slide-glass" : config.bootMode;
      setOpen(false);
      showBootLock(modeToTest);
    });

    clickSoundToggle.addEventListener("click", () => {
      config.sfxEnabled = !config.sfxEnabled;
      if (config.sfxEnabled) {
        const fx = getFx();
        if (fx && fx.sfx && typeof fx.sfx.previewClick === "function") {
          fx.sfx.previewClick(config.clickSoundStyle, config.clickSoundVolume);
        } else {
          boundSfx.click();
        }
      }
      commitAll();
    });

    clickStyleSelect.addEventListener("change", () => {
      config.clickSoundStyle = clickStyleSelect.value;
      commitAll();
      const fx = getFx();
      if (fx && fx.sfx && typeof fx.sfx.previewClick === "function") {
        fx.sfx.previewClick(config.clickSoundStyle, config.clickSoundVolume);
      }
    });

    previewClickBtn.addEventListener("click", () => {
      const fx = getFx();
      if (fx && fx.sfx && typeof fx.sfx.previewClick === "function") {
        fx.sfx.previewClick(config.clickSoundStyle, config.clickSoundVolume);
      } else {
        boundSfx.click();
      }
    });

    clickVolSlider.addEventListener("input", () => {
      config.clickSoundVolume = parseFloat(clickVolSlider.value);
      commitAll();
    });

    clickScopeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        config.clickSoundScope = btn.getAttribute("data-click-scope") === "everywhere" ? "everywhere" : "ui-only";
        boundSfx.click();
        commitAll();
      });
    });

    ambientSoundSelect.addEventListener("change", () => {
      config.ambientSound = ambientSoundSelect.value;
      commitAll();
      const label = config.ambientSound === "rain"
        ? "Soft Rain"
        : config.ambientSound === "brown-noise"
          ? "Brown Noise"
          : "Off";
      showToast(`Ambient Audio: ${label}`);
    });

    ambientVolSlider.addEventListener("input", () => {
      config.ambientVolume = parseFloat(ambientVolSlider.value);
      commitAll();
    });

    // Footer actions
    openPaletteBtn.addEventListener("click", () => {
      setOpen(false);
      const widgets = getWidgets();
      if (widgets && typeof widgets.togglePalette === "function") {
        widgets.togglePalette(true);
      }
    });

    exportBtn.addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(config, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `betterlook-theme-${config.preset || "custom"}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

    importInput.addEventListener("change", async () => {
      const file = importInput.files && importInput.files[0];
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        config = migrateConfig(parsed);
        commitAll();
      } catch {
        mediaBadge.textContent = "Invalid theme JSON.";
      }
      importInput.value = "";
    });

    resetBtn.addEventListener("click", () => {
      config = Object.assign({}, DEFAULT_CONFIG);
      commitAll();
    });

    window.addEventListener("resize", applyFabPosition, { passive: true });
    document.addEventListener("keydown", (e) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const key = String(e.key || "").toLowerCase();
        if (key === "s") {
          e.preventDefault();
          setOpen(!isOpen);
        } else if (key === "z") {
          e.preventDefault();
          toggleZenMode();
        } else if (key === "l") {
          e.preventDefault();
          showBootLock(config.bootMode === "off" ? "slide-glass" : config.bootMode);
        }
      } else if (e.key === "Escape" && isOpen) {
        setOpen(false);
      }
    });

    renderStudioState();
  }

  // =========================================================================
  // OpenCode DOM State Observer (Plan Mode, Streaming State, Active Chat)
  // =========================================================================
  function inspectAppState() {
    const root = document.documentElement;

    const msgCount = document.querySelectorAll(
      '[data-component="assistant-message"], [data-component="user-message"]'
    ).length;
    const nextHasChat = msgCount > 0;
    if (nextHasChat !== hasActiveChat) {
      hasActiveChat = nextHasChat;
      syncThemeClasses();
    }

    const isStreaming = Boolean(
      document.querySelector(
        '[data-oc-streaming="true"], [data-component="session-progress-indicator-v2"], [data-component="task-tool-spinner"]'
      )
    );
    root.classList.toggle("oc-skin-streaming", isStreaming);

    const explicitMode = document.body.getAttribute("data-oc-mode");
    let isPlan = explicitMode === "plan";
    if (!explicitMode) {
      const modeButtons = document.querySelectorAll("button");
      for (const b of modeButtons) {
        const txt = (b.textContent || "").trim().toLowerCase();
        if (txt === "plan" && (b.getAttribute("data-active") === "true" || b.getAttribute("aria-pressed") === "true")) {
          isPlan = true;
          break;
        }
      }
    }
    root.classList.toggle("oc-skin-mode-plan", isPlan);
  }

  // =========================================================================
  // Boot Orchestration
  // =========================================================================
  function init() {
    syncThemeClasses();

    const fx = getFx();
    if (fx) {
      if (typeof fx.createBackgroundLayers === "function") fx.createBackgroundLayers();
      if (typeof fx.createFxCanvas === "function") fx.createFxCanvas();
      if (typeof fx.startLoop === "function") fx.startLoop(() => config);
    }

    applyCustomMediaFromDb();
    createSkinStudio();

    const widgets = getWidgets();
    if (widgets && typeof widgets.init === "function") {
      widgets.init({
        getConfig: () => config,
        updateConfig: (patch) => {
          Object.assign(config, patch || {});
          commitAll();
        },
        applyPreset: (id) => applyPresetById(id),
        getPresets: () => PRESETS,
        previewLock: (mode) => showBootLock(mode),
        openStudio: (open) => {
          if (setStudioOpenFn) setStudioOpenFn(open !== false);
        },
        isStudioOpen: () => studioOpen,
        getFps: () => (fx && typeof fx.getFps === "function" ? fx.getFps() : 60),
        playClick: () => boundSfx.click()
      });
    }

    window.addEventListener(
      "resize",
      () => {
        if (fx && typeof fx.resize === "function") fx.resize();
      },
      { passive: true }
    );

    window.addEventListener(
      "pointermove",
      (e) => {
        document.documentElement.style.setProperty("--oc-mx", `${e.clientX}px`);
        document.documentElement.style.setProperty("--oc-my", `${e.clientY}px`);
        const hovering = config.cursorHalo
          ? Boolean(
              e.target &&
                e.target.closest &&
                e.target.closest('button, a, input, textarea, [role="button"], [contenteditable="true"]')
            )
          : false;
        if (fx && typeof fx.setPointer === "function") {
          fx.setPointer(e.clientX, e.clientY, hovering);
        }
      },
      { passive: true }
    );

    let ambientUnlocked = false;
    window.addEventListener(
      "pointerdown",
      (e) => {
        if (fx && typeof fx.spawnClickBurst === "function") {
          fx.spawnClickBurst(e.clientX, e.clientY, config);
        }
        if (e.button === 0 || e.pointerType === "touch") {
          const inSkinHost = Boolean(
            e.target &&
              (e.target.id === "oc-skin-studio-host" ||
                e.target.id === "oc-skin-widgets-host" ||
                e.target.id === "oc-skin-boot-host")
          );
          if (!inSkinHost) {
            const isUiTarget = Boolean(
              e.target && e.target.closest && e.target.closest('button, a, input, select, label, [role="button"]')
            );
            if (config.clickSoundScope === "everywhere" || isUiTarget) {
              boundSfx.click();
            }
          }
        }
        if (!ambientUnlocked && config.ambientSound && config.ambientSound !== "off") {
          ambientUnlocked = true;
          if (fx && fx.ambient && typeof fx.ambient.update === "function") {
            fx.ambient.update(config);
          }
        }
      },
      { passive: true }
    );

    // Passive typing pulse on prompt textareas and OpenCode's contenteditable prompt-input
    let typingTimer = null;
    document.addEventListener(
      "input",
      (e) => {
        if (!config.typingPulse || config.zenMode || !e.target) return;
        const target = e.target;
        const isPrompt =
          target.tagName === "TEXTAREA" ||
          target.isContentEditable ||
          Boolean(target.closest && target.closest('[data-component="prompt-input"], [contenteditable="true"]'));
        if (!isPrompt) return;
        document.documentElement.classList.add("oc-skin-typing");
        if (typingTimer) clearTimeout(typingTimer);
        typingTimer = setTimeout(() => {
          typingTimer = null;
          document.documentElement.classList.remove("oc-skin-typing");
        }, 260);
      },
      { passive: true }
    );

    let obsTimer = null;
    const observer = new MutationObserver(() => {
      if (obsTimer) return;
      obsTimer = setTimeout(() => {
        obsTimer = null;
        inspectAppState();
      }, 150);
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-oc-mode", "data-oc-streaming", "data-active"]
    });

    inspectAppState();

    if (!config.zenMode && config.bootMode && config.bootMode !== "off") {
      showBootLock(config.bootMode);
    }

    window.OpenCodeSkin = {
      version: SKIN_VERSION,
      previewLock: (mode) => showBootLock(mode),
      togglePalette: (forceOpen) => {
        const w = getWidgets();
        if (w && typeof w.togglePalette === "function") w.togglePalette(forceOpen);
      },
      toggleZen: () => toggleZenMode(),
      showToast: (msg) => showToast(msg),
      getConfig: () => Object.assign({}, config)
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
