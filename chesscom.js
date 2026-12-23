// chesscom.js — shared helper functions for fetching games from Chess.com's
// public API. Imported as an ES module by both popup.js and background.js.
//
// Public API (no key/login required):
//   https://api.chess.com/pub/player/{user}/games/archives
//   https://api.chess.com/pub/player/{user}/games/{YYYY}/{MM}
//   https://api.chess.com/pub/player/{user}/games/live/{baseSeconds}/{incrementSeconds}
// Each game has, among other fields, { url, pgn, white, black, end_time, time_class, ... }

import { getCachedGame, setCachedGame, getCachedMonth, setCachedMonth, recentCachedGames } from "./gamecache.js";
import {fetchImport, checkImport, importDelay, createImportRequest} from "./lib/import-request.js";

const API = "https://api.chess.com/pub";


// Canonical chess.com game-id parser. This is the SINGLE source of truth for the URL shapes we
// recognise — content.js carries a byte-for-byte copy of GAME_ID_RE (it runs as a plain content
// script and can't import this module); KEEP THE TWO IN SYNC. The matching elsewhere always keys on
// the numeric id, so a future new type word is handled without code changes.
//
// Recognised shapes (the type segment is optional and may be ANY word, so a new time class like
// "rapid" or a renamed segment still resolves):
//   /game/live/123        /game/daily/123        /game/123 (bare, just-finished)
//   /analysis/game/live/123/review        …/game/rapid/123 (hypothetical future word)
export const GAME_ID_RE = /\/game\/(?:([a-z][a-z-]*)\/)?(\d{4,})(?=[/?#]|$)/i;

/** Parse a chess.com game ID + type from a URL/pathname. Returns { type, id } or null. */
export function parseGameId(urlOrPath) {
  if (!urlOrPath) return null;
  const m = String(urlOrPath).match(GAME_ID_RE);
  if (!m) return null;
  return { type: (m[1] || "live").toLowerCase(), id: m[2] };
}

/**
 * Read chess.com's board-flip hint from a URL. The review URL (/analysis/game/live/<id>/review)
 * carries ?flip=true when the board is shown from BLACK's side — i.e. when the user played Black.
 * Tri-state: true (flip → Black at bottom) / false (explicit White) / null (no hint, defer to the
 * username match). A few spellings are accepted so a slightly altered link still resolves.
 */
export function parseFlip(urlOrPath) {
  if (!urlOrPath) return null;
  try {
    const v = (new URL(urlOrPath, "https://www.chess.com").searchParams.get("flip") || "").trim().toLowerCase();
    if (/^(true|1|yes|on)$/.test(v)) return true;
    if (/^(false|0|no|off)$/.test(v)) return false;
  } catch {}
  return null;
}

/** The player named by a game link is a lookup/perspective hint, not account ownership. */
export function parseUsername(urlOrPath) {
  try {
    const name = new URL(urlOrPath, "https://www.chess.com").searchParams.get("username")?.trim() || "";
    return /^[\w-]{2,30}$/.test(name) ? name : "";
  } catch { return ""; }
}

/** Resolve a link's perspective once the game's players are known. */
export function gameFlip(game, urlOrPath) {
  const explicit = parseFlip(urlOrPath);
  if (explicit != null) return explicit;
  const name = parseUsername(urlOrPath).toLowerCase();
  if (!name) return null;
  const player = side => String(game[side.toLowerCase()]?.username
    || game.pgn?.match(new RegExp('^\\[' + side + '\\s+"([^"\\r\\n]*)"\\]', 'm'))?.[1] || "").toLowerCase();
  const white = player("White") === name, black = player("Black") === name;
  return white !== black ? black : null;
}

// chess.com's public API is heavily CDN-cached and their guidance is to keep requests serial; when
// you do hit the rate limit it answers 429 (often with Retry-After). We honour that with a short
// backoff + a couple of retries. An incomplete search still reports its first error on a miss.

// Shared fetch with retry for 429/5xx. Returns parsed JSON or throws on permanent error.
// 404 is treated as a permanent error here (unlike month fetches where 404 = empty).
async function fetchWithRetry(url, { retries = 2, treat404asError = true, signal, cache } = {}) {
  for (let attempt = 0; ; attempt++) {
    checkImport(signal);
    const res = await fetchImport(url, { headers: { Accept: "application/json" }, signal, cache });
    if (res.ok) return res.json();
    if (res.status === 429 && attempt < retries) {
      const ra = res.headers.get("Retry-After")?.trim() || "";
      const delay = /^\d+$/.test(ra) ? Number(ra) * 1000 : Date.parse(ra) - Date.now();
      const waitMs = Number.isFinite(delay) ? Math.max(0, delay) : 1000 * (attempt + 1);
      // Stop rather than retrying before a longer server-requested cooldown.
      if (waitMs <= 8000) {
        await importDelay(waitMs, signal);
        continue;
      }
    }
    if (res.status >= 500 && res.status < 600 && attempt < retries) {
      await importDelay(1000 * (attempt + 1), signal);
      continue;
    }
    if (res.status === 404 && !treat404asError) return { games: [] };
    throw Object.assign(new Error(`HTTP ${res.status} at ${url}`), {status: res.status});
  }
}

/** List of monthly archive URLs (oldest → newest). */
export async function fetchArchives(username, {signal} = {}) {
  const data = await fetchWithRetry(`${API}/player/${encodeURIComponent(username.toLowerCase())}/games/archives`, {signal});
  return data.archives || [];
}

/** Fetch all games in a given monthly archive. 404 = empty month (not an error). */
export async function fetchMonthGames(archiveUrl, {signal, cache, retries} = {}) {
  const data = await fetchWithRetry(archiveUrl, { treat404asError: false, signal, cache, retries });
  return data.games || [];
}

const slug = (username) => encodeURIComponent(String(username).toLowerCase());
// The monthly-archive URL is fully deterministic (…/games/YYYY/MM, by UTC month), so we can hit a
// month directly without first downloading the archives index.
export function monthArchiveUrl(username, date) {
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${API}/player/${slug(username)}/games/${date.getUTCFullYear()}/${mm}`;
}

// A game fetched through the opponent may be missing from this player's archive.
// Only supplement recent results with completed API games for this exact account.
export async function recentChesscomGames(username, now = new Date()) {
  const name = String(username || "").trim().toLowerCase();
  if (!name) return [];
  const end = now.getTime() / 1000;
  const games = await recentCachedGames("chesscom");
  return games.filter(game => game && usableGame(game, parseGameId(game.url)?.id)
    && game.end_time >= end - 86400 && game.end_time <= end
    && [game.white, game.black].some(side => side?.username?.toLowerCase() === name));
}

function usableGame(game, want) {
  return !!want && parseGameId(game?.url)?.id === want && typeof game.pgn === "string"
    && !!game.pgn.trim() && !/^\s*<|^\[Result\s+"\*"\]|\*\s*$/m.test(game.pgn);
}

export async function cachedChesscomGame(id, onSource) {
  let origin;
  const game = await getCachedGame("chesscom", id, value => {origin = value;});
  if (!usableGame(game, String(id))) return null;
  onSource?.(origin === "direct" ? "Cache (direct)" : origin === "public" ? "Cache (public API)" : "Cache");
  return game;
}

/** Look up one exact game across one or more players' public archives, serially. */
export async function findGameById(players, gameId, opts = {}) {
  checkImport(opts.signal);
  const want = String(gameId);
  const cached = await cachedChesscomGame(want, opts.onSource);
  checkImport(opts.signal);
  if (cached?.pgn) return cached;

  const names = Array.isArray(players) ? players : [players];
  const game = await searchGameById(names, want, opts);
  checkImport(opts.signal);
  if (game) void setCachedGame("chesscom", want, game, "public");
  return game;
}

// The two players can have different publication delays, even at the same
// speed. Prefer one recent hint per participant. With a single usable
// history, try its two most recent distinct controls instead.
function liveArchiveHints(name, games) {
  const urls = new Set();
  for (const game of games.slice(-10).reverse()) {
    if (parseGameId(game?.url)?.type !== "live" || game.time_class === "daily") continue;
    const control = /^(\d{1,5})(?:\+(\d{1,4}))?$/.exec(game.time_control);
    if (!control) continue;
    urls.add(API + "/player/" + slug(name) + "/games/live/" + control[1] + "/" + (control[2] || "0"));
    if (urls.size === 2) break;
  }
  return [...urls];
}

async function searchGameById(names, want, {
  monthsBack = 18, signal, retryCurrent = false, liveFallback = false, justFinished = false, onSource,
} = {}) {
  const match = games => games?.find(game => usableGame(game, want));
  const now = new Date();
  const prev = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const players = names.map(name => ({
    name, current: monthArchiveUrl(name, now), previous: monthArchiveUrl(name, prev),
  }));
  const publicationWait = justFinished ? 4000 : 10000;
  const hints = [];
  let firstError, retryAt, finalCheckAt;
  const recheck = [];
  function recordError(error) {
    checkImport(signal);
    if (error.status === 429) throw error;
    firstError ||= error;
  }
  async function searchMonth(url, {past, player, cache} = {}) {
    // A stalled first archive must leave time for the opponent. Let 429
    // stop this search instead of retrying another player during cooldown.
    const request = justFinished ? createImportRequest(signal, 2500) : null;
    try {
      checkImport(signal);
      const games = await fetchMonthGames(url, {
        signal:request?.signal ?? signal, cache, retries:justFinished ? 0 : undefined,
      });
      if (past && games.length) void setCachedMonth(url, games);
      const hit = match(games);
      if (hit) onSource?.("Public API (monthly)");
      if (!hit && player) {
        if (retryCurrent && recheck.length < 2) {
          recheck.push(url);
          retryAt = Date.now() + (justFinished ? 2000 : 5000);
        }
        if (liveFallback && hints.length < (justFinished ? 2 : 1)) {
          const urls = liveArchiveHints(player, games);
          if (urls.length) hints.push(urls);
        }
      }
      return hit;
    } catch (error) {
      recordError(error);
      return null;
    } finally { request?.dispose(); }
  }

  async function checkControl(url, budget) {
    const request = createImportRequest(signal, budget);
    try {
      const data = await fetchWithRetry(url, {signal:request.signal, cache:"no-cache", retries:0, treat404asError:false});
      const hit = match(data.games);
      if (hit) onSource?.("Public API (time control)");
      return hit;
    } catch (error) {
      recordError(error);
      return null;
    } finally { request.dispose(); }
  }

  // A 200 can be stale. Revalidate only the first two successful current
  // months. Preserve those URLs for a final check on explicit live reviews.
  let finalChecks = [];
  async function recheckCurrent() {
    const months = recheck.splice(0);
    for (const url of months) {
      const hit = await searchMonth(url, {cache:"no-cache"});
      if (hit) return hit;
    }
    if (liveFallback) {
      finalChecks = months;
      finalCheckAt = Date.now() + publicationWait;
    }
    return null;
  }

  // A just-finished game may be published for one player before the other.
  // Check both current months before downloading anyone's older history.
  const uncachedPrevious = [];
  for (const {current, previous, name} of players) {
    // A game-over modal can straddle UTC midnight at the start of a month.
    if (!justFinished || now.getUTCDate() === 1) {
      const cached = await getCachedMonth(previous);
      checkImport(signal);
      const hit = match(cached);
      if (hit) { onSource?.("Cache (public API)"); return hit; }
      if (!cached?.length || justFinished) uncachedPrevious.push(previous);
    }
    const hit = await searchMonth(current, {player:name, cache:justFinished ? "no-cache" : undefined});
    if (hit) return hit;
  }
  for (const previous of uncachedPrevious) {
    const hit = await searchMonth(previous, {past:true});
    if (hit) return hit;
  }
  for (const {name, current, previous} of justFinished ? [] : players) {
    if (recheck.length && Date.now() >= retryAt) {
      const hit = await recheckCurrent();
      if (hit) return hit;
    }
    let archives;
    try { archives = await fetchArchives(name, {signal}); }
    catch (error) { recordError(error); continue; }
    for (const url of archives.slice(-Math.max(1, monthsBack)).reverse()) {
      if (url === current || url === previous) continue;
      const cached = await getCachedMonth(url);
      checkImport(signal);
      if (!cached && recheck.length && Date.now() >= retryAt) {
        const recent = await recheckCurrent();
        if (recent) return recent;
      }
      const hit = cached ? match(cached) : await searchMonth(url, {past:true});
      if (hit && cached) onSource?.("Cache (public API)");
      if (hit) return hit;
    }
  }

  // Use the two publication waits for serial lookups. A slow or oversized
  // time-control response cannot push the next monthly recheck back.
  const controls = hints.length === 1 && justFinished ? hints[0] : hints.map(urls => urls[0]);
  while (justFinished && controls.length && recheck.length) {
    const remaining = retryAt - Date.now();
    // Leave the next hint for the second window if there is too little time.
    if (remaining < 500) break;
    const hit = await checkControl(controls.shift(), remaining);
    if (hit) return hit;
  }
  if (recheck.length) {
    const remaining = retryAt - Date.now();
    if (remaining > 0) await importDelay(remaining, signal);
    const hit = await recheckCurrent();
    if (hit) return hit;
  }
  for (const url of controls) {
    const remaining = finalCheckAt == null ? publicationWait : finalCheckAt - Date.now();
    if (remaining <= 0) break;
    const hit = await checkControl(url, remaining);
    if (hit) return hit;
  }

  // The bulk PGN export identifies games by UUID. Only the JSON archives
  // reliably tie the finished game's PGN to the numeric ID on the page.
  if (finalChecks.length) {
    const remaining = finalCheckAt - Date.now();
    if (remaining > 0) await importDelay(remaining, signal);
    for (const url of finalChecks) {
      const hit = await searchMonth(url, {cache:"no-cache"});
      if (hit) return hit;
    }
  }
  if (firstError) throw firstError;
  return null;
}

/** Fetch the most recent game for a user (newest archive, last game). */
export async function fetchLatestGame(username, {signal} = {}) {
  const archives = await fetchArchives(username, {signal});
  if (!archives.length) return null;
  const games = await fetchMonthGames(archives[archives.length - 1], {signal});
  if (!games.length) return null;
  return games[games.length - 1];
}

/** Build a compact meta structure for display/storage from an API game. */
export function gameMeta(game) {
  if (!game) return {};
  return {
    url: game.url || "",
    gameId: parseGameId(game.url)?.id || "",
    timeClass: game.time_class || "",
    endTime: game.end_time || null,
    white: { user: game.white?.username || "?", result: game.white?.result || "" },
    black: { user: game.black?.username || "?", result: game.black?.result || "" },
  };
}
