// gamecache.js — local cache of fetched games/PGNs, keyed by site + game id, in browser storage.
// A finished game's PGN never changes and its id is immutable, so caching it lets a re-analysis of the
// same game cost ZERO calls to chess.com / Lichess. This is the main lever against API traffic as the
// user base grows: most repeat usage is re-opening games already seen. unlimitedStorage is granted and
// each entry is tiny (one PGN, ~2 KB), but we still cap the count with a simple LRU-ish index so the
// cache can't grow without bound over years of use.
//
// Everything no-ops gracefully when storage is absent (so the pure-Node tools that import the
// API modules keep working) and swallows storage errors — a cache miss is always safe to fall back on.
import { browserAPI } from "./browser-compat.js";

const DATA_PREFIX = "gamecache:";
const INDEX_KEY = "gamecache:index"; // array of data keys, oldest → newest (eviction order)
const MAX_ENTRIES = 1000;
const writeQueues = new Map();
function withCacheLock(key, commit) {
  if (globalThis.navigator?.locks?.request) return globalThis.navigator.locks.request("chess-review-" + key, commit);
  const pending = (writeQueues.get(key) || Promise.resolve()).catch(() => {}).then(commit);
  writeQueues.set(key, pending);
  return pending.finally(() => { if (writeQueues.get(key) === pending) writeQueues.delete(key); });
}

function hasStorage() {
  return !!(browserAPI && browserAPI.storage && browserAPI.storage.local);
}
const keyFor = (site, id) => `${DATA_PREFIX}${site}:${String(id)}`;

/** Cached payload for a game (the chess.com game object, or the Lichess PGN string), or null. */
export async function getCachedGame(site, id, onOrigin) {
  if (!hasStorage() || !id) return null;
  const k = keyFor(site, id);
  try {
    const got = await browserAPI.storage.local.get(k);
    if (got[k]) onOrigin?.(got[k].origin);
    return got[k] ? got[k].data : null;
  } catch {
    return null;
  }
}

/** Read a bounded set of recent single-game imports without loading whole monthly archives. */
export async function recentCachedGames(site) {
  if (!hasStorage()) return [];
  try {
    const storage = browserAPI.storage.local;
    const index = (await storage.get(INDEX_KEY))[INDEX_KEY];
    if (!Array.isArray(index)) return [];
    const keys = index.filter(key => key.startsWith(keyFor(site, ""))).slice(-32);
    if (!keys.length) return [];
    const entries = await storage.get(keys);
    return keys.map(key => entries[key]?.data).filter(Boolean);
  } catch { return []; }
}

/** Store a game's payload and keep the cache bounded by evicting the oldest entries over the cap. */
export async function setCachedGame(site, id, data, origin) {
  if (!hasStorage() || !id || data == null) return;
  const k = keyFor(site, id);
  try {
    await withCacheLock(INDEX_KEY, async () => {
      const got = await browserAPI.storage.local.get(INDEX_KEY);
      // Move-to-newest in the index, then evict the oldest once over the cap.
      let index = Array.isArray(got[INDEX_KEY]) ? got[INDEX_KEY].filter((x) => x !== k) : [];
      index.push(k);
      const evict = index.length > MAX_ENTRIES ? index.splice(0, index.length - MAX_ENTRIES) : [];
      const entry = {t:Date.now(), data};
      if (origin) entry.origin = origin;
      await browserAPI.storage.local.set({ [k]: entry, [INDEX_KEY]: index });
      if (evict.length) await browserAPI.storage.local.remove(evict);
    });
  } catch {
    /* a full/unavailable store just means no caching — the fetch already succeeded */
  }
}

// ---- Monthly-archive cache ---------------------------------------------------
// chess.com's archive endpoint returns a WHOLE month of games in one request. We already fetch
// months while hunting for a game, so instead of throwing the rest away we keep them: a later lookup
// of any game in that month then costs zero API calls. Keyed by the deterministic archive URL (which
// encodes the username + YYYY/MM). ONLY immutable (already-finished) months are ever stored — the
// caller never caches the current, still-growing month — so a cached month can confirm a hit but can
// never produce a false "not found". A miss/empty/error always falls back to a live fetch, exactly
// like before, so a cold or broken cache behaves identically to having no cache at all.
const MONTH_PREFIX = "gamecache:month:";
const MONTH_INDEX_KEY = "gamecache:monthindex"; // array of month keys, oldest → newest (eviction order)
const MAX_MONTHS = 60;                           // a busy month is a few hundred KB; 60 stays modest

// Games ending just before midnight UTC can arrive after the month rolls
// over. Allow a day for publication before treating that month as final.
export function monthStillUpdating(url, at = Date.now()) {
  const m = /\/(\d{4})\/(\d{2})\/?$/.exec(url);
  return !!m && at < Date.UTC(Number(m[1]), Number(m[2]), 2);
}

/** Cached array of games for a monthly archive URL, or null if not cached. */
export async function getCachedMonth(archiveUrl) {
  if (!hasStorage() || !archiveUrl) return null;
  const k = MONTH_PREFIX + archiveUrl;
  try {
    const got = await browserAPI.storage.local.get(k);
    const entry = got[k];
    return Array.isArray(entry?.games) && !monthStillUpdating(archiveUrl, entry.t) ? entry.games : null;
  } catch {
    return null;
  }
}

/** Store a month's games (caller guarantees the month is immutable) and bound the month cache. */
export async function setCachedMonth(archiveUrl, games) {
  if (!hasStorage() || !archiveUrl || !Array.isArray(games) || !games.length || monthStillUpdating(archiveUrl)) return;
  const k = MONTH_PREFIX + archiveUrl;
  try {
    await withCacheLock(MONTH_INDEX_KEY, async () => {
      const got = await browserAPI.storage.local.get(MONTH_INDEX_KEY);
      let index = Array.isArray(got[MONTH_INDEX_KEY]) ? got[MONTH_INDEX_KEY].filter((x) => x !== k) : [];
      index.push(k);
      const evict = index.length > MAX_MONTHS ? index.splice(0, index.length - MAX_MONTHS) : [];
      await browserAPI.storage.local.set({ [k]: { t: Date.now(), games }, [MONTH_INDEX_KEY]: index });
      if (evict.length) await browserAPI.storage.local.remove(evict);
    });
  } catch {
    /* a full/unavailable store just means no caching — the fetch already succeeded */
  }
}
