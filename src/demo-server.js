"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const { getSystemTelemetry } = require("./patcher/telemetry");

const ROOT_DIR = path.resolve(__dirname, "..");
const PORT = Number(process.env.PORT) || 4173;

const TELEMETRY_PATHS = new Set([
  "/__oc_skin__/telemetry",
  "/demo/__oc_skin__/telemetry"
]);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp"
};

async function handleTelemetry(res) {
  try {
    const data = await getSystemTelemetry();
    res.writeHead(200, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    });
    res.end(JSON.stringify(data));
  } catch (err) {
    res.writeHead(500, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    });
    res.end(JSON.stringify({ ok: false, error: err && err.message ? err.message : String(err) }));
  }
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || "/").split("?")[0];

  if (req.method === "GET" && TELEMETRY_PATHS.has(urlPath)) {
    handleTelemetry(res);
    return;
  }

  const targetRel = urlPath === "/" ? "/demo/index.html" : urlPath;
  const fullPath = path.resolve(ROOT_DIR, `.${targetRel}`);
  const insideRoot = fullPath === ROOT_DIR || fullPath.startsWith(`${ROOT_DIR}${path.sep}`);

  if (!insideRoot || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
    return;
  }

  const ext = path.extname(fullPath).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
  const stream = fs.createReadStream(fullPath);
  stream.on("error", () => {
    if (!res.headersSent) {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    }
    res.end("Internal server error");
  });
  stream.pipe(res);
});

function startDemoServer(port = PORT) {
  server.on("error", (err) => {
    if (err && err.code === "EADDRINUSE") {
      console.error(`[error] Port ${port} is already in use. Set PORT=<num> to choose another port.`);
    } else {
      console.error(`[error] Demo server failed: ${err && err.message ? err.message : String(err)}`);
    }
    process.exit(1);
  });

  server.listen(port, "127.0.0.1", () => {
    console.log(`BetterLook for OpenCode Demo running at http://127.0.0.1:${port}/demo/index.html`);
    console.log("Press Ctrl+C to stop.");
  });
  return server;
}

if (require.main === module) {
  startDemoServer(PORT);
}

module.exports = { server, startDemoServer };
