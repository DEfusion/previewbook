// Shared by the browser loader and the Node exporter so both agree on file names.

// Storybook args minus anything that can't be sent to Rails (functions such as
// action handlers, undefined), with object keys sorted so equal args serialize equally.
export function canonicalArgs(value) {
  if (Array.isArray(value)) return value.map(canonicalArgs).filter((v) => v !== undefined);
  if (typeof value === "function" || value === undefined) return undefined;
  if (value === null || typeof value !== "object") return value;

  const result = {};
  for (const key of Object.keys(value).sort()) {
    const v = canonicalArgs(value[key]);
    if (v !== undefined) result[key] = v;
  }
  return result;
}

// cyrb53: small, fast, non-cryptographic. Avoids crypto.subtle, which needs a secure context.
function cyrb53(str, seed = 0) {
  let h1 = 0xdeadbeef ^ seed;
  let h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, "0");
}

export function renderKey(preview, args) {
  return cyrb53(JSON.stringify([preview, canonicalArgs(args ?? {})]));
}

// A story id is "<title>--<export-name>"; "button--with-icon" -> "with_icon".
export function exampleFromStoryId(storyId) {
  return storyId.split("--").pop().replace(/-/g, "_");
}
