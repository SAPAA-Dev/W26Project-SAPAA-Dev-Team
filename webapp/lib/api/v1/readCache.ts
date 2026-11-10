const FRESH_KEY = 'v2:fresh-until';
const STALE_WINDOW_MS = 330_000;
let freshUntil: number | null = null;

// After a write, bypass the HTTP cache until a read cached before the write has expired.
export function freshReads() {
  freshUntil = Date.now() + STALE_WINDOW_MS;
  try {
    sessionStorage.setItem(FRESH_KEY, String(freshUntil));
  } catch {
    // The deadline still applies in this page when the browser blocks storage.
  }
}

export function readCache(): RequestCache {
  if (freshUntil === null) {
    try {
      freshUntil = Number(sessionStorage.getItem(FRESH_KEY)) || 0;
    } catch {
      freshUntil = 0;
    }
  }
  return Date.now() < freshUntil ? 'no-cache' : 'default';
}
