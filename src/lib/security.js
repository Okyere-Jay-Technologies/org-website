/**
 * Pure reference-code and security helpers (zero path aliases, directly unit-testable).
 */
import { createHash, randomBytes } from "node:crypto";

export function generateReference(prefix = "REF", now = new Date()) {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  const token = randomBytes(3).toString("hex").toUpperCase();
  return `${prefix}-${y}${m}${d}-${token}`;
}

export function makeIdempotencyKey(...parts) {
  return createHash("sha256").update(parts.map((p) => String(p ?? "")).join("|")).digest("hex").slice(0, 32);
}

/** Validates basic file magic bytes for PDF, DOC (OLE2) and DOCX (ZIP). */
export function isValidCvBuffer(ext, buffer) {
  if (!buffer || buffer.byteLength < 8) return false;
  const e = String(ext ?? "").toLowerCase();
  if (e === "pdf") {
    return buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46; // %PDF
  }
  if (e === "docx") {
    return buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04; // PK..
  }
  if (e === "doc") {
    return buffer[0] === 0xd0 && buffer[1] === 0xcf && buffer[2] === 0x11 && buffer[3] === 0xe0; // OLE2
  }
  return false;
}

export { stripHeaderControlChars, safeNextPath, validatePasswordPolicy } from "./safe-helpers.js";
