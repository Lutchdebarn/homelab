/**
 * Measures the real round trip from the visitor's browser to the Pi:
 * browser → Cloudflare → tunnel → nginx on the Raspberry Pi.
 * Returns the best of 3 tries in ms, or null if the Pi did not answer.
 */
export async function measureLatency(tries = 3): Promise<number | null> {
  let best = Infinity;
  try {
    for (let i = 0; i < tries; i++) {
      const start = performance.now();
      const res = await fetch("/healthz", { cache: "no-store" });
      if (!res.ok) return null;
      best = Math.min(best, performance.now() - start);
    }
  } catch {
    return null;
  }
  return Math.round(best);
}
