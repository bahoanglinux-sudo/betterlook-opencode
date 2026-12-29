#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { detectOpenCodeInstall } = require("./patcher/locator");
const {
  readFileFromAsar,
  patchAsarFiles,
  getBackupPath
} = require("./patcher/asar");
const { getSystemTelemetry } = require("./patcher/telemetry");
const { SKIN_VERSION } = require("./config/presets");
const { version: PKG_VERSION } = require("../package.json");

const CLI_VERSION = PKG_VERSION || SKIN_VERSION;
const ELECTRON_FUSE_SENTINEL = Buffer.from("dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX", "ascii");
const FUSE_SCAN_CHUNK_BYTES = 4 * 1024 * 1024;
const ASAR_INTEGRITY_FUSE_INDEX = 4;
const ONLY_LOAD_ASAR_FUSE_INDEX = 5;

const MARKER_START = "<!-- OC-SKIN-START -->";
const MARKER_END = "<!-- OC-SKIN-END -->";
const TELEMETRY_MARKER_START = "/* OC-SKIN-TELEMETRY-START */";
const TELEMETRY_MARKER_END = "/* OC-SKIN-TELEMETRY-END */";

const INDEX_ASAR_PATH = "out/renderer/index.html";
const MAIN_INDEX_ASAR_PATH = "out/main/index.js";
const MAIN_TELEMETRY_ASAR_PATH = "out/main/oc-skin-telemetry.js";
const TELEMETRY_SRC_PATH = path.join(__dirname, "patcher", "telemetry.js");

const RUNTIME_ASSETS = [
  { file: "skin.css", asarPath: "out/renderer/oc-skin/skin.css" },
  { file: "icons.js", asarPath: "out/renderer/oc-skin/icons.js" },
  { file: "fx.js", asarPath: "out/renderer/oc-skin/fx.js" },
  { file: "boot.js", asarPath: "out/renderer/oc-skin/boot.js" },
  { file: "widgets.js", asarPath: "out/renderer/oc-skin/widgets.js" },
  { file: "runtime.js", asarPath: "out/renderer/oc-skin/runtime.js" }
];

const RUNTIME_DIR = path.join(__dirname, "runtime");

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildInjectionSnippet(version = CLI_VERSION) {
  return [
    MARKER_START,
    `    <link id="oc-skin-css" rel="stylesheet" href="./oc-skin/skin.css?v=${version}" />`,
    `    <script id="oc-skin-icons" defer src="./oc-skin/icons.js?v=${version}"></script>`,
    `    <script id="oc-skin-fx" defer src="./oc-skin/fx.js?v=${version}"></script>`,
    `    <script id="oc-skin-boot" defer src="./oc-skin/boot.js?v=${version}"></script>`,
    `    <script id="oc-skin-widgets" defer src="./oc-skin/widgets.js?v=${version}"></script>`,
    `    <script id="oc-skin-js" defer src="./oc-skin/runtime.js?v=${version}"></script>`,
    `    ${MARKER_END}`
  ].join("\n");
}

function stripExistingInjection(html) {
  const re = new RegExp(`\\s*${escapeRegExp(MARKER_START)}[\\s\\S]*?${escapeRegExp(MARKER_END)}`, "g");
  return html.replace(re, "");
}

function injectIntoIndexHtml(html, version = CLI_VERSION) {
  const clean = stripExistingInjection(html);
  const snippet = buildInjectionSnippet(version);
  if (clean.includes("</head>")) {
    return clean.replace("</head>", `    ${snippet}\n  </head>`);
  }
  return `${clean}\n${snippet}\n`;
}

function buildTelemetryRouteSnippet() {
  return [
    `    ${TELEMETRY_MARKER_START}`,
    `    if (url.pathname === "/__oc_skin__/telemetry" || url.pathname.endsWith("/__oc_skin__/telemetry")) {`,
    `      try {`,
    `        if (!globalThis.__ocSkinTelemetryMod) {`,
    `          globalThis.__ocSkinTelemetryMod = await import("./oc-skin-telemetry.js");`,
    `        }`,
    `        const fn = globalThis.__ocSkinTelemetryMod.getSystemTelemetry || globalThis.__ocSkinTelemetryMod.default?.getSystemTelemetry;`,
    `        const data = fn ? await fn() : { ok: false };`,
    `        return new Response(JSON.stringify(data), {`,
    `          status: 200,`,
    `          headers: {`,
    `            "content-type": "application/json; charset=utf-8",`,
    `            "cache-control": "no-store"`,
    `          }`,
    `        });`,
    `      } catch (error) {`,
    `        return new Response(JSON.stringify({ ok: false, error: String(error?.message || error) }), {`,
    `          status: 500,`,
    `          headers: {`,
    `            "content-type": "application/json; charset=utf-8",`,
    `            "cache-control": "no-store"`,
    `          }`,
    `        });`,
    `      }`,
    `    }`,
    `    ${TELEMETRY_MARKER_END}`
  ].join("\n");
}

function stripExistingTelemetryInjection(mainJs) {
  const re = new RegExp(
    `\\r?\\n?[ \\t]*${escapeRegExp(TELEMETRY_MARKER_START)}[\\s\\S]*?${escapeRegExp(TELEMETRY_MARKER_END)}`,
    "g"
  );
  return mainJs.replace(re, "");
}

function findMatchingBraceEnd(code, openBraceIdx) {
  if (openBraceIdx < 0 || code[openBraceIdx] !== "{") return -1;
  let depth = 0;
  let quote = null;
  let inLineComment = false;
  let inBlockComment = false;

  for (let i = openBraceIdx; i < code.length; i++) {
    const ch = code[i];
    const next = code[i + 1];

    if (inLineComment) {
      if (ch === "\n") inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      if (ch === "*" && next === "/") {
        inBlockComment = false;
        i++;
      }
      continue;
    }
    if (quote) {
      if (ch === "\\") {
        i++;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }

    if (ch === "/" && next === "/") {
      inLineComment = true;
      i++;
      continue;
    }
    if (ch === "/" && next === "*") {
      inBlockComment = true;
      i++;
      continue;
    }
    if (ch === "'" || ch === "\"" || ch === "`") {
      quote = ch;
      continue;
    }
    if (ch === "{") {
      depth++;
    } else if (ch === "}") {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function injectTelemetryIntoMainJs(mainJs) {
  const clean = stripExistingTelemetryInjection(mainJs);
  const protoRe = /protocol\.handle\(\s*rendererProtocol\s*,\s*async\s*\(\s*request\s*\)\s*=>\s*\{/;
  const protoMatch = protoRe.exec(clean);
  if (!protoMatch) {
    throw new Error("Could not locate renderer protocol handler in out/main/index.js");
  }

  const hostRe = /if\s*\(\s*url\.host\s*!==\s*rendererHost\s*\)\s*\{/g;
  hostRe.lastIndex = protoMatch.index + protoMatch[0].length;
  const hostMatch = hostRe.exec(clean);
  if (!hostMatch) {
    throw new Error("Could not locate rendererHost guard inside protocol.handle in out/main/index.js");
  }

  const openBraceIdx = hostMatch.index + hostMatch[0].length - 1;
  const closeBraceIdx = findMatchingBraceEnd(clean, openBraceIdx);
  if (closeBraceIdx === -1) {
    throw new Error("Could not find closing brace for rendererHost guard in out/main/index.js");
  }

  const snippet = buildTelemetryRouteSnippet();
  return `${clean.slice(0, closeBraceIdx + 1)}\n${snippet}${clean.slice(closeBraceIdx + 1)}`;
}

function isAsarPackageEsm(asarPath) {
  const pkgBuf = readFileFromAsar(asarPath, "package.json");
  if (!pkgBuf) return true;
  try {
    const pkg = JSON.parse(pkgBuf.toString("utf8"));
    return pkg.type === "module";
  } catch {
    return true;
  }
}

function buildMainTelemetryBundle(sourceCode, isEsm) {
  if (!isEsm) {
    return sourceCode;
  }
  return [
    'import __ocTelemetryMod from "node:module";',
    "const require = __ocTelemetryMod.createRequire(import.meta.url);",
    "const module = { exports: {} };",
    "const exports = module.exports;",
    "(function () {",
    sourceCode,
    "})();",
    "export const getSystemTelemetry = module.exports.getSystemTelemetry;",
    "export default module.exports;",
    ""
  ].join("\n");
}

function isPatched(asarPath) {
  const buf = readFileFromAsar(asarPath, INDEX_ASAR_PATH);
  if (!buf) return false;
  return buf.toString("utf8").includes(MARKER_START);
}

function isTelemetryPatched(asarPath) {
  const buf = readFileFromAsar(asarPath, MAIN_INDEX_ASAR_PATH);
  if (!buf) return false;
  return buf.toString("utf8").includes(TELEMETRY_MARKER_START);
}

function inspectElectronFuses(exePath) {
  if (!exePath || !fs.existsSync(exePath)) {
    return { found: false, reason: "Executable not found" };
  }

  let fd;
  try {
    fd = fs.openSync(exePath, "r");
    const stat = fs.fstatSync(fd);
    const totalSize = stat.size;
    const overlap = ELECTRON_FUSE_SENTINEL.length + 32;
    const readBuf = Buffer.allocUnsafe(FUSE_SCAN_CHUNK_BYTES);
    let tail = Buffer.alloc(0);
    let filePos = 0;

    while (filePos < totalSize) {
      const toRead = Math.min(FUSE_SCAN_CHUNK_BYTES, totalSize - filePos);
      const bytesRead = fs.readSync(fd, readBuf, 0, toRead, filePos);
      if (bytesRead <= 0) break;

      const chunk = readBuf.subarray(0, bytesRead);
      const windowBuf = tail.length > 0 ? Buffer.concat([tail, chunk]) : chunk;
      const windowOffset = filePos - tail.length;
      const hitIdx = windowBuf.indexOf(ELECTRON_FUSE_SENTINEL);

      if (hitIdx !== -1) {
        const metaOffset = windowOffset + hitIdx + ELECTRON_FUSE_SENTINEL.length;
        const metaBuf = Buffer.alloc(64);
        const metaRead = fs.readSync(fd, metaBuf, 0, metaBuf.length, metaOffset);
        if (metaRead < 2) {
          return { found: false, reason: "Truncated fuse metadata" };
        }
        const fuseVersion = metaBuf[0];
        const fuseCount = metaBuf[1];
        if (fuseVersion !== 1 || fuseCount === 0 || metaRead < 2 + fuseCount) {
          return { found: false, reason: `Unsupported fuse layout (v${fuseVersion}, count=${fuseCount})` };
        }
        const rawStates = metaBuf.subarray(2, 2 + fuseCount).toString("ascii");
        const decodeFlag = (ch) => (ch === "1" ? true : ch === "0" ? false : null);
        return {
          found: true,
          fuseVersion,
          fuseCount,
          asarIntegrityEnabled: decodeFlag(rawStates[ASAR_INTEGRITY_FUSE_INDEX]),
          onlyLoadAppFromAsar: decodeFlag(rawStates[ONLY_LOAD_ASAR_FUSE_INDEX]),
          rawStates
        };
      }

      tail = windowBuf.length > overlap
        ? Buffer.from(windowBuf.subarray(windowBuf.length - overlap))
        : Buffer.from(windowBuf);
      filePos += bytesRead;
    }

    return { found: false, reason: "Electron fuse sentinel not found" };
  } catch (err) {
    return { found: false, reason: err && err.message ? err.message : String(err) };
  } finally {
    if (fd !== undefined) {
      try { fs.closeSync(fd); } catch { /* ignore */ }
    }
  }
}

function parseArgs(argv) {
  const args = { command: "status", customPath: null, help: false };
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === "--help" || token === "-h") {
      args.help = true;
    } else if (token === "--path" || token === "-p") {
      args.customPath = argv[++i] || null;
    } else if (token === "--revert") {
      args.command = "revert";
    } else if (!token.startsWith("-")) {
      positional.push(token);
    }
  }
  if (positional[0]) args.command = positional[0].toLowerCase();
  return args;
}

function printHelp() {
  console.log(`
betterlook-opencode v${CLI_VERSION}

Usage:
  betterlook-opencode <command> [--path <OpenCodeDir|app.asar>]

Commands:
  status   Check OpenCode Desktop install and current BetterLook patch status
  apply    Backup app.asar and inject BetterLook skin + PC telemetry bridge
  revert   Restore pristine original OpenCode app.asar from backup
  doctor   Run environment, Electron fuse, backup, and live telemetry diagnostics
  launch   Auto-repatch if OpenCode updated, then launch OpenCode Desktop
  demo     Start local interactive preview server (http://127.0.0.1:4173/demo/index.html)

Shortcuts inside OpenCode:
  Alt+S    Toggle BetterLook Studio
  Alt+K    Open Quick Command Palette
  Alt+Z    Toggle Zen Mode
  Alt+L    Lock workspace immediately
  Escape   Close open overlay
`);
}

function applySkin(target) {
  const missingAssets = RUNTIME_ASSETS
    .map((asset) => asset.file)
    .filter((file) => !fs.existsSync(path.join(RUNTIME_DIR, file)));
  if (missingAssets.length > 0) {
    throw new Error(`Runtime assets missing in ${RUNTIME_DIR}: ${missingAssets.join(", ")}`);
  }
  if (!fs.existsSync(TELEMETRY_SRC_PATH)) {
    throw new Error(`Telemetry module missing at ${TELEMETRY_SRC_PATH}`);
  }

  const backupPath = getBackupPath(target.asarPath);
  const alreadyPatched = isPatched(target.asarPath);

  // Create pristine backup before first modification, or refresh backup if OpenCode just updated
  if (!fs.existsSync(backupPath) || !alreadyPatched) {
    fs.copyFileSync(target.asarPath, backupPath);
    console.log(`[backup] Saved original app.asar -> ${backupPath}`);
  }

  // Always patch cleanly from the pristine backup so repeated applies don't inflate archive size
  const sourceAsar = fs.existsSync(backupPath) ? backupPath : target.asarPath;
  const htmlBuf = readFileFromAsar(sourceAsar, INDEX_ASAR_PATH);
  if (!htmlBuf) {
    throw new Error(`Could not find ${INDEX_ASAR_PATH} inside ${sourceAsar}`);
  }

  const patchedHtml = injectIntoIndexHtml(htmlBuf.toString("utf8"));
  const replacements = [
    { path: INDEX_ASAR_PATH, content: Buffer.from(patchedHtml, "utf8") },
    ...RUNTIME_ASSETS.map((asset) => ({
      path: asset.asarPath,
      content: fs.readFileSync(path.join(RUNTIME_DIR, asset.file))
    }))
  ];

  // Surgically inject main-process hardware telemetry endpoint if out/main/index.js is present
  const mainBuf = readFileFromAsar(sourceAsar, MAIN_INDEX_ASAR_PATH);
  if (mainBuf) {
    try {
      const patchedMain = injectTelemetryIntoMainJs(mainBuf.toString("utf8"));
      const telemetrySrc = fs.readFileSync(TELEMETRY_SRC_PATH, "utf8");
      const telemetryBundle = buildMainTelemetryBundle(telemetrySrc, isAsarPackageEsm(sourceAsar));
      replacements.push(
        { path: MAIN_INDEX_ASAR_PATH, content: Buffer.from(patchedMain, "utf8") },
        { path: MAIN_TELEMETRY_ASAR_PATH, content: Buffer.from(telemetryBundle, "utf8") }
      );
    } catch (err) {
      console.warn(`[warn] Skipping main telemetry route injection: ${err.message}`);
    }
  }

  const startedAt = Date.now();
  const tmpOut = `${target.asarPath}.oc-skin.tmp`;
  patchAsarFiles(sourceAsar, replacements, tmpOut);

  try {
    fs.renameSync(tmpOut, target.asarPath);
  } catch (err) {
    try { fs.unlinkSync(tmpOut); } catch { /* ignore */ }
    if (err && (err.code === "EBUSY" || err.code === "EPERM")) {
      throw new Error("OpenCode is currently running and locking app.asar. Close OpenCode and try again.");
    }
    throw err;
  }

  const elapsed = Date.now() - startedAt;
  console.log(`[ok] Applied betterlook-opencode v${CLI_VERSION} in ${elapsed}ms.`);
  console.log(`     Target: ${target.asarPath}`);
  console.log("     Press Alt+S inside OpenCode to open BetterLook Studio (Alt+K for Command Palette).");
}

function revertSkin(target) {
  const backupPath = getBackupPath(target.asarPath);
  if (!fs.existsSync(backupPath)) {
    console.log("[info] No backup file found. Nothing to revert.");
    return;
  }
  try {
    fs.copyFileSync(backupPath, target.asarPath);
    fs.unlinkSync(backupPath);
    console.log(`[ok] Restored original OpenCode app.asar from backup.`);
  } catch (err) {
    if (err && (err.code === "EBUSY" || err.code === "EPERM")) {
      throw new Error("OpenCode is currently running and locking app.asar. Close OpenCode and try again.");
    }
    throw err;
  }
}

function showStatus(target) {
  const patched = isPatched(target.asarPath);
  const telemetryPatched = isTelemetryPatched(target.asarPath);
  const backupExists = fs.existsSync(getBackupPath(target.asarPath));
  const pkgBuf = readFileFromAsar(target.asarPath, "package.json");
  let appVersion = "unknown";
  if (pkgBuf) {
    try {
      appVersion = JSON.parse(pkgBuf.toString("utf8")).version || "unknown";
    } catch { /* ignore */ }
  }
  console.log(`betterlook-opencode v${CLI_VERSION} — OpenCode Desktop Status`);
  console.log(`  Install Dir : ${target.appDir}`);
  console.log(`  App Version : ${appVersion}`);
  console.log(`  ASAR Path   : ${target.asarPath}`);
  console.log(`  Executable  : ${target.exePath || "(not found)"}`);
  console.log(`  Skin Active : ${patched ? "YES" : "NO"}`);
  console.log(`  Telemetry   : ${telemetryPatched ? "YES" : "NO"}`);
  console.log(`  Backup Ready: ${backupExists ? "YES" : "NO"}`);
}

async function runDoctor(customPath, options = {}) {
  const silent = Boolean(options.silent);
  const log = silent ? () => {} : console.log;

  const nodeVersion = process.versions.node;
  const nodeMajor = Number.parseInt(nodeVersion.split(".")[0], 10);
  const nodeOk = Number.isFinite(nodeMajor) && nodeMajor >= 18;

  const target = detectOpenCodeInstall(customPath);
  let appVersion = "unknown";
  let patched = false;
  let telemetryPatched = false;
  let backupExists = false;
  let fuses = { found: false, reason: "OpenCode not detected" };

  if (target) {
    patched = isPatched(target.asarPath);
    telemetryPatched = isTelemetryPatched(target.asarPath);
    backupExists = fs.existsSync(getBackupPath(target.asarPath));
    const pkgBuf = readFileFromAsar(target.asarPath, "package.json");
    if (pkgBuf) {
      try {
        appVersion = JSON.parse(pkgBuf.toString("utf8")).version || "unknown";
      } catch { /* ignore */ }
    }
    fuses = inspectElectronFuses(target.exePath);
  }

  let telemetry = null;
  let telemetryErr = null;
  try {
    telemetry = await getSystemTelemetry();
  } catch (err) {
    telemetryErr = err && err.message ? err.message : String(err);
  }

  log(`betterlook-opencode v${CLI_VERSION} — Doctor`);
  log(`  ${nodeOk ? "[OK]  " : "[FAIL]"} Node.js      : v${nodeVersion} (requires >=18)`);

  if (target) {
    log(`  [OK]   OpenCode     : v${appVersion} (${target.appDir})`);
    log(`  [OK]   ASAR Archive : ${target.asarPath}`);
    if (fuses.found) {
      const fuseState =
        fuses.asarIntegrityEnabled === false
          ? "DISABLED (patching supported)"
          : fuses.asarIntegrityEnabled === true
            ? "ENABLED (may block modified ASAR)"
            : "UNKNOWN";
      log(`  ${fuses.asarIntegrityEnabled === true ? "[WARN]" : "[OK]  "} ASAR Fuse    : EnableEmbeddedAsarIntegrityValidation=${fuseState}`);
    } else {
      log(`  [WARN] ASAR Fuse    : ${fuses.reason}`);
    }
    log(`  [INFO] Skin Active  : ${patched ? "YES" : "NO"} | Telemetry Bridge: ${telemetryPatched ? "YES" : "NO"} | Backup Ready: ${backupExists ? "YES" : "NO"}`);
  } else {
    log("  [WARN] OpenCode     : Not auto-detected (pass --path <OpenCodeDir|app.asar>)");
  }

  if (telemetry && telemetry.ok) {
    const gpuSummary = telemetry.gpuName
      ? `${telemetry.gpuName} (${telemetry.gpuUtil ?? "?"}% | ${telemetry.gpuTemp ?? "?"}°C | ${telemetry.gpuMemUsedMb ?? "?"}/${telemetry.gpuMemTotalMb ?? "?"} MB)`
      : "not detected (fallback active)";
    log(`  [OK]   Telemetry    : CPU ${telemetry.cpuModel} (${telemetry.cpuCores} cores, ${telemetry.cpuPct}%)`);
    log(`                        RAM ${telemetry.ramUsedGb}/${telemetry.ramTotalGb} GB (${telemetry.ramPct}%) | Platform: ${telemetry.platform}`);
    log(`                        GPU ${gpuSummary}`);
  } else {
    log(`  [WARN] Telemetry    : ${telemetryErr || "unavailable"}`);
  }

  return {
    version: CLI_VERSION,
    nodeOk,
    nodeVersion,
    target,
    appVersion,
    fuses,
    patched,
    telemetryPatched,
    backupExists,
    telemetry
  };
}

function runDemoServer() {
  const { startDemoServer } = require("./demo-server");
  startDemoServer();
}

function launchOpenCode(target) {
  if (!isPatched(target.asarPath)) {
    console.log("[launch] OpenCode updated or not patched yet — applying skin first...");
    applySkin(target);
  }
  if (!target.exePath || !fs.existsSync(target.exePath)) {
    throw new Error(`OpenCode executable not found in ${target.appDir}`);
  }
  console.log(`[launch] Starting ${target.exePath}...`);
  const child = spawn(target.exePath, [], {
    detached: true,
    stdio: "ignore",
    cwd: target.appDir
  });
  child.unref();
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    return;
  }

  if (args.command === "demo") {
    runDemoServer();
    return;
  }

  if (args.command === "doctor") {
    const report = await runDoctor(args.customPath);
    if (!report.nodeOk) process.exit(1);
    return;
  }

  const target = detectOpenCodeInstall(args.customPath);
  if (!target) {
    console.error("[error] Could not locate OpenCode Desktop installation.");
    console.error("        Pass --path <OpenCodeDir> to specify it manually.");
    process.exit(1);
  }

  switch (args.command) {
    case "status":
      showStatus(target);
      break;
    case "apply":
    case "install":
      applySkin(target);
      break;
    case "revert":
    case "uninstall":
      revertSkin(target);
      break;
    case "launch":
      launchOpenCode(target);
      break;
    default:
      console.error(`[error] Unknown command: ${args.command}`);
      printHelp();
      process.exit(1);
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error(`[error] ${err && err.message ? err.message : String(err)}`);
    process.exit(1);
  });
}

module.exports = {
  CLI_VERSION,
  ELECTRON_FUSE_SENTINEL,
  RUNTIME_ASSETS,
  buildInjectionSnippet,
  stripExistingInjection,
  injectIntoIndexHtml,
  buildTelemetryRouteSnippet,
  stripExistingTelemetryInjection,
  injectTelemetryIntoMainJs,
  buildMainTelemetryBundle,
  inspectElectronFuses,
  runDoctor
};
