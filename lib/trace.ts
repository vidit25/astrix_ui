// src/lib/trace.ts

function bytesToHex(bytes: Uint8Array) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function getRandomBytes(len: number): Uint8Array {
  // Browser
  if (typeof globalThis !== "undefined" && globalThis.crypto?.getRandomValues) {
    const arr = new Uint8Array(len);
    globalThis.crypto.getRandomValues(arr);
    return arr;
  }

  // Node.js
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const crypto = require("crypto");
  return crypto.randomBytes(len);
}

function nonZeroHex(lenBytes: number): string {
  while (true) {
    const hex = bytesToHex(getRandomBytes(lenBytes));
    if (!/^0+$/.test(hex)) return hex;
  }
}

/** Create a W3C traceparent header value */
export function makeTraceparent(sampled = true): string {
  const version = "00";
  const traceId = nonZeroHex(16); // 16 bytes => 32 hex chars
  const parentId = nonZeroHex(8); // 8 bytes  => 16 hex chars
  const flags = sampled ? "01" : "00";
  return `${version}-${traceId}-${parentId}-${flags}`;
}
