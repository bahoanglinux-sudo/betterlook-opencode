(() => {
  "use strict";

  if (window.__OC_SKIN_BOOT__) return;

  // =========================================================================
  // Helpers & Lucide-Grade Inline Icon Fallbacks
  // =========================================================================
  function hexToRgb(hex) {
    const clean = String(hex || "#7dd3fc").replace("#", "").trim();
    const full = clean.length === 3
      ? clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]
      : clean.padEnd(6, "0").slice(0, 6);
    const num = parseInt(full, 16);
    if (Number.isNaN(num)) return "125, 211, 252";
    return `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  const FALLBACK_PATHS = {
    lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    unlock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',
    keyRound: '<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/>',
    shieldCheck: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    fingerprint: '<path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4"/><path d="M14 13.12c0 2.38 0 6.38-1 8.88"/><path d="M17.29 21.02c.12-.6.43-2.3.5-3.02"/><path d="M2 12a10 10 0 0 1 18-6"/><path d="M2 16h.01"/><path d="M21.8 16c.2-2 .131-5.354 0-6"/><path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2"/><path d="M8.65 22c.21-.66.45-1.32.57-2"/><path d="M9 6.8a6 6 0 0 1 9 5.2v2"/>',
    layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
    palette: '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
    terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/>',
    cpu: '<rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/>',
    zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
    sparkles: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/>',
    check: '<path d="M20 6 9 17l-5-5"/>'
  };

  function getIcon(name, size = 16, extraClass = "") {
    if (typeof window.__OC_SKIN_ICON__ === "function") {
      try {
        const svg = window.__OC_SKIN_ICON__(name, size, extraClass);
        if (svg) return svg;
      } catch {
        // Fall through to inline fallback
      }
    }
    const body = FALLBACK_PATHS[name] || FALLBACK_PATHS.lock;
    const cls = extraClass ? ` class="${escapeHtml(extraClass)}"` : "";
    return `<svg${cls} xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  }

  function formatBootClock() {
    const d = new Date();
    return [d.getHours(), d.getMinutes(), d.getSeconds()]
      .map((n) => String(n).padStart(2, "0"))
      .join(":");
  }

  function formatGlassTime() {
    const d = new Date();
    return [d.getHours(), d.getMinutes()]
      .map((n) => String(n).padStart(2, "0"))
      .join(":");
  }

  function formatGlassDate() {
    const d = new Date();
    try {
      return new Intl.DateTimeFormat("en-US", {
        weekday: "long",
        month: "short",
        day: "numeric"
      }).format(d);
    } catch {
      const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      return `${days[d.getDay()]}, ${months[d.getMonth()]} ${d.getDate()}`;
    }
  }

  function randomHexBlock(bytes = 4) {
    let out = "";
    for (let i = 0; i < bytes; i++) {
      out += Math.floor(Math.random() * 256).toString(16).toUpperCase().padStart(2, "0");
    }
    return `0x${out}`;
  }

  function buildTicksSvg(count, cx, cy, outerR, majorLen, minorLen, every, color) {
    let out = "";
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 - Math.PI / 2;
      const isMajor = i % every === 0;
      const r2 = outerR - (isMajor ? majorLen : minorLen);
      const x1 = (cx + Math.cos(a) * outerR).toFixed(2);
      const y1 = (cy + Math.sin(a) * outerR).toFixed(2);
      const x2 = (cx + Math.cos(a) * r2).toFixed(2);
      const y2 = (cy + Math.sin(a) * r2).toFixed(2);
      out += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${isMajor ? 1.25 : 0.8}" opacity="${isMajor ? 0.55 : 0.22}" />`;
    }
    return out;
  }

  function resolveWallpaperPosition(pos) {
    if (pos === "top") return "center top";
    if (pos === "bottom") return "center bottom";
    return "center center";
  }

  function resolveWallpaperEchoUrl(options, config) {
    if (config.bootWallpaperEcho === false) return null;
    if (String(config.customMediaType || "").startsWith("video/")) return null;
    if (typeof options.getWallpaperUrl !== "function") return null;
    try {
      const url = options.getWallpaperUrl();
      return typeof url === "string" && url.length > 0 ? url : null;
    } catch {
      return null;
    }
  }

  function bootSharedCss(accent, accentRgb, wpPos) {
    return `
      * { box-sizing: border-box; font-family: Inter, ui-sans-serif, system-ui, -apple-system, sans-serif; }
      .mono { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Consolas, monospace; }

      /* Deeply dimmed & blurred custom wallpaper echo (always above solid opaque base) */
      .wp-echo {
        position: absolute; inset: -24px; z-index: 0; pointer-events: none; overflow: hidden;
        opacity: var(--wp-echo-opacity, 0.26);
        transition: opacity 0.45s ease;
      }
      .wp-echo img {
        width: 100%; height: 100%;
        object-fit: cover;
        object-position: ${wpPos};
        filter: blur(26px) saturate(1.14) brightness(0.62);
        transform: scale(1.06);
        display: block;
      }
      .wp-echo::after {
        content: ""; position: absolute; inset: 0;
        background: radial-gradient(circle at 50% 48%, rgba(7, 8, 10, 0.25) 0%, rgba(7, 8, 10, 0.72) 100%);
      }

      .corners { position: fixed; inset: 0; pointer-events: none; z-index: 8; transition: opacity 0.35s ease; }
      .corner {
        position: fixed; width: 16px; height: 16px;
        border: 0 solid rgba(244, 244, 245, 0.24);
      }
      .c-tl { top: 24px; left: 24px; border-top-width: 1px; border-left-width: 1px; }
      .c-tr { top: 24px; right: 24px; border-top-width: 1px; border-right-width: 1px; }
      .c-bl { bottom: 24px; left: 24px; border-bottom-width: 1px; border-left-width: 1px; }
      .c-br { bottom: 24px; right: 24px; border-bottom-width: 1px; border-right-width: 1px; }

      .hud-tl, .hud-tr, .hud-bl {
        position: fixed; z-index: 9; pointer-events: none;
        font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Consolas, monospace;
        font-size: 11px; letter-spacing: 0.14em;
        color: rgba(212, 212, 216, 0.62);
        transition: opacity 0.35s ease;
      }
      .hud-tl { top: 24px; left: 52px; }
      .hud-tr { top: 24px; right: 52px; font-variant-numeric: tabular-nums; }
      .hud-bl {
        bottom: 29px; left: 52px;
        font-size: 10.5px; letter-spacing: 0.06em;
        color: rgba(161, 161, 170, 0.64);
        max-width: 44vw; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .hud-bl:empty { display: none; }

      .hint {
        display: inline-flex; align-items: center; gap: 8px;
        font-size: 11.5px; letter-spacing: 0.02em;
        color: rgba(228, 228, 231, 0.78);
        padding: 6px 12px; border-radius: 999px;
        background: rgba(18, 18, 22, 0.64);
        border: 1px solid rgba(255, 255, 255, 0.1);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        transition: opacity 0.22s ease;
      }
      .hint kbd {
        display: inline-flex; align-items: center; justify-content: center;
        min-width: 20px; height: 18px; padding: 0 5px; border-radius: 4px;
        font-family: 'JetBrains Mono', ui-monospace, monospace;
        font-size: 10px; font-weight: 500;
        color: #f4f4f5;
        background: rgba(255, 255, 255, 0.07);
        border: 1px solid rgba(255, 255, 255, 0.14);
      }

      .mode-switch {
        position: fixed; bottom: 24px; right: 52px; z-index: 12;
        display: inline-flex; gap: 2px; padding: 3px; border-radius: 999px;
        background: rgba(16, 16, 20, 0.74);
        border: 1px solid rgba(255, 255, 255, 0.1);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        transition: opacity 0.35s ease;
      }
      .mode-switch button {
        background: transparent; border: none; color: #a1a1aa;
        font-size: 11px; font-weight: 500;
        padding: 5px 11px; border-radius: 999px; cursor: pointer;
        transition: color 0.16s ease, background 0.16s ease;
      }
      .mode-switch button:hover { color: #f4f4f5; }
      .mode-switch button.active {
        background: rgba(${accentRgb}, 0.16);
        color: #f4f4f5;
        box-shadow: inset 0 0 0 1px rgba(${accentRgb}, 0.3);
      }

      /* Strictly opt-in via config.reduceMotion — ignores OS prefers-reduced-motion */
      :host(.oc-reduce) *, :host(.oc-reduce) *::before, :host(.oc-reduce) *::after {
        animation: none !important;
        transition-duration: 0.16s !important;
      }
      :host(.oc-reduce) .overlay.opening,
      :host(.oc-reduce) .vault-overlay.iris-open,
      :host(.oc-reduce) .bio-overlay.dissolving,
      :host(.oc-reduce) .glass-overlay.dissolving {
        opacity: 0 !important;
        mask-image: none !important;
        -webkit-mask-image: none !important;
      }

      @media (max-width: 720px) {
        .hud-tl { left: 24px; top: 52px; }
        .hud-tr { right: 24px; top: 52px; }
        .hud-bl { display: none; }
        .mode-switch { right: 50%; transform: translateX(50%); bottom: 18px; }
      }
    `;
  }

  function renderModeSwitch(activeMode) {
    return `
      <div class="mode-switch">
        <button class="${activeMode === "matrix-lock" ? "active" : ""}" data-switch="matrix-lock">Matrix</button>
        <button class="${activeMode === "cipher-vault" ? "active" : ""}" data-switch="cipher-vault">Vault</button>
        <button class="${activeMode === "fingerprint-scan" ? "active" : ""}" data-switch="fingerprint-scan">Biometric</button>
        <button class="${activeMode === "slide-glass" ? "active" : ""}" data-switch="slide-glass">Glass</button>
      </div>
    `;
  }

  function renderFrameChrome() {
    return `
      <div class="corners">
        <div class="corner c-tl"></div><div class="corner c-tr"></div>
        <div class="corner c-bl"></div><div class="corner c-br"></div>
      </div>
      <div class="hud-tl">opencode</div>
      <div class="hud-tr" id="bootClock">00:00:00</div>
      <div class="hud-bl" id="bootHwSummary"></div>
    `;
  }

  function renderWallpaperEcho(wpUrl, opacity) {
    if (!wpUrl) return "";
    return `<div class="wp-echo" id="bootWpEchoWrap" style="--wp-echo-opacity:${opacity};"><img id="bootWpEcho" src="${escapeHtml(wpUrl)}" alt="" /></div>`;
  }

  // =========================================================================
  // Active Boot Instance Controller
  // =========================================================================
  let activeBootHost = null;

  function show(opts) {
    const options = opts && typeof opts === "object" ? opts : {};
    const config = options.config && typeof options.config === "object" ? options.config : {};
    const rawMode = options.mode || config.bootMode;
    if (!rawMode || rawMode === "off") return;

    const validModes = new Set(["matrix-lock", "cipher-vault", "fingerprint-scan", "slide-glass"]);
    const mode = validModes.has(rawMode) ? rawMode : "slide-glass";

    const sfxApi = options.sfx || {};
    const callSfx = (method, arg) => {
      try {
        if (typeof sfxApi[method] === "function") {
          if (method === "stage") sfxApi.stage(arg, config);
          else sfxApi[method](config);
        }
      } catch {
        // Ignore audio errors
      }
    };

    if (activeBootHost) {
      if (typeof activeBootHost._ocCleanup === "function") activeBootHost._ocCleanup();
      else activeBootHost.remove();
      activeBootHost = null;
    }

    const host = document.createElement("div");
    host.id = "oc-skin-boot-host";
    host.style.cssText = "position:fixed;inset:0;z-index:2147483640;";
    if (
      document.activeElement &&
      typeof document.activeElement.blur === "function" &&
      document.activeElement !== document.body
    ) {
      document.activeElement.blur();
    }

    const shadow = host.attachShadow({ mode: "open" });
    document.body.appendChild(host);
    activeBootHost = host;

    const accent = config.accent || "#7dd3fc";
    const accentRgb = hexToRgb(accent);
    const reducedMotion = Boolean(config.reduceMotion);
    const wpUrl = resolveWallpaperEchoUrl(options, config);
    const wpPos = resolveWallpaperPosition(config.bgPosition);
    if (reducedMotion) host.classList.add("oc-reduce");

    const rafIds = [];
    const intervals = [];
    const timeouts = [];
    let resizeHandler = null;
    let cleaned = false;
    let unlocked = false;
    let triggerUnlock = () => {};

    const trackRaf = (id) => { rafIds.push(id); return id; };
    const trackInterval = (fn, ms) => { const id = setInterval(fn, ms); intervals.push(id); return id; };
    const trackTimeout = (fn, ms) => { const id = setTimeout(fn, ms); timeouts.push(id); return id; };

    const onKeyDown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopPropagation();
        triggerUnlock();
      }
    };

    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      for (let i = 0; i < rafIds.length; i++) cancelAnimationFrame(rafIds[i]);
      for (let i = 0; i < intervals.length; i++) clearInterval(intervals[i]);
      for (let i = 0; i < timeouts.length; i++) clearTimeout(timeouts[i]);
      rafIds.length = 0;
      intervals.length = 0;
      timeouts.length = 0;
      if (resizeHandler) window.removeEventListener("resize", resizeHandler);
      document.removeEventListener("keydown", onKeyDown, true);
      if (host.parentNode) host.remove();
      if (activeBootHost === host) activeBootHost = null;
    };
    host._ocCleanup = cleanup;

    document.addEventListener("keydown", onKeyDown, true);

    const hydrateSharedHud = () => {
      const wpImg = shadow.getElementById("bootWpEcho");
      if (wpImg) {
        wpImg.addEventListener("error", () => {
          const wrap = shadow.getElementById("bootWpEchoWrap");
          if (wrap) wrap.style.display = "none";
        });
      }

      const clockEl = shadow.getElementById("bootClock");
      if (clockEl) {
        clockEl.textContent = formatBootClock();
        trackInterval(() => {
          clockEl.textContent = formatBootClock();
        }, 1000);
      }

      const hwEl = shadow.getElementById("bootHwSummary");
      const updateHw = () => {
        if (!hwEl || typeof options.getTelemetrySummary !== "function") return;
        try {
          const text = options.getTelemetrySummary();
          if (text && typeof text === "string") hwEl.textContent = text;
        } catch {
          // Ignore telemetry errors
        }
      };
      updateHw();
      if (hwEl && !hwEl.textContent && typeof options.getTelemetrySummary === "function") {
        trackTimeout(updateHw, 1200);
      }

      shadow.querySelectorAll("[data-switch]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const nextMode = btn.getAttribute("data-switch");
          if (nextMode && nextMode !== mode) {
            callSfx("click");
            config.bootMode = nextMode;
            if (typeof options.saveConfig === "function") {
              try { options.saveConfig(config); } catch {}
            }
            if (typeof options.onModeChange === "function") {
              try { options.onModeChange(nextMode); } catch {}
            }
            cleanup();
            show(Object.assign({}, options, { mode: nextMode }));
          }
        });
      });
    };

    // =======================================================================
    // MODE 1: Matrix Lock
    // =======================================================================
    if (mode === "matrix-lock") {
      const arcR = 98;
      const arcCirc = (2 * Math.PI * arcR).toFixed(2);
      const outerTicks = buildTicksSvg(60, 108, 108, 106, 7, 3.5, 5, "#e4e4e7");

      shadow.innerHTML = `
        <style>
          ${bootSharedCss(accent, accentRgb, wpPos)}
          .overlay {
            position: fixed; inset: 0; background: #07080a; overflow: hidden;
            display: flex; align-items: center; justify-content: center;
            color: #f4f4f5; user-select: none;
            transition: opacity 0.45s ease;
          }
          canvas.rain {
            position: absolute; inset: 0; width: 100%; height: 100%; z-index: 1;
            opacity: ${wpUrl ? "0.78" : "0.76"}; transition: opacity 0.5s ease;
          }
          .center-mask {
            position: absolute; inset: 0; pointer-events: none; z-index: 2;
            background: radial-gradient(circle at center, rgba(7, 8, 10, 0.9) 0%, rgba(7, 8, 10, 0.64) 22%, rgba(7, 8, 10, 0.14) 56%, rgba(7, 8, 10, 0.74) 100%);
          }

          .aperture {
            position: absolute; top: 0; bottom: 0; width: 50%; z-index: 3; pointer-events: none;
            opacity: 0; background: #07080a;
            transition: transform 0.48s cubic-bezier(0.7, 0, 0.2, 1), opacity 0.4s ease;
          }
          .aperture-left { left: 0; border-right: 1px solid rgba(255, 255, 255, 0.12); }
          .aperture-right { right: 0; border-left: 1px solid rgba(255, 255, 255, 0.12); }
          .overlay.opening .aperture-left { opacity: 1; transform: translateX(-102%); }
          .overlay.opening .aperture-right { opacity: 1; transform: translateX(102%); }
          .overlay.opening .wp-echo,
          .overlay.opening canvas.rain,
          .overlay.opening .center-mask,
          .overlay.opening .corners,
          .overlay.opening .hud-tl,
          .overlay.opening .hud-tr,
          .overlay.opening .hud-bl,
          .overlay.opening .mode-switch { opacity: 0; }
          .overlay.opening { background: transparent; }

          .core {
            position: relative; z-index: 5; display: flex; flex-direction: column;
            align-items: center; gap: 20px; text-align: center;
            transition: transform 0.42s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.36s ease;
          }
          .overlay.opening .core { transform: scale(1.06); opacity: 0; }

          .wordmark {
            font-size: 24px; font-weight: 500; letter-spacing: 0.26em; padding-left: 0.26em;
            color: #f4f4f5;
          }

          .dial-btn {
            position: relative; width: 216px; height: 216px; border-radius: 50%;
            border: none; background: transparent; padding: 0; cursor: pointer;
            display: flex; align-items: center; justify-content: center; outline: none;
            transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
          }
          .dial-btn:hover { transform: scale(1.025); }
          .dial-btn:active { transform: scale(0.975); }

          .dial-svg {
            position: absolute; inset: 0; width: 216px; height: 216px; overflow: visible;
            pointer-events: none;
          }
          .progress-arc {
            transform-origin: 108px 108px; transform: rotate(-90deg);
            stroke-dasharray: ${arcCirc};
            stroke-dashoffset: ${arcCirc};
            transition: stroke-dashoffset 0.62s cubic-bezier(0.22, 1, 0.36, 1), stroke 0.25s ease;
          }
          .overlay.unlocking .progress-arc { stroke-dashoffset: 0; }
          .overlay.granted .progress-arc { stroke: #34d399; }

          .disc {
            position: relative; width: 158px; height: 158px; border-radius: 50%;
            display: flex; align-items: center; justify-content: center;
            background:
              radial-gradient(circle at 50% 24%, rgba(255, 255, 255, 0.065) 0%, rgba(16, 17, 21, 0.84) 62%, rgba(10, 11, 14, 0.92) 100%);
            backdrop-filter: blur(16px);
            -webkit-backdrop-filter: blur(16px);
            border: 1px solid rgba(255, 255, 255, 0.11);
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.1), 0 18px 44px rgba(0, 0, 0, 0.56);
            transition: border-color 0.25s ease, box-shadow 0.25s ease;
          }
          .dial-btn:hover .disc { border-color: rgba(${accentRgb}, 0.44); }
          .overlay.granted .disc {
            border-color: rgba(52, 211, 153, 0.64);
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 0 38px rgba(52, 211, 153, 0.24);
          }

          .lock-stage {
            position: relative; width: 42px; height: 42px;
            display: flex; align-items: center; justify-content: center;
          }
          .lock-layer {
            position: absolute; inset: 0;
            display: flex; align-items: center; justify-content: center;
            transition: opacity 0.28s cubic-bezier(0.22, 1, 0.36, 1), transform 0.36s cubic-bezier(0.34, 1.4, 0.64, 1), color 0.25s ease;
          }
          .lock-closed { color: #e4e4e7; opacity: 1; transform: scale(1); }
          .lock-open { color: #34d399; opacity: 0; transform: scale(0.72) translateY(4px); }
          .dial-btn:hover .lock-closed { color: ${accent}; }
          .overlay.unlocking .lock-closed { color: ${accent}; transform: scale(0.92); }
          .overlay.granted .lock-closed { opacity: 0; transform: scale(0.72) translateY(-4px); }
          .overlay.granted .lock-open { opacity: 1; transform: scale(1) translateY(0); }

          .pulse-wave {
            position: absolute; inset: 29px; border-radius: 50%;
            border: 1px solid #34d399; opacity: 0; pointer-events: none;
          }
          .overlay.granted .pulse-wave { animation: wave-out 0.55s cubic-bezier(0.22, 1, 0.36, 1) forwards; }

          .status {
            font-size: 12px; font-weight: 500; letter-spacing: 0.14em; text-transform: uppercase;
            color: #a1a1aa; min-height: 16px;
            transition: color 0.25s ease;
          }
          .overlay.unlocking .status { color: #f4f4f5; }
          .overlay.granted .status { color: #34d399; }

          @keyframes wave-out {
            0% { transform: scale(1); opacity: 0.72; }
            100% { transform: scale(2.05); opacity: 0; }
          }
        </style>
        <div class="overlay" id="overlay">
          ${renderWallpaperEcho(wpUrl, 0.2)}
          <canvas class="rain" id="rain"></canvas>
          <div class="center-mask"></div>
          <div class="aperture aperture-left"></div>
          <div class="aperture aperture-right"></div>
          ${renderFrameChrome()}

          <div class="core">
            <div class="wordmark mono">opencode</div>
            <button class="dial-btn" id="lockBtn" aria-label="Click to unlock OpenCode">
              <div class="pulse-wave"></div>
              <svg class="dial-svg" viewBox="0 0 216 216" fill="none">
                <g class="ticks">${outerTicks}</g>
                <circle cx="108" cy="108" r="${arcR}" stroke="rgba(255,255,255,0.06)" stroke-width="2" />
                <circle class="progress-arc" cx="108" cy="108" r="${arcR}" stroke="${accent}" stroke-width="2.2" stroke-linecap="round" />
              </svg>
              <div class="disc">
                <div class="lock-stage">
                  <span class="lock-layer lock-closed">${getIcon("lock", 34)}</span>
                  <span class="lock-layer lock-open">${getIcon("unlock", 34)}</span>
                </div>
              </div>
            </button>
            <div class="status mono" id="statusText">Locked</div>
            <div class="hint" id="hint"><span>Click to unlock</span><kbd>&#8629;</kbd></div>
          </div>

          ${renderModeSwitch("matrix-lock")}
        </div>
      `;

      const overlay = shadow.getElementById("overlay");
      const lockBtn = shadow.getElementById("lockBtn");
      const statusText = shadow.getElementById("statusText");
      const hint = shadow.getElementById("hint");
      const rainCanvas = shadow.getElementById("rain");
      const rCtx = rainCanvas.getContext("2d");
      hydrateSharedHud();

      const chars = "0123456789ABCDEFｱｲｳｴｵｶｷｸｹｺ";
      const sizeTiers = [12, 15, 18];
      let cw = 0;
      let ch = 0;
      let columns = [];

      function setupRain() {
        cw = window.innerWidth;
        ch = window.innerHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        rainCanvas.width = Math.floor(cw * dpr);
        rainCanvas.height = Math.floor(ch * dpr);
        rCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const colStep = 20;
        const count = Math.ceil(cw / colStep);
        columns = Array.from({ length: count }, (_, idx) => {
          const size = sizeTiers[idx % sizeTiers.length];
          const depth = size === 12 ? 0.52 : size === 15 ? 0.78 : 1.0;
          return {
            x: idx * colStep,
            y: Math.random() * ch,
            size,
            speed: (1.45 + Math.random() * 1.4) * depth,
            alpha: size === 12 ? 0.22 : size === 15 ? 0.34 : 0.46,
            lastChar: chars[Math.floor(Math.random() * chars.length)]
          };
        });

        if (reducedMotion) {
          rCtx.clearRect(0, 0, cw, ch);
          if (!wpUrl) {
            rCtx.fillStyle = "#07080a";
            rCtx.fillRect(0, 0, cw, ch);
          }
          for (let c = 0; c < columns.length; c++) {
            const col = columns[c];
            rCtx.font = `${col.size}px 'JetBrains Mono', ui-monospace, monospace`;
            const len = 8 + Math.floor(Math.random() * 10);
            for (let k = len; k >= 1; k--) {
              const gy = col.y - k * col.size;
              if (gy < 0 || gy > ch) continue;
              const fade = (1 - k / (len + 1)) * col.alpha;
              rCtx.fillStyle = `rgba(${accentRgb}, ${fade.toFixed(3)})`;
              rCtx.fillText(chars[Math.floor(Math.random() * chars.length)], col.x, gy);
            }
          }
        }
      }

      setupRain();
      resizeHandler = setupRain;
      window.addEventListener("resize", resizeHandler, { passive: true });

      let speedBoost = 1;
      function drawRain(now) {
        if (cleaned) return;
        const ts = now || performance.now();
        rCtx.fillStyle = wpUrl ? "rgba(7, 8, 10, 0.1)" : "rgba(7, 8, 10, 0.085)";
        rCtx.fillRect(0, 0, cw, ch);

        const trailRgb = unlocked ? "52, 211, 153" : accentRgb;
        for (let i = 0; i < columns.length; i++) {
          const col = columns[i];
          const chGlyph = chars[Math.floor(Math.random() * chars.length)];
          // Gentle horizontal luminance wave across columns
          const wave = 0.8 + 0.25 * Math.sin(col.x * 0.011 + ts * 0.0011);
          const colAlpha = Math.min(0.68, col.alpha * wave);
          rCtx.font = `${col.size}px 'JetBrains Mono', ui-monospace, monospace`;

          rCtx.fillStyle = `rgba(${trailRgb}, ${colAlpha.toFixed(3)})`;
          rCtx.fillText(col.lastChar, col.x, col.y - col.size * 0.95);

          rCtx.fillStyle = unlocked ? "rgba(209, 250, 229, 0.92)" : "rgba(244, 244, 245, 0.8)";
          rCtx.fillText(chGlyph, col.x, col.y);

          col.lastChar = chGlyph;
          col.y += col.speed * speedBoost;
          if (col.y - col.size > ch && Math.random() > 0.97) {
            col.y = -col.size * Math.random() * 6;
          }
        }
        if (!reducedMotion) {
          trackRaf(requestAnimationFrame(drawRain));
        }
      }
      if (!reducedMotion) drawRain(performance.now());

      function runMatrixUnlock() {
        if (unlocked) return;
        unlocked = true;
        speedBoost = 2.05;
        overlay.classList.add("unlocking");
        statusText.textContent = "Authenticating";
        hint.style.opacity = "0";
        callSfx("stage", 1);

        if (reducedMotion) {
          statusText.textContent = "Unlocked";
          overlay.classList.add("granted", "opening");
          callSfx("unlock");
          trackTimeout(cleanup, 180);
          return;
        }

        trackTimeout(() => {
          statusText.textContent = "Unlocked";
          overlay.classList.add("granted");
          callSfx("unlock");

          trackTimeout(() => {
            overlay.classList.add("opening");
            trackTimeout(cleanup, 480);
          }, 140);
        }, 630);
      }

      triggerUnlock = runMatrixUnlock;
      lockBtn.addEventListener("click", runMatrixUnlock);
      lockBtn.focus({ preventScroll: true });
      return;
    }

    // =======================================================================
    // MODE 2: Cipher Vault
    // =======================================================================
    if (mode === "cipher-vault") {
      const leftModules = [
        { name: "workspace.mount", icon: "layers", hash: randomHexBlock(4) },
        { name: "renderer.theme", icon: "palette", hash: randomHexBlock(4) },
        { name: "session.index", icon: "terminal", hash: randomHexBlock(4) }
      ];
      const rightModules = [
        { name: "agent.runtime", icon: "cpu", hash: randomHexBlock(4) },
        { name: "tools.registry", icon: "zap", hash: randomHexBlock(4) },
        { name: "skin.surface", icon: "sparkles", hash: randomHexBlock(4) }
      ];

      const ringATicks = buildTicksSvg(72, 136, 136, 132, 7, 3.5, 6, "#e4e4e7");
      const segHtml = Array.from({ length: 20 }, () => '<span class="seg"></span>').join("");

      const renderWingRows = (items, side) => items.map((m, idx) => `
        <div class="mod-row" data-side="${side}" data-idx="${idx}">
          <span class="mod-ico">${getIcon(m.icon, 13)}</span>
          <span class="mod-name mono">${m.name}</span>
          <span class="mod-val mono">${m.hash}</span>
          <span class="mod-dot"></span>
        </div>
      `).join("");

      shadow.innerHTML = `
        <style>
          ${bootSharedCss(accent, accentRgb, wpPos)}
          .vault-overlay {
            position: fixed; inset: 0; overflow: hidden; user-select: none;
            background:
              radial-gradient(ellipse at 50% 0%, rgba(${accentRgb}, 0.1) 0%, transparent 52%),
              #07080a;
            display: grid; grid-template-columns: minmax(230px, 288px) auto minmax(230px, 288px);
            justify-content: center; align-items: center;
            gap: 36px; padding: 48px 40px; color: #f4f4f5;
          }
          .vault-overlay.iris-open {
            -webkit-mask-image: radial-gradient(circle at 50% 50%, transparent var(--r, 0px), #000 calc(var(--r, 0px) + 2px));
            mask-image: radial-gradient(circle at 50% 50%, transparent var(--r, 0px), #000 calc(var(--r, 0px) + 2px));
          }

          .dot-bg {
            position: absolute; inset: 0; z-index: 1; pointer-events: none;
            background-image: radial-gradient(rgba(255, 255, 255, 0.055) 1px, transparent 1px);
            background-size: 26px 26px;
          }
          .scan-line {
            position: absolute; left: 0; right: 0; top: 0; height: 1px; z-index: 2; pointer-events: none;
            background: linear-gradient(90deg, transparent 10%, rgba(${accentRgb}, 0.35) 50%, transparent 90%);
            animation: scan-y 7s linear infinite;
          }

          .wing {
            position: relative; z-index: 3; padding: 14px 16px;
            background: rgba(14, 15, 19, 0.72);
            border: 1px solid rgba(255, 255, 255, 0.09);
            border-radius: 12px;
            backdrop-filter: blur(16px);
            -webkit-backdrop-filter: blur(16px);
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.07), 0 14px 36px rgba(0, 0, 0, 0.44);
            display: flex; flex-direction: column; gap: 6px;
          }
          .wing-label {
            font-size: 10px; font-weight: 500; letter-spacing: 0.1em; text-transform: uppercase;
            color: #71717a; padding-bottom: 6px; margin-bottom: 2px;
            border-bottom: 1px solid rgba(255, 255, 255, 0.06);
          }
          .mod-row {
            display: flex; align-items: center; gap: 8px; padding: 6px 4px;
            border-radius: 6px; font-size: 11.5px;
          }
          .mod-ico {
            display: inline-flex; align-items: center; justify-content: center;
            color: #71717a; flex-shrink: 0; transition: color 0.25s ease;
          }
          .mod-dot {
            width: 5px; height: 5px; border-radius: 50%; flex-shrink: 0;
            background: rgba(255, 255, 255, 0.18);
            transition: background 0.25s ease, box-shadow 0.25s ease;
          }
          .mod-name { color: #d4d4d8; flex: 1; }
          .mod-val { color: #71717a; font-size: 10.5px; transition: color 0.25s ease; }
          .mod-row.decoded .mod-ico { color: #34d399; }
          .mod-row.decoded .mod-dot {
            background: #34d399;
            box-shadow: 0 0 8px rgba(52, 211, 153, 0.65);
          }
          .mod-row.decoded .mod-val { color: #34d399; }

          .center {
            position: relative; z-index: 4; display: flex; flex-direction: column;
            align-items: center; gap: 18px;
          }
          .vault-btn {
            position: relative; width: 272px; height: 272px; border-radius: 50%;
            border: none; background: transparent; padding: 0; cursor: pointer;
            display: flex; align-items: center; justify-content: center; outline: none;
            transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
          }
          .vault-btn:hover { transform: scale(1.025); }
          .vault-btn:active { transform: scale(0.975); }

          .vault-svg { width: 272px; height: 272px; overflow: visible; }
          .v-ring-a { transform-origin: 136px 136px; animation: rot-cw 42s linear infinite; }
          .v-ring-b { transform-origin: 136px 136px; animation: rot-ccw 20s linear infinite; transition: stroke 0.28s ease, filter 0.28s ease; }
          .v-ring-c { transform-origin: 136px 136px; animation: rot-cw 11s linear infinite; transition: stroke 0.28s ease, filter 0.28s ease; }

          .vault-overlay.aligned-a .v-ring-a {
            animation: none; transform: rotate(0deg);
            filter: drop-shadow(0 0 6px rgba(52, 211, 153, 0.3));
            transition: transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), filter 0.28s ease;
          }
          .vault-overlay.aligned-a .v-ring-a line { stroke: #34d399; opacity: 0.78; transition: stroke 0.25s ease; }
          .vault-overlay.aligned-b .v-ring-b {
            animation: none; transform: rotate(0deg); stroke: #34d399;
            filter: drop-shadow(0 0 8px rgba(52, 211, 153, 0.36));
            transition: transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), stroke 0.28s ease, filter 0.28s ease;
          }
          .vault-overlay.aligned-c .v-ring-c {
            animation: none; transform: rotate(0deg); stroke: #34d399;
            filter: drop-shadow(0 0 10px rgba(52, 211, 153, 0.42));
            transition: transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), stroke 0.28s ease, filter 0.28s ease;
          }

          .latch {
            fill: rgba(244, 244, 245, 0.14);
            stroke: rgba(244, 244, 245, 0.42);
            stroke-width: 1.2;
            transition: transform 0.34s cubic-bezier(0.22, 1, 0.36, 1), fill 0.25s ease, stroke 0.25s ease;
          }
          .vault-overlay.done .latch { fill: rgba(52, 211, 153, 0.26); stroke: #34d399; }
          .vault-overlay.done .latch-n { transform: translateY(-15px); }
          .vault-overlay.done .latch-s { transform: translateY(15px); }
          .vault-overlay.done .latch-e { transform: translateX(15px); }
          .vault-overlay.done .latch-w { transform: translateX(-15px); }

          .hex-core {
            fill: rgba(15, 16, 20, 0.86);
            stroke: rgba(255, 255, 255, 0.18);
            stroke-width: 1.4;
            transition: stroke 0.28s ease, fill 0.28s ease, filter 0.28s ease;
          }
          .vault-btn:hover .hex-core { stroke: rgba(${accentRgb}, 0.54); }
          .vault-overlay.done .hex-core {
            stroke: #34d399;
            fill: rgba(10, 22, 18, 0.92);
            filter: drop-shadow(0 0 18px rgba(52, 211, 153, 0.24));
          }

          .core-label {
            position: absolute; display: flex; flex-direction: column; align-items: center; gap: 3px;
            pointer-events: none; text-align: center;
          }
          .core-main { font-size: 20px; font-weight: 600; letter-spacing: 0.12em; color: #f4f4f5; }
          .core-sub { font-size: 10px; letter-spacing: 0.18em; color: #71717a; text-transform: uppercase; }
          .vault-overlay.done .core-main { color: #34d399; }
          .vault-overlay.done .core-sub { color: rgba(167, 243, 208, 0.82); }

          .seg-bar {
            width: 248px; display: grid; grid-template-columns: repeat(20, 1fr); gap: 3px;
          }
          .seg {
            height: 4px; border-radius: 1px;
            background: rgba(255, 255, 255, 0.08);
            transition: background 0.16s ease;
          }
          .seg.lit { background: ${accent}; }
          .vault-overlay.done .seg.lit { background: #34d399; }

          .stage-msg {
            font-size: 11.5px; letter-spacing: 0.06em; color: #a1a1aa; min-height: 16px;
          }

          @media (max-width: 920px) {
            .vault-overlay { grid-template-columns: 1fr; padding: 24px; }
            .wing { display: none; }
          }
          @keyframes rot-cw { to { transform: rotate(360deg); } }
          @keyframes rot-ccw { to { transform: rotate(-360deg); } }
          @keyframes scan-y { 0% { transform: translateY(-2vh); } 100% { transform: translateY(102vh); } }
        </style>
        <div class="vault-overlay" id="vaultOverlay">
          ${renderWallpaperEcho(wpUrl, 0.22)}
          <div class="dot-bg"></div>
          <div class="scan-line"></div>
          ${renderFrameChrome()}

          <div class="wing">
            <div class="wing-label">Core Modules</div>
            ${renderWingRows(leftModules, "left")}
          </div>

          <div class="center">
            <button class="vault-btn" id="vaultBtn" aria-label="Click to decrypt security vault">
              <svg class="vault-svg" viewBox="0 0 272 272" fill="none">
                <g class="v-ring-a">${ringATicks}</g>
                <circle class="v-ring-b" cx="136" cy="136" r="112" stroke="rgba(255,255,255,0.28)" stroke-width="1.5" stroke-dasharray="40 16 10 16" />
                <circle class="v-ring-c" cx="136" cy="136" r="90" stroke="${accent}" stroke-width="3" stroke-dasharray="130 58" stroke-linecap="round" />
                <rect class="latch latch-n" x="131" y="22" width="10" height="22" rx="3" />
                <rect class="latch latch-s" x="131" y="228" width="10" height="22" rx="3" />
                <rect class="latch latch-w" x="22" y="131" width="22" height="10" rx="3" />
                <rect class="latch latch-e" x="228" y="131" width="22" height="10" rx="3" />
                <polygon class="hex-core" points="136,78 186,107 186,165 136,194 86,165 86,107" />
              </svg>
              <div class="core-label">
                <div class="core-main mono" id="corePct">SEALED</div>
                <div class="core-sub mono" id="coreSub">vault</div>
              </div>
            </button>
            <div class="seg-bar" id="segBar">${segHtml}</div>
            <div class="stage-msg mono" id="stageText">Awaiting authorization</div>
            <div class="hint" id="clickCta"><span>Click to decrypt</span><kbd>&#8629;</kbd></div>
          </div>

          <div class="wing">
            <div class="wing-label">Runtime Layers</div>
            ${renderWingRows(rightModules, "right")}
          </div>

          ${renderModeSwitch("cipher-vault")}
        </div>
      `;

      const vaultOverlay = shadow.getElementById("vaultOverlay");
      const vaultBtn = shadow.getElementById("vaultBtn");
      const corePct = shadow.getElementById("corePct");
      const coreSub = shadow.getElementById("coreSub");
      const stageText = shadow.getElementById("stageText");
      const clickCta = shadow.getElementById("clickCta");
      const segs = Array.from(shadow.querySelectorAll("#segBar .seg"));
      const leftRows = Array.from(shadow.querySelectorAll('.mod-row[data-side="left"]'));
      const rightRows = Array.from(shadow.querySelectorAll('.mod-row[data-side="right"]'));
      hydrateSharedHud();

      function scrambleVerify(rowEl) {
        if (!rowEl) return;
        const valEl = rowEl.querySelector(".mod-val");
        if (!valEl) return;
        const target = "verified";
        const glyphs = "0123456789abcdef";
        let frame = 0;
        const total = 7;
        const timer = trackInterval(() => {
          frame++;
          const revealed = Math.floor((frame / total) * target.length);
          let out = target.slice(0, revealed);
          for (let i = revealed; i < target.length; i++) {
            out += glyphs[Math.floor(Math.random() * glyphs.length)];
          }
          valEl.textContent = out;
          if (frame >= total) {
            clearInterval(timer);
            valEl.textContent = target;
            rowEl.classList.add("decoded");
          }
        }, 28);
      }

      const stages = [
        { pct: 25, text: "Aligning ring A", align: "aligned-a", pair: 0 },
        { pct: 55, text: "Verifying ring B", align: "aligned-b", pair: 1 },
        { pct: 85, text: "Unlocking ring C", align: "aligned-c", pair: 2 },
        { pct: 100, text: "Vault open", align: "done", pair: -1 }
      ];

      function runIrisReveal() {
        const maxR = Math.hypot(window.innerWidth, window.innerHeight);
        vaultOverlay.style.setProperty("--r", "0px");
        vaultOverlay.classList.add("iris-open");
        const start = performance.now();
        const duration = 520;

        const step = (now) => {
          if (cleaned) return;
          const p = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - p, 3);
          vaultOverlay.style.setProperty("--r", `${(eased * maxR).toFixed(1)}px`);
          if (p < 1) {
            trackRaf(requestAnimationFrame(step));
          } else {
            cleanup();
          }
        };
        trackRaf(requestAnimationFrame(step));
      }

      function runDecrypt() {
        if (unlocked) return;
        unlocked = true;
        clickCta.style.opacity = "0";
        coreSub.textContent = "decrypting";

        if (reducedMotion) {
          vaultOverlay.classList.add("aligned-a", "aligned-b", "aligned-c", "done", "iris-open");
          corePct.textContent = "OPEN";
          callSfx("unlock");
          trackTimeout(cleanup, 180);
          return;
        }

        stages.forEach((st, i) => {
          trackTimeout(() => {
            corePct.textContent = st.pct === 100 ? "OPEN" : `${st.pct}%`;
            stageText.textContent = st.text;
            const litCount = Math.round(st.pct / 5);
            segs.forEach((seg, idx) => seg.classList.toggle("lit", idx < litCount));
            vaultOverlay.classList.add(st.align);
            callSfx("stage", i + 1);

            if (st.pair >= 0) {
              scrambleVerify(leftRows[st.pair]);
              scrambleVerify(rightRows[st.pair]);
            }

            if (st.pct === 100) {
              coreSub.textContent = "ready";
              stageText.style.color = "#34d399";
              callSfx("unlock");
              trackTimeout(runIrisReveal, 260);
            }
          }, i * 280);
        });
      }

      triggerUnlock = runDecrypt;
      vaultBtn.addEventListener("click", runDecrypt);
      vaultBtn.focus({ preventScroll: true });
      return;
    }

    // =======================================================================
    // MODE 3: Biometric Optical Scanner ("fingerprint-scan")
    // =======================================================================
    if (mode === "fingerprint-scan") {
      const bioArcR = 102;
      const bioArcCirc = (2 * Math.PI * bioArcR).toFixed(2);
      const bioTicks = buildTicksSvg(64, 110, 110, 108, 6, 3, 8, "#e4e4e7");

      shadow.innerHTML = `
        <style>
          ${bootSharedCss(accent, accentRgb, wpPos)}
          .bio-overlay {
            position: fixed; inset: 0; overflow: hidden; user-select: none;
            background:
              radial-gradient(circle at 50% 48%, rgba(${accentRgb}, 0.11) 0%, rgba(9, 10, 14, 0.35) 38%, transparent 68%),
              #060709;
            display: flex; align-items: center; justify-content: center;
            color: #f4f4f5;
            transition: opacity 0.4s ease;
          }
          .bio-overlay.dissolving {
            -webkit-mask-image: radial-gradient(circle at 50% 50%, transparent var(--dissolve-r, 0px), #000 calc(var(--dissolve-r, 0px) + 54px));
            mask-image: radial-gradient(circle at 50% 50%, transparent var(--dissolve-r, 0px), #000 calc(var(--dissolve-r, 0px) + 54px));
          }

          .radar-backdrop {
            position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
            pointer-events: none; z-index: 1;
          }
          .radar-svg {
            width: min(92vw, 760px); height: min(92vh, 760px);
            opacity: 0.72;
          }
          .radar-ring {
            fill: none;
            stroke: rgba(255, 255, 255, 0.055);
            stroke-width: 1;
          }
          .radar-sweep-ring {
            fill: none;
            stroke: rgba(${accentRgb}, 0.15);
            stroke-width: 1;
            stroke-dasharray: 28 18;
            transform-origin: 380px 380px;
            animation: bio-rot 34s linear infinite;
          }
          .bio-overlay.verified .radar-sweep-ring {
            stroke: rgba(52, 211, 153, 0.36);
          }

          .bio-core {
            position: relative; z-index: 5;
            display: flex; flex-direction: column; align-items: center; gap: 20px;
            text-align: center;
            transition: transform 0.38s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.35s ease;
          }
          .bio-overlay.dissolving .bio-core { transform: scale(1.04); opacity: 0; }

          .wordmark {
            font-size: 23px; font-weight: 500; letter-spacing: 0.26em; padding-left: 0.26em;
            color: #f4f4f5;
          }

          .bio-btn {
            position: relative; width: 220px; height: 220px; border-radius: 50%;
            border: none; background: transparent; padding: 0; cursor: pointer;
            display: flex; align-items: center; justify-content: center; outline: none;
            transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
          }
          .bio-btn:hover { transform: scale(1.022); }
          .bio-btn:active { transform: scale(0.978); }

          .bio-ring-svg {
            position: absolute; inset: 0; width: 220px; height: 220px;
            overflow: visible; pointer-events: none;
          }
          .bio-arc {
            transform-origin: 110px 110px;
            transform: rotate(-90deg);
            stroke-dasharray: ${bioArcCirc};
            stroke-dashoffset: ${bioArcCirc};
            transition: stroke 0.24s ease;
          }
          .bio-overlay.verified .bio-arc { stroke: #34d399; }

          .optical-pad {
            position: relative; width: 170px; height: 170px; border-radius: 50%;
            overflow: hidden;
            display: flex; align-items: center; justify-content: center;
            background:
              radial-gradient(circle at 50% 34%, rgba(255, 255, 255, 0.06) 0%, rgba(14, 16, 21, 0.85) 68%, rgba(8, 9, 13, 0.94) 100%);
            backdrop-filter: blur(16px);
            -webkit-backdrop-filter: blur(16px);
            border: 1px solid rgba(255, 255, 255, 0.11);
            box-shadow:
              inset 0 1px 0 rgba(255, 255, 255, 0.11),
              inset 0 -10px 24px rgba(0, 0, 0, 0.45),
              0 20px 48px rgba(0, 0, 0, 0.56);
            transition: border-color 0.26s ease, box-shadow 0.26s ease;
          }
          .bio-btn:hover .optical-pad { border-color: rgba(${accentRgb}, 0.46); }
          .bio-overlay.scanning .optical-pad {
            border-color: rgba(52, 211, 153, 0.48);
            box-shadow:
              inset 0 1px 0 rgba(255, 255, 255, 0.12),
              inset 0 0 28px rgba(52, 211, 153, 0.12),
              0 0 28px rgba(${accentRgb}, 0.16),
              0 20px 48px rgba(0, 0, 0, 0.56);
          }
          .bio-overlay.verified .optical-pad {
            border-color: rgba(52, 211, 153, 0.66);
            box-shadow:
              inset 0 1px 0 rgba(255, 255, 255, 0.14),
              0 0 40px rgba(52, 211, 153, 0.26),
              0 20px 48px rgba(0, 0, 0, 0.56);
          }

          .fp-stack {
            position: relative; width: 74px; height: 74px;
            display: flex; align-items: center; justify-content: center;
            transition: opacity 0.26s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
          }
          .bio-overlay.verified .fp-stack {
            opacity: 0;
            transform: scale(0.84);
          }

          .fp-layer {
            position: absolute; inset: 0;
            display: flex; align-items: center; justify-content: center;
          }
          .fp-base {
            color: rgba(228, 228, 231, 0.34);
            transition: color 0.22s ease;
          }
          .bio-btn:hover .fp-base { color: rgba(228, 228, 231, 0.54); }
          .fp-lit {
            color: #34d399;
            filter: drop-shadow(0 0 9px rgba(52, 211, 153, 0.5));
            clip-path: inset(var(--scan-clip, 100%) 0 0 0);
          }

          .laser-beam {
            position: absolute; left: 10px; right: 10px;
            top: var(--laser-top, 100%);
            height: 2px;
            border-radius: 999px;
            background: linear-gradient(90deg, transparent 0%, rgba(52, 211, 153, 0.95) 22%, #a7f3d0 50%, rgba(52, 211, 153, 0.95) 78%, transparent 100%);
            box-shadow: 0 0 12px rgba(52, 211, 153, 0.85), 0 6px 18px rgba(52, 211, 153, 0.4);
            opacity: 0;
            pointer-events: none;
            transition: opacity 0.16s ease;
          }
          .bio-overlay.scanning .laser-beam { opacity: 1; }
          .bio-overlay.verified .laser-beam { opacity: 0; }

          .verified-badge {
            position: absolute; inset: 0;
            display: flex; align-items: center; justify-content: center;
            color: #34d399;
            opacity: 0;
            transform: scale(0.72);
            transition: opacity 0.26s ease, transform 0.34s cubic-bezier(0.34, 1.35, 0.64, 1);
            pointer-events: none;
          }
          .bio-overlay.verified .verified-badge {
            opacity: 1;
            transform: scale(1);
            filter: drop-shadow(0 0 12px rgba(52, 211, 153, 0.42));
          }

          .bio-pulse {
            position: absolute; inset: 25px; border-radius: 50%;
            border: 1px solid #34d399; opacity: 0; pointer-events: none;
          }
          .bio-overlay.verified .bio-pulse {
            animation: bio-wave 0.56s cubic-bezier(0.22, 1, 0.36, 1) forwards;
          }

          .bio-readout {
            display: flex; align-items: center; gap: 10px; min-height: 18px;
            font-size: 11.5px; font-weight: 500; letter-spacing: 0.13em; text-transform: uppercase;
            color: #a1a1aa;
            transition: color 0.22s ease;
          }
          .bio-pct {
            color: ${accent};
            font-variant-numeric: tabular-nums;
            min-width: 36px; text-align: right;
            transition: color 0.22s ease;
          }
          .bio-overlay.scanning .bio-readout { color: #e4e4e7; }
          .bio-overlay.verified .bio-readout,
          .bio-overlay.verified .bio-pct { color: #34d399; }

          @keyframes bio-rot { to { transform: rotate(360deg); } }
          @keyframes bio-wave {
            0% { transform: scale(1); opacity: 0.72; }
            100% { transform: scale(2.05); opacity: 0; }
          }
        </style>
        <div class="bio-overlay" id="bioOverlay">
          ${renderWallpaperEcho(wpUrl, 0.22)}
          <div class="radar-backdrop">
            <svg class="radar-svg" viewBox="0 0 760 760">
              <circle class="radar-ring" cx="380" cy="380" r="145" />
              <circle class="radar-ring" cx="380" cy="380" r="225" />
              <circle class="radar-sweep-ring" cx="380" cy="380" r="300" />
              <circle class="radar-ring" cx="380" cy="380" r="360" />
              <line x1="380" y1="20" x2="380" y2="740" stroke="rgba(255,255,255,0.03)" stroke-width="1" />
              <line x1="20" y1="380" x2="740" y2="380" stroke="rgba(255,255,255,0.03)" stroke-width="1" />
            </svg>
          </div>
          ${renderFrameChrome()}

          <div class="bio-core">
            <div class="wordmark mono">opencode</div>
            <button class="bio-btn" id="bioBtn" aria-label="Click to scan biometric fingerprint">
              <div class="bio-pulse"></div>
              <svg class="bio-ring-svg" viewBox="0 0 220 220" fill="none">
                <g>${bioTicks}</g>
                <circle cx="110" cy="110" r="${bioArcR}" stroke="rgba(255,255,255,0.065)" stroke-width="2" />
                <circle class="bio-arc" id="bioArc" cx="110" cy="110" r="${bioArcR}" stroke="${accent}" stroke-width="2.2" stroke-linecap="round" />
              </svg>
              <div class="optical-pad" id="opticalPad">
                <div class="fp-stack">
                  <span class="fp-layer fp-base">${getIcon("fingerprint", 74, "fp-svg")}</span>
                  <span class="fp-layer fp-lit">${getIcon("fingerprint", 74, "fp-svg-lit")}</span>
                </div>
                <div class="laser-beam" id="laserBeam"></div>
                <span class="verified-badge">${getIcon("shieldCheck", 42, "verified-svg")}</span>
              </div>
            </button>
            <div class="bio-readout mono">
              <span id="bioStatus">Biometric Locked</span>
              <span class="bio-pct" id="bioPct">0%</span>
            </div>
            <div class="hint" id="bioHint"><span>Click to scan</span><kbd>&#8629;</kbd></div>
          </div>

          ${renderModeSwitch("fingerprint-scan")}
        </div>
      `;

      const bioOverlay = shadow.getElementById("bioOverlay");
      const bioBtn = shadow.getElementById("bioBtn");
      const opticalPad = shadow.getElementById("opticalPad");
      const bioArc = shadow.getElementById("bioArc");
      const bioStatus = shadow.getElementById("bioStatus");
      const bioPct = shadow.getElementById("bioPct");
      const bioHint = shadow.getElementById("bioHint");
      hydrateSharedHud();

      function runRadialDissolve() {
        const maxR = Math.hypot(window.innerWidth, window.innerHeight) + 60;
        bioOverlay.style.setProperty("--dissolve-r", "0px");
        bioOverlay.classList.add("dissolving");
        const start = performance.now();
        const duration = 390;

        const step = (now) => {
          if (cleaned) return;
          const p = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - p, 3);
          bioOverlay.style.setProperty("--dissolve-r", `${(eased * maxR).toFixed(1)}px`);
          if (p < 1) {
            trackRaf(requestAnimationFrame(step));
          } else {
            cleanup();
          }
        };
        trackRaf(requestAnimationFrame(step));
      }

      function runBiometricScan() {
        if (unlocked) return;
        unlocked = true;
        bioHint.style.opacity = "0";
        bioStatus.textContent = "Scanning";
        callSfx("stage", 1);

        if (reducedMotion) {
          bioPct.textContent = "100%";
          bioStatus.textContent = "Verified";
          bioArc.style.strokeDashoffset = "0";
          opticalPad.style.setProperty("--scan-clip", "0%");
          bioOverlay.classList.add("verified", "dissolving");
          callSfx("unlock");
          trackTimeout(cleanup, 180);
          return;
        }

        bioOverlay.classList.add("scanning");
        const scanDuration = 750;
        const start = performance.now();
        let midpointChimed = false;
        const circNum = Number(bioArcCirc);

        const stepScan = (now) => {
          if (cleaned) return;
          const raw = Math.min(1, (now - start) / scanDuration);
          const eased = raw < 0.5
            ? 4 * raw * raw * raw
            : 1 - Math.pow(-2 * raw + 2, 3) / 2;

          const pct = Math.round(eased * 100);
          const clipTop = (1 - eased) * 100;
          const laserTop = 76 - eased * 52;

          opticalPad.style.setProperty("--scan-clip", `${clipTop.toFixed(2)}%`);
          opticalPad.style.setProperty("--laser-top", `${laserTop.toFixed(2)}%`);
          bioArc.style.strokeDashoffset = (circNum * (1 - eased)).toFixed(2);
          bioPct.textContent = `${pct}%`;

          if (!midpointChimed && raw >= 0.5) {
            midpointChimed = true;
            callSfx("stage", 2);
          }

          if (raw < 1) {
            trackRaf(requestAnimationFrame(stepScan));
          } else {
            bioOverlay.classList.remove("scanning");
            bioOverlay.classList.add("verified");
            bioStatus.textContent = "Verified";
            bioPct.textContent = "100%";
            callSfx("unlock");
            trackTimeout(runRadialDissolve, 180);
          }
        };

        trackRaf(requestAnimationFrame(stepScan));
      }

      triggerUnlock = runBiometricScan;
      bioBtn.addEventListener("click", runBiometricScan);
      bioBtn.focus({ preventScroll: true });
      return;
    }

    // =======================================================================
    // MODE 4: Minimal Glass ("slide-glass") — Key-Slide-Right Glass Lock
    // =======================================================================
    shadow.innerHTML = `
      <style>
        ${bootSharedCss(accent, accentRgb, wpPos)}
        .glass-overlay {
          position: fixed; inset: 0; overflow: hidden; user-select: none;
          background:
            radial-gradient(ellipse 70% 55% at 50% 24%, rgba(${accentRgb}, 0.12) 0%, rgba(12, 13, 18, 0.35) 52%, transparent 82%),
            #07080a;
          display: flex; align-items: center; justify-content: center;
          color: #f4f4f5;
          transition: opacity 0.44s cubic-bezier(0.22, 1, 0.36, 1), transform 0.44s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .glass-overlay.dissolving {
          opacity: 0;
          transform: scale(1.032);
        }

        .glass-scrim {
          position: absolute; inset: 0; z-index: 1; pointer-events: none;
          background:
            radial-gradient(circle at 50% 50%, rgba(7, 8, 10, 0.1) 0%, rgba(7, 8, 10, 0.62) 100%);
        }

        .glass-stage {
          position: relative; z-index: 5;
          display: flex; flex-direction: column; align-items: center;
          text-align: center; gap: 38px; padding: 24px;
          transition: transform 0.44s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.38s ease;
        }
        .glass-overlay.dissolving .glass-stage {
          transform: translateY(-8px) scale(1.025);
          opacity: 0;
        }

        .glass-clock-block {
          display: flex; flex-direction: column; align-items: center; gap: 10px;
        }
        .glass-brand {
          font-size: 11px; font-weight: 500; letter-spacing: 0.24em; padding-left: 0.24em;
          text-transform: uppercase;
          color: rgba(228, 228, 231, 0.56);
        }
        .glass-time {
          font-size: clamp(58px, 8.2vw, 76px);
          font-weight: 300;
          line-height: 1;
          letter-spacing: -0.035em;
          font-variant-numeric: tabular-nums;
          color: rgba(250, 250, 252, 0.96);
          text-shadow: 0 12px 40px rgba(0, 0, 0, 0.45);
        }
        .glass-date {
          font-size: 14px; font-weight: 400; letter-spacing: 0.02em;
          color: rgba(228, 228, 231, 0.72);
        }

        .glass-pill {
          position: relative; overflow: hidden;
          width: 268px; height: 52px; padding: 0;
          display: flex; align-items: center; justify-content: center;
          border-radius: 999px;
          border: 1px solid rgba(255, 255, 255, 0.14);
          background: rgba(18, 20, 26, 0.68);
          backdrop-filter: blur(22px) saturate(145%);
          -webkit-backdrop-filter: blur(22px) saturate(145%);
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.16),
            0 18px 44px rgba(0, 0, 0, 0.46);
          color: #f4f4f5;
          cursor: pointer; outline: none;
          transition:
            transform 0.22s cubic-bezier(0.22, 1, 0.36, 1),
            border-color 0.26s ease,
            background 0.26s ease,
            box-shadow 0.26s ease;
        }
        .glass-pill::before {
          content: "";
          position: absolute; inset: 0; z-index: 1;
          background: linear-gradient(108deg, transparent 20%, rgba(255, 255, 255, 0.12) 48%, transparent 76%);
          transform: translateX(-125%);
          transition: transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);
          pointer-events: none;
        }
        .glass-pill:hover::before { transform: translateX(125%); }
        .glass-pill:hover {
          transform: translateY(-1px);
          border-color: rgba(${accentRgb}, 0.44);
          background: rgba(24, 27, 36, 0.74);
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.2),
            0 20px 48px rgba(0, 0, 0, 0.52);
        }
        .glass-pill:active { transform: translateY(0) scale(0.988); }

        .glass-overlay.sliding .glass-pill {
          border-color: rgba(${accentRgb}, 0.5);
        }
        .glass-overlay.unlocked .glass-pill {
          border-color: rgba(52, 211, 153, 0.62);
          background: rgba(14, 28, 23, 0.78);
          box-shadow:
            inset 0 1px 0 rgba(167, 243, 208, 0.22),
            0 0 34px rgba(52, 211, 153, 0.24),
            0 18px 44px rgba(0, 0, 0, 0.48);
        }

        /* Illuminated track fill traveling behind key puck */
        .track-fill {
          position: absolute; top: 0; left: 0; bottom: 0; width: 0%; z-index: 1;
          border-radius: 999px;
          background: linear-gradient(90deg, rgba(${accentRgb}, 0.2) 0%, rgba(${accentRgb}, 0.3) 55%, rgba(52, 211, 153, 0.28) 100%);
          transition: width 0.52s cubic-bezier(0.22, 1, 0.36, 1), background 0.26s ease;
          pointer-events: none;
        }
        .glass-overlay.sliding .track-fill { width: 100%; }
        .glass-overlay.unlocked .track-fill {
          width: 100%;
          background: linear-gradient(90deg, rgba(52, 211, 153, 0.14) 0%, rgba(52, 211, 153, 0.3) 100%);
        }

        /* Left-anchored circular Key Puck sliding left -> right */
        .key-puck {
          position: absolute; left: 6px; top: 50%; z-index: 3;
          width: 40px; height: 40px; border-radius: 50%;
          transform: translateY(-50%) translateX(0px);
          display: flex; align-items: center; justify-content: center;
          background:
            radial-gradient(circle at 38% 28%, rgba(255, 255, 255, 0.18) 0%, rgba(28, 31, 40, 0.88) 72%, rgba(16, 18, 24, 0.96) 100%);
          border: 1px solid rgba(255, 255, 255, 0.2);
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.26),
            0 4px 14px rgba(0, 0, 0, 0.42);
          transition:
            transform 0.52s cubic-bezier(0.22, 1, 0.36, 1),
            background 0.28s ease,
            border-color 0.28s ease,
            box-shadow 0.28s ease;
          pointer-events: none;
        }
        .glass-pill:hover .key-puck {
          transform: translateY(-50%) translateX(3px);
          border-color: rgba(${accentRgb}, 0.54);
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.28),
            0 0 16px rgba(${accentRgb}, 0.26),
            0 4px 14px rgba(0, 0, 0, 0.42);
        }
        .glass-overlay.sliding .key-puck {
          transform: translateY(-50%) translateX(var(--track-dist, 214px));
          border-color: rgba(${accentRgb}, 0.65);
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.3),
            0 0 20px rgba(${accentRgb}, 0.36),
            0 4px 14px rgba(0, 0, 0, 0.44);
        }
        .glass-overlay.unlocked .key-puck {
          transform: translateY(-50%) translateX(var(--track-dist, 214px));
          background:
            radial-gradient(circle at 38% 28%, rgba(167, 243, 208, 0.28) 0%, rgba(12, 36, 28, 0.94) 76%);
          border-color: rgba(52, 211, 153, 0.8);
          box-shadow:
            inset 0 1px 0 rgba(167, 243, 208, 0.35),
            0 0 24px rgba(52, 211, 153, 0.48);
        }

        .puck-ico {
          position: absolute; inset: 0;
          display: flex; align-items: center; justify-content: center;
          transition: opacity 0.22s ease, transform 0.32s cubic-bezier(0.34, 1.45, 0.64, 1), color 0.22s ease;
        }
        .puck-ico-key { color: #f4f4f5; opacity: 1; transform: scale(1) rotate(0deg); }
        .puck-ico-done { color: #34d399; opacity: 0; transform: scale(0.55) rotate(-14deg); }
        .glass-pill:hover .puck-ico-key,
        .glass-overlay.sliding .puck-ico-key { color: ${accent}; }
        .glass-overlay.unlocked .puck-ico-key { opacity: 0; transform: scale(0.55) rotate(16deg); }
        .glass-overlay.unlocked .puck-ico-done { opacity: 1; transform: scale(1) rotate(0deg); }

        .pill-label {
          position: relative; z-index: 2;
          width: 100%; text-align: center;
          padding: 0 46px 0 48px;
          font-size: 13.5px; font-weight: 500; letter-spacing: 0.015em;
          color: rgba(244, 244, 245, 0.92);
          transition: color 0.24s ease, opacity 0.18s ease;
          pointer-events: none;
        }
        .glass-overlay.unlocked .pill-label {
          color: #34d399;
          padding: 0 50px 0 20px;
        }

        .pill-target {
          position: absolute; right: 11px; top: 50%; z-index: 2;
          transform: translateY(-50%);
          display: inline-flex; align-items: center; justify-content: center;
          width: 26px; height: 26px; border-radius: 50%;
          font-family: 'JetBrains Mono', ui-monospace, monospace;
          font-size: 11px; font-weight: 500;
          color: rgba(228, 228, 231, 0.72);
          background: rgba(255, 255, 255, 0.05);
          border: 1px dashed rgba(255, 255, 255, 0.16);
          transition: opacity 0.22s ease, transform 0.22s ease;
          pointer-events: none;
        }
        .glass-overlay.sliding .pill-target,
        .glass-overlay.unlocked .pill-target {
          opacity: 0;
          transform: translateY(-50%) scale(0.75);
        }
      </style>
      <div class="glass-overlay" id="glassOverlay">
        ${renderWallpaperEcho(wpUrl, 0.36)}
        <div class="glass-scrim"></div>
        ${renderFrameChrome()}

        <div class="glass-stage">
          <div class="glass-clock-block">
            <div class="glass-brand mono">opencode</div>
            <div class="glass-time" id="glassTime">${formatGlassTime()}</div>
            <div class="glass-date" id="glassDate">${formatGlassDate()}</div>
          </div>

          <button class="glass-pill" id="glassBtn" aria-label="Unlock OpenCode">
            <span class="track-fill"></span>
            <span class="key-puck" id="keyPuck">
              <span class="puck-ico puck-ico-key">${getIcon("keyRound", 17)}</span>
              <span class="puck-ico puck-ico-done">${getIcon("check", 17)}</span>
            </span>
            <span class="pill-label" id="glassLabel">Unlock OpenCode</span>
            <span class="pill-target" aria-hidden="true">&#8629;</span>
          </button>
        </div>

        ${renderModeSwitch("slide-glass")}
      </div>
    `;

    const glassOverlay = shadow.getElementById("glassOverlay");
    const glassBtn = shadow.getElementById("glassBtn");
    const glassLabel = shadow.getElementById("glassLabel");
    const glassTime = shadow.getElementById("glassTime");
    const glassDate = shadow.getElementById("glassDate");
    hydrateSharedHud();

    const syncTrackDist = () => {
      const btnW = glassBtn && glassBtn.clientWidth ? glassBtn.clientWidth : 266;
      const dist = Math.max(160, btnW - 40 - 12);
      glassOverlay.style.setProperty("--track-dist", `${dist}px`);
    };
    syncTrackDist();
    resizeHandler = syncTrackDist;
    window.addEventListener("resize", resizeHandler, { passive: true });

    trackInterval(() => {
      if (glassTime) glassTime.textContent = formatGlassTime();
      if (glassDate) glassDate.textContent = formatGlassDate();
    }, 1000);

    function runGlassUnlock() {
      if (unlocked) return;
      unlocked = true;
      syncTrackDist();
      callSfx("stage", 1);

      if (reducedMotion) {
        glassOverlay.classList.add("sliding", "unlocked");
        if (glassLabel) glassLabel.textContent = "Unlocked";
        callSfx("unlock");
        glassOverlay.classList.add("dissolving");
        trackTimeout(cleanup, 180);
        return;
      }

      glassOverlay.classList.add("sliding");

      trackTimeout(() => {
        if (glassLabel) glassLabel.textContent = "Unlocked";
      }, 280);

      trackTimeout(() => {
        glassOverlay.classList.add("unlocked");
        callSfx("unlock");
        trackTimeout(() => {
          glassOverlay.classList.add("dissolving");
          trackTimeout(cleanup, 440);
        }, 160);
      }, 520);
    }

    triggerUnlock = runGlassUnlock;
    glassBtn.addEventListener("click", runGlassUnlock);
    glassBtn.focus({ preventScroll: true });
  }

  window.__OC_SKIN_BOOT__ = {
    show
  };
})();
