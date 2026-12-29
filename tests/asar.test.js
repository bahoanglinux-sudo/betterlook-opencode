"use strict";

const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { pathToFileURL } = require("url");
const {
  computeIntegrity,
  readAsarHeader,
  readFileFromAsar,
  patchAsarFiles
} = require("../src/patcher/asar");
const { getSystemTelemetry } = require("../src/patcher/telemetry");
const {
  CLI_VERSION,
  ELECTRON_FUSE_SENTINEL,
  injectIntoIndexHtml,
  injectTelemetryIntoMainJs,
  stripExistingTelemetryInjection,
  buildMainTelemetryBundle,
  inspectElectronFuses,
  runDoctor
} = require("../src/cli");

/**
 * Create a tiny valid synthetic ASAR archive in a temp directory to verify patching end-to-end.
 */
function createSyntheticAsar(filePath, filesMap) {
  const header = { files: {} };
  const chunks = [];
  let offset = 0;

  for (const [relPath, content] of Object.entries(filesMap)) {
    const parts = relPath.split("/");
    const name = parts.pop();
    let dir = header;
    for (const p of parts) {
      if (!dir.files[p]) dir.files[p] = { files: {} };
      dir = dir.files[p];
    }
    const buf = Buffer.from(content, "utf8");
    dir.files[name] = {
      size: buf.length,
      offset: String(offset),
      integrity: computeIntegrity(buf)
    };
    chunks.push(buf);
    offset += buf.length;
  }

  const jsonBuf = Buffer.from(JSON.stringify(header), "utf8");
  const pad = (4 - (jsonBuf.length % 4)) % 4;
  const payloadSize = 4 + jsonBuf.length + pad;
  const headerSize = 4 + payloadSize;
  const prefix = Buffer.alloc(8 + headerSize);
  prefix.writeUInt32LE(4, 0);
  prefix.writeUInt32LE(headerSize, 4);
  prefix.writeUInt32LE(payloadSize, 8);
  prefix.writeUInt32LE(jsonBuf.length, 12);
  jsonBuf.copy(prefix, 16);

  fs.writeFileSync(filePath, Buffer.concat([prefix, ...chunks]));
}

function testAsarPatching() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "oc-skin-test-"));
  const asarPath = path.join(tmpDir, "app.asar");
  const originalHtml = "<!doctype html><html><head><title>OpenCode</title></head><body></body></html>";
  const unchangedText = "console.log('untouched main process');";

  try {
    createSyntheticAsar(asarPath, {
      "out/renderer/index.html": originalHtml,
      "out/main/index.js": unchangedText,
      "package.json": JSON.stringify({ name: "@opencode-ai/desktop", version: "1.19.5", type: "module" })
    });

    const patchedHtml = injectIntoIndexHtml(originalHtml, "1.1.0");
    // Verify exact script injection order
    const orderMarkers = [
      'id="oc-skin-css"',
      'id="oc-skin-icons"',
      'id="oc-skin-fx"',
      'id="oc-skin-boot"',
      'id="oc-skin-widgets"',
      'id="oc-skin-js"'
    ];
    let lastIdx = -1;
    for (const marker of orderMarkers) {
      const idx = patchedHtml.indexOf(marker);
      assert.ok(idx > lastIdx, `Expected ${marker} after previous marker in index.html`);
      lastIdx = idx;
    }

    patchAsarFiles(asarPath, [
      { path: "out/renderer/index.html", content: Buffer.from(patchedHtml, "utf8") },
      { path: "out/renderer/oc-skin/skin.css", content: Buffer.from("body { color: cyan; }", "utf8") },
      { path: "out/renderer/oc-skin/icons.js", content: Buffer.from("window.__OC_SKIN_ICONS__ = {};", "utf8") },
      { path: "out/renderer/oc-skin/fx.js", content: Buffer.from("window.__OC_SKIN_FX__ = {};", "utf8") },
      { path: "out/renderer/oc-skin/boot.js", content: Buffer.from("window.__OC_SKIN_BOOT__ = {};", "utf8") },
      { path: "out/renderer/oc-skin/widgets.js", content: Buffer.from("window.__OC_SKIN_WIDGETS__ = {};", "utf8") },
      { path: "out/renderer/oc-skin/runtime.js", content: Buffer.from("window.__OK = true;", "utf8") }
    ]);

    const { header } = readAsarHeader(asarPath);
    assert.ok(header.files.out.files.renderer.files["oc-skin"], "oc-skin folder should be added");

    const readHtml = readFileFromAsar(asarPath, "out/renderer/index.html").toString("utf8");
    const readCss = readFileFromAsar(asarPath, "out/renderer/oc-skin/skin.css").toString("utf8");
    const readJs = readFileFromAsar(asarPath, "out/renderer/oc-skin/runtime.js").toString("utf8");
    const readMain = readFileFromAsar(asarPath, "out/main/index.js").toString("utf8");

    assert.strictEqual(readHtml, patchedHtml, "index.html should contain injected tags");
    assert.strictEqual(readCss, "body { color: cyan; }", "skin.css should match");
    assert.strictEqual(readJs, "window.__OK = true;", "runtime.js should match");
    assert.strictEqual(readMain, unchangedText, "untouched files must remain byte-identical");

    // Verify integrity hash of injected file matches actual bytes
    const jsEntry = header.files.out.files.renderer.files["oc-skin"].files["runtime.js"];
    assert.strictEqual(
      jsEntry.integrity.hash,
      computeIntegrity(Buffer.from(readJs, "utf8")).hash,
      "SHA-256 integrity hash must match"
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function testSystemTelemetry() {
  const sample1 = await getSystemTelemetry();
  await new Promise((resolve) => setTimeout(resolve, 40));
  const sample2 = await getSystemTelemetry();

  for (const data of [sample1, sample2]) {
    assert.strictEqual(data.ok, true, "ok must be true");
    assert.strictEqual(data.source, "node", "source must be node");
    assert.strictEqual(typeof data.cpuPct, "number", "cpuPct must be a number");
    assert.ok(Number.isFinite(data.cpuPct) && data.cpuPct >= 0 && data.cpuPct <= 100, "cpuPct must be 0..100");
    assert.strictEqual(typeof data.cpuModel, "string", "cpuModel must be a string");
    assert.ok(data.cpuModel.length > 0, "cpuModel must be non-empty");
    assert.strictEqual(typeof data.cpuCores, "number", "cpuCores must be a number");
    assert.ok(data.cpuCores >= 1, "cpuCores must be >= 1");
    assert.ok(
      data.cpuFreqGhz === null || (typeof data.cpuFreqGhz === "number" && Number.isFinite(data.cpuFreqGhz) && data.cpuFreqGhz > 0),
      "cpuFreqGhz must be positive number or null"
    );

    assert.strictEqual(typeof data.ramUsedGb, "number", "ramUsedGb must be a number");
    assert.strictEqual(typeof data.ramTotalGb, "number", "ramTotalGb must be a number");
    assert.strictEqual(typeof data.ramPct, "number", "ramPct must be a number");
    assert.ok(data.ramTotalGb > 0, "ramTotalGb must be > 0");
    assert.ok(data.ramUsedGb >= 0 && data.ramUsedGb <= data.ramTotalGb + 0.2, "ramUsedGb within range");
    assert.ok(data.ramPct >= 0 && data.ramPct <= 100, "ramPct must be 0..100");

    assert.ok(data.gpuName === null || typeof data.gpuName === "string", "gpuName must be string or null");
    assert.ok(data.gpuUtil === null || (typeof data.gpuUtil === "number" && data.gpuUtil >= 0 && data.gpuUtil <= 100), "gpuUtil must be number 0..100 or null");
    assert.ok(data.gpuTemp === null || typeof data.gpuTemp === "number", "gpuTemp must be number or null");
    assert.ok(data.gpuMemUsedMb === null || typeof data.gpuMemUsedMb === "number", "gpuMemUsedMb must be number or null");
    assert.ok(data.gpuMemTotalMb === null || typeof data.gpuMemTotalMb === "number", "gpuMemTotalMb must be number or null");
    assert.ok(data.gpuPowerW === null || (typeof data.gpuPowerW === "number" && Number.isFinite(data.gpuPowerW) && data.gpuPowerW >= 0), "gpuPowerW must be non-negative number or null");
    assert.ok(data.gpuFanPct === null || (Number.isInteger(data.gpuFanPct) && data.gpuFanPct >= 0 && data.gpuFanPct <= 100), "gpuFanPct must be integer 0..100 or null");

    assert.ok(data.diskMount === null || typeof data.diskMount === "string", "diskMount must be string or null");
    assert.ok(data.diskTotalGb === null || (typeof data.diskTotalGb === "number" && data.diskTotalGb > 0), "diskTotalGb must be positive number or null");
    assert.ok(data.diskFreeGb === null || (typeof data.diskFreeGb === "number" && data.diskFreeGb >= 0), "diskFreeGb must be non-negative number or null");
    assert.ok(data.diskUsedGb === null || (typeof data.diskUsedGb === "number" && data.diskUsedGb >= 0), "diskUsedGb must be non-negative number or null");
    assert.ok(data.diskPct === null || (Number.isInteger(data.diskPct) && data.diskPct >= 0 && data.diskPct <= 100), "diskPct must be integer 0..100 or null");
    if (typeof fs.promises.statfs === "function") {
      assert.ok(typeof data.diskTotalGb === "number" && data.diskTotalGb > 0, "statfs should populate diskTotalGb");
      assert.ok(typeof data.diskFreeGb === "number" && data.diskFreeGb >= 0, "statfs should populate diskFreeGb");
      assert.ok(Number.isInteger(data.diskPct) && data.diskPct >= 0 && data.diskPct <= 100, "statfs should populate diskPct");
    }

    assert.strictEqual(typeof data.uptimeSec, "number", "uptimeSec must be a number");
    assert.ok(data.uptimeSec >= 0, "uptimeSec must be >= 0");
    assert.strictEqual(data.platform, process.platform, "platform must match process.platform");
    assert.strictEqual(typeof data.ts, "number", "ts must be a timestamp number");
  }
}

async function testMainTelemetryInjection() {
  const sampleMainJs = [
    "function registerRendererProtocol() {",
    "  if (protocol.isProtocolHandled(rendererProtocol)) return;",
    "  protocol.handle(rendererProtocol, async (request) => {",
    "    const url = new URL(request.url);",
    "    if (url.host !== rendererHost) {",
    '      write("protocol", "rejected host", { url: request.url }, "warn");',
    '      return new Response("Not found", { status: 404 });',
    "    }",
    "    const file = resolve(rendererRoot, `.${decodeURIComponent(url.pathname)}`);",
    "    return new Response(file);",
    "  });",
    "}"
  ].join("\n");

  const injected = injectTelemetryIntoMainJs(sampleMainJs);
  assert.ok(injected.includes("/* OC-SKIN-TELEMETRY-START */"), "Start marker must be present");
  assert.ok(injected.includes("/* OC-SKIN-TELEMETRY-END */"), "End marker must be present");
  assert.ok(injected.includes('url.pathname === "/__oc_skin__/telemetry"'), "Telemetry route check must be present");

  const hostGuardEnd = injected.indexOf('return new Response("Not found", { status: 404 });');
  const markerStart = injected.indexOf("/* OC-SKIN-TELEMETRY-START */");
  const fileResolve = injected.indexOf("const file = resolve(");
  assert.ok(markerStart > hostGuardEnd && markerStart < fileResolve, "Telemetry block must sit right after rendererHost guard");

  // Re-injecting must be idempotent
  const injectedTwice = injectTelemetryIntoMainJs(injected);
  assert.strictEqual(injectedTwice, injected, "Telemetry injection must be idempotent");

  // Stripping must restore exact original source
  const restored = stripExistingTelemetryInjection(injected);
  assert.strictEqual(restored, sampleMainJs, "Stripping telemetry block must restore original main.js");

  // Verify ESM bundle generated for OpenCode ("type": "module") actually imports & runs cleanly
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "oc-skin-esm-test-"));
  try {
    fs.writeFileSync(path.join(tmpDir, "package.json"), JSON.stringify({ type: "module" }), "utf8");
    const telemetrySrc = fs.readFileSync(path.join(__dirname, "../src/patcher/telemetry.js"), "utf8");
    const esmBundle = buildMainTelemetryBundle(telemetrySrc, true);
    const esmFile = path.join(tmpDir, "oc-skin-telemetry.js");
    fs.writeFileSync(esmFile, esmBundle, "utf8");

    const loaded = await import(pathToFileURL(esmFile).href);
    assert.strictEqual(typeof loaded.getSystemTelemetry, "function", "ESM bundle must export getSystemTelemetry");
    const esmData = await loaded.getSystemTelemetry();
    assert.strictEqual(esmData.ok, true, "ESM bundle getSystemTelemetry must return ok: true");
    assert.strictEqual(esmData.source, "node", "ESM bundle source must be node");
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function testDoctorAndReleaseMetadata() {
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, "../package.json"), "utf8"));
  assert.strictEqual(pkg.name, "betterlook-opencode", "package name must be betterlook-opencode");
  assert.strictEqual(pkg.version, "1.1.0", "package version must be 1.1.0");
  assert.strictEqual(pkg.private, false, "package must be publishable (private: false)");
  assert.strictEqual(pkg.license, "MIT", "license must be MIT");
  assert.strictEqual(pkg.bin["betterlook-opencode"], "./src/cli.js", "bin betterlook-opencode must point to ./src/cli.js");
  assert.strictEqual(pkg.bin.betterlook, "./src/cli.js", "bin betterlook alias must point to ./src/cli.js");
  assert.strictEqual(pkg.scripts.doctor, "node src/cli.js doctor", "doctor script must be configured");
  assert.ok(Array.isArray(pkg.files) && pkg.files.includes("src/") && pkg.files.includes("README.md") && pkg.files.includes("LICENSE"), "package files whitelist must include src/, README.md, LICENSE");
  assert.strictEqual(CLI_VERSION, "1.1.0", "CLI_VERSION must be 1.1.0");

  // Verify inspectElectronFuses on synthetic binary fixtures
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "oc-skin-fuse-test-"));
  try {
    const disabledExe = path.join(tmpDir, "disabled.exe");
    const enabledExe = path.join(tmpDir, "enabled.exe");
    const missingExe = path.join(tmpDir, "missing.exe");

    fs.writeFileSync(
      disabledExe,
      Buffer.concat([
        Buffer.alloc(128, 0xaa),
        ELECTRON_FUSE_SENTINEL,
        Buffer.from([1, 9]),
        Buffer.from("101100011", "ascii"),
        Buffer.alloc(64, 0xbb)
      ])
    );
    fs.writeFileSync(
      enabledExe,
      Buffer.concat([
        Buffer.alloc(64, 0xcc),
        ELECTRON_FUSE_SENTINEL,
        Buffer.from([1, 8]),
        Buffer.from("10111001", "ascii"),
        Buffer.alloc(64, 0xdd)
      ])
    );
    fs.writeFileSync(missingExe, Buffer.alloc(256, 0xee));

    const disabledRes = inspectElectronFuses(disabledExe);
    assert.strictEqual(disabledRes.found, true, "Should find fuse sentinel in disabled fixture");
    assert.strictEqual(disabledRes.asarIntegrityEnabled, false, "Index 4 = '0' must report asarIntegrityEnabled=false");

    const enabledRes = inspectElectronFuses(enabledExe);
    assert.strictEqual(enabledRes.found, true, "Should find fuse sentinel in enabled fixture");
    assert.strictEqual(enabledRes.asarIntegrityEnabled, true, "Index 4 = '1' must report asarIntegrityEnabled=true");

    const missingRes = inspectElectronFuses(missingExe);
    assert.strictEqual(missingRes.found, false, "Missing sentinel should report found=false");

    const doctorReport = await runDoctor(path.join(tmpDir, "nonexistent-opencode"), { silent: true });
    assert.strictEqual(doctorReport.version, "1.1.0", "Doctor report version must be 1.1.0");
    assert.strictEqual(doctorReport.nodeOk, true, "Doctor report nodeOk must be true on Node >= 18");
    assert.ok(doctorReport.telemetry && doctorReport.telemetry.ok === true, "Doctor must collect live telemetry");
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function runTests() {
  testAsarPatching();
  await testSystemTelemetry();
  await testMainTelemetryInjection();
  await testDoctorAndReleaseMetadata();
  console.log("PASS: ASAR patcher, hardware telemetry, main telemetry route, doctor, and v1.1.0 release tests passed.");
}

runTests().catch((err) => {
  console.error("FAIL:", err);
  process.exit(1);
});
