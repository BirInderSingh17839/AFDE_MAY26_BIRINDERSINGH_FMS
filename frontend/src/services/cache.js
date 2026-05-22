/**
 * Tiny in-memory cache with TTL — used by the read-side service layer.
 *
 * - get(key) returns the cached payload if present and unexpired.
 * - set(key, value) stores with the configured TTL.
 * - invalidate(prefix?) clears all entries (or just those starting with prefix).
 *
 * The cache lives for the lifetime of the SPA process. Switching users
 * (login/logout) clears it via the explicit invalidate() call in AuthContext.
 */

const TTL_MS = 30_000; // 30 seconds — short enough to feel fresh, long enough to dedupe rapid renders

const store = new Map(); // key -> { value, expiresAt }

export function cacheGet(key) {
  const hit = store.get(key);
  if (!hit) return undefined;
  if (Date.now() > hit.expiresAt) {
    store.delete(key);
    return undefined;
  }
  return hit.value;
}

export function cacheSet(key, value, ttlMs = TTL_MS) {
  store.set(key, { value, expiresAt: Date.now() + ttlMs });
  return value;
}

export function cacheInvalidate(prefix) {
  if (!prefix) {
    store.clear();
    return;
  }
  for (const key of Array.from(store.keys())) {
    if (key.startsWith(prefix)) store.delete(key);
  }
}

/**
 * Wrap an async fetcher so the result is cached under `key`.
 * Concurrent calls during a single tick share the same in-flight promise to
 * avoid duplicate API roundtrips (the "request waterfall" anti-pattern).
 */
const inflight = new Map();
export async function cached(key, fetcher, ttlMs = TTL_MS) {
  const hit = cacheGet(key);
  if (hit !== undefined) return hit;
  if (inflight.has(key)) return inflight.get(key);
  const promise = (async () => {
    try {
      const value = await fetcher();
      cacheSet(key, value, ttlMs);
      return value;
    } finally {
      inflight.delete(key);
    }
  })();
  inflight.set(key, promise);
  return promise;
}
