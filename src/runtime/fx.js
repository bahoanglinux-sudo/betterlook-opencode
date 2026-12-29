(() => {
  "use strict";

  if (window.__OC_SKIN_FX__) return;

  const TWO_PI = Math.PI * 2;
  const STAR_COUNT = 65;
  const RIPPLE_POOL_SIZE = 24;
  const SPARK_POOL_SIZE = 120;

  // =========================================================================
  // Helpers (zero-alloc cached hex parsing)
  // =========================================================================
  const rgbCache = new Map();

  function hexToRgb(hex) {
    const key = String(hex || "#7dd3fc");
    const cached = rgbCache.get(key);
    if (cached) return cached;

    const clean = key.replace("#", "").trim();
    const full = clean.length === 3
      ? clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]
      : clean.padEnd(6, "0").slice(0, 6);
    const num = parseInt(full, 16);
    const out = Number.isNaN(num)
      ? "125, 211, 252"
      : `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;

    if (rgbCache.size > 64) rgbCache.clear();
    rgbCache.set(key, out);
    return out;
  }

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  // =========================================================================
  // State
  // =========================================================================
  let bgCanvas = null;
  let bgCtx = null;
  let bgImg = null;
  let bgVideo = null;
  let fxCanvas = null;
  let fxCtx = null;

  let bgWidth = window.innerWidth || 1280;
  let bgHeight = window.innerHeight || 720;
  let pointerX = bgWidth * 0.5;
  let pointerY = bgHeight * 0.5;
  let haloX = pointerX;
  let haloY = pointerY;
  let haloR = 14;
  let haloHovering = false;

  let getConfigFn = () => ({});
  let loopRunning = false;
  let rafId = 0;
  let lastFrameTs = 0;
  let smoothedFps = 60;
  let clearedBgForNone = false;
  let clearedForZen = false;

  // Pre-allocated starfield
  const stars = [];

  function initStars(w, h) {
    stars.length = 0;
    const width = Math.max(1, w);
    const height = Math.max(1, h);
    for (let i = 0; i < STAR_COUNT; i++) {
      const depth = 0.25 + Math.random() * 0.75;
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.7 + depth * 1.15,
        depth,
        alpha: 0.14 + depth * 0.36,
        vy: -(0.08 + depth * 0.22),
        vx: (0.04 + depth * 0.1) * (i % 2 === 0 ? 1 : -0.4)
      });
    }
  }

  // Pre-allocated object pools for zero GC jank during clicks & frames
  const ripplePool = Array.from({ length: RIPPLE_POOL_SIZE }, () => ({
    active: false,
    x: 0,
    y: 0,
    start: 0,
    duration: 360
  }));
  let rippleCursor = 0;

  const sparkPool = Array.from({ length: SPARK_POOL_SIZE }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    life: 0
  }));
  let sparkCursor = 0;

  function getSafeConfig(explicitCfg) {
    if (explicitCfg && typeof explicitCfg === "object") return explicitCfg;
    try {
      return getConfigFn() || {};
    } catch {
      return {};
    }
  }

  // =========================================================================
  // DOM Layer Creation & Media Toggle
  // =========================================================================
  function createBackgroundLayers() {
    let container = document.getElementById("oc-skin-bg-root");
    if (!container) {
      container = document.createElement("div");
      container.id = "oc-skin-bg-root";
      container.innerHTML = [
        '<canvas id="oc-skin-bg-canvas"></canvas>',
        '<img id="oc-skin-bg-img" alt="" />',
        '<video id="oc-skin-bg-video" muted loop playsinline autoplay></video>',
        '<div id="oc-skin-bg-dim"></div>',
        '<div id="oc-skin-bg-vignette"></div>',
        '<div id="oc-skin-spotlight"></div>'
      ].join("");
      document.body.prepend(container);
    }

    bgCanvas = container.querySelector("#oc-skin-bg-canvas");
    bgCtx = bgCanvas ? bgCanvas.getContext("2d", { alpha: true }) : null;
    bgImg = container.querySelector("#oc-skin-bg-img");
    bgVideo = container.querySelector("#oc-skin-bg-video");

    resize();
    if (stars.length === 0) initStars(bgWidth, bgHeight);

    return { container, bgCanvas, bgImg, bgVideo };
  }

  function resolveBgPosition(pos) {
    if (pos === "top") return "center top";
    if (pos === "bottom") return "center bottom";
    return "center center";
  }

  function updateMediaVisibility(url, mimeType, cfg) {
    if (!bgImg || !bgVideo || !bgCanvas) return;
    const c = getSafeConfig(cfg);
    const isCustom = c.bgMode === "custom" && Boolean(url);
    const isVideo = isCustom && String(mimeType || "").startsWith("video/");
    const fit = c.bgFit === "contain" ? "contain" : "cover";
    const position = resolveBgPosition(c.bgPosition);

    bgImg.style.objectFit = fit;
    bgImg.style.objectPosition = position;
    bgVideo.style.objectFit = fit;
    bgVideo.style.objectPosition = position;

    bgCanvas.style.display = isCustom ? "none" : "block";

    if (isCustom && isVideo) {
      bgImg.style.display = "none";
      if (bgVideo.src !== url) bgVideo.src = url;
      bgVideo.style.display = "block";
      bgVideo.play().catch(() => {});
    } else if (isCustom) {
      bgVideo.pause();
      bgVideo.style.display = "none";
      if (bgImg.src !== url) bgImg.src = url;
      bgImg.style.display = "block";
    } else {
      bgVideo.pause();
      bgVideo.style.display = "none";
      bgImg.style.display = "none";
    }
  }

  function createFxCanvas() {
    fxCanvas = document.getElementById("oc-skin-fx-canvas");
    if (!fxCanvas) {
      fxCanvas = document.createElement("canvas");
      fxCanvas.id = "oc-skin-fx-canvas";
      document.body.appendChild(fxCanvas);
    }
    fxCtx = fxCanvas.getContext("2d", { alpha: true });
    resize();
    return fxCanvas;
  }

  function resize() {
    bgWidth = window.innerWidth || 1280;
    bgHeight = window.innerHeight || 720;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (bgCanvas && bgCtx) {
      bgCanvas.width = Math.floor(bgWidth * dpr);
      bgCanvas.height = Math.floor(bgHeight * dpr);
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    if (fxCanvas && fxCtx) {
      fxCanvas.width = Math.floor(bgWidth * dpr);
      fxCanvas.height = Math.floor(bgHeight * dpr);
      fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    if (stars.length === 0 && bgWidth > 0 && bgHeight > 0) {
      initStars(bgWidth, bgHeight);
    }
    clearedBgForNone = false;
  }

  // =========================================================================
  // Pointer & Click Burst (Zero-GC Pooled)
  // =========================================================================
  function setPointer(x, y, hovering) {
    if (typeof x === "number" && Number.isFinite(x)) pointerX = x;
    if (typeof y === "number" && Number.isFinite(y)) pointerY = y;
    if (typeof hovering === "boolean") haloHovering = hovering;
  }

  function spawnClickBurst(x, y, cfg) {
    const c = getSafeConfig(cfg);
    if (c.zenMode || !c.clickBurst || c.reduceMotion) return;

    const rp = ripplePool[rippleCursor];
    rippleCursor = (rippleCursor + 1) % RIPPLE_POOL_SIZE;
    rp.active = true;
    rp.x = x;
    rp.y = y;
    rp.start = performance.now();
    rp.duration = 360;

    for (let i = 0; i < 5; i++) {
      const sp = sparkPool[sparkCursor];
      sparkCursor = (sparkCursor + 1) % SPARK_POOL_SIZE;
      const angle = (TWO_PI * i) / 5 + (Math.random() - 0.5) * 0.45;
      const speed = 1.15 + Math.random() * 1.45;
      sp.active = true;
      sp.x = x;
      sp.y = y;
      sp.vx = Math.cos(angle) * speed;
      sp.vy = Math.sin(angle) * speed;
      sp.life = 1;
    }
  }

  // =========================================================================
  // Live Backgrounds
  // =========================================================================

  // 1. Spatial-culled magnetic dot field:
  //    Batches non-reactive dots in 1 draw call; only runs Math.hypot inside cursor bbox.
  function drawDotField(cfg) {
    const ctx = bgCtx;
    const w = bgWidth;
    const h = bgHeight;
    ctx.clearRect(0, 0, w, h);

    const gap = 28;
    const halfGap = gap * 0.5;
    const radius = 152;
    const radiusSq = radius * radius;
    const spotlightOn = Boolean(cfg.cursorSpotlight);
    const minX = pointerX - radius;
    const maxX = pointerX + radius;
    const minY = pointerY - radius;
    const maxY = pointerY + radius;

    // Pass 1: all static/outside-radius dots in a single batched path
    ctx.fillStyle = "rgba(255, 255, 255, 0.065)";
    ctx.beginPath();
    for (let y = halfGap; y < h; y += gap) {
      const inY = spotlightOn && y >= minY && y <= maxY;
      for (let x = halfGap; x < w; x += gap) {
        if (inY && x >= minX && x <= maxX) {
          const dx = x - pointerX;
          const dy = y - pointerY;
          if (dx * dx + dy * dy < radiusSq) continue;
        }
        ctx.moveTo(x + 1, y);
        ctx.arc(x, y, 1, 0, TWO_PI);
      }
    }
    ctx.fill();

    // Pass 2: spatially culled cursor bounding box only
    if (!spotlightOn) return;

    const rgb = hexToRgb(cfg.accent);
    const startCol = Math.max(0, Math.floor((minX - halfGap) / gap));
    const endCol = Math.min(Math.floor((w - halfGap) / gap), Math.ceil((maxX - halfGap) / gap));
    const startRow = Math.max(0, Math.floor((minY - halfGap) / gap));
    const endRow = Math.min(Math.floor((h - halfGap) / gap), Math.ceil((maxY - halfGap) / gap));

    for (let row = startRow; row <= endRow; row++) {
      const y = halfGap + row * gap;
      const dy = y - pointerY;
      const dySq = dy * dy;
      for (let col = startCol; col <= endCol; col++) {
        const x = halfGap + col * gap;
        const dx = x - pointerX;
        const distSq = dx * dx + dySq;
        if (distSq >= radiusSq) continue;

        const dist = Math.hypot(dx, dy);
        let drawX = x;
        let drawY = y;
        let dotR = 1;
        let alpha = 0.12;
        if (dist > 0.01) {
          const pull = 1 - dist / radius;
          const ease = pull * pull;
          drawX += (dx / dist) * ease * 9;
          drawY += (dy / dist) * ease * 9;
          dotR = 1 + ease * 1.15;
          alpha = 0.12 + ease * 0.54;
        } else {
          dotR = 2.15;
          alpha = 0.66;
        }

        ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(drawX, drawY, dotR, 0, TWO_PI);
        ctx.fill();
      }
    }
  }

  // 2. Multi-depth gentle starfield with mouse parallax
  function drawStarfield(cfg, dtNorm) {
    const ctx = bgCtx;
    const w = bgWidth;
    const h = bgHeight;
    ctx.clearRect(0, 0, w, h);

    const rgb = hexToRgb(cfg.accent);
    const pxOff = (pointerX / Math.max(1, w) - 0.5) * 18;
    const pyOff = (pointerY / Math.max(1, h) - 0.5) * 14;
    const animate = !cfg.reduceMotion;

    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      if (animate) {
        s.x += s.vx * dtNorm;
        s.y += s.vy * dtNorm;
        if (s.y < -4) s.y = h + 4;
        if (s.x < -4) s.x = w + 4;
        if (s.x > w + 4) s.x = -4;
      }

      const sx = s.x - pxOff * s.depth;
      const sy = s.y - pyOff * s.depth;
      ctx.fillStyle = i % 5 === 0
        ? `rgba(${rgb}, ${(s.alpha * 0.9).toFixed(3)})`
        : `rgba(244, 244, 245, ${(s.alpha * 0.72).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, TWO_PI);
      ctx.fill();
    }
  }

  // 3. Calm low-saturation ambient light washes
  function drawMeshGlow(cfg, t) {
    const ctx = bgCtx;
    const w = bgWidth;
    const h = bgHeight;
    ctx.clearRect(0, 0, w, h);

    const rgb = hexToRgb(cfg.accent);
    const rgb2 = hexToRgb(cfg.accentSecondary || cfg.accent);
    const rgb3 = hexToRgb(cfg.planAccent || cfg.accent);
    const phase = cfg.reduceMotion ? 0 : t;

    const washes = [
      {
        x: w * (0.28 + Math.sin(phase * 0.00018) * 0.12),
        y: h * (0.26 + Math.cos(phase * 0.00015) * 0.08),
        r: Math.max(w, h) * 0.44,
        c: rgb,
        a: 0.13
      },
      {
        x: w * (0.74 + Math.cos(phase * 0.00016) * 0.1),
        y: h * (0.68 + Math.sin(phase * 0.0002) * 0.09),
        r: Math.max(w, h) * 0.48,
        c: rgb2,
        a: 0.09
      },
      {
        x: w * (0.52 + Math.sin(phase * 0.00012 + 1.8) * 0.14),
        y: h * (0.52 + Math.cos(phase * 0.00014) * 0.1),
        r: Math.max(w, h) * 0.36,
        c: rgb3,
        a: 0.075
      }
    ];

    for (let i = 0; i < washes.length; i++) {
      const b = washes[i];
      const g = ctx.createRadialGradient(b.x, b.y, 12, b.x, b.y, b.r);
      g.addColorStop(0, `rgba(${b.c}, ${b.a})`);
      g.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  }

  // 4. Crisp thin architectural perspective grid
  function drawTopoGrid(cfg, t) {
    const ctx = bgCtx;
    const w = bgWidth;
    const h = bgHeight;
    ctx.clearRect(0, 0, w, h);

    const rgb = hexToRgb(cfg.accent);
    const horizon = h * 0.5;
    const parallaxX = (pointerX / Math.max(1, w) - 0.5) * 28;
    const speed = cfg.reduceMotion ? 0 : (t * 0.00018) % 1;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, horizon, w, h - horizon);
    ctx.clip();

    const rows = 13;
    ctx.lineWidth = 1;
    for (let i = 0; i <= rows; i++) {
      const p = (i + speed) / rows;
      const y = horizon + Math.pow(p, 2.25) * (h - horizon);
      ctx.strokeStyle = `rgba(${rgb}, ${(0.04 + p * 0.12).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const cols = 14;
    const vanishX = w * 0.5 - parallaxX;
    ctx.strokeStyle = `rgba(${rgb}, 0.08)`;
    ctx.beginPath();
    for (let i = -cols; i <= cols; i++) {
      const spread = i * (w * 0.13);
      ctx.moveTo(vanishX, horizon);
      ctx.lineTo(vanishX + spread * 3.1, h);
    }
    ctx.stroke();
    ctx.restore();

    const hg = ctx.createLinearGradient(0, horizon, w, horizon);
    hg.addColorStop(0, "rgba(0,0,0,0)");
    hg.addColorStop(0.5, `rgba(${rgb}, 0.24)`);
    hg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.strokeStyle = hg;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, horizon);
    ctx.lineTo(w, horizon);
    ctx.stroke();
  }

  // 5. NEW: Fluid Waves — 4 serene overlapping translucent sine-ribbon waves
  const WAVE_SPECS = [
    { yFrac: 0.42, amp: 24, freq: 0.0021, speed: 0.00034, phase: 0.0, fillA: 0.055, strokeA: 0.16, colorKey: "accent", parallax: 8 },
    { yFrac: 0.54, amp: 30, freq: 0.0017, speed: -0.00027, phase: 1.7, fillA: 0.065, strokeA: 0.18, colorKey: "accentSecondary", parallax: 13 },
    { yFrac: 0.66, amp: 22, freq: 0.0025, speed: 0.00022, phase: 3.1, fillA: 0.075, strokeA: 0.2, colorKey: "accent", parallax: 18 },
    { yFrac: 0.77, amp: 18, freq: 0.0019, speed: -0.00031, phase: 4.5, fillA: 0.05, strokeA: 0.13, colorKey: "planAccent", parallax: 22 }
  ];

  function drawFluidWaves(cfg, t) {
    const ctx = bgCtx;
    const w = bgWidth;
    const h = bgHeight;
    ctx.clearRect(0, 0, w, h);

    const rgbPrimary = hexToRgb(cfg.accent);
    const rgbSecondary = hexToRgb(cfg.accentSecondary || cfg.accent);
    const rgbPlan = hexToRgb(cfg.planAccent || cfg.accent);
    const phaseTime = cfg.reduceMotion ? 1200 : t;
    const pyNorm = pointerY / Math.max(1, h) - 0.5;
    const pxNorm = pointerX / Math.max(1, w) - 0.5;
    const step = Math.max(18, Math.round(w / 56));

    for (let i = 0; i < WAVE_SPECS.length; i++) {
      const wave = WAVE_SPECS[i];
      const rgb = wave.colorKey === "accentSecondary"
        ? rgbSecondary
        : wave.colorKey === "planAccent"
          ? rgbPlan
          : rgbPrimary;

      const baseY = h * wave.yFrac + pyNorm * wave.parallax;
      const shift = phaseTime * wave.speed + wave.phase + pxNorm * 0.45;
      const ribbonDepth = Math.max(140, h * 0.28);

      ctx.beginPath();
      for (let x = 0; x <= w + step; x += step) {
        const y = baseY
          + Math.sin(x * wave.freq + shift) * wave.amp
          + Math.sin(x * wave.freq * 0.52 - shift * 0.7 + i) * (wave.amp * 0.42);
        if (x === 0) ctx.moveTo(0, y);
        else ctx.lineTo(x, y);
      }

      // Subtle translucent crest hairline
      ctx.strokeStyle = `rgba(${rgb}, ${wave.strokeA})`;
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Soft translucent vertical ribbon wash underneath the crest
      ctx.lineTo(w + step, baseY + ribbonDepth);
      ctx.lineTo(0, baseY + ribbonDepth);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, baseY - wave.amp, 0, baseY + ribbonDepth);
      grad.addColorStop(0, `rgba(${rgb}, ${wave.fillA})`);
      grad.addColorStop(0.55, `rgba(${rgb}, ${(wave.fillA * 0.35).toFixed(4)})`);
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;
      ctx.fill();
    }
  }

  // =========================================================================
  // Interactive FX Canvas (Click Ripple + Pooled Micro-Sparks + Spring Halo)
  // =========================================================================
  function drawFxLayer(cfg, now, dtNorm) {
    if (!fxCtx) return;
    fxCtx.clearRect(0, 0, bgWidth, bgHeight);
    if (cfg.zenMode) return;

    const rgb = hexToRgb(cfg.accent);
    const lerpFactor = 1 - Math.pow(1 - 0.22, dtNorm);

    // Spring-lerped cursor halo
    if (cfg.cursorHalo && !cfg.reduceMotion) {
      haloX += (pointerX - haloX) * lerpFactor;
      haloY += (pointerY - haloY) * lerpFactor;
      const targetR = haloHovering ? 24 : 14;
      haloR += (targetR - haloR) * lerpFactor;

      fxCtx.strokeStyle = haloHovering
        ? `rgba(${rgb}, 0.48)`
        : "rgba(244, 244, 245, 0.24)";
      fxCtx.lineWidth = haloHovering ? 1.4 : 1;
      fxCtx.beginPath();
      fxCtx.arc(haloX, haloY, haloR, 0, TWO_PI);
      fxCtx.stroke();
    }

    // Crisp ease-out expanding ripples
    fxCtx.lineWidth = 1.25;
    for (let i = 0; i < RIPPLE_POOL_SIZE; i++) {
      const rp = ripplePool[i];
      if (!rp.active) continue;
      const p = (now - rp.start) / rp.duration;
      if (p >= 1) {
        rp.active = false;
        continue;
      }
      const eased = 1 - Math.pow(1 - p, 3);
      const r = 6 + eased * 36;
      const alpha = (1 - p) * 0.55;
      fxCtx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
      fxCtx.beginPath();
      fxCtx.arc(rp.x, rp.y, r, 0, TWO_PI);
      fxCtx.stroke();
    }

    // Delicate micro-sparks
    const drag = Math.pow(0.91, dtNorm);
    const decay = 0.055 * dtNorm;
    for (let i = 0; i < SPARK_POOL_SIZE; i++) {
      const sp = sparkPool[i];
      if (!sp.active) continue;
      sp.x += sp.vx * dtNorm;
      sp.y += sp.vy * dtNorm;
      sp.vx *= drag;
      sp.vy *= drag;
      sp.life -= decay;
      if (sp.life <= 0) {
        sp.active = false;
        continue;
      }
      fxCtx.fillStyle = `rgba(${rgb}, ${(sp.life * 0.72).toFixed(3)})`;
      fxCtx.beginPath();
      fxCtx.arc(sp.x, sp.y, 1.35, 0, TWO_PI);
      fxCtx.fill();
    }
  }

  // =========================================================================
  // 60fps Loop with Visibility Pause & Live Smoothed FPS
  // =========================================================================
  function tick(now) {
    rafId = 0;
    if (!loopRunning || document.hidden) return;

    const dt = lastFrameTs > 0 ? clamp(now - lastFrameTs, 1, 100) : 16.667;
    lastFrameTs = now;
    const instantFps = 1000 / dt;
    smoothedFps = smoothedFps * 0.9 + instantFps * 0.1;
    const dtNorm = clamp(dt / 16.667, 0.25, 2.5);

    const cfg = getSafeConfig();

    if (cfg.zenMode) {
      if (!clearedForZen) {
        if (bgCtx) bgCtx.clearRect(0, 0, bgWidth, bgHeight);
        if (fxCtx) fxCtx.clearRect(0, 0, bgWidth, bgHeight);
        clearedForZen = true;
      }
    } else {
      clearedForZen = false;
      if (bgCtx) {
        const mode = cfg.bgMode;
        if (mode === "dot-field") {
          clearedBgForNone = false;
          drawDotField(cfg);
        } else if (mode === "starfield") {
          clearedBgForNone = false;
          drawStarfield(cfg, dtNorm);
        } else if (mode === "mesh-glow") {
          clearedBgForNone = false;
          drawMeshGlow(cfg, now);
        } else if (mode === "topo-grid") {
          clearedBgForNone = false;
          drawTopoGrid(cfg, now);
        } else if (mode === "fluid-waves") {
          clearedBgForNone = false;
          drawFluidWaves(cfg, now);
        } else if (mode === "none" && !clearedBgForNone) {
          bgCtx.clearRect(0, 0, bgWidth, bgHeight);
          clearedBgForNone = true;
        }
      }
      drawFxLayer(cfg, now, dtNorm);
    }

    rafId = requestAnimationFrame(tick);
  }

  function handleVisibilityChange() {
    if (!loopRunning) return;
    if (document.hidden) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      lastFrameTs = 0;
    } else if (!rafId) {
      lastFrameTs = 0;
      rafId = requestAnimationFrame(tick);
    }
  }

  let visibilityBound = false;

  function startLoop(getConfig) {
    if (typeof getConfig === "function") getConfigFn = getConfig;
    if (!visibilityBound) {
      visibilityBound = true;
      document.addEventListener("visibilitychange", handleVisibilityChange);
    }
    if (loopRunning) return;
    loopRunning = true;
    lastFrameTs = 0;
    if (!document.hidden) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function getFps() {
    return Math.round(clamp(smoothedFps, 0, 240));
  }

  // =========================================================================
  // Refined Dampened Web Audio SFX Synth (6 Procedural Click Styles, Never Throws)
  // =========================================================================
  let sfxCtx = null;
  let sfxNoiseBuf = null;

  function ensureSfxCtx() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      if (!sfxCtx) sfxCtx = new Ctx();
      if (sfxCtx.state === "suspended") {
        sfxCtx.resume().catch(() => {});
      }
      return sfxCtx;
    } catch {
      return null;
    }
  }

  function getSfxCtx(cfg) {
    const c = getSafeConfig(cfg);
    if (!c.sfxEnabled || c.zenMode) return null;
    return ensureSfxCtx();
  }

  function getSfxNoiseBuffer(ctx) {
    if (sfxNoiseBuf && sfxNoiseBuf.sampleRate === ctx.sampleRate) {
      return sfxNoiseBuf;
    }
    const len = Math.max(1, Math.floor((ctx.sampleRate || 44100) * 0.12));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate || 44100);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    sfxNoiseBuf = buf;
    return buf;
  }

  function playNoiseBurst(ctx, now, duration, filterType, freq, q, peak) {
    const src = ctx.createBufferSource();
    src.buffer = getSfxNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, now);
    if (q) filter.Q.setValueAtTime(q, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.01);
  }

  function playSynthClick(ctx, style, volume) {
    const now = ctx.currentTime;
    const v = clamp(Number(volume ?? 0.45), 0.05, 1);
    const mode = String(style || "soft-tactile");

    if (mode === "mechanical-thock") {
      // Warm deep PBT keycap thock: 145Hz -> 72Hz rapid drop + subtle 1.4kHz switch transient
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(72, now + 0.045);

      lp.type = "lowpass";
      lp.frequency.setValueAtTime(420, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.14 * v, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.058);

      playNoiseBurst(ctx, now, 0.016, "bandpass", 1400, 1.8, 0.048 * v);
      return;
    }

    if (mode === "crisp-clicky") {
      // Sharp clean mouse microswitch click: 2.4kHz bandpass snap + 950Hz 18ms pulse
      playNoiseBurst(ctx, now, 0.013, "bandpass", 2400, 2.2, 0.075 * v);

      const osc = ctx.createOscillator();
      const hp = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(950, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.018);

      hp.type = "highpass";
      hp.frequency.setValueAtTime(420, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.068 * v, now + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);

      osc.connect(hp);
      hp.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.028);
      return;
    }

    if (mode === "cyber-pulse") {
      // Ultra-short futuristic harmonic blip: 880Hz -> 1320Hz 32ms sine chirp
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1320, now + 0.032);

      lp.type = "lowpass";
      lp.frequency.setValueAtTime(3600, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.064 * v, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.034);

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.044);

      // Subtle harmonic shimmer
      const shimmer = ctx.createOscillator();
      const sGain = ctx.createGain();
      shimmer.type = "sine";
      shimmer.frequency.setValueAtTime(1760, now);
      sGain.gain.setValueAtTime(0.0001, now);
      sGain.gain.exponentialRampToValueAtTime(0.016 * v, now + 0.004);
      sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
      shimmer.connect(sGain);
      sGain.connect(ctx.destination);
      shimmer.start(now);
      shimmer.stop(now + 0.038);
      return;
    }

    if (mode === "glass-tap") {
      // Clear crystalline glass ping: 1850Hz + 2775Hz quiet overtone with 65ms exponential decay
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const g1 = ctx.createGain();
      const g2 = ctx.createGain();

      osc1.type = "sine";
      osc1.frequency.setValueAtTime(1850, now);
      g1.gain.setValueAtTime(0.0001, now);
      g1.gain.exponentialRampToValueAtTime(0.056 * v, now + 0.0025);
      g1.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

      osc2.type = "sine";
      osc2.frequency.setValueAtTime(2775, now);
      g2.gain.setValueAtTime(0.0001, now);
      g2.gain.exponentialRampToValueAtTime(0.022 * v, now + 0.0025);
      g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);

      osc1.connect(g1);
      g1.connect(ctx.destination);
      osc2.connect(g2);
      g2.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.075);
      osc2.stop(now + 0.058);
      return;
    }

    if (mode === "water-drop") {
      // Gentle wood/water droplet: 520Hz -> 980Hz smooth upward sine sweep, 55ms
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.052);

      lp.type = "lowpass";
      lp.frequency.setValueAtTime(1900, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.072 * v, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.065);
      return;
    }

    // Default: "soft-tactile" — muted low-passed trackpad tap + 12ms damped thump
    const tap = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const tGain = ctx.createGain();

    tap.type = "triangle";
    tap.frequency.setValueAtTime(320, now);
    tap.frequency.exponentialRampToValueAtTime(240, now + 0.026);

    lp.type = "lowpass";
    lp.frequency.setValueAtTime(920, now);

    tGain.gain.setValueAtTime(0.0001, now);
    tGain.gain.exponentialRampToValueAtTime(0.062 * v, now + 0.003);
    tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

    tap.connect(lp);
    lp.connect(tGain);
    tGain.connect(ctx.destination);
    tap.start(now);
    tap.stop(now + 0.038);

    const thump = ctx.createOscillator();
    const bGain = ctx.createGain();
    thump.type = "sine";
    thump.frequency.setValueAtTime(155, now);
    bGain.gain.setValueAtTime(0.0001, now);
    bGain.gain.exponentialRampToValueAtTime(0.05 * v, now + 0.002);
    bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.014);
    thump.connect(bGain);
    bGain.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.022);
  }

  function playDampTone(cfg, freq, duration, type, peak, delay = 0) {
    try {
      const ctx = getSfxCtx(cfg);
      if (!ctx) return;
      const c = getSafeConfig(cfg);
      const volScale = clamp(Number(c.clickSoundVolume ?? 0.45) / 0.45, 0.2, 2.0);
      const scaledPeak = clamp(peak * volScale, 0.001, 0.14);
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, now);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(Math.max(400, freq * 2.2), now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(scaledPeak, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Never throw on restricted audio contexts
    }
  }

  const sfx = {
    click(cfg) {
      try {
        const ctx = getSfxCtx(cfg);
        if (!ctx) return;
        const c = getSafeConfig(cfg);
        playSynthClick(ctx, c.clickSoundStyle || "soft-tactile", c.clickSoundVolume ?? 0.45);
      } catch {
        // Never throw on restricted audio contexts
      }
    },
    previewClick(style, volume) {
      try {
        const ctx = ensureSfxCtx();
        if (!ctx) return;
        playSynthClick(ctx, style || "soft-tactile", volume ?? 0.45);
      } catch {
        // Never throw on restricted audio contexts
      }
    },
    stage(step, cfg) {
      const n = Number(step) || 1;
      playDampTone(cfg, 290 + n * 75, 0.11, "sine", 0.032, 0);
    },
    unlock(cfg) {
      playDampTone(cfg, 261.63, 0.36, "sine", 0.032, 0);
      playDampTone(cfg, 329.63, 0.38, "sine", 0.028, 0.05);
      playDampTone(cfg, 392.0, 0.42, "triangle", 0.022, 0.1);
      playDampTone(cfg, 523.25, 0.48, "sine", 0.024, 0.14);
    }
  };

  // =========================================================================
  // Procedural Web Audio Ambient Focus Sound Generator
  // Supports: "off" | "rain" | "brown-noise"
  // =========================================================================
  let ambientCtx = null;
  let ambientMaster = null;
  let ambientMode = "off";
  let ambientActiveNodes = [];
  let ambientSuspendTimer = null;
  let ambientGestureBound = false;
  let ambientNoiseBuffers = null;

  function buildAmbientBuffers(ctx) {
    if (ambientNoiseBuffers) return ambientNoiseBuffers;
    const sampleRate = ctx.sampleRate || 44100;
    const length = sampleRate * 4;

    // Pink-tinted stereo noise for soft rain
    const pinkBuf = ctx.createBuffer(2, length, sampleRate);
    // Integrated Brownian noise for warm focus rumble
    const brownBuf = ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const pink = pinkBuf.getChannelData(ch);
      const brown = brownBuf.getChannelData(ch);

      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let lastOut = 0;
      let maxBrown = 0.001;

      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.963 * b1 + white * 0.2965164;
        b2 = 0.57 * b2 + white * 1.0526913;
        pink[i] = (b0 + b1 + b2 + white * 0.1848) * 0.11;

        lastOut = (lastOut + 0.02 * white) / 1.02;
        brown[i] = lastOut;
        const absVal = Math.abs(lastOut);
        if (absVal > maxBrown) maxBrown = absVal;
      }

      // Normalize brown buffer + seamless crossfade at loop seam
      const norm = 0.72 / maxBrown;
      const fadeSamples = Math.floor(sampleRate * 0.08);
      for (let i = 0; i < length; i++) {
        brown[i] *= norm;
      }
      for (let i = 0; i < fadeSamples; i++) {
        const t = i / fadeSamples;
        const tailIdx = length - fadeSamples + i;
        pink[i] = pink[i] * t + pink[tailIdx] * (1 - t);
        brown[i] = brown[i] * t + brown[tailIdx] * (1 - t);
      }
    }

    ambientNoiseBuffers = { pinkBuf, brownBuf };
    return ambientNoiseBuffers;
  }

  function teardownAmbientGraph() {
    for (let i = 0; i < ambientActiveNodes.length; i++) {
      const node = ambientActiveNodes[i];
      try {
        if (typeof node.stop === "function") node.stop();
      } catch {
        // Ignore already-stopped source
      }
      try {
        if (typeof node.disconnect === "function") node.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    }
    ambientActiveNodes.length = 0;
  }

  function buildAmbientGraph(mode) {
    teardownAmbientGraph();
    if (!ambientCtx || !ambientMaster) return;

    const { pinkBuf, brownBuf } = buildAmbientBuffers(ambientCtx);
    const now = ambientCtx.currentTime;

    if (mode === "rain") {
      // Base soft rain wash (bandpass filtered pink noise)
      const baseSrc = ambientCtx.createBufferSource();
      baseSrc.buffer = pinkBuf;
      baseSrc.loop = true;

      const bodyBand = ambientCtx.createBiquadFilter();
      bodyBand.type = "bandpass";
      bodyBand.frequency.setValueAtTime(920, now);
      bodyBand.Q.setValueAtTime(0.62, now);

      const warmthCut = ambientCtx.createBiquadFilter();
      warmthCut.type = "highpass";
      warmthCut.frequency.setValueAtTime(180, now);

      const bodyGain = ambientCtx.createGain();
      bodyGain.gain.setValueAtTime(0.85, now);

      baseSrc.connect(bodyBand);
      bodyBand.connect(warmthCut);
      warmthCut.connect(bodyGain);
      bodyGain.connect(ambientMaster);

      // Gentle droplet modulation shimmer (narrow upper bandpass + slow LFO)
      const dropSrc = ambientCtx.createBufferSource();
      dropSrc.buffer = pinkBuf;
      dropSrc.loop = true;
      dropSrc.playbackRate.setValueAtTime(1.13, now);

      const dropBand = ambientCtx.createBiquadFilter();
      dropBand.type = "bandpass";
      dropBand.frequency.setValueAtTime(2850, now);
      dropBand.Q.setValueAtTime(1.65, now);

      const dropGain = ambientCtx.createGain();
      dropGain.gain.setValueAtTime(0.16, now);

      const lfo = ambientCtx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.setValueAtTime(0.24, now);

      const lfoDepth = ambientCtx.createGain();
      lfoDepth.gain.setValueAtTime(0.08, now);

      lfo.connect(lfoDepth);
      lfoDepth.connect(dropGain.gain);

      dropSrc.connect(dropBand);
      dropBand.connect(dropGain);
      dropGain.connect(ambientMaster);

      baseSrc.start(now);
      dropSrc.start(now, 1.3);
      lfo.start(now);

      ambientActiveNodes.push(baseSrc, bodyBand, warmthCut, bodyGain, dropSrc, dropBand, dropGain, lfo, lfoDepth);
    } else if (mode === "brown-noise") {
      const src = ambientCtx.createBufferSource();
      src.buffer = brownBuf;
      src.loop = true;

      const dcFilter = ambientCtx.createBiquadFilter();
      dcFilter.type = "highpass";
      dcFilter.frequency.setValueAtTime(34, now);

      const lpFilter = ambientCtx.createBiquadFilter();
      lpFilter.type = "lowpass";
      lpFilter.frequency.setValueAtTime(310, now);
      lpFilter.Q.setValueAtTime(0.7, now);

      const voiceGain = ambientCtx.createGain();
      voiceGain.gain.setValueAtTime(0.92, now);

      src.connect(dcFilter);
      dcFilter.connect(lpFilter);
      lpFilter.connect(voiceGain);
      voiceGain.connect(ambientMaster);

      src.start(now);
      ambientActiveNodes.push(src, dcFilter, lpFilter, voiceGain);
    }
  }

  function bindAmbientUnlockGesture() {
    if (ambientGestureBound) return;
    ambientGestureBound = true;
    const resumeOnGesture = () => {
      if (ambientCtx && ambientMode !== "off" && ambientCtx.state === "suspended") {
        ambientCtx.resume().catch(() => {});
      }
      if (!ambientCtx || ambientCtx.state === "running") {
        ambientGestureBound = false;
        window.removeEventListener("pointerdown", resumeOnGesture, true);
        window.removeEventListener("keydown", resumeOnGesture, true);
      }
    };
    window.addEventListener("pointerdown", resumeOnGesture, true);
    window.addEventListener("keydown", resumeOnGesture, true);
  }

  const ambient = {
    update(cfg) {
      try {
        const c = getSafeConfig(cfg);
        const requested = c.zenMode ? "off" : (c.ambientSound || "off");
        const mode = requested === "rain" || requested === "brown-noise" ? requested : "off";
        const vol = clamp(Number(c.ambientVolume ?? 0.25), 0, 1);

        if (ambientSuspendTimer) {
          clearTimeout(ambientSuspendTimer);
          ambientSuspendTimer = null;
        }

        if (mode === "off" || vol <= 0.001) {
          ambientMode = "off";
          if (!ambientCtx || !ambientMaster) return;
          const now = ambientCtx.currentTime;
          ambientMaster.gain.setTargetAtTime(0.0001, now, 0.12);
          ambientSuspendTimer = setTimeout(() => {
            ambientSuspendTimer = null;
            if (ambientMode === "off" && ambientCtx) {
              teardownAmbientGraph();
              if (ambientCtx.state === "running") {
                ambientCtx.suspend().catch(() => {});
              }
            }
          }, 420);
          return;
        }

        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;

        if (!ambientCtx) {
          ambientCtx = new Ctx();
          ambientMaster = ambientCtx.createGain();
          ambientMaster.gain.setValueAtTime(0.0001, ambientCtx.currentTime);
          ambientMaster.connect(ambientCtx.destination);
        }

        if (ambientCtx.state === "suspended") {
          ambientCtx.resume().catch(() => {});
          bindAmbientUnlockGesture();
        }

        if (ambientMode !== mode || ambientActiveNodes.length === 0) {
          ambientMode = mode;
          buildAmbientGraph(mode);
        }

        // Gentle perceptual curve so slider feels refined across 0..1
        const scaledGain = Math.pow(vol, 1.45) * 0.42;
        ambientMaster.gain.setTargetAtTime(Math.max(0.0001, scaledGain), ambientCtx.currentTime, 0.16);
      } catch {
        // Never throw on audio subsystem issues
      }
    }
  };

  window.__OC_SKIN_FX__ = {
    createBackgroundLayers,
    updateMediaVisibility,
    createFxCanvas,
    setPointer,
    spawnClickBurst,
    resize,
    startLoop,
    getFps,
    sfx,
    ambient
  };
})();
