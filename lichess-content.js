// lichess-content.js — reports the game ID, player information and board orientation.
// The replay PGN and moves provide a fallback if the Lichess export fails.

console.log("[Chess Analyzer] lichess content script active on", location.href);

// A plain content script can't import browser-compat.js, so inline the same fallback: Firefox's
// `browser.*` is Promise-native, Chrome's `chrome.*` only gained Promise support under MV3.
const browserAPI = typeof browser !== "undefined" ? browser : chrome;

// 8-char first-path segments that are routes, not games.
const RESERVED = /^(training|analysis|practice|streamer|tournament|broadcast)$/i;

// ---- Game id ----------------------------------------------------------------
// Current URLs use /game/<id>; older links use /<id>. Both may carry a player token
// or a trailing /black, /white or /analysis segment. Keep in sync with lichess.js.
function firstPathId(pathname = location.pathname) {
  const seg = pathname.replace(/^\/+/, "").replace(/^game\//, "").split("/")[0] || "";
  if (/^(?:[A-Za-z0-9]{8}|[A-Za-z0-9]{12})$/.test(seg) && !RESERVED.test(seg)) return seg.slice(0, 8);
  return null;
}
function readPageData() {
  try {
    return JSON.parse(document.getElementById("page-init-data")?.textContent || "null")?.cfg?.data;
  } catch { return null; }
}
function detectGameId() {
  // Read the current path first: head metadata can lag behind SPA navigation.
  const hasBoard = document.querySelector(".round__app, main.round, main.analyse, .analyse__board, cg-container");
  if (hasBoard) {
    const id = firstPathId();
    if (id) return id;
  }
  // Metadata can identify the game when the page path is unavailable.
  const og = document.querySelector('meta[property="og:url"]')?.getAttribute("content");
  if (og) {
    try {
      const url = new URL(og);
      const id = /^(www\.)?lichess\.org$/i.test(url.hostname) && firstPathId(url.pathname);
      if (id) return id;
    } catch { /* missing or malformed metadata: try embedded game data below */ }
  }
  // Lichess's JSON boot data is independent of its game-page URL scheme. Only
  // read the actual round/replay game, never study chapters or puzzle links.
  if (hasBoard) {
    const id = readPageData()?.game?.id;
    if (typeof id === "string" && /^[A-Za-z0-9]{8}$/.test(id) && !RESERVED.test(id)) return id;
  }
  return null;
}

// ---- Board perspective ------------------------------------------------------
// Which colour sits at the bottom is the viewer's POV — and Lichess orients a game you played to
// your own colour. Chessground tags the board wrap with orientation-white / orientation-black, so
// that class is the most reliable read; a /black|/white URL segment is the fallback. This is what
// fixes opening a game you played as Black and finding the opponent seated at the bottom.
// Tri-state: true (Black at bottom) / false (White) / null (unknown → defer to the username match).
function detectFlip() {
  const board = detectBoardFlip();
  if (board != null) return board;
  if (/\/black(?:\/|$)/i.test(location.pathname)) return true;
  if (/\/white(?:\/|$)/i.test(location.pathname)) return false;
  const orientation = readPageData()?.orientation;
  if (orientation === "black") return true;
  if (orientation === "white") return false;
  return null;
}

// ---- Identity: who is signed in, and who sits at the bottom -------------------
// Each read is an ordered list of independent sources. The background combines them with
// recorded game history (lib/identity.js), so a Lichess markup change falls back gracefully.
// KEEP the name rule in sync with accountName() in lib/identity.js.
const ACCOUNT_RE = /^[\w-]{2,30}$/;
const NOT_A_NAME = /^(white|black|anonymous|guest|computer|stockfish|player|opponent)$/i;
function cleanAccount(value) {
  const name = String(value ?? "").trim();
  return ACCOUNT_RE.test(name) && !NOT_A_NAME.test(name) ? name : "";
}
function nameFromProfileHref(href) {
  const m = String(href || "").match(/\/@\/([\w-]{2,30})(?:[/?#]|$)/);
  return m ? cleanAccount(m[1]) : "";
}
// Lichess renders <body data-username="Name" data-user="name"> for a signed-in user, plus the
// #user_tag header button holding the same name.
function detectAccount() {
  const body = document.body;
  const sources = [
    ["body-username", body?.dataset?.username],
    ["user-tag", document.querySelector("#user_tag")?.textContent],
    ["body-user", body?.dataset?.user],
  ];
  for (const [via, value] of sources) {
    const name = cleanAccount(value);
    if (name) return {name, via};
  }
  return null;
}
// true / false when the page clearly shows either state, null when it can't be told.
function detectSignedIn() {
  // (.dasher alone is not proof: signed-out visitors get an anonymous dasher too.)
  if (detectAccount() || document.querySelector("#user_tag")) return true;
  if (document.querySelector("a.signin, .signin.button")) return false;
  return null;
}
// The player in the bottom seat: the bottom player block (round and replay views), then
// Lichess's own boot data for the viewer's side. The background cross-checks this name against
// the board orientation and the PGN players, so a wrong read is discarded, not believed.
function detectBottomPlayer() {
  for (const sel of [".ruser-bottom", ".analyse__player_bottom", "[class*='ruser-bottom']", "[class*='player_bottom']"]) {
    let el = null;
    try { el = document.querySelector(sel); } catch { continue; }
    if (!el) continue;
    const link = el.matches("a[href*='/@/']") ? el : el.querySelector("a[href*='/@/']");
    const name = nameFromProfileHref(link?.getAttribute("href"));
    if (name) return name;
  }
  const player = readPageData()?.player;
  const orientation = detectBoardFlip();
  const color = player?.color === "black" ? true : player?.color === "white" ? false : null;
  if (color != null && color === orientation) return cleanAccount(player?.user?.username || player?.user?.name);
  return "";
}
// Orientation of the rendered board itself, ignoring URL hints (true = Black at the bottom).
// Finished games open in the analysis view, which has no bottom player block: there this
// orientation is the only bottom-player read. Prefer the main board over any mini-boards.
function detectBoardFlip() {
  const wrap = document.querySelector(".round__app .cg-wrap, .analyse__board .cg-wrap, main .cg-wrap") || document.querySelector(".cg-wrap");
  if (wrap?.classList.contains("orientation-black")) return true;
  if (wrap?.classList.contains("orientation-white")) return false;
  return null;
}
function detectPerspective() {
  const account = detectAccount();
  return {account: account?.name || "", signedIn: detectSignedIn(), bottom: detectBottomPlayer(), boardFlip: detectBoardFlip()};
}
// Report the signed-in account once per page so the extension still knows you if this markup
// changes later. Retried once in case the header renders late.
let accountReported = false, accountWarned = false;
function reportAccount() {
  if (accountReported) return;
  const account = detectAccount();
  if (!account) {
    if (detectSignedIn() && !accountWarned) {
      accountWarned = true;
      console.warn("[Chess Review] Lichess shows a signed-in user but the username couldn't be read — update detectAccount() in lichess-content.js. Game history still identifies you.");
    }
    return;
  }
  accountReported = true;
  try { Promise.resolve(browserAPI.runtime.sendMessage({type:"accountSeen", site:"lichess", name:account.name, via:account.via})).catch(() => {}); } catch {}
}
reportAccount();
setTimeout(reportAccount, 3000);

// Replay pages include a complete PGN even before their move-list JavaScript
// renders. Prefer it over reconstructed SAN so ratings, result and setup survive
// when the export endpoint redirects to signup or the move-list markup changes.
function readPagePgn() {
  const pgn = document.querySelector(".analyse__underboard .pgn")?.textContent?.trim();
  return pgn && /^\[Event\s+"/.test(pgn) ? pgn : null;
}

// ---- Move list (DOM fallback if the API can't be reached) -------------------
// Round view uses changing custom tag names. The stable .round__app app container
// holds move numbers, SAN tokens and the result; retain the older markup fallback.
// Analysis view: <div class="tview2">… <move><san>e4</san></move> …</div>
const RESULT_RE = /^(1-0|0-1|1\/2-1\/2|½-½|\*)$/;
const SAN_RE = /^(?:O-O(?:-O)?|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?)[+#]?[!?]*$/;
function readMovetext() {
  // Round view — a flat list of SAN tokens in document order.
  let sans = [...document.querySelectorAll(".round__app app > *")]
    .map((n) => (n.textContent || "").trim())
    .filter((t) => SAN_RE.test(t));
  if (sans.length < 2) sans = [...document.querySelectorAll("l4x kwdb")]
    .map((n) => (n.textContent || "").trim())
    .filter((t) => t && !RESULT_RE.test(t));
  // Analysis view — SAN sits in <san> (or directly in <move>).
  if (sans.length < 2) {
    sans = [...document.querySelectorAll(".tview2 move")]
      .map((n) => (n.querySelector("san")?.textContent || n.textContent || "").trim())
      .filter((t) => t && !RESULT_RE.test(t) && !/^\d+\.?$/.test(t));
  }
  if (sans.length < 2) return null;
  // Re-number into standard movetext so the PGN parser is happy.
  let out = "", n = 1;
  for (let i = 0; i < sans.length; i += 2) {
    out += `${n}. ${sans[i]} ${sans[i + 1] ? sans[i + 1] + " " : ""}`;
    n++;
  }
  return out.trim();
}

// ---- Share link: a Lichess URL with #gambit=<base64 PGN+meta>. Same scheme as content.js, so a
// shared analysis whose carrier is a Lichess game opens directly here too.
function b64decode(b64) {
  const bin = atob(b64);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
const sharedInFlight = new Set();
async function handleShareFragment() {
  const m = location.hash.match(/[#&]gambit=([^&]+)/);
  if (!m || sharedInFlight.has(m[1])) return;
  const fragment = location.hash;
  sharedInFlight.add(m[1]);
  try {
    const payload = JSON.parse(b64decode(decodeURIComponent(m[1])));
    if (!payload || !payload.pgn) return;
    const result = await browserAPI.runtime.sendMessage({ type: "openShared", payload });
    if (result?.ok && location.hash === fragment) {
      history.replaceState(history.state, "", location.pathname + location.search);
    }
  } catch (e) {
    console.warn("[Chess Review] share link retained; retry by reloading the page", e);
  } finally { sharedInFlight.delete(m[1]); }
}
// ---- Shared player profile: #p=<compressed profile>. Handed to the background to decode locally.
const profileInFlight = new Set();
async function handleProfileFragment() {
  const m = location.hash.match(/[#&]p=([^&]+)/);
  if (!m || profileInFlight.has(m[1])) return;
  const fragment = location.hash;
  profileInFlight.add(m[1]);
  try {
    const result = await browserAPI.runtime.sendMessage({ type: "openProfile", encoded: m[1] });
    if (result?.ok && location.hash === fragment) history.replaceState(history.state, "", location.pathname + location.search);
  } catch (e) {
    console.warn("[Chess Review] profile link retained; retry by reloading the page", e);
  } finally { profileInFlight.delete(m[1]); }
}
handleProfileFragment();
window.addEventListener("hashchange", handleProfileFragment);
handleShareFragment();
window.addEventListener("hashchange", handleShareFragment);
setTimeout(handleShareFragment, 1200);

// ---- Post-game controls: inject "Analyze with Chess Review" button ---------
// When a game ends, Lichess shows .rcontrols .follow-up with Rematch / New opponent / Analysis
// board (all class "fbt", stacked). We add a matching fbt button just beneath "Analysis board"
// that fires the same analysis flow as the toolbar icon (background's freeGameReview handler).
const LI_REVIEW_LABEL = "Analyze with Chess Review";
function setReviewLabel(label, source) {
  const preview = globalThis.ChessReviewButtonPreview;
  if (preview?.setLabel) preview.setLabel(label, source);
  else label.textContent = source;
}

// Redundancy: DOM selectors live in LI as ORDERED fallback lists (current markup first → looser
// fallbacks), so behaviour is unchanged today and a future Lichess class rename has a single place to
// fix. Lichess classes (.fbt, .rcontrols, .follow-up) are long-stable, but we still degrade gracefully
// and warn once if a post-game state is detected without a place to inject. Either way the toolbar
// icon / Ctrl+Shift+Y run the same analysis regardless of the DOM.
const LI = {
  // The post-game controls row holding Rematch / New opponent / Analysis board.
  followUp: [".rcontrols .follow-up", ".follow-up", "[class*='follow-up']"],
  // The "Analysis board" link we sit beneath (the only <a class="fbt"> in the row). If it's gone we
  // append to the row instead — placement degrades, the button still works.
  analysisLink: ["a.fbt"],
  // Post-game signal that does NOT depend on the follow-up class (these buttons keep their own
  // classes), so we can tell "game over, should have injected" from "mid-game" for the warning.
  postGame: ["[class*='rematch']", "[class*='new-opponent']"],
};

// First element matching any selector in the list (most-specific/most-stable → loosest).
function firstEl(root, selectors) {
  for (const sel of selectors) {
    let el = null;
    try { el = root.querySelector(sel); } catch { /* bad/unsupported selector → next */ }
    if (el) return el;
  }
  return null;
}

// One-shot warning when post-game controls are present but we couldn't place the button.
let liWarned = false;
function warnMarkupChanged() {
  if (liWarned) return;
  liWarned = true;
  console.warn(
    "[Chess Analyzer] post-game controls detected but the in-page button couldn't be placed — Lichess " +
    "markup may have changed. The toolbar icon and Ctrl+Shift+Y still run the review; update the LI selectors in lichess-content.js."
  );
}

// Load the logo as a data: URL. Lichess's CSP (img-src 'self' blob: data: *) blocks
// chrome-extension:// images, but allows data:. The fetch runs in the content script's isolated
// world (not bound by the page CSP), then we hand the <img> a data: URL it's allowed to render.
// Fetched once and reused.
let logoDataUrlPromise = null;
function getLogoDataUrl() {
  if (!logoDataUrlPromise) {
    logoDataUrlPromise = fetch(browserAPI.runtime.getURL("icons/icon.png"))
      .then((r) => r.blob())
      .then((b) => new Promise((res) => {
        const fr = new FileReader();
        fr.onload = () => res(fr.result);
        fr.onerror = () => res(null);
        fr.readAsDataURL(b);
      }))
      .catch(() => null);
  }
  return logoDataUrlPromise;
}

function setReviewTitle(button, source) {
  const preview = globalThis.ChessReviewButtonPreview;
  if (preview?.setTitle) preview.setTitle(button, source);
  else if (source) button.title = source;
  else button.removeAttribute("title");
}

function resetLiReviewButton(btn, label) {
  btn.disabled = false;
  setReviewTitle(btn, "");
  setReviewLabel(label, LI_REVIEW_LABEL);
  globalThis.ChessReviewButtonPreview?.refresh();
}

function reviewPreviewContext() {
  const id = detectGameId();
  return {key:id ? 'lichess:' + id : null,flip:detectFlip()};
}

function injectLichessReviewButton(followUp) {
  // Leave any existing button alone — don't "self-heal" here: this runs on every DOM mutation and
  // would wipe the "Opening review…" cue a frame after a click (learned this on the chess.com side).
  if (followUp.querySelector(".chess-analyzer-review")) return;

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "fbt chess-analyzer-review";
  const analysisLink = firstEl(followUp, LI.analysisLink);
  const logo = document.createElement("img");
  logo.className = "chess-analyzer-review-logo";
  logo.alt = "";
  const mark = document.createElement('span'); mark.className = 'chess-analyzer-review-mark'; mark.setAttribute('aria-hidden','true'); mark.append(logo);
  const label = document.createElement("span");
  label.className = "chess-analyzer-review-label";
  setReviewLabel(label, LI_REVIEW_LABEL);
  btn.append(mark, label);
  globalThis.ChessReviewButtonPreview?.register(btn,label,reviewPreviewContext,browserAPI);
  getLogoDataUrl().then((url) => { if (url) logo.src = url; });

  btn.addEventListener("click", (event) => {
    event.stopPropagation();
    const key = reviewPreviewContext().key;
    delete btn.dataset.archiveMiss;
    btn.disabled = true;
    setReviewTitle(btn, "");
    // Stay busy until the bounded background operation settles.
    setReviewLabel(label, "Opening review…");
    const waiting = setTimeout(() => {
      if (btn.disabled && key === reviewPreviewContext().key) setReviewLabel(label, "Waiting for Lichess…");
    }, 2500);
    try {
      // After an extension reload the old content script loses its context — sendMessage throws
      // (Chrome) or rejects (Firefox), depending on when the context is invalidated.
      browserAPI.runtime.sendMessage({ type: "freeGameReview", gameKey: location.origin + location.pathname + location.search }).then((result) => {
        if (result?.ok || key !== reviewPreviewContext().key) resetLiReviewButton(btn, label);
        else {
          btn.disabled = false;
          if (key) btn.dataset.archiveMiss = key;
          setReviewLabel(label, "Couldn't open review — retry");
          setReviewTitle(btn, result?.error || "The extension didn't confirm opening the review. Reload the page and try again.");
          console.warn("[Chess Review]", btn.title);
        }
      }).catch(() => {
        btn.disabled = false;
        setReviewLabel(label, "Reload the page ↻");
      }).finally(() => {
        clearTimeout(waiting);
        globalThis.ChessReviewButtonPreview?.refresh();
      });
    } catch (e) {
      clearTimeout(waiting);
      btn.disabled = false;
      setReviewLabel(label, "Reload the page ↻");
      // An existing content script is detached when the extension is reloaded. It cannot
      // reconnect itself; the tab must load once more to receive the new script.
      console.info("[Chess Analyzer] The extension was updated. Reload this tab to reconnect the review button.");
      globalThis.ChessReviewButtonPreview?.refresh();
    }
  });

  // Place it directly beneath "Analysis board" (the only <a class="fbt"> in the row); if that link
  // isn't found, fall back to appending to the row so the button still appears.
  if (analysisLink) {
    analysisLink.insertAdjacentElement("afterend", btn);
  } else {
    followUp.appendChild(btn);
  }
  console.log("[Chess Analyzer] injected Lichess review button");
}

(function watchForFollowUp() {
  let warnTimer = null, followUpRoot = null, scheduled = false;
  const tryInject = () => {
    const followUp = firstEl(document, LI.followUp);
    followUpRoot = followUp;
    if (followUp) { injectLichessReviewButton(followUp); globalThis.ChessReviewButtonPreview?.refresh(); return; }
    globalThis.ChessReviewButtonPreview?.refresh();
    // No follow-up row found. If clear post-game controls are on screen, the markup likely changed —
    // recheck shortly (the row can lag the rest of the post-game UI), then warn once.
    if (firstEl(document, LI.postGame) && !warnTimer) {
      warnTimer = setTimeout(() => {
        warnTimer = null;
        if (firstEl(document, LI.postGame) && !firstEl(document, LI.followUp)) warnMarkupChanged();
      }, 4000);
    }
  };
  const relevantSelector = [...LI.followUp, ...LI.postGame].join(",");
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    const run = () => { scheduled = false; tryInject(); };
    if (document.hidden || typeof requestAnimationFrame !== "function") setTimeout(run, 32);
    else requestAnimationFrame(run);
  };
  const observer = new MutationObserver(records => {
    if (followUpRoot && !followUpRoot.isConnected) { schedule(); return; }
    for (const record of records) {
      if (record.target.closest?.(".chess-analyzer-review")) continue;
      if (followUpRoot?.contains(record.target) || [...record.addedNodes].some(node => node.nodeType === 1
        && (node.matches(relevantSelector) || node.querySelector(relevantSelector)))) { schedule(); return; }
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) tryInject(); });
  tryInject();
})();

browserAPI.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.type === "getGameInfo") {
    sendResponse({
      ok: true,
      site: "lichess",
      url: location.href,
      gameId: detectGameId(),
      flip: detectFlip(),       // user's board perspective (true = Black at bottom)
      perspective: detectPerspective(), // signed-in account + bottom player, for identity
      pgn: readPagePgn(),       // full replay PGN, including player/setup metadata
      movetext: readMovetext(), // DOM fallback if the API lookup fails
    });
    return true;
  }
  if (msg && msg.type === "getDomMoves") {
    sendResponse({ ok: true, moveListText: readMovetext() });
    return true;
  }
});
