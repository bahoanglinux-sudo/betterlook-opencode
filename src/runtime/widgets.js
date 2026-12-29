(() => {
  "use strict";

  if (window.__OC_SKIN_WIDGETS__) return;

  const TELEMETRY_ENDPOINT = "./__oc_skin__/telemetry";
  const DEFAULT_POLL_MS = 2000;
  const SPARKLINE_POINTS = 24;
  const FOCUS_SECONDS = 25 * 60;
  const BREAK_SECONDS = 5 * 60;

  function icon(name, size = 16, extraClass = "") {
    if (typeof window.__OC_SKIN_ICON__ === "function") {
      return window.__OC_SKIN_ICON__(name, size, extraClass);
    }
    const cls = extraClass ? ` class="${extraClass}"` : "";
    return `<svg${cls} width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="7"/></svg>`;
  }

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function shortCpuName(raw) {
    if (!raw) return "CPU";
    let s = String(raw)
      .replace(/\(R\)|\(TM\)|\(C\)/gi, "")
      .replace(/\bCPU\b/gi, "")
      .replace(/\bProcessor\b/gi, "")
      .replace(/\bwith Radeon.*$/i, "")
      .replace(/\bwith Graphics.*$/i, "")
      .replace(/\s*@\s*[\d.]+\s*GHz/gi, "")
      .replace(/^\s*AMD\s+/i, "")
      .replace(/^\s*Intel\s+Core\s+/i, "Core ")
      .replace(/^\s*Intel\s+/i, "")
      .replace(/\s+\d+-Core\b/i, "")
      .replace(/\s+/g, " ")
      .trim();
    if (s.length > 20) s = s.slice(0, 19).trim() + "…";
    return s || "CPU";
  }

  function shortGpuName(raw) {
    if (!raw) return "";
    let s = String(raw)
      .replace(/\(R\)|\(TM\)/gi, "")
      .replace(/^\s*NVIDIA\s+GeForce\s+/i, "")
      .replace(/^\s*NVIDIA\s+/i, "")
      .replace(/^\s*AMD\s+Radeon\s+/i, "Radeon ")
      .replace(/^\s*Intel\s+/i, "Intel ")
      .replace(/\s+/g, " ")
      .trim();
    if (s.length > 22) s = s.slice(0, 21).trim() + "…";
    return s;
  }

  function formatUptime(sec) {
    const total = Math.max(0, Math.floor(Number(sec) || 0));
    const d = Math.floor(total / 86400);
    const h = Math.floor((total % 86400) / 3600);
    const m = Math.floor((total % 3600) / 60);
    if (d > 0) return `Up ${d}d ${h}h`;
    if (h > 0) return `Up ${h}h ${m}m`;
    return `Up ${m}m`;
  }

  function formatTimer(sec) {
    const s = Math.max(0, Math.floor(sec));
    const mm = String(Math.floor(s / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    return `${mm}:${ss}`;
  }

  function getAlertLevel(kind, val) {
    if (typeof val !== "number" || !Number.isFinite(val)) return "";
    if (kind === "cpu" || kind === "ram") {
      if (val > 85) return "crit";
      if (val > 75) return "warn";
      return "";
    }
    if (kind === "disk") {
      if (val > 92) return "crit";
      if (val > 85) return "warn";
      return "";
    }
    if (kind === "gpuTemp") {
      if (val > 75) return "crit";
      if (val > 70) return "warn";
      return "";
    }
    return "";
  }

  function fuzzyScore(query, text) {
    const q = query.trim().toLowerCase();
    if (!q) return 1;
    const t = String(text || "").toLowerCase();
    const idx = t.indexOf(q);
    if (idx === 0) return 120;
    if (idx > 0) return 90 - Math.min(40, idx);
    let qi = 0;
    let score = 0;
    let streak = 0;
    for (let i = 0; i < t.length && qi < q.length; i++) {
      if (t[i] === q[qi]) {
        qi++;
        streak++;
        score += 4 + streak * 2;
      } else {
        streak = 0;
      }
    }
    return qi === q.length ? score : 0;
  }

  function playPomodoroChime() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((freq, i) => {
        const now = ctx.currentTime + i * 0.14;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.04, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.58);
      });
      setTimeout(() => {
        ctx.close().catch(() => {});
      }, 1500);
    } catch {
      // Ignore Web Audio errors when autoplay blocked
    }
  }

  // =========================================================================
  // Widget State
  // =========================================================================
  let api = null;
  let host = null;
  let shadow = null;
  let initialized = false;

  let pollTimer = null;
  let activePollMs = 0;
  let pollInFlight = false;
  const pageStartMs = performance.now();

  let telemetry = {
    ok: false,
    source: "fallback",
    cpuPct: null,
    cpuModel: "",
    cpuCores: navigator.hardwareConcurrency || null,
    cpuFreqGhz: null,
    ramUsedGb: null,
    ramTotalGb: null,
    ramPct: null,
    gpuName: null,
    gpuUtil: null,
    gpuTemp: null,
    gpuMemUsedMb: null,
    gpuMemTotalMb: null,
    gpuPowerW: null,
    gpuFanPct: null,
    diskMount: null,
    diskUsedGb: null,
    diskTotalGb: null,
    diskFreeGb: null,
    diskPct: null,
    uptimeSec: 0,
    platform: navigator.platform || ""
  };
  const cpuHistory = new Array(SPARKLINE_POINTS).fill(0);
  let hasFirstCpuSample = false;

  // Pomodoro State
  const pomo = {
    phase: "focus",
    remaining: FOCUS_SECONDS,
    running: false,
    intervalId: null,
    flashUntil: 0
  };

  // Command Palette State
  let paletteOpen = false;
  let paletteQuery = "";
  let paletteIndex = 0;
  let filteredCommands = [];

  // Toast State
  let toastTimer = null;

  // DOM refs inside Shadow DOM
  let dom = {};

  function getConfig() {
    return api ? api.getConfig() : {};
  }

  function getPollIntervalMs() {
    const raw = Number(getConfig().hudIntervalMs);
    if (raw === 1000 || raw === 2000 || raw === 5000) return raw;
    return DEFAULT_POLL_MS;
  }

  // =========================================================================
  // Telemetry Polling & Summary
  // =========================================================================
  function updateFallbackTelemetry() {
    const mem = performance && performance.memory ? performance.memory : null;
    const usedGb = mem ? +(mem.usedJSHeapSize / (1024 * 1024 * 1024)).toFixed(2) : null;
    const totalGb = mem ? +(mem.jsHeapSizeLimit / (1024 * 1024 * 1024)).toFixed(1) : null;
    const pct = usedGb != null && totalGb ? Math.min(100, Math.round((usedGb / totalGb) * 100)) : null;

    telemetry = {
      ok: false,
      source: "fallback",
      cpuPct: null,
      cpuModel: navigator.hardwareConcurrency ? `${navigator.hardwareConcurrency} Threads` : "Browser",
      cpuCores: navigator.hardwareConcurrency || null,
      cpuFreqGhz: null,
      ramUsedGb: usedGb,
      ramTotalGb: totalGb,
      ramPct: pct,
      gpuName: null,
      gpuUtil: null,
      gpuTemp: null,
      gpuMemUsedMb: null,
      gpuMemTotalMb: null,
      gpuPowerW: null,
      gpuFanPct: null,
      diskMount: null,
      diskUsedGb: null,
      diskTotalGb: null,
      diskFreeGb: null,
      diskPct: null,
      uptimeSec: Math.floor((performance.now() - pageStartMs) / 1000),
      platform: "web"
    };
  }

  async function fetchTelemetry() {
    if (pollInFlight) return;
    pollInFlight = true;
    try {
      const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      const abortId = controller ? setTimeout(() => controller.abort(), 1600) : null;
      const res = await fetch(TELEMETRY_ENDPOINT, {
        cache: "no-store",
        signal: controller ? controller.signal : undefined
      });
      if (abortId) clearTimeout(abortId);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!data || typeof data !== "object") throw new Error("Invalid telemetry payload");

      telemetry = Object.assign({}, telemetry, data, { ok: Boolean(data.ok !== false) });
      const sample = typeof data.cpuPct === "number" && Number.isFinite(data.cpuPct)
        ? clamp(data.cpuPct, 0, 100)
        : 0;
      if (!hasFirstCpuSample) {
        hasFirstCpuSample = true;
        cpuHistory.fill(sample);
      } else {
        cpuHistory.push(sample);
        if (cpuHistory.length > SPARKLINE_POINTS) cpuHistory.shift();
      }
    } catch {
      if (!telemetry.ok) {
        updateFallbackTelemetry();
      } else {
        telemetry.uptimeSec = (telemetry.uptimeSec || 0) + Math.round(getPollIntervalMs() / 1000);
      }
    } finally {
      pollInFlight = false;
      renderHudData();
    }
  }

  function shouldPoll() {
    const cfg = getConfig();
    return !document.hidden && Boolean(cfg.hudWidget) && !cfg.zenMode;
  }

  function syncPolling() {
    if (shouldPoll()) {
      const targetMs = getPollIntervalMs();
      if (!pollTimer || activePollMs !== targetMs) {
        if (pollTimer) clearInterval(pollTimer);
        activePollMs = targetMs;
        fetchTelemetry();
        pollTimer = setInterval(() => {
          if (shouldPoll()) fetchTelemetry();
        }, targetMs);
      }
    } else if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
      activePollMs = 0;
    }
  }

  function getSummary() {
    if (!telemetry.ok) {
      if (telemetry.cpuCores) return `${telemetry.cpuCores} Cores · Live Preview`;
      return "";
    }
    const parts = [];
    if (telemetry.cpuModel) parts.push(shortCpuName(telemetry.cpuModel));
    if (typeof telemetry.ramTotalGb === "number" && telemetry.ramTotalGb > 0) {
      parts.push(`${Math.round(telemetry.ramTotalGb)} GB`);
    }
    if (telemetry.gpuName) parts.push(shortGpuName(telemetry.gpuName));
    return parts.join(" · ");
  }

  // =========================================================================
  // Pomodoro Logic
  // =========================================================================
  function getPhaseDuration() {
    return pomo.phase === "focus" ? FOCUS_SECONDS : BREAK_SECONDS;
  }

  function stopPomoTick() {
    if (pomo.intervalId) {
      clearInterval(pomo.intervalId);
      pomo.intervalId = null;
    }
  }

  function togglePomoRun() {
    pomo.running = !pomo.running;
    if (api && api.playClick) api.playClick();
    if (pomo.running) {
      stopPomoTick();
      pomo.intervalId = setInterval(() => {
        if (!pomo.running) return;
        pomo.remaining -= 1;
        if (pomo.remaining <= 0) {
          pomo.running = false;
          stopPomoTick();
          pomo.phase = pomo.phase === "focus" ? "break" : "focus";
          pomo.remaining = getPhaseDuration();
          pomo.flashUntil = Date.now() + 2400;
          playPomodoroChime();
        }
        renderPomodoro();
      }, 1000);
    } else {
      stopPomoTick();
    }
    renderPomodoro();
  }

  function resetPomo() {
    pomo.running = false;
    stopPomoTick();
    pomo.remaining = getPhaseDuration();
    if (api && api.playClick) api.playClick();
    renderPomodoro();
  }

  function switchPomoPhase() {
    pomo.running = false;
    stopPomoTick();
    pomo.phase = pomo.phase === "focus" ? "break" : "focus";
    pomo.remaining = getPhaseDuration();
    if (api && api.playClick) api.playClick();
    renderPomodoro();
  }

  // =========================================================================
  // Sparkline SVG Builder
  // =========================================================================
  function buildSparklinePaths(samples) {
    const w = 112;
    const h = 22;
    const padY = 2;
    const len = Math.max(2, samples.length);
    const stepX = w / (len - 1);
    const pts = samples.map((val, i) => {
      const x = +(i * stepX).toFixed(1);
      const norm = clamp(Number(val) || 0, 0, 100) / 100;
      const y = +(h - padY - norm * (h - padY * 2)).toFixed(1);
      return `${x},${y}`;
    });
    const linePoints = pts.join(" ");
    const areaPoints = `0,${h} ${linePoints} ${w},${h}`;
    return { linePoints, areaPoints };
  }

  // =========================================================================
  // Toast & Command Palette
  // =========================================================================
  const AMBIENT_ORDER = ["off", "rain", "brown-noise"];
  const AMBIENT_LABELS = {
    off: "Off",
    rain: "Soft Rain",
    "brown-noise": "Brown Noise"
  };

  const CONTRAST_ORDER = ["clear", "balanced", "readable"];
  const CONTRAST_LABELS = {
    clear: "Clear",
    balanced: "Balanced",
    readable: "Readable"
  };

  function showToast(message) {
    if (!initialized || !dom.toast || !dom.toastText) return;
    const text = String(message || "").trim();
    if (!text) return;
    dom.toastText.textContent = text;
    dom.toast.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastTimer = null;
      if (dom.toast) dom.toast.classList.remove("show");
    }, 1600);
  }

  function buildCommands() {
    const cfg = getConfig();
    const presets = api && typeof api.getPresets === "function" ? api.getPresets() : {};
    const list = [];

    // 1. Themes (all 8 curated themes)
    Object.entries(presets).forEach(([id, preset]) => {
      list.push({
        id: `theme:${id}`,
        group: "Themes",
        title: preset.name,
        subtitle: `Switch theme to ${preset.name}`,
        keywords: `theme color preset ${id} ${preset.name}`,
        swatches: [preset.accent, preset.accentSecondary],
        iconName: "palette",
        badge: cfg.preset === id ? "Active" : "",
        active: cfg.preset === id,
        run: () => {
          if (api && api.applyPreset) api.applyPreset(id);
          showToast(`Theme: ${preset.name}`);
        }
      });
    });

    // 2. Boot Unlock Previews (all 4 modes)
    list.push(
      {
        id: "boot:slide-glass",
        group: "Boot Unlock",
        title: "Preview Minimal Glass",
        subtitle: "Apple-inspired frosted glass lock with key-slide unlock",
        keywords: "boot lock screen minimal glass slide key apple macos preview unlock",
        iconName: "keyRound",
        badge: "Preview",
        run: () => {
          if (api && api.previewLock) api.previewLock("slide-glass");
        }
      },
      {
        id: "boot:matrix-lock",
        group: "Boot Unlock",
        title: "Preview Matrix Lock",
        subtitle: "Precision digital dial & restrained Matrix rain",
        keywords: "boot lock screen matrix preview unlock",
        iconName: "lock",
        badge: "Preview",
        run: () => {
          if (api && api.previewLock) api.previewLock("matrix-lock");
        }
      },
      {
        id: "boot:cipher-vault",
        group: "Boot Unlock",
        title: "Preview Cipher Vault",
        subtitle: "3-ring concentric vault & module decryption",
        keywords: "boot lock screen cipher vault preview unlock",
        iconName: "shieldCheck",
        badge: "Preview",
        run: () => {
          if (api && api.previewLock) api.previewLock("cipher-vault");
        }
      },
      {
        id: "boot:fingerprint-scan",
        group: "Boot Unlock",
        title: "Preview Fingerprint Scan",
        subtitle: "Biometric optical scanner with sweep laser",
        keywords: "boot lock screen fingerprint biometric scan preview unlock",
        iconName: "fingerprint",
        badge: "Preview",
        run: () => {
          if (api && api.previewLock) api.previewLock("fingerprint-scan");
        }
      }
    );

    // 3. Workspace & Controls
    const currentAmbient = AMBIENT_LABELS[cfg.ambientSound || "off"] || "Off";
    const currentContrast = CONTRAST_LABELS[cfg.panelContrast || "balanced"] || "Balanced";
    list.push(
      {
        id: "cycle:contrast",
        group: "Workspace",
        title: "Cycle Panel Contrast",
        subtitle: `Current: ${currentContrast} (Clear / Balanced / Readable)`,
        keywords: "panel contrast glass readability opacity surface clear balanced readable",
        iconName: "contrast",
        badge: currentContrast,
        active: cfg.panelContrast === "readable",
        run: () => {
          const idx = CONTRAST_ORDER.indexOf(cfg.panelContrast || "balanced");
          const next = CONTRAST_ORDER[(idx + 1) % CONTRAST_ORDER.length];
          if (api && api.updateConfig) api.updateConfig({ panelContrast: next });
          showToast(`Panel Contrast: ${CONTRAST_LABELS[next]}`);
        }
      },
      {
        id: "toggle:zen",
        group: "Workspace",
        title: "Toggle Zen Mode",
        subtitle: "Hide skin overlays & return to minimal surface",
        keywords: "zen mode minimal hide clean focus alt+z",
        iconName: cfg.zenMode ? "eyeOff" : "eye",
        shortcut: "Alt+Z",
        active: Boolean(cfg.zenMode),
        run: () => {
          const nextZen = !cfg.zenMode;
          if (api && api.updateConfig) api.updateConfig({ zenMode: nextZen });
          showToast(nextZen ? "Zen Mode On" : "Zen Mode Off");
        }
      },
      {
        id: "toggle:hud",
        group: "Workspace",
        title: "Toggle PC Monitor HUD",
        subtitle: "Show or hide live CPU, RAM, GPU, Disk & Uptime telemetry",
        keywords: "hud monitor telemetry hardware cpu ram gpu disk uptime",
        iconName: "activity",
        badge: cfg.hudWidget ? "On" : "Off",
        active: Boolean(cfg.hudWidget),
        run: () => {
          const nextHud = !cfg.hudWidget;
          if (api && api.updateConfig) api.updateConfig({ hudWidget: nextHud });
          showToast(nextHud ? "PC Monitor HUD On" : "PC Monitor HUD Off");
        }
      },
      {
        id: "toggle:compact-sidebar",
        group: "Workspace",
        title: "Toggle Compact Sidebar",
        subtitle: "Switch between compact and standard sidebar layout",
        keywords: "compact sidebar layout narrow width",
        iconName: "layout",
        badge: cfg.compactSidebar ? "On" : "Off",
        active: Boolean(cfg.compactSidebar),
        run: () => {
          const nextCompact = !cfg.compactSidebar;
          if (api && api.updateConfig) api.updateConfig({ compactSidebar: nextCompact });
          showToast(nextCompact ? "Compact Sidebar On" : "Compact Sidebar Off");
        }
      },
      {
        id: "toggle:pomodoro",
        group: "Workspace",
        title: "Toggle Focus Timer",
        subtitle: "25:00 Focus / 05:00 Break Pomodoro widget",
        keywords: "pomodoro focus timer break clock productivity",
        iconName: "timer",
        badge: cfg.pomodoroEnabled ? "On" : "Off",
        active: Boolean(cfg.pomodoroEnabled),
        run: () => {
          const nextPomo = !cfg.pomodoroEnabled;
          if (api && api.updateConfig) api.updateConfig({ pomodoroEnabled: nextPomo });
          showToast(nextPomo ? "Focus Timer On" : "Focus Timer Off");
        }
      },
      {
        id: "cycle:ambient",
        group: "Audio",
        title: "Cycle Ambient Audio",
        subtitle: `Current: ${currentAmbient} (Off / Rain / Brown Noise)`,
        keywords: "ambient sound audio rain brown noise focus music",
        iconName: cfg.ambientSound && cfg.ambientSound !== "off" ? "volume2" : "volumeX",
        badge: currentAmbient,
        active: Boolean(cfg.ambientSound && cfg.ambientSound !== "off"),
        run: () => {
          const idx = AMBIENT_ORDER.indexOf(cfg.ambientSound || "off");
          const next = AMBIENT_ORDER[(idx + 1) % AMBIENT_ORDER.length];
          if (api && api.updateConfig) api.updateConfig({ ambientSound: next });
          showToast(`Ambient Audio: ${AMBIENT_LABELS[next]}`);
        }
      },
      {
        id: "open:studio",
        group: "Studio",
        title: "Open BetterLook Studio",
        subtitle: "Customize themes, layout, wallpaper & motion",
        keywords: "betterlook theme studio drawer settings preferences customize alt+s",
        iconName: "sliders",
        shortcut: "Alt+S",
        run: () => {
          if (api && api.openStudio) api.openStudio(true);
        }
      }
    );

    return list;
  }

  function filterCommands(query) {
    const all = buildCommands();
    if (!query || !query.trim()) return all;
    return all
      .map((cmd) => {
        const s = Math.max(
          fuzzyScore(query, cmd.title) * 1.4,
          fuzzyScore(query, cmd.group) * 0.9,
          fuzzyScore(query, cmd.subtitle) * 0.7,
          fuzzyScore(query, cmd.keywords) * 0.8
        );
        return { cmd, score: s };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.cmd);
  }

  function renderPaletteList() {
    if (!dom.cmdList) return;
    filteredCommands = filterCommands(paletteQuery);
    if (paletteIndex >= filteredCommands.length) paletteIndex = Math.max(0, filteredCommands.length - 1);

    if (filteredCommands.length === 0) {
      dom.cmdList.innerHTML = `<div class="cmd-empty">No matching commands for "${escapeHtml(paletteQuery)}"</div>`;
      return;
    }

    let lastGroup = "";
    const parts = [];
    filteredCommands.forEach((cmd, idx) => {
      if (!paletteQuery.trim() && cmd.group !== lastGroup) {
        lastGroup = cmd.group;
        parts.push(`<div class="cmd-group">${escapeHtml(cmd.group)}</div>`);
      }
      const isSelected = idx === paletteIndex;
      const leading = cmd.swatches
        ? `<span class="cmd-swatches"><span class="sw" style="background:${cmd.swatches[0]}"></span><span class="sw" style="background:${cmd.swatches[1]}"></span></span>`
        : `<span class="cmd-ico">${icon(cmd.iconName, 14)}</span>`;
      const trailing = cmd.shortcut
        ? `<kbd class="cmd-kbd">${escapeHtml(cmd.shortcut)}</kbd>`
        : cmd.badge
          ? `<span class="cmd-badge ${cmd.active ? "on" : ""}">${cmd.active ? icon("check", 11) : ""}${escapeHtml(cmd.badge)}</span>`
          : "";
      parts.push(`
        <button type="button" class="cmd-item ${isSelected ? "selected" : ""}" data-cmd-idx="${idx}">
          ${leading}
          <span class="cmd-text">
            <span class="cmd-title">${escapeHtml(cmd.title)}</span>
            <span class="cmd-sub">${escapeHtml(cmd.subtitle)}</span>
          </span>
          ${trailing}
        </button>
      `);
    });

    dom.cmdList.innerHTML = parts.join("");

    dom.cmdList.querySelectorAll("[data-cmd-idx]").forEach((btn) => {
      const idx = Number(btn.getAttribute("data-cmd-idx"));
      btn.addEventListener("mouseenter", () => {
        if (paletteIndex === idx) return;
        paletteIndex = idx;
        updatePaletteSelectionOnly();
      });
      btn.addEventListener("click", () => {
        executeCommand(idx);
      });
    });

    scrollSelectedIntoView();
  }

  function updatePaletteSelectionOnly() {
    if (!dom.cmdList) return;
    dom.cmdList.querySelectorAll("[data-cmd-idx]").forEach((el) => {
      const idx = Number(el.getAttribute("data-cmd-idx"));
      el.classList.toggle("selected", idx === paletteIndex);
    });
    scrollSelectedIntoView();
  }

  function scrollSelectedIntoView() {
    if (!dom.cmdList) return;
    const sel = dom.cmdList.querySelector(".cmd-item.selected");
    if (sel && sel.scrollIntoView) {
      sel.scrollIntoView({ block: "nearest" });
    }
  }

  function executeCommand(idx) {
    const cmd = filteredCommands[idx];
    if (!cmd) return;
    if (api && api.playClick) api.playClick();
    togglePalette(false);
    try {
      cmd.run();
    } catch {
      // keep resilient
    }
  }

  function togglePalette(forceOpen) {
    if (!initialized) return;
    const next = typeof forceOpen === "boolean" ? forceOpen : !paletteOpen;
    if (next === paletteOpen) return;
    paletteOpen = next;
    dom.paletteBackdrop.classList.toggle("open", paletteOpen);
    dom.paletteModal.classList.toggle("open", paletteOpen);

    if (paletteOpen) {
      paletteQuery = "";
      paletteIndex = 0;
      dom.paletteInput.value = "";
      renderPaletteList();
      requestAnimationFrame(() => {
        dom.paletteInput.focus();
      });
    } else {
      dom.paletteInput.blur();
    }
  }

  // =========================================================================
  // HUD Rendering & Positioning (Customizable, Zero FPS)
  // =========================================================================
  function isStudioOpenSafe() {
    return Boolean(api && typeof api.isStudioOpen === "function" && api.isStudioOpen());
  }

  function applyHudPosition() {
    if (!dom.hud) return;
    const cfg = getConfig();
    const drawerOpen = isStudioOpenSafe();
    const drawerReserve = 388;
    const rect = dom.hud.getBoundingClientRect();
    const cardW = rect.width || (cfg.hudCompact ? 240 : 254);
    const cardH = rect.height || (cfg.hudCompact ? 34 : 180);

    if (cfg.hudPos && typeof cfg.hudPos.left === "number" && typeof cfg.hudPos.top === "number") {
      let maxLeft = Math.max(8, window.innerWidth - cardW - 8);
      if (drawerOpen) {
        maxLeft = Math.max(8, window.innerWidth - drawerReserve - cardW);
      }
      const maxTop = Math.max(8, window.innerHeight - cardH - 8);
      const left = clamp(cfg.hudPos.left, 8, maxLeft);
      const top = clamp(cfg.hudPos.top, 8, maxTop);
      dom.hud.style.left = `${left}px`;
      dom.hud.style.top = `${top}px`;
      dom.hud.style.right = "auto";
    } else {
      const rightOffset = drawerOpen
        ? Math.min(drawerReserve, Math.max(16, window.innerWidth - cardW - 12))
        : 16;
      dom.hud.style.left = "";
      dom.hud.style.top = "54px";
      dom.hud.style.right = `${rightOffset}px`;
    }

    if (dom.pomoMini) {
      dom.pomoMini.style.right = drawerOpen ? `${drawerReserve}px` : "16px";
    }
  }

  function applyLevelClass(el, level) {
    if (!el) return;
    el.classList.toggle("level-warn", level === "warn");
    el.classList.toggle("level-crit", level === "crit");
  }

  function renderHudData() {
    if (!dom.hud) return;
    const cfg = getConfig();
    const showCpu = cfg.hudShowCpu !== false;
    const showRam = cfg.hudShowRam !== false;
    const showGpu = cfg.hudShowGpu !== false;
    const showDisk = cfg.hudShowDisk !== false;
    const showUptime = cfg.hudShowUptime !== false;
    const ramFormat = cfg.hudRamFormat === "pct" ? "pct" : "gb";

    const cpuLevel = getAlertLevel("cpu", telemetry.cpuPct);
    const ramLevel = getAlertLevel("ram", telemetry.ramPct);
    const gpuTempLevel = getAlertLevel("gpuTemp", telemetry.gpuTemp);
    const diskLevel = getAlertLevel("disk", telemetry.diskPct);

    const hasGpu = Boolean(telemetry.gpuName || telemetry.gpuUtil != null || telemetry.gpuTemp != null);
    const hasDisk = typeof telemetry.diskTotalGb === "number" && telemetry.diskTotalGb > 0;

    // 1. Compact Pill (strictly enabled metrics, zero FPS)
    const compactItems = [];
    if (showCpu) {
      const cpuText = telemetry.cpuPct != null ? `${Math.round(telemetry.cpuPct)}%` : `${telemetry.cpuCores || "--"}T`;
      const cls = cpuLevel ? ` level-${cpuLevel}` : "";
      compactItems.push(`<span class="mono metric-chip${cls}">CPU ${escapeHtml(cpuText)}</span>`);
    }
    if (showRam) {
      let ramStr = "--";
      if (ramFormat === "pct" && telemetry.ramPct != null) {
        ramStr = `${Math.round(telemetry.ramPct)}%`;
      } else if (telemetry.ramUsedGb != null) {
        ramStr = `${telemetry.ramUsedGb.toFixed(1)}G`;
      } else if (telemetry.ramPct != null) {
        ramStr = `${Math.round(telemetry.ramPct)}%`;
      }
      const cls = ramLevel ? ` level-${ramLevel}` : "";
      compactItems.push(`<span class="mono metric-chip${cls}">RAM ${escapeHtml(ramStr)}</span>`);
    }
    if (showGpu && hasGpu) {
      let gpuStr = "";
      if (telemetry.gpuTemp != null) gpuStr = `${Math.round(telemetry.gpuTemp)}°C`;
      else if (telemetry.gpuUtil != null) gpuStr = `${Math.round(telemetry.gpuUtil)}%`;
      if (gpuStr) {
        const cls = gpuTempLevel ? ` level-${gpuTempLevel}` : "";
        compactItems.push(`<span class="mono metric-chip${cls}">GPU ${escapeHtml(gpuStr)}</span>`);
      }
    }
    if (showDisk && hasDisk && telemetry.diskFreeGb != null) {
      const cls = diskLevel ? ` level-${diskLevel}` : "";
      compactItems.push(`<span class="mono metric-chip${cls}">Disk ${Math.round(telemetry.diskFreeGb)}G</span>`);
    }
    if (showUptime && compactItems.length === 0) {
      compactItems.push(`<span class="mono metric-chip">${escapeHtml(formatUptime(telemetry.uptimeSec))}</span>`);
    }
    dom.compactMetrics.innerHTML = compactItems.length > 0
      ? compactItems.join('<span class="sep">&middot;</span>')
      : '<span class="mono metric-chip">System</span>';

    // 2. Expanded Card — CPU
    dom.cpuSection.style.display = showCpu ? "flex" : "none";
    if (showCpu) {
      applyLevelClass(dom.cpuSection, cpuLevel);
      dom.cpuPct.textContent = telemetry.cpuPct != null ? `${telemetry.cpuPct.toFixed(1)}%` : "N/A";
      const cpuParts = [];
      cpuParts.push(
        telemetry.ok
          ? shortCpuName(telemetry.cpuModel)
          : (telemetry.cpuCores ? `${telemetry.cpuCores} Logical Cores` : "Browser Mode")
      );
      if (typeof telemetry.cpuFreqGhz === "number" && telemetry.cpuFreqGhz > 0) {
        cpuParts.push(`${telemetry.cpuFreqGhz.toFixed(2)} GHz`);
      }
      dom.cpuName.textContent = cpuParts.join(" · ");
      const { linePoints, areaPoints } = buildSparklinePaths(cpuHistory);
      dom.sparkLine.setAttribute("points", linePoints);
      dom.sparkArea.setAttribute("points", areaPoints);
    }

    // 3. Expanded Card — RAM
    dom.ramSection.style.display = showRam ? "flex" : "none";
    if (showRam) {
      applyLevelClass(dom.ramSection, ramLevel);
      if (telemetry.ramUsedGb != null && telemetry.ramTotalGb != null) {
        const pct = clamp(Number(telemetry.ramPct) || 0, 0, 100);
        if (ramFormat === "pct") {
          dom.ramUsage.textContent = `${Math.round(pct)}%`;
          dom.ramPct.style.display = "inline-flex";
          dom.ramPct.textContent = `${telemetry.ramUsedGb.toFixed(1)}G`;
        } else {
          dom.ramUsage.textContent = `${telemetry.ramUsedGb.toFixed(1)} / ${telemetry.ramTotalGb.toFixed(1)} GB`;
          dom.ramPct.style.display = "inline-flex";
          dom.ramPct.textContent = `${Math.round(pct)}%`;
        }
        dom.ramBar.style.width = `${pct}%`;
      } else {
        dom.ramUsage.textContent = "Unavailable";
        dom.ramPct.style.display = "none";
        dom.ramBar.style.width = "0%";
      }
    }

    // 4. Expanded Card — GPU
    const renderGpu = showGpu && hasGpu;
    dom.gpuSection.style.display = renderGpu ? "flex" : "none";
    if (renderGpu) {
      applyLevelClass(dom.gpuSection, gpuTempLevel);
      dom.gpuName.textContent = shortGpuName(telemetry.gpuName) || "GPU";
      dom.gpuUtil.textContent = telemetry.gpuUtil != null ? `${Math.round(telemetry.gpuUtil)}%` : "--";
      if (telemetry.gpuTemp != null) {
        dom.gpuTempWrap.style.display = "inline-flex";
        dom.gpuTemp.textContent = `${Math.round(telemetry.gpuTemp)}°C`;
      } else {
        dom.gpuTempWrap.style.display = "none";
      }

      if (telemetry.gpuMemUsedMb != null && telemetry.gpuMemTotalMb) {
        const usedGb = telemetry.gpuMemUsedMb / 1024;
        const totalGb = telemetry.gpuMemTotalMb / 1024;
        const pct = clamp((telemetry.gpuMemUsedMb / telemetry.gpuMemTotalMb) * 100, 0, 100);
        dom.gpuVramRow.style.display = "flex";
        dom.gpuVramText.textContent = `VRAM ${usedGb.toFixed(1)} / ${totalGb.toFixed(1)} GB`;
        dom.gpuVramBar.style.width = `${pct}%`;
      } else {
        dom.gpuVramRow.style.display = "none";
      }

      const hasPower = typeof telemetry.gpuPowerW === "number" && Number.isFinite(telemetry.gpuPowerW);
      const hasFan = typeof telemetry.gpuFanPct === "number" && Number.isFinite(telemetry.gpuFanPct);
      dom.gpuExtrasRow.style.display = hasPower || hasFan ? "flex" : "none";
      if (hasPower) {
        dom.gpuPowerWrap.style.display = "inline-flex";
        dom.gpuPowerText.textContent = `${telemetry.gpuPowerW.toFixed(1)}W`;
      } else {
        dom.gpuPowerWrap.style.display = "none";
      }
      if (hasFan) {
        dom.gpuFanWrap.style.display = "inline-flex";
        dom.gpuFanText.textContent = `${Math.round(telemetry.gpuFanPct)}%`;
      } else {
        dom.gpuFanWrap.style.display = "none";
      }
    }

    // 5. Expanded Card — Disk
    const renderDisk = showDisk && hasDisk;
    dom.diskSection.style.display = renderDisk ? "flex" : "none";
    if (renderDisk) {
      applyLevelClass(dom.diskSection, diskLevel);
      const mountLabel = telemetry.diskMount ? String(telemetry.diskMount).replace(/[\\/]$/, "") : "";
      dom.diskLabel.textContent = mountLabel ? `Disk ${mountLabel}` : "Disk";
      const freeVal = telemetry.diskFreeGb != null ? Math.round(telemetry.diskFreeGb) : "--";
      const totalVal = Math.round(telemetry.diskTotalGb);
      const pct = clamp(Number(telemetry.diskPct) || 0, 0, 100);
      dom.diskUsage.textContent = `${freeVal} GB free / ${totalVal} GB`;
      dom.diskPct.textContent = `${Math.round(pct)}%`;
      dom.diskBar.style.width = `${pct}%`;
    }

    // 6. Expanded Card — Uptime footer
    dom.uptimeFooter.style.display = showUptime ? "flex" : "none";
    if (showUptime) {
      dom.uptimeText.textContent = formatUptime(telemetry.uptimeSec);
      dom.coresBadge.textContent = telemetry.cpuCores ? `${telemetry.cpuCores}T` : (telemetry.ok ? "Live" : "Local");
    }

    // Minimal empty state when all metrics are toggled off
    const anyVisible = showCpu || showRam || renderGpu || renderDisk || showUptime;
    dom.hudEmptyState.style.display = anyVisible ? "none" : "block";
  }

  function renderPomodoro() {
    if (!dom.hud) return;
    const cfg = getConfig();
    const enabled = Boolean(cfg.pomodoroEnabled) && !cfg.zenMode;
    const timeStr = formatTimer(pomo.remaining);
    const total = getPhaseDuration();
    const progressPct = clamp(((total - pomo.remaining) / total) * 100, 0, 100);
    const phaseLabel = pomo.phase === "focus" ? "Focus" : "Break";
    const isFlashing = Date.now() < pomo.flashUntil;

    dom.pomoEmbedded.style.display = enabled ? "flex" : "none";
    dom.pomoEmbedded.classList.toggle("flashing", isFlashing);
    dom.pomoPhaseBtn.textContent = phaseLabel;
    dom.pomoTime.textContent = timeStr;
    dom.pomoPlayBtn.innerHTML = icon(pomo.running ? "pause" : "play", 12);
    dom.pomoPlayBtn.title = pomo.running ? "Pause" : "Start";
    dom.pomoBar.style.width = `${progressPct}%`;

    if (dom.headerPomoPill) {
      dom.headerPomoPill.style.display = enabled && pomo.running ? "inline-flex" : "none";
      dom.headerPomoPill.textContent = timeStr;
    }

    const showStandalone = enabled && (!cfg.hudWidget || cfg.hudCompact);
    dom.pomoMini.style.display = showStandalone ? "inline-flex" : "none";
    dom.pomoMini.classList.toggle("flashing", isFlashing);
    dom.pomoMiniPhase.textContent = phaseLabel;
    dom.pomoMiniTime.textContent = timeStr;
    dom.pomoMiniPlay.innerHTML = icon(pomo.running ? "pause" : "play", 12);
  }

  function sync() {
    if (!initialized || !host) return;
    const cfg = getConfig();
    const accent = cfg.accent || "#7dd3fc";
    const surfaceRgb = cfg.surfaceRgb || "12, 12, 15";
    host.style.setProperty("--accent", accent);
    host.style.setProperty("--surface-rgb", surfaceRgb);

    const showHud = Boolean(cfg.hudWidget) && !cfg.zenMode;
    dom.hud.style.display = showHud ? "block" : "none";
    dom.hud.classList.toggle("compact", Boolean(cfg.hudCompact));
    if (dom.toggleCompactBtn) {
      dom.toggleCompactBtn.title = cfg.hudCompact ? "Expand System HUD" : "Collapse System HUD";
    }

    if (showHud) {
      applyHudPosition();
      renderHudData();
    }
    renderPomodoro();
    if (paletteOpen) renderPaletteList();
    syncPolling();
  }

  // =========================================================================
  // Shadow DOM Construction
  // =========================================================================
  function mountDom() {
    host = document.createElement("div");
    host.id = "oc-skin-widgets-host";
    host.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:2147483400;";
    document.body.appendChild(host);
    shadow = host.attachShadow({ mode: "open" });

    shadow.innerHTML = `
      <style>
        * { box-sizing: border-box; font-family: Inter, ui-sans-serif, system-ui, -apple-system, sans-serif; }
        .mono { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Consolas, monospace; font-variant-numeric: tabular-nums; }
        svg { display: block; flex-shrink: 0; }

        /* ---------------- Live PC Hardware HUD ---------------- */
        .hud {
          position: fixed;
          top: 54px;
          right: 16px;
          width: 256px;
          border-radius: 12px;
          background: rgba(var(--surface-rgb, 12, 12, 15), 0.78);
          border: 1px solid rgba(255, 255, 255, 0.09);
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.07),
            0 12px 32px rgba(0, 0, 0, 0.45);
          backdrop-filter: blur(20px) saturate(140%);
          -webkit-backdrop-filter: blur(20px) saturate(140%);
          color: #e4e4e7;
          pointer-events: auto;
          user-select: none;
          overflow: hidden;
          transition:
            right 220ms cubic-bezier(0.22, 1, 0.36, 1),
            left 220ms cubic-bezier(0.22, 1, 0.36, 1),
            border-color 160ms ease,
            box-shadow 160ms ease;
        }
        .hud:hover {
          border-color: rgba(255, 255, 255, 0.14);
        }
        .hud.dragging {
          cursor: grabbing;
          border-color: var(--accent, #7dd3fc);
          transition: none;
        }
        .hud.compact {
          width: auto;
          border-radius: 999px;
        }

        .hud-compact-bar {
          display: none;
          align-items: center;
          gap: 8px;
          padding: 6px 10px 6px 11px;
          font-size: 11px;
          color: #d4d4d8;
          cursor: pointer;
          white-space: nowrap;
        }
        .hud.compact .hud-compact-bar { display: inline-flex; }
        .hud.compact .hud-expanded { display: none; }

        .compact-metrics {
          display: inline-flex;
          align-items: center;
          gap: 7px;
        }
        .metric-chip.level-warn { color: #f59e0b; }
        .metric-chip.level-crit { color: #f87171; }

        .hud-accent-ico { color: var(--accent, #7dd3fc); display: inline-flex; align-items: center; }
        .sep { color: rgba(255, 255, 255, 0.22); }

        .hud-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          padding: 9px 10px 8px 11px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.06);
          cursor: grab;
        }
        .hud-title-wrap {
          display: flex;
          align-items: center;
          gap: 6px;
          min-width: 0;
        }
        .hud-title {
          font-size: 11.5px;
          font-weight: 600;
          letter-spacing: 0.01em;
          color: #f4f4f5;
        }
        .hud-header-right {
          display: flex;
          align-items: center;
          gap: 5px;
        }
        .pill {
          font-size: 10px;
          font-weight: 500;
          padding: 2px 6px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.08);
          color: #a1a1aa;
          line-height: 1.3;
        }
        .pill-accent {
          color: var(--accent, #7dd3fc);
          border-color: rgba(255, 255, 255, 0.1);
        }

        .icon-btn {
          width: 22px;
          height: 22px;
          border-radius: 6px;
          border: 1px solid transparent;
          background: transparent;
          color: #a1a1aa;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          padding: 0;
          transition: background 140ms ease, color 140ms ease, border-color 140ms ease;
        }
        .icon-btn:hover {
          background: rgba(255, 255, 255, 0.08);
          color: #f4f4f5;
        }
        #collapseBtn svg { transform: rotate(-90deg); }
        #expandBtn svg { transform: rotate(90deg); }

        .hud-body {
          padding: 9px 11px 10px;
          display: flex;
          flex-direction: column;
          gap: 9px;
        }

        .metric {
          --metric-color: var(--accent, #7dd3fc);
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .metric.level-warn { --metric-color: #f59e0b; }
        .metric.level-crit { --metric-color: #f87171; }
        .metric.level-warn .metric-val,
        .metric.level-warn .gpu-temp-wrap,
        .metric.level-warn .pill { color: #f59e0b; }
        .metric.level-crit .metric-val,
        .metric.level-crit .gpu-temp-wrap,
        .metric.level-crit .pill { color: #f87171; }

        .metric-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
        }
        .metric-label {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 11px;
          font-weight: 500;
          color: #a1a1aa;
          min-width: 0;
        }
        .metric-label span {
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .metric-val {
          font-size: 11px;
          font-weight: 600;
          color: #f4f4f5;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          flex-shrink: 0;
        }
        .metric-sub {
          font-size: 10.5px;
          color: #71717a;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .cpu-row-bottom {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 8px;
        }
        .sparkline {
          width: 96px;
          height: 22px;
          flex-shrink: 0;
          overflow: visible;
        }

        .bar-track {
          width: 100%;
          height: 4px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.08);
          overflow: hidden;
        }
        .bar-fill {
          height: 100%;
          width: 0%;
          border-radius: 999px;
          background: var(--metric-color, var(--accent, #7dd3fc));
          transition: width 320ms cubic-bezier(0.22, 1, 0.36, 1), background-color 220ms ease;
        }

        .gpu-temp-wrap {
          display: inline-flex;
          align-items: center;
          gap: 2px;
          color: #d4d4d8;
          font-weight: 500;
        }
        .gpu-vram-row {
          display: flex;
          flex-direction: column;
          gap: 3px;
        }
        .gpu-extras-row {
          display: none;
          align-items: center;
          gap: 10px;
          font-size: 10.5px;
          color: #a1a1aa;
          padding-top: 1px;
        }
        .gpu-extra-item {
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }

        .hud-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding-top: 7px;
          border-top: 1px solid rgba(255, 255, 255, 0.06);
          font-size: 10.5px;
          color: #71717a;
        }
        .uptime-wrap {
          display: inline-flex;
          align-items: center;
          gap: 5px;
        }
        .hud-empty {
          display: none;
          font-size: 11px;
          color: #71717a;
          text-align: center;
          padding: 4px 0;
        }

        /* ---------------- Pomodoro Section ---------------- */
        .pomo-section {
          display: none;
          flex-direction: column;
          gap: 6px;
          padding: 9px 11px 10px;
          border-top: 1px solid rgba(255, 255, 255, 0.07);
          background: rgba(255, 255, 255, 0.02);
        }
        .pomo-section.flashing,
        .pomo-mini.flashing {
          border-color: var(--accent, #7dd3fc);
          box-shadow: inset 0 0 0 1px var(--accent, #7dd3fc);
        }
        .pomo-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
        }
        .pomo-left {
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .pomo-phase-btn {
          font-size: 10px;
          font-weight: 500;
          padding: 2px 7px;
          border-radius: 999px;
          border: 1px solid rgba(255, 255, 255, 0.1);
          background: rgba(255, 255, 255, 0.04);
          color: #d4d4d8;
          cursor: pointer;
        }
        .pomo-phase-btn:hover { background: rgba(255, 255, 255, 0.09); color: #f4f4f5; }
        .pomo-time {
          font-size: 14px;
          font-weight: 600;
          color: #f4f4f5;
          letter-spacing: 0.02em;
        }
        .pomo-actions {
          display: inline-flex;
          align-items: center;
          gap: 3px;
        }

        .pomo-mini {
          position: fixed;
          top: 96px;
          right: 16px;
          display: none;
          align-items: center;
          gap: 7px;
          padding: 5px 8px 5px 10px;
          border-radius: 999px;
          background: rgba(var(--surface-rgb, 12, 12, 15), 0.78);
          border: 1px solid rgba(255, 255, 255, 0.09);
          box-shadow: 0 10px 26px rgba(0, 0, 0, 0.42);
          backdrop-filter: blur(18px) saturate(140%);
          -webkit-backdrop-filter: blur(18px) saturate(140%);
          color: #e4e4e7;
          font-size: 11.5px;
          pointer-events: auto;
          user-select: none;
          transition: right 220ms cubic-bezier(0.22, 1, 0.36, 1);
        }

        /* ---------------- Command Palette (Alt+K) ---------------- */
        .palette-backdrop {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.48);
          backdrop-filter: blur(4px);
          -webkit-backdrop-filter: blur(4px);
          opacity: 0;
          pointer-events: none;
          transition: opacity 160ms ease;
          z-index: 10;
        }
        .palette-backdrop.open {
          opacity: 1;
          pointer-events: auto;
        }

        .palette-modal {
          position: fixed;
          top: 16vh;
          left: 50%;
          width: 480px;
          max-width: calc(100vw - 32px);
          max-height: min(520px, 68vh);
          transform: translate(-50%, -8px) scale(0.98);
          opacity: 0;
          pointer-events: none;
          display: flex;
          flex-direction: column;
          border-radius: 14px;
          background: rgba(14, 14, 18, 0.9);
          border: 1px solid rgba(255, 255, 255, 0.11);
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.08),
            0 28px 72px rgba(0, 0, 0, 0.68);
          backdrop-filter: blur(26px) saturate(150%);
          -webkit-backdrop-filter: blur(26px) saturate(150%);
          color: #e4e4e7;
          overflow: hidden;
          transition: opacity 150ms ease, transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
          z-index: 11;
        }
        .palette-modal.open {
          opacity: 1;
          pointer-events: auto;
          transform: translate(-50%, 0) scale(1);
        }

        .palette-search {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 14px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.07);
        }
        .palette-search-ico { color: #71717a; display: inline-flex; }
        .palette-input {
          flex: 1;
          background: transparent;
          border: none;
          outline: none;
          color: #f4f4f5;
          font-size: 13.5px;
          line-height: 1.4;
        }
        .palette-input::placeholder { color: #52525b; }
        .cmd-kbd {
          font-family: 'JetBrains Mono', ui-monospace, monospace;
          font-size: 10px;
          color: #71717a;
          padding: 2px 6px;
          border-radius: 5px;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.09);
          flex-shrink: 0;
        }

        .palette-list {
          flex: 1;
          overflow-y: auto;
          padding: 6px;
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .palette-list::-webkit-scrollbar { width: 5px; }
        .palette-list::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.12); border-radius: 999px; }

        .cmd-group {
          font-size: 10px;
          font-weight: 600;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          color: #71717a;
          padding: 8px 10px 4px;
        }
        .cmd-item {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 8px 10px;
          border-radius: 8px;
          border: 1px solid transparent;
          background: transparent;
          color: #d4d4d8;
          text-align: left;
          cursor: pointer;
          transition: background 100ms ease, border-color 100ms ease;
        }
        .cmd-item.selected {
          background: rgba(255, 255, 255, 0.075);
          border-color: rgba(255, 255, 255, 0.08);
          color: #f4f4f5;
        }
        .cmd-ico {
          width: 26px;
          height: 26px;
          border-radius: 7px;
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid rgba(255, 255, 255, 0.07);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          color: #a1a1aa;
          flex-shrink: 0;
        }
        .cmd-item.selected .cmd-ico {
          color: var(--accent, #7dd3fc);
          border-color: rgba(255, 255, 255, 0.14);
        }
        .cmd-swatches {
          width: 26px;
          height: 26px;
          border-radius: 7px;
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid rgba(255, 255, 255, 0.07);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .cmd-swatches .sw {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          border: 1px solid rgba(0, 0, 0, 0.45);
        }
        .cmd-swatches .sw + .sw { margin-left: -3px; }

        .cmd-text {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 1px;
        }
        .cmd-title {
          font-size: 12.5px;
          font-weight: 500;
          color: #f4f4f5;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .cmd-sub {
          font-size: 11px;
          color: #71717a;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .cmd-badge {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          font-size: 10.5px;
          padding: 2px 7px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid rgba(255, 255, 255, 0.08);
          color: #a1a1aa;
          flex-shrink: 0;
        }
        .cmd-badge.on {
          color: var(--accent, #7dd3fc);
          border-color: rgba(255, 255, 255, 0.16);
        }
        .cmd-empty {
          padding: 28px 16px;
          text-align: center;
          font-size: 12.5px;
          color: #71717a;
        }

        .palette-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 8px 14px;
          border-top: 1px solid rgba(255, 255, 255, 0.07);
          background: rgba(255, 255, 255, 0.02);
          font-size: 10.5px;
          color: #71717a;
        }
        .palette-hints {
          display: inline-flex;
          align-items: center;
          gap: 10px;
        }

        /* ---------------- Subtle Toast Pill ---------------- */
        .toast {
          position: fixed;
          bottom: 24px;
          left: 50%;
          transform: translate(-50%, 10px) scale(0.97);
          opacity: 0;
          pointer-events: none;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 7px 14px;
          border-radius: 999px;
          background: rgba(14, 14, 18, 0.88);
          border: 1px solid rgba(255, 255, 255, 0.12);
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.08),
            0 12px 32px rgba(0, 0, 0, 0.55);
          backdrop-filter: blur(20px) saturate(145%);
          -webkit-backdrop-filter: blur(20px) saturate(145%);
          color: #f4f4f5;
          font-size: 12px;
          font-weight: 500;
          letter-spacing: 0.01em;
          white-space: nowrap;
          transition: opacity 180ms ease, transform 200ms cubic-bezier(0.22, 1, 0.36, 1);
          z-index: 20;
        }
        .toast.show {
          opacity: 1;
          transform: translate(-50%, 0) scale(1);
        }
        .toast-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: var(--accent, #7dd3fc);
          flex-shrink: 0;
        }
      </style>

      <!-- PC Hardware Telemetry HUD (Zero FPS, Fully Customizable) -->
      <div class="hud" id="hud" role="region" aria-label="PC Hardware Monitor">
        <div class="hud-compact-bar" id="hudCompactBar">
          <span class="hud-accent-ico">${icon("activity", 13)}</span>
          <span class="compact-metrics" id="compactMetrics">
            <span class="mono metric-chip">System</span>
          </span>
          <button type="button" class="icon-btn" id="expandBtn" title="Expand System HUD" aria-label="Expand System HUD">
            ${icon("chevronRight", 13)}
          </button>
        </div>

        <div class="hud-expanded">
          <div class="hud-header" id="hudHeader">
            <div class="hud-title-wrap">
              <span class="hud-accent-ico">${icon("activity", 13)}</span>
              <span class="hud-title">System</span>
            </div>
            <div class="hud-header-right">
              <span class="pill pill-accent mono" id="headerPomoPill" style="display:none;">25:00</span>
              <button type="button" class="icon-btn" id="collapseBtn" title="Collapse System HUD" aria-label="Collapse System HUD">
                ${icon("chevronRight", 13)}
              </button>
            </div>
          </div>

          <div class="hud-body">
            <!-- CPU -->
            <div class="metric" id="cpuSection">
              <div class="metric-top">
                <span class="metric-label">${icon("cpu", 13)}<span>CPU</span></span>
                <span class="metric-val mono" id="cpuPct">--%</span>
              </div>
              <div class="cpu-row-bottom">
                <span class="metric-sub" id="cpuName">Sampling...</span>
                <svg class="sparkline" viewBox="0 0 112 22" preserveAspectRatio="none" aria-hidden="true">
                  <defs>
                    <linearGradient id="ocCpuGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stop-color="var(--metric-color, var(--accent, #7dd3fc))" stop-opacity="0.34" />
                      <stop offset="100%" stop-color="var(--metric-color, var(--accent, #7dd3fc))" stop-opacity="0.0" />
                    </linearGradient>
                  </defs>
                  <polygon id="sparkArea" fill="url(#ocCpuGrad)" points="0,22 112,22" />
                  <polyline id="sparkLine" fill="none" stroke="var(--metric-color, var(--accent, #7dd3fc))" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" points="0,20 112,20" />
                </svg>
              </div>
            </div>

            <!-- RAM -->
            <div class="metric" id="ramSection">
              <div class="metric-top">
                <span class="metric-label">${icon("memory", 13)}<span>RAM</span></span>
                <span class="metric-val mono">
                  <span id="ramUsage">-- / -- GB</span>
                  <span class="pill" id="ramPct">--%</span>
                </span>
              </div>
              <div class="bar-track"><div class="bar-fill" id="ramBar"></div></div>
            </div>

            <!-- GPU -->
            <div class="metric" id="gpuSection" style="display:none;">
              <div class="metric-top">
                <span class="metric-label">${icon("gpu", 13)}<span id="gpuName">GPU</span></span>
                <span class="metric-val mono">
                  <span id="gpuUtil">--%</span>
                  <span class="gpu-temp-wrap" id="gpuTempWrap">
                    ${icon("thermometer", 12)}
                    <span id="gpuTemp">--°C</span>
                  </span>
                </span>
              </div>
              <div class="gpu-vram-row" id="gpuVramRow" style="display:none;">
                <span class="metric-sub mono" id="gpuVramText">VRAM -- / -- GB</span>
                <div class="bar-track"><div class="bar-fill" id="gpuVramBar"></div></div>
              </div>
              <div class="gpu-extras-row mono" id="gpuExtrasRow">
                <span class="gpu-extra-item" id="gpuPowerWrap" style="display:none;">
                  ${icon("zap", 11)}<span id="gpuPowerText">--W</span>
                </span>
                <span class="gpu-extra-item" id="gpuFanWrap" style="display:none;">
                  ${icon("fan", 11)}<span id="gpuFanText">--%</span>
                </span>
              </div>
            </div>

            <!-- Disk -->
            <div class="metric" id="diskSection" style="display:none;">
              <div class="metric-top">
                <span class="metric-label">${icon("hardDrive", 13)}<span id="diskLabel">Disk</span></span>
                <span class="metric-val mono">
                  <span id="diskUsage">-- GB free</span>
                  <span class="pill" id="diskPct">--%</span>
                </span>
              </div>
              <div class="bar-track"><div class="bar-fill" id="diskBar"></div></div>
            </div>

            <!-- Uptime Footer -->
            <div class="hud-footer" id="uptimeFooter">
              <span class="uptime-wrap">${icon("clock", 12)}<span class="mono" id="uptimeText">Up 0m</span></span>
              <span class="mono" id="coresBadge">--</span>
            </div>

            <div class="hud-empty" id="hudEmptyState">System · All metrics hidden</div>
          </div>

          <!-- Embedded Focus Pomodoro -->
          <div class="pomo-section" id="pomoEmbedded">
            <div class="pomo-row">
              <div class="pomo-left">
                <span class="hud-accent-ico">${icon("timer", 13)}</span>
                <button type="button" class="pomo-phase-btn" id="pomoPhaseBtn" title="Switch Focus / Break">Focus</button>
              </div>
              <span class="pomo-time mono" id="pomoTime">25:00</span>
              <div class="pomo-actions">
                <button type="button" class="icon-btn" id="pomoPlayBtn" title="Start" aria-label="Start or pause timer">${icon("play", 12)}</button>
                <button type="button" class="icon-btn" id="pomoResetBtn" title="Reset timer" aria-label="Reset timer">${icon("rotateCcw", 12)}</button>
              </div>
            </div>
            <div class="bar-track"><div class="bar-fill" id="pomoBar"></div></div>
          </div>
        </div>
      </div>

      <!-- Standalone Pomodoro Mini Pill (when HUD hidden or compact) -->
      <div class="pomo-mini" id="pomoMini" role="region" aria-label="Focus Timer">
        <span class="hud-accent-ico">${icon("timer", 13)}</span>
        <button type="button" class="pomo-phase-btn" id="pomoMiniPhase">Focus</button>
        <span class="mono" id="pomoMiniTime">25:00</span>
        <button type="button" class="icon-btn" id="pomoMiniPlay" aria-label="Start or pause">${icon("play", 12)}</button>
        <button type="button" class="icon-btn" id="pomoMiniReset" aria-label="Reset">${icon("rotateCcw", 12)}</button>
      </div>

      <!-- Raycast-Style Command Palette (Alt+K) -->
      <div class="palette-backdrop" id="paletteBackdrop"></div>
      <div class="palette-modal" id="paletteModal" role="dialog" aria-modal="true" aria-label="Command Palette">
        <div class="palette-search">
          <span class="palette-search-ico">${icon("search", 16)}</span>
          <input type="text" class="palette-input" id="paletteInput" placeholder="Search themes, boot screens, commands..." autocomplete="off" spellcheck="false" />
          <kbd class="cmd-kbd">ESC</kbd>
        </div>
        <div class="palette-list" id="cmdList"></div>
        <div class="palette-footer">
          <span class="palette-hints">
            <span>&uarr;&darr; Navigate</span>
            <span>&crarr; Execute</span>
          </span>
          <span class="mono">Alt+K</span>
        </div>
      </div>

      <!-- Subtle Toast Notification -->
      <div class="toast" id="toast" role="status" aria-live="polite">
        <span class="toast-dot"></span>
        <span id="toastText"></span>
      </div>
    `;

    dom = {
      hud: shadow.getElementById("hud"),
      hudCompactBar: shadow.getElementById("hudCompactBar"),
      compactMetrics: shadow.getElementById("compactMetrics"),
      hudHeader: shadow.getElementById("hudHeader"),
      expandBtn: shadow.getElementById("expandBtn"),
      collapseBtn: shadow.getElementById("collapseBtn"),
      toggleCompactBtn: shadow.getElementById("collapseBtn"),
      headerPomoPill: shadow.getElementById("headerPomoPill"),
      cpuSection: shadow.getElementById("cpuSection"),
      cpuPct: shadow.getElementById("cpuPct"),
      cpuName: shadow.getElementById("cpuName"),
      sparkArea: shadow.getElementById("sparkArea"),
      sparkLine: shadow.getElementById("sparkLine"),
      ramSection: shadow.getElementById("ramSection"),
      ramUsage: shadow.getElementById("ramUsage"),
      ramPct: shadow.getElementById("ramPct"),
      ramBar: shadow.getElementById("ramBar"),
      gpuSection: shadow.getElementById("gpuSection"),
      gpuName: shadow.getElementById("gpuName"),
      gpuUtil: shadow.getElementById("gpuUtil"),
      gpuTempWrap: shadow.getElementById("gpuTempWrap"),
      gpuTemp: shadow.getElementById("gpuTemp"),
      gpuVramRow: shadow.getElementById("gpuVramRow"),
      gpuVramText: shadow.getElementById("gpuVramText"),
      gpuVramBar: shadow.getElementById("gpuVramBar"),
      gpuExtrasRow: shadow.getElementById("gpuExtrasRow"),
      gpuPowerWrap: shadow.getElementById("gpuPowerWrap"),
      gpuPowerText: shadow.getElementById("gpuPowerText"),
      gpuFanWrap: shadow.getElementById("gpuFanWrap"),
      gpuFanText: shadow.getElementById("gpuFanText"),
      diskSection: shadow.getElementById("diskSection"),
      diskLabel: shadow.getElementById("diskLabel"),
      diskUsage: shadow.getElementById("diskUsage"),
      diskPct: shadow.getElementById("diskPct"),
      diskBar: shadow.getElementById("diskBar"),
      uptimeFooter: shadow.getElementById("uptimeFooter"),
      uptimeText: shadow.getElementById("uptimeText"),
      coresBadge: shadow.getElementById("coresBadge"),
      hudEmptyState: shadow.getElementById("hudEmptyState"),
      pomoEmbedded: shadow.getElementById("pomoEmbedded"),
      pomoPhaseBtn: shadow.getElementById("pomoPhaseBtn"),
      pomoTime: shadow.getElementById("pomoTime"),
      pomoPlayBtn: shadow.getElementById("pomoPlayBtn"),
      pomoResetBtn: shadow.getElementById("pomoResetBtn"),
      pomoBar: shadow.getElementById("pomoBar"),
      pomoMini: shadow.getElementById("pomoMini"),
      pomoMiniPhase: shadow.getElementById("pomoMiniPhase"),
      pomoMiniTime: shadow.getElementById("pomoMiniTime"),
      pomoMiniPlay: shadow.getElementById("pomoMiniPlay"),
      pomoMiniReset: shadow.getElementById("pomoMiniReset"),
      paletteBackdrop: shadow.getElementById("paletteBackdrop"),
      paletteModal: shadow.getElementById("paletteModal"),
      paletteInput: shadow.getElementById("paletteInput"),
      cmdList: shadow.getElementById("cmdList"),
      toast: shadow.getElementById("toast"),
      toastText: shadow.getElementById("toastText")
    };

    wireEvents();
  }

  function wireEvents() {
    const toggleCompact = (e) => {
      e.stopPropagation();
      const cfg = getConfig();
      if (api && api.playClick) api.playClick();
      if (api && api.updateConfig) api.updateConfig({ hudCompact: !cfg.hudCompact });
    };
    dom.collapseBtn.addEventListener("click", toggleCompact);
    dom.expandBtn.addEventListener("click", toggleCompact);

    let drag = null;
    function onDragStart(e) {
      if (e.button !== 0) return;
      if (e.target && e.target.closest && e.target.closest("button")) return;
      const rect = dom.hud.getBoundingClientRect();
      drag = {
        id: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        origLeft: rect.left,
        origTop: rect.top,
        width: rect.width,
        height: rect.height,
        moved: false
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    }

    function onDragMove(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (!drag.moved && Math.hypot(dx, dy) > 4) {
        drag.moved = true;
        dom.hud.classList.add("dragging");
      }
      if (drag.moved) {
        const left = clamp(drag.origLeft + dx, 8, Math.max(8, window.innerWidth - drag.width - 8));
        const top = clamp(drag.origTop + dy, 8, Math.max(8, window.innerHeight - drag.height - 8));
        dom.hud.style.left = `${left}px`;
        dom.hud.style.top = `${top}px`;
        dom.hud.style.right = "auto";
        drag.lastLeft = left;
        drag.lastTop = top;
      }
    }

    function onDragEnd(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const finished = drag;
      drag = null;
      dom.hud.classList.remove("dragging");
      if (finished.moved && typeof finished.lastLeft === "number" && api && api.updateConfig) {
        api.updateConfig({ hudPos: { left: Math.round(finished.lastLeft), top: Math.round(finished.lastTop) } });
      } else if (!finished.moved && e.currentTarget === dom.hudCompactBar) {
        const cfg = getConfig();
        if (cfg.hudCompact && api && api.updateConfig) {
          if (api.playClick) api.playClick();
          api.updateConfig({ hudCompact: false });
        }
      }
    }

    [dom.hudHeader, dom.hudCompactBar].forEach((handle) => {
      handle.addEventListener("pointerdown", onDragStart);
      handle.addEventListener("pointermove", onDragMove);
      handle.addEventListener("pointerup", onDragEnd);
      handle.addEventListener("pointercancel", onDragEnd);
    });

    // Pomodoro buttons
    dom.pomoPlayBtn.addEventListener("click", togglePomoRun);
    dom.pomoResetBtn.addEventListener("click", resetPomo);
    dom.pomoPhaseBtn.addEventListener("click", switchPomoPhase);
    dom.pomoMiniPlay.addEventListener("click", togglePomoRun);
    dom.pomoMiniReset.addEventListener("click", resetPomo);
    dom.pomoMiniPhase.addEventListener("click", switchPomoPhase);

    // Command Palette events
    dom.paletteBackdrop.addEventListener("click", () => togglePalette(false));
    dom.paletteInput.addEventListener("input", () => {
      paletteQuery = dom.paletteInput.value;
      paletteIndex = 0;
      renderPaletteList();
    });

    dom.paletteInput.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (filteredCommands.length > 0) {
          paletteIndex = (paletteIndex + 1) % filteredCommands.length;
          updatePaletteSelectionOnly();
        }
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        if (filteredCommands.length > 0) {
          paletteIndex = (paletteIndex - 1 + filteredCommands.length) % filteredCommands.length;
          updatePaletteSelectionOnly();
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        executeCommand(paletteIndex);
      } else if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        togglePalette(false);
      }
    });

    document.addEventListener(
      "keydown",
      (e) => {
        if (e.altKey && (e.key === "k" || e.key === "K")) {
          e.preventDefault();
          e.stopPropagation();
          togglePalette();
        } else if (e.key === "Escape" && paletteOpen) {
          e.preventDefault();
          e.stopPropagation();
          togglePalette(false);
        }
      },
      true
    );

    window.addEventListener("resize", applyHudPosition, { passive: true });
    document.addEventListener("visibilitychange", syncPolling);
  }

  function init(widgetApi) {
    if (initialized) return;
    api = widgetApi;
    initialized = true;
    mountDom();
    // Single background fetch so getSummary() is ready for Boot Lock screens
    fetchTelemetry();
    sync();
  }

  window.__OC_SKIN_WIDGETS__ = {
    init,
    sync,
    togglePalette,
    showToast,
    getSummary,
    getLastTelemetry: () => Object.assign({}, telemetry)
  };
})();
