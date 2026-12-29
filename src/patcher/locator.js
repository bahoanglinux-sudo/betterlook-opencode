"use strict";

const fs = require("fs");
const path = require("path");
const os = require("os");
const { execSync } = require("child_process");

const ASAR_REL_PATHS = [
  path.join("resources", "app.asar"),
  path.join("Contents", "Resources", "app.asar")
];

/**
 * Resolve an install directory or direct app.asar path into { appDir, asarPath, exePath }.
 */
function resolveTarget(inputPath) {
  if (!inputPath) return null;
  const resolved = path.resolve(inputPath);
  if (!fs.existsSync(resolved)) return null;

  const stat = fs.statSync(resolved);
  if (stat.isFile() && path.basename(resolved).toLowerCase() === "app.asar") {
    const resourcesDir = path.dirname(resolved);
    const appDir = path.dirname(resourcesDir);
    return {
      appDir,
      asarPath: resolved,
      exePath: findExecutable(appDir)
    };
  }

  for (const rel of ASAR_REL_PATHS) {
    const candidate = path.join(resolved, rel);
    if (fs.existsSync(candidate)) {
      return {
        appDir: resolved,
        asarPath: candidate,
        exePath: findExecutable(resolved)
      };
    }
  }
  return null;
}

function findExecutable(appDir) {
  const candidates = process.platform === "win32"
    ? [path.join(appDir, "OpenCode.exe")]
    : process.platform === "darwin"
      ? [path.join(appDir, "Contents", "MacOS", "OpenCode")]
      : [path.join(appDir, "opencode"), path.join(appDir, "OpenCode")];

  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return null;
}

function queryWindowsRegistryPaths() {
  if (process.platform !== "win32") return [];
  const results = [];
  const regKeys = [
    "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall",
    "HKLM\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall",
    "HKLM\\Software\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall"
  ];

  for (const key of regKeys) {
    try {
      const out = execSync(`reg query "${key}" /s /f "OpenCode" 2>nul`, {
        encoding: "utf8",
        timeout: 4000,
        windowsHide: true
      });
      const lines = out.split(/\r?\n/);
      for (const line of lines) {
        const match = line.match(/(?:DisplayIcon|InstallLocation|UninstallString)\s+REG_\w+\s+(.+)/i);
        if (!match) continue;
        const raw = match[1].trim().replace(/^"/, "").split(/[",]/)[0];
        if (!raw) continue;
        const dir = raw.toLowerCase().endsWith(".exe") ? path.dirname(raw) : raw;
        if (dir && !results.includes(dir)) results.push(dir);
      }
    } catch {
      // Registry branch missing or inaccessible; ignore safely.
    }
  }
  return results;
}

/**
 * Auto-detect OpenCode Desktop installation across Windows, macOS, and Linux.
 */
function detectOpenCodeInstall(customPath) {
  if (customPath) {
    return resolveTarget(customPath);
  }

  const candidates = [];
  if (process.platform === "win32") {
    candidates.push(...queryWindowsRegistryPaths());
    const localApp = process.env.LOCALAPPDATA || "";
    const progFiles = process.env.ProgramFiles || "C:\\Program Files";
    candidates.push(
      path.join(localApp, "Programs", "OpenCode"),
      path.join(localApp, "OpenCode"),
      path.join(progFiles, "OpenCode"),
      "E:\\OpenCode",
      "D:\\OpenCode",
      "C:\\OpenCode"
    );
  } else if (process.platform === "darwin") {
    candidates.push(
      "/Applications/OpenCode.app",
      path.join(os.homedir(), "Applications", "OpenCode.app")
    );
  } else {
    candidates.push(
      "/opt/OpenCode",
      "/usr/lib/opencode",
      path.join(os.homedir(), ".local", "share", "OpenCode")
    );
  }

  for (const dir of candidates) {
    const found = resolveTarget(dir);
    if (found) return found;
  }
  return null;
}

module.exports = {
  detectOpenCodeInstall,
  resolveTarget
};
