// Describes the machine, not the browser, so a private window or a second browser
// on the same device gives the same value. The server combines it with the network
// address. Cookies alone cannot do this: a private window starts without them.
function describe(): string {
  const { width, height, colorDepth } = window.screen;
  return [
    Math.max(width, height),
    Math.min(width, height),
    colorDepth,
    navigator.hardwareConcurrency ?? 0,
    navigator.maxTouchPoints ?? 0,
    navigator.platform,
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  ].join('|');
}

/** FNV-1a. Only shortens the value; the server does the keyed hashing. */
function hash(value: string): string {
  let h = 0xcbf29ce484222325n;
  for (const char of value) {
    h ^= BigInt(char.codePointAt(0)!);
    h = BigInt.asUintN(64, h * 0x100000001b3n);
  }
  return h.toString(16).padStart(16, '0');
}

let cached: string | undefined;
export const deviceId = () => (cached ??= hash(describe()));
