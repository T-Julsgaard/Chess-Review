// analyze-flow.js — shared flow used by both the popup (click) and background
// (shortcut): find the game from the active chess tab and open the analysis beside it.

import { cachedChesscomGame, findGameById, gameMeta, parseFlip, parseGameId, parseUsername, gameFlip } from "./chesscom.js";
import { parseLichessGameId, parseLichessFlip, fetchGamePgn as fetchLichessPgn } from "./lichess.js";
import { browserAPI } from "./browser-compat.js";
import {createImportRequest, checkImport, importDelay, waitImport} from "./lib/import-request.js";
import {archivePlayers} from "./lib/player-history.js";
import {cleanPerspective} from "./lib/identity.js";
import {fetchDirectGame, lookupDiagnosticsEnabled} from "./lib/direct-game.js";
import {computerGame, computerGameError, isComputerGame} from "./lib/computer-game.js";
import {previewGameKey} from "./lib/button-preview.js";
import {setCachedGame} from "./gamecache.js";
import {assertReviewableVariant, chesscomVariantsPage, unsupportedVariantMessage} from "./lib/variant.js";

// Chess.com serves its Variants games (/variants/<name>/game/<id>) outside the public
// archive. Say so instead of searching archives that can't hold them.
function variantsPageError(variant) {
  const error = new Error(variant.supported
    ? "Chess.com doesn't publish Variants games in its public game archive. Copy the game's PGN on Chess.com and paste it instead."
    : unsupportedVariantMessage(variant));
  error.code = "UNSUPPORTED_VARIANT";
  return error;
}

/** Save the analysis payload and open analysis.html in a new tab. */
export async function openAnalysisTab(payload, {signal, sourceTabId} = {}) {
  const request = createImportRequest(signal);
  signal = request.signal;
  // The popup, keyboard shortcut, and in-page button can all launch a review. A timestamp
  // alone collides when two of those arrive in the same millisecond, causing one tab to read
  // the other tab's payload. UUIDs keep each storage handoff independent.
  const jobId = globalThis.crypto?.randomUUID?.()
    || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  let tab;
  const removeJob = async () => {try {await browserAPI.storage.local.remove(`job:${jobId}`);} catch {}};
  try {
    checkImport(signal);
    const storing = browserAPI.storage.local.set({ [`job:${jobId}`]: payload }).then(async () => {
      if(signal.aborted)await removeJob();
    });
    await waitImport(storing, signal);
    checkImport(signal);
    const opening = createAnalysisTab(browserAPI.runtime.getURL(`analysis.html#${jobId}`), sourceTabId, signal).then(async opened => {
      // Browser APIs cannot be aborted: clean up our own late result after cancellation.
      if(signal.aborted && opened?.id != null && browserAPI.tabs.remove) {
        try {await browserAPI.tabs.remove(opened.id);} catch {}
        await removeJob();
      }
      return opened;
    });
    tab = await waitImport(opening, signal);
    checkImport(signal); return tab;
  } catch (error) {
    if (signal?.aborted && tab?.id != null && browserAPI.tabs.remove) {try {await browserAPI.tabs.remove(tab.id);} catch {}}
    void removeJob();
    throw error;
  } finally {request.dispose();}
}

/** Open the app without a game handoff, preserving independent per-tab sessions. */
export async function openBlankWorkspaceTab({signal} = {}) {
  const request=createImportRequest(signal);
  try {
    checkImport(request.signal);
    const opening=browserAPI.tabs.create({url:browserAPI.runtime.getURL("analysis.html?workspace=blank")}).then(async tab=>{
      if(request.signal.aborted&&tab?.id!=null){
        try {await browserAPI.tabs.remove(tab.id);} catch {}
      }
      return tab;
    });
    return await waitImport(opening,request.signal);
  } finally {request.dispose();}
}

async function getActiveTab() {
  const [tab] = await browserAPI.tabs.query({ active: true, currentWindow: true });
  return tab || null;
}

async function createAnalysisTab(url, sourceTabId, signal) {
  let sourceTab;
  try {
    // Refresh the source just before opening: imports can outlast tab switches or moves.
    sourceTab = await waitImport(sourceTabId == null ? getActiveTab() : browserAPI.tabs.get(sourceTabId), signal);
  } catch {checkImport(signal);}
  checkImport(signal);
  const properties = {url};
  if (isSupportedChessUrl(sourceTab?.url)
      && Number.isInteger(sourceTab.index) && sourceTab.index >= 0
      && Number.isInteger(sourceTab.windowId) && sourceTab.windowId >= 0) {
    properties.index = sourceTab.index + 1;
    properties.windowId = sourceTab.windowId;
  }
  try {
    return await browserAPI.tabs.create(properties);
  } catch (error) {
    checkImport(signal);
    if (properties.index == null) throw error;
    // The source window may have closed between lookup and creation; keep reviews usable.
    return browserAPI.tabs.create({url});
  }
}

// True for chess.com / lichess.org pages — the only sites where the analyze flow can find a game.
export function isSupportedChessUrl(url) {
  return /^https:\/\/(www\.)?chess\.com\//.test(url || "") || /^https:\/\/(www\.)?lichess\.org\//.test(url || "");
}

// Reload the active chess tab, wait for it to finish loading, let the SPA settle, then analyze again.
// Used as a one-shot retry when the just-finished game hasn't been exposed by the page SPA yet.
export async function reloadActiveAndAnalyze(username, tabId = null, {signal} = {}) {
  checkImport(signal);
  const tab = await waitImport(tabId == null ? getActiveTab() : browserAPI.tabs.get(tabId), signal);
  if (!tab || tab.id == null) throw new Error("No active tab");
  if (!isSupportedChessUrl(tab.url)) throw new Error("Not a supported chess site");
  await new Promise((resolve, reject) => {
    let finished = false;
    const finish = (err) => {
      if(finished)return;finished=true;
      browserAPI.tabs.onUpdated.removeListener(onUpdated);
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      if (err) reject(err); else resolve();
    };
    const onUpdated = (id, info) => {
      if (id === tab.id && info.status === "complete") {
        finish();
      }
    };
    const abort = () => finish(signal.reason);
    const timer = setTimeout(() => {
      finish(new Error("reload timed out"));
    }, 12000);
    browserAPI.tabs.onUpdated.addListener(onUpdated);
    signal?.addEventListener("abort", abort, {once:true});
    if(signal?.aborted){abort();return;}
    Promise.resolve().then(() => browserAPI.tabs.reload(tab.id)).catch(finish);
  });
  await importDelay(900, signal);
  // Chess.com can finish loading before it shows the players' names.
  for (let attempt = 0; ; attempt++) {
    try { return await analyzeActiveTab(username, tab.id, {signal}); }
    catch (error) { if (error.code !== "NO_USERNAME" || attempt >= 2) throw error; }
    await importDelay(1000, signal);
  }
}

/** Ask the content script in a tab for the game ID, etc. */
async function getGameInfoFromTab(tabId, signal) {
  try {
    return await waitImport(browserAPI.tabs.sendMessage(tabId, { type: "getGameInfo" }), signal);
  } catch {
    checkImport(signal);
    return null; // no content script on the page (not chess.com)
  }
}

/**
 * Primary flow: use the active tab's game ID, fetch the PGN from the API, and open
 * the analysis. Throws an error with a user-friendly message if something is missing.
 */
export async function analyzeActiveTab(username, tabId = null, {signal} = {}) {
  const request = createImportRequest(signal);
  try {
    checkImport(request.signal);
    const tab = await waitImport(tabId == null ? getActiveTab() : browserAPI.tabs.get(tabId), request.signal);
    if (!tab) throw new Error("Could not find the active tab.");
    try {
      const payload = await waitImport(loadTabGamePayload(tab, username, request.signal, {retryCurrent:true}), request.signal);
      await openAnalysisTab(payload, {signal:request.signal, sourceTabId:tab.id});
    } catch (err) {
      // Keep retries attached to this game even if the user changes the active tab.
      err.tabId = tab.id;
      throw err;
    }
  } finally {request.dispose();}
}

// Read-only import shared with the post-game button preview. Never opens a tab,
// reloads the source, or changes review settings.
export async function loadGameFromTab(tabId, {signal, previewKey} = {}) {
  checkImport(signal);
  const tab = await waitImport(browserAPI.tabs.get(tabId), signal);
  if (!isSupportedChessUrl(tab?.url)) throw Error('Unsupported game page');
  return loadTabGamePayload(tab, undefined, signal, {previewKey});
}

async function lookupChessGame(candidates, gameId, variantsPage, signal, retryCurrent, gameType, justFinished = false, onSource) {
  let game;
  // Keep stalled downloads and HTTP retries from holding the game-over button.
  const deadline = justFinished ? createImportRequest(signal, 12000) : null;
  try {
    const retry = retryCurrent && !variantsPage;
    game = await findGameById(candidates, gameId, {
      signal:deadline?.signal ?? signal, retryCurrent:retry, liveFallback:retry && gameType === "live", justFinished, onSource,
    });
  } catch (error) {
    checkImport(signal);
    if (variantsPage) throw variantsPageError(variantsPage);
    const unavailable = new Error("Some game archives could not be loaded. Retry or paste the PGN.", {cause:error});
    unavailable.code = "ARCHIVE_UNAVAILABLE";
    throw unavailable;
  } finally { deadline?.dispose(); }
  if (game?.pgn) return game;
  if (variantsPage) throw variantsPageError(variantsPage);
  const error = new Error("Game missing from Chess.com’s public archives. If it just ended, retry in a few minutes or paste the PGN now.");
  error.code = "ARCHIVE_MISS";
  if (justFinished) error.publicationPending = true;
  throw error;
}

async function loadTabGamePayload(tab, username, signal, {retryCurrent = false, previewKey} = {}) {
  checkImport(signal);
  const pageInfo = await getGameInfoFromTab(tab.id, signal);
  const info = pageInfo || {};

  // Lichess: the content script reports site:"lichess" (or we recognise the URL). Lichess gives us
  // the full PGN directly from a game id — no username/archive search needed.
  const isLichess = (info && info.site === "lichess") || /:\/\/(www\.)?lichess\.org\//i.test(tab.url || "");
  if (isLichess) return analyzeLichessTab(info, tab, signal);
  const variantsPage = chesscomVariantsPage(info.url || tab.url);
  if (variantsPage && !variantsPage.supported) throw variantsPageError(variantsPage);

  // Use only the current page's ID. A rematch may still have the previous
  // tab URL, and a guest game may never get an ID. Do not reload either one.
  const pageUrl = info.url || tab.url;
  const pageGame = parseGameId(pageUrl?.split(/[?#]/, 1)[0]);
  const computerType = [pageGame?.type, info.gameType,
    pageUrl?.match(/^https:\/\/(?:www\.)?chess\.com\/(?:game|play)\/(computer|coach)\/?(?:[?#]|$)/i)?.[1].toLowerCase()]
    .find(isComputerGame);
  if (computerType) {
    const id = pageGame?.id;
    if ((pageGame && pageGame.type !== computerType) || (info.gameId && info.gameId !== id) ||
        (previewKey && (!id || previewKey !== `chesscom:${computerType}:${id}`))) throw computerGameError();
    const payload = chessTabPayload(computerGame(info, id, computerType), {...tab, url:pageUrl}, info);
    if (id) payload.meta.gameId = computerType + ":" + id;
    return payload;
  }

  // Game id: prefer the content script's real-time location.pathname (authoritative for SPA navigation
  // where tab.url may lag behind history.pushState), then fall back to the tab URL. The content script
  // reads location.pathname at message time, so it always reflects the current page even during SPA
  // transitions. The tab URL is kept as fallback for cases where the content script isn't injected yet.
  const gameId = (info && info.gameId) || parseGameId(tab.url)?.id || null;
  if (!gameId) {
    // Surface a diagnostic when the page clearly IS a game page but no id parsed — that means the URL
    // scheme changed and GAME_ID_RE (chesscom.js + content.js) needs widening.
    if (/\/(?:game|analysis)\b/.test(tab.url || "")) {
      console.warn("[Chess Review] a chess.com game/analysis URL was open but no game id parsed — the " +
        "URL scheme may have changed; widen GAME_ID_RE in chesscom.js (and the synced copy in content.js):", tab.url);
    }
    // Tagged so the background can reload the tab once and retry (the SPA often hasn't exposed
    // the just-finished game's URL yet — a reload fixes it without the user doing it manually).
    const e = new Error("No open chess.com game page found.\nPaste a URL/PGN instead.");
    e.code = "NO_GAME";
    throw e;
  }

  const gameType = info.gameType || parseGameId(info.url || tab.url)?.type;
  // Reject a preview that belongs to a previous game before any network work.
  if (previewKey && previewKey !== "chesscom:" + gameId) throw Error("Game changed during lookup");
  const liveTab = (retryCurrent || !!previewKey) && !variantsPage && gameType === "live" &&
    /^https:\/\/(?:www\.)?chess\.com\//i.test(tab.url);
  // A preview can warm the cache. Only a click can update the popup diagnostic.
  const diagnose = liveTab && retryCurrent && await lookupDiagnosticsEnabled();
  const started = Date.now();
  let source = "No game loaded", direct;
  const onSource = diagnose ? value => {source = value;} : undefined;
  try {
    return await loadChesscomTab({tab, info, pageInfo, gameType, gameId, username, variantsPage, signal,
      retryCurrent, onSource, useDirect:liveTab && info.postGame === true, onDirect:value => {direct = value;}});
  } finally {
    if (diagnose && !signal?.aborted) {
      const detail = direct && direct !== "Game loaded" ? " · Direct " + direct : "";
      const lastReviewLookup = source + " (" + (Date.now() - started) + " ms)" + detail;
      try { void browserAPI.storage.session.set({lastReviewLookup}).catch(() => {}); } catch {}
    }
  }
}

async function loadChesscomTab({tab, info, pageInfo, gameType, gameId, username, variantsPage, signal,
  retryCurrent, onSource, useDirect, onDirect}) {
  if (useDirect) {
    const cached = await waitImport(cachedChesscomGame(gameId, onSource), signal);
    if (cached) return chessTabPayload(cached, tab, info);
    const game = await fetchDirectGame(gameId, signal, onDirect);
    checkImport(signal);
    if (game?.unfinished) throw new Error("This game is still in progress.");
    if (game?.pgn) {
      onSource?.("Direct");
      void setCachedGame("chesscom", gameId, game, "direct");
      return chessTabPayload(game, tab, info);
    }
  }

  // Build the list of usernames whose archive might hold this game, best → worst:
  // the link's named player, the player(s) read off the page, then any provided/stored handle. A game lives in BOTH
  // players' archives, so trying each in turn means a wrong or own stored username (e.g. when you
  // open SOMEONE ELSE'S game) no longer blocks the lookup.
  const justFinished = info.justFinished === true && gameType === "live" && !variantsPage;
  const detected = Array.isArray(info.usernames) ? info.usernames : (info.username ? [info.username] : []);
  const candidates = [];
  const addCand = (n) => {
    n = (n || "").trim();
    if (n && !candidates.some((x) => x.toLowerCase() === n.toLowerCase())) candidates.push(n);
  };
  // When the modal is fresh, the two participants come before a possibly
  // unrelated username in a link. Both get a monthly and a control lookup.
  if (!justFinished) addCand(parseUsername(tab.url));
  detected.forEach(addCand);
  if (justFinished && candidates.length < 2) addCand(parseUsername(tab.url));
  if (!justFinished || candidates.length < 2) {
    const savedCandidates = await waitImport(archivePlayers(browserAPI.storage.local, username), signal);
    savedCandidates.forEach(addCand);
  }
  // Bound the archive lookups: on a busy page the sweep may surface a few extra handles, but the
  // linked player + two detected players + stored handle fit in four candidates.
  candidates.length = Math.min(candidates.length, justFinished ? 2 : 4);
  const game = candidates.length
    ? await lookupChessGame(candidates, gameId, variantsPage, signal, retryCurrent, gameType, justFinished, onSource)
    : await waitImport(cachedChesscomGame(gameId, onSource), signal);
  if (!game?.pgn) {
    const e = new Error("Couldn't read the players on this page. Open the finished game on Chess.com and try again, or paste its PGN.");
    e.code = "NO_USERNAME";
    // Chrome adds no content script to tabs opened before the installation. Reloading
    // the tab starts it, so callers retry once instead of failing a first review.
    e.needsReload = !pageInfo;
    throw e;
  }

  checkImport(signal);
  return chessTabPayload(game, tab, info);
}

function chessTabPayload(game, tab, info) {
  assertReviewableVariant({pgn: game.pgn, rules: game.rules});
  // Explicit URL flip, then the displayed board, then the link's named player. A fresh
  // install has no identity history, so links with only ?username= must resolve here.
  const flip = parseFlip(tab.url) ?? info.flip ?? gameFlip(game, tab.url);
  const meta = { ...gameMeta(game), flip };
  // Signed-in account and bottom player as read from the page, for identity resolution.
  const perspective = cleanPerspective(info.perspective);
  if (perspective) meta.perspective = perspective;
  // Country flags: the API knows WHO is white/black; the page knows each player's country id. Match
  // them by username so the right flag lands on the right side (analysis.js resolves id → flag art).
  attachCountries(meta, info && info.countries);
  return { pgn: game.pgn, meta, source: "active-tab" };
}

/** Pasted bot and Coach links need the matching page. Other links use the public archive. */
export async function analyzeChesscomUrl(url, {signal} = {}) {
  const request = createImportRequest(signal);
  try {
    signal = request.signal;
    const parsed = parseGameId(url);
    if (!parsed) throw new Error("Couldn't read a game ID from the URL.");
    if (isComputerGame(parsed.type)) {
      const tab = await waitImport(getActiveTab(), signal);
      const previewKey = `chesscom:${parsed.type}:${parsed.id}`;
      if (previewGameKey(tab?.url) !== previewKey) throw computerGameError();
      const payload = await loadGameFromTab(tab.id, {signal, previewKey});
      payload.meta.flip = parseFlip(url) ?? payload.meta.flip;
      return await openAnalysisTab({...payload, source:"url"}, {signal, sourceTabId:tab.id});
    }
    const variantsPage = chesscomVariantsPage(url);
    if (variantsPage && !variantsPage.supported) throw variantsPageError(variantsPage);
    let game = await waitImport(cachedChesscomGame(parsed.id), signal);
    if (!game?.pgn) {
      const candidates = await waitImport(archivePlayers(browserAPI.storage.local, parseUsername(url)), signal);
      if (!candidates.length) throw new Error("Open this game on Chess.com and choose Analyze this game, or paste its PGN.");
      game = await lookupChessGame(candidates, parsed.id, variantsPage, signal, true, parsed.type);
    }
    assertReviewableVariant({pgn: game.pgn, rules: game.rules});
    await openAnalysisTab({pgn:game.pgn, meta:{...gameMeta(game),flip:gameFlip(game,url)},source:"url"}, {signal});
  } finally {request.dispose();}
}

// Stamp the scraped { usernameLower: countryId } map onto meta.white/black by matching usernames.
// A player not present in the map (no flag on the page) just keeps countryId undefined → the
// analysis page renders the username-initial avatar for them, exactly as before.
function attachCountries(meta, countries) {
  if (!countries) return;
  const idFor = (user) => {
    const k = (user || "").toLowerCase();
    return (k && countries[k]) || null;
  };
  if (meta.white) meta.white.countryId = idFor(meta.white.user);
  if (meta.black) meta.black.countryId = idFor(meta.black.user);
}

/**
 * Lichess flow: the game id is in the page URL itself (lichess.org/<id>…), so we read it straight
 * from the tab URL and fetch the PGN from Lichess's public export API. This means a single icon
 * click works even when the content script hasn't injected yet (e.g. a tab opened before the
 * extension was reloaded) — no page reload needed. The content script, when present, only adds the
 * board orientation and a DOM move-list fallback. The PGN's own tags carry players/result.
 */
async function analyzeLichessTab(info, tab, signal) {
  const tabUrl = tab.url || "";
  const fromUrl = parseLichessGameId(tabUrl);
  const gameId = (info && info.gameId) || (fromUrl && fromUrl.id) || null;
  if (!gameId) {
    // No game id in the URL or on the page → let the popup take over (paste a URL/PGN).
    // Not "NO_GAME": that code reloads the tab and retries, which helps Chess.com's SPA but
    // can't help here (the id comes from the URL) and would cancel a seek in the lobby.
    const e = new Error("No Lichess game found here. Open a game page, or paste its URL/PGN.");
    e.code = "NO_LICHESS_GAME";
    throw e;
  }
  let pgn = null;
  try {
    pgn = await fetchLichessPgn(gameId, {signal});
  } catch (err) {
    checkImport(signal);
    // API unreachable → use the moves scraped from the page, if the content script found any.
    const fallback = (info?.pgn || info?.movetext || "").trim();
    if (fallback) pgn = fallback;
    else throw new Error("Couldn't fetch this game from Lichess (try again in a moment, or paste the PGN).");
  }
  assertReviewableVariant({pgn});
  // Perspective for Lichess: the stored handle is usually the chess.com one, so it won't match the
  // Lichess players — which is exactly why opening a game you played as Black used to seat the
  // opponent at the bottom. Take the board orientation the content script read (chessground's
  // orientation-black/-white), falling back to a /black|/white segment in the URL.
  const flip = (info && info.flip != null) ? info.flip : parseLichessFlip(tabUrl);
  const meta = { url: `https://lichess.org/${gameId}`, gameId, flip };
  const perspective = cleanPerspective(info?.perspective);
  if (perspective) meta.perspective = perspective;
  return { pgn, meta, source: "active-tab-lichess" };
}
