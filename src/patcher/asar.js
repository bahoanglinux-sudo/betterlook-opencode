"use strict";

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const INTEGRITY_BLOCK_SIZE = 4 * 1024 * 1024; // 4 MiB, standard @electron/asar block size
const BACKUP_SUFFIX = ".oc-skin.bak";

/**
 * Compute SHA-256 integrity metadata matching Electron's ASAR format.
 */
function computeIntegrity(buffer) {
  const hash = crypto.createHash("sha256").update(buffer).digest("hex");
  const blocks = [];
  if (buffer.length === 0) {
    blocks.push(hash);
  } else {
    for (let offset = 0; offset < buffer.length; offset += INTEGRITY_BLOCK_SIZE) {
      const slice = buffer.subarray(offset, Math.min(offset + INTEGRITY_BLOCK_SIZE, buffer.length));
      blocks.push(crypto.createHash("sha256").update(slice).digest("hex"));
    }
  }
  return {
    algorithm: "SHA256",
    hash,
    blockSize: INTEGRITY_BLOCK_SIZE,
    blocks
  };
}

/**
 * Read ASAR header JSON and data start offset without loading the whole archive into RAM.
 */
function readAsarHeader(asarPath) {
  const fd = fs.openSync(asarPath, "r");
  try {
    const prefix = Buffer.alloc(16);
    const bytesRead = fs.readSync(fd, prefix, 0, 16, 0);
    if (bytesRead < 16) {
      throw new Error("Invalid ASAR archive: file is smaller than 16 bytes.");
    }
    const headerSize = prefix.readUInt32LE(4);
    const headerStrSize = prefix.readUInt32LE(12);
    if (headerStrSize === 0 || headerStrSize > 64 * 1024 * 1024) {
      throw new Error(`Invalid ASAR header size: ${headerStrSize}`);
    }
    const headerBuf = Buffer.alloc(headerStrSize);
    fs.readSync(fd, headerBuf, 0, headerStrSize, 16);
    const header = JSON.parse(headerBuf.toString("utf8"));
    return {
      header,
      headerSize,
      dataOffset: 8 + headerSize
    };
  } finally {
    fs.closeSync(fd);
  }
}

/**
 * Read a single file inside an ASAR archive by POSIX-style relative path (e.g. "out/renderer/index.html").
 */
function readFileFromAsar(asarPath, relPath) {
  const { header, dataOffset } = readAsarHeader(asarPath);
  const parts = relPath.split("/").filter(Boolean);
  let node = header;
  for (const part of parts) {
    if (!node || !node.files || !node.files[part]) {
      return null;
    }
    node = node.files[part];
  }
  if (typeof node.size !== "number" || node.unpacked) {
    return null;
  }
  const fd = fs.openSync(asarPath, "r");
  try {
    const buf = Buffer.alloc(node.size);
    fs.readSync(fd, buf, 0, node.size, dataOffset + Number(node.offset));
    return buf;
  } finally {
    fs.closeSync(fd);
  }
}

/**
 * Build the 16-byte Chromium Pickle header + padded JSON header buffer.
 */
function encodeAsarHeader(headerObj) {
  const jsonBuf = Buffer.from(JSON.stringify(headerObj), "utf8");
  const padding = (4 - (jsonBuf.length % 4)) % 4;
  const paddedLen = jsonBuf.length + padding;
  const headerPayloadSize = 4 + paddedLen;
  const headerSize = 4 + headerPayloadSize;

  const out = Buffer.alloc(8 + headerSize);
  out.writeUInt32LE(4, 0);
  out.writeUInt32LE(headerSize, 4);
  out.writeUInt32LE(headerPayloadSize, 8);
  out.writeUInt32LE(jsonBuf.length, 12);
  jsonBuf.copy(out, 16);
  return out;
}

/**
 * Ensure nested directory nodes exist in the ASAR header tree and return the target parent directory.
 */
function ensureDirNode(root, dirParts) {
  let node = root;
  for (const part of dirParts) {
    if (!node.files) node.files = {};
    if (!node.files[part]) {
      node.files[part] = { files: {} };
    }
    node = node.files[part];
  }
  if (!node.files) node.files = {};
  return node;
}

/**
 * Surgically inject or replace files inside an ASAR archive by streaming existing payload bytes
 * and appending modified/new buffers at the end of the payload.
 * Avoids unpacking tens of thousands of files to disk (completes in < 1s on 150 MB archives).
 *
 * @param {string} asarPath - Path to app.asar
 * @param {Array<{ path: string, content: Buffer }>} replacements - POSIX relative paths + new content
 * @param {string} [outputPath] - Optional destination path (defaults to atomic replace of asarPath)
 */
function patchAsarFiles(asarPath, replacements, outputPath) {
  const { header, dataOffset } = readAsarHeader(asarPath);
  const srcStat = fs.statSync(asarPath);
  const originalPayloadSize = srcStat.size - dataOffset;

  // Deep clone header so caller data stays clean
  const newHeader = JSON.parse(JSON.stringify(header));
  let appendOffset = originalPayloadSize;
  const appendedChunks = [];

  for (const item of replacements) {
    const cleanPath = item.path.replace(/\\/g, "/").replace(/^\/+/, "");
    const parts = cleanPath.split("/").filter(Boolean);
    const fileName = parts.pop();
    const parent = ensureDirNode(newHeader, parts);
    const buf = Buffer.isBuffer(item.content) ? item.content : Buffer.from(item.content, "utf8");

    parent.files[fileName] = {
      size: buf.length,
      offset: String(appendOffset),
      integrity: computeIntegrity(buf)
    };
    appendedChunks.push(buf);
    appendOffset += buf.length;
  }

  const encodedHeader = encodeAsarHeader(newHeader);
  const targetOut = outputPath || `${asarPath}.oc-skin.tmp`;

  const srcFd = fs.openSync(asarPath, "r");
  const dstFd = fs.openSync(targetOut, "w");
  try {
    fs.writeSync(dstFd, encodedHeader, 0, encodedHeader.length);

    // Stream existing payload verbatim in 8 MiB chunks
    const chunkBuf = Buffer.alloc(8 * 1024 * 1024);
    let readPos = dataOffset;
    let remaining = originalPayloadSize;
    while (remaining > 0) {
      const toRead = Math.min(chunkBuf.length, remaining);
      const n = fs.readSync(srcFd, chunkBuf, 0, toRead, readPos);
      if (n <= 0) break;
      fs.writeSync(dstFd, chunkBuf, 0, n);
      readPos += n;
      remaining -= n;
    }

    // Write appended replacement buffers
    for (const buf of appendedChunks) {
      if (buf.length > 0) {
        fs.writeSync(dstFd, buf, 0, buf.length);
      }
    }
  } catch (err) {
    fs.closeSync(dstFd);
    try { fs.unlinkSync(targetOut); } catch { /* ignore cleanup error */ }
    throw err;
  } finally {
    try { fs.closeSync(srcFd); } catch { /* already closed */ }
    try { fs.closeSync(dstFd); } catch { /* already closed */ }
  }

  if (!outputPath) {
    // Atomic-ish swap on Windows (rename after ensuring target is writable)
    fs.renameSync(targetOut, asarPath);
  }
}

function getBackupPath(asarPath) {
  return `${asarPath}${BACKUP_SUFFIX}`;
}

module.exports = {
  BACKUP_SUFFIX,
  computeIntegrity,
  readAsarHeader,
  readFileFromAsar,
  patchAsarFiles,
  getBackupPath
};
