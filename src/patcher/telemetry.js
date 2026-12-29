"use strict";

const os = require("os");
const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");

const BYTES_PER_GB = 1024 * 1024 * 1024;
const GPU_CACHE_TTL_MS = 3000;
const GPU_MISSING_TTL_MS = 30000;
const DISK_CACHE_TTL_MS = 10000;
const NVIDIA_SMI_TIMEOUT_MS = 1500;
const NVIDIA_SMI_ARGS = [
  "--query-gpu=name,utilization.gpu,temperature.gpu,memory.used,memory.total,power.draw,fan.speed",
  "--format=csv,noheader,nounits"
];

const EMPTY_GPU = Object.freeze({
  gpuName: null,
  gpuUtil: null,
  gpuTemp: null,
  gpuMemUsedMb: null,
  gpuMemTotalMb: null,
  gpuPowerW: null,
  gpuFanPct: null
});

const EMPTY_DISK = Object.freeze({
  diskMount: null,
  diskUsedGb: null,
  diskTotalGb: null,
  diskFreeGb: null,
  diskPct: null
});

let prevCpuSnapshot = readCpuTicks();
let lastCpuPct = null;

let gpuCache = { ...EMPTY_GPU };
let gpuCacheExpiresAt = 0;
let gpuProbePromise = null;

let diskCache = { ...EMPTY_DISK };
let diskCacheExpiresAt = 0;
let diskProbePromise = null;

function round1(value) {
  return Math.round(value * 10) / 10;
}

function round2(value) {
  return Math.round(value * 100) / 100;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function parseOptionalNumber(raw) {
  if (raw === undefined || raw === null) return null;
  const trimmed = String(raw).trim();
  if (!trimmed || trimmed === "N/A" || trimmed.startsWith("[")) return null;
  const num = Number.parseFloat(trimmed);
  return Number.isFinite(num) ? num : null;
}

function readCpuTicks() {
  const cpus = os.cpus() || [];
  let idle = 0;
  let total = 0;
  let speedSumMhz = 0;
  let speedCount = 0;
  for (let i = 0; i < cpus.length; i++) {
    const cpu = cpus[i];
    if (!cpu) continue;
    if (typeof cpu.speed === "number" && Number.isFinite(cpu.speed) && cpu.speed > 0) {
      speedSumMhz += cpu.speed;
      speedCount++;
    }
    const times = cpu.times;
    if (!times) continue;
    idle += times.idle || 0;
    total +=
      (times.user || 0) +
      (times.nice || 0) +
      (times.sys || 0) +
      (times.idle || 0) +
      (times.irq || 0);
  }
  const firstModel = cpus[0] && typeof cpus[0].model === "string" ? cpus[0].model.trim() : "";
  return {
    idle,
    total,
    cores: cpus.length,
    model: firstModel || "Unknown CPU",
    freqGhz: speedCount > 0 ? round2(speedSumMhz / speedCount / 1000) : null
  };
}

function computeCpuStats() {
  const current = readCpuTicks();
  const deltaTotal = current.total - prevCpuSnapshot.total;
  const deltaIdle = current.idle - prevCpuSnapshot.idle;

  let cpuPct;
  if (deltaTotal > 0) {
    cpuPct = round1(clamp(((deltaTotal - deltaIdle) / deltaTotal) * 100, 0, 100));
    prevCpuSnapshot = current;
    lastCpuPct = cpuPct;
  } else if (lastCpuPct !== null) {
    cpuPct = lastCpuPct;
  } else if (current.total > 0) {
    cpuPct = round1(clamp(((current.total - current.idle) / current.total) * 100, 0, 100));
  } else {
    cpuPct = 0;
  }

  return {
    cpuPct,
    cpuModel: current.model,
    cpuCores: current.cores,
    cpuFreqGhz: current.freqGhz
  };
}

function computeMemoryStats() {
  const totalBytes = os.totalmem();
  const freeBytes = os.freemem();
  const usedBytes = Math.max(0, totalBytes - freeBytes);

  return {
    ramUsedGb: round1(usedBytes / BYTES_PER_GB),
    ramTotalGb: round1(totalBytes / BYTES_PER_GB),
    ramPct: totalBytes > 0 ? round1(clamp((usedBytes / totalBytes) * 100, 0, 100)) : 0
  };
}

function parseNvidiaSmiOutput(stdout) {
  const line = String(stdout || "")
    .split(/\r?\n/)
    .map((entry) => entry.trim())
    .find(Boolean);
  if (!line) return { ...EMPTY_GPU };

  const parts = line.split(",").map((part) => part.trim());
  if (parts.length < 5) return { ...EMPTY_GPU };

  const gpuName = parts[0] && parts[0] !== "N/A" ? parts[0] : null;
  const gpuUtilRaw = parseOptionalNumber(parts[1]);
  const gpuTempRaw = parseOptionalNumber(parts[2]);
  const gpuMemUsedRaw = parseOptionalNumber(parts[3]);
  const gpuMemTotalRaw = parseOptionalNumber(parts[4]);
  const gpuPowerRaw = parseOptionalNumber(parts[5]);
  const gpuFanRaw = parseOptionalNumber(parts[6]);

  return {
    gpuName,
    gpuUtil: gpuUtilRaw !== null ? round1(clamp(gpuUtilRaw, 0, 100)) : null,
    gpuTemp: gpuTempRaw !== null ? round1(gpuTempRaw) : null,
    gpuMemUsedMb: gpuMemUsedRaw !== null ? Math.round(gpuMemUsedRaw) : null,
    gpuMemTotalMb: gpuMemTotalRaw !== null ? Math.round(gpuMemTotalRaw) : null,
    gpuPowerW: gpuPowerRaw !== null && gpuPowerRaw >= 0 ? round1(gpuPowerRaw) : null,
    gpuFanPct: gpuFanRaw !== null ? Math.round(clamp(gpuFanRaw, 0, 100)) : null
  };
}

function probeNvidiaGpu() {
  return new Promise((resolve) => {
    try {
      execFile(
        "nvidia-smi",
        NVIDIA_SMI_ARGS,
        {
          timeout: NVIDIA_SMI_TIMEOUT_MS,
          windowsHide: true,
          maxBuffer: 64 * 1024
        },
        (err, stdout) => {
          if (err) {
            resolve({
              gpu: { ...EMPTY_GPU },
              ttlMs: err.code === "ENOENT" ? GPU_MISSING_TTL_MS : GPU_CACHE_TTL_MS
            });
            return;
          }
          resolve({
            gpu: parseNvidiaSmiOutput(stdout),
            ttlMs: GPU_CACHE_TTL_MS
          });
        }
      );
    } catch {
      resolve({
        gpu: { ...EMPTY_GPU },
        ttlMs: GPU_MISSING_TTL_MS
      });
    }
  });
}

async function getGpuStatsCached() {
  const now = Date.now();
  if (now < gpuCacheExpiresAt) {
    return gpuCache;
  }

  if (!gpuProbePromise) {
    gpuProbePromise = probeNvidiaGpu()
      .then(({ gpu, ttlMs }) => {
        gpuCache = gpu;
        gpuCacheExpiresAt = Date.now() + ttlMs;
        return gpuCache;
      })
      .catch(() => {
        gpuCache = { ...EMPTY_GPU };
        gpuCacheExpiresAt = Date.now() + GPU_CACHE_TTL_MS;
        return gpuCache;
      })
      .finally(() => {
        gpuProbePromise = null;
      });
  }

  return gpuProbePromise;
}

async function probeDiskStats() {
  if (!fs.promises || typeof fs.promises.statfs !== "function") {
    return { ...EMPTY_DISK };
  }
  try {
    const mount = process.platform === "win32" ? path.parse(process.cwd()).root : "/";
    const stats = await fs.promises.statfs(mount);
    const blockSize = Number(stats.bsize || stats.frsize || 0);
    const totalBlocks = Number(stats.blocks || 0);
    const freeBlocks = Number(
      Number.isFinite(stats.bavail) ? stats.bavail : stats.bfree
    );
    if (!Number.isFinite(blockSize) || blockSize <= 0 || !Number.isFinite(totalBlocks) || totalBlocks <= 0) {
      return { ...EMPTY_DISK };
    }
    const totalBytes = totalBlocks * blockSize;
    const freeBytes = Math.max(0, Math.min(totalBytes, freeBlocks * blockSize));
    const usedBytes = Math.max(0, totalBytes - freeBytes);

    return {
      diskMount: mount,
      diskUsedGb: round1(usedBytes / BYTES_PER_GB),
      diskTotalGb: round1(totalBytes / BYTES_PER_GB),
      diskFreeGb: round1(freeBytes / BYTES_PER_GB),
      diskPct: totalBytes > 0 ? Math.round(clamp((usedBytes / totalBytes) * 100, 0, 100)) : 0
    };
  } catch {
    return { ...EMPTY_DISK };
  }
}

async function getDiskStatsCached() {
  const now = Date.now();
  if (now < diskCacheExpiresAt) {
    return diskCache;
  }

  if (!diskProbePromise) {
    diskProbePromise = probeDiskStats()
      .then((disk) => {
        diskCache = disk;
        diskCacheExpiresAt = Date.now() + DISK_CACHE_TTL_MS;
        return diskCache;
      })
      .catch(() => {
        diskCache = { ...EMPTY_DISK };
        diskCacheExpiresAt = Date.now() + DISK_CACHE_TTL_MS;
        return diskCache;
      })
      .finally(() => {
        diskProbePromise = null;
      });
  }

  return diskProbePromise;
}

async function getSystemTelemetry() {
  const cpu = computeCpuStats();
  const mem = computeMemoryStats();
  const [gpu, disk] = await Promise.all([
    getGpuStatsCached(),
    getDiskStatsCached()
  ]);

  return {
    ok: true,
    source: "node",
    cpuPct: cpu.cpuPct,
    cpuModel: cpu.cpuModel,
    cpuCores: cpu.cpuCores,
    cpuFreqGhz: cpu.cpuFreqGhz,
    ramUsedGb: mem.ramUsedGb,
    ramTotalGb: mem.ramTotalGb,
    ramPct: mem.ramPct,
    gpuName: gpu.gpuName,
    gpuUtil: gpu.gpuUtil,
    gpuTemp: gpu.gpuTemp,
    gpuMemUsedMb: gpu.gpuMemUsedMb,
    gpuMemTotalMb: gpu.gpuMemTotalMb,
    gpuPowerW: gpu.gpuPowerW,
    gpuFanPct: gpu.gpuFanPct,
    diskMount: disk.diskMount,
    diskUsedGb: disk.diskUsedGb,
    diskTotalGb: disk.diskTotalGb,
    diskFreeGb: disk.diskFreeGb,
    diskPct: disk.diskPct,
    uptimeSec: Math.floor(os.uptime()),
    platform: process.platform,
    ts: Date.now()
  };
}

module.exports = {
  getSystemTelemetry
};
