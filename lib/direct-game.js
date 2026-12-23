// Local test build only. This website route is outside Chess.com's PubAPI.
import {Chess, DEFAULT_POSITION} from "./chess.js";
import {checkImport, createImportRequest, fetchImport, importDelay, waitImport} from "./import-request.js";
import {variantByName} from "./variant.js";

// TCN uses a1..h8 in rank order, with an extra destination code for
// each combination of promotion piece and file change (-1, 0, +1).
const squares = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!?";
const promotions = "{~}(^)[_]@#$";
const square = index => "abcdefgh"[index % 8] + (1 + Math.floor(index / 8));
const safeTags = ["Event", "Site", "Date", "Round", "White", "Black", "Result",
  "WhiteElo", "BlackElo", "TimeControl", "Termination", "UTCDate", "UTCTime",
  "StartTime", "EndDate", "EndTime", "ECO", "ECOUrl", "Opening", "Variant"];

function finishedGame(game, id) {
  const h = game.pgnHeaders, moves = game.moveList;
  if (!h || typeof moves !== "string" || !moves.length || moves.length % 2 || moves.length > 2048) return null;
  if (!/^(1-0|0-1|1\/2-1\/2)$/.test(h.Result) ||
      ![h.White,h.Black].every(name => typeof name === "string" && /^[\w-]{1,40}$/.test(name)) ||
      h.White.toLowerCase() === h.Black.toLowerCase()) return null;
  if (h.PlyCount != null && Number(h.PlyCount) !== moves.length / 2) return null;
  if ([game.typeName,h.Variant].some(value => value && variantByName(value).key !== "standard"
      && !/^(?:live|standard) chess$/i.test(value))) return null;
  if (h.FEN && h.FEN !== DEFAULT_POSITION || h.SetUp === "1" && !h.FEN) return null;
  if (h.Link) {
    const link = new URL(h.Link);
    if (!/^(www\.)?chess\.com$/i.test(link.hostname)) return null;
    const linkedId = /^\/game\/(?:live\/)?(\d+)\/?$/.exec(link.pathname)?.[1];
    if (linkedId && linkedId !== id) return null;
  }

  const board = new Chess();
  for (let i = 0; i < moves.length; i += 2) {
    const from = squares.indexOf(moves[i]);
    if (from < 0) return null;
    let to = squares.indexOf(moves[i + 1]), promotion;
    if (to < 0) {
      const code = promotions.indexOf(moves[i + 1]);
      if (code < 0 || ![1,6].includes(Math.floor(from / 8))) return null;
      const file = from % 8 + code % 3 - 1;
      if (file < 0 || file > 7) return null;
      to = (from < 16 ? 0 : 56) + file;
      promotion = "qnrb"[Math.floor(code / 3)];
    }
    // chess.js validates the move in context, including castling and en passant.
    const played = board.move({from:square(from), to:square(to), promotion});
    if (played.promotion !== promotion) return null;
  }
  if (board.isCheckmate() && h.Result !== (board.turn() === "w" ? "0-1" : "1-0")) return null;
  if (board.isStalemate() && h.Result !== "1/2-1/2") return null;
  if (h.CurrentPosition && h.CurrentPosition.split(" ")[0] !== board.fen().split(" ")[0]) return null;
  const url = "https://www.chess.com/game/live/" + id;
  for (const tag of safeTags) {
    const value = h[tag];
    if (value != null && /^[^"\\\x00-\x1f]{1,512}$/.test(String(value))) board.setHeader(tag, String(value));
  }
  board.setHeader("Link", url);
  return {
    url, pgn:board.pgn(), rules:"chess", time_control:h.TimeControl,
    end_time:Number.isSafeInteger(game.endTime) ? game.endTime : null,
    white:{username:h.White, result:h.Result === "1-0" ? "win" : ""},
    black:{username:h.Black, result:h.Result === "0-1" ? "win" : ""},
  };
}

// The marker lives in the ignored scratch folder of an explicitly enabled checkout.
// Release packaging replaces this entire module with a null adapter.
let enabled;
export async function localLookupEnabled() {
  if (!import.meta.url.startsWith("chrome-extension:")) return false;
  enabled ??= fetch(new URL("../scratch/direct-review.txt", import.meta.url))
    .then(async response => response.ok && (await response.text()).trim() === "local-test")
    .catch(() => false);
  return enabled;
}

const pending = new Map();
export async function fetchDirectGame(id, signal, report) {
  if (!await localLookupEnabled()) return null;
  return sharedDirectGame(id, signal, report);
}

// Clicking cancels the preview worker. Give the click a short window to
// take over the same bounded game download without starting a second one.
export async function sharedDirectGame(id, signal, report) {
  checkImport(signal);
  let job = pending.get(id);
  if (!job) {
    job = {controller:new AbortController(), readers:0};
    pending.set(id, job);
    job.promise = requestDirectGame(id, job.controller.signal, value => {job.outcome = value;})
      .finally(() => {
        clearTimeout(job.timer);
        if (pending.get(id) === job) pending.delete(id);
      });
  }
  clearTimeout(job.timer);
  job.readers++;
  try {
    const game = await waitImport(job.promise, signal);
    report?.(job.outcome);
    return game;
  } finally {
    if (--job.readers === 0 && pending.get(id) === job) {
      job.timer = setTimeout(() => {
        if (pending.get(id) !== job || job.readers) return;
        pending.delete(id);
        job.controller.abort();
      }, 150);
    }
  }
}

export async function requestDirectGame(id, signal, report = () => {}) {
  checkImport(signal);
  if (typeof id !== "string" || !/^\d{4,18}$/.test(id)) return null;
  const request = createImportRequest(signal, 1800);
  let outcome = "Network error";
  try {
    for (let attempt = 0; attempt < 2; attempt++) {
      const response = await fetchImport("https://www.chess.com/callback/live/game/" + id, {
        signal:request.signal, headers:{Accept:"application/json"}, credentials:"omit",
        redirect:"error", cache:"no-store", referrerPolicy:"no-referrer",
      });
      if (!response.ok) {
        if (attempt || response.status !== 404) {
          outcome = "HTTP " + response.status;
          return null;
        }
        await importDelay(300, request.signal);
        continue;
      }
      outcome = "Invalid response";
      const game = (await response.json())?.game;
      if (!game || String(game.id) !== id) {
        outcome = game ? "Game ID mismatch" : "No game returned";
        return null;
      }
      // A game-over button can render before the result, headers and moves agree.
      // Never replay or expose a position until the server confirms completion.
      if (game.isFinished === true && game.moveList && game.pgnHeaders?.Result &&
          game.pgnHeaders.Result !== "*") {
        outcome = "Game validation failed";
        const result = finishedGame(game, id);
        if (result) outcome = "Game loaded";
        return result;
      }
      outcome = game.isFinished === false ? "Still in progress" : "Incomplete game";
      if (attempt) return game.isFinished === false ? {unfinished:true} : null;
      await importDelay(250, request.signal);
    }
  } catch {
    checkImport(signal);
    return null; // Optional source unavailable or move replay failed.
  } finally {
    if (!signal?.aborted) report(request.signal.aborted ? "Timed out" : outcome);
    request.dispose();
  }
}
