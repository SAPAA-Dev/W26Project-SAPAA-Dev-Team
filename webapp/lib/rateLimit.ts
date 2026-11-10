// ponytail: counters live in one server instance. A serverless host runs several, so the real limit is looser.
// Move the counters to a shared store (a Supabase table or Redis) if abuse shows up.
const attempts = new Map<string, number[]>();
let longestWindow = 0;
let lastSweep = 0;

export function isRateLimited(key: string, limit: number, windowMs: number, now: number = Date.now()): boolean {
  // A caller can choose the key (an email, a made-up token), so drop the keys that no window still needs.
  longestWindow = Math.max(longestWindow, windowMs);
  if (now - lastSweep >= longestWindow) {
    for (const [oldKey, times] of attempts) {
      if (now - times[times.length - 1] >= longestWindow) attempts.delete(oldKey);
    }
    lastSweep = now;
  }
  const recent = (attempts.get(key) ?? []).filter((time) => now - time < windowMs);
  if (recent.length >= limit) {
    attempts.set(key, recent);
    return true;
  }
  recent.push(now);
  attempts.set(key, recent);
  return false;
}

export function rateLimitKeyCount(): number {
  return attempts.size;
}

export function clearRateLimits(): void {
  attempts.clear();
  longestWindow = 0;
  lastSweep = 0;
}
