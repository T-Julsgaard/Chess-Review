// analysis.js — Chess Review analysis page.
// Parses the PGN, runs Stockfish through the game and fills every panel with real
// data: eval bar/graph, accuracy, mistake classification, engine lines (MultiPV),
// opening (from the PGN), player/clock/result. Board + 2 piece styles + theme are selectable.

import { Chess } from "./lib/chess.js";
import { Engine } from "./engine/uci.js";
import { flagCodeForCountryId, countryNameForId } from "./flags.js";
import { BADGE_APPEARANCES, BADGE_FONTS, MOVE_GRADE_CONFIG, moveGrade, gradeText, gradeLabel, gradeSvg } from "./move-grades.js";
import { CATEGORY_SYMBOLS, CATEGORY_SYMBOL_OPTIONS, categoryBadgeSymbol, cleanBadgeSymbols } from "./lib/category-badges.js";
import { puzzleResultBadge } from "./lib/puzzle-badge.js";
import { CHECKMATE_BADGES, checkmateBadgeSvg, matedKingSquare, mateMark } from "./lib/mate-mark.js";
import { moveAnimationDuration, MOVE_ANIMATION_EASING } from "./lib/move-animation.js";
import { CATEGORY_LABEL_FONT, categoryLabelPng } from "./lib/category-label.js";
import { browserAPI as platformAPI } from "./browser-compat.js";
import { resetSettingsForRelease } from "./release-settings.js";
import { expectedPoints, SF19_OUTCOME } from "./lib/public-scoring.js";
import { calibratedReview, scoringEvidenceComplete, ratingEvidenceComplete, ratingSearchPlan } from "./lib/calibrated-review.js";
import { createRatingEstimates, createButton as ratingButton } from "./lib/rating-comparison.js";
import { gameStatistics, GAME_PHASES, criticalReply, CLEAR_WIN_CP } from "./lib/game-statistics.js";
import { PANEL_DESIGNS, panelDesign, normalizePanelDesigns } from "./lib/panel-designs.js";
import { UI_SETUPS, MODERN_LAYOUT } from "./lib/ui-setups.js";
import { createOverviewReveal } from "./lib/overview-reveal.js";
import { SIDES_DESIGNS, renderSidesOverview, sidesFill, sidesOrder } from "./lib/accuracy-sides.js";
import { createAccuracyNavigation } from "./lib/accuracy-navigation.js";
import { createReviewArchive } from "./lib/review-archive.js";
import { createLibraryImport } from "./lib/library-import.js";
import { trimLibrary } from "./lib/library-capacity.js";
import { brilliantMoves, needsBrilliants, brilliantEntries, moveLabel, pgnDate, imageFileName } from "./lib/brilliant-moves.js";
import { reviewButtonSummary } from "./lib/button-preview.js";
import { renderBrilliantImage, canvasPng } from "./lib/brilliant-image.js";
import { phasePerformance } from "./lib/phase-performance.js";
import { analyseCalibratedPosition, verifySf19Offer } from "./lib/calibrated-search.js";
import { loadLearningWorkspace, presentationFor } from "./lib/learning-loader.js";
import { mountLearningAnnouncement } from "./lib/learning-announcement.js";
import { panelScale, panelGroupBounds, scalePanelGroup, movePanelGroup } from "./lib/panel-layout.js";
import { fullHdReferenceLayout, viewportGrowth, sectionRailFitsBeside, SECTION_ROW_HEIGHT } from "./lib/full-hd-layout.js";
import { createScreenPreviewContext, loadScreenPreviewController } from "./lib/screen-previews.js";
import { rememberAnalyzedGame, historyGame, inferredPlayer, inferredPlayerProfile, PLAYER_HISTORY_KEY } from "./lib/player-history.js";
import { identityForGame, knownAccounts, IDENTITY_KEY } from "./lib/identity.js";
import { loadProfileWorkspace, loadProfileStory } from "./lib/profile-loader.js";
import { createReviewEffects } from "./lib/review-effects.js";
import { createSectionRail } from "./lib/section-rail.js";
import { explainMove, explanationPv } from "./lib/move-explanation.js";
import { assertReviewableVariant, variantByName } from "./lib/variant.js";
import { createMovePreview } from "./lib/move-preview.js";
import { createTranslator, loadLanguage, LANGUAGES, DEFAULT_LANGUAGE, LANGUAGE_STORAGE_KEY, isSupportedLanguage } from "./lib/i18n/index.js";
import { createWorkspaceLocalization, uiSource } from "./lib/i18n/workspace.js";

const reviewEffects = createReviewEffects(document);
const explanationPreview = createMovePreview();

const screenPreview = createScreenPreviewContext(location);
const blankLaunch = !location.hash;
// Previews use isolated storage and their actual iframe viewport at 100%.
const browserAPI = screenPreview ? {...platformAPI,storage:{...platformAPI.storage,local:screenPreview.storage}} : platformAPI;

/* ---------------- Opening book ----------------
 * Offline lookup table built from lichess-org/chess-openings (bundled in data/book.json).
 * Key = "epd" (the first 4 FEN fields: board, side, castling, en passant) → either
 * [eco, name] for a named theory position or 0 for "known, but unnamed".
 * Used for true book detection and opening naming in computeDerived(). */
let BOOK = null;
function epdOf(fen) { return fen.split(" ").slice(0, 4).join(" "); }
/** Look up a position in the book. Returns [eco, name] | 0 | undefined (not in book). */
function bookLookup(fen) { return BOOK ? BOOK[epdOf(fen)] : undefined; }
async function loadBook() {
  if (BOOK) return BOOK;
  try {
    const res = await fetch(browserAPI.runtime.getURL("data/book.json"));
    BOOK = (await res.json()).epd || {};
  } catch {
    BOOK = {}; // book missing/unreadable → fall back to pure engine classification
  }
  return BOOK;
}

/* ---------------- Public calibration ----------------
 * Published evidence, fitting definitions and reproduction commands live in
 * tools/calibration. Annotations are independent of numerical accuracy/rating. */
let CALIB = null;
let _calibrationPromise = null;
function validCalibration(data) {
  return data?.schema === "chess-review-public-calibration-v1" && typeof data.version === "string" && !!data.version
    && data.quality?.outcome?.schema === "human-outcome-v1" && Number.isFinite(data.quality.outcome.slopePerPawn) && data.quality.outcome.slopePerPawn > 0
    && data.quality?.choice?.schema === "human-choice-v1" && !!data.quality.candidateVersion
    && data.context?.model?.schema === "fullgame-equivalent-context-v1" && !!data.context.candidateVersion
    && data.context?.sf19?.model?.schema === "fullgame-equivalent-context-v1" && !!data.context.sf19.candidateVersion
    && ["sf18","sf19"].every(build => data.movesOnly?.[build]?.model && !!data.movesOnly[build].candidateVersion)
    && ["good","inacc","mistake","blunder"].every(key => Number.isFinite(data.clsWp?.[key]));
}
async function loadCalibration() {
  if (validCalibration(CALIB)) return CALIB;
  if (!_calibrationPromise) _calibrationPromise = (async () => {
    try {
      const response = await fetch(browserAPI.runtime.getURL("data/calibration.json"));
      if (!response.ok) throw Error("Analysis data resource failed");
      const data = await response.json();
      if (!validCalibration(data)) throw Error("Analysis data is invalid");
      CALIB = data; return data;
    } catch (cause) {
      CALIB = null;
      const error = Error("Required analysis data could not be loaded. Please retry analysis.");
      error.code = "CALIBRATION_DATA"; error.cause = cause; throw error;
    }
  })();
  const pending = _calibrationPromise;
  try {return await pending;} finally {if(_calibrationPromise === pending)_calibrationPromise = null;}
}

/* ---------------- Configuration ---------------- */
const GLYPH = { K: "♚", Q: "♛", R: "♜", B: "♝", N: "♞", P: "♟" };  // used for the move-list piece icons
const FEEDBACK_URL = "https://chromewebstore.google.com/detail/chess-review/pdbffcjdmcadihmnmenkadndbdbigfam";

const BOARD_THEMES = {
  // Display order: custom colors are prepended in visualSettings, then Honeywood.
  maple:   ["#e8cfa0", "#a4703c"],   // warm maple wood
  patina:  ["#f0dec6", "#487a78"],   // warm cream and aged teal
  lavender: ["#eae4f3", "#9580b3"], // soft purple
  emerald: ["#e4ead4", "#46683f"],   // deep forest green
  slate:   ["#dfe3e9", "#8a97a8"],
  mulberry: ["#eadbd4", "#985e73"], // rose clay and muted berry
  ocean:   ["#dbe7f3", "#6f8fb4"],
  reed:    ["#dce6db", "#958448"],   // pale mint and olive ochre
  walnut:  ["#efd8b6", "#b48764"],
  ink:     ["#b9bdc6", "#474c57"],
  dusk:    ["#eadfbd", "#526b8c"],   // warm ivory and evening blue
  coral:   ["#f7dfca", "#c8835a"],   // warm terracotta
  green:   ["#e9edcc", "#6f9c54"],
  plum:    ["#e8dfca", "#6d5c79"],   // parchment and smoky aubergine
  porcelain: ["#f1eee6", "#64849a"], // warm cream and muted blue
};
// Display names are separate from persisted keys so existing board preferences keep working.
const BOARD_THEME_LABEL = { green: "Meadow", walnut: "Hazel", slate: "Mist", ocean: "Harbor",
  ink: "Graphite", maple: "Honeywood", emerald: "Forest", coral: "Terracotta", lavender: "Lavender",
  patina: "Patina", mulberry: "Mulberry", reed: "Reed", dusk: "Dusk", plum: "Plum", porcelain: "Porcelain" };
const ACCENTS = {
  "#7fb45f": { accent: "#7fb45f", strong: "#6aa14a", ink: "#11210a" },
  "#5a8bef": { accent: "#5a8bef", strong: "#4574db", ink: "#06122e" },
  "#d9a544": { accent: "#d9a544", strong: "#c4902f", ink: "#2a1c05" },
};
// Display names are independent of stored classification keys and scoring rules.
// Annotation names and colors stay independent of move grades.
// Move glyphs share one renderer for numerical grades and category notation.
const QUALITY = {
  brilliant: { name: "Brilliant",  color: "var(--q-brilliant)" },
  great:     { name: "Great",      color: "var(--q-great)" },
  best:      { name: "Best",       color: "var(--q-best)" },
  excellent: { name: "Excellent",  color: "var(--q-excellent)" },
  good:      { name: "Good",       color: "var(--q-good)" },
  book:      { name: "Book",       color: "var(--q-book)" },
  inacc:     { name: "Inaccuracy", color: "var(--q-inacc)" },
  mistake:   { name: "Mistake",    color: "var(--q-mistake)" },
  miss:      { name: "Miss",       color: "var(--q-miss)" },
  blunder:   { name: "Blunder",    color: "var(--q-blunder)" },
};
const QUALITY_ORDER = ["brilliant","great","best","excellent","good","book","inacc","mistake","miss","blunder"];
const BADGE_LABEL_STYLES = {
  off: { name: "Off", description: "Keep the board quiet" },
  editorial: { name: "Editorial", description: "Warm serif · fine rules" },
  studio: { name: "Studio", description: "Crisp type · graphite" },
  soft: { name: "Soft", description: "Rounded type · gentle tint" },
  minimal: { name: "Minimal", description: "Small type · subtle accent" },
  original: { name: "Expressive", description: "Illustrated lettering · pop" },
};
function badgeLabelStyle(value = S.settings.badgeTooltip) {
  // Preserve the former on/off choice when upgrading saved preferences.
  if (value === true) return "original";
  return Object.hasOwn(BADGE_LABEL_STYLES, value) ? value : "off";
}
// The move-quality page keeps the complete category list, with Book last.
const QBREAK_FULL = ["brilliant","great","best","excellent","good","inacc","mistake","miss","blunder","book"];
const QBREAK_SUMMARY = ["brilliant","great","best","inacc","mistake","miss","blunder"];
const ACCURACY_PAGES = ['Accuracy', 'Move quality', 'Advanced'];
const NOTEWORTHY = new Set(["brilliant","great","inacc","mistake","miss","blunder"]);
// Explanation for each category (shown as a tooltip in the accuracy panel). The classifier
// (computeDerived → classifyMove) works on the engine's eval in PAWNS: "loss" is how much the
// eval drops after your move vs. the best continuation; a "sacrifice" is a real, voluntary
// give-up of material (not a recapture/trade), detected on the board.
const QUALITY_DESC = {
  brilliant: "A sound piece sacrifice that matters to the position. Stockfish may check another move in the background before awarding Brilliant.",
  great:     "An only-good move that capitalises on the opponent's mistake or blunder.",
  best:      "Exactly the engine's top move — the best possible move in the position (also shown for forced, only-legal moves).",
  excellent: "An alternative nearly as strong as the engine's top move: loses less than 2 percentage points in estimated winning chances, or begins or preserves a forced mate.",
  good:      "A small loss of estimated winning chances (2–5 percentage points), or a move that takes longer to deliver a forced mate.",
  book:      "A known opening move — the resulting position is in the bundled opening book.",
  inacc:     "A loss of about 5–10 percentage points in estimated winning chances. Context can turn a slip into a Mistake or Miss instead.",
  mistake:   "A loss of about 10–20 percentage points in estimated winning chances, or a move that gives away a clear advantage or hands one to the opponent.",
  miss:      "Missed chance: the opponent erred and you failed to punish it — or you let a forced mate slip.",
  blunder:   "A loss of at least 20 percentage points in estimated winning chances, or a severe forced-mate error. Special cases such as a missed opportunity can receive another label.",
};
// The language choice is stored separately from review settings.
let i18n = createTranslator(DEFAULT_LANGUAGE);
let workspaceLocalization;
const settingsText = (text, context) => i18n.text(text, context);
const settingsFormat = (template, ...args) => i18n.format(template, ...args);
// Explanations for the accuracy and elo numbers (shown as a tooltip like the categories).
const ACCURACY_INFO = "Both engines use the published public-data move-quality model, calibrated with SF18 at depth 16, hash 16 MB and maximum strength. SF19 Lite applies the same model to its fixed-node evaluations. Custom settings still produce accuracy estimates, with less validation. Forced moves are excluded and opening moves are included. Annotations do not alter accuracy. Scores are estimates, not official platform scores.";
// Explanations for the engine settings (shown on hover, same tooltip as the accuracy panel).
const ENGINE_INFO = {
  classifyLines: "Two or three lines enable Great moves. With two lines, Stockfish 19 Lite checks them in the background. Accuracy and rating scores stay unchanged.",
  engineDepth:   "How many plies (half-moves) deep Stockfish searches each position. Higher depth gives more accurate evaluations and fewer false mistakes, but takes longer.",
  engineWorkers: "Number of Stockfish instances analysing positions in parallel. The default uses available CPU cores, up to four workers. Your selection is respected; if a worker fails to start, the review continues with the workers that did start. Search depth and scoring settings stay the same.",
  fastAnalysis:  "Trades quality for speed: the classification pass uses fewer engine lines. ~1.3×/1.6× faster, but evals shift slightly and clean games can pick up a few false inaccuracies.",
  enginePath:    "Stockfish 19 Lite is the default. Switching engines reanalyzes this game and uses the selected engine’s rating models. Both engines run locally.",
  engineSkill:   "Caps the engine's playing strength (Stockfish 'Skill Level'). Max (20) = full strength. Lower values play deliberately weaker — useful for more human-like suggestions.",
  engineHash:    "Recommended: 16 MB for most reviews (the default). Try 32–64 MB for deeper analysis if your computer has spare memory. Each parallel worker uses its own hash table, so memory use is roughly Hash × Workers.",
};
// Move-specific glyphs use the shared vector renderer; summary glyphs show an
// illustrative midpoint and expose the full category range to assistive tools.
function gradeBadge(cls, score, className, attrs = {}, example = false) {
  const label = gradeLabel(cls, score, categoryName(cls), example, S.settings);
  return el("span", { class: className + " grade-badge", role: "img", "aria-label": label,
    "data-grade": cls === "book" ? "book" : gradeText(score, true),
    "data-badge-category": cls, "data-score": Number.isFinite(score) ? score : "",
    "data-example": String(example), "data-render-key": badgeRenderKey(cls, score, example), ...attrs,
    html: gradeSvg(cls, score, categoryName(cls), example, S.settings).replace('role="img"', 'aria-hidden="true"'),
  });
}
function badgeRenderKey(cls, score, example) {
  return JSON.stringify([cls, score, example, categoryName(cls), S.settings.badgeFont,
    categoryBadgeSymbol(cls, S.settings), S.settings.badgeAppearance]);
}
function activeMoveGrade() {
  return S.analysisMode ? activePos().moveGrade : S.moveGrades[S.idx];
}
function updateGradeBadge(node, cls, score, example = false) {
  const key = badgeRenderKey(cls, score, example);
  if (node.dataset.renderKey === key) return;
  const next = cls === "book" ? "book" : gradeText(score, true);
  node.dataset.grade = next;
  node.dataset.score = Number.isFinite(score) ? score : "";
  node.dataset.renderKey = key;
  const label = gradeLabel(cls, score, categoryName(cls), example, S.settings);
  node.setAttribute("aria-label", label);
  if (node.hasAttribute("title")) node.title = label;
  node.replaceChildren(gradeBadge(cls, score, "", {}, example).firstElementChild);
}
function refreshBadgeAppearance() {
  if (badgeLabelStyle() === "off") hideBoardBadgeTip();
  hideQTip();
  for (const layer of document.querySelectorAll(".mate-badge-layer")) {
    const badge = layer.querySelector(".mate-badge");
    if (badge) {
      layer.dataset.badgeKey = checkmateBadgeSvg(S.settings);
      badge.replaceChildren(document.createRange().createContextualFragment(layer.dataset.badgeKey));
    }
  }
  for (const node of document.querySelectorAll(".grade-badge")) {
    if (!Object.hasOwn(QUALITY, node.dataset.badgeCategory)) continue;
    updateGradeBadge(node, node.dataset.badgeCategory,
      node.dataset.score === "" ? null : Number(node.dataset.score), node.dataset.example === "true");
    node.removeAttribute("title");
  }
  for (const node of document.querySelectorAll(".qb.dot")) {
    node.removeAttribute("title");
  }
}
const PIECE_STYLES = ["image","merida"];
// Persisted "image" selects Cburnett; both remaining sets are bundled GPLv2+ SVGs.
const PIECE_STYLE_LABEL = { image: "Cburnett", merida: "Merida" };
const CATEGORY_NAME_LIMIT = 24;
function cleanCategoryName(value) {
  return typeof value === "string"
    ? Array.from(value.replace(/[\u0000-\u001f\u007f]/g, " ").trim().replace(/\s+/g, " ")).slice(0, CATEGORY_NAME_LIMIT).join("")
    : "";
}
function categoryName(cls) {
  return cleanCategoryName(S.settings.categoryNames?.[cls]) || QUALITY[cls]?.name || "";
}
// Replace category vocabulary before filling coach tokens, so user names never become tokens.
// A single pass also prevents one custom name from being replaced by another category's alias.
function categoryText(text) {
  const names = QUALITY_ORDER.filter(k => categoryName(k) !== QUALITY[k].name);
  if (!names.length) return text;
  const byName = new Map(names.map(k => [QUALITY[k].name.toLowerCase(), categoryName(k)]));
  const pattern = names.map(k => QUALITY[k].name).sort((a, b) => b.length - a.length).join("|");
  return text.replace(new RegExp("\\b(" + pattern + ")\\b", "gi"), match => byName.get(match.toLowerCase()));
}
// "image" = real piece images (cburnett). Filenames per piece+color (l=white, d=black).
// Bundled high-quality SVG piece sets (from Lichess; GPLv2+). Maps a piece-style key to its folder
// under pieces-img/<set>/<code>.svg, where <code> is e.g. wK / bN (white King, black kNight). SVG =
// crisp at any board size.
const BUNDLED_PIECE_SETS = { image: "cburnett", merida: "merida" };
// Saved board preferences migrate to supported flat-color palettes.
const REMOVED_BOARD_THEMES = {
  chesscom: "maple",
  kada_green: "green", kada_sand: "walnut", kada_amber: "maple",
  kada_clay: "coral", kada_wood: "maple",
};
function migrateVisualAssetSettings(settings) {
  let changed = false;
  if (settings.reviewMode === "encore") { settings.reviewMode = "dopamine"; changed = true; }
  if (settings.accent === "#c77edb") {
    settings.accent = "#7fb45f";
    changed = true;
  }
  const labelStyle = badgeLabelStyle(settings.badgeTooltip ?? "off");
  if (settings.badgeTooltip !== labelStyle) {
    settings.badgeTooltip = labelStyle;
    changed = true;
  }
  const symbols = cleanBadgeSymbols(settings.badgeSymbols);
  if (JSON.stringify(settings.badgeSymbols) !== JSON.stringify(symbols)) {
    settings.badgeSymbols = symbols; changed = true;
  }
  if (!Object.hasOwn(BADGE_APPEARANCES, settings.badgeAppearance)) {
    settings.badgeAppearance = "solid"; changed = true;
  }
  if (!Object.hasOwn(CHECKMATE_BADGES, settings.checkmateBadge)) {
    settings.checkmateBadge = "slab"; changed = true;
  }
  // Upgrade the former default once; explicit selections of other fonts survive.
  // badgeDecimals identifies legacy settings and is removed below.
  if (settings.badgeFont === "original" && Object.hasOwn(settings, "badgeDecimals")) {
    settings.badgeFont = "spacemono";
    changed = true;
  }
  if (!PIECE_STYLES.includes(settings.pieceStyle)) {
    settings.pieceStyle = "image";
    changed = true;
  }
  const replacement = REMOVED_BOARD_THEMES[settings.boardTheme];
  if (replacement) {
    settings.boardTheme = replacement;
    changed = true;
  }
  // Remove obsolete visual preferences and source artwork metadata from older versions.
  for (const key of ["ccPieceSet", "ccPieceUrlTemplate", "ccPieceUrlMap", "ccBoardTheme", "ccBoardUrl", "badgeFlicker", "badgeDecimals"]) {
    if (Object.hasOwn(settings, key)) {
      delete settings[key];
      changed = true;
    }
  }
  return changed;
}

// Preserve the original CPU-based default and explicit worker choices. Missing
// or approximate memory hints do not prove that a working pool needs shrinking.
// Recover from actual startup failures below instead of preemptively slowing it.
function engineWorkerCount(requested = null, positions = Infinity,
  hardware = typeof navigator === "undefined" ? {} : navigator) {
  const cores = Number(hardware.hardwareConcurrency);
  const defaults = Math.max(1, Math.min(4,
    (Number.isFinite(cores) && cores >= 1 ? Math.floor(cores) : 4) - 1));
  const value = requested == null ? defaults : Number(requested);
  const desired = Number.isFinite(value) ? Math.max(1, Math.min(8, Math.floor(value))) : defaults;
  return Math.max(1, Math.min(desired, positions));
}

const DEFAULT_SETTINGS = {
  ...Object.fromEntries(PANEL_DESIGNS.map(design => [design.setting, design.default])),
  categoryNames: {},
  layoutGridSize: 16,
  uiSetup: "custom", uiSetupBase: "", // Custom retains its starting preset for resets.
  theme: "dark", accent: "#7fb45f", accentCustom: "#9b72d0", density: "compact",
  evalView: "both", mlStyle: "rows", badgeStyle: "icon", badgeScale: 1,
  badgeFont: "spacemono", badgeTooltip: "off", badgeSymbols: {}, badgeAppearance: "solid", checkmateBadge: "slab",
  // Eval-graph look (see renderGraph), eval-BAR look (see renderEvalBar) and the Insight-panel text size (px).
  graphStyle: "area", barStyle: "flat2", insightFont: 16, nativeSizingVersion: 1,
  // Board coordinate labels (the a–h / 1–8 ticks in the squares' corners): on/off + size in px.
  showCoords: true, coordSize: 12,
  // App background: "color" (a tone picked with the HSL sliders), a bundled preset (slate / olive
  // = "Dark", a fixed near-black tone), or "custom" (uploaded). bgFit is "cover" (stretched) or "tile" (repeated
  // at bgTile size). bgCustom holds the uploaded data URL. bgHue/Sat/Light define the "color" tone.
  // Default = a near-black neutral colour tone (HSL 0/0/8).
  bg: "color", bgFit: "tile", bgTile: "large", bgCustom: null,
  bgHue: 0, bgSat: 0, bgLight: 8,
  // Portrait used in Review. Opponents in Learn have their own voices.
  coach: "old_soviet",
  // Until explicitly chosen, preserve Dopamine's explanations and Normal's plain replies.
  coachEngineReplies: null,
  // Start with Honeywood (persisted as "maple") and bundled Cburnett pieces.
  boardTheme: "maple", pieceStyle: "image", sound: true,
  reviewMode: "normal",
  // Master volume (0–100) applied to every sound the extension plays.
  soundVolume: 50,
  puzzleSuccessSound: "soft-retro",
  puzzleIncorrectSound: "default",
  // Custom board colours (used when boardTheme === "custom" — the colour-picker chip, shown first).
  boardCustomLight: "#f9f9f9", boardCustomDark: "#e1a652",
  // Per-event sound mapping + knobs (see FX_SOUNDS / SOUND_EVENTS).
  // snd is a choice id, "default" or "none"; pitch in semitones; speed multiplier; volume 0–100.
  soundFx: {
    move:    { snd: "default", pitch: 0, speed: 1, volume: 100 },
    capture: { snd: "default", pitch: 0, speed: 1, volume: 100 },
    check:   { snd: "default", pitch: 0, speed: 1, volume: 100 },
    castle:  { snd: "default", pitch: 0, speed: 1, volume: 100 },
    puzzleSuccess: { pitch: 0, speed: 1, volume: 100 },
    puzzleIncorrect: { pitch: 0, speed: 1, volume: 100 },
    runStart: { volume: 100 },
  },
  // Best-move arrow (the engine's recommendation in the current position)
  bestArrow: true, bestArrowColor: "#85ae4a", arrowOpacity: 0.65, arrowShaft: 0.2, arrowHead: 0.4,
  // The opponent's best move as if it were their turn.
  showThreat: false, threatArrowColor: "#E89B3C",
  // Move animation (sliding piece on single-step navigation). 1 = slow, 10 = fast.
  moveAnim: true, animSpeed: 7,
  // Interface transitions stay enabled when individual piece slides are off.
  uiAnim: true,
  // Fit Engine to its lines by default, sharing spare height with Accuracy.
  engineAutoHeight: true,
  learningTransition: "morph3",
  // Player profile: default period, engine-sample budget and whether games against bots count.
  profilePeriod: "year", profileBudget: "standard", profileIncludeBots: false,
  // Which games the profile counts (the gear in its header, lib/profile/filters.js): one colour, rated only,
  // no games under 10 moves, and opponents left out per account ({"chesscom:name": ["friend"]}).
  profileColor: "all", profileRatedOnly: false, profileSkipShort: false, profileExcludedOpponents: {},
  // Accuracy check that runs by itself after a profile is built: depth (off/fast/balanced/deep) and which games.
  profileDepth: "fast", profileSample: "all",
  // Display the selected analysis lines; the panel's +/− changes that same selection.
  // The batch checks alternatives before finishing. Panel edits can also request them later.
  // Default SF18 searches match the published depth16/Hash16 quality model.
  engineLines: 2, engineDepth: 16, enginePath: "sf19lite", engineHash: 16, engineSkill: 20,
  // Parallel analysis workers: independent single-threaded Stockfish instances that pull
  // positions from a shared queue. Each position is still searched identically (cold, same
  // depth/lines), so results are unchanged — only the wall-clock is parallelized. Default ≈
  // (CPU cores − 1), capped at 4. Manual selections are respected.
  engineWorkers: engineWorkerCount(),
  // Extra lines serve annotation and candidate inspection. Calibrated SF18 scores use one line.
  classifyLines: 2,
  // Legacy fast-analysis settings no longer change the number of lines.
  fastAnalysis: false, fastLines: 3,
  // --- Move-classification thresholds (pawns of eval lost). The category logic (classifyMove /
  // getStandardRating) reads these live, so tweaking them re-labels the game WITHOUT re-analysing. ---
  clsGood: 0.4,        // eval lost ≥ this → at best "Good"
  clsInacc: 0.8,       // eval lost ≥ this → "Inaccuracy"
  clsBlunder: 4.0,     // eval lost ≥ this → "Blunder"
  clsClearAdv: 2.0,    // a "clear advantage" is this many pawns (drives Mistake / Miss / Great context)
  clsMistakeLoss: 1.2, // minimum eval lost for a move to count as a Mistake / a punishable slip
  clsMissTol: 0.5,     // how close to giving back the whole advantage still counts as a Miss
  ratingMode: "context",
  // Metric ids starred on the Advanced page; they gather in a Starred group at the top.
  starredStats: [],
};
// Keys reset by "Reset engine defaults" (everything in the Engine tab), and their default values.
const ENGINE_SETTING_KEYS = [
  "engineDepth", "classifyLines", "engineLines", "engineWorkers", "enginePath", "engineHash", "engineSkill",
  "clsGood", "clsInacc", "clsBlunder", "clsClearAdv", "clsMistakeLoss", "clsMissTol",
];
// Two single-threaded builds; the app parallelizes positions across independent workers.
const ENGINE_BUILDS = { nnue: "engine/stockfish-nnue.js", sf19lite: "engine/stockfish-19-lite-single.js" };
const ENGINE_FALLBACK_ORDER = ["sf19lite", "nnue"];

function migrateEngineSettings(settings) {
  delete settings.devRatingView;
  settings.ratingMode = "context"; // Retire the shared Accuracy switch. Strength now lives in Advanced.
  if (settings.enginePath === "sf19") settings.enginePath = "sf19lite";
  if (!Object.hasOwn(ENGINE_BUILDS, settings.enginePath)) settings.enginePath = DEFAULT_SETTINGS.enginePath;
  for (const key of ['engineLines', 'classifyLines']) {
    if (settings[key] != null) settings[key] = normalizeEngineLineCount(settings[key]);
  }
  // Replace the former independent panel preference with the analysis count once.
  // Later additions or removals in the panel remain saved across reloads.
  if (!settings.analysisPanelLinesVersion) {
    settings.engineLines = settings.classifyLines ?? DEFAULT_SETTINGS.classifyLines;
    settings.analysisPanelLinesVersion = 1;
  }
}
// The engine panel shows up to this many candidate lines (searched on demand for the viewed position).
const ENGINE_MAX_LINES = 3;
function normalizeEngineLineCount(value) {
  const count = Number(value);
  return Number.isFinite(count) ? Math.max(1, Math.min(ENGINE_MAX_LINES, Math.trunc(count))) : 1;
}
// Best-move arrow color — a muted hint green.
const ARROW_COLOR = "#85ae4a";
// User arrow color — yellow/orange.
const USER_ARROW_COLOR = "#E89B3C";
// Default placement of the movable modules (free canvas). Saved per user.
// When LAYOUT_VERSION is bumped, saved layouts are reset to this default once.
// Responsive placement is the default. Custom layouts start from the current screen.
// These boxes preserve saved canvas coordinates and hidden-module fallback geometry.
// Automatic placement uses the responsive CSS grid at 100% browser zoom.
const LAYOUT_VERSION = 9;
// Exported panel placements, with the expanded Accuracy baseline and content scales.
const DEFAULT_LAYOUT = {
  board: { x: 350.1796861323378, y: 0, w: 853.9946785853867, h: 970.3540508500623, scale: 1.038922966648889 },
  evalbar: { x: 292, y: 60.25753206563556, w: 31.16768899946667, h: 847.7611407854935, scale: 1.038922966648889 },
  controls: { x: 1223.2642077838934, y: 855.2197936272515, w: 315.2415410516622, h: 54.913042634805684, scale: 1.0169081969408462 },
  coach: { x: 1609.5369298642804, y: 0, w: 195.24637381264242, h: 199.3140066004058, scale: 1.0169081969408462 },
  review: { x: 1231.3232769808528, y: 61.01449181645075, w: 618.607924839354, h: 137.03340107200881, scale: 1.0169081969408462 },
  moves: { x: 1229.3656569655382, y: 219.65217053922274, w: 305.07245908225383, h: 426.0845345182144, scale: 1.0169081969408462 },
  accuracy: { x: 1550.480058063144, y: 219.65217053922274, w: 298.9710099006087, h: 514.5555476520681, scale: 1.0169081969408462 },
  graph: { x: 1229.3656569655382, y: 659.9734198146091, w: 305.07245908225383, h: 181.0096590554706, scale: 1.0169081969408462 },
  engine: { x: 1550.480058063144, y: 748.4444329484627, w: 298.9710099006087, h: 181.00965905547062, scale: 1.0169081969408462 },
  learn: { x: 1550.480058063144, y: 943.6908067611051, w: 298.9710099006087, h: 54.913042634805684, scale: 1.0169081969408462 },
};
const GRIP_SVG = `<svg viewBox="0 0 12 12" width="12" height="12"><path d="M11 4 4 11M11 8 8 11" stroke="currentColor" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>`;
const HANDLE_SVG = `<svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor"><circle cx="5" cy="4" r="1.3"/><circle cx="11" cy="4" r="1.3"/><circle cx="5" cy="8" r="1.3"/><circle cx="11" cy="8" r="1.3"/><circle cx="5" cy="12" r="1.3"/><circle cx="11" cy="12" r="1.3"/></svg>`;
// Engine depth/lines are now controlled via S.settings (engineDepth/engineLines).
const LAYOUT_GRIDS = [[16, 'Standard'], [8, 'Fine'], [2, 'Extra fine']];
const MINW = 170;        // minimum module width (px)
const MINH = 56;         // minimum module height (px)
// Per-module floors that override MINW/MINH — the eval bar is a thin strip, so it may go narrow,
// and the coach portrait has no text to keep readable, so it may shrink to a small figure.
const MOD_MINW = { evalbar: 16, coach: 32 };
const MOD_MINH = { coach: 32 };
const modMinW = (key) => MOD_MINW[key] ?? MINW;
const modMinH = (key) => MOD_MINH[key] ?? MINH;

const ICONS = {
  chat: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11a8 8 0 0 1-8 8H5l-3 3V11a9.5 9.5 0 0 1 19 0Z"/><path d="M8 9h8M8 13h5"/></svg>`,
  cpu: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="12" height="12" rx="3"/><path d="M9 2v4m6-4v4M9 18v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4"/><rect x="10" y="10" width="4" height="4" rx="1"/></svg>`,
  sound: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m11 4-5 4H3v8h3l5 4V4Zm4 4a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/></svg>`,
  code: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16"/></svg>`,
  sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/></svg>`,
  moon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>`,
  flip: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3l4 4-4 4M21 7H7M7 21l-4-4 4-4M3 17h14"/></svg>`,
  image: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="m20.5 16-4.5-4.5-8.5 8"/></svg>`,
  share: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>`,
  gear: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>`,
  first: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h2v14H7zM19 5l-9 7 9 7z"/></svg>`,
  prev: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 5l-9 7 9 7z"/></svg>`,
  next: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5l9 7-9 7z"/></svg>`,
  last: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M15 5h2v14h-2zM5 5l9 7-9 7z"/></svg>`,
  play: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5l12 7-12 7z"/></svg>`,
  pause: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>`,
  bolt: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L4 14h6l-1 8 9-12h-6z"/></svg>`,
  trophy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h10v6a5 5 0 0 1-10 0V3ZM7 5H4v2a4 4 0 0 0 4 4M17 5h3v2a4 4 0 0 1-4 4M8 21h8M12 14v7"/></svg>`,
  chevron: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>`,
  book: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 0 1 2-2h6v16H6a2 2 0 0 0-2 2zM20 5a2 2 0 0 0-2-2h-6v16h6a2 2 0 0 1 2 2z"/></svg>`,
  library: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4v16M9 4v16M14 5l4 15M18.5 4.2 14 5"/></svg>`,
  info: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="7.6" r="0.4" fill="currentColor"/></svg>`,
  feedback: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z"/><path d="M8 10h8M8 14h5"/></svg>`,
  close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>`,
  palette: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.6-3.2 1.8 1.8 0 0 1 1.4-2.9h1a4 4 0 0 0 4-4C21 6.5 17 3 12 3Z"/><circle cx="7.5" cy="10" r=".8"/><circle cx="10" cy="6.8" r=".8"/><circle cx="14" cy="6.8" r=".8"/><circle cx="17" cy="10" r=".8"/></svg>`,
};

/* ---------------- DOM helper ---------------- */
function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === "class") n.className = v;
    else if (k === "html") n.innerHTML = v;
    else if (k === "style" && typeof v === "object") {
      for (const [sk, sv] of Object.entries(v)) {
        if (sk.startsWith("--")) n.style.setProperty(sk, sv);
        else n.style[sk] = sv;
      }
    } else if (k.startsWith("on") && typeof v === "function") n.addEventListener(k.slice(2).toLowerCase(), v);
    else if (v === true) n.setAttribute(k, "");
    else n.setAttribute(k, v);
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    n.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return n;
}
const icon = (name) => el("span", { style: { display: "contents" }, html: ICONS[name] || "" });
function feedbackLink(className, ...kids) {
  return el("a", { class: className, href: FEEDBACK_URL, target: "_blank", rel: "noopener noreferrer",
    "aria-label": "Give feedback on the Chrome Web Store (opens in a new tab)" },
    el("span", { "aria-hidden": "true", style: { display: "contents" } }, icon("feedback")), ...kids);
}

// UTF-8-safe base64 (for the share link)
function b64encode(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}
// Small toast. Centered at the bottom by default; pass an anchor element to pop it beneath that element.
function toast(msg, anchor) {
  let t = document.querySelector(".toast");
  if (!t) { t = el("div", { class: "toast" }); document.body.append(t); }
  t.textContent = msg;
  if (anchor) {
    const r = anchor.getBoundingClientRect();
    t.style.left = (r.left + r.width / 2) + "px";
    t.style.top = (r.bottom + 20) + "px";
    t.style.bottom = "auto";
  } else {
    t.style.left = ""; t.style.top = ""; t.style.bottom = "";
  }
  t.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove("show"), 1900);
}
// Build a share link: a chess.com URL with the game (PGN) packed in the fragment.
// The recipient's add-on reads the fragment and opens the same analysis — independent
// of the extension ID, so it works on another PC that also has the add-on.
function shareGame(ev) {
  // Capture the button now — native event.currentTarget is null by the time the clipboard promise resolves.
  const btn = ev?.currentTarget;
  try {
    // Preserve board orientation and only an identified playing side. A flipped
    // anonymous import must remain anonymous when reopened through a share link.
    // The recipient resolves their own identity: never forward the sender's signed-in account.
    const { perspective: _viewer, identitySource: _source, ...shared } = S.meta || {};
    const meta = { ...shared, flip: S.flipped, myName: S.playerKnown === false ? "" : (S.players?.[S.meSide]?.name) || S.username || "" };
    const data = encodeURIComponent(b64encode(JSON.stringify({ pgn: S.pgn, meta })));
    const carrier = ((S.meta && S.meta.url) ? S.meta.url : "https://www.chess.com/").split("#")[0];
    const url = carrier + "#gambit=" + data;
    navigator.clipboard.writeText(url)
      .then(() => toast("Share link copied", btn))
      .catch(() => toast("Couldn't copy the link", btn));
  } catch {
    toast("Couldn't create link");
  }
}

/* ---------------- Sound ---------------- */
const _url = (p) => (browserAPI?.runtime?.getURL ? browserAPI.runtime.getURL(p) : p);
// Every board event offers its Lichess default, these shared effects and Off. A saved
// choice that is no longer offered falls back to the default (see fxConfig).
// [id, label, file]; pitch, speed and volume are applied live to the chosen source.
const FX_SOUNDS = [
  ["01", "Sound 01", "sounds/fx/chess_sound_01.wav"],
  ["02", "Sound 02", "sounds/fx/chess_sound_02.wav"],
  ["03", "Sound 03", "sounds/fx/chess_sound_03.wav"],
  ["04", "Sound 04", "sounds/fx/chess_sound_04.wav"],
  ["05", "Sound 05", "sounds/fx/chess_sound_05.wav"],
  ["06", "Sound 06", "sounds/fx/chess_sound_06.wav"],
  ["07", "Sound 07", "sounds/fx/chess_sound_07.wav"],
  ["08", "Sound 08", "sounds/fx/chess_sound_08.wav"],
  ["09", "Sound 09", "sounds/fx/chess_sound_09.wav"],
];
// Check and castling default to the Lichess recordings; "lichess" was their explicit id before
// they became the default and still resolves to the same file.
const LICHESS_SOUNDS = {
  check: [["lichess", "Lichess", "sounds/Check.mp3"]],
  castle: [["lichess", "Lichess", "sounds/Castling.mp3"]],
};
const PUZZLE_SUCCESS_SOUNDS = [
  ["soft-retro", "Soft Retro", "sounds/success/04-soft-retro.wav", .25],
  ["warm-marimba", "Warm Marimba", "sounds/success/01-warm-marimba.wav"],
  ["crystal-chime", "Crystal Chime", "sounds/success/02-crystal-chime.wav"],
  ["gentle-piano", "Gentle Piano", "sounds/success/03-gentle-piano.wav"],
  ["airy-bloom", "Airy Bloom", "sounds/success/05-airy-bloom.wav"],
];
const PUZZLE_INCORRECT_SOUNDS = [
  ["default", "Try Again", "sounds/Wrong/Incorrect.mp3"],
  ["soft-descent", "Soft Descent", "sounds/Wrong/soft-descent.wav"],
  ["retro-wobble", "Retro Wobble", "sounds/Wrong/retro-wobble.wav"],
  ["wooden-knock", "Wooden Knock", "sounds/Wrong/wooden-knock.wav"],
];
function puzzleSuccessChoice() {
  const id = S.settings.puzzleSuccessSound;
  return id === "none" ? null : PUZZLE_SUCCESS_SOUNDS.find(([key]) => key === id) || PUZZLE_SUCCESS_SOUNDS[0];
}
// Board events with sound + knobs. [key, label, defaultFile]. Every default is the Lichess sound.
const SOUND_EVENTS = [
  ["move", "Move", "sounds/move-self.mp3"],
  ["capture", "Capture", "sounds/capture.mp3"],
  ["check", "Check", "sounds/Check.mp3"],
  ["castle", "Castle", "sounds/Castling.mp3"],
];
const _fxFileById = (id, ev) => ([...(LICHESS_SOUNDS[ev] || []), ...FX_SOUNDS].find(([x]) => x === id) || [])[2] || null;
const _eventDef = (ev) => SOUND_EVENTS.find(([k]) => k === ev) || SOUND_EVENTS[0];
// Per-event config { snd, pitch, speed, volume }, with safe fallbacks for old/missing stored settings.
function fxConfig(ev) {
  const c = (S.settings.soundFx && S.settings.soundFx[ev]) || {};
  let snd = c.snd !== "lichess" && (c.snd === "none" || _fxFileById(c.snd, ev)) ? c.snd : "default";
  if (ev === "puzzleSuccess") snd = puzzleSuccessChoice()?.[0] || "none";
  if (ev === "puzzleIncorrect") {
    const id = S.settings.puzzleIncorrectSound;
    // Preserve On/Off choices saved by the earlier toggle.
    snd = id === false || id === "none" ? "none" : PUZZLE_INCORRECT_SOUNDS.some(([key]) => key === id) ? id : "default";
  }
  const volume = c.volume == null || !Number.isFinite(+c.volume) ? 100 : Math.max(0, Math.min(100, +c.volume));
  return { snd, pitch: Number.isFinite(+c.pitch) ? +c.pitch : 0, speed: +c.speed > 0 ? +c.speed : 1, volume };
}
function setFx(ev, field, val) {
  if (field === "snd" && (ev === "puzzleSuccess" || ev === "puzzleIncorrect")) {
    const key = ev === "puzzleSuccess" ? "puzzleSuccessSound" : "puzzleIncorrectSound";
    S.settings[key] = val;
    return writeSettings({ [key]: val });
  }
  // Write fresh objects rather than mutating in place — S.settings.soundFx may still be aliased to the
  // shared DEFAULT_SETTINGS object (settings are loaded with a shallow spread).
  const fx = { ...(S.settings.soundFx || {}) };
  fx[ev] = { ...fxConfig(ev), [field]: val };
  if (ev === "puzzleSuccess" || ev === "puzzleIncorrect" || ev === "runStart") delete fx[ev].snd;
  S.settings.soundFx = fx;
  return writeSettings({ soundFx: { [ev]: { [field]: val } } });
}
// Resolve an event's chosen sound to a packaged URL.
function fxUrl(ev) {
  const cfg = fxConfig(ev);
  if (cfg.snd === "none") return null;
  if (ev === "puzzleSuccess") return _url(puzzleSuccessChoice()[2]);
  if (ev === "puzzleIncorrect") return _url(PUZZLE_INCORRECT_SOUNDS.find(([id]) => id === cfg.snd)[2]);
  if (cfg.snd === "default") return _url(_eventDef(ev)[2]);
  return _url(_fxFileById(cfg.snd, ev) || _eventDef(ev)[2]);
}
// Master volume (0–1) for every sound the extension plays — driven by the "Volume" slider.
function masterVol() {
  const v = S.settings.soundVolume;
  return (v == null ? 100 : Math.max(0, Math.min(100, v))) / 100;
}

/* --- Web Audio engine: lets the pitch & speed knobs reshape one source sound instead of shipping a
   pre-rendered file per speed. The two knobs are independent: pitch shifts the tone, speed sets the
   duration. We get that by time-stretching the buffer (WSOLA) by pitchRatio/speed, then resampling it
   at pitchRatio on playback — net pitch = pitchRatio, net duration = original/speed. At the default
   knobs (0 st, 1.00×) stretch is 1 and the sound plays untouched, so stock cues stay pristine. */
let _actx = null;
function audioCtx() {
  if (!_actx) { try { _actx = new (window.AudioContext || window.webkitAudioContext)(); } catch {} }
  return _actx;
}
const _bufferCache = new Map();   // url → Promise<AudioBuffer> (raw decoded source)
function loadBuffer(url) {
  if (!_bufferCache.has(url)) {
    _bufferCache.set(url, fetch(url).then((r) => r.arrayBuffer()).then((a) => audioCtx().decodeAudioData(a)));
  }
  return _bufferCache.get(url);
}
// WSOLA time-stretch: returns a new AudioBuffer `ratio`× as long (ratio>1 = longer/slower), keeping
// pitch. Overlap-adds Hann-windowed grains, sliding each within a small seek window to the spot that
// best continues the previous grain — which keeps transient clicks from smearing into an echo.
function wsolaStretch(buf, ratio) {
  const ctx = audioCtx(), sr = buf.sampleRate, chs = buf.numberOfChannels;
  const frame = Math.max(128, Math.round(sr * 0.04));   // ~40 ms grain
  const Hs = Math.round(frame / 2);                       // synthesis hop (50% overlap)
  const Ha = Math.max(1, Math.round(Hs / ratio));        // analysis hop
  const seek = Math.round(sr * 0.008);                   // ±8 ms similarity search
  const win = new Float32Array(frame);
  for (let i = 0; i < frame; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (frame - 1));
  const outLen = Math.max(frame, Math.round(buf.length * ratio)) + frame;
  const out = ctx.createBuffer(chs, outLen, sr);
  for (let c = 0; c < chs; c++) {
    const inp = buf.getChannelData(c), o = out.getChannelData(c), nrm = new Float32Array(outLen);
    let aPos = 0, sPos = 0, natural = 0, last = 0;
    while (aPos + frame + seek < inp.length && sPos + frame < outLen) {
      let off = 0;
      if (sPos > 0) {                                      // align grain to the natural continuation
        let best = -Infinity;
        const lo = Math.max(-seek, -aPos), hi = Math.min(seek, inp.length - frame - aPos);
        for (let d = lo; d <= hi; d++) {
          let acc = 0;
          for (let k = 0; k < frame; k += 4) acc += inp[aPos + d + k] * inp[natural + k];
          if (acc > best) { best = acc; off = d; }
        }
      }
      const start = aPos + off;
      for (let i = 0; i < frame; i++) { o[sPos + i] += inp[start + i] * win[i]; nrm[sPos + i] += win[i]; }
      natural = Math.min(start + Hs, inp.length - frame - 1);
      last = sPos + frame; sPos += Hs; aPos += Ha;
    }
    for (let i = 0; i < outLen; i++) if (nrm[i] > 1e-6) o[i] /= nrm[i];
    if (c === chs - 1 && last && last < outLen) return sliceBuffer(out, last);
  }
  return out;
}
function sliceBuffer(buf, len) {
  const ctx = audioCtx(), out = ctx.createBuffer(buf.numberOfChannels, len, buf.sampleRate);
  for (let c = 0; c < buf.numberOfChannels; c++) out.copyToChannel(buf.getChannelData(c).subarray(0, len), c);
  return out;
}
// Cache the processed (stretched) buffer + playback rate per url|pitch|speed so rapid nav scrubbing
// doesn't re-run WSOLA on every step.
const _fxCache = new Map();
function processedFx(url, pitch, speed) {
  const key = url + "|" + pitch + "|" + speed;
  if (_fxCache.has(key)) return Promise.resolve(_fxCache.get(key));
  const rate = Math.pow(2, pitch / 12);                  // pitch multiplier (semitones)
  const stretch = rate / speed;                          // WSOLA factor → final duration = orig/speed
  return loadBuffer(url).then((buf) => {
    const fx = { buffer: Math.abs(stretch - 1) < 1e-3 ? buf : wsolaStretch(buf, stretch), rate };
    _fxCache.set(key, fx);
    return fx;
  });
}
// Play an event's sound now (no throttle) — used for the move board and settings previews.
function triggerFx(ev) {
  const cfg = fxConfig(ev);
  const url = fxUrl(ev);
  if (!url) return;
  const volume = ev === "puzzleSuccess" ? puzzleSuccessChoice()?.[3] ?? 1 : 1;
  triggerAudio(url, cfg.pitch, cfg.speed, volume * cfg.volume / 100);
}
function triggerAudio(url, pitch = 0, speed = 1, volume = 1) {
  const ctx = audioCtx();
  if (!ctx) return;
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  processedFx(url, pitch, speed).then((fx) => {
    const src = ctx.createBufferSource(), gain = ctx.createGain();
    src.buffer = fx.buffer; src.playbackRate.value = fx.rate;
    gain.gain.value = masterVol() * volume;
    src.connect(gain).connect(ctx.destination);
    src.start();
  }).catch(() => {});
}
function playPuzzleSuccess(preview = false) {
  if (!preview && !S.settings.sound) return;
  triggerFx("puzzleSuccess");
}
// Fast-scrub feel (holding ←/→): nav events fire quicker than a click can ring out. Throttle the cue
// to a tidy cadence; Web Audio is naturally polyphonic so overlapping plays don't garble.
const NAV_SOUND_GAP = 55;   // ms — min spacing between consecutive nav click sounds
let _lastNavSound = 0, _lastNavStep = 0;
function playEvent(ev) {
  if (!S.settings.sound) return;
  const now = performance.now();
  if (now - _lastNavSound < NAV_SOUND_GAP) return;   // throttle machine-gun key-repeat
  _lastNavSound = now;
  triggerFx(ev);
}
// True when this step lands quicker than a slide would take, so the caller should snap, not animate.
function navFastScrub() {
  const now = performance.now();
  const fast = now - _lastNavStep < animDuration() + 30;
  _lastNavStep = now;
  return fast;
}
// Pick one event per move. Captures take priority over check/mate, then castling.
function sanSound(san) {
  san = san || "";
  if (/x/.test(san)) return "capture";
  if (/[+#]/.test(san)) return "check";
  if (/^[O0]-[O0]/.test(san)) return "castle";
  return "move";
}
let _quietNav = false;   // the library import follows its analysis silently
function playMoveSound(ply) {
  if (_quietNav || !S.settings.sound || ply < 1 || !S.positions[ply]) return;
  playEvent(sanSound(S.positions[ply].san));
}
// Puzzles and practice share the selected incorrect-puzzle effect and tuning.
function playWrongSound() {
  if (!S.settings.sound) return;
  triggerFx("puzzleIncorrect");
}

/* ---------------- State ---------------- */
const S = {
  pgn: "", headers: {}, meta: {}, blank: false,
  positions: [], clocks: [], evals: [], bests: [],
  classif: [], accMove: [], moveGrades: [], searchPreviews: [], _sacCache: [], _offers: [], _forcedCache: [], brilliantChecks: [], offerChecks: [], greatChecks: [],
  players: { w: {}, b: {} }, meSide: "w",
  // Both accuracy aliases use the active engine's scorer, independent of annotations.
  acc: { w: null, b: null }, accElo: { w: null, b: null }, counts: { w: {}, b: {} },
  bookCount: 0, opening: null, verdict: "Analyzing …",
  idx: 0, total: 0, flipped: false,
  // `progress` is the contiguous prefix that is safe to navigate to while a batch is
  // still running. `completed` is the total number of game plies already returned by
  // any worker. They differ when parallel workers finish out of order.
  analyzing: true, progress: 0, completed: 0, lineWork: null, analysisError: null, userArrows: [], userMarks: [], qbreakExpanded: false, accuracyPage: 0, originalAccuracyExpanded: false,
  restoredAnalysis: false, progressiveAccuracy: false, reviewDepth: null,
  // Collapsible settings sections: open/closed state, keyed by section title.
  setOpen: {},
  settings: { ...DEFAULT_SETTINGS },
  layout: structuredClone(DEFAULT_LAYOUT), layoutMode: "auto",
  evalEngines: [], autoTimer: null,
  // Re-analysis + analysis mode
  batchGen: 0, settingsTab: "visual", analyzedMultipv: null,
  analysisMode: false, variation: null, liveEngine: null, liveEnginePromise: null, liveEngineGeneration: 0, liveError: null, liveToken: 0, panelToken: 0, _panelCache: null, selectedSq: null,
  // The build that is ACTUALLY running (set by createEngine; may differ from settings.enginePath if
  // the chosen build failed to load and we fell back). The Engine tab shows this, not the selection.
  activeEngineBuild: null, engineFallbackBuild: null,
  // "Play best moves from here": auto-walk that analyzes missing positions and plays the engine's
  // best move until mate/draw or the user takes over. Token invalidates an in-flight walk.
  bestWalkToken: 0, bestWalking: false,
  // Mistake-practice session (null when inactive). "Show the threat" helper engine + cache.
  practice: null, helperEngine: null, helperEnginePromise: null, helperEngineGeneration: 0, threatCache: new Map(),
  // Practice hint squares (the engine's best move) — available after the first failed attempt.
  practiceHint: null,
  // Library (left hover-sidebar): the saved games + the active sort/filter selection.
  library: [], libSort: "history", libResult: "all", libType: "all",
  // Reorganize mode (drag/resize panels) — off by default each load; the layout itself persists.
  reorganize: false,
};
let UI = {};
let sqByName = {};
// References to the loader/counter nodes so the panels can be updated in place during
// the analysis — so the CSS animation doesn't restart for each analyzed move.
let revRefs = null;
let statsRefs = null;
const overviewReveal = createOverviewReveal({requestFrame: callback => requestAnimationFrame(callback), cancelFrame: id => cancelAnimationFrame(id)});
const phaseReveals = Object.fromEntries(GAME_PHASES.map(phase => [phase,
  createOverviewReveal({requestFrame: callback => requestAnimationFrame(callback), cancelFrame: id => cancelAnimationFrame(id)})]));

/* ---------------- Active position (mainline vs. analysis mode) ----------------
   In analysis mode the shown position + eval + engine data come from the variation;
   otherwise from the mainline's caches. The renderers use these accessors, so they
   work the same in both modes. */
function activePos() {
  return S.analysisMode && S.variation ? S.variation.positions[S.variation.idx] : S.positions[S.idx];
}
function activeEval() {
  return S.analysisMode && S.variation ? (activePos().eval ?? null) : S.evals[S.idx];
}
// Best-move data for the current view. In analysis mode: the current position's
// live analysis. On the mainline: the position BEFORE the played move (the alternative).
function activeBest() {
  if (S.analysisMode && S.variation) return activePos().best || null;
  return S.idx > 0 ? S.bests[S.idx - 1] : null;
}

/* ---------------- Loading + PGN ---------------- */
async function loadJob() {
  if(screenPreview)return structuredClone(screenPreview.job);
  const hash = location.hash.replace(/^#/, "");
  const jobId = hash || "blank-workspace";

  const key = `job:${jobId}`;
  // The one-shot storage handoff is removed after startup. Keep the current
  // game's lightweight payload in this tab's session so Reload still works,
  // including after the user switches to a different library game.
  try {
    const session = JSON.parse(window.sessionStorage.getItem(key));
    if (session && typeof session.pgn === "string") return session;
  } catch { /* Unavailable or corrupt session storage: use the launch handoff. */ }
  if (!hash) return {source:"blank",analysis:null};
  const data = await browserAPI.storage.local.get(key);
  const payload = data[key];
  if (!payload) throw new Error("Analysis data not found (open via the popup).");
  // NOTE: Do NOT remove the job here — two-phase load: keep it until applyGame succeeds,
  // so a failed initialization (corrupt PGN, engine crash, etc.) leaves the data for a retry.
  return payload;
}
function rememberReviewJob() {
  if(screenPreview)return false;
  const jobId = location.hash.replace(/^#/, "") || "blank-workspace";
  if (!S.pgn) return false;
  try {
    // Analysis is looked up separately using the current scoring/settings key.
    window.sessionStorage.setItem(`job:${jobId}`, JSON.stringify({ pgn: S.pgn, meta: S.meta }));
    return true;
  } catch { return false; }
}
function parseHeaders(pgn) {
  const h = {}; const re = /\[(\w+)\s+"([^"]*)"\]/g; let m;
  while ((m = re.exec(pgn))) h[m[1]] = m[2];
  return h;
}
function parseClocks(pgn, precise = false) {
  const chess = new Chess(); chess.loadPgn(pgn);
  const comments = new Map(chess.getComments().map(({ fen, comment }) => [fen, comment]));
  // Clock tags are optional. Match comments to their actual mainline positions
  // rather than shifting every later clock when one move has no tag.
  return [null, ...chess.history({ verbose: true }).map(move => {
    const m = (comments.get(move.after) || "").match(/\[%clk\s+([\d:.]+)\]/);
    if (!m) return null;
    const fraction = precise && m[1].includes('.') ? '.' + m[1].split('.')[1] : '';
    let t = m[1].split(".")[0];
    const p = t.split(":").map(Number);
    if (p.length === 3) t = `${p[0] * 60 + p[1]}:${String(p[2]).padStart(2, "0")}`;
    return t + fraction;
  })];
}
function buildPositions(pgn) {
  const c = new Chess(); c.loadPgn(pgn);
  const moves = c.history({ verbose: true });
  // No moves → keep whatever position the PGN set up (a [FEN] header for a pasted FEN), not the
  // standard start. With moves, the start is the position before the first one.
  const startFen = moves.length ? moves[0].before : c.fen();
  
  // Replay the game move by move to track draw conditions at each position.
  // This correctly detects threefold repetition, 50-move rule, etc.
  const pos = [];
  const replay = new Chess(startFen);
  
  // Initial position
  const startDraw = getDrawType(replay);
  pos.push({ fen: startFen, san: null, draw: startDraw });
  
  for (const mv of moves) {
    replay.move({ from: mv.from, to: mv.to, promotion: mv.promotion });
    const fen = mv.after;
    
    const draw = getDrawType(replay);
    pos.push({ fen, san: mv.san, from: mv.from, to: mv.to, color: mv.color, promotion: mv.promotion || "", captured: mv.captured || "", draw });
  }
  return pos;
}
function getDrawType(chess) {
  if (chess.isCheckmate()) return "checkmate";
  if (chess.isStalemate()) return "stalemate";
  if (chess.isDrawByFiftyMoves()) return "fifty-move";
  if (chess.isInsufficientMaterial()) return "insufficient-material";
  if (chess.isThreefoldRepetition()) return "threefold";
  return null;
}
function searchHistory(positions, idx = positions.length - 1) {
  if (!Number.isInteger(idx) || idx < 0 || idx >= positions.length) throw new Error("Invalid search position");
  return { initialFen: positions[0].fen,
    moves: positions.slice(1, idx + 1).map(p => p.from + p.to + (p.promotion || "")) };
}
function variationSearchHistory(v, idx) {
  return searchHistory([...S.positions.slice(0, v.branchIdx + 1), ...v.positions.slice(1, idx + 1)]);
}
function activeSearchHistory() {
  return S.analysisMode && S.variation ? variationSearchHistory(S.variation, S.variation.idx) : searchHistory(S.positions, S.idx);
}
function deriveOpening(h) {
  // Opening names describe the standard start, yet Chess.com still tags Chess960 games with one.
  if (variantByName(h.Variant).key === "chess960") return null;
  const eco = h.ECO || "";
  let name = h.Opening || "";
  if (!name && h.ECOUrl) {
    // Chess.com's URL slug often contains the whole variation ("Indian-Game...3.e3-d5-4.Nf3"),
    // not just the name. Cut off the move tail (from "..." or a " <number>." move number).
    name = decodeURIComponent(h.ECOUrl.split("/").pop() || "")
      .replace(/-/g, " ")
      .replace(/(\.{2,}|\s+\d+\.).*$/s, "")
      .trim();
  }
  return eco || name ? { eco, name } : null;
}
function derivePlayers(h, meta, username) {
  const res = h.Result || meta.result || "";
  const me = meta.playerKnown === false ? "" : (meta.myName || username || "").toLowerCase();
  // country = flag basename ("US", "GB_ENG") resolved from the chess.com country id the page
  // scraped, or null when we have no flag for it → the avatar falls back to the username initial.
  // countryName labels the flag's hover tooltip.
  const w = { name: h.White || meta.white?.user || "White", rating: h.WhiteElo || "", result: res, country: flagCodeForCountryId(meta.white?.countryId), countryName: countryNameForId(meta.white?.countryId) };
  const b = { name: h.Black || meta.black?.user || "Black", rating: h.BlackElo || "", result: res, country: flagCodeForCountryId(meta.black?.countryId), countryName: countryNameForId(meta.black?.countryId) };
  let meSide = "w";
  if (me && b.name.toLowerCase() === me && w.name.toLowerCase() !== me) meSide = "b";
  const playerKnown = !!me && (w.name.toLowerCase() === me) !== (b.name.toLowerCase() === me);
  return { players: { w, b }, meSide, playerKnown };
}

/* ---------------- Math ---------------- */
// Convert score to centipawns, preserving mate distance.
// Mate scores are mapped to large but finite values: mate in N → ±(10000 - N*100)
// This preserves the ordering: Mate in 1 > Mate in 2 > ... > large advantage
function scoreToCp(s) {
  if (!s) return 0;
  if (s.mate != null) {
    const m = s.mate;
    // Cap at reasonable distance to avoid overflow; mate > 50 treated as "mate in many"
    const dist = Math.min(Math.abs(m), 50);
    return m > 0 ? 10000 - dist * 100 : -10000 + dist * 100;
  }
  return s.cp;
}
function whiteRel(score, fen) {
  if (!score) return null;
  const flip = fen.split(" ")[1] === "b" ? -1 : 1;
  return score.mate != null ? { mate: score.mate * flip } : { cp: score.cp * flip };
}
// Terminal positions (checkmate/stalemate/draw) must not be read from the engine: a mate
// position has no legal moves, and Stockfish typically reports "score mate 0" — an unsigned
// zero, which would otherwise always be interpreted as the same side (wrong eval bar on mate).
// We decide the result directly from the board and return a white-relative score.
// Uses pre-computed draw info from S.positions when available to correctly detect
// threefold repetition, 50-move rule, etc.
function terminalScore(fen, plyIndex) {
  // Try to find the position in S.positions to use pre-computed draw info
  if (plyIndex != null && S.positions && S.positions[plyIndex]) {
    const pos = S.positions[plyIndex];
    if (pos.fen === fen && pos.draw) {
      if (pos.draw === "checkmate") return { mate: fen.split(" ")[1] === "w" ? -1 : 1 };
      if (pos.draw !== "checkmate") return { cp: 0 }; // stalemate, fifty-move, insufficient-material, threefold
    }
  }
  
  // Fallback: try to find by FEN in all positions (for variation positions, etc.)
  if (S.positions) {
    const found = S.positions.find((p) => p.fen === fen);
    if (found && found.draw) {
      if (found.draw === "checkmate") return { mate: fen.split(" ")[1] === "w" ? -1 : 1 };
      if (found.draw !== "checkmate") return { cp: 0 };
    }
  }
  
  // Last resort: create Chess instance (won't detect threefold correctly without history)
  let c; try { c = new Chess(fen); } catch { return null; }
  if (c.isCheckmate()) return { mate: fen.split(" ")[1] === "w" ? -1 : 1 };
  if (c.isDraw()) return { cp: 0 };
  return null;
}
function winPct(cp) { return Number.isFinite(cp) && CALIB?.quality?.outcome ? 100 * expectedPoints({cp}, CALIB.quality.outcome) : NaN; }
function moverWin(wr, mover) { const wp = winPct(scoreToCp(wr)); return mover === "w" ? wp : 100 - wp; }
function annotationOutcome(i, state) {
  const build = state.bests[i - 1]?.calibration?.build || state.settings.enginePath;
  return build === "sf19lite" ? SF19_OUTCOME : CALIB?.quality?.outcome;
}
function annotationPoints(score, i, state) {
  try { return 100 * expectedPoints(score, annotationOutcome(i, state)); } catch { return null; }
}
// Completed review decisions use best and played scores from one original root.
// Position evaluations remain useful for streamed/variation annotations only.
function annotationPair(i, state) {
  const root = state.bests[i - 1], p = state.positions[i];
  const played = p.from + p.to + (p.promotion || "");
  const valid = score => score?.mate != null ? Number.isInteger(score.mate) && score.mate !== 0 : Number.isFinite(score?.cp);
  if (root && Object.hasOwn(root, "playedScore")) {
    const best = root.score, actual = root.bestmove === played ? best : root.playedScore;
    return valid(best) && valid(actual) ? {best, played: actual, paired: true} : null;
  }
  if (!state.evals[i - 1] || !state.evals[i]) return null;
  const sign = p.color === "w" ? 1 : -1;
  const relative = score => score.mate != null ? {mate: score.mate * sign} : {cp: score.cp * sign};
  const lines = root?.lines || [], top = lines.find(line => line.multipv === 1) || lines[0];
  const actual = lines.find(line => (line.pv || "").split(" ")[0] === played);
  // Check the line actually supplying the played score, including in variations.
  // A valid root top does not make an older or bounded secondary score exact.
  if (actual) {
    const first = (top?.pv || "").split(" ")[0];
    if (!top || top.bound !== "exact" || actual.bound !== "exact"
      || !Number.isInteger(top.depth) || top.depth <= 0 || actual.depth !== top.depth
      || top.multipv !== 1 || !root.bestmove || first !== root.bestmove
      || !Number.isInteger(actual.multipv) || (played === first ? actual.multipv !== 1 : actual.multipv < 2)) return null;
    try {
      const legal = new Chess(state.positions[i - 1].fen).moves({ verbose: true }).map(move => move.lan);
      if (!legal.includes(first) || !legal.includes(played)) return null;
    } catch { return null; }
  }
  const best = top?.score || relative(state.evals[i - 1]);
  const after = actual?.score || relative(state.evals[i]);
  return valid(best) && valid(after) ? {best, played: after, paired: false} : null;
}
function decisionScore(i, which, mover, state) {
  const score = state.annotationEvidence?.[i]?.[which];
  if (!score) return null;
  const sign = state.positions[i].color === mover ? 1 : -1;
  return score.mate != null ? {mate: score.mate * sign} : {cp: score.cp * sign};
}
function decisionPawns(i, which, mover, state) {
  const score = decisionScore(i, which, mover, state);
  return score ? scoreToCp(score) / 100 : null;
}
function decisionMate(i, which, mover, state) {
  return decisionScore(i, which, mover, state)?.mate ?? null;
}
function sideAccuracies() {
  S.calibrated = calibratedReview(S.positions, S.bests, CALIB, S.players, S.settings.ratingMode || "context");
  for (const side of ["w", "b"]) for (const move of S.calibrated[side].moves) S.accMove[move.ply] = move.quality;
  return {w: S.calibrated.w.accuracy, b: S.calibrated.b.accuracy};
}

/* ---------------- Move classification (adapted from Brilliant-Chess, MIT) -----------------------
   Copyright (c) 2025 Delo <https://github.com/wdeloo>.
   Full upstream copyright and permission notice: THIRD_PARTY_NOTICES.md.
   The category chains use mover-relative evaluations. Brilliant is a separate, conservative
   annotation: legal material-offer evidence plus soundness and competitive-position evidence.
   It does not change the evaluation-based accuracy or rating inputs. */
const SAC_VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
function _opp(c) { return c === "w" ? "b" : "w"; }
// Material gain available to the side to move through captures on one square. Enumerating legal
// moves handles pins, king safety, x-rays and promotion recaptures. This is bounded local exchange
// evidence, not a tactical engine: checks/intermediate moves elsewhere belong to the engine eval.
// A side can stop exchanging only when a legal move outside this capture sequence exists.
function exchangeGain(chess, square, budget) {
  // Capture trees can reach the same board in different orders. Reuse only completed results;
  // never memoize unknown/exhausted branches. Clock counters do not affect local material gain.
  const memo = budget.memo || (budget.memo = new Map());
  const key = chess.fen().split(" ").slice(0, 4).join(" ") + ":" + square;
  if (memo.has(key)) return memo.get(key);
  if (++budget.nodes > budget.maxNodes) return null;
  if (!chess.get(square) || !chess.attackers(square, chess.turn()).length) { memo.set(key, 0); return 0; }
  const legal = chess.moves({ verbose: true });
  const captures = legal.filter(m => m.to === square && m.captured);
  if (!captures.length) { memo.set(key, 0); return 0; }
  let best = legal.length > captures.length ? 0 : -Infinity;
  for (const m of captures) {
    const reply = exchangeGain(new Chess(m.after), square, budget);
    if (reply == null) return null;
    const promotion = m.promotion ? SAC_VAL[m.promotion] - SAC_VAL.p : 0;
    best = Math.max(best, SAC_VAL[m.captured] + promotion - reply);
  }
  memo.set(key, best);
  return best;
}
// Look for a legal move saving the target and any second threatened piece.
// Only retreats can allow a smaller, unavoidable loss on the rear piece.
function couldBeSaved(chess, square, color, budget = { nodes: 0, maxNodes: 128 }, alsoSave = null, maxLoss = 0) {
  const piece = chess.get(square);
  if (!piece || piece.color !== color) return false;
  const legal = chess.moves({ verbose: true });
  // Spend the limited exchange budget on other escape squares first.
  const priority = alsoSave && maxLoss > 0 ? alsoSave : square;
  for (const m of legal.sort((a, b) => Number(a.from !== priority) - Number(b.from !== priority))) {
    // Even an initially safe piece may be exposed by every legal check evasion.
    // Saving one arm of a fork by losing the other isn't a way out of the fork.
    const after = new Chess(m.after);
    const targets = [square];
    if (alsoSave) targets.push(alsoSave);
    if (m.promotion) targets.push(m.from);
    if (targets.every(from => {
      const to = from === m.from ? m.to : from === m.rookFrom ? m.rookTo : from;
      if (after.get(to)?.color !== color) return false;
      const gain = exchangeGain(after, to, budget);
      return gain != null && gain <= captureMaterial(m) + (from === square ? maxLoss : 0);
    })) return true;
    if (budget.nodes > budget.maxNodes) return false;
  }
  return false;
}
function captureMaterial(move) {
  return (SAC_VAL[move.captured] || 0) + (move.promotion ? SAC_VAL[move.promotion] - SAC_VAL.p : 0);
}
// A short material-only search across ALL squares detects apparent sacrifices repaid by an
// immediate countercapture (or a short forcing capture sequence). Quiet check evasions are real
// moves, not permission to pass while checked. At the horizon, finish each local exchange rather
// than crediting a hanging queen/rook at face value. Mate/stalemate has no material reward here:
// the independent engine evidence still decides whether a lasting investment is sound.
function shortCaptureGain(chess, plies, budget, alpha = -Infinity, beta = Infinity) {
  const memo = budget.captureMemo || (budget.captureMemo = new Map());
  const key = chess.fen().split(" ").slice(0, 4).join(" ") + ":" + plies;
  if (memo.has(key)) return memo.get(key);
  if (++budget.nodes > budget.maxNodes) return null;
  const legal = chess.moves({ verbose: true });
  if (!legal.length) { memo.set(key, 0); return 0; }
  const mustEvade = plies > 0 && chess.isCheck();
  const candidates = legal.filter(m => m.captured || m.promotion || mustEvade);
  // The caller only needs to know whether a refund covers the investment.
  // Search high-value captures first and stop as soon as the answer is proven.
  let best = legal.length > candidates.length ? 0 : -Infinity;
  if (best >= beta) return best;
  candidates.sort((a, b) => captureMaterial(b) - captureMaterial(a));
  for (const m of candidates) {
    const after = new Chess(m.after), value = captureMaterial(m);
    const reply = plies > 0 ? shortCaptureGain(after, plies - 1, budget, value - beta, value - Math.max(alpha, best))
      : exchangeGain(after, m.to, budget);
    if (reply == null) return null;
    best = Math.max(best, value - reply);
    if (best >= beta) return best;
  }
  // Never reuse a cutoff bound as an exact gain in a different window.
  if (best > alpha) memo.set(key, best);
  return best;
}
function hasLastingOffer(chess, square, credit, budget, offer) {
  const replies = chess.moves({ verbose: true });
  for (const m of replies.filter(m => m.to === square && m.captured)) {
    const accepted = new Chess(m.after);
    const cost = captureMaterial(m) - credit;
    const recovery = shortCaptureGain(accepted, 3, budget, cost - 1, cost);
    if (recovery == null) return false;
    const refunded = cost <= recovery;
    // A material-only search can prefer taking the queen to delivering mate.
    // Only override it for a forced acceptance and a non-capturing mate in one.
    // The classifier separately requires the original root to confirm mate in two.
    if (refunded && !(replies.length === 1 && chess.isCheck()
      && accepted.moves({verbose: true}).some(r => !r.captured && !r.promotion && r.san.endsWith("#")))) continue;
    if (offer) Object.assign(offer, {square, type: m.captured, mateOnly: refunded,
      forcedReply: replies.length === 1 ? m.lan : null, stalemate: accepted.isStalemate()});
    return true;
  }
  return false;
}
// A voluntary offer of a non-pawn piece with a strictly positive local material cost. Material
// captured by the played move is credited first, so equal/profitable trades do not count. A rook
// for a minor and pawn can still count (one pawn net); there is no fitted sacrifice-size threshold.
// The opponent need not accept the offer in the game. Budget exhaustion withholds the annotation.
function isSacrifice(move, offer) {
  let after, before;
  try { after = new Chess(move.after); before = new Chess(move.before); } catch { return false; }
  if (before.turn() !== move.color || after.turn() !== _opp(move.color)) return false;
  const budget = { nodes: 0, maxNodes: 128 };
  const recoveryBudget = { nodes: 0, maxNodes: 512 };
  const captured = captureMaterial(move);
  let priorThreats = null;
  const targets = after.board().flat().filter(p => p && p.color === move.color
    && ["n", "b", "r", "q"].includes(p.type) && after.attackers(p.square, _opp(move.color)).length);
  // Prefer the piece deliberately moved into danger over incidental offers.
  targets.sort((a, b) => Number(b.square === move.to) - Number(a.square === move.to));
  for (const piece of targets) {
    const square = piece.square;
    const same = before.get(square)?.color === piece.color && before.get(square)?.type === piece.type;
    const source = same ? square : move.from;
    // Do not treat a newly promoted piece or an ambiguous relocated rook as an existing offer.
    if (before.get(source)?.color !== piece.color || before.get(source)?.type !== piece.type) continue;
    const gain = exchangeGain(after, square, budget);
    if (gain == null) return false;
    if (gain <= captured) continue;
    let alsoSave = null, retreat = false;
    if (same) {
      // A quiet move does not sacrifice an unrelated piece that was already hanging. Compare
      // legal capture consequences, since removing a pin/defender can create a genuine offer.
      // The hypothetical opponent turn has no en-passant right from its own preceding move.
      if (!priorThreats) {
        const fields = before.fen().split(" "); fields[1] = _opp(move.color); fields[3] = "-";
        priorThreats = new Chess(fields.join(" "));
      }
      const previousGain = exchangeGain(priorThreats, square, budget);
      if (previousGain == null) return false;
      // A quiet retreat can uncover a skewer or abandon a defender. Require
      // real exchange loss before the move and a safe destination afterwards.
      // A pinned attacker or an equal trade doesn't force a piece to flee.
      if (!captured && !after.isCheck() && gain > previousGain
        && SAC_VAL[before.get(move.from)?.type] >= SAC_VAL[piece.type]) {
        const risk = exchangeGain(priorThreats, move.from, budget);
        if (risk == null) return false;
        if (risk > 0) {
          const remaining = exchangeGain(after, move.to, budget);
          if (remaining == null) return false;
          if (remaining <= 0) {
            retreat = true;
            alsoSave = move.from;
          }
        }
      }
      // A new check changes the opponent's response obligation. An accepted offer must still
      // be a legal check evasion, as established by exchangeGain after the played move.
      if (gain - captured <= previousGain && !after.isCheck()) {
        // Ignoring a NEW opponent threat can be a tempo sacrifice. History distinguishes that
        // choice from inheriting an offer already present after the mover's previous turn.
        let earlier;
        try { if (move.prior) earlier = new Chess(move.prior); } catch {}
        if (!earlier || earlier.turn() !== _opp(move.color)
          || earlier.get(square)?.color !== piece.color || earlier.get(square)?.type !== piece.type) continue;
        const earlierGain = exchangeGain(earlier, square, budget);
        if (earlierGain == null) return false;
        if (previousGain <= earlierGain) continue;
        if (["n", "b", "r", "q"].includes(before.get(move.from)?.type)) {
          const attackers = before.attackers(square, _opp(move.color));
          if (before.attackers(move.from, _opp(move.color)).some(from => attackers.includes(from))) alsoSave = move.from;
        }
      }
    }
    // Saving the rear piece by losing the queen in front proves nothing.
    // Recovering a bishop for the rook instead of losing the entire rook
    // does give the player a real choice, even if some loss is inevitable.
    if (!couldBeSaved(before, source, move.color, budget, alsoSave, retreat ? gain - 1 : 0)) continue;
    if (!hasLastingOffer(after, square, captured, recoveryBudget, offer)) continue;
    if (offer && retreat) offer.retreat = true;
    return true;
  }
  return false;
}
// Independent annotation policy, deliberately not coefficients fitted to recorded ratings.
const BRILLIANT_POLICY = { minAfterCp: -50, recheckMinCp: -150, recheckMaxLoss: 5 };
function offerSearchKey(state, i) {
  const p = state.positions[i];
  return JSON.stringify(["sf19lite-200k-v1", state.positions[i - 1].fen, searchHistory(state.positions, i - 1),
    p.from + p.to + (p.promotion || "")]);
}
function exactOfferLine(line, move) {
  return line?.bound === "exact" && line.multipv === 1 && Number.isInteger(line.depth) && line.depth > 0
    && typeof line.pv === "string" && line.pv.split(" ")[0] === move
    && (line.score?.mate != null ? Number.isInteger(line.score.mate) && line.score.mate !== 0 : Number.isFinite(line.score?.cp));
}
function validOfferSearch(search, state, i) {
  if (!search || search.key !== offerSearchKey(state, i)) return false;
  const p = state.positions[i], played = p.from + p.to + (p.promotion || "");
  if (!exactOfferLine(search.best, search.bestmove) || !exactOfferLine(search.played, played)) return false;
  if (search.bestmove === played) return search.best.score.cp === search.played.score.cp
    && search.best.score.mate === search.played.score.mate;
  return new Chess(state.positions[i - 1].fen).moves({verbose:true}).some(m => m.lan === search.bestmove);
}
function brilliantEligible(i, std, wpDrop, state) {
  if (!Number.isFinite(wpDrop?.[i])) return false;
  const original = state.bests[i - 1];
  const {paired, best, played:actual} = state.annotationEvidence[i];
  const p = state.positions[i], played = p.from + p.to + (p.promotion || "");
  const deep = paired && original.calibration?.build === "sf19lite" && original.calibration.nodes === 20000;
  const sound = score => score.mate != null ? score.mate > 0 : score.cp >= BRILLIANT_POLICY.minAfterCp;
  const strong = (a, b, grade) => grade === "excellent" && sound(b)
    && (!(a.mate > 0) || b.mate > 0 && b.mate <= a.mate);
  const decisive = score => score.mate > 0 || score.cp >= CLEAR_WIN_CP;
  const passes = strong(best, actual, std[i]);
  // The wider window only selects work. A near miss must pass the normal
  // gates on a fresh pair from the same root before it can earn the badge.
  if (!passes && !(deep && wpDrop[i] < BRILLIANT_POLICY.recheckMaxLoss
    && (actual.mate > 0 || actual.cp >= BRILLIANT_POLICY.recheckMinCp))) return false;
  if (passes && decisive(best) && original?.bestmove !== played) return false;
  const root = annotationRoot(i - 1, state, true), topLine = root?.lines?.[0];
  const first = original?.lines?.[0];
  if ([first, topLine, paired ? null : state.bests[i]?.lines?.[0]].some(l => l?.bound && l.bound !== "exact")) return false;
  if (!_sacAt(i, state)) return false;
  const offer = state._offers[i];
  if (offer?.mateOnly && !(paired && best.mate === 2 && actual.mate === 2)) return false;
  let confirmed = best, confirmedMove = original?.bestmove;
  if (deep) {
    if (!exactOfferLine(first, original.bestmove)) return false;
    const search = original.offerSearch;
    if (!validOfferSearch(search, state, i)) {
      state.offerChecks.push(i - 1);
      return false;
    }
    confirmed = search.best.score;
    confirmedMove = search.bestmove;
    const result = search.played.score;
    const loss = 100 * (expectedPoints(confirmed, SF19_OUTCOME) - expectedPoints(result, SF19_OUTCOME));
    if (!strong(confirmed, result, getStandardRating(loss))) return false;
    if (offer?.mateOnly && !(confirmed.mate === 2 && result.mate === 2)) return false;
  }
  // Compare both sides of the clear-win boundary in expected points. A
  // runner-up just short of +5 is effectively another easy win. A quiet
  // retreat needs a meaningful advantage over the next move even below +5.
  const outcome = annotationOutcome(i, state);
  const excellentLimit = CALIB?.clsWp?.good ?? 2;
  const clearWin = expectedPoints({cp:CLEAR_WIN_CP}, outcome);
  const nearWin = score => 100 * (clearWin - expectedPoints(score, outcome)) < excellentLimit;
  const winning = nearWin(confirmed);
  if (!winning && !offer?.retreat) return true;
  if (confirmedMove !== played) return false;
  if (paired && root === original && root.lines?.length === 1) {
    if (deep || exactOfferLine(first, played)) state.brilliantChecks.push(i - 1);
    return false;
  }
  if (root?.bestmove !== played || !exactOfferLine(topLine, played)) return false;
  if (root !== original) {
    // A verification search can disagree with the scoring pass. Require the
    // same sound move and mate evidence, without replacing the paired score.
    const score = topLine.score;
    if (topLine.depth < reviewDepth()) return false;
    if (confirmed.mate > 0) {
      if (score.mate !== confirmed.mate) return false;
    } else if (!sound(score) || (winning && !nearWin(score))) return false;
  }
  // Reuse the legal, exact, common-depth comparison used by Great. Capping
  // the top at +5 keeps even a mate score from inflating a negligible gap.
  const threshold = offer?.retreat ? (CALIB?.clsWp?.inacc ?? 5) : excellentLimit;
  const reply = criticalReply(state.positions[i - 1], p.color, root, outcome, threshold);
  return !!reply?.critical && reply.move === played;
}
// Annotation searches never replace the original best/played pair used by numerical scoring.
function annotationRoot(index, state = S, brilliant = false) {
  const root = state.bests[index], extra = root?.annotationSearch;
  return (brilliant || state.settings.classifyLines > 1) && extra && extra.key === engineContextKey(state.positions[index].fen, searchHistory(state.positions, index))
    ? extra.result : root;
}
// Great means finding the only good reply, not merely replying after an error. The runner-up
// must be worse than the Good band in the same completed root depth. With one line, this is
// unknown; retain the ordinary category without scheduling more engine searches.
function onlyGoodReply(i, state) {
  const root = annotationRoot(i - 1, state), move = state.positions[i];
  // This is the classifier's actual Great gate. Recompute pending roots from
  // the evidence on every pass, including after restoring a partial review.
  if (state.settings.classifyLines === 2 && root === state.bests[i - 1] && root?.lines?.length === 1) {
    state.greatChecks.push(i - 1);
  }
  // Mating lines have separate classifications. A streamed after-position
  // with only a bound cannot establish that the played reply was good.
  if (!Number.isFinite(root?.lines?.[0]?.score?.cp) || root.lines[0].score.mate != null) return false;
  if (!state.annotationEvidence[i]?.paired && state.bests[i]?.lines?.some(l => l.multipv === 1 && l.bound && l.bound !== "exact")) return false;
  const reply = criticalReply(state.positions[i - 1], move.color, root, annotationOutcome(i, state), CALIB?.clsWp?.inacc);
  return !!reply?.critical && reply.move === move.from + move.to + (move.promotion || "");
}
function _isCheckmate(k, state = S) { try { return new Chess(state.positions[k].fen).isCheckmate(); } catch { return false; } }
// Baseline bucket on the WIN%-DROP (the "expected points" model),
// not raw pawns: losing 0.8 pawns at +0.2 is a real slip, but at +6 it's nothing. Thresholds are
// in win% points (0–100); defaults mirror the standard table (≤2 excellent … >20 blunder,
// with the add-on deriving Mistake from the clear-advantage logic). Overridable via calibration.json.
function getStandardRating(wp) {
  if (!Number.isFinite(wp)) return null;
  const t = (typeof CALIB !== "undefined" && CALIB?.clsWp) || { good: 2, inacc: 5, blunder: 20 };
  let r = "excellent";
  if (wp >= t.good) r = "good";
  if (wp >= t.inacc) r = "inacc";
  if (wp >= t.blunder) r = "blunder";
  return r;
}
// Per-ply move category, ported from getMoveRating(). `mover` made move i; `isTop` = it was the
// engine's #1; `book` = the resulting position is theory; std/loss are indexed by ply.
function classifyMove(i, mover, isTop, book, std, loss, wpDrop, state = S) {
  if (book) return "book";
  // "Forced": only one legal move in the position before — we have no separate icon, so it reads
  // as Best (you couldn't have done better).
  if (_forcedAt(i, state)) return "best";   // only one legal move — you couldn't have done better

  // Contextual thresholds in pawns of eval; retain saved values from earlier versions.
  const CA = state.settings.clsClearAdv, ML = state.settings.clsMistakeLoss, MT = state.settings.clsMissTol;
  const mate = (k) => decisionMate(i, k === i ? "played" : "best", mover, state) != null;
  const evalFor = (k) => decisionPawns(i, k === i ? "played" : "best", mover, state);
  const winningNow = (evalFor(i) ?? 0) > 0;
  const prevWinning = (evalFor(i - 1) ?? 0) > 0;
  const notMateRel = !mate(i) && !mate(i - 1);
  const wasNotMateRel = (n) => { const k = i - 1 - n; return k >= 1 && state.annotationEvidence[k]
    && decisionMate(k, "best", state.positions[k].color, state) == null
    && decisionMate(k, "played", state.positions[k].color, state) == null; };
  const pStd = (n) => (i - 1 - n >= 1 ? std[i - 1 - n] : null);
  const pLoss = (n) => (i - 1 - n >= 1 ? loss[i - 1 - n] : null);
  // mover-POV "lost a clear advantage" / "fell into a clear disadvantage" (CA pawns) for move k.
  const losingAdvAt = (k) => { const m = state.positions[k].color; const a = decisionPawns(k, "best", m, state), b = decisionPawns(k, "played", m, state); return a != null && b != null && a >= CA && b < CA; };
  const givingAdvAt = (k) => { const m = state.positions[k].color; const a = decisionPawns(k, "best", m, state), b = decisionPawns(k, "played", m, state); return a != null && b != null && a >= -CA && b < -CA; };
  const keepMating = (k) => { const m = state.positions[k].color, c = decisionMate(k, "played", m, state), p = decisionMate(k, "best", m, state); return c != null && p != null && c > 0 && p > 0 && c <= p; };

  const previousMistake = wasNotMateRel(0) && pStd(0) === "inacc" && pLoss(0) >= ML && (losingAdvAt(i - 1) || givingAdvAt(i - 1));
  const previousPreviousMistake = wasNotMateRel(1) && pStd(1) === "inacc" && pLoss(1) >= ML && (losingAdvAt(i - 2) || givingAdvAt(i - 2));
  const previousMiss = wasNotMateRel(0) && (previousPreviousMistake || pStd(1) === "blunder")
    && (pStd(0) === "blunder" || pStd(0) === "inacc") && (pLoss(0) != null && pLoss(1) != null && pLoss(0) <= pLoss(1) + MT);

  // Material offer and engine quality are separate: board evidence alone cannot prove soundness.
  // Do not reward delays of a known mate or moves that merely remain best in a decided position.
  const beforeMate = decisionMate(i, "best", mover, state), afterMate = decisionMate(i, "played", mover, state);
  const soundMate = !(beforeMate > 0) || (afterMate > 0 && keepMating(i));
  // Legal exchange searches are needed only after the cheap scoring conditions pass.
  if (soundMate && brilliantEligible(i, std, wpDrop, state)) return "brilliant";

  // Great — an only-good move that capitalises on the opponent's mistake/blunder.
  if (!previousMiss && wasNotMateRel(0) && notMateRel && std[i] === "excellent"
    && (previousMistake || pStd(0) === "blunder") && onlyGoodReply(i, state)) return "great";

  // Mate signs are relative to the mover. Reversing who wins is not delaying one's own mate;
  // already being mated supplies no expected-result reason to reward faster defeat.
  if (beforeMate > 0 && afterMate < 0) return "blunder";
  if (beforeMate > 0 && afterMate > beforeMate) return "good";
  if (beforeMate < 0 && afterMate > 0) return isTop ? "best" : "excellent";
  if (beforeMate < 0 && afterMate < 0) return isTop ? "best" : std[i];

  if (isTop && _isCheckmate(i, state)) return "best";
  if (isTop) return "best";

  if (_isCheckmate(i, state)) return "excellent";
  if (!mate(i - 1) && mate(i) && winningNow) return "excellent";                                             // starts a mate
  if (mate(i - 1) && mate(i) && keepMating(i) && winningNow) return "excellent";                             // keeps the mate

  if (mate(i - 1) && !mate(i) && prevWinning) return "miss";                                                 // threw away a forced mate
  if (!previousMiss && notMateRel && (previousMistake || pStd(0) === "blunder")
    && (std[i] === "blunder" || std[i] === "inacc")
    && evalFor(i) < CA
    && (loss[i] != null && pLoss(0) != null && loss[i] <= pLoss(0) + MT)) return "miss";                     // failed to punish

  if (notMateRel && std[i] === "inacc" && loss[i] >= ML && losingAdvAt(i)) return "mistake";                 // lost a clear advantage
  if (notMateRel && std[i] === "inacc" && loss[i] >= ML && givingAdvAt(i)) return "mistake";                 // handed over a clear advantage
  if (!mate(i - 1) && mate(i) && !winningNow && (evalFor(i - 1) ?? 0) > -CA) return "mistake";               // walked into a mate (wasn't already lost)
  if (!mate(i - 1) && mate(i) && !winningNow) return "blunder";                                              // walked into a mate
  if (mate(i - 1) && mate(i) && !winningNow && prevWinning) return "blunder";                                // threw a win straight into a mate

  // Split the medium-error band the way the expected-points model does: a 10–20% win-drop
  // is a Mistake, 5–10% an Inaccuracy. (Done only here, at the plain-move fallback, so the relational
  // great/miss chains above are untouched.) Threshold from calibration.json.
  if (std[i] === "inacc" && wpDrop && wpDrop[i] != null) {
    const mistWp = (typeof CALIB !== "undefined" && CALIB?.clsWp?.mistake) || 10;
    if (wpDrop[i] >= mistWp) return "mistake";
  }
  return std[i];   // plain excellent / good / inaccuracy / blunder
}

// Include the played game's history before the branch so Great/Miss/Brilliant
// have exactly the same context as normal review. Never overwrite the mainline.
function classifyVariationMoves() {
  const v = S.variation;
  if (!v) return;
  const branch = v.branchIdx;
  const nodes = v.positions.slice(1);
  const bests = [...S.bests.slice(0, branch), ...v.positions.map(p => p.searchPreview || p.best)];
  const original = S.positions[branch + 1], first = nodes[0];
  // The inherited root's paired playedScore belongs to the original game move.
  // Keep it only when that same move is replayed, including promotion identity.
  // Other replies use their candidate/position evaluation; copy before discarding
  // the pair so entering a variation cannot change completed mainline evidence.
  if (first && Object.hasOwn(bests[branch] || {}, "playedScore")
    && (!original || first.from !== original.from || first.to !== original.to
      || (first.promotion || "") !== (original.promotion || ""))) {
    bests[branch] = { ...bests[branch] };
    delete bests[branch].playedScore;
  }
  const state = {
    positions: [...S.positions.slice(0, branch + 1), ...nodes],
    evals: [...S.evals.slice(0, branch), ...v.positions.map(p => p.searchPreview ? whiteRel(p.searchPreview.score, p.fen) : p.eval)],
    bests,
    settings: S.settings, players: S.players, openingHeader: S.openingHeader,
    _sacCache: [...S._sacCache.slice(0, branch + 1), ...nodes.map(p => p._sac)],
    _offers: [...S._offers.slice(0, branch + 1), ...nodes.map(p => p._offer)],
    _forcedCache: [...S._forcedCache.slice(0, branch + 1), ...nodes.map(p => p._forced)],
    total: branch + nodes.length,
  };
  classifyLine(state);
  nodes.forEach((p, i) => {
    const ply = branch + i + 1;
    p.classif = state.classif[ply];
    p.moveGrade = state.moveGrades[ply];
    p._sac = state._sacCache[ply];
    p._offer = state._offers[ply];
    p._forced = state._forcedCache[ply];
  });
}

function variationOpening() {
  const v = S.variation;
  let opening = S.openingHeader;
  const positions = [...S.positions.slice(0, v.branchIdx), ...v.positions.slice(0, v.idx + 1)];
  for (const pos of positions) {
    const bk = bookLookup(pos.fen);
    if (Array.isArray(bk) && bk[1]) opening = { eco: bk[0], name: bk[1] };
  }
  return opening;
}

// Sacrifice/forced are functions of the board only (not the eval), so they're cached per ply for
// the whole analysis — computeDerived runs many times while the batch fills in, and isSacrifice is
// the one non-trivial cost here. Caches are reset whenever a new game's positions are built.
function _sacAt(i, state = S) {
  if (state._sacCache[i] !== undefined) return state._sacCache[i];
  const p = state.positions[i];
  let v = false;
  const offer = {};
  if (p) v = isSacrifice({ before: state.positions[i - 1].fen, after: p.fen,
    prior: state.positions[i - 2]?.fen, color: p.color, captured: p.captured, from: p.from, to: p.to, promotion: p.promotion }, offer);
  (state._offers ??= [])[i] = v ? offer : null;
  state._sacCache[i] = v;
  return v;
}
function _forcedAt(i, state = S) {
  if (state._forcedCache[i] !== undefined) return state._forcedCache[i];
  let v = false;
  try { v = new Chess(state.positions[i - 1].fen).moves().length === 1; } catch {}
  state._forcedCache[i] = v;
  return v;
}
// Estimated ratings are reported in steps of 50, so we quantize to the NEAREST 50 (round-to-nearest
// keeps the average bias ~0; a ceiling would add a spurious ~+26 upward bias for nothing).
const round50 = (v) => Math.round(v / 50) * 50;
// Display rounding is separate from the full-precision published models.
function estimateElo(acc, rating, side = null) {
  side ||= ["w", "b"].find(color => Number(S.players[color]?.rating) === Number(rating));
  if (side && S.calibrated && CALIB && S.bests?.[0]?.calibration) {
    return ratingEstimates.detail(S, CALIB, side).estimate;
  }
  const value = S.calibrated?.[side]?.rating;
  return Number.isFinite(value) ? round50(Math.max(0, Math.min(5000, value))) : null;
}

const ratingEstimates = createRatingEstimates(() => {
  // A different review may be open when the bundled models finish loading.
  if (!UI.stats || S.analyzing) return;
  if (refreshOverviewRating()) return;
  if (S.accuracyPage === 2) refreshAdvancedStrength();
  else if (!S.accuracyPage) renderStats();
});

// Show the method actually used for each player, including mixed-mode games.
function ratingValue(side, busy, {original = false, category, review = S} = {}) {
  const props = {class: original ? 'est-rating' : 'acc-elo'};
  const tag = original ? 'span' : 'strong';
  if (category) {
    props['data-phase-category'] = category;
    props.style = {color: QUALITY[category].color};
  }
  if (busy) return el(tag, props, accuracyPendingValue());
  if (!S.blank && S.calibrated && CALIB && S.bests[0]?.calibration) {
    const detail = ratingEstimates.detail(review, CALIB, side);
    const button = ratingButton(document, detail, {original, category, color:side, onRetry:ratingEstimates.retry});
    if (category) button.style.color = QUALITY[category].color;
    return button;
  }
  return el(tag, props, '—');
}

function classifyLine(state) {
  const N = state.total;
  state.classif = new Array(N + 1).fill(null);
  state.accMove = new Array(N + 1).fill(null);
  state.moveGrades = new Array(N + 1).fill(null);
  state.annotationEvidence = new Array(N + 1).fill(null);
  state.greatChecks = [];
  state.brilliantChecks = [];
  state.offerChecks = [];
  if (!state._sacCache || state._sacCache.length !== N + 1) {
    state._sacCache = new Array(N + 1).fill(undefined);
    state._forcedCache = new Array(N + 1).fill(undefined);
    state._offers = new Array(N + 1);
  }

  // Per-ply inputs for the ported classifier. The classifier only ever looks BACKWARDS, so one
  // forward pass to fill std/loss/sac/isTop is enough; a second pass assigns the final category.
  const std = new Array(N + 1).fill(null);
  const loss = new Array(N + 1).fill(null);
  const wpDrop = new Array(N + 1).fill(null); // win%-drop per ply ("expected points" basis)
  const isTop = new Array(N + 1).fill(false);
  const bookAt = new Array(N + 1).fill(false);

  // True book detection: a move is "book" if the position it leads to is in the opening book
  // (data/book.json). Alongside, the deepest named theory position gives the opening name.
  state.bookCount = 0;
  let bookOpening = null;
  for (let i = 1; i <= N; i++) {
    const bk = bookLookup(state.positions[i].fen);
    if (Array.isArray(bk)) bookOpening = { eco: bk[0], name: bk[1] };
    bookAt[i] = bk !== undefined;

    const mover = state.positions[i].color;
    const bestSearch = state.bests[i - 1];

    const evidence = state.annotationEvidence[i] = annotationPair(i, state);
    if (evidence) {
      const playedUci = (state.positions[i].from || "") + (state.positions[i].to || "") + (state.positions[i].promotion || "");
      const winBefore = annotationPoints(evidence.best, i, state), winAfter = annotationPoints(evidence.played, i, state);
      if (winBefore != null && winAfter != null) wpDrop[i] = Math.max(0, winBefore - winAfter);
      const bestUci = bestSearch?.bestmove || "";
      isTop[i] = !!bestUci && bestUci === playedUci;
      loss[i] = (scoreToCp(evidence.best) - scoreToCp(evidence.played)) / 100;
    }
    std[i] = getStandardRating(wpDrop[i]);   // bucket on win%-drop, not raw pawns
  }
  // Second pass: final category per ply (Brilliant-Chess logic). A move stays unlabelled until both
  // its own and the previous position's eval are in, so the panel fills in cleanly during analysis.
  for (let i = 1; i <= N; i++) {
    if (!state.annotationEvidence[i] || wpDrop[i] == null) { state.classif[i] = null; continue; }
    // Some opening datasets include traps from the losing side. Never let theory
    // hide a losing mate or a move the engine rates as an error.
    const safeBook = bookAt[i] && !((decisionMate(i, "played", state.positions[i].color, state) ?? 0) < 0)
      && wpDrop[i] != null && wpDrop[i] < (CALIB?.clsWp?.inacc ?? 5);
    state.classif[i] = classifyMove(i, state.positions[i].color, isTop[i], safeBook, std, loss, wpDrop, state);
    const root = annotationRoot(i - 1, state);
    const top = root?.lines?.find(l => l.multipv === 1), runnerUp = root?.lines?.find(l => l.multipv === 2);
    const criticalLoss = top && runnerUp ? Math.max(0, annotationPoints(top.score, i, state) - annotationPoints(runnerUp.score, i, state)) : null;
    state.moveGrades[i] = moveGrade(state.classif[i], wpDrop[i], CALIB?.clsWp, criticalLoss);
    if (state.classif[i] === "book") state.bookCount++;
  }
  // Opening name: prefer the book's clean name over the chess.com header's ECOUrl slug.
  state.opening = bookOpening || state.openingHeader;
}

function computeDerived() {
  classifyLine(S);
  const completedClasses = S.classif;
  // Provisional searches affect the visible annotation only. Keep completed
  // evaluations, accuracy/rating inputs and saved search results untouched.
  if (S.searchPreviews.some(Boolean)) {
    const preview = { ...S,
      evals: S.evals.map((e, i) => S.searchPreviews[i] ? whiteRel(S.searchPreviews[i].score, S.positions[i].fen) : e),
      bests: S.bests.map((b, i) => S.searchPreviews[i] || b),
      _sacCache: [...S._sacCache], _forcedCache: [...S._forcedCache], _offers: [...S._offers],
    };
    classifyLine(preview);
    S.classif = preview.classif; S.moveGrades = preview.moveGrades;
  }
  const N = S.total;
  const eloAccs = sideAccuracies();
  refreshGameStatistics(completedClasses);
  for (const side of ["w", "b"]) {
    const counts = {}; QUALITY_ORDER.forEach((k) => (counts[k] = 0));
    for (let i = 1; i <= N; i++) {
      if (S.positions[i].color !== side) continue;
      const c = S.classif[i];
      if (c) counts[c]++;
    }
    S.acc[side] = eloAccs[side];
    S.accElo[side] = eloAccs[side];
    S.counts[side] = counts;
  }
  buildVerdict();
}
// Game statistics reuse the scored decisions and completed classifications.
// Only-move evidence comes from the multi-line annotation searches, like Great.
function refreshGameStatistics(classifications = S.classif) {
  S.gameStats = gameStatistics(S.positions, S.bests, S.calibrated,
    {classifications, clocks: S.clocks, headers: S.headers, thresholds: CALIB?.clsWp,
      outcomeForPly: ply => annotationOutcome(ply, S),
      annotations: S.positions.map((position, index) => index < S.total ? annotationRoot(index) : null)});
}
function buildVerdict() {
  const me = S.acc[S.meSide];
  if (me == null) { S.verdict = "Analyzing …"; return; }
  if (me >= 92) S.verdict = "Almost flawless game";
  else if (me >= 85) S.verdict = "Strong and solid play";
  else if (me >= 75) S.verdict = "Solid with a few wobbles";
  else if (me >= 60) S.verdict = "Uneven — room for improvement";
  else S.verdict = "Tough game — lots to learn from";
}

/* ---------------- Formatting ---------------- */
function evalText(score) {
  if (!score) return "–";
  if (score.mate != null) return (score.mate > 0 ? "#" : "#-") + Math.abs(score.mate);
  const v = (score.cp / 100).toFixed(1);
  return score.cp > 0 ? "+" + v : v;
}
const sanLineCache = new Map();
function uciLineToSan(fen, uciMoves, maxPlies = 6) {
  const moves = uciMoves.slice(0, maxPlies);
  const key = JSON.stringify([fen, moves]);
  if (sanLineCache.has(key)) return [...sanLineCache.get(key)];
  const c = new Chess(fen); const out = [];
  let fm = parseInt(fen.split(" ")[5], 10) || 1;
  let white = fen.split(" ")[1] === "w";
  for (const u of moves) {
    let mv;
    try { mv = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u.slice(4, 5) || undefined }); }
    catch { break; }
    if (!mv) break;
    out.push(white ? `${fm}. ${mv.san}` : mv.san);
    if (!white) fm++;
    white = !white;
  }
  // Formatting is independent of engine/scoring state. Bound the cache so
  // exploring many games cannot retain an unbounded number of variations.
  if (sanLineCache.size >= 128) sanLineCache.delete(sanLineCache.keys().next().value);
  sanLineCache.set(key, out);
  return [...out];
}

/* ===================================================================
   UI skeleton
   =================================================================== */
function buildUI() {
  bindBackgroundAnalysisActivity();
  learningAnnouncement?.dispose();
  UI.boardObserver?.disconnect();
  const root = document.getElementById("root");
  root.replaceChildren();

  const topbar = el("header", { class: "topbar" },
    el("div", { class: "brand" },
      el("div", { class: "brand-mark" }, el("img", { class: "brand-img", src: _url("pieces-img/cburnett/wN.svg"), alt: "" })),
      el("div", { class: "brand-name", html: 'Chess <span>/ Review</span>' }),
    ),
    el("div", { class: "topbar-right" },
      // aria-label (not title) → keeps the buttons labelled for screen readers without the native
      // hover tooltip the user found unnecessary.
      el("button", { class: "icon-btn", "data-game-action":"", "aria-label": "Flip board", onclick: toggleFlip }, icon("flip")),
      el("button", { class: "icon-btn", "data-game-action":"", "aria-label": "Share game (copy link)", onclick: shareGame }, icon("share")),
      el("button", { class: "icon-btn", "aria-label": "Credits & attributions", onclick: openCredits }, icon("info")),
      el("button", { class: "icon-btn", "data-settings-toggle": "", "aria-label": settingsText("Settings"),
        "aria-controls": "settings", "aria-expanded": "false", onclick: toggleSettings }, icon("gear")),
      languageToggle(),
    ),
  );

  // board cluster (players + eval bar + board)
  const boardWrap = el("div", { class: "board-wrap", id: "boardWrap" });
  const playerTop = el("div", { id: "playerTop" });
  const playerBot = el("div", { id: "playerBot" });
  const controls = el("div", { class: "controls", id: "controls" });

  // The move list starts directly with moves; keep its name accessible.
  const movesBody = el("div", { class: "panel-body", id: "movesBody" });
  const movesPanel = el("div", { class: "panel moves-panel", "aria-label": "Moves" },
    movesBody,
  );

  const coachMount = el("div", { id: "coachMount", class: "coach-mount" });
  const evalbarMount = el("div", { id: "evalbarMount", class: "evalbar-mount" });
  const reviewMount = el("div", { id: "reviewMount" });
  const graphMount = el("div", { id: "graphMount" });
  const statsMount = el("div", { id: "statsMount" });
  const engineMount = el("div", { id: "engineMount" });
  const reviewEntry = el("div", { class: "learn-entry" });

  // The stage holds every module. In the automatic layout the side wrappers group the panels into
  // columns (styles.css picks wide / medium / narrow by window size); in the custom layout they are
  // display:contents, so each module is placed on the free canvas on its own.
  const canvas = el("div", { class: "stage auto", id: "canvas" },
    makeMod("evalbar", evalbarMount),
    makeMod("board", playerTop, boardWrap, playerBot),
    el("div", { class: "side" },
      makeMod("review", reviewMount),
      el("div", { class: "side-cols" },
        el("div", { class: "side-a" }, makeMod("moves", movesPanel), makeMod("graph", graphMount), makeMod("controls", controls)),
        el("div", { class: "side-b" }, makeMod("accuracy", statsMount), makeMod("engine", engineMount), makeMod("learn", reviewEntry)),
      ),
      makeMod("coach", coachMount),
    ),
  );

  const settings = el("div", { class: "settings-pop", id: "settings", hidden: true });
  settings.addEventListener('scroll', () => {
    const picker = settings.querySelector('.set-category.open, .set-dropdown-down.open');
    if (picker) positionSettingsDropdown(picker, {reposition: true});
  }, {passive:true});

  // Library sidebar — a thin strip on the far left, opened by hover or its native button.
  // Hidden panel controls are inert. Lives outside the canvas
  // so it overlays the board cluster without disturbing the movable-module layout.
  const libCount = el("span", { class: "count", id: "libCount" }, "0");
  const libControls = el("div", { class: "lib-controls", id: "libControls" });
  const libList = el("div", { class: "lib-list", id: "libList" });
  libraryImport?.destroy();
  libraryImport = createLibraryImport({el, doc: document, storage: browserAPI.storage.local, hooks: libraryImportHooks});
  const libRail = el("aside", { class: "library-rail", id: "libraryRail" },
    el("button", { type:"button", class: "lib-tab", tabindex:"-1", "aria-label":"Saved games", "aria-controls":"savedLibraryPanel", "aria-expanded":"false", onclick:()=>setLibraryOpen(!S.libraryOpen) }, icon("library"), el("span", { class: "lib-tab-txt" }, "Library")),
    el("div", { class: "lib-panel", id:"savedLibraryPanel" },
      el("div", { class: "lib-head" }, el("h3", {}, "Your games"), libCount, libraryImport.button),
      libraryImport.panel, libControls, libList),
  );
  libRail.addEventListener("mouseenter", () => setLibraryOpen(true));
  libRail.addEventListener("mouseleave", () => setLibraryOpen(false));
  // Rerendering a focused card briefly blurs it before restoring its replacement.
  libRail.addEventListener("focusout", () => {Promise.resolve().then(()=>{
    if(!libRail.contains(document.activeElement)&&!libRail.matches(":hover"))setLibraryOpen(false);
  });});
  libRail.addEventListener("keydown", e => {if(e.key==="Escape"){e.preventDefault();e.stopPropagation();setLibraryOpen(false,{force:true});libRail.querySelector(".lib-tab").focus();}});
  // Close any open library dropdown when clicking elsewhere.
  document.addEventListener("mousedown", (e) => {
    if (!libRail.contains(e.target)) setLibraryOpen(false);
    if (!e.target.closest(".lib-dd-field")) closeDropdowns();
    if (UI.languageMenu && !e.target.closest(".lang-menu, .lang-notice, [data-language-toggle]")) closeLanguageMenu();
  });

  const saveStatus = el("div", {class:"review-save-status", hidden:true, "aria-live":"polite"});
  sectionRail = createSectionRail({document, onSelect:selectSection, motion:()=>S.settings.uiAnim!==false});
  root.append(el("div", { class: "app" }, topbar, sectionRail.element,
    el("div", {class:"review-viewport"}, canvas), settings, libRail, saveStatus,
    feedbackLink("feedback-floating", el("span", {}, "Feedback"))));

  UI = {
    settings, canvas, boardWrap,
    playerTop, playerBot, controls, coach: coachMount, evalbar: evalbarMount,
    review: reviewMount, reviewEntry, movesBody,
    graph: graphMount, stats: statsMount, engine: engineMount,
    libRail, libControls, libList, libCount, libPanel:libRail.querySelector(".lib-panel"), saveStatus,
  };

  applyLayoutMode();
  if (!accuracyLayoutExpanded()) reflowAccuracy(false);
  initBoardInput();
  if(!S.blank)renderCoachAvatar(); // no unused animated portrait in the blank workspace
  renderLibrary();
  setLibraryOpen(false);
  renderReviewSaveStatus();
  window.addEventListener("resize", () => { fitEnginePanel({animate:false}); growCanvas(); alignPlayers(); positionSettings(); positionLanguageMenu(); positionLanguageNotice(); });
  if (window.ResizeObserver) {
    UI.boardObserver = new window.ResizeObserver(alignPlayers);
    UI.boardObserver.observe(boardWrap);
  }
  watchSectionRail();
  sectionRail.set(currentSection(), {animate:false});
  placeSectionRail();
}

/* ---------------- Section rail (Review / Learn / Playstyle) ---------------- */
let sectionRail = null;
let sectionRailPending = null;
let sectionRailFrame = 0;
let sectionRailObserver = null;
let sectionRailWatching = false;
function currentSection() {
  if (profileWorkspace && !profileWorkspace.closed) return "playstyle";
  if (learningWorkspace && !learningWorkspace.closing) return "learn";
  return "review";
}
// A node's box once its running animations have finished: leaving Learn, the board shrinks back
// into its slot from Learn's larger size, and the rail must not stretch to follow it there and back.
// The animations are stepped to their end for the measurement and put straight back.
function restingRect(node) {
  if (!node) return null;
  const running = node.getAnimations?.().filter(a => a.playState !== "finished" && a.currentTime != null) || [];
  const times = running.map(a => a.currentTime);
  for (const a of running) { const end = a.effect?.getComputedTiming?.().endTime; if (Number.isFinite(end)) a.currentTime = end; }
  const rect = node.getBoundingClientRect();
  running.forEach((a, i) => { a.currentTime = times[i]; });
  return rect;
}
// The review's panel column, which the rail stands beside in every section. Learning and the profile
// only hide those panels (they keep their layout), so the rail never moves or stretches on a switch.
// While the board stands beside the panels the rail spans the board's squares, top to bottom: on
// laptops the controls row under the panels reaches past the board's last rank. Learn docks the
// board elsewhere and leaves an anchor of the same size in its place, which the rail keeps to.
function sectionRailTarget() {
  if (!UI.canvas) return null;
  const rects = [...UI.canvas.querySelectorAll(".mod")]
    .filter(mod => !["evalbar", "board", "coach"].includes(mod.dataset.mod) && !mod.hidden && getComputedStyle(mod).display !== "none")
    .map(mod => mod.getBoundingClientRect()).filter(rect => rect.width && rect.height);
  if (!rects.length) return null;
  const left = Math.min(...rects.map(r => r.left));
  const right = Math.max(...rects.map(r => r.right));
  let top = Math.min(...rects.map(r => r.top)), bottom = Math.max(...rects.map(r => r.bottom));
  const board = restingRect(UI.canvas.querySelector('.mod[data-mod="board"] :is(.board-wrap > .board, .learn-board-anchor)'));
  if (board?.height && board.right <= left + 1 && board.top < bottom && board.bottom > top) ({top, bottom} = board);
  return {left, top, right, bottom, width:right-left, height:bottom-top};
}
function placeSectionRail() {
  sectionRailFrame = 0;
  if (!sectionRail?.element.isConnected) return;
  const topbar = document.querySelector(".topbar")?.getBoundingClientRect();
  const compact = sectionRail.element.matches(".is-compact:not([hidden])");
  const besidePanels = sectionRail.place(sectionRailTarget(), {top:topbar?.bottom || 0, hidden:S.reorganize});
  if (compact !== sectionRail.element.matches(".is-compact:not([hidden])")) {
    learningWorkspace?.positionEmbedded?.();
    if (profileOwnsBoard()) profileWorkspace.reposition?.();
  }
  // The floating Feedback pill tucks down to its icon when the rail's last label would touch it.
  const feedback = document.querySelector(".app > .feedback-floating");
  if (!feedback) return;
  // Measure where both come to rest: the rail glides to its new place and the pill
  // eases between its sizes, so their painted boxes may still be on the way.
  const settled = tucked => {
    feedback.style.transition = "none";
    feedback.classList.toggle("rail-tucked", tucked);
    const pill = feedback.getBoundingClientRect();
    feedback.style.transition = "";
    return pill;
  };
  const touching = tucked => {
    const pill = settled(tucked), nav = sectionRail.element, painted = nav.getBoundingClientRect();
    const left = parseFloat(nav.style.left), top = parseFloat(nav.style.top), height = parseFloat(nav.style.height);
    const rail = Number.isFinite(left + top + height) ? {left, top, right:left + painted.width, bottom:top + height} : painted;
    return pill.width && pill.left < rail.right + 8 && pill.right > rail.left - 8 && pill.top < rail.bottom + 8 && pill.bottom > rail.top - 8 ? pill : null;
  };
  const was = feedback.classList.contains("rail-tucked");
  feedback.classList.remove("rail-tucked");
  if (!besidePanels || !touching(false)) {
    // Restore the previous size without a jump, then let it ease open.
    if (was) { settled(true); void feedback.offsetWidth; feedback.classList.remove("rail-tucked"); }
    return;
  }
  // On laptops the rail reaches the window's bottom edge, so even the tucked icon can
  // sit on its last button: end the rail just above it.
  const pill = touching(true);
  if (pill) sectionRail.place(sectionRailTarget(), {top:topbar?.bottom || 0, hidden:S.reorganize, bottom:pill.top - 8});
  // A newly tucked pill eases down to its icon from where it was.
  if (!was) { settled(false); void feedback.offsetWidth; feedback.classList.add("rail-tucked"); }
}
function scheduleSectionRail() {
  if (!sectionRailFrame) sectionRailFrame = window.requestAnimationFrame ? window.requestAnimationFrame(placeSectionRail) : setTimeout(placeSectionRail, 16);
}
function watchSectionRail() {
  if (window.ResizeObserver) {
    sectionRailObserver?.disconnect();
    sectionRailObserver = new window.ResizeObserver(scheduleSectionRail);
    sectionRailObserver.observe(UI.canvas);
    // The board settles its size inside an unchanged canvas; the rail spans its squares.
    if (UI.boardWrap) sectionRailObserver.observe(UI.boardWrap);
  }
  if (sectionRailWatching) return;
  sectionRailWatching = true;
  window.addEventListener("resize", scheduleSectionRail);
  window.addEventListener("scroll", scheduleSectionRail, {capture:true, passive:true});
}
function syncSectionRail({animate = true} = {}) {
  if (!sectionRail) return;
  sectionRail.set(sectionRailPending?.section || currentSection(), {animate});
  scheduleSectionRail();
}
// Between Learn and Playstyle the review stays out of sight: its panels are held hidden while one
// section hands over to the other. The returned release() lets CSS take over again (fading the
// review back in if the switch was refused and the review is what's left).
let reviewHolds = 0;
let reviewReveal = [];
function holdReviewHidden() {
  const nodes = [...UI.canvas.querySelectorAll('.mod:not([data-mod="board"]) > .mod-inner'),
    document.querySelector("#playerTop"), document.querySelector("#playerBot"), document.querySelector(".library-rail")]
    .filter(node => node?.animate);
  // Hidden at both ends: a one-keyframe hold paints the underlying (visible) style on its first
  // frame, and the section being left drops its own hiding in that same frame.
  const hidden = {opacity:0, visibility:"hidden"};
  reviewReveal.forEach(animation => animation.cancel()); reviewReveal = [];
  const holds = nodes.map(node => node.animate([hidden, hidden], {duration:1, fill:"both"}));
  reviewHolds++;
  let released = false;
  return () => {
    if (released) return;
    released = true; reviewHolds--;
    // A later switch may still be under way and holding the review; only the last release counts.
    const reveal = !reviewHolds && !sectionRailPending && currentSection() === "review" && S.settings.uiAnim !== false;
    holds.forEach(hold => hold.cancel());
    if (reveal) reviewReveal = nodes.map(node => node.animate([{opacity:0}, {opacity:1}], {duration:320, easing:"ease-out"}));
  };
}
// Each workspace borrows the same board. Finish its current handoff before acting on the latest
// selection, and highlight that selection as soon as it is made.
async function selectSection(section, {shared = null, fromTour = false} = {}) {
  const pending = sectionRailPending;
  if (pending?.section === section && !shared) return;
  if (!pending && section === currentSection()) { sectionRail?.acknowledge(section); return; }
  sectionRailPending = {section, shared, fromTour};
  syncSectionRail();
  if (pending) return;

  // Give the card and rail a paint together before reparenting the board.
  // A warm module and a fast storage read can otherwise block that first frame.
  if (fromTour && section !== "review" && S.settings.uiAnim !== false && !document.hidden
      && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    await new Promise(resolve => window.requestAnimationFrame(() => setTimeout(resolve, 0)));
  }
  while (sectionRailPending) {
    const target = sectionRailPending;
    let release = null;
    try {
      if (target.section === "review") {
        if (profileWorkspace) await profileWorkspace.close();
        if (learningWorkspace) {
          if (!learningWorkspace.closing) learningWorkspace.previousFocus = sectionRail?.buttons.get("review");
          await learningWorkspace.close();
        }
      } else {
        // Playstyle can mount while Learn is still leaving. Wait for that Learn instance to
        // finish before reopening it, since its close callback would clear the new instance.
        if (target.section === "learn" && learningWorkspace?.closing) await learningWorkspace.close();
        if (sectionRailPending !== target) continue;
        if (target.section === currentSection()) continue;

        // The profile stays up while Learn loads. In the other direction it can mount as soon
        // as Learn releases the stage, while the board is still easing back.
        const leaving = target.section === "learn" ? profileWorkspace : learningWorkspace;
        const handoff = !!leaving && !openingLearning && !openingProfile;
        if (handoff) release = holdReviewHidden();
        if (target.section === "learn") await openLearning({fromTour:target.fromTour});
        else await openProfile({handoff, shared:target.shared, fromTour:target.fromTour});
      }
    } catch (error) {
      console.warn(error);
    } finally {
      if (sectionRailPending === target) sectionRailPending = null;
      release?.();
      syncSectionRail();
    }
  }
}

let learningWorkspace = null;
let learningAnnouncement = null;
let tourPuzzles = null;
// Keep cold imports and the large offline library off the Next click. Only
// the first-run demo prepares these, and a failed preload can retry on open.
function prepareTourSections() {
  const puzzles = loadLearningWorkspace().then(({LearningWorkspace}) => LearningWorkspace.loadPuzzleData(_url));
  tourPuzzles = puzzles;
  const release = () => { if (tourPuzzles === puzzles) tourPuzzles = null; };
  puzzles.catch(release);
  loadProfileStory().catch(() => {}); // The normal open path reports errors.
  return release;
}
let openingLearning = false;
let deferredPracticeAdvance = false;
function reviewEntryButton(className, label, glyph, activate) {
  return el("button", {
    type: "button", class: "review-entry-button " + className, "data-motion": S.settings.uiAnim === false ? "off" : "on",
    onclick: ({currentTarget: button}) => {
      if (activate() === false) return;
      button.classList.add("is-activating");
      setTimeout(() => button.classList.remove("is-activating"), 460);
    },
  }, icon(glyph), el("span", { class: "review-entry-label" }, label));
}
let profileWorkspace = null;
let openingProfile = false;
function profileOwnsBoard() { return !!profileWorkspace && !profileWorkspace.closed; }
// Who could this profile be about? Signed-in and remembered accounts for the site first, then the
// player who recurs across reviewed games, then the legacy saved username (Chess.com only).
async function profileIdentity(site) {
  let store = {};
  try { store = await browserAPI.storage.local.get([IDENTITY_KEY, PLAYER_HISTORY_KEY, "library", "username"]) || {}; } catch {}
  const accountsFor = s => [...new Set([...knownAccounts(store, s), inferredPlayer(store, s), s === "chesscom" ? store.username : ""].filter(Boolean))];
  const accountsBySite = {chesscom: accountsFor("chesscom"), lichess: accountsFor("lichess")};
  const accounts = accountsBySite[site];
  const profile = inferredPlayerProfile(store, site);
  const country = profile && accounts[0] && profile.name.toLowerCase() === accounts[0].toLowerCase() ? flagCodeForCountryId(profile.country) : null;
  return {site, accounts, accountsBySite, country};
}
// During a handoff, keep Learn on screen until the profile is ready to mount.
async function openProfile({shared = null, handoff = false, fromTour = false} = {}) {
  if (profileWorkspace || openingProfile || openingLearning) return;
  explanationPreview.cancel();
  if (learningWorkspace && !handoff) { await learningWorkspace.close(); if (learningWorkspace) return; }
  if (S.practice && (S.practice.rolling || S.practice.demoing || S.practice.busy)) {
    toast("Let the current practice move finish, then open the profile."); return;
  }
  if (!fromTour) learningAnnouncement?.close();
  openingProfile = true;
  let StoryWorkspace;
  try { ({StoryWorkspace} = await loadProfileStory()); }
  catch (error) { console.warn(error); toast("The player profile could not load. Try again."); openingProfile = false; return; }
  if (profileWorkspace) { openingProfile = false; return; }
  pauseBackgroundAnalysis();
  _cancelPromotion?.(); _cancelBoardDrag?.();
  if (S.autoTimer) { clearInterval(S.autoTimer); S.autoTimer = null; renderControls(); }
  stopLineWalk(); hideBoardBadgeTip(); reviewEffects.clear();
  setSettingsOpen(false);
  const site = shared?.site || (S.meta?.url && /lichess\.org/i.test(S.meta.url) ? "lichess" : "chesscom");
  const identity = await profileIdentity(site);
  if (handoff && learningWorkspace) {
    if (sectionRailPending?.section !== "playstyle") { openingProfile = false; return; }
    const leaving = learningWorkspace, closing = leaving.close({handoff:true});
    await (leaving.released || closing);
  }
  const flag = code => code ? el("img", { class: "avatar avatar-flag", src: _url(`flags/${code}.svg`), alt: countryNameForId(code) || "", draggable: "false" }) : null;
  profileWorkspace = new StoryWorkspace({document, handoff, fromTour, storage:browserAPI.storage.local, storageEvents:browserAPI.storage.onChanged,
    sendMessage:message=>browserAPI.runtime.sendMessage(message), stage:UI.canvas, boardWrap:UI.boardWrap, makePiece, flipped:S.flipped,
    settings:()=>S.settings, writeSettings:patch=>{Object.assign(S.settings,patch);return writeSettings(patch);}, identity, shared, toast,
    icon:name=>ICONS[name]||"", flag, url:_url, uiScale:profileUiScale, translate:source=>i18n.workspace(source),
    playGameMove:move=>{if(move)playEvent(sanSound(move.san));}, playPuzzleWrong:playWrongSound, drawBestArrow,
    renderGamePlayer:(side,player,fen)=>playerStrip(side,capturedInfo(fen),{player,fen}),
    renderGameEvaluation:(bar,score,flipped)=>{
      bar.className='profile-game-eval evalbar eb-'+(S.settings.barStyle||'classic')+(flipped?' flipped':'');
      if(panelDesign('evalbar',S.settings)!=='original') {
        renderBalanceBar(bar,score);
        bar.classList.add('profile-game-eval');bar.classList.toggle('flipped',flipped);
      }
      else {
        if(score==null)return;
        const cp=scoreToCp(score),text=evalBarText(score);
        bar.style.setProperty('--score-chars',text.length);
        bar.querySelector('.white-fill').style.height=(score.mate!=null?(score.mate>0?100:0):50+Math.max(-600,Math.min(600,cp))/600*46)+'%';
        bar.querySelector('.score.top').textContent=cp<0?text:'';bar.querySelector('.score.bot').textContent=cp>=0?text:'';
      }
    },
    gameGeometry:()=>{
      const board=UI.boardWrap.querySelector('.board')?.getBoundingClientRect(),bar=UI.evalbar?.querySelector('.evalbar')?.getBoundingClientRect();
      return board?.width&&bar?.width?{width:bar.width,gap:Math.max(8,board.left-bar.right),board:board.width}:null;
    },
    createAnalysisEngine:()=>createEngine({Threads:1, Hash:16, "Skill Level":20}),
    requestClose:()=>profileWorkspace?.close(),
    restoreBoard:()=>{ if(!UI.boardWrap.querySelector(".board"))return; buildBoard(); renderPlayers(); },
    onClose:()=>{ if(profileWorkspace&&profileWorkspace.closed)profileWorkspace=null; syncSectionRail(); if (UI.settings && !UI.settings.hidden) renderSettings();
      const next = sectionRailPending?.section;
      if (next !== "learn") sectionRail?.buttons.get(next || "playstyle")?.focus({preventScroll:true});
      if(deferredPracticeAdvance){deferredPracticeAdvance=false;const practice=S.practice;setTimeout(()=>{if(S.practice===practice&&!profileOwnsBoard())practiceAdvance();},1300);} }});
  openingProfile = false;
  syncSectionRail();
  try { await profileWorkspace.open(); }
  catch (error) { console.warn(error); toast("The player profile could not open."); profileWorkspace?.close(); }
}

async function openLearning({fromTour = false} = {}) {
  pauseBackgroundAnalysis();
  if (learningWorkspace || openingLearning || openingProfile) return;
  explanationPreview.cancel();
  // From the profile: it stays on screen while learning loads, and hands over as learning mounts.
  const fromProfile = !!profileWorkspace;
  if (!fromTour) learningAnnouncement?.close();
  openingLearning = true;
  const positions = S.positions;
  let LearningWorkspace;
  try { ({LearningWorkspace} = await loadLearningWorkspace()); }
  catch (error) { console.warn(error); toast("Learning could not load. Try opening it again."); return; }
  finally { openingLearning = false; }
  if (S.positions !== positions) return;
  _cancelPromotion?.();
  _cancelBoardDrag?.();
  if (learningWorkspace) return;
  // Finish an already-started practice animation before freezing its exact board.
  if (S.practice && (S.practice.rolling || S.practice.demoing || S.practice.busy)) {
    toast("Let the current practice move finish, then open learning."); return;
  }
  const playing = !!S.autoTimer;
  if (playing) { clearInterval(S.autoTimer); S.autoTimer = null; renderControls(); }
  const sourceFen=activePos().fen, wasAnalysis=S.analysisMode, wasBlank=S.blank;
  const snapshot = {idx:S.idx, flipped:S.flipped, selectedSq:wasAnalysis?null:S.selectedSq,
    lineWalking:!wasAnalysis&&S.lineWalking, bestWalking:!wasAnalysis&&S.bestWalking};
  stopLineWalk();
  if(wasAnalysis)exitAnalysis(undefined,{render:false});
  setSettingsOpen(false);
  hideBoardBadgeTip();
  // Learning snapshots the board's children for restoration. Transient review
  // reactions must not become part of that saved board.
  reviewEffects.clear();
  learningWorkspace = new LearningWorkspace({document, storage:browserAPI.storage.local, makePiece, url:_url, translate:text=>i18n.workspace(text),
    explanationLanguage:()=>i18n.explanations, settings:()=>S.settings, flipped:S.flipped, book:()=>BOOK || {}, startDrag, onPuzzleWrong:playWrongSound, onPuzzleMove:playSanSound, onPuzzlePremove:playPremoveSound, onOpeningMove:playSanSound, onFreeMove:playSanSound, onPuzzleSuccess:playPuzzleSuccess,
    createAnalysisEngine:build=>createEngine({Hash:S.settings.engineHash, "Skill Level":S.settings.engineSkill}, build),
    navigationButton:sectionRail?.buttons.get("review"),
    embedded:{stage:UI.canvas, boardWrap:UI.boardWrap, fen:sourceFen, reviewFen:activePos().fen, startDrag,
      beforeMount:fromProfile?()=>profileWorkspace?.close({handoff:true}):null,
      restoreBoard:()=>{
        paintBoard({restoring:true});
        if(wasAnalysis){renderEvalBar();renderPlayers();renderControls();renderReview();renderEngineCurrent();}
      },
      drawArrow:(from,to,flipped)=>learningArrow(from,to,flipped,USER_ARROW_COLOR),
      drawBestArrow},
    onClosing:syncSectionRail,
    onClose:()=>{
      learningWorkspace = null;
      syncSectionRail();
      alignPlayers();
      if (UI.settings && !UI.settings.hidden) renderSettings();
      // Handed over to the profile: it has the focus, and nothing resumes on the review behind it.
      const handedOver=profileOwnsBoard();
      if(wasBlank)return;
      S.idx=snapshot.idx; S.flipped=snapshot.flipped; S.selectedSq=snapshot.selectedSq;
      if(!S.practice){paintBoard();}
      renderControls();
      if(handedOver)return;
      if(deferredPracticeAdvance){
        deferredPracticeAdvance=false;
        const practice=S.practice;
        setTimeout(()=>{if(S.practice===practice)practiceAdvance();},1300);
      }
      if(playing&&!S.practice&&!S.analysisMode)toggleAuto();
      if(snapshot.bestWalking)playBestMoves();
      else if(snapshot.lineWalking)startLineWalk();
    }});
  syncSectionRail();
  const puzzleData = tourPuzzles;
  tourPuzzles = null;
  await learningWorkspace.open({puzzleData, fromTour});
}

/* ---------------- Loading indicator ----------------
   Animation shown in place of the accuracy/elo number while Stockfish
   is still analyzing. The color is inherited from the parent (currentColor). */
function loaderNode(extraClass = "", color = null, style = "wave") {
  const variant = style === "bounce" ? "bounce" : "wave";
  const props = { class: "ld ld-" + variant + (extraClass ? " " + extraClass : "") };
  if (color) props.style = { color };
  if (variant === "bounce") return el("span", props, el("i"), el("i"), el("i"));
  return el("span", props, el("i"), el("i"), el("i"), el("i"));
}
function accuracyPendingValue() {
  const loader = loaderNode('', null, 'bounce');
  loader.setAttribute('role', 'img');
  loader.setAttribute('aria-label', 'Calculating');
  return loader;
}

/* ---------------- Movable modules (drag + resize + storage) ---------------- */
function makeMod(key, ...inner) {
  const handle = el("div", { class: "mod-handle", title: "Drag to move", html: HANDLE_SVG });
  const innerWrap = el("div", { class: "mod-inner" }, ...inner);
  // Three resize grips: east (width), south (height) and corner (both) — so the size
  // can be adjusted reliably in both directions on each axis.
  const gripE = el("div", { class: "mod-resize e", title: "Drag to change width" });
  const gripS = el("div", { class: "mod-resize s", title: "Drag to change height" });
  const gripSE = el("div", { class: "mod-resize se", title: "Drag to resize", html: GRIP_SVG });
  const select = el("button", {type:"button",class:"mod-select","aria-label":"Select "+key+" panel","aria-pressed":"false",
    onclick:e=>{e.stopPropagation();togglePanelSelection(key);}}, "✓");
  const mod = el("div", { class: "mod", "data-mod": key }, handle, select, innerWrap, gripE, gripS, gripSE);
  makeMovable(mod, handle, { e: gripE, s: gripS, se: gripSE }, key);
  return mod;
}
let _saveLayoutT = null;
let canvasScale = 1;
// Persist the EXPANDED layout baseline. While the accuracy breakdown is collapsed, S.layout holds
// the shrunk geometry (accuracy panel shorter, modules below pulled up by `delta`). Saving that
// as-is would let the next boot's collapse subtract `delta` a second time, so each session the
// modules below Accuracy (e.g. the Engine panel) would creep upward. Adding the offset back before
// persisting keeps the stored baseline expanded, so the boot collapse subtracts `delta` exactly once.
function layoutForSave() {
  if (!S._accReflow) return S.layout;
  const { delta, belowKeys } = S._accReflow;
  const out = structuredClone(S.layout);
  if (out.accuracy) out.accuracy.h += delta;
  for (const k of belowKeys) if (out[k]) out[k].y += delta;
  return out;
}
function saveLayout(immediate = false) {
  clearTimeout(_saveLayoutT);
  const persist = () => browserAPI.storage.local.set({ layout: layoutForSave(), layoutMode: S.layoutMode, layoutVersion: LAYOUT_VERSION });
  if (immediate) return persist();
  _saveLayoutT = setTimeout(persist, 250);
}
// "auto" = the responsive layout in styles.css, which fits any window. "custom" = the free canvas the
// user arranged in Reorganize mode, placed from S.layout and zoomed to fit the window.
const isCustomLayout = () => S.layoutMode === "custom";
function isResponsiveModern() {
  // Panel-design edits may label the setup Custom without changing its geometry.
  // Only genuine panel arrangement edits should switch to a fitted free canvas.
  return isCustomLayout() && baseUiSetup() === 'modern' && setupLayoutMatches(layoutForSave(), S.layoutMode);
}
function referenceLayout() {
  const modern = isResponsiveModern();
  const build = height => fullHdReferenceLayout(modern ? MODERN_LAYOUT : DEFAULT_LAYOUT,
    window.innerWidth, height, accuracyLayoutExpanded(), modern, modern && S.settings.engineAutoHeight === true ? S._engineFit : 0);
  let layout = build(window.innerHeight);
  // With no room beside the panels (a tall laptop), the section rail becomes a row
  // under the header: the layout then leaves it that height, so nothing runs off the bottom.
  const row = !!sectionRail?.element.matches(".is-compact:not([hidden])");
  if (layout && !sectionRailFitsBeside(layout, window.innerWidth, {row})) layout = build(window.innerHeight - SECTION_ROW_HEIGHT) || layout;
  if (layout && modern && S.settings.reviewMode === "dopamine") {
    // Give explanations room in the default arrangement, without saving over
    // the user's Normal layout or changing a manually arranged canvas.
    const extra = Math.min(150, layout.moves.h * .4);
    layout.review.h += extra;
    for (const key of ["graph", "moves", "accuracy"]) layout[key].y += extra;
    for (const key of ["moves", "accuracy"]) layout[key].h -= extra;
  }
  return layout;
}
/**
 * How much larger than at 1920x1080 the review is drawn right now (1440p, 4K):
 * the player profile grows with it, so its text keeps the same size next to the
 * board and the top bar. Smaller screens and free canvases keep 1.
 */
function profileUiScale() {
  const now = isCustomLayout() && !isResponsiveModern() ? null : referenceLayout();
  if (!now) return 1;
  const modern = isResponsiveModern();
  const base = fullHdReferenceLayout(modern ? MODERN_LAYOUT : DEFAULT_LAYOUT, 1920, 1080, accuracyLayoutExpanded(), modern, 0);
  const scale = base ? panelScale(now.review) / panelScale(base.review) : 1;
  return Number.isFinite(scale) ? Math.max(1, scale) : 1;
}
const selectedPanels = new Set();
let cancelPanelGesture = null;
function visiblePanelKeys() {
  return [...UI.canvas.querySelectorAll('.mod')].filter(mod=>!mod.hidden&&getComputedStyle(mod).display!=="none"&&S.layout[mod.dataset.mod]).map(mod=>mod.dataset.mod);
}
function selectedPanelKeys() {return visiblePanelKeys().filter(key=>selectedPanels.has(key));}
function togglePanelSelection(key) {
  if(!S.reorganize)return;
  if(selectedPanels.has(key))selectedPanels.delete(key);else selectedPanels.add(key);
  syncPanelSelection();
}
function syncPanelSelection() {
  const group=selectedPanelKeys().length>1;
  for(const mod of UI.canvas.querySelectorAll('.mod')){
    const selected=S.reorganize&&selectedPanels.has(mod.dataset.mod);
    mod.classList.toggle('panel-selected',selected);
    mod.querySelector('.mod-select').setAttribute('aria-pressed',String(selected));
    mod.querySelector('.mod-handle').title=selected&&group?'Drag to move selected panels':'Drag to move';
    for(const grip of mod.querySelectorAll('.mod-resize'))grip.title=selected&&group?'Drag to scale selected panels':grip.classList.contains('e')?'Drag to change width':grip.classList.contains('s')?'Drag to change height':'Drag to resize';
  }
  renderReorgBanner();
}
function selectPanels(keys) {
  selectedPanels.clear();for(const key of keys)selectedPanels.add(key);syncPanelSelection();
}
function selectRightPanels() {
  const board=S.layout.board;if(!board)return;
  selectPanels(visiblePanelKeys().filter(key=>S.layout[key].x>=board.x+board.w-2));
}
function panelLayoutExport() {
  return {schema:"chess-review-layout-v1",layoutVersion:LAYOUT_VERSION,layoutMode:S.layoutMode,
    layout:structuredClone(layoutForSave()),displayedLayout:structuredClone(isCustomLayout()?S.layout:snapshotLayout()),accuracyExpanded:S.qbreakExpanded,
    visiblePanels:visiblePanelKeys(),viewport:{width:window.innerWidth,height:window.innerHeight,devicePixelRatio:window.devicePixelRatio||1}};
}
function exportPanelLayout() {
  const blob=new window.Blob([JSON.stringify(panelLayoutExport(),null,2)+"\n"],{type:"application/json"});
  const url=window.URL.createObjectURL(blob),link=el("a",{href:url,download:"chess-review-layout.json"});
  document.body.append(link);link.click();link.remove();setTimeout(()=>window.URL.revokeObjectURL(url),1000);
}
// Read a file written by exportPanelLayout(). Its `layout` holds the expanded Accuracy baseline,
// the same form saveLayout() stores. Panels missing from the file keep the current setup's box.
function parsePanelLayout(data) {
  if (!data || data.schema !== "chess-review-layout-v1" || !data.layout || typeof data.layout !== "object") return null;
  const baseline = setupLayout(), layout = {};
  let found = 0;
  for (const key of Object.keys(baseline)) {
    const box = data.layout[key];
    if (box === undefined) { layout[key] = baseline[key]; continue; }
    const valid = box && ["x", "y", "w", "h"].every(p => Number.isFinite(box[p])) && box.w > 0 && box.h > 0
      && (box.scale === undefined || (Number.isFinite(box.scale) && box.scale > 0));
    if (!valid) return null;
    layout[key] = { x: box.x, y: box.y, w: box.w, h: box.h, ...(box.scale === undefined ? {} : { scale: box.scale }) };
    found++;
  }
  return found ? { layout, layoutMode: data.layoutMode === "custom" ? "custom" : "auto" } : null;
}
async function applyPanelLayout(data) {
  const imported = parsePanelLayout(data);
  if (!imported) { toast("That file isn't a Chess Review panel layout."); return false; }
  cancelPanelGesture?.();
  S._accReflow = null;
  S.layout = imported.layout;
  S.layoutMode = imported.layoutMode;
  if (S.reorganize) toggleReorganize();
  if (!accuracyLayoutExpanded()) reflowAccuracy(false);
  applyLayoutMode();
  const setup = baseUiSetup();
  const patch = setupDesignsMatch() && setupLayoutMatches(layoutForSave(), S.layoutMode)
    ? { uiSetup: setup, uiSetupBase: setup } : customUiSetupPatch();
  Object.assign(S.settings, patch);
  await Promise.all([saveLayout(true), writeSettings(patch)]);
  requestAnimationFrame(alignPlayers);
  if (UI.settings && !UI.settings.hidden) renderSettings();
  toast("Panel layout imported.");
  return true;
}
function importPanelLayout() {
  const inp = el("input", { type: "file", accept: "application/json,.json", style: { display: "none" } });
  inp.addEventListener("cancel", () => inp.remove());
  inp.addEventListener("change", async () => {
    const file = inp.files && inp.files[0];
    inp.remove();
    if (!file) return;
    if (file.size > 1024 * 1024) { toast("That file is too large to be a panel layout."); return; }
    let data = null;
    try { data = JSON.parse(await file.text()); } catch {}
    await applyPanelLayout(data);
  });
  document.body.append(inp);
  inp.click();
}
function applyPanelBox(mod,b) {
  mod.style.left=b?b.x+"px":"";mod.style.top=b?b.y+"px":"";
  mod.style.width=b?b.w+"px":"";mod.style.height=b?b.h+"px":"";
  const scale=b?panelScale(b):1,inner=mod.querySelector('.mod-inner');
  inner.style.flex=scale===1?"":"none";
  inner.style.width=scale===1?"":b.w/scale+"px";inner.style.height=scale===1?"":b.h/scale+"px";
  inner.style.transform=scale===1?"":"scale("+scale+")";inner.style.transformOrigin=scale===1?"":"top left";
}
function panelContentScale(key) {
  return isCustomLayout() && !isResponsiveModern() ? panelScale(S.layout[key]) : panelScale(referenceLayout()?.[key]);
}
function accuracyLayoutExpanded() {
  return panelDesign('accuracy', S.settings) === 'original' ? S.originalAccuracyExpanded : S.qbreakExpanded;
}
function applyLayoutMode() {
  applyLayout(); growCanvas();
}
function fitPracticeFeedback(layout) {
  const feedback = S.practice && UI.review.querySelector('.practice-feedback');
  if (!feedback?.offsetHeight) return;
  const panel = feedback.closest('.insight-panel');
  const body = feedback.parentElement;
  const {review, graph, moves, accuracy} = layout;
  const needed = (panel.offsetHeight - body.clientHeight + feedback.offsetHeight) * panelScale(review);
  // Keep the board and controls fixed. Take space from the two scrollable panels below Insights.
  const available = Math.min(moves.h - 48 * panelScale(moves), accuracy.h - 48 * panelScale(accuracy));
  const extra = Math.max(0, Math.min(available, Math.ceil(needed - review.h)));
  review.h += extra;
  if (graph.y < moves.y) graph.y += extra;
  moves.y += extra; moves.h -= extra;
  accuracy.y += extra; accuracy.h -= extra;
}
function applyLayout() {
  UI.canvas.classList.add("no-concepts");
  UI.canvas.classList.remove("desktop-layout");
  const custom = isCustomLayout() && !isResponsiveModern(), reference = referenceLayout();
  UI.canvas.classList.toggle('auto', !custom);
  UI.canvas.classList.toggle('canvas', custom);
  UI.canvas.classList.toggle('original-accuracy-expanded',panelDesign('accuracy',S.settings)==='original'&&S.originalAccuracyExpanded);
  UI.canvas.classList.toggle('full-hd-reference',!!reference);
  UI.canvas.classList.toggle('reference-components',!custom||!!reference);
  UI.canvas.style.setProperty('--reference-factor',reference?reference.review.scale/(DEFAULT_LAYOUT.review.scale*.87):1);
  UI.canvas.closest('.app').style.setProperty('--reference-chrome-scale',reference?Math.max(1,reference.review.scale/(DEFAULT_LAYOUT.review.scale*.87)):1);
  const boxes=custom?S.layout:reference;
  if (!custom && reference) fitPracticeFeedback(reference);
  for (const mod of UI.canvas.querySelectorAll(".mod")) applyPanelBox(mod,boxes?.[mod.dataset.mod]);
  fitEnginePanel({animate:false});
  scheduleAccuracyFit();
  requestAnimationFrame(positionSettings);
}
// Freeze the automatic layout into free-canvas boxes, so Reorganize starts from exactly what is on
// screen. Hidden modules (eval bar or coach switched off) keep their default box.
function snapshotLayout() {
  const base = UI.canvas.parentElement.getBoundingClientRect();
  const out = structuredClone(DEFAULT_LAYOUT);
  const reference=referenceLayout();
  for (const mod of UI.canvas.querySelectorAll(".mod")) {
    if(reference&&(!isCustomLayout()||isResponsiveModern())) {out[mod.dataset.mod]={...reference[mod.dataset.mod]};continue;}
    const r = mod.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    // Preserve the rendered geometry when unlocking panels; grid snapping applies
    // only to an actual user drag, not to the responsive layout snapshot.
    out[mod.getAttribute("data-mod")] = { x:r.left-base.left, y:r.top-base.top, w:r.width, h:r.height };
  }
  return out;
}
// Space kept right of and below layouts extending beyond the default desktop envelope.
const CANVAS_MARGIN = 12;
// Right and bottom edge of a module layout (px), floored at 600 so a near-empty canvas keeps a sane size.
function layoutExtent(layout) {
  let maxB = 600, maxR = 600;
  for (const [key, b] of Object.entries(layout)) { if(key === "concepts")continue; maxB = Math.max(maxB, b.y + b.h); maxR = Math.max(maxR, b.x + b.w); }
  return { maxR, maxB };
}
function growCanvas() {
  const viewport=UI.canvas.parentElement;
  if (!isCustomLayout() || isResponsiveModern()) {
    canvasScale=1;
    for(const key of ['minHeight','minWidth','width','height','transform','transformOrigin','marginLeft'])UI.canvas.style[key]="";
    viewport.style.height="";viewport.classList.remove('custom-viewport');
    return;
  }
  const {pageW,pageH}=layoutPageSize(S.layout),height=pageH-TOPBAR_H;
  const top=viewport.getBoundingClientRect().top||TOPBAR_H;
  const width=window.innerWidth||innerWidth,availableHeight=(window.innerHeight||innerHeight)-top;
  canvasScale=Math.min(2,viewportGrowth(window.innerHeight||innerHeight),width/pageW,Math.max(1,availableHeight)/height);
  UI.canvas.style.setProperty('--layout-grid-line',1/canvasScale+'px');
  UI.canvas.style.minWidth=UI.canvas.style.width=pageW+'px';
  UI.canvas.style.minHeight=UI.canvas.style.height=height+'px';
  UI.canvas.style.transform='scale('+canvasScale+')';UI.canvas.style.transformOrigin='top left';
  UI.canvas.style.marginLeft='0px';
  viewport.style.height=height*canvasScale+'px';viewport.classList.add('custom-viewport');
}
// What collapsing the accuracy breakdown is worth on the canvas: the hidden rows' height (+ the
// column row-gap), and modules below it in the same column. Playback controls stay anchored.
function accuracyReflowInfo(layout = S.layout) {
  const acc = layout.accuracy;
  // Saved custom layouts use the old expanded baseline. Its original compact
  // inset was three 22px rows plus 7px gaps, independent of the selected page.
  const delta = 87 * panelScale(acc);
  const belowKeys = [];
  for (const [k, o] of Object.entries(layout)) {
    if (k === "accuracy" || k === "controls") continue;
    const overlapX = o.x < acc.x + acc.w && o.x + o.w > acc.x;
    if (overlapX && o.y >= acc.y + acc.h - 1) belowKeys.push(k);
  }
  return { delta, belowKeys };
}
// Keep the Accuracy module and everything stacked below it glued together when the category list
// expands/collapses on the custom canvas (the automatic layout reflows on its own). The saved
// layout is sized for the EXPANDED list, so that's the baseline: collapsing SHRINKS the module by
// the hidden rows' height and pulls every module below it up by the same amount (constant gap);
// expanding restores it. Not persisted, so the saved baseline stays the expanded one.
function reflowAccuracy(expanded) {
  if (!UI.canvas || !isCustomLayout()) return;
  const acc = S.layout.accuracy; if (!acc) return;
  if (!expanded && !S._accReflow) {
    const { delta, belowKeys } = accuracyReflowInfo();
    acc.h = Math.max(MINH*panelScale(acc), acc.h - delta);
    for (const k of belowKeys) S.layout[k].y = Math.max(0, S.layout[k].y - delta);
    S._accReflow = { delta, belowKeys };
  } else if (expanded && S._accReflow) {
    // Expand: restore the panel's height and push the same modules back down.
    const { delta, belowKeys } = S._accReflow;
    acc.h += delta;
    for (const k of belowKeys) if (S.layout[k]) S.layout[k].y += delta;
    S._accReflow = null;
  }
  applyLayout(); growCanvas();
}
// The visible grid and snapping share the canvas origin, even when zoomed to fit.
function layoutGridSize() {
  return LAYOUT_GRIDS.some(([size])=>size===S.settings.layoutGridSize) ? S.settings.layoutGridSize : DEFAULT_SETTINGS.layoutGridSize;
}
function snapGrid(v) { const size=layoutGridSize();return Math.round(v/size)*size; }
function snapPanelEdge(origin, size, delta, minimum) {
  if(!delta)return size;
  const grid=layoutGridSize(),edge=Math.max(snapGrid(origin+size+delta),Math.ceil((origin+minimum)/grid)*grid);
  return edge-origin;
}
function setLayoutGridSize(value) {
  cancelPanelGesture?.();
  S.settings.layoutGridSize=Number(value);
  S.settings.layoutGridSize=layoutGridSize();
  renderReorgBanner();
  return writeSettings({layoutGridSize:S.settings.layoutGridSize});
}
function makeMovable(mod, handle, grips, key) {
  const begin=(kind,target)=>(e)=>{
    if(!S.reorganize||e.button!==0)return;
    e.preventDefault();e.stopPropagation();
    cancelPanelGesture?.();
    if(e.ctrlKey||e.metaKey||e.shiftKey){togglePanelSelection(key);return;}
    if(!selectedPanels.has(key))selectPanels([key]);
    const responsive = isResponsiveModern() ? {layout:structuredClone(S.layout), reflow:S._accReflow&&structuredClone(S._accReflow)} : null;
    if (responsive) {
      // Materialize the displayed preset only when a gesture begins. Cancelled
      // gestures and clicks restore its responsive baseline without saving edits.
      S.layout = snapshotLayout();
      S._accReflow = responsive.reflow ? accuracyReflowInfo() : null;
    }
    const keys=selectedPanelKeys(),group=keys.length>1,start=structuredClone(S.layout),reflow=S._accReflow&&structuredClone(S._accReflow);
    const bounds=panelGroupBounds(start,keys),box=start[key],sx=e.clientX,sy=e.clientY,gestureScale=canvasScale;
    if(!bounds||!box)return;
    clearTimeout(_saveLayoutT);
    for(const name of keys)UI.canvas.querySelector('[data-mod="'+name+'"]').classList.add(kind==='move'?'dragging':'resizing');
    try{target.setPointerCapture(e.pointerId);}catch{}
    const apply=ev=>{
      const dx=(ev.clientX-sx)/gestureScale,dy=(ev.clientY-sy)/gestureScale;
      if(kind==='move')S.layout=movePanelGroup(start,keys,dx?snapGrid(bounds.x+dx)-bounds.x:0,dy?snapGrid(bounds.y+dy)-bounds.y:0);
      else if(group){
        const rx=box.x+box.w-bounds.x,ry=box.y+box.h-bounds.y;
        const factor=kind==='e'?1+dx/rx:kind==='s'?1+dy/ry:1+(dx*rx+dy*ry)/(rx*rx+ry*ry);
        S.layout=scalePanelGroup(start,keys,factor);
        if(reflow&&keys.includes('accuracy'))S._accReflow={...reflow,delta:reflow.delta*S.layout.accuracy.w/start.accuracy.w};
      }else{
        const b={...box};
        if(kind.includes('e'))b.w=snapPanelEdge(box.x,box.w,dx,modMinW(key));
        if(kind.includes('s'))b.h=snapPanelEdge(box.y,box.h,dy,modMinH(key));
        S.layout={...start,[key]:b};
      }
      applyLayout();growCanvas();if(keys.includes('board'))alignPlayers();
    };
    const move=ev=>{if(ev.pointerId===e.pointerId)apply(ev);};
    const finish=(cancelled,ev)=>{
      if(ev&&ev.pointerId!==e.pointerId)return;
      window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',cancel);window.removeEventListener('blur',blur);
      try{target.releasePointerCapture(e.pointerId);}catch{}
      cancelPanelGesture=null;
      if(cancelled){S.layout=responsive?.layout||start;S._accReflow=responsive?responsive.reflow:reflow;applyLayout();growCanvas();}
      else if(ev)apply(ev);
      for(const name of keys)UI.canvas.querySelector('[data-mod="'+name+'"]').classList.remove('dragging','resizing');
      if(!cancelled&&JSON.stringify(S.layout)!==JSON.stringify(start))writeSettings(customUiSetupPatch());
      else if(responsive&&!cancelled){S.layout=responsive.layout;S._accReflow=responsive.reflow;applyLayout();growCanvas();}
      saveLayout();if(keys.includes('board'))alignPlayers();
    };
    const up=ev=>finish(false,ev),cancel=ev=>finish(true,ev),blur=()=>finish(true);
    cancelPanelGesture=blur;
    window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',cancel);window.addEventListener('blur',blur);
  };
  handle.addEventListener('pointerdown',begin('move',handle));
  for(const dir of ['e','s','se'])grips[dir].addEventListener('pointerdown',begin(dir,grips[dir]));
}
function baseUiSetup() {
  return UI_SETUPS[S.settings.uiSetup]?.designs ? S.settings.uiSetup
    : UI_SETUPS[S.settings.uiSetupBase]?.designs ? S.settings.uiSetupBase : '';
}
function customUiSetupPatch() {
  const patch = {uiSetup:'custom', uiSetupBase:baseUiSetup()};
  Object.assign(S.settings,patch);
  return patch;
}
function setupDesignsMatch() {
  const setup = UI_SETUPS[baseUiSetup()];
  return !!setup && Object.entries(setup.designs).every(([key,value])=>S.settings[key]===value);
}
function setupLayout() {
  return structuredClone(baseUiSetup() === 'modern' ? MODERN_LAYOUT : DEFAULT_LAYOUT);
}
function setupLayoutMode() {
  return UI_SETUPS[baseUiSetup()]?.layoutMode || 'auto';
}
function setupLayoutMatches(layout,mode) {
  const baseline=setupLayout();
  return mode===setupLayoutMode()&&Object.keys(layout).every(key=>key in baseline)&&Object.entries(baseline).every(([key,box])=>
    ['x','y','w','h','scale'].every(prop=>Math.abs((layout[key]?.[prop]??(prop==='scale'?1:NaN))-(box[prop]??1))<1e-6));
}
// Restore the selected setup's starting arrangement and window-dependent fit.
async function resetLayout() {
  cancelPanelGesture?.();
  S._accReflow = null;   // drop any collapse offset so the fresh layout isn't double-adjusted
  S.layout = setupLayout();
  S.layoutMode = setupLayoutMode();
  if (S.reorganize) toggleReorganize();
  if (!accuracyLayoutExpanded()) reflowAccuracy(false);
  applyLayoutMode();
  // Reset is a committed action: a reload must not cancel a pending debounce.
  const uiSetup = setupDesignsMatch() ? baseUiSetup() : 'custom';
  const savedSettings = S.settings.uiSetup === uiSetup ? Promise.resolve() : writeSettings({uiSetup,uiSetupBase:baseUiSetup()});
  S.settings.uiSetup = uiSetup;
  const saved = saveLayout(true);
  requestAnimationFrame(alignPlayers);
  await Promise.all([saved, savedSettings, initTabZoom({resetZoom:true})]);
  if (UI.settings && !UI.settings.hidden) renderSettings();
}
// Reorganize mode: while ON, panels can be dragged/resized (handles + grips appear); while OFF
// they're locked and hover shows nothing. The arranged layout auto-saves and persists. Entering it
// from the automatic layout freezes what is on screen into a custom canvas first.
function toggleReorganize() {
  if(S.blank){toast("Open a game to reorganize review panels.");return;}
  if (!S.reorganize && !isCustomLayout()) {
    S.layout = snapshotLayout();
    // The snapshot holds the breakdown as it is shown; record the collapse offset so the saved
    // baseline is the expanded one, like every other canvas layout (see layoutForSave()).
    S._accReflow = accuracyLayoutExpanded() ? null : accuracyReflowInfo();
    S.layoutMode = "custom";
    applyLayoutMode();
    saveLayout();
    // The snapshot already fits at the current zoom. Refitting here would change
    // every panel's apparent size just for unlocking its drag handles.
  }
  cancelPanelGesture?.();
  S.reorganize = !S.reorganize;
  if (S.reorganize) reviewEffects.clear();
  if(!S.reorganize)selectedPanels.clear();
  UI.canvas.classList.toggle("reorganizing", S.reorganize);
  scheduleSectionRail();
  if (S.reorganize && UI.settings) setSettingsOpen(false);
  syncPanelSelection();
  if (UI.settings && !UI.settings.hidden) renderSettings();   // refresh the button label if open
}
let reorgToolbarPosition = null, reorgToolbarMinimized = false, cleanupReorgToolbar = null;
function positionReorgToolbar(banner, x, y) {
  const rect=banner.getBoundingClientRect(),margin=8;
  const left=Math.max(margin,Math.min(x,window.innerWidth-rect.width-margin));
  const top=Math.max(margin,Math.min(y,window.innerHeight-rect.height-margin));
  reorgToolbarPosition={x:left,y:top};
  Object.assign(banner.style,{left:left+'px',top:top+'px',bottom:'auto',transform:'none'});
}
function makeReorgToolbarMovable(banner) {
  const handle=banner.querySelector('.reorg-drag');
  let cancelDrag=null;
  handle.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    e.preventDefault();e.stopPropagation();cancelDrag?.();
    const rect=banner.getBoundingClientRect(),previous=reorgToolbarPosition&&{...reorgToolbarPosition};
    try{handle.setPointerCapture(e.pointerId);}catch{}
    banner.classList.add('toolbar-dragging');
    const move=ev=>{
      if(ev.pointerId!==e.pointerId)return;
      positionReorgToolbar(banner,rect.left+ev.clientX-e.clientX,rect.top+ev.clientY-e.clientY);
    };
    const finish=(cancelled,ev)=>{
      if(ev&&ev.pointerId!==e.pointerId)return;
      if(!cancelled&&ev)move(ev);
      window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);
      window.removeEventListener('pointercancel',cancel);window.removeEventListener('blur',blur);
      try{handle.releasePointerCapture(e.pointerId);}catch{}
      banner.classList.remove('toolbar-dragging');cancelDrag=null;
      if(cancelled){
        reorgToolbarPosition=previous;
        if(previous)positionReorgToolbar(banner,previous.x,previous.y);
        else for(const key of ['left','top','bottom','transform'])banner.style[key]='';
      }
    };
    const up=ev=>finish(false,ev),cancel=ev=>finish(true,ev),blur=()=>finish(true);
    cancelDrag=blur;
    window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);
    window.addEventListener('pointercancel',cancel);window.addEventListener('blur',blur);
  });
  handle.addEventListener('keydown',e=>{
    const direction={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(!direction)return;
    e.preventDefault();e.stopPropagation();
    const rect=banner.getBoundingClientRect(),step=e.shiftKey?10:1;
    positionReorgToolbar(banner,rect.left+direction[0]*step,rect.top+direction[1]*step);
  });
  const resize=()=>{cancelDrag?.();if(reorgToolbarPosition)positionReorgToolbar(banner,reorgToolbarPosition.x,reorgToolbarPosition.y);};
  window.addEventListener('resize',resize);
  return ()=>{cancelDrag?.();window.removeEventListener('resize',resize);};
}
function renderReorgBanner() {
  let banner=document.querySelector('.reorg-banner');
  if(!S.reorganize){cleanupReorgToolbar?.();cleanupReorgToolbar=null;banner?.remove();return;}
  if(!banner){
    banner=el('div',{class:'reorg-banner',role:'toolbar','aria-label':'Reorganize panels'},
      el('div',{class:'reorg-bar'},
        el('button',{type:'button',class:'reorg-drag','aria-label':'Move layout toolbar',
          title:'Drag to move the toolbar, or use arrow keys. Select panels to move or scale them together.'},el('span',{'aria-hidden':'true',html:HANDLE_SVG}),el('span',{},'Layout')),
        el('label',{class:'reorg-grid'},'Grid',
          el('select',{'aria-label':'Layout grid spacing',onchange:e=>setLayoutGridSize(e.target.value)},
            ...LAYOUT_GRIDS.map(([size,name])=>el('option',{value:String(size)},name+' · '+size+' px')))),
        el('button',{type:'button',class:'reorg-minimize',onclick:()=>{reorgToolbarMinimized=!reorgToolbarMinimized;renderReorgBanner();}}),
        el('button',{type:'button',class:'reorg-done',onclick:toggleReorganize},'Done')),
      el('div',{class:'reorg-actions'},
        el('button',{type:'button','data-reorg':'right',onclick:selectRightPanels},'Right panels'),
        el('button',{type:'button','data-reorg':'all',onclick:()=>selectPanels(visiblePanelKeys())},'All'),
        el('button',{type:'button','data-reorg':'clear',onclick:()=>selectPanels([])},'Clear'),
        el('span',{class:'reorg-count',role:'status'}),
        el('button',{type:'button','data-reorg':'export',onclick:exportPanelLayout},'Export')));
    document.body.append(banner);
    cleanupReorgToolbar=makeReorgToolbarMovable(banner);
  }
  banner.classList.toggle('is-minimized',reorgToolbarMinimized);
  banner.querySelector('.reorg-grid').hidden=reorgToolbarMinimized;
  banner.querySelector('.reorg-actions').hidden=reorgToolbarMinimized;
  const minimize=banner.querySelector('.reorg-minimize'),label=reorgToolbarMinimized?'Expand layout toolbar':'Minimize layout toolbar';
  minimize.textContent=reorgToolbarMinimized?'+':'−';
  minimize.setAttribute('aria-label',label);minimize.title=label;
  minimize.setAttribute('aria-expanded',String(!reorgToolbarMinimized));
  if(reorgToolbarPosition)positionReorgToolbar(banner,reorgToolbarPosition.x,reorgToolbarPosition.y);
  const count=selectedPanelKeys().length;
  const grid=layoutGridSize();
  UI.canvas.style.setProperty('--layout-grid-size',grid+'px');
  UI.canvas.style.setProperty('--layout-grid-major',grid*4+'px');
  banner.querySelector('.reorg-grid select').value=String(grid);
  banner.querySelector('.reorg-count').textContent=count+' panel'+(count===1?'':'s')+' selected';
  banner.querySelector('[data-reorg=clear]').disabled=!count;
}

/* ---------------- Board ---------------- */
function makeBoardBadge(cls, score = null) {
  return gradeBadge(cls, score, "sq-badge", {
    tabindex: "0",
    onkeydown: (e) => { if (e.key === "Escape") hideBoardBadgeTip(); },
  });
}
let boardBadgeTipTarget = null;
let boardBadgeTipTimer = null, boardBadgeTipEndTimer = null, boardBadgeTipRequest = 0;
let boardBadgeLabelKey = null;
const categoryLabelImages = new Map();
// Shared by the board and settings previews, so a preview is the actual design.
// Text nodes also let every new style support renamed categories without artwork generation.
function categoryLabelArtwork(cls, style) {
  const name = categoryName(cls);
  if (style === "original") {
    const img = el("img", { alt: "", draggable: "false" });
    const source = categoryLabelSource(cls);
    if (typeof source === "string") img.src = source;
    else source.then(src => { img.src = src; }).catch(() => { img.alt = name; });
    return img;
  }
  return el("span", { class: "category-label category-label--" + style,
    style: { "--label-color": QUALITY[cls].color }, "aria-hidden": "true" },
    style === "soft" ? null : el("span", { class: "category-label-mark" }),
    el("span", { class: "category-label-name" }, name));
}
function categoryLabelSource(cls) {
  const name = categoryName(cls);
  if (name === QUALITY[cls].name) return _url(`icons/labels/${cls}.png`);
  const key = JSON.stringify([cls, name]);
  if (!categoryLabelImages.has(key)) {
    const ready = document.fonts?.load(CATEGORY_LABEL_FONT, name) || Promise.resolve();
    categoryLabelImages.set(key, ready.then(() => categoryLabelPng(document, name, MOVE_GRADE_CONFIG[cls].color)));
    // Bound artwork retained after repeated renames.
    if (categoryLabelImages.size > 32) categoryLabelImages.delete(categoryLabelImages.keys().next().value);
  }
  return categoryLabelImages.get(key);
}
function positionBoardBadgeTip() {
  const tip = document.getElementById("boardBadgeTip"), target = boardBadgeTipTarget;
  if (!tip || !target?.isConnected) { hideBoardBadgeTip(); return; }
  const r = target.getBoundingClientRect();
  // Original artwork needs room for its overshoot; the new styles have a quiet slide.
  const w = tip.offsetWidth, h = tip.offsetHeight;
  const original = tip.dataset.style === "original", gap = original ? 2 : 8, margin = original ? 20 : 12;
  const left = Math.max(margin, Math.min(window.innerWidth - w - margin, r.left + r.width / 2 - w / 2));
  const above = r.top - h - gap;
  const top = Math.max(margin, Math.min(window.innerHeight - h - margin, above >= margin ? above : r.bottom + gap));
  tip.style.left = left + "px"; tip.style.top = top + "px";
}
function showBoardBadgeTip(target, cls) {
  const style = badgeLabelStyle();
  if (style === "off" || !QUALITY[cls] || !target.isConnected) return;
  hideBoardBadgeTip();
  const request = boardBadgeTipRequest;
  boardBadgeTipTarget = target;
  let tip = document.getElementById("boardBadgeTip");
  if (!tip) {
    tip = el("div", { id: "boardBadgeTip", class: "board-badge-tip", role: "img", "aria-hidden": "true" });
    document.body.append(tip);
    window.addEventListener("resize", positionBoardBadgeTip);
    window.addEventListener("scroll", positionBoardBadgeTip, true);
    window.addEventListener("blur", hideBoardBadgeTip);
  }
  tip.dataset.style = style;
  tip.setAttribute("aria-label", categoryName(cls));
  const reveal = () => {
    if (request !== boardBadgeTipRequest || !boardBadgeTipTarget?.isConnected || badgeLabelStyle() !== style) return;
    positionBoardBadgeTip();
    // Restart the entrance animation when the next move uses the same category.
    void tip.offsetWidth;
    tip.setAttribute("aria-hidden", "false"); tip.classList.add("show");
    boardBadgeTipTimer = setTimeout(() => {
      tip.classList.remove("show"); tip.classList.add("leaving");
    }, 1800);
    boardBadgeTipEndTimer = setTimeout(hideBoardBadgeTip, 2000);
  };
  if (style !== "original") {
    tip.replaceChildren(categoryLabelArtwork(cls, style));
    reveal();
    // Local fonts can finish loading after first paint. Re-anchor without restarting the timer.
    document.fonts?.ready.then(() => { if (request === boardBadgeTipRequest) positionBoardBadgeTip(); });
    return;
  }
  const img = el("img", { alt: "", draggable: "false", width: 280, height: 60 });
  tip.replaceChildren(img);
  img.onload = reveal;
  img.onerror = () => { if (request === boardBadgeTipRequest) hideBoardBadgeTip(); };
  const source = categoryLabelSource(cls);
  if (typeof source === "string") img.src = source;
  else source.then(src => { if (request === boardBadgeTipRequest) img.src = src; }).catch(() => {
    if (request === boardBadgeTipRequest) hideBoardBadgeTip();
  });
}
function hideBoardBadgeTip() {
  boardBadgeTipRequest++;
  clearTimeout(boardBadgeTipTimer); clearTimeout(boardBadgeTipEndTimer);
  boardBadgeTipTimer = boardBadgeTipEndTimer = null;
  boardBadgeTipTarget = null;
  const tip = document.getElementById("boardBadgeTip");
  if (tip) { tip.classList.remove("show", "leaving"); tip.setAttribute("aria-hidden", "true"); }
}
function syncBoardBadgeLabel(force = false) {
  const badge = UI.boardWrap.querySelector(".sq-badge");
  const cls = badge?.dataset.category;
  const key = badge ? JSON.stringify([S.analysisMode, S.idx, S.variation?.branchIdx, S.variation?.idx,
    badge.dataset.move, cls, categoryName(cls), badgeLabelStyle()]) : null;
  if (badgeLabelStyle() === "off" || !cls) { hideBoardBadgeTip(); boardBadgeLabelKey = null; return; }
  if (!force && key === boardBadgeLabelKey) {
    // Rebuilding or flipping the board must keep a live label attached to its badge.
    if (boardBadgeTipTarget && boardBadgeTipTarget !== badge) boardBadgeTipTarget = badge;
    if (boardBadgeTipTarget) positionBoardBadgeTip();
    return;
  }
  boardBadgeLabelKey = key;
  showBoardBadgeTip(badge, cls);
}
function makePiece(type, side) {
  // Only the two bundled SVG sets remain (Cburnett = "image", Merida); anything else → default set.
  const setFolder = BUNDLED_PIECE_SETS[S.settings.pieceStyle] || BUNDLED_PIECE_SETS.image;
  const code = (side === "w" ? "w" : "b") + type.toUpperCase(); // wK, bN …
  return el("img", { class: "piece-img", "data-piece": code, "data-set": setFolder,
    src: _url(`pieces-img/${setFolder}/${code}.svg`), alt: "", draggable: "false" });
}
function buildBoard() {
  explanationPreview.cancel();
  _cancelBoardDrag?.();
  _cancelPromotion?.();
  if (learningWorkspace?.embedded || profileOwnsBoard()) return;
  reviewEffects.clear();
  const files = ["a","b","c","d","e","f","g","h"];
  const ranks = [8,7,6,5,4,3,2,1];
  const rowOrder = S.flipped ? [...ranks].reverse() : ranks;
  const colOrder = S.flipped ? [...files].reverse() : files;
  const board = el("div", { class: "board ps-" + S.settings.pieceStyle });
  sqByName = {};
  rowOrder.forEach((rank, ri) => {
    colOrder.forEach((file, ci) => {
      const name = file + rank;
      const rIdx = 8 - rank, cIdx = files.indexOf(file);
      const light = (rIdx + cIdx) % 2 === 0;
      const sq = el("div", { class: "sq " + (light ? "light" : "dark") + (ri === 0 ? " top-row" : "") + (ci === colOrder.length - 1 ? " right-col" : "") });
      if (ci === 0) sq.append(el("span", { class: "coord rank" }, rank));
      if (ri === rowOrder.length - 1) sq.append(el("span", { class: "coord file" }, file));
      sqByName[name] = sq;
      board.append(sq);
    });
  });
  const existing = UI.boardWrap.querySelector(".board");
  if (existing) existing.replaceWith(board);
  else UI.boardWrap.append(board);
  clearBoardArt(board);
  paintBoard();
}
let mateMarkFen = null, mateMarkSquare = null;
function matedSquare(fen) {
  if (fen !== mateMarkFen) {
    mateMarkFen = fen;
    try { mateMarkSquare = matedKingSquare(new Chess(fen)); } catch { mateMarkSquare = null; }
  }
  return mateMarkSquare;
}
function paintBoard({restoring=false}={}) {
  explanationPreview.cancel();
  if (profileOwnsBoard()) return;
  if (learningWorkspace?.embedded&&!restoring) return;
  const pos = activePos();
  const boardEl = UI.boardWrap.querySelector(".board");
  if (boardEl) boardEl.classList.toggle("analysis", S.analysisMode);
  const rows = pos.fen.split(" ")[0].split("/");
  const occ = {};
  for (let r = 0; r < 8; r++) {
    let c = 0;
    for (const ch of rows[r]) { if (/\d/.test(ch)) c += +ch; else { occ["abcdefgh"[c] + (8 - r)] = ch; c++; } }
  }
  // In practice the board stays clean: the solve position shows no last-move highlight, and NO
  // move is categorized except the actual mistake being practiced (S.idx = solvePos+1, shown
  // during the slow replay). This keeps the board from hinting anything while you think.
  const solvePly = S.practice ? S.practice.spots[S.practice.i] - 1 : -1;
  const clean = !!S.practice && S.idx === solvePly;
  const showCat = !S.practice || S.idx === solvePly + 1;
  const landed = landingSquare(pos);
  const hl = clean ? new Set() : new Set([pos.from, landed].filter(Boolean));
  // Get classification for the current position (mainline or variation)
  let cls = null;
  if (showCat) {
    if (S.analysisMode && S.variation && S.variation.idx > 0) {
      // In analysis mode with variation: use the variation position's classification
      cls = pos.classif || null;
    } else if (!S.analysisMode) {
      // Mainline: use the mainline classification
      cls = S.classif[S.idx] || null;
    }
  }
  // The from/to squares are tinted with the classification color at 0.5 alpha;
  // without a classification we fall back to the neutral yellow highlight.
  const tint = cls && QUALITY[cls]
    ? `color-mix(in srgb, ${QUALITY[cls].color} 50%, transparent)`
    : null;
  const set = BUNDLED_PIECE_SETS[S.settings.pieceStyle] || BUNDLED_PIECE_SETS.image;
  const mated = matedSquare(pos.fen);
  for (const [name, sq] of Object.entries(sqByName)) {
    const oldBadge = sq.querySelector(".sq-badge");
    const keepBadge = oldBadge && name === landed && cls && oldBadge.dataset.category === cls
      && oldBadge.dataset.move === pos.fen;
    const ch = occ[name];
    const code = ch ? (ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase() : null;
    // Progress updates must not replace unchanged images mid-animation.
    let keepPiece = null;
    for (const piece of sq.querySelectorAll(".piece, .piece-svg, .piece-img")) {
      if (!keepPiece && code && piece.dataset.piece === code && piece.dataset.set === set) keepPiece = piece;
      else piece.remove();
    }
    if (oldBadge && !keepBadge) oldBadge.remove();
    const isHl = hl.has(name);
    sq.classList.toggle("hl", isHl);
    sq.classList.toggle("has-badge", name === landed && !!(cls && QUALITY[cls]));
    if (isHl && tint) sq.style.setProperty("--hl-color", tint);
    else sq.style.removeProperty("--hl-color");
    if (ch && !keepPiece) sq.append(makePiece(ch.toUpperCase(), ch === ch.toUpperCase() ? "w" : "b"));
    if (name === landed && cls && QUALITY[cls]) {
      if (keepBadge) updateGradeBadge(oldBadge, cls, activeMoveGrade());
      else {
        const badge = makeBoardBadge(cls, activeMoveGrade());
        badge.dataset.category = cls; badge.dataset.move = pos.fen;
        sq.append(badge);
      }
    }
  }
  if (boardEl) mateMark(boardEl, sqByName[mated], mated, S.flipped, S.settings);
  reviewEffects.update(boardEl, {
    key: JSON.stringify([S.pgn, S.idx, S.analysisMode, S.variation?.idx, pos.fen]),
    category: cls, square: landed, flipped: S.flipped,
    enabled: S.settings.reviewMode === "dopamine" && !learningWorkspace && !S.practice && !S.reorganize && !S.blank,
    motion: S.settings.uiAnim !== false,
  });
  if (clean && S.practice.resultBadge?.solvePos === solvePly) {
    const result = S.practice.resultBadge, square = sqByName[result.square];
    square?.classList.add("has-badge");
    square?.append(puzzleResultBadge(document, result.status));
  }
  syncBoardBadgeLabel();
  renderBestArrow();
  renderUserArrows();
  renderThreatArrow();
  renderUserMarks();
  renderSelection();
  renderPracticeHint();
}

/* ---------------- Best-move arrow ----------------
   Coordinate space: an 8×8 SVG over the board. The arrow starts near the outgoing
   edge of its origin square so its tail does not cover the piece. Respects S.flipped. */
function arrowXY(sq, flipped = S.flipped) {
  const f = sq.charCodeAt(0) - 97;          // a..h -> 0..7
  const r = parseInt(sq.slice(1), 10) - 1;  // 1..8 -> 0..7
  return flipped
    ? { x: (7 - f) + 0.5, y: r + 0.5 }      // black at the bottom
    : { x: f + 0.5, y: (7 - r) + 0.5 };     // white at the bottom
}
function arrowIsKnight(a, b) {
  const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y);
  return (dx === 1 && dy === 2) || (dx === 2 && dy === 1);
}
function arrowWaypoints(a, b) {
  if (!arrowIsKnight(a, b)) return [a, b];
  // Knight: go the LONG axis (the side with length 2) first, then a 90° elbow.
  const longHorizontal = Math.abs(b.x - a.x) === 2;
  const elbow = longHorizontal ? { x: b.x, y: a.y } : { x: a.x, y: b.y };
  return [a, elbow, b];
}
function arrowBuild(pts, headLen, headHalf) {
  const n = pts.length;
  const tip = pts[n - 1], prev = pts[n - 2];
  const dx = tip.x - prev.x, dy = tip.y - prev.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;                  // direction of the last leg
  const base = { x: tip.x - ux * headLen, y: tip.y - uy * headLen };
  const shaft = pts.slice(0, n - 1).concat([base]);
  // Move the tail toward the first leg's exit edge. On a straight arrow this
  // follows the move; on a knight arrow it follows the long leg to its elbow.
  const firstDx = pts[1].x - pts[0].x, firstDy = pts[1].y - pts[0].y;
  const firstMax = Math.max(Math.abs(firstDx), Math.abs(firstDy)) || 1;
  shaft[0] = { x: pts[0].x + firstDx / firstMax * 0.4,
               y: pts[0].y + firstDy / firstMax * 0.4 };
  const nx = -uy, ny = ux;                             // perpendicular
  const head = [
    { x: base.x + nx * headHalf, y: base.y + ny * headHalf },
    { x: base.x - nx * headHalf, y: base.y - ny * headHalf },
    tip,
  ];
  return { shaft, head };
}
const arrowFmt = (p) => `${+p.x.toFixed(4)},${+p.y.toFixed(4)}`;
function renderBestArrow() {
  if (learningWorkspace?.embedded || profileOwnsBoard()) return;
  const board = UI.boardWrap.querySelector(".board");
  if (!board) return;
  let svg = board.querySelector("svg.best-arrow");
  // While a clicked engine line auto-plays, hide the arrow — its per-position best move often
  // diverges from the line being shown (especially deeper in), which is misleading.
  if (S.lineWalking) { if (svg) svg.remove(); return; }
  // During mistake practice the arrow would give the answer away → hide it, unless the player
  // pressed Hint a second time, which shows exactly that arrow.
  let uci;
  if (S.practice) {
    const h = S.practiceHint;
    if (!h || h.level < 2) { if (svg) svg.remove(); return; }
    uci = h.from + h.to;
  } else {
    // If the user played the best move themselves (Best/Great/Brilliant), the arrow is redundant;
    // on a Book move it's meaningless (it's opening theory, not a single "best" move) — so the
    // arrow isn't shown on the mainline for any of those classifications.
    const cls = (!S.analysisMode && S.idx > 0) ? S.classif[S.idx] : null;
    if (cls === "best" || cls === "great" || cls === "brilliant" || cls === "book") { if (svg) svg.remove(); return; }
    // On the mainline: the best move in the position BEFORE the current one (the alternative to
    // the played move). In analysis mode: the current position's best move (live). See activeBest().
    const best = activeBest();
    uci = S.settings.bestArrow && best ? best.bestmove : null;
  }
  if (!uci || uci.length < 4) { if (svg) svg.remove(); return; }
  const a = arrowXY(uci.slice(0, 2)), b = arrowXY(uci.slice(2, 4));
  const headLen = S.settings.arrowHead;
  const headHalf = headLen * 0.70;                     // full head width ≈ 1.4× the length
  const { shaft, head } = arrowBuild(arrowWaypoints(a, b), headLen, headHalf);
  if (!svg) {
    svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "best-arrow");
    svg.setAttribute("viewBox", "0 0 8 8");
    svg.setAttribute("preserveAspectRatio", "none");
    board.append(svg);
  }
  // Group opacity flattens shaft+head together BEFORE fading — no double-alpha seam.
  const arrowColor = /^#[0-9a-f]{6}$/i.test(S.settings.bestArrowColor || "")
    ? S.settings.bestArrowColor : ARROW_COLOR;
  svg.replaceChildren(arrowNode(shaft, head, arrowColor));
}

function drawBestArrow(from, to, flipped) {
  const color = /^#[0-9a-f]{6}$/i.test(S.settings.bestArrowColor || "") ? S.settings.bestArrowColor : ARROW_COLOR;
  return learningArrow(from, to, flipped, color);
}

function learningArrow(from, to, flipped, color) {
  const a = arrowXY(from, flipped), b = arrowXY(to, flipped);
  const {shaft, head} = arrowBuild(arrowWaypoints(a, b), S.settings.arrowHead, S.settings.arrowHead * .70);
  return arrowNode(shaft, head, color);
}

// Keep saved arrow settings in attributes, never interpolate them into markup.
function arrowNode(shaft, head, color) {
  const node = (tag, attrs) => {
    const n = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, value] of Object.entries(attrs)) n.setAttribute(key, String(value));
    return n;
  };
  const group = node("g", { fill: color, opacity: S.settings.arrowOpacity });
  group.append(
    node("polyline", { points: shaft.map(arrowFmt).join(" "), fill: "none", stroke: color,
      "stroke-width": S.settings.arrowShaft, "stroke-linejoin": "round", "stroke-linecap": "butt" }),
    node("polygon", { points: head.map(arrowFmt).join(" "), stroke: "none" }),
  );
  return group;
}

/* ---------------- User arrows + square marking (analysis) ----------------
   The user marks/draws on the board with the RIGHT mouse button (like chess.com/lichess):
   • right-click + drag  → arrow (knight moves in an L-shape via the same geometry as the
     best-move arrow; same style settings opacity/shaft/head, just yellow/orange).
   • right-click on a single square (no drag) → mark the square (red tint, --mc-marked).
   Arrows/marks toggle by repeating the same action, are all cleared by a left-click
   on the board, and reset automatically when you change moves. */
function squareFromEvent(e) {
  const board = UI.boardWrap.querySelector(".board");
  if (!board) return null;
  const r = board.getBoundingClientRect();
  const x = e.clientX - r.left, y = e.clientY - r.top;
  if (x < 0 || y < 0 || x >= r.width || y >= r.height) return null;
  const col = Math.max(0, Math.min(7, Math.floor(x / (r.width / 8))));
  const row = Math.max(0, Math.min(7, Math.floor(y / (r.height / 8))));
  const files = ["a","b","c","d","e","f","g","h"];
  const ranks = [8,7,6,5,4,3,2,1];
  const file = (S.flipped ? [...files].reverse() : files)[col];
  const rank = (S.flipped ? [...ranks].reverse() : ranks)[row];
  return file + rank;
}
function toggleUserArrow(from, to) {
  if (!from || !to || from === to) return;
  const i = S.userArrows.findIndex((a) => a.from === from && a.to === to);
  if (i >= 0) S.userArrows.splice(i, 1);   // same arrow again → remove it
  else S.userArrows.push({ from, to });
  renderUserArrows();
}
// preview: temporary arrow during dragging (drawn on top of the saved ones).
function renderUserArrows(preview) {
  if (learningWorkspace?.embedded || profileOwnsBoard()) return;
  const board = UI.boardWrap.querySelector(".board");
  if (!board) return;
  let svg = board.querySelector("svg.user-arrows");
  const arrows = preview ? S.userArrows.concat([preview]) : S.userArrows;
  if (!arrows.length) { if (svg) svg.remove(); return; }
  if (!svg) {
    svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "user-arrows");
    svg.setAttribute("viewBox", "0 0 8 8");
    svg.setAttribute("preserveAspectRatio", "none");
    board.append(svg);
  }
  const headLen = S.settings.arrowHead;
  const headHalf = headLen * 0.70;
  svg.replaceChildren(...arrows.map((ar) => {
    const a = arrowXY(ar.from), b = arrowXY(ar.to);
    const { shaft, head } = arrowBuild(arrowWaypoints(a, b), headLen, headHalf);
    return arrowNode(shaft, head, USER_ARROW_COLOR);
  }));
}
function refreshArrows() { renderBestArrow(); renderUserArrows(); renderThreatArrow(); }
// Create a ready Engine, trying the user's chosen build and then the other bundled build
// if it can't load. Every build is bundled, so a fallback never
// needs the network. The build that actually started is recorded in S.activeEngineBuild so the
// Engine tab reflects what's really running — essential if e.g. NNUE ever stops working. `opts` are
// the UCI options (Hash / Skill Level); applying them also awaits the handshake, which now REJECTS
// on a dead build (timeout / worker error) instead of hanging forever.
let _engineFellBack = false; // warn once per page if we ever leave the preferred build
async function createEngine(opts = {}, build = S.settings.enginePath) {
  const preferred = ENGINE_BUILDS[build] ? build : DEFAULT_SETTINGS.enginePath;
  const order = [preferred, ...ENGINE_FALLBACK_ORDER.filter(key => key !== preferred)];
  let lastErr = null;
  for (const key of order) {
    const eng = new Engine(ENGINE_BUILDS[key]);
    try {
      await eng.setOptions(opts); // awaits the handshake; throws if this build failed to load
      eng.buildKey = key;
      if (S.settings.enginePath === preferred) {
        if (key !== preferred) S.engineFallbackBuild = key;
        setActiveEngineBuild(key);
      }
      if (key !== preferred && !_engineFellBack) {
        _engineFellBack = true;
        console.warn(`[Chess Review] engine build '${preferred}' failed to load — fell back to '${key}'. ` +
          `The Engine tab now shows the build that's actually running.`);
      }
      return eng;
    } catch (e) {
      lastErr = e;
      try { eng.terminate(); } catch {}
    }
  }
  throw lastErr || new Error("No Stockfish build could be started.");
}
// Record (and surface) which build is actually running. Re-render the spots that name the engine so
// a fallback is visible immediately, both in the live Engine panel and the settings Build row.
function setActiveEngineBuild(key) {
  if (S.activeEngineBuild === key && !S.engineFallbackBuild) return;
  S.activeEngineBuild = key;
  try { renderEngineCurrent(); } catch {}
  if (UI.settings && !UI.settings.hidden && S.settingsTab === "engine") { try { renderSettings(); } catch {} }
}
// The build name to display: what's actually running if known, else the user's selection.
function activeEngineName() {
  const key = S.engineFallbackBuild || S.activeEngineBuild || S.settings.enginePath;
  const name = ENGINE_NAME[key] || "Stockfish";
  // Flag a fallback explicitly so it's obvious the chosen build isn't the one in use.
  return (S.engineFallbackBuild && S.engineFallbackBuild !== S.settings.enginePath) ? `${name} (fallback)` : name;
}

// Shared on-demand engine for the lightweight extras (threat preview + practice judging),
// kept separate from the analysis batch + the analysis-mode live engine.
async function getHelperEngine() {
  pauseBackgroundAnalysis();
  if (S.helperEngine?.dead) resetHelperEngine();
  if (S.helperEngine) return S.helperEngine;
  if (!S.helperEnginePromise) {
    const generation = S.helperEngineGeneration;
    S.helperEnginePromise = (async () => {
      const engine = await createEngine({ Hash: S.settings.engineHash, "Skill Level": S.settings.engineSkill });
      if (generation !== S.helperEngineGeneration) {
        engine.terminate();
        throw new Error("Helper analysis cancelled");
      }
      S.helperEngine = engine;
      return engine;
    })();
  }
  const pending = S.helperEnginePromise;
  try { return await pending; }
  finally { if (S.helperEnginePromise === pending) S.helperEnginePromise = null; }
}
function resetHelperEngine() {
  S.helperEngineGeneration++;
  S.helperEnginePromise = null;
  try { S.helperEngine?.terminate(); } catch {}
  S.helperEngine = null;
  S.threatCache.clear();
  ++_threatToken;
}
// FEN with the OPPONENT (the side that isn't yours) to move: if it's already their turn this is
// the position itself (their best reply); otherwise it's a "pass" (null move) — what they'd play
// if it were their turn, i.e. the threat against the move you just made.
function threatFen(fen) {
  const opp = S.meSide === "w" ? "b" : "w";
  const p = fen.split(" ");
  if (p[1] === opp) return fen;
  p[1] = opp;
  p[3] = "-"; // en-passant target is no longer valid after a "pass"
  return p.join(" ");
}
// Draw the opponent's best move as if it were their turn.
let _threatToken = 0;
// A selected-move preview uses the saved legal reply, regardless of player side.
// It never invokes the helper engine or changes the global threat-arrow setting.
let _reviewThreat = null;
async function renderThreatArrow() {
  if (S.helperEngine?.dead) resetHelperEngine();
  const token = ++_threatToken;
  if (learningWorkspace?.embedded || profileOwnsBoard()) return;
  const board = UI.boardWrap?.querySelector(".board");
  if (!board) return;
  let svg = board.querySelector("svg.threat-arrow");
  const clear = () => { if (svg) svg.remove(); };
  if (_reviewThreat && (!engineExplanationsEnabled() || (S.analyzing && !S.analysisMode) || S.practice
    || S.lineWalking || activePos() !== _reviewThreat.position)) _reviewThreat = null;
  // During batch analysis only a saved variation reply can be shown.
  if ((!_reviewThreat && (!S.settings.showThreat || S.analyzing)) || S.lineWalking || S.practice) { clear(); return; }
  const fen = activePos().fen;
  if (terminalScore(fen)) { clear(); return; }
  const history = activeSearchHistory(), historyKey = JSON.stringify(history), cacheKey = fen + historyKey;
  let uci = _reviewThreat ? _reviewThreat.uci : S.threatCache.get(cacheKey);
  if (uci === undefined) {
    let eng; try { eng = await getHelperEngine(); } catch { return; }
    if (token !== _threatToken || learningWorkspace?.embedded || profileOwnsBoard() || !S.settings.showThreat) return;
    eng.stop();
    const targetFen = threatFen(fen);
    let res; try { res = await eng.analyse(targetFen, Math.min(14, reviewDepth()), 1, targetFen === fen ? history : null); } catch { return; }
    if (token !== _threatToken || learningWorkspace?.embedded || profileOwnsBoard() || !S.settings.showThreat) return;
    uci = res && res.bestmove ? res.bestmove : null;
    S.threatCache.set(cacheKey, uci);
    if (activePos().fen !== fen || JSON.stringify(activeSearchHistory()) !== historyKey || UI.boardWrap.querySelector(".board") !== board) return;
    svg = board.querySelector("svg.threat-arrow"); // (board may have been rebuilt)
  }
  if (!uci || uci.length < 4) { clear(); return; }
  if (!svg) {
    svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "threat-arrow");
    svg.setAttribute("viewBox", "0 0 8 8");
    svg.setAttribute("preserveAspectRatio", "none");
    board.append(svg);
  }
  const a = arrowXY(uci.slice(0, 2)), b = arrowXY(uci.slice(2, 4));
  const headLen = S.settings.arrowHead, headHalf = headLen * 0.70;
  const { shaft, head } = arrowBuild(arrowWaypoints(a, b), headLen, headHalf);
  const color = /^#[0-9a-f]{6}$/i.test(S.settings.threatArrowColor || "")
    ? S.settings.threatArrowColor : DEFAULT_SETTINGS.threatArrowColor;
  svg.replaceChildren(arrowNode(shaft, head, color));
}
// Single-square marking (red tint). Toggles on repeated right-click on the same square.
function toggleMark(sq) {
  if (!sq) return;
  const i = S.userMarks.indexOf(sq);
  if (i >= 0) S.userMarks.splice(i, 1);
  else S.userMarks.push(sq);
  renderUserMarks();
}
function renderUserMarks() {
  for (const [name, sq] of Object.entries(sqByName)) {
    const on = S.userMarks.includes(name);
    sq.classList.toggle("marked", on);
  }
}
// Clear all user arrows and marks (e.g. on left-click or move change).
function clearUserMarkup() {
  let changed = false;
  if (S.userArrows.length) { S.userArrows = []; changed = true; }
  if (S.userMarks.length) { S.userMarks = []; changed = true; }
  if (changed) { renderUserArrows(); renderUserMarks(); }
}
/* ---------------- Legal moves + piece selection (analysis mode) ---------------- */
function sideToMove(fen) { return fen.split(" ")[1]; }
function pieceOn(fen, sq) { try { return new Chess(fen).get(sq) || null; } catch { return null; } }
function legalTargets(fen, sq) {
  try { return new Chess(fen).moves({ square: sq, verbose: true }); } catch { return []; }
}
// A Chess960 castle is played by moving the king onto its rook (its recorded `to`) or, as
// chess.js also accepts, onto the square it ends on.
function isLegalTarget(fen, from, to) {
  return legalTargets(fen, from).some((m) => m.to === to || m.kingTo === to);
}
// Draw the selected piece + legal target squares (dot / capture ring).
function renderSelection() {
  for (const sq of Object.values(sqByName)) sq.classList.remove("sel", "legal", "legal-cap");
  const from = S.selectedSq;
  if (!from || !sqByName[from]) return;
  sqByName[from].classList.add("sel");
  for (const m of legalTargets(activePos().fen, from)) {
    const t = sqByName[m.to]; if (!t) continue;
    t.classList.add(m.captured || m.flags.includes("e") ? "legal-cap" : "legal");
    if (m.kingTo && m.kingTo !== m.to && m.kingTo !== from) sqByName[m.kingTo]?.classList.add("legal");
  }
}

/* ---------------- Board input: moves (click + drag) + right-click arrows/marks ---------------- */
let _cancelBoardDrag = null;
let _cancelPromotion = null;
function requestPromotion(from, to, animate) {
  _cancelPromotion?.();
  const fen = activePos().fen, pgn = S.pgn, practice = S.practice, previous = document.activeElement;
  const file = to.charCodeAt(0) - 97, bottom = (to[1] === "1") !== !!S.flipped;
  const inertNodes = [];
  const close = () => { overlay.remove(); for (const [node, wasInert] of inertNodes) node.inert = wasInert; document.removeEventListener("keydown", key, true); _cancelPromotion = null; previous?.focus({preventScroll:true}); };
  const key = e => {
    if(e.key === "Escape"){e.preventDefault();e.stopImmediatePropagation();close();}
    else if(e.key === "Tab") {const nodes=[...card.querySelectorAll("button")];if(e.shiftKey&&document.activeElement===nodes[0]){e.preventDefault();nodes[nodes.length-1].focus();}else if(!e.shiftKey&&document.activeElement===nodes[nodes.length-1]){e.preventDefault();nodes[0].focus();}}
    else if(e.key === 'ArrowUp' || e.key === 'ArrowDown') {e.preventDefault();e.stopImmediatePropagation();const nodes=[...card.querySelectorAll('.promotion-options button')],index=nodes.indexOf(document.activeElement),direction=bottom?-1:1;nodes[(index+(e.key==='ArrowUp'?-direction:direction)+nodes.length)%nodes.length].focus();}
    else if(e.key.startsWith("Arrow")||["Home","End","f"].includes(e.key))e.stopImmediatePropagation();
  };
  const card = el("div", {class:"promotion-picker", 'data-color':sideToMove(fen), style:"left:"+((S.flipped?7-file:file)*12.5)+"%"},
    el("div", {class:"promotion-options"}, ...[["q","Queen"],["r","Rook"],["b","Bishop"],["n","Knight"]].map(([piece,label]) =>
      el("button", {type:"button", 'aria-label':'Promote to '+label.toLowerCase(), title:label, onclick:()=>{close();if(S.pgn===pgn&&activePos().fen===fen&&S.practice===practice)applyUserMove(from,to,animate,piece);}}, makePiece(piece,sideToMove(fen))))),
    el("button", {type:"button", class:"promotion-cancel", onclick:close}, "Cancel"));
  const overlay = el("div", {class:"board-promotion", 'data-edge':bottom?"bottom":"top", role:"dialog", "aria-modal":"true", "aria-label":"Choose promotion piece", onpointerdown:e=>e.stopPropagation()}, card);
  UI.boardWrap.querySelector(".board").append(overlay);
  // Keep the board-mounted dialog interactive while making the surrounding UI inert.
  for (let node = overlay; node.parentElement && node !== document.body; node = node.parentElement) {
    for (const sibling of node.parentElement.children) if (sibling !== node) {
      inertNodes.push([sibling, !!sibling.inert]); sibling.inert = true;
    }
  }
  _cancelPromotion = close;
  document.addEventListener("keydown",key,true);
  // Pointer moves can inherit visible focus from the arrow keys used to step through the game.
  card.querySelector("button").focus({preventScroll:true,focusVisible:false});
}
function initBoardInput() {
  const wrap = UI.boardWrap;
  wrap.addEventListener("pointerdown", () => explanationPreview.cancel(), true);
  window.addEventListener("blur", () => explanationPreview.cancel());
  document.addEventListener("visibilitychange", () => { if (document.hidden) explanationPreview.cancel(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") explanationPreview.cancel(); });
  wrap.addEventListener("contextmenu", (e) => e.preventDefault());
  // Never let the browser start its own image/element drag on the board (the stray ghost image).
  wrap.addEventListener("dragstart", (e) => {if (!learningWorkspace?.embedded) e.preventDefault();});
  wrap.addEventListener("pointerdown", (e) => {
    if (learningWorkspace || profileOwnsBoard() || S.blank) return;
    if (e.button === 2) { rightPointerDown(e); return; }
    if (e.button !== 0) return;
    // During practice the board only accepts moves while you're actively solving (not while it's
    // rolling to the next mistake or checking your answer).
    if (S.practice && (!S.practice.solving || S.practice.busy)) { e.preventDefault(); return; }
    clearPracticeResult();
    _cancelBoardDrag?.();
    // Any left-click clears the user's own arrows and square marks.
    clearUserMarkup();
    const sq = squareFromEvent(e);
    const fen = activePos().fen;
    const pc = sq ? pieceOn(fen, sq) : null;
    const own = pc && pc.color === sideToMove(fen);
    // 1) click-to-move: a piece is selected and this is a legal target
    if (sq && S.selectedSq && sq !== S.selectedSq && isLegalTarget(fen, S.selectedSq, sq)) {
      const from = S.selectedSq; S.selectedSq = null;
      e.preventDefault(); applyUserMove(from, sq); return;
    }
    // 2) grab a piece → lift it with a drag ghost (also takes over from an auto best-move walk).
    //    Your own piece gets selected (legal-move dots + click-to-move). A wrong-side piece can
    //    still be picked up and dragged, but it has no legal moves — so releasing it does nothing
    //    and the piece snaps back, signalling that it's not that side's turn. preventDefault also
    //    stops the browser's own image-drag (the stray "ghost image" you could drag off the board).
    if (sq && pc) {
      e.preventDefault();
      stopLineWalk();
      if (own) { S.selectedSq = sq; renderSelection(); }
      else { S.selectedSq = null; renderSelection(); }
      startDrag(e, sq);
      return;
    }
    // 3) otherwise: deselect (arrows/marks already cleared above)
    S.selectedSq = null; renderSelection();
  });
}
function rightPointerDown(e) {
  _cancelBoardDrag?.();
  const from = squareFromEvent(e);
  if (!from) return;
  e.preventDefault();
  // No live preview during the drag: the arrow is only drawn when the user releases
  // (i.e. once the decision about where the arrow should point has been made).
  const cleanup = () => {
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", cancelled);
    window.removeEventListener("blur", cleanup);
    if (_cancelBoardDrag === cleanup) _cancelBoardDrag = null;
  };
  const cancelled = ev => { if (ev.pointerId === e.pointerId) cleanup(); };
  const up = (ev) => {
    if (ev.pointerId !== e.pointerId) return;
    cleanup();
    const sq = squareFromEvent(ev);
    if (sq && sq !== from) toggleUserArrow(from, sq);   // drag → arrow
    else if (sq === from) toggleMark(from);             // click on a single square → mark
  };
  _cancelBoardDrag = cleanup;
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", cancelled);
  window.addEventListener("blur", cleanup);
}
// Drag: a floating piece clone follows the mouse; release on a legal square → move.
function startDrag(e, from, input = null) {
  let squares = input?.squares || sqByName;
  const fen = () => typeof input?.fen === 'function' ? input.fen() : input?.fen || activePos().fen;
  const canDrop = to => input?.canDrop ? input.canDrop(to) : isLegalTarget(fen(), from, to);
  const squareAt = input?.squareAt || squareFromEvent;
  const deselect = () => {if(input)input.deselect();else {S.selectedSq=null;renderSelection();}};
  _cancelBoardDrag?.();
  let board = input?.board || UI.boardWrap.querySelector(".board");
  if (!board) return;
  const cell = board.getBoundingClientRect().width / 8;
  let orig = squares[from] && squares[from].querySelector(".piece, .piece-svg, .piece-img");
  const ghost = el("div", { class: "drag-piece ps-" + S.settings.pieceStyle });
  if (orig) ghost.append(orig.cloneNode(true));
  ghost.style.width = ghost.style.height = cell + "px";
  document.body.append(ghost);
  const place = (ev) => {
    const r = board.getBoundingClientRect();
    // The ghost is centered here: stop at the edge with at most half the piece outside.
    ghost.style.left = Math.max(r.left, Math.min(r.left + r.width, ev.clientX)) + "px";
    ghost.style.top = Math.max(r.top, Math.min(r.top + r.height, ev.clientY)) + "px";
  };
  place(e);
  if (orig) orig.style.visibility = "hidden";
  let moved = false, lastHover = null, done = false;
  const setHover = (sq) => {
    if (lastHover && squares[lastHover]) squares[lastHover].classList.remove("drag-over");
    if (sq && squares[sq] && canDrop(sq)) { squares[sq].classList.add("drag-over"); lastHover = sq; }
    else lastHover = null;
  };
  // Shared cleanup (idempotent): remove listeners + ghost, show the original piece again.
  const finish = () => {
    if (done) return; done = true;
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", onCancel);
    window.removeEventListener("blur", cancel);
    window.removeEventListener("contextmenu", onCtx);
    if (_cancelBoardDrag === cancel) _cancelBoardDrag = null;
    ghost.remove();
    if (orig) orig.style.visibility = "";
    if (lastHover && squares[lastHover]) squares[lastHover].classList.remove("drag-over");
  };
  // Cancel: put the piece back where it was picked up, and deselect.
  const cancel = () => { if (done) return; finish(); deselect(); };
  // Learning can paint the opponent's reply while the solver holds a piece.
  // Keep the pointer session and ghost, and hide the newly painted original.
  cancel.active = () => !done;
  cancel.refresh = next => {
    if (done) return;
    if (orig) orig.style.visibility = '';
    if (lastHover) squares[lastHover]?.classList.remove('drag-over');
    squares = next;
    orig = squares[from]?.querySelector('.piece, .piece-svg, .piece-img');
    if (!orig || orig.dataset.piece !== ghost.firstElementChild?.dataset.piece) {cancel();return;}
    board = orig.closest('.board, .learn-board') || board;
    orig.style.visibility = 'hidden';
    if (lastHover) setHover(lastHover);
  };
  const onCancel = ev => { if (ev.pointerId === e.pointerId) cancel(); };
  _cancelBoardDrag = cancel;
  // Right-click while dragging → cancel (both via contextmenu and the button bitmask).
  const onCtx = (ev) => { ev.preventDefault(); cancel(); };
  const move = (ev) => {
    if (ev.pointerId !== e.pointerId) return;
    if (ev.buttons & 2) { cancel(); return; }
    moved = true; place(ev); setHover(squareAt(ev));
  };
  const up = (ev) => {
    if (ev.pointerId !== e.pointerId) return;
    if (done) return;                 // already cancelled via right-click
    finish();
    const target = squareAt(ev);
    if (moved) {
      if (target && target !== from && canDrop(target)) {
        if(input)input.move(from,target);else {S.selectedSq = null; applyUserMove(from, target, false);}   // drag → no animation
      } else { deselect(); }   // drag without a legal target → deselect
    }
    // pure click (not moved) → keep the selection for click-to-move
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", onCancel);
  window.addEventListener("blur", cancel);
  window.addEventListener("contextmenu", onCtx);
  return cancel;
}

/* ---------------- Analysis mode: moves, variations, live engine ---------------- */
function playSanSound(san) {
  if (!S.settings.sound) return;
  playEvent(sanSound(san));
}
function playPremoveSound() {
  if (!S.settings.sound) return;
  triggerFx("move");
}
// Make a user move from the shown position. Starts/extends a variation (analysis mode),
// unless the move on the mainline is simply the next mainline move.
function applyUserMove(from, to, animate = true, promotion = null) {
  if(S.blank)return;
  if (S.practice && (!S.practice.solving || S.practice.busy)) return;
  if (promotion == null && new Chess(activePos().fen).moves({verbose:true}).some(move=>move.from===from&&move.to===to&&move.promotion)) {
    requestPromotion(from,to,animate);return;
  }
  // During mistake practice a move is an answer attempt, not a variation — route it there.
  if (S.practice) return practiceAttempt(from, to, promotion || "q");
  stopLineWalk();
  const fen = activePos().fen;
  let c, mv;
  try { c = new Chess(fen); mv = c.move({ from, to, promotion: promotion || "q" }); } catch { mv = null; }
  if (!mv) { S.selectedSq = null; renderSelection(); return; }
  const node = { fen: c.fen(), san: mv.san, from: mv.from, to: mv.to, color: mv.color, promotion: mv.promotion || "", captured: mv.captured || "", eval: null, best: null };
  if (!S.analysisMode) {
    // Following the recorded game stays on the mainline, including pending gaps
    // before a later completed evaluation. Never turn a locked move into a variation.
    const nextMain = S.positions[S.idx + 1];
    if (nextMain && nextMain.from === mv.from && nextMain.to === mv.to && (nextMain.promotion || "") === (mv.promotion || "")) {
      S.selectedSq = null;
      // A dragged piece already stands on its target square: don't slide it again.
      if (S.idx < mainlineNavigationLimit()) go(S.idx + 1, { animate });
      else renderSelection();
      return;
    }
    S.variation = { 
      branchIdx: S.idx, 
      positions: [{ 
        fen: S.positions[S.idx].fen, 
        san: null, 
        eval: S.evals[S.idx] || null, 
        best: S.bests[S.idx] || null 
      }, node], 
      idx: 1 
    };
    S.analysisMode = true;
  } else {
    const v = S.variation;
    v.positions = v.positions.slice(0, v.idx + 1);   // truncate on a new branch
    v.positions.push(node);
    v.idx = v.positions.length - 1;
  }
  S.selectedSq = null;
  playSanSound(mv.san);
  paintBoard();
  // On drag the piece is already where you released it — so no slide animation
  // (otherwise it "jumps" back to the start square and slides forward again).
  if (animate && S.settings.moveAnim) animatePly(mv, fen);
  renderEvalBar(); renderPlayers(); renderControls(); renderReview(); renderEngineCurrent();
  requestLiveEval();
}
// Engine candidates open at the first move. A mention can point farther into the line.
function playLine(pv, {plies = 1, sound = true} = {}) {
  const ucis = (pv || "").split(/\s+/).filter(Boolean);
  if (!ucis.length) return;
  stopLineWalk();
  if (!S.analysisMode) {
    const currentPos = activePos();
    const currentIdx = S.analysisMode && S.variation ? S.variation.idx : S.idx;
    const isMainline = !S.analysisMode;
    S.variation = { 
      branchIdx: isMainline ? S.idx : S.variation.branchIdx, 
      positions: [{ 
        fen: currentPos.fen, 
        san: null, 
        eval: isMainline ? (S.evals[S.idx] || null) : (currentPos.eval || null),
        best: isMainline ? (S.bests[S.idx] || null) : (currentPos.best || null)
      }], 
      idx: 0 
    };
    S.analysisMode = true;
  } else {
    const v = S.variation;
    v.positions = v.positions.slice(0, v.idx + 1);
  }
  const v = S.variation;
  const startIdx = v.idx; // the position the user was on when the line was clicked
  let c; try { c = new Chess(v.positions[v.idx].fen); } catch { return; }
  for (const u of ucis) {
    let mv; try { mv = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u.slice(4, 5) || "q" }); } catch { mv = null; }
    if (!mv) break;
    v.positions.push({ fen: c.fen(), san: mv.san, from: mv.from, to: mv.to, color: mv.color, promotion: mv.promotion || "", captured: mv.captured || "", eval: null, best: null });
  }
  v.idx = Math.min(startIdx + plies, v.positions.length - 1);
  S.selectedSq = null;
  if (sound) playSanSound(v.positions[v.idx].san);
  paintBoard();
  renderEvalBar(); renderPlayers(); renderControls(); renderReview(); renderEngineCurrent();
  requestLiveEval();
}
// Automatic walkthrough of the clicked engine line. Steps one move forward every
// LINE_WALK_MS until the end of the variation. Any manual navigation (keyboard,
// the on-screen buttons, board moves, exiting analysis) calls stopLineWalk(), so the
// walkthrough halts right where the user took over.
const LINE_WALK_MS = 2000;
function stopLineWalk() {
  if (S.lineWalkTimer) { clearTimeout(S.lineWalkTimer); S.lineWalkTimer = null; }
  S.lineWalking = false;   // user took over → best-move arrow allowed again
  stopBestWalk();
}
function startLineWalk() {
  stopLineWalk();
  S.lineWalking = true;    // suppress the best-move arrow for the auto-played line moves
  const tick = () => {
    S.lineWalkTimer = null;
    const v = S.variation;
    if (!S.analysisMode || !v || v.idx >= v.positions.length - 1) { S.lineWalking = false; return; } // ended / left analysis
    variationStep(1);   // auto-step (does NOT call stopLineWalk, unlike navNext/navPrev)
    if (S.analysisMode && S.variation && S.variation.idx < S.variation.positions.length - 1) {
      S.lineWalkTimer = setTimeout(tick, LINE_WALK_MS);
    } else {
      S.lineWalking = false;   // reached the end of the line
    }
  };
  S.lineWalkTimer = setTimeout(tick, LINE_WALK_MS);
}

/* ---------------- "Play best moves from here" ----------------
   Unlike clicking a line (which plays a fixed PV whose tail is unreliable), this uses each
   position's own analysis, reusing completed searches and analyzing missing positions, building the variation
   move by move until checkmate/draw — or until the user takes over (any nav, a board move,
   picking up a piece, or exiting all call stopLineWalk → stopBestWalk). */
const BEST_WALK_MS = 850;       // pause to view the highlighted best move before it's played
const BEST_WALK_MAX = 300;      // safety cap so a dead-but-undetected draw can't loop forever
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function stopBestWalk() {
  S.bestWalkToken++;            // invalidate any in-flight walk
  if (S.bestWalking) { S.bestWalking = false; }
}
async function playBestMoves() {
  stopLineWalk();              // cancel any other walk (also bumps bestWalkToken)
  if (!S.analysisMode) {
    const currentPos = activePos();
    const isMainline = true;
    S.variation = { 
      branchIdx: S.idx, 
      positions: [{ 
        fen: currentPos.fen, 
        san: null, 
        eval: isMainline ? (S.evals[S.idx] || null) : (currentPos.eval || null),
        best: isMainline ? (S.bests[S.idx] || null) : (currentPos.best || null)
      }], 
      idx: 0 
    };
    S.analysisMode = true;
  } else {
    S.variation.positions = S.variation.positions.slice(0, S.variation.idx + 1); // play out from here
  }
  S.selectedSq = null;
  const token = ++S.bestWalkToken;
  S.bestWalking = true;
  paintBoard(); renderEvalBar(); renderPlayers(); renderControls(); renderReview(); renderEngineCurrent();
  for (let n = 0; n < BEST_WALK_MAX; n++) {
    if (token !== S.bestWalkToken || !S.analysisMode || !S.variation) return;
    const v = S.variation;
    const pos = v.positions[v.idx];
    await requestLiveEval();
    if (token !== S.bestWalkToken || !S.analysisMode || S.variation !== v) return;
    if (S.liveError || variationTerminal(v, v.idx) || !pos.best) break;
    renderEvalBar(); renderBestArrow(); renderEngineCurrent();
    const uci = (pos.best.bestmove || "");
    if (uci.length < 4) break;                          // no legal move → done
    await sleep(BEST_WALK_MS);                          // let the user see the suggested move
    if (token !== S.bestWalkToken || !S.analysisMode || !S.variation) return;
    // Play the best move.
    let c, mv;
    try { c = new Chess(pos.fen); mv = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci.slice(4, 5) || "q" }); } catch { mv = null; }
    if (!mv) break;
    v.positions.push({ fen: c.fen(), san: mv.san, from: mv.from, to: mv.to, color: mv.color, promotion: mv.promotion || "", captured: mv.captured || "", eval: null, best: null });
    v.idx = v.positions.length - 1;
    playSanSound(mv.san);
    paintBoard(); renderEvalBar(); renderPlayers(); renderControls(); renderReview(); renderEngineCurrent();
    // Classify the move that was just played
    await requestLiveEval();
  }
  if (token === S.bestWalkToken) { S.bestWalking = false; renderControls(); renderEngineCurrent(); }
}
// Live analysis of the current variation position (its own engine instance, so the batch isn't disturbed).
async function requestLiveEval() {
  pauseBackgroundAnalysis();
  const token = ++S.liveToken; // navigation always invalidates pending work, even on cache hits
  if (!S.analysisMode || !S.variation) return;
  const v = S.variation, idx = v.idx, pos = v.positions[idx], count = enginePanelLineCount();
  const valid = () => token === S.liveToken && S.analysisMode && S.variation === v
    && v.idx === idx && v.positions[idx] === pos;
  for (const node of v.positions) node.searchPreview = null;
  _reviewThreat = null; // A new search can change the reply even on the same board.
  S.liveError = null;
  S.liveEngine?.cancelPending();
  S.liveEngine?.stop();
  for (let i = idx; i >= Math.max(0, idx - 4); i--) reuseVariationAnalysis(v, i);
  refreshVariation();
  try {
    // The classifier looks back up to three moves, requiring four prior positions.
    const missing = [];
    for (let i = idx; i >= Math.max(0, idx - 4); i--) {
      const node = v.positions[i];
      if (!node.best || !node.eval || i === idx && variationNeedsLines(node)) missing.push(i);
    }
    if (!missing.length) return;
    const eng = await ensureLiveEngine();
    if (!valid()) return;
    for (const i of missing) {
      const node = v.positions[i];
      const terminal = variationTerminal(v, i);
      const res = terminal ? { score: terminal, bestmove: null, pv: "", lines: [] }
        : await eng.analyse(node.fen, reviewDepth(), count, variationSearchHistory(v, i), preview => {
          if (!valid()) return;
          node.searchPreview = preview; node.searchPreviewToken = token;
          refreshVariation();
        });
      if (!valid()) return;
      node.eval = terminal || whiteRel(res.score, node.fen);
      node.best = res;
      node.analysisLineCount = count;
      const entry = rememberPanelLines(i, variationContextKey(v, i), count, res.lines || [], node.fen);
      if (entry.count === node.analysisLineCount) entry.result = res;
      node.searchPreview = null;
      refreshVariation();
    }
  } catch (e) {
    if (!valid()) return;
    S.liveError = "Stockfish stopped before this position was ready.";
    if (S.liveEngine?.dead) { S.liveEngine.terminate(); S.liveEngine = null; }
    refreshVariation();
  } finally {
    for (const node of v.positions) {
      if (node.searchPreviewToken === token) node.searchPreview = null;
    }
    if (valid()) refreshVariation();
  }
}

function variationContextKey(v, idx) {
  return engineContextKey(v.positions[idx].fen, variationSearchHistory(v, idx));
}
function reuseVariationAnalysis(v, idx) {
  const node = v.positions[idx], mainIdx = v.branchIdx + idx;
  const compatible = !S._panelNeedsLive && (!S.analyzedSettingsKey || S.analyzedSettingsKey === analysisSettingsKey());
  if (!compatible && node.best === S.bests[mainIdx]) { node.best = null; node.eval = null; }
  // Equal boards alone are insufficient: repetition and fifty-move history affect the search.
  if ((!node.best || !node.eval) && compatible
      && S.positions[mainIdx]?.fen === node.fen
      && JSON.stringify(variationSearchHistory(v, idx)) === JSON.stringify(searchHistory(S.positions, mainIdx))) {
    node.best = S.bests[mainIdx] || null;
    node.eval = S.evals[mainIdx] || null;
    node.draw = S.positions[mainIdx].draw;
  }
  const cached = panelLineCache.get(variationContextKey(v, idx));
  if (!cached) return;
  const first = cached.lines?.[0];
  if (cached.result || first && (!node.best || cached.lines.length > (node.best.lines?.length || 0))) {
    node.best = cached.result || {score: first.score, bestmove: first.pv.trim().split(/\s+/)[0], lines: cached.lines};
    // Cached terminal results already use White's perspective; converting again reverses a White win.
    const terminal = !node.best.bestmove && variationTerminal(v, idx);
    node.eval = terminal || whiteRel(node.best.score, node.fen);
  }
  node.analysisLineCount = Math.max(node.analysisLineCount || 0, cached.count);
}
function variationNeedsLines(node) {
  return enginePanelLineCount() > Math.max(node.analysisLineCount || 1, node.best?.lines?.length || 0)
    && !terminalScore(node.fen);
}

function refreshVariation() {
  if (!S.analysisMode || !S.variation) return;
  classifyVariationMoves();
  paintBoard(); renderEvalBar(); renderMoves(); renderPlayers(); renderControls();
  renderReview(); renderStats(); renderEngineCurrent();
}

function invalidateVariationEvals() {
  if (!S.variation) return;
  for (const p of S.variation.positions) { p.eval = null; p.best = null; p.classif = null; p.moveGrade = null; p.searchPreview = null; p.analysisLineCount = 0; }
}

function resetLiveEngine() {
  stopPanelPrecalculation();
  S._lastEngineLines = null;
  S._panelCache = null;
  panelLineCache.clear();
  S._panelRequest = null;
  S.liveToken++; S.panelToken++; S.liveEngineGeneration++;
  S.liveEngine?.terminate();
  S.liveEngine = null; S.liveEnginePromise = null; S.liveError = null;
}

async function ensureLiveEngine() {
  if (S.liveEngine && !S.liveEngine.dead) return S.liveEngine;
  if (!S.liveEnginePromise) {
    const generation = S.liveEngineGeneration;
    const pending = createEngine({ Hash: S.settings.engineHash, "Skill Level": S.settings.engineSkill })
      .then(eng => {
        if (generation !== S.liveEngineGeneration) { eng.terminate(); throw new Error("Analysis cancelled"); }
        S.liveEngine = eng;
        return eng;
      });
    S.liveEnginePromise = pending;
    pending.finally(() => { if (S.liveEnginePromise === pending) S.liveEnginePromise = null; }).catch(() => {});
  }
  return S.liveEnginePromise;
}

function variationTerminal(v, idx) {
  // Preserve repetition history rather than asking a fresh board about a single FEN.
  const chess = new Chess(S.positions[0].fen);
  const positions = [...S.positions.slice(1, v.branchIdx + 1), ...v.positions.slice(1, idx + 1)];
  for (const p of positions) chess.move({ from: p.from, to: p.to, promotion: p.promotion || undefined });
  const reason = getDrawType(chess);
  v.positions[idx].draw = reason;
  if (reason === "checkmate") return { mate: chess.turn() === "w" ? -1 : 1 };
  return reason ? { cp: 0 } : null;
}
// Exit analysis mode. With mainIdx: jump to that mainline position; otherwise stay put.
// (Analysis mode is indicated/closed via the Exit button in the controls bar.)
function exitAnalysis(mainIdx,{render=true}={}) {
  stopLineWalk();
  if (!S.analysisMode) { if (mainIdx != null) go(mainIdx); return; }
  S.analysisMode = false; S.variation = null; S.selectedSq = null; S.liveToken++;
  if(!render)return;
  if (mainIdx != null) { go(mainIdx); return; }
  paintBoard(); renderEvalBar(); renderPlayers(); renderControls(); renderReview(); renderEngineCurrent();
}

/* ---------------- Move animation ----------------
   Minimalist slide: the piece is already on the destination square (paintBoard has
   drawn the final position) — we offset it back to the start square and let it
   slide into place via a transform transition. animSpeed 1..10 → duration 400..40 ms. */
function animDuration() { return moveAnimationDuration(S.settings); }
// The slides that play a recorded move. A castle moves its rook too. A Chess960 castle
// (Shredder-FEN castling rights before it) is recorded king-to-rook, so its `to` is the rook.
function plySlides(m, beforeFen) {
  if (!m?.from || !m.to) return [];
  const castle = /^O-O(-O)?/.exec(m.san || "");
  if (!castle) return [[m.from, m.to]];
  const rank = m.from[1], long = !!castle[1];
  const chess960 = /[A-Ha-h]/.test(String(beforeFen || "").split(" ")[2] || "");
  return [[m.from, (long ? "c" : "g") + rank], [chess960 ? m.to : (long ? "a" : "h") + rank, (long ? "d" : "f") + rank]];
}
// Where the moved piece came to rest: a Chess960 castle is recorded king-to-rook.
function landingSquare(pos) {
  const castle = /^O-O(-O)?/.exec(pos?.san || "");
  return castle && pos.from ? (castle[1] ? "c" : "g") + pos.from[1] : pos?.to;
}
// Slide a recorded move into place, or back out of it when stepping backward.
function animatePly(m, beforeFen, backward = false) {
  for (const [from, to] of plySlides(m, beforeFen)) {
    if (backward) animateMove(to, from); else animateMove(from, to);
  }
}
function animateMove(fromName, toName, ms) {
  if (profileOwnsBoard()) return;
  const fromSq = sqByName[fromName], toSq = sqByName[toName];
  if (!fromSq || !toSq) return;
  const piece = toSq.querySelector(".piece, .piece-svg, .piece-img");
  if (!piece) return;
  const fr = fromSq.getBoundingClientRect(), tr = toSq.getBoundingClientRect();
  const dx = fr.left - tr.left, dy = fr.top - tr.top;
  if (!dx && !dy) return;
  const dur = ms || animDuration();
  toSq.classList.add("anim-top");
  piece.style.transition = "none";
  piece.style.transform = `translate(${dx}px, ${dy}px)`;
  void piece.offsetWidth;                       // force reflow before enabling the transition
  requestAnimationFrame(() => {
    piece.style.transition = `transform ${dur}ms ${MOVE_ANIMATION_EASING}`;
    piece.style.transform = "translate(0, 0)";
  });
  const cleanup = () => {
    piece.style.transition = ""; piece.style.transform = "";
    toSq.classList.remove("anim-top");
    piece.removeEventListener("transitionend", cleanup);
  };
  piece.addEventListener("transitionend", cleanup);
  setTimeout(cleanup, dur + 80);                // fallback if transitionend doesn't fire
}

/* ---------------- Eval bar ---------------- */
// Eval text for the bar: just the magnitude — no leading +/- sign (which crops out of the narrow
// bar on multi-digit evals). Mate stays as "#N".
function evalBarText(e) {
  return evalText(e).replace("#-", "#").replace(/^[+-]/, "");
}
function renderBalanceBar(bar, e) {
  if (!bar.querySelector('.eval-balance-track')) {
    bar.replaceChildren(
      el('span', {class: 'eval-side eval-side-black', 'aria-hidden': 'true'}, 'B'),
      el('div', {class: 'eval-balance-track', 'aria-hidden': 'true'},
        el('div', {class: 'white-fill', style: {height: '50%'}}),
        el('span', {class: 'eval-midpoint'})),
      el('span', {class: 'eval-side eval-side-white', 'aria-hidden': 'true'}, 'W'),
      el('div', {class: 'eval-balance-readout', 'aria-hidden': 'true'},
        el('span', {class: 'eval-balance-score'}, '…')));
  }
  bar.className = 'evalbar eval-balance eb-' + (S.settings.barStyle || 'classic') + (S.flipped ? ' flipped' : '');
  bar.dataset.motion = S.settings.uiAnim === false ? 'off' : 'on';
  bar.dataset.pending = String(e == null);
  bar.setAttribute('role', 'img');
  bar.setAttribute('tabindex', '0');
  const score = bar.querySelector('.eval-balance-score');
  let description = 'Position evaluation: calculating…';
  if (e == null) score.textContent = '…';
  else {
    const cp = scoreToCp(e), side = cp >= 0 ? 'White' : 'Black';
    const share = e.mate != null ? (cp > 0 ? 100 : 0) : 50 + Math.max(-600, Math.min(600, cp)) / 600 * 46;
    // Use the same scale as Original. The rail shows advantage, not win probability.
    bar.querySelector('.white-fill').style.height = share + '%';
    bar.style.setProperty('--balance-white', share + '%');
    const rounded = Math.abs(cp / 100).toFixed(1);
    bar.dataset.favored = e.mate == null && rounded === '0.0' ? 'equal' : cp > 0 ? 'white' : 'black';
    score.textContent = e.mate != null ? 'M' + Math.abs(e.mate) : (rounded === '0.0' ? '0.0' : evalText(e));
    bar.style.setProperty('--balance-chars', score.textContent.length);
    description = e.mate != null ? `${side} has mate in ${Math.abs(e.mate)}.`
      : rounded === '0.0' ? 'Equal position.' : `${side} is ahead by ${rounded} pawns.`;
    description += ' Evaluation from White’s perspective: positive favors White; negative favors Black.';
  }
  // Keep the previous fill during live search, but never present its score as current.
  bar.title = description;
  bar.setAttribute('aria-label', description);
}
function renderEvalBar() {
  // The eval bar is now its own movable/resizable module — render into its mount and hide the whole
  // module when the bar isn't part of the chosen eval view.
  const mod = UI.canvas && UI.canvas.querySelector('.mod[data-mod="evalbar"]');
  const show = S.settings.evalView === "both" || S.settings.evalView === "bar";
  if (mod) mod.style.display = show ? "" : "none";
  if (UI.canvas) UI.canvas.classList.toggle("no-evalbar", !show);   // the automatic layout drops its column
  if (!show || !UI.evalbar) return;
  let bar = UI.evalbar.querySelector(".evalbar");
  const e = activeEval();
  const design = panelDesign('evalbar', S.settings);
  if (design === 'balance') {
    if (!bar) { bar = el('div'); UI.evalbar.append(bar); }
    bar.dataset.design = design;
    renderBalanceBar(bar, e);
    return;
  }
  if (bar?.dataset.design !== 'original') { bar?.remove(); bar = null; }
  // Reuse the existing element, so the CSS transition on .white-fill animates
  // smoothly between moves (instead of jumping). Create it (once) at a neutral 50%.
  if (!bar) {
    bar = el("div", { class: "evalbar" },
      el("div", { class: "white-fill", style: { height: "50%" } }),
      el("div", { class: "score top" }),
      el("div", { class: "score bot" }),
    );
    UI.evalbar.append(bar);
  }
  bar.dataset.design = design;
  // Reapply the look variant on every render (so switching it in settings updates live).
  // The bar always follows the board orientation: when the player is viewing from Black's side
  // (S.flipped), the whole bar is turned upside-down so Black's share sits at the bottom — just
  // like the player's own pieces. (CSS rotates the bar 180° and counter-rotates the score labels.)
  bar.className = "evalbar eb-" + (S.settings.barStyle || "classic") + (S.flipped ? " flipped" : "");
  // While this position's eval is still being computed (analysis mode: the live engine hasn't
  // returned yet → e is null), DON'T snap the bar to 50% and back. Keep the previous fill until
  // the real eval arrives, so making a move doesn't make the bar flicker through the middle.
  if (e == null) { bar.title = "Eval …"; return; }
  const cp = scoreToCp(e);
  // On forced mate the bar should be completely full (100% / 0%) — no opposite sliver.
  // Otherwise the swing is limited to 4–96%, so a big advantage doesn't look like mate.
  const clamp = Math.max(-600, Math.min(600, cp));
  const whiteShare = e.mate != null ? (e.mate > 0 ? 100 : 0) : 50 + (clamp / 600) * 46;
  bar.title = "Eval " + evalText(e);
  const text = evalBarText(e);
  bar.style.setProperty("--score-chars", text.length);
  bar.querySelector(".white-fill").style.height = whiteShare + "%";
  bar.querySelector(".score.top").textContent = cp < 0 ? text : "";
  bar.querySelector(".score.bot").textContent = cp >= 0 ? text : "";
}

/* ---------------- Player strips ---------------- */
// Starting time on the clock, derived from the PGN's TimeControl header (e.g. "600+5" → "10:00").
// Returns "" for no/unlimited/correspondence ("-", "1/86400") time controls or unparseable values.
function initialClock() {
  const tc = (S.headers?.TimeControl || "").toString();
  if (!tc || tc === "-" || tc.includes("/")) return "";
  const base = parseInt(tc.split("+")[0], 10);
  if (!Number.isFinite(base) || base <= 0) return "";
  return `${Math.floor(base / 60)}:${String(base % 60).padStart(2, "0")}`;
}
function clockFor(side) {
  let last = "";
  for (let p = 1; p <= S.idx; p++) if (S.positions[p].color === side && S.clocks[p]) last = S.clocks[p];
  // Before this side's first clocked move (incl. the starting position) there's no recorded clock,
  // so fall back to the base time — but only for games that actually carry clock data, so a
  // clockless PGN doesn't get a frozen clock.
  if (!last && S.clocks.some(Boolean)) return initialClock();
  return last?.split('.')[0] || last;
}
// Captured material at the currently-viewed position, read off the FEN board. For a side it returns
// the opponent pieces that side has captured (as cburnett image codes like "bP"), plus the running
// material difference (white − black, in pawns) that drives the "+N" advantage label.
function capturedInfo(fen = activePos().fen) {
  const board = fen.split(" ")[0];
  const start = { P: 8, N: 2, B: 2, R: 2, Q: 1 };
  const value = { P: 1, N: 3, B: 3, R: 5, Q: 9 };
  const cnt = { w: {}, b: {} };
  for (const ch of board) {
    if (ch >= "a" && ch <= "z") { const t = ch.toUpperCase(); if (start[t]) cnt.b[t] = (cnt.b[t] || 0) + 1; }
    else if (ch >= "A" && ch <= "Z") { if (start[ch]) cnt.w[ch] = (cnt.w[ch] || 0) + 1; }
  }
  // Pieces `side` has captured = the opponent's pieces missing from the starting count.
  const capturedBy = (side) => {
    const opp = side === "w" ? "b" : "w";
    const out = [];
    for (const t of ["P", "N", "B", "R", "Q"]) for (let i = (cnt[opp][t] || 0); i < start[t]; i++) out.push(opp + t);
    return out;
  };
  let diff = 0;
  for (const t in value) diff += ((cnt.w[t] || 0) - (cnt.b[t] || 0)) * value[t];
  return { capturedBy, diff };
}
function namedPlayer(side, name) {
  const defaultName = side === "w" ? "White" : "Black";
  return name !== defaultName
    || S.headers?.[defaultName] || S.meta?.[defaultName.toLowerCase()]?.user;
}
function accuracyPlayerName(side) {
  const {name} = S.players[side];
  return el("span", {class: "acc-name", translate: namedPlayer(side, name) ? "no" : null}, name);
}
function playerStrip(side, material = capturedInfo(), context = null) {
  const p = context?.player || S.players[side];
  const named = context || namedPlayer(side, p.name);
  const toMove = (context?.fen || activePos().fen).split(" ")[1] === side;
  const clock = context ? '' : clockFor(side);
  const { capturedBy, diff } = material;
  const caps = capturedBy(side);
  // The "+N" sits next to whichever side is ahead; nothing when equal or on the trailing side.
  const ahead = side === "w" ? diff > 0 : diff < 0;
  const advText = ahead && diff !== 0 ? "+" + Math.abs(diff) : "";
  // Captured pieces sit on a rounded backing tray that gives the dark icons a legible backdrop
  // (black pieces vanished against the dark board). The tray's tone CONTRASTS its pieces — a light
  // tray under captured black pieces, a dark tray under captured white ones — and it hugs the row,
  // growing as more pieces come off the board. Keep the captured row mounted even when empty;
  // CSS centers the name beside the avatar until material appears, then smoothly raises it.
  const capTone = side === "w" ? "light" : "dark"; // white captures black pieces → light tray
  const captured = el("div", { class: "captured" },
    el("div", { class: "cap-tray cap-tray-" + capTone + (caps.length ? "" : " is-empty") },
      ...caps.map((code) => el("img", { class: "cap-pc", src: _url(`pieces-img/cburnett/${code}.svg`), alt: "" }))),
    advText ? el("span", { class: "adv" }, advText) : null);
  // Avatar: the player's country flag when we scraped one off chess.com, otherwise the original
  // username-initial chip. (Lichess and pasted-PGN games carry no country, so they keep the chip.)
  // Hovering the flag shows the country name in the same styled tooltip the accuracy panel uses.
  const avatar = p.country
    ? el("img", { class: "avatar avatar-flag", src: _url(`flags/${p.country}.svg`), alt: p.countryName || "", draggable: "false",
        onmouseenter: p.countryName ? (e) => showLabelTip(e.currentTarget, p.countryName) : null,
        onmouseleave: p.countryName ? hideQTip : null })
    : el("span", { class: "avatar", style: { background: side === "w" ? "#3f7d3a" : "#5a5a5a" } }, (p.name[0] || "?").toUpperCase());
  return el("div", { class: "player-strip" + (toMove ? " active" : ""),
    "data-player-key": JSON.stringify([side,p.name,p.rating,p.country,p.countryName]),
    "data-capture-key": caps.join(",") + "|" + advText },
    avatar,
    el("div", { class: "who" },
      el("span", { class: "name", translate: named ? "no" : null }, p.name, p.rating ? el("span", { class: "elo" }, ` (${p.rating})`) : null),
      captured,
    ),
    clock ? el("span", { class: "clock tnum" }, clock) : null,
  );
}
function renderPlayers() {
  const material = capturedInfo();
  let replaced = false;
  for (const [mount, side] of [[UI.playerTop,S.flipped ? "w" : "b"],[UI.playerBot,S.flipped ? "b" : "w"]]) {
    const p = S.players[side], key = JSON.stringify([side,p.name,p.rating,p.country,p.countryName]);
    const strip = mount.firstElementChild;
    if (!strip || strip.dataset.playerKey !== key) { mount.replaceChildren(playerStrip(side,material)); replaced = true; continue; }
    strip.classList.toggle("active",activePos().fen.split(" ")[1] === side);
    const clock = clockFor(side), clockNode = strip.querySelector(".clock");
    if (clockNode) { if (!clock) clockNode.remove(); else if (clockNode.textContent !== clock) clockNode.textContent = clock; }
    else if (clock) strip.append(el("span",{class:"clock tnum"},clock));
    const caps = material.capturedBy(side), ahead = side === "w" ? material.diff > 0 : material.diff < 0;
    const advantage = ahead ? "+" + Math.abs(material.diff) : "", captureKey = caps.join(",") + "|" + advantage;
    if (strip.dataset.captureKey !== captureKey) {
      strip.dataset.captureKey = captureKey;
      const tray = strip.querySelector(".cap-tray");
      tray.classList.toggle("is-empty",!caps.length);
      tray.replaceChildren(...caps.map(code=>el("img",{class:"cap-pc",src:_url(`pieces-img/cburnett/${code}.svg`),alt:""})));
      const adv = strip.querySelector(".adv");
      if (advantage) { if (adv) adv.textContent = advantage; else tray.after(el("span",{class:"adv"},advantage)); }
      else adv?.remove();
    }
  }
  if (replaced) alignPlayers();
}
// Align the player strip with the board's actual left edge (the board can be
// centered in its module, so we measure instead of guessing a fixed offset).
function alignPlayers() {
  // The learning board has its own geometry; keep the saved review labels still.
  if (learningWorkspace?.embedded || profileOwnsBoard()) return;
  const board = UI.boardWrap && UI.boardWrap.querySelector(".board");
  const top = UI.playerTop && UI.playerTop.querySelector(".player-strip");
  if (!board || !top) return;
  const scale=panelContentScale('board')*canvasScale;
  const off = Math.max(4, Math.round((board.getBoundingClientRect().left - UI.boardWrap.getBoundingClientRect().left)/scale));
  top.style.paddingLeft = off + "px";
  const bot = UI.playerBot.querySelector(".player-strip");
  if (bot) bot.style.paddingLeft = off + "px";
}

/* ---------------- Controls ---------------- */
function renderControls() {
  if (S.blank && UI.archive?.syncControls()) return;
  const mode = S.practice ? "practice" : S.analysisMode && S.variation ? "variation" : "mainline";
  let refs = UI.controlRefs;
  // Progress updates can arrive between mouse-down and mouse-up. Keep the buttons
  // (and their icons) mounted so clicks, focus and hover survive those updates.
  if (!refs || refs.mode !== mode) {
    refs = UI.controlRefs = { mode };
    if (mode === "practice") {
      refs.position = el("span", { class: "pos practice-pos" });
      // Hint is always available: pressed while the board is still rolling or replaying the
      // mistake, it lights up the piece as soon as it's the player's turn.
      refs.hint = el("button", { class: "practice-hint", title: "Highlight the piece to move", onclick: showPracticeHint }, "Hint");
      UI.controls.replaceChildren(refs.position, refs.hint,
        el("button", { class: "exit-analysis", title: "Exit practice (Esc)", onclick: exitPractice }, el("span", { class: "ea-x" }, "✕"), "Exit"));
    } else {
      delete UI.controls.dataset.practice;
      const variation = mode === "variation";
      refs.first = el("button", { "aria-label": variation ? "Variation start" : "Start",
        onclick: variation ? () => gotoVar(0) : () => go(0) }, icon("first"));
      refs.previous = el("button", { "aria-label": variation ? "Previous move" : "Previous", onclick: navPrev }, icon("prev"));
      refs.center = variation
        ? el("button", { class: "exit-analysis", title: "Exit analysis (Esc)", onclick: () => exitAnalysis(S.variation.branchIdx) }, el("span", { class: "ea-x" }, "✕"), "Exit")
        : el("button", { class: "play", onclick: toggleAuto });
      refs.next = el("button", { "aria-label": variation ? "Next move" : "Next", onclick: navNext }, icon("next"));
      // Read the current endpoint on click; the game or variation can change.
      refs.last = el("button", { "aria-label": variation ? "Variation end" : "End",
        onclick: variation ? () => gotoVar(S.variation.positions.length - 1) : () => go(mainlineNavigationLimit()) }, icon("last"));
      UI.controls.replaceChildren(refs.first, refs.previous, refs.center, refs.next, refs.last);
    }
  }
  if (S.practice) {
    const p = S.practice;
    const cur = Math.min(p.i + 1, p.spots.length);
    const position = `Practice ${cur}/${p.spots.length}`;
    if (refs.position.textContent !== position) refs.position.textContent = position;
    // The button fills halfway after the first hint step and all the way after the second.
    const hintLevel = String(Math.max(S.practiceHint?.level || 0, +p.hintQueued || 0));
    if (refs.hint.dataset.level !== hintLevel) refs.hint.dataset.level = hintLevel;
    refs.hint.classList.toggle("on", hintLevel !== "0");
    const hintTitle = hintLevel === "0" ? "Highlight the piece to move" : "Show the move";
    if (refs.hint.title !== hintTitle) refs.hint.title = hintTitle;
    // Machine-readable phase for tests and screen captures (the bar no longer spells it out).
    const phase = p.rolling ? "rolling" : p.demoing ? "demoing" : p.solving ? "solving" : "solved";
    if (UI.controls.dataset.practice !== phase) UI.controls.dataset.practice = phase;
    return;
  }
  if (S.analysisMode && S.variation) {
    const v = S.variation;
    const atEnd = v.idx >= v.positions.length - 1;
    // Same layout as the normal controls — the central green Play slot becomes a red Exit button.
    const atStart = v.idx <= 0;
    if (refs.first.disabled !== atStart) refs.first.disabled = atStart;
    if (refs.next.disabled !== atEnd) refs.next.disabled = atEnd;
    if (refs.last.disabled !== atEnd) refs.last.disabled = atEnd;
    return;
  }
  // Pending gaps can be crossed, but moves after the furthest result stay locked.
  const atEnd = S.blank || S.idx >= mainlineNavigationLimit();
  refs.first.disabled = S.blank;
  refs.previous.disabled = S.blank;
  if (refs.next.disabled !== atEnd) refs.next.disabled = atEnd;
  if (refs.last.disabled !== atEnd) refs.last.disabled = atEnd;
  const playing = !!S.autoTimer;
  refs.center.disabled = S.blank;
  const label = playing ? "Pause" : "Play";
  if (uiSource(refs.center, "aria-label") !== label) {
    refs.center.setAttribute("aria-label", label);
    refs.center.replaceChildren(icon(playing ? "pause" : "play"));
  }
}

/* ---------------- Insight panel (move commentary + practice coaching) ----------------
   Replaces the old accuracy/verdict mini. As you step through the game it narrates the
   move you're on ("Bd4 is a mistake", "Be7 is excellent"), typed out for a live feel. The
   opening name stays at the top, and during practice this panel becomes the coach: it tells
   you what to do and surfaces a Hint button after a few failed tries. */

// Natural phrasing for the move that led to the current position, keyed by classification.
const COMMENT_PHRASE = {
  brilliant: (m) => `${m} is a brilliant find.`,
  great:     (m) => `${m} is a great move.`,
  best:      (m) => `${m} is the best move.`,
  excellent: (m) => `${m} is excellent.`,
  good:      (m) => `${m} is a good move.`,
  book:      (m) => `${m} is a book move.`,
  inacc:     (m) => `${m} is an inaccuracy.`,
  mistake:   (m) => `${m} is a mistake.`,
  miss:      (m) => `${m} misses a stronger chance.`,
  blunder:   (m) => `${m} is a blunder.`,
};
let _typeT = null;
let _lastCommentKey = -1;   // which ply the move-comment last typed out (so it isn't re-typed in place)
let _ipSig = null, _ipText = "";
// Type `text` into `node` character by character (cancelling any previous run). ~16ms/char.
function typeWrite(node, text) {
  clearTimeout(_typeT);
  node.textContent = "";
  coachTalk(true);                      // the coach "speaks" while the line types out
  let i = 0;
  const step = () => {
    i = Math.min(text.length, i + 2);   // two chars per tick + a short delay = snappier reveal
    node.textContent = text.slice(0, i);
    if (i < text.length) _typeT = setTimeout(step, 7);
    else coachTalk(false);             // mouth stops when the line is fully revealed
  };
  step();
}
let _explanationWriting = null;
function explanationMoveLink(move, actions, ...content) {
  return el('button', {type: 'button', class: 'ip-move-link',
    onclick: e => { if (e.currentTarget.isConnected) actions.open(move, e.currentTarget); },
    onpointerenter: e => { if (e.pointerType !== 'touch') actions.preview(move, e.currentTarget); },
    onpointerleave: e => explanationPreview.release(e.currentTarget),
    onpointercancel: () => explanationPreview.cancel()}, ...content);
}
// Lay out the complete sentence first, then type each character in reading order.
// Keeping the glyphs in normal text flow prevents wrapping and alignment
// from moving while a sentence is written. No caret, sound or recurring timer.
function writeExplanation(node, text, {key, fresh = false, offset = 0, length = text.length, parts = [{text}], moveActions}) {
  const now = performance.now();
  if (fresh) _explanationWriting = {key, started: now};
  const elapsed = _explanationWriting?.key === key ? now - _explanationWriting.started : Infinity;
  const motion = S.settings.uiAnim !== false && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const step = Math.min(9, 675 / Math.max(1, length));
  const animate = motion && elapsed < length * step + 1;
  let index = offset;
  node.replaceChildren(...parts.flatMap(part => {
    const glyphs = !animate ? [] : typeof Intl.Segmenter === 'function'
      ? [...new Intl.Segmenter(undefined, {granularity: 'grapheme'}).segment(part.text)].map(item => item.segment)
      : Array.from(part.text);
    const content = animate ? glyphs.map(glyph => el('span', {
      class: 'ip-written-char', style: {'--ink-delay': (index++ * step - elapsed) + 'ms'},
    }, glyph)) : [document.createTextNode(part.text)];
    return part.move ? [explanationMoveLink(part.move, moveActions, ...content)] : content;
  }));
}
const _moveExplanationFits = new WeakMap();
let _insightsLayoutObserver = null;
// Measure the complete, laid-out explanation, including its inline move links.
// Prefer a complete reason over a clipped second sentence. Use the actual
// phrase boundaries so punctuation in a translated move label stays intact.
// Insights text gets at most two lines (one line break), fewer when the panel is shorter.
function insightTextLines(node) {
  const lineHeight = parseFloat(getComputedStyle(node).lineHeight);
  const body = node.parentElement;
  const available = body.matches('.practice-feedback') ? Infinity
    : body.clientHeight - node.offsetTop - (parseFloat(getComputedStyle(body).paddingBottom) || 0);
  return {lineHeight, lines: available > 0 ? Math.max(1, Math.min(2, Math.floor((available + 1) / lineHeight))) : 2};
}
function fitMoveExplanation(node, text, options) {
  if (!node.isConnected || !node.getBoundingClientRect().width) return;
  node.classList.remove('ip-explanation-limited');
  writeExplanation(node, text, options);
  const {lineHeight, lines} = insightTextLines(node);
  for (const parts of options.shorter) {
    if (node.scrollHeight <= lineHeight * lines + 1) break;
    writeExplanation(node, parts.map(part => part.text).join(''), {...options, parts});
  }
  // A single sentence may itself exceed the visible space in a fixed panel.
  node.style.setProperty('--ip-explanation-lines', lines);
  node.classList.add('ip-explanation-limited');
}
function writeFittedExplanation(node, text, {fresh, ...options}) {
  node.classList.add('ip-explanation-limited');
  writeExplanation(node, text, {...options, fresh});
  _moveExplanationFits.set(node, () => fitMoveExplanation(node, text, options));
}
// Dopamine keeps the second sentence in its own paragraph. It can only
// appear when both paragraphs fit on one line each.
function fitDopamineDetail(summary, detail) {
  if (!summary.isConnected || !summary.getBoundingClientRect().width) return;
  const oneLine = node => node.scrollHeight <= parseFloat(getComputedStyle(node).lineHeight) + 1;
  detail.hidden = false;
  detail.hidden = !oneLine(summary) || !oneLine(detail);
}
function openingName() {
  const o = (S.analysisMode && S.variation ? variationOpening() : S.opening);
  // Just the opening's name: no book icon, and no ECO code (the "C20"-style catalogue number).
  return el("div", { class: "ip-opening" },
    el("span", { class: "ip-op-txt" }, o?.name || "Opening unknown"));
}
function openingStrip() {
  return el("div", { class: "ip-heading" },
    openingName(),
    el("button", { type: "button", class: "ip-explanations-toggle", role: "switch",
      onclick: ({currentTarget}) => {
        // The tour can slide the switch ahead of the saved preference.
        const enabled = currentTarget.getAttribute("aria-checked") !== "true";
        currentTarget.setAttribute("aria-checked", String(enabled));
        return setCoachEngineReplies(enabled);
      } },
      el("span", { class: "ip-toggle-track", "aria-hidden": "true" },
        el("span", { class: "ip-toggle-thumb" }, el("span", { class: "ip-toggle-tick" })))),
    el("button", {type: "button", class: "ip-close-game", title: "Close game",
      "aria-label": "Close game", onclick: closeReviewGame}, icon("close")));
}
let _explanationsToggleShown = null;
function syncExplanationsToggle() {
  const toggle = UI.review.querySelector(".ip-explanations-toggle"), label = settingsText("Engine explanations");
  // Only move it when the setting changed: the intro slides it on just before saving, and an
  // analysis progress update in between must not slide it back.
  const enabled = engineExplanationsEnabled();
  if (enabled !== _explanationsToggleShown) toggle.setAttribute("aria-checked", String(enabled));
  _explanationsToggleShown = enabled;
  toggle.setAttribute("aria-label", label);
  toggle.title = label;
}
// Show `body` under the Insights heading. The heading stays mounted between renders: a rebuilt
// switch would appear in its new position instead of sliding there, and would lose focus.
function showInsight(body) {
  let panel = UI.review.firstElementChild;
  const heading = panel?.querySelector(":scope > .ip-heading");
  if (heading) {
    heading.querySelector(".ip-opening").replaceWith(openingName());
    while (heading.nextSibling) heading.nextSibling.remove();
    panel.append(body);
  } else {
    panel = el("div", { class: "panel insight-panel" }, openingStrip(), body);
    UI.review.replaceChildren(panel);
    _explanationsToggleShown = null;
  }
  syncExplanationsToggle();
  return panel;
}
/* ---------------- Review portraits ---------------- */
const COACH_LIST = [
  ["old_soviet", "Old Soviet"], ["mentor", "Ralph"], ["wise_grandma", "Wise Grandma"],
  ["life_coach", "Julie"], ["charmer", "Charmer"], ["hype_beast", "Hype Beast"],
  ["streamer", "Streamer"], ["sportscaster", "Sportscaster"],
  ["drill_sergeant", "Drill Sergeant"], ["hustler", "Hustler"], ["kid_prodigy", "Kid Prodigy"],
  ["professor", "Professor"], ["analyst", "Analyst"], ["noob", "Noob"],
  ["drunk_uncle", "Drunk Uncle"], ["conspiracy_theorist", "Conspiracy Theorist"],
  ["noir_detective", "Noir Detective"], ["nature_documentarian", "Nature Documentarian"],
];
async function setCoach(id) {
  S.settings.coach = id;
  await writeSettings({ coach: id });
  _ipSig = null;
  renderCoachAvatar();
  renderReview();
  if (UI.settings && !UI.settings.hidden) renderSettings();
}
function engineExplanationsEnabled() {
  return S.settings.coachEngineReplies ?? (S.settings.reviewMode === "dopamine");
}
async function setCoachEngineReplies(enabled) {
  S.settings.coachEngineReplies = enabled;
  await writeSettings({ coachEngineReplies: enabled });
  _ipSig = null;
  _reviewThreat = null;
  renderThreatArrow();
  renderCoachAvatar({ animate: true });
  renderReview();
  if (UI.settings && !UI.settings.hidden) renderSettings();
}

/* ---------------- Animated coach avatar ----------------
   The lifelike portraits live as self-contained rig HTML files (one per personality) that expose a
   uniform postMessage API. They load as extension pages in an <iframe>; animation commands use
   postMessage (emotion/look/talk/gestures/prop). The parent also hit-tests the painted SVG so pressing
   the character reacts without blocking the transparent space. Unbuilt rigs and "Off" hide the module. */
const COACH_RIG_DIR = "data/coaches-anim/rigs/";
const COACH_RIGS = {
  mentor: "animated_mentor_rig.html",
  wise_grandma: "animated_grandma_rig.html",
  life_coach: "animated_lifecoach_rig.html",
  old_soviet: "old_soviet_rework_rig.html",
  hustler: "animated_hustler_rig.html",
  kid_prodigy: "animated_kid_rig.html",
  professor: "animated_professor_rig.html",
  drunk_uncle: "animated_drunk_uncle_rig.html",
  conspiracy_theorist: "animated_conspiracy_rig.html",
  nature_documentarian: "animated_naturalist_rig.html",
};
// Move quality → facial expression the coach wears when you land on that move.
const COACH_QUALITY_EMOTION = {
  brilliant: "surprised", great: "happy", best: "happy", excellent: "happy",
  good: "happy", book: "neutral", inacc: "skeptical", mistake: "sad",
  miss: "sad", blunder: "angry",
};
let _coachFrame = null;        // the live <iframe>, or null when hidden
let _coachReady = false;       // iframe loaded → safe to postMessage
let _coachId = null;           // which rig is currently mounted
let _coachIdleT = null, _coachGlanceT = null, _coachIdleStarted = false;
let _coachGlanceUntil = 0;     // suppress idle look-around until this timestamp (board glance in progress)
let _coachTalking = false;
let _coachPointerActive = false, _coachPointerRAF = null, _coachPointerPoint = null;
let _coachPointerBound = false;
const COACH_SETTLE_MS = 250, COACH_REACTION_HOLD_MS = 1200;
let _coachReactionT = null, _coachReactAt = -Infinity, _coachEmotion = null;
let _coachSovietHeadAt = -Infinity;
let _coachPresence = null;

function cancelCoachPresence() {
  if (!_coachPresence) return;
  const { animation, timers } = _coachPresence;
  _coachPresence = null;
  animation?.cancel();
  timers.forEach(clearTimeout);
  UI.coach.classList.remove("coach-transition");
  UI.coach.style.removeProperty("--coach-clip-bottom");
}

function removeCoachAvatar() {
  cancelCoachPresence();
  resetCoachAnimation();
  _coachFrame = null; _coachReady = false; _coachId = null;
  UI.coach.replaceChildren();
  const mod = UI.coach.closest(".mod");
  if (mod) mod.hidden = true;
}

function finishCoachPresence() {
  if (!_coachPresence) return;
  const { shown } = _coachPresence;
  cancelCoachPresence();
  if (!shown) removeCoachAvatar();
  else {
    coachSend({ coachCmd: "talk", value: _coachTalking });
    coachReactPly(S.idx); startCoachIdle();
  }
}

// The portrait has its own movable/scaled module. Clip at the Insights floor,
// converting screen coordinates back to the portrait's local CSS pixels.
function animateCoachPresence(shown) {
  const frame = _coachFrame;
  const current = frame && getComputedStyle(frame).transform;
  cancelCoachPresence();
  resetCoachAnimation();
  coachSend({ coachCmd: "talk", value: false });
  const box = UI.coach.getBoundingClientRect(), height = UI.coach.clientHeight;
  const floor = UI.review?.getBoundingClientRect().bottom;
  const scale = height > 0 ? box.height / height : 0;
  if (!frame || !_coachReady || S.settings.uiAnim === false || S.reorganize || document.hidden
      || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
      || typeof frame.animate !== "function" || !scale) {
    if (!shown) removeCoachAvatar();
    else { coachReactPly(S.idx); startCoachIdle(); }
    return;
  }
  const edge = Number.isFinite(floor) ? Math.max(height * .25, (floor - box.top) / scale) : height;
  let eyeY = height * .5;
  try {
    const eye = frame.contentDocument?.querySelector("#eyeL circle");
    if (eye) eyeY = eye.getBoundingClientRect().top + eye.getBoundingClientRect().height / 2;
  } catch { /* The middle of the portrait is a safe fallback while its SVG loads. */ }
  const below = `translateY(${edge + 12}px) rotate(5deg)`;
  const peek = `translateY(${Math.max(0, edge - eyeY - height * .045)}px)`;
  UI.coach.style.setProperty("--coach-clip-bottom", (height - edge) + "px");
  UI.coach.classList.add("coach-transition");
  const presence = { frame, shown, animation: null, timers: [] };
  _coachPresence = presence;
  coachSend({ coachCmd: "emotion", value: shown ? "skeptical" : "surprised" });
  coachSend({ coachCmd: "look", value: "center" });
  const keyframes = shown ? [
    { transform: current && current !== "none" ? current : below, offset: 0, easing: "cubic-bezier(.2,.7,.3,1)" },
    { transform: peek, offset: .23 },
    { transform: peek, offset: .70, easing: "cubic-bezier(.2,.7,.3,1)" },
    { transform: "translateY(0)", offset: 1 },
  ] : [
    { transform: current && current !== "none" ? current : "translateY(0)", easing: "cubic-bezier(.55,.02,.9,.45)" },
    { transform: below },
  ];
  presence.animation = frame.animate(keyframes, { duration: shown ? 2400 : 520, fill: "both" });
  if (shown) {
    for (const [delay, direction] of [[620, "left"], [1120, "right"], [1590, "center"]]) {
      presence.timers.push(setTimeout(() => {
        if (_coachPresence === presence) coachSend({ coachCmd: "look", value: direction });
      }, delay));
    }
  }
  presence.animation.onfinish = () => {
    if (_coachPresence !== presence) return;
    finishCoachPresence();
  };
}

function resetCoachAnimation() {
  clearCoachPointer();
  for (const timer of [_coachReactionT, _coachIdleT, _coachGlanceT, _coachSpecialT, _coachCupT]) clearTimeout(timer);
  _coachReactionT = _coachIdleT = _coachGlanceT = _coachSpecialT = _coachCupT = null;
  _coachIdleStarted = false; _coachGlanceUntil = 0; _coachCupUp = false;
  _coachTalking = false; _coachReactAt = -Infinity; _coachEmotion = null;
  _coachSovietHeadAt = -Infinity;
}

function coachSend(cmd) {
  if (_coachFrame && _coachReady && _coachFrame.contentWindow) {
    try { _coachFrame.contentWindow.postMessage(cmd, "*"); } catch {}
  }
}
// The portrait lets clicks pass through, so observe the pointer in the parent document.
// Coalesce movement into one message per paint, using the current scaled frame bounds.
function clearCoachPointer() {
  if (_coachPointerRAF !== null) cancelAnimationFrame(_coachPointerRAF);
  _coachPointerRAF = null; _coachPointerPoint = null;
  if (_coachPointerActive) coachSend({ coachCmd: "pointer", value: null });
  _coachPointerActive = false;
}
function coachHitTest(x, y) {
  if (!_coachReady || !_coachFrame || _coachPresence || S.reorganize) return false;
  const rect = _coachFrame.getBoundingClientRect();
  if (!rect.width || !rect.height || x < rect.left || x >= rect.right || y < rect.top || y >= rect.bottom) return false;
  try {
    // Probe the stacking order without letting the otherwise transparent iframe capture input.
    const previous = _coachFrame.style.pointerEvents;
    try {
      _coachFrame.style.pointerEvents = "auto";
      if (document.elementFromPoint(x, y) !== _coachFrame) return false;
    } finally { _coachFrame.style.pointerEvents = previous; }
    // Use the rig's painted SVG shapes; its empty background must still pass clicks through.
    const target = _coachFrame.contentDocument?.elementFromPoint(
      (x - rect.left) * _coachFrame.clientWidth / rect.width,
      (y - rect.top) * _coachFrame.clientHeight / rect.height);
    return !!target?.closest("#figure");
  } catch { return false; }
}
function bindCoachPointer() {
  if (_coachPointerBound) return;
  _coachPointerBound = true;
  let pressedPointer = null, suppressClick = false;
  const consume = ev => { ev.preventDefault(); ev.stopImmediatePropagation(); };
  document.addEventListener("pointerdown", ev => {
    if (ev.button !== 0 || ev.isPrimary === false) return;
    pressedPointer = null; suppressClick = false;
    if (!coachHitTest(ev.clientX, ev.clientY)) return;
    pressedPointer = ev.pointerId; suppressClick = true;
    consume(ev);
    coachSend({ coachCmd: "shake" });
  }, true);
  document.addEventListener("pointerup", ev => {
    if (pressedPointer === null || ev.pointerId !== pressedPointer) return;
    pressedPointer = null; consume(ev);
  }, true);
  document.addEventListener("click", ev => {
    if (!suppressClick) return;
    suppressClick = false; consume(ev);
  }, true);
  const cancelPress = () => { pressedPointer = null; suppressClick = false; };
  document.addEventListener("pointercancel", cancelPress);
  window.addEventListener("blur", cancelPress);
  document.addEventListener("pointermove", ev => {
    if (ev.pointerType === "touch" || !_coachReady || _coachPresence || document.hidden) return;
    _coachPointerPoint = { x: ev.clientX, y: ev.clientY };
    if (_coachPointerRAF !== null) return;
    _coachPointerRAF = requestAnimationFrame(() => {
      _coachPointerRAF = null;
      if (!_coachFrame || !_coachReady || !_coachPointerPoint) return;
      const rect = _coachFrame.getBoundingClientRect(), p = _coachPointerPoint;
      const dx = Math.max(rect.left - p.x, 0, p.x - rect.right);
      const dy = Math.max(rect.top - p.y, 0, p.y - rect.bottom);
      if (!rect.width || !rect.height || Math.hypot(dx, dy) > 100) { clearCoachPointer(); return; }
      _coachPointerActive = true;
      coachSend({ coachCmd: "pointer", value: { x: (p.x - rect.left) / rect.width, y: (p.y - rect.top) / rect.height } });
    });
  }, { passive: true });
  document.addEventListener("pointerleave", clearCoachPointer);
  document.addEventListener("pointercancel", clearCoachPointer);
  document.addEventListener("scroll", clearCoachPointer, { capture: true, passive: true });
  document.addEventListener("visibilitychange", clearCoachPointer);
  window.addEventListener("blur", clearCoachPointer);
  window.addEventListener("resize", clearCoachPointer);
  window.addEventListener("resize", finishCoachPresence);
}
// (Re)mount the iframe for the active personality. Reuses the frame if the coach hasn't changed.
function renderCoachAvatar({ animate = false } = {}) {
  if (!UI || !UI.coach) return;
  const id = S.settings.coach || "";
  const rig = S.blank || engineExplanationsEnabled() ? null : COACH_RIGS[id];
  const mod = UI.coach.closest(".mod");
  UI.canvas.classList.toggle("has-coach", !!rig);   // the insight text leaves room for the portrait
  if (!rig) {                                   // "Off" or no rig built yet → hide the module entirely
    if (animate && !S.blank && COACH_RIGS[id] && _coachFrame && id === _coachId) animateCoachPresence(false);
    else removeCoachAvatar();
    return;
  }
  if (mod) mod.hidden = false;
  bindCoachPointer();
  if (id === _coachId && _coachFrame) {
    if (_coachPresence && !_coachPresence.shown) animateCoachPresence(true);
    return;
  }
  cancelCoachPresence();
  resetCoachAnimation();
  _coachId = id; _coachReady = false;
  const frame = el("iframe", {
    class: "coach-frame", title: "Coach", scrolling: "no",
    src: browserAPI.runtime.getURL(COACH_RIG_DIR + rig),
  });
  frame.addEventListener("load", () => {
    if (_coachFrame !== frame) return;   // a removed portrait may finish loading after a switch
    _coachReady = true;
    // Each rig page carries demo buttons (emotions, gestures, gaze) under its portrait and caps the
    // portrait's width. Embedded, the review drives the coach, so hide those buttons and let the
    // figure keep filling the panel however large it is resized.
    try {
      const doc = frame.contentDocument;
      if (doc?.head) doc.head.append(Object.assign(doc.createElement("style"), {
        textContent: ".coach-ctrl{display:none!important}.coach-svg{max-width:none!important}",
      }));
    } catch { /* A rig that cannot be styled still works; its buttons stay below the fold. */ }
    frame.classList.add("ready");   // fade the portrait in now that its document has loaded

    coachSend({ coachCmd: "look", value: "center" });
    coachSend({ coachCmd: "talk", value: _coachTalking });
    if (animate) animateCoachPresence(true);
    else { coachReactPly(S.idx); startCoachIdle(); }
  });
  _coachFrame = frame;
  UI.coach.replaceChildren(frame);
}
// Talk on/off — called by the typewriter so the mouth moves while a line is being "spoken".
function coachTalk(on) {
  on = !!on;
  if (on === _coachTalking) return;
  _coachTalking = on;
  if (!_coachPresence) coachSend({ coachCmd: "talk", value: on });
}
// Each rig's signature ability. One-shots play once (sip/photo/thread/pawn-toss); toggle props are
// lifted then lowered again so the gesture reads as a discrete action; ambient-special coaches
// (grandma's crochet, hustler's finger-tap) are already animating, so they get a nod instead.
const COACH_SPECIAL = {
  mentor: { cmd: "tossPawn" },
  drunk_uncle: { cmd: "sip" },
  conspiracy_theorist: { cmd: "findThread" },
  nature_documentarian: { cmd: "takePhoto" },
  professor: { toggle: true },     // lift the pipe, then put it away
  kid_prodigy: { toggle: true },   // hoist trophy, then lower
  life_coach: { journal: true },   // open journal, then close
};
let _coachSpecialT = null;
let _coachCupT = null, _coachCupUp = false;
// old_soviet's sip: raise the cup, hold 2–4s, then lower — on its OWN timer, so moving to the
// next move can't cut it short, and a re-trigger while it's already up is ignored. Never touches his
// emotion (raise only moves the cup), and it's thinned a little so it's not on every eligible move.
function coachSipCup(chance = 0.21) {
  if (_coachCupUp || (chance < 1 && Math.random() >= chance)) return;
  _coachCupUp = true;
  coachSend({ coachCmd: "raise", value: true });
  clearTimeout(_coachCupT);
  _coachCupT = setTimeout(() => { coachSend({ coachCmd: "raise", value: false }); _coachCupUp = false; }, 2000 + Math.random() * 2000);
}
// Mutually exclusive actions leave room for expression-only reactions. Head gestures are
// restrained even when rapidly browsing a run of good moves; tea keeps its own lowering timer.
const SOVIET_REACTIONS = {
  exceptional: [["nod", 0.35], ["tea", 0.15]],
  positive: [["nod", 0.18], ["tea", 0.10]],
  ordinary: [["tea", 0.05]],
  negative: [["shake", 0.12], ["eyeRoll", 0.28]],
  blunder: [["shake", 0.25], ["eyeRoll", 0.30]],
};
function coachSovietReaction(cls) {
  const group = {brilliant:"exceptional", great:"exceptional", best:"positive", excellent:"positive",
    good:"ordinary", book:"ordinary", inacc:"negative", mistake:"negative", miss:"negative", blunder:"blunder"}[cls];
  let r = Math.random();
  for (const [cmd, chance] of SOVIET_REACTIONS[group] || []) {
    r -= chance;
    if (r >= 0) continue;
    if (cmd === "tea") coachSipCup(1);
    else {
      if (cmd === "nod" || cmd === "shake") {
        const now = performance.now();
        if (now - _coachSovietHeadAt < 8000) return;
        _coachSovietHeadAt = now;
      }
      coachSend({coachCmd:cmd});
    }
    return;
  }
}
function coachSpecial() {
  if (_coachId === "old_soviet") { coachSipCup(); return; }
  const sp = COACH_SPECIAL[_coachId];
  if (!sp) { coachSend({ coachCmd: "nod" }); return; }   // ambient-special coaches → small nod
  if (_coachSpecialT) return;   // let an existing prop gesture finish before starting another
  if (sp.journal) {
    coachSend({ coachCmd: "openJournal", value: true });
    _coachSpecialT = setTimeout(() => { _coachSpecialT = null; coachSend({ coachCmd: "openJournal", value: false }); }, 2600);
  } else if (sp.toggle) {
    coachSend({ coachCmd: "raise" });
    _coachSpecialT = setTimeout(() => { _coachSpecialT = null; coachSend({ coachCmd: "raise" }); }, 2400);
  } else {
    coachSend({ coachCmd: sp.cmd });
  }
}
// Wait for navigation to settle and hold each reaction long enough to read naturally.
// Replace pending moves instead of replaying the expressions of skipped positions.
function coachReactPly(idx) {
  if (!_coachReady || _coachPresence) return;
  clearTimeout(_coachReactionT);
  const now = performance.now();
  const delay = Math.max(COACH_SETTLE_MS, _coachReactAt + COACH_REACTION_HOLD_MS - now);
  _coachGlanceUntil = now + delay + 1700;
  _coachReactionT = setTimeout(() => {
    _coachReactionT = null;
    if (!_coachReady || S.idx !== idx) return;
    _coachReactAt = performance.now();
    coachApplyReaction(idx);
  }, delay);
}
function coachApplyReaction(idx) {
  const cls = idx > 0 ? S.classif[idx] : null;
  const emo = idx === 0 ? "neutral" : (COACH_QUALITY_EMOTION[cls] || "neutral");
  if (emo !== _coachEmotion) {
    _coachEmotion = emo;
    coachSend({ coachCmd: "emotion", value: emo });
  }
  // glance down-and-to-the-left at the board, then return to centre
  coachSend({ coachCmd: "look", value: "downleft" });
  _coachGlanceUntil = performance.now() + 1700;
  clearTimeout(_coachGlanceT);
  _coachGlanceT = setTimeout(() => coachSend({ coachCmd: "look", value: "center" }), 1500);
  if (idx > 0) {
    if (_coachId === "old_soviet") { coachSovietReaction(cls); return; }
    const r = Math.random();
    if (cls === "brilliant" || cls === "great") { coachSend({ coachCmd: "nod" }); coachSpecial(); }
    else if (cls === "best" || cls === "excellent") { coachSend({ coachCmd: "nod" }); if (r < 0.5) coachSpecial(); }
    else if (cls === "good" || cls === "book") { if (r < 0.35) coachSpecial(); }
    else if (cls === "inacc" || cls === "mistake" || cls === "miss") {
      // disapproval — frequently an eye-roll, otherwise a head-shake
      coachSend({ coachCmd: r < 0.55 ? "eyeRoll" : "shake" });
    } else if (cls === "blunder") {
      coachSend({ coachCmd: r < 0.3 ? "eyeRoll" : "shake" });
    }
  }
}
// Lifelike idle: glance around at random intervals (unless a board-glance is mid-flight). Each rig
// adds its own longer idle moments, which own the figure until a review reaction interrupts.
function startCoachIdle() {
  if (_coachIdleStarted) return;
  _coachIdleStarted = true;
  const tick = () => {
    _coachIdleT = setTimeout(() => {
      if (_coachReady && !document.hidden && !_coachPointerActive && performance.now() > _coachGlanceUntil && !_coachTalking) {
        coachSend({ coachCmd: "ambient" });
      }
      tick();
    }, 2600 + Math.random() * 3400);
  };
  tick();
}
// The standard interactive SF19 review releases the board after scoring.
// Imports need a complete record before the queue replaces the current game.
function progressiveReview(build = S.activeEngineBuild) {
  return build === 'sf19lite' && S.settings.enginePath === build && S.settings.classifyLines === 2
    && !libraryImport?.running();
}
function reviewCompleted() {
  const done = S.completed ?? S.progress;
  if (!S.analyzing || S.settings.classifyLines < 2 || progressiveReview(S.activeEngineBuild || S.settings.enginePath)) return done;
  // Each pass contributes half of the progress bar. Board navigation and the
  // move counter in the library still follow the actual scored positions.
  const fraction = S.lineWork ? S.lineWork.done / S.lineWork.total : 0;
  return Math.floor((done + fraction * S.total) / 2);
}
function analysisProgressText() {
  // Show actual search counts across both passes, including the initial position.
  if (S.settings.classifyLines > 1 && !progressiveReview(S.activeEngineBuild || S.settings.enginePath)) {
    const positions = S.total + 1;
    const scored = S.completed + (S.bests[0] ? 1 : 0);
    const remaining = S.lineWork ? S.lineWork.total - S.lineWork.done : positions;
    return `Analyzing … ${scored + positions - remaining}/${2 * positions}`;
  }
  return `Analyzing … ${Math.min(S.total, reviewCompleted())}/${S.total}`;
}
function renderReview() {
  explanationPreview.cancel();
  _insightsLayoutObserver?.disconnect();
  const hadPracticeFeedback = !!UI.review.querySelector('.practice-feedback');
  if (hadPracticeFeedback && !S.practice && UI.canvas.classList.contains('full-hd-reference')) applyLayout();
  let entry = UI.reviewEntry.firstElementChild;
  if (!entry?.matches(".practice-btn")) {
    entry = reviewEntryButton("practice-btn", "Practice your mistakes", "first", startPractice);
    UI.reviewEntry.replaceChildren(entry);
  }
  // Without a game the slot keeps its place but stays empty (Learn has the puzzles),
  // so the panels do not shift when a game loads and the button fades in.
  entry.classList.toggle("is-waiting", !!S.blank);
  entry.toggleAttribute("aria-hidden", !!S.blank);
  if(S.blank){
    entry.disabled = true;
    const form = UI.archive?.form;
    if (form && UI.review.contains(form)) return;
    UI.review.replaceChildren(el("div",{class:"panel insight-panel"},
      form || el("div",{class:"ip-body"},el("div",{class:"ip-text"},"No game loaded."))));
    return;
  }
  entry.disabled = S.analyzing || !!S.analysisError || !!S.practice;
  const variation = S.analysisMode ? S.variation : null;
  const explainVariation = variation?.idx > 0 && engineExplanationsEnabled();
  // In-place progress text during analysis (so the loader animation doesn't restart each move).
  if (S.analyzing && !explainVariation) {
    if (revRefs) {
      revRefs.head.textContent = analysisProgressText();
      syncExplanationsToggle();
      return;
    }
    const headEl = el("span", {}, analysisProgressText());
    showInsight(el("div", { class: "ip-body" }, el("div", { class: "ip-analyzing" }, loaderNode("", "var(--accent)"), headEl)));
    revRefs = { head: headEl };
    return;
  }
  revRefs = null;

  if (S.analysisError) {
    _ipSig = null;
    showInsight(el("div", { class: "ip-body" },
      el("div", { class: "ip-head" }),
      el("div", { class: "ip-text" }, `Analysis stopped early: ${S.analysisError}`),
      el("button", { class: "engine-bestwalk", onclick: () => startAnalysis() }, "Retry analysis"),
    ));
    return;
  }

  if (S.practice) {
    _ipSig = null;
    const panel = showInsight(renderPracticeCoach());
    const feedback = panel.querySelector('.practice-feedback');
    const fit = _moveExplanationFits.get(feedback?.querySelector('.practice-explanation'));
    fit?.();
    if ((feedback || hadPracticeFeedback) && UI.canvas.classList.contains('full-hd-reference')) applyLayout();
    if (feedback && window.ResizeObserver) {
      let height = feedback.offsetHeight;
      _insightsLayoutObserver = new window.ResizeObserver(() => {
        fit?.();
        const nextHeight = feedback.offsetHeight;
        if (height === nextHeight) return;
        height = nextHeight;
        if (UI.canvas.classList.contains('full-hd-reference')) applyLayout();
      });
      _insightsLayoutObserver.observe(feedback);
    }
    return;
  }

  if (variation) {
    if (S.liveError) {
      _ipSig = null;
      showInsight(el("div", { class: "ip-body" },
        el("div", { class: "ip-text" }, S.liveError),
        el("button", { class: "engine-bestwalk", onclick: () => requestLiveEval() }, "Retry analysis")));
      return;
    }
    // Board grades can use a streaming preview. Wait for both searches to finish
    // before describing a tactic or offering a reply from their saved lines.
    const before = variation.positions[variation.idx - 1], after = activePos();
    const pending = explainVariation && [before, after].some(p => !p.eval || !p.best || p.searchPreview);
    if (!explainVariation || pending || !after.classif) {
      _ipSig = null;
      showInsight(el("div", { class: "ip-body" },
        el("div", { class: "ip-head" }),
        el("div", { class: "ip-text" }, explainVariation ? "" : "Exploring a variation.")));
      return;
    }
  }

  const panel = showInsight(renderMoveComment(variation));
  const txt = panel.querySelector('.move-comment > .ip-text');
  const fit = _moveExplanationFits.get(txt);
  if (fit) {
    fit();
    if (window.ResizeObserver) {
      _insightsLayoutObserver = new window.ResizeObserver(fit);
      _insightsLayoutObserver.observe(txt);
      _insightsLayoutObserver.observe(txt.parentElement);
    }
  }
}
// Ply is local to the selected line. Practice always uses the recorded game.
function playedMoveExplanation(ply, variation = null) {
  const positions = variation?.positions ?? S.positions;
  const before = positions[ply - 1], after = positions[ply];
  const start = Math.max(0, ply - 13);
  const earlier = positions.slice(start, ply - 1);
  const earlierScores = variation ? earlier.map(position => position.eval) : S.evals.slice(start, ply - 1);
  // The variation includes its root. Only borrow history strictly before the fork.
  if (variation && earlier.length < 12) {
    const end = variation.branchIdx, from = Math.max(0, end - (12 - earlier.length));
    earlier.unshift(...S.positions.slice(from, end));
    earlierScores.unshift(...S.evals.slice(from, end));
  }
  return explainMove({
    beforeFen: before.fen, afterFen: after.fen, category: variation ? after.classif : S.classif[ply],
    brilliantOffer: variation ? after._offer : S._offers[ply],
    playedScore: variation ? null : S.classif[ply] === "brilliant" && S.bests[ply - 1]?.offerSearch
      ? S.bests[ply - 1].offerSearch.played.score : S.annotationEvidence?.[ply]?.played,
    earlierFens: earlier.map(position => position.fen), earlierScores,
    viewerSide: S.playerKnown === true ? S.meSide : null,
    beforeScore: variation ? before.eval : S.evals[ply - 1], afterScore: variation ? after.eval : S.evals[ply],
    beforePv: explanationPv(variation ? before.best : S.bests[ply - 1]),
    afterPv: explanationPv(variation ? after.best : S.bests[ply]),
    draw: after.draw, workspace: i18n.workspace, language: i18n.explanations,
  });
}
function renderMoveComment(variation = null) {
  const ply = variation ? variation.idx : S.idx;
  const positions = variation?.positions ?? S.positions, position = positions[ply];
  const cls = variation ? position.classif : S.classif[ply];
  const grade = variation ? position.moveGrade : S.moveGrades[ply];
  const dopamine = S.settings.reviewMode === "dopamine";
  const engineReplies = engineExplanationsEnabled();
  const body = el("div", { class: "ip-body move-comment" + (dopamine ? " dopamine-comment" : "") });
  if (dopamine) body.dataset.moveCategory = cls || "";
  const head = engineReplies ? null : el("div", { class: "ip-head" });
  if (head) body.append(head);
  if (ply === 0) {
    if (head) head.classList.add("ip-head-spacer");
    if (engineReplies) body.append(el("div", { class: "ip-assessment-row", "aria-hidden": "true" }));
    const sig = "start:" + (S.settings.coach || "") + ":" + i18n.language;
    const fresh = sig !== _ipSig;
    if (fresh) {
      _ipText = i18n.workspace("Use ← and → to step through the game.");
      _ipSig = sig;
    }
    const txt = el("div", { class: "ip-text" });
    body.append(txt);
    if (fresh) { coachReactPly(0); typeWrite(txt, _ipText); } else txt.textContent = _ipText;
    return body;
  }
  const san = position.san || "";
  const cfg = cls && QUALITY[cls];
  const explanation = engineReplies ? playedMoveExplanation(ply, variation) : null;
  const isCurrent = () => !S.practice && activePos() === position && engineExplanationsEnabled();
  const canExplore = () => isCurrent() && !(S.analyzing && !variation) && !S.autoTimer
    && !S.reorganize && !learningWorkspace && !profileOwnsBoard();
  const explore = (start, pv, options) => {
    if (!canExplore()) return;
    explanationPreview.cancel();
    // Branch before the played move for alternatives, keeping any earlier variation.
    if (variation) variation.idx = start;
    else if (start !== ply) go(start, {animate: false, sound: false});
    playLine(pv, options);
  };
  const showMove = (move, owner) => {
    if (!canExplore()) return;
    explanationPreview.show({board: UI.boardWrap.querySelector('.board'), squares: sqByName, makePiece,
      makeBadge: () => gradeBadge(move.category,
        move.origin === 'played' ? grade : moveGrade(move.category, 0), 'sq-badge'),
      currentFen: position.fen, baseFen: positions[ply + move.plyOffset]?.fen,
      played: position, uci: move.uci, owner, onMove: playSanSound, hold: true, duration: animDuration(),
      motion: S.settings.moveAnim !== false && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches});
  };
  const moveActions = {
    preview: showMove,
    open: (move, owner) => explore(ply + move.plyOffset, move.line, {
      plies: move.uci.split(' ').length,
      sound: !explanationPreview.isHeldBy(owner),
    }),
  };
  const assessment = el('div', {class: 'ip-assessment'},
    categoryText(cfg && COMMENT_PHRASE[cls] ? COMMENT_PHRASE[cls](san) : `${san}.`));
  const assessmentRow = engineReplies ? el("div", { class: "ip-assessment-row" },
    cfg ? gradeBadge(cls, grade, "ip-badge") : null,
    assessment) : null;
  if (assessmentRow) body.append(assessmentRow);
  // Modern already shows the evaluation in its evaluation panel.
  const ev = variation ? position.eval : S.evals[ply];
  const evCp = ev ? scoreToCp(ev) : null;
  const evTxt = ev ? evalText(ev) : "";

  if (head) {
    if (cfg) head.append(gradeBadge(cls, grade, "ip-badge"));
    const sanDisplay = dopamine && cfg ? `${san} · ${categoryName(cls)}` : san;
    head.append(el("span", { class: "ip-move" }, sanDisplay));
    if (evTxt && baseUiSetup() !== 'modern') head.append(el("span", { class: "ip-eval " + (evCp >= 0 ? "pos" : "neg") }, evTxt));
  }

  // Keep the text stable across unrelated repaints.
  const key = variation ? "v:" + position.fen : "m:" + ply;
  const sig = key + ":" + (S.settings.coach || "") + ":" + (cls || "") + ":" + (dopamine ? "dopamine:" : "normal:") + i18n.language + ":" + JSON.stringify(explanation);
  const fresh = sig !== _ipSig;
  if (fresh) {
    _ipText = explanation?.summary || i18n.workspace(cfg && COMMENT_PHRASE[cls] ? categoryText(COMMENT_PHRASE[cls](san)) : san + ".");
    if (!dopamine && explanation?.detail) _ipText += " " + explanation.detail;
    _ipSig = sig;
  }
  const txt = el("div", { class: "ip-text" });
  body.append(txt);
  if (fresh && !variation) coachReactPly(ply);
  if (explanation) {
    clearTimeout(_typeT); coachTalk(false);
    const parts = [...explanation.summaryParts];
    if (dopamine && cls !== "brilliant") {
      const length = _ipText.length + (explanation.detail ? explanation.detail.length + 1 : 0);
      writeExplanation(txt, _ipText, {key: sig, fresh, length, parts, moveActions});
      if (explanation.detail) {
        const detail = el("p", { class: "engine-explanation-detail" });
        writeExplanation(detail, explanation.detail, {key: sig, offset: _ipText.length + 1, length,
          parts: explanation.detailParts, moveActions});
        body.append(detail);
        _moveExplanationFits.set(txt, () => fitDopamineDetail(txt, detail));
      }
    } else {
      if (explanation.detail) parts.push({text: ' '}, ...explanation.detailParts);
      writeFittedExplanation(txt, _ipText, {key: sig, fresh, parts, shorter: explanation.shorter, moveActions});
    }
  } else if (fresh && !dopamine) typeWrite(txt, _ipText);
  else { clearTimeout(_typeT); coachTalk(false); txt.textContent = _ipText; }
  if (explanation?.threat) {
    const uci = explanation.threat.uci;
    const showing = _reviewThreat?.position === position && _reviewThreat.uci === uci;
    assessmentRow.append(el("button", { type: "button", class: "ip-show-threat", "aria-pressed": String(showing),
      onclick: () => {
        if (!isCurrent()) return;
        _reviewThreat = {position, uci: showing ? null : uci};
        renderThreatArrow(); renderReview();
        UI.review.querySelector(".ip-show-threat")?.focus();
      } }, settingsText(showing ? "Hide threat" : "Show threat")));
  }
  if (dopamine && explanation) {
    if (explanation.evaluation) body.append(el("span", { class: "dopamine-evaluation" }, "Evaluation · " + explanation.evaluation + " · White’s perspective"));
    const lines = el("div", { class: "dopamine-lines" });
    if (explanation.reply) lines.append(el("button", { type: "button", class: "dopamine-line",
      onclick: () => explore(ply, explanation.reply.uci) },
      el("strong", {}, "Explore the reply →"), el("span", {}, explanation.reply.text)));
    if (explanation.alternative) lines.append(el("button", { type: "button", class: "dopamine-line",
      onclick: () => explore(ply - 1, explanation.alternative.uci) },
      el("strong", {}, "Better: " + explanation.alternative.moveText + " →"), el("span", {}, explanation.alternative.text)));
    if (lines.childElementCount) body.append(lines);
  }
  return body;
}
// Practice coaching: what to do at each step of the practice run.
function renderPracticeCoach() {
  const p = S.practice;
  const body = el("div", { class: "ip-body practice-coach" });
  const head = el("div", { class: "ip-head" }, el("span", { class: "ip-tag practice" }, "Practice"));
  body.append(head);

  if (p.rolling) {
    // After a correct answer keep the success message during the roll; only the very first
    // roll (before any solve) shows a neutral "getting ready" line.
    body.append(p.advancing
      ? el("div", { class: "ip-text ip-good" }, "✓ Correct! Moving on…")
      : el("div", { class: "ip-text" }, "Getting your first mistake ready…"));
    return body;
  }
  if (!p.solving && !p.demoing) {
    const last = p.i >= p.spots.length - 1;   // just solved the final mistake → nothing to move on to
    const correct = el("div", { class: "ip-text ip-good" },
      last ? "✓ Correct — last one. Well done!" : "✓ Correct! Moving on…");
    if (p.explained) {
      head.append(correct);
      body.append(el("div", { class: "practice-feedback" }, head, ...renderPracticeExplanation(p.explained)));
    } else body.append(correct);
    return body;
  }
  return body;
}

/* ---------------- Accuracy + breakdown ---------------- */
// Small explanation tooltip for a move category. Anchored to the row (preferably on the
// left; otherwise on the right if there's no room), and kept within the screen.
function tipEl() {
  let tip = document.querySelector(".q-tip");
  if (!tip) { tip = el("div", { class: "q-tip" }); document.body.append(tip); }
  return tip;
}
// Position the tooltip (preferably to the left of the anchor, otherwise to the right), within the screen.
function positionTip(tip, target) {
  workspaceLocalization?.translate(tip);
  tip.style.visibility = "hidden";
  tip.classList.add("show");
  const r = target.getBoundingClientRect();
  const tw = tip.offsetWidth, th = tip.offsetHeight, M = 10;
  let left = r.left - tw - M;
  if (left < 8) left = Math.min(r.right + M, window.innerWidth - tw - 8);
  let top = r.top + r.height / 2 - th / 2;
  top = Math.max(8, Math.min(window.innerHeight - th - 8, top));
  tip.style.left = left + "px";
  tip.style.top = top + "px";
  tip.style.visibility = "";
}
function showQTip(target, cls, description = categoryText(QUALITY_DESC[cls] || "")) {
  const cfg = QUALITY[cls];
  if (!cfg) return;
  const tip = tipEl();
  tip.replaceChildren(
    el("div", { class: "q-tip-head" },
      gradeBadge(cls, null, "q-tip-ic", {}, true),
      el("span", { class: "q-tip-nm", style: { color: cfg.color } }, categoryName(cls))),
    el("div", { class: "q-tip-body" }, description),
  );
  positionTip(tip, target);
}
// General explanation tooltip (same look/placement as the category tooltip).
function showInfoTip(target, title, body) {
  const tip = tipEl();
  tip.replaceChildren(
    el("div", { class: "q-tip-head" }, el("span", { class: "q-tip-nm" }, title)),
    el("div", { class: "q-tip-body" }, body),
  );
  positionTip(tip, target);
}
// Compact single-line tooltip (just a label) — same .q-tip surface/placement as the panels, but
// without the head/body split. Used for the player flag's country name.
function showLabelTip(target, label) {
  const tip = tipEl();
  tip.replaceChildren(el("div", { class: "q-tip-nm" }, label));
  positionTip(tip, target);
}
function hideQTip() {
  const tip = document.querySelector(".q-tip");
  if (tip) tip.classList.remove("show");
}
// Repeated category clicks cycle chronologically, wrapping after the last match.
// Other navigation starts a fresh cycle at the first match.
let _categoryJump = null;
// Advanced report samples: the first click revisits the first included
// decision, each further click moves on to the next one and wraps around.
let _statJump = null;
function jumpToStatDecision(key, plies) {
  if (S.blank || S.practice || !plies?.length) return;
  const repeat = !S.analysisMode && _statJump?.positions === S.positions && _statJump.key === key && _statJump.ply === S.idx;
  const ply = plies[repeat ? (plies.indexOf(S.idx) + 1) % plies.length : 0];
  gotoMainline(ply);
  _statJump = {positions: S.positions, key, ply};
}
function jumpToCategory(side, k) {
  if (S.blank || S.practice) return;
  const plies = [];
  for (let i = 1; i <= S.total; i++) {
    const pos = S.positions[i];
    if (pos && pos.color === side && S.classif[i] === k) plies.push(i);
  }
  if (!plies.length) return;
  const repeat = !S.analysisMode && _categoryJump?.positions === S.positions &&
    _categoryJump.side === side && _categoryJump.k === k && _categoryJump.ply === S.idx;
  const ply = plies[repeat ? (plies.indexOf(S.idx) + 1) % plies.length : 0];
  gotoMainline(ply);
  _categoryJump = {positions: S.positions, side, k, ply};
}
function setCategoryName(cls, value) {
  const name = cleanCategoryName(value);
  const names = { ...S.settings.categoryNames };
  if (!name || name === QUALITY[cls].name) delete names[cls];
  else names[cls] = name;
  S.settings.categoryNames = names;
  writeSettings({ categoryNames: { [cls]: names[cls] } });
  hideQTip(); hideBoardBadgeTip();
  _movesSig = null; _ipSig = null;
  UI.stats.querySelectorAll("[data-category]").forEach(label => {
    label.replaceWith(categoryLabel(label.dataset.category));
  });
  renderMoves(); buildBoard(); renderReview();
}
const GREAT_LINES_HINT = 'Click here to add a second analysis line and detect Great moves.';
function greatUnavailable(cls) {
  return cls === 'great' && S.settings.classifyLines === 1;
}
function showGreatLinesHint(event) {
  showQTip(event.currentTarget, 'great', GREAT_LINES_HINT);
}
async function enableGreatMoves(event) {
  if (!greatUnavailable('great')) return;
  const keyboard = event.detail === 0;
  hideQTip();
  await setEngineSetting('classifyLines', 2);
  if (keyboard) UI.stats.querySelector('.qbreak [data-category="great"]')?.focus({preventScroll: true});
}
function categoryLabel(cls) {
  const unavailable = greatUnavailable(cls);
  const explain = !unavailable && panelDesign('accuracy', S.settings) === 'original';
  return el("span", {
    class: "qlabel", "data-category": cls, tabindex: unavailable ? null : 0,
    onmouseenter: explain ? e => showQTip(e.currentTarget, cls) : undefined,
    onmouseleave: explain ? hideQTip : undefined,
    onfocus: explain ? e => showQTip(e.currentTarget, cls) : undefined,
    onblur: explain ? hideQTip : undefined,
  }, gradeBadge(cls, null, "qsym", {}, true),
  el("span", { class: "nm" }, categoryName(cls)));
}
function setAccuracyPage(page, focus = false) {
  const previous = S.accuracyPage || 0;
  const next = (page + ACCURACY_PAGES.length) % ACCURACY_PAGES.length;
  const oldPage = UI.stats.querySelector('.acc-page');
  const motion = S.settings.uiAnim !== false && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  overviewReveal.stop();
  Object.values(phaseReveals).forEach(reveal => reveal.stop());
  const leaf = motion && previous !== next && oldPage?.animate ? oldPage.cloneNode(true) : null;
  const scrollTop = oldPage?.scrollTop || 0;
  if (leaf && oldPage.closest('.accuracy-phase-report-2')) leaf.classList.add('accuracy-phase-report-2');
  S.accuracyPage = (page + ACCURACY_PAGES.length) % ACCURACY_PAGES.length;
  statsRefs = null;
  hideQTip();
  renderStats();
  if (leaf) {
    const panel = UI.stats.querySelector('.accuracy-panel'), incoming = panel.querySelector('.acc-page');
    leaf.removeAttribute('id'); leaf.removeAttribute('aria-labelledby');
    leaf.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
    leaf.setAttribute('aria-hidden', 'true'); leaf.inert = true;
    leaf.classList.add('acc-turn-leaf');
    // Match the incoming page in local coordinates, including content scaling.
    Object.assign(leaf.style, {top: incoming.offsetTop + 'px', height: incoming.offsetHeight + 'px'});
    panel.append(leaf);
    leaf.scrollTop = scrollTop;
    const forward = page > previous || previous === 2 && next === 0;
    const direction = forward ? 1 : -1;
    const turn = leaf.animate([
      {transform: 'translateX(0)', opacity: 1},
      {transform: 'translateX(' + (-direction * 10) + 'px)', opacity: 0},
    ], {duration: 180, easing: 'cubic-bezier(.22,.65,.3,1)', fill: 'forwards'});
    turn.onfinish = turn.oncancel = () => leaf.remove();
    for (const content of (incoming.querySelector('.acc-fit-content') || incoming).children) {
      if (content.classList.contains('acc-players')) continue;
      content.animate([{transform: 'translateX(' + (direction * 10) + 'px)', opacity: .35},
        {transform: 'translateX(0)', opacity: 1}], {duration: 280, easing: 'cubic-bezier(.22,.65,.3,1)'});
    }
  }
  if (focus) UI.stats.querySelector(typeof focus === 'string' ? focus : '[aria-selected="true"]')?.focus({preventScroll: true});
}

// Retain the same controls while the result panel is refreshed.
let accuracyNavigation = null;
function accuracyPager() {
  accuracyNavigation ||= createAccuracyNavigation({doc: document, el, names: ACCURACY_PAGES,
    select: (page, focus = false) => setAccuracyPage(page, focus),
    motion: () => S.settings.uiAnim !== false && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches});
  return accuracyNavigation.element;
}
// Default version 3 sets the overall score as a large whole number with a smaller
// decimal ("85" ".2"). Its text stays "85.2" for screen readers and the reveal.
// Version 4 also colours the ring and number by the score's performance band,
// the colours the phase cards use.
function accuracyDial(value, busy, {split = false, banded = false} = {}) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 120 120');
  svg.setAttribute('aria-hidden', 'true');
  for (const [className, length] of [['acc-dial-track', 75], ['acc-dial-fill', busy || value == null ? 0 : .75 * Math.max(0, Math.min(100, value))]]) {
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    for (const [key, val] of Object.entries({cx: 60, cy: 60, r: 51, pathLength: 100,
      fill: 'none', transform: 'rotate(135 60 60)', class: className, 'stroke-dasharray': length + ' 100'})) circle.setAttribute(key, val);
    if (className === 'acc-dial-fill' && length === 0) circle.setAttribute('stroke-opacity', 0);
    svg.append(circle);
  }
  const text = value == null ? '—' : value >= 100 ? '100' : value.toFixed(1);
  const [whole, decimal] = text.split('.');
  const band = banded && !busy ? phasePerformance(value) : null;
  return el('div', {class: 'acc-dial', 'data-phase-category': band?.category || null,
    style: band ? {'--score-color': QUALITY[band.category].color} : null}, svg,
    busy ? loaderNode('acc-val', 'var(--accent)') : split && decimal
      ? el('strong', {class: 'acc-val acc-val-split'}, el('span', {class: 'acc-val-whole'}, whole), el('span', {class: 'acc-val-decimal'}, '.' + decimal))
      : el('strong', {class: 'acc-val'}, text),
    el('span', {class: 'acc-dial-label'}, 'Accuracy'));
}
function updateQualityDistribution(root, sides) {
  if (!root) return;
  const totals = sides.map(side => QBREAK_FULL.reduce((sum, k) => sum + (S.counts[side][k] || 0), 0));
  sides.forEach((side, i) => {
    root.querySelectorAll('[data-quality-total="' + side + '"]').forEach(node => {
      node.textContent = totals[i];
      node.setAttribute('aria-label', S.players[side].name + ': ' + totals[i] + ' moves classified' + (S.analyzing ? ' so far' : ''));
    });
    for (const k of QBREAK_FULL) {
      const share = totals[i] ? (S.counts[side][k] || 0) / totals[i] * 100 : 0;
      root.querySelector('[data-quality-segment="' + side + '-' + k + '"]')?.style.setProperty('width', share + '%');
      root.querySelector('.quality-distribution [data-category="' + k + '"]')?.closest('.qbreak-row')
        .style.setProperty(i === 0 ? '--share-left' : '--share-right', share + '%');
    }
  });
}
// A zero looks final while Stockfish is still checking the player's offers.
// Keep any confirmed count usable and expose pending work to screen readers.
function showPendingOffers(buttons = UI.stats?.querySelectorAll('[data-offer-side]')) {
  for (const button of buttons || []) {
    const side = button.dataset.offerSide;
    const pending = panelWarmJob && !panelWarmJob.finished && !S.analyzing
      && [...S.offerChecks, ...S.brilliantChecks].some(i => S.positions[i + 1]?.color === side);
    const count = S.counts[side].brilliant || 0;
    button.textContent = pending && !count ? '…' : count;
    button.classList.toggle('zero', !pending && !count);
    if (pending) {
      button.setAttribute('aria-busy', 'true');
      button.title = categoryName('brilliant') + ' · ' + i18n.workspace('Analyzing…');
      if (!count) button.setAttribute('aria-label', S.players[side].name + ': ' + button.title);
    } else {
      button.removeAttribute('aria-busy');
      button.removeAttribute('title');
      if (!count) button.setAttribute('aria-label', S.players[side].name + ': 0 ' + categoryName('brilliant') + ' moves. Cycle through moves.');
    }
  }
}
function showGreatChecks(buttons = UI.stats?.querySelectorAll('[data-great-side]')) {
  const pending = !S.analyzing && !S.analysisError && progressiveReview() && S.greatChecks.length;
  const failed = pending && panelWarmJob?.priority && panelWarmJob.finished;
  const label = i18n.workspace(failed ? 'Retry' : 'Checking Great moves…');
  const tab = UI.stats?.querySelector('#accuracy-tab-1');
  if (tab) {
    tab.classList.toggle('checking-great', !!pending);
    if (pending) tab.title = label;
    else tab.removeAttribute('title');
  }
  for (const button of buttons || []) {
    const side = button.dataset.greatSide;
    const checking = pending && S.greatChecks.some(i => S.positions[i + 1]?.color === side);
    const count = S.counts[side].great || 0;
    const retry = !!(checking && failed);
    button.toggleAttribute('data-retry-great', retry);
    button.textContent = retry ? '↻' : checking && !count ? '…' : count;
    button.disabled = !count && !retry;
    button.classList.toggle('zero', !count && !checking);
    if (checking) {
      button.title = label;
      button.setAttribute('aria-label', S.players[side].name + ' · ' + (count ? count + ' · ' : '') + label);
    } else {
      button.removeAttribute('title');
      button.setAttribute('aria-label', S.players[side].name + ': ' + count + ' ' + categoryName('great') + ' moves. Cycle through moves.');
    }
    if (checking && !retry) button.setAttribute('aria-busy', 'true');
    else button.removeAttribute('aria-busy');
  }
}
function qualityRow(k, sides, rows) {
  // Only numeric counters participate in live updates. At one line the entire
  // Great row is a single action, including the two unavailable counts.
  if (greatUnavailable(k)) {
    return el('button', {type: 'button', class: 'qbreak-row unavailable', 'aria-description': GREAT_LINES_HINT,
      onmouseenter: showGreatLinesHint, onmouseleave: hideQTip, onfocus: showGreatLinesHint, onblur: hideQTip,
      onclick: enableGreatMoves},
      el('span', {class: 'ct left', 'aria-hidden': 'true'}, '—'), categoryLabel(k),
      el('span', {class: 'ct', 'aria-hidden': 'true'}, '—'));
  }
  const counts = sides.map((side, i) => {
    const count = S.counts[side][k] || 0;
    const sideClass = i === 0 ? 'ct left' : 'ct';
    return el('button', {type: 'button', class: sideClass + (count ? '' : ' zero'),
      disabled: !count, 'aria-label': S.players[side].name + ': ' + count + ' ' + categoryName(k) + ' moves. Cycle through moves.',
      onclick: event => {
        if (event.detail) event.currentTarget.blur();
        if (event.currentTarget.hasAttribute('data-retry-great')) {
          stopPanelPrecalculation(); schedulePanelPrecalculation();
        } else jumpToCategory(side, k);
      }}, count);
  });
  rows[k] = counts;
  if (k === 'brilliant') {
    counts.forEach((button, i) => button.dataset.offerSide = sides[i]);
    showPendingOffers(counts);
  } else if (k === 'great') {
    counts.forEach((button, i) => button.dataset.greatSide = sides[i]);
    showGreatChecks(counts);
  }
  return el('div', {class: 'qbreak-row', style: {'--quality-color': QUALITY[k].color}},
    counts[0], categoryLabel(k), counts[1]);
}
function renderMoveQuality(sides, rows) {
  // Move quality has one design, the category distribution. (The Original overview
  // keeps Old's compact breakdown on its single page.)
  const design = panelDesign('accuracyQuality', S.settings);
  const modern = MODERN_ACCURACY_DESIGNS.includes(panelDesign('accuracy', S.settings));
  const content = el('div', {class: 'acc-quality quality-distribution', 'data-quality-design': design},
    !modern ? el('div', {class: 'quality-summary'},
      el('div', {class: 'quality-totals'},
        el('strong', {'data-quality-total': sides[0]}),
        el('span', {}, S.analyzing && !S.blank ? 'Classified so far' : 'Moves classified'),
        el('strong', {'data-quality-total': sides[1]})),
      el('div', {class: 'quality-spectrums', 'aria-hidden': 'true'}, ...sides.map(side =>
        el('div', {class: 'quality-spectrum'}, ...QBREAK_FULL.map(k =>
          el('i', {'data-quality-segment': side + '-' + k, style: {background: QUALITY[k].color}})))))) : null,
    el('div', {class: 'qbreak'}, ...QBREAK_FULL.map(k => qualityRow(k, sides, rows))));
  updateQualityDistribution(content, sides);
  return content;
}
// Old's compact breakdown and category order, used by the Original overview.
function originalQualityBreakdown(sides, rows, expanded, onToggle) {
  const keys = expanded ? QBREAK_FULL : QBREAK_SUMMARY;
  return el('div', {class: 'qbreak'}, ...keys.map(k => qualityRow(k, sides, rows)),
    el('button', {type: 'button', class: 'qbreak-toggle' + (expanded ? ' open' : ''),
    title: expanded ? 'Show fewer categories' : 'Show all categories',
    'aria-expanded': String(expanded), onclick: onToggle}, icon('chevron')));
}
// Wait for completed evidence on both sides and keep later phases behind earlier
// ones, even when pool workers finish positions out of order.
function accuracyPhasePending(phase, busy) {
  return busy && GAME_PHASES.slice(0, GAME_PHASES.indexOf(phase) + 1).some(key =>
    ['w', 'b'].some(side => !S.gameStats?.[side]?.phases[key]?.complete));
}
function renderAccuracyPhases(sides, busy, bars = true) {
  return el('div', {class: 'acc-phases', 'aria-label': 'Accuracy by game phase'},
    bars ? null : el('h4', {}, 'Accuracy by phase'),
    ...GAME_PHASES.map((phase, i) => {
      const pending = accuracyPhasePending(phase, busy);
      const values = sides.map(side => S.gameStats?.[side]?.phases[phase]?.accuracy);
      const scores = values.map(value => el('strong', {}, pending ? accuracyPendingValue() : value == null ? '—' : value.toFixed(1)));
      const label = el('span', {}, ['Opening', 'Middlegame', 'Endgame'][i]);
      return el('div', {class: 'acc-phase-row', 'data-phase': phase, 'data-pending': String(pending)},
        ...(bars ? [el('div', {class: 'acc-phase-values'}, scores[0], label, scores[1]),
          el('div', {class: 'acc-phase-bars'}, ...values.map(value =>
            el('span', {class: 'acc-phase-track', 'aria-hidden': 'true'},
              el('i', {style: {width: (pending || value == null ? 0 : value) + '%'}}))))]
          : [scores[0], label, scores[1]]));
    }));
}
function updateAccuracyPhases(sides, busy, design) {
  const current = UI.stats.querySelector('.acc-phases,.phase-report');
  if (!current) return;
  const next = SIDES_DESIGNS.includes(design) ? renderSidesPhases(design, sidesOrder(design, sides), busy)
    : design.startsWith('phases') ? renderPhaseReport(sides, busy, design === 'phases2') : renderAccuracyPhases(sides, busy, design !== 'pages');
  statsRefs.phaseKeys ||= {};
  for (const phase of GAME_PHASES) {
    const key = accuracyPhasePending(phase, busy) ? 'pending' : JSON.stringify(sides.map(side => S.gameStats?.[side]?.phases[phase]));
    if (statsRefs.phaseKeys[phase] === key) continue;
    statsRefs.phaseKeys[phase] = key;
    const oldRow = current.querySelector('[data-phase="' + phase + '"]');
    const row = next.querySelector('[data-phase="' + phase + '"]');
    if (oldRow.dataset.pending === 'true' && row.dataset.pending === 'true') continue;
    const reveal = oldRow.dataset.pending === 'true' && row.dataset.pending === 'false';
    phaseReveals[phase].stop();
    oldRow.replaceWith(row);
    if (reveal) phaseReveals[phase].mount(row, {game: S.positions, key: JSON.stringify([design, S.batchGen, phase, key]),
      enabled: S.settings.uiAnim !== false && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches});
  }
}
function starredStats() {
  return Array.isArray(S.settings.starredStats) ? S.settings.starredStats.filter(id => typeof id === 'string') : [];
}
function toggleStarredStat(id) {
  const current = starredStats();
  const next = current.includes(id) ? current.filter(key => key !== id) : [...current, id];
  S.settings.starredStats = next;
  writeSettings({starredStats: next});
  statsRefs = null;
  renderStats();
  const row = UI.stats.querySelector('.advanced-row[data-metric="' + id + '"]');
  row?.querySelector('.advanced-star')?.focus({preventScroll: true});
  row?.scrollIntoView?.({block: 'nearest'});
}
function updateFullReviewControl(button = UI.stats?.querySelector('.advanced-calculate')) {
  if (!button) return;
  const job = panelWarmJob;
  const fill = job?.fill;
  const action = fill && !job.finished ? 'Cancel' : fill && fill.done < fill.indices.length ? 'Retry' : 'Calculate';
  button.textContent = i18n.workspace(action) + (action === 'Cancel' ? ' · ' + fill.done + '/' + fill.indices.length : '');
}
function toggleFullReview() {
  if (S.analyzing || S.analysisError || !progressiveReview()) return;
  const job = panelWarmJob;
  if (job?.fill && !job.finished) {
    stopPanelPrecalculation();
    refreshGameStatistics();
    if (job.dirty) saveToLibrary();
    schedulePanelPrecalculation();
    renderEngineCurrent();
  } else {
    const indices = missingReviewLines(2);
    if (!indices.length) return;
    schedulePanelPrecalculation({indices, done:0});
  }
  renderStats();
  UI.stats.querySelector('.advanced-calculate')?.focus({preventScroll:true});
}
function renderModernAdvanced(sides, busy) {
  const stats = sides.map(side => S.gameStats?.[side]);
  const decimal = value => value == null ? null : value.toFixed(1);
  const percent = value => value == null ? null : Math.round(value) + '%';
  const duration = value => value == null ? null : value < 60 ? value.toFixed(1) + 's'
    : Math.floor(Math.round(value) / 60) + ':' + String(Math.round(value) % 60).padStart(2, '0');
  const moveName = ply => {
    if (ply == null || !S.positions[ply]) return '';
    return Number(S.positions[ply - 1].fen.split(' ')[5]) + (S.positions[ply].color === 'w' ? '. ' : '… ') + S.positions[ply].san;
  };
  const root = el('div', {class: 'acc-advanced advanced-report'});
  const cell = (index, value, {detail = '', jump = null, plies = null, className = ''} = {}) => {
    const available = value != null && !busy, cycles = available && plies?.length > 0, link = cycles || (jump != null && available);
    return el(link ? 'button' : 'div', {class: 'advanced-value ' + className,
      ...(link ? {type: 'button', onclick: cycles ? () => jumpToStatDecision(sides[index] + ':' + plies.join(','), plies) : () => gotoMainline(jump)} : {}),
      'aria-label': S.players[sides[index]].name + ': ' + (busy ? 'Analyzing' : value ?? 'Not enough data') + (available && detail ? '. ' + detail : '')
        + (cycles ? ' Cycle through moves.' : '')},
      el('strong', {class: 'acc-stat-value'}, busy ? accuracyPendingValue() : value ?? '—'),
      detail ? el('span', {class: 'advanced-detail'}, busy ? ' ' : detail) : null);
  };
  const closeInfo = () => {
    root.querySelectorAll('.advanced-info[aria-expanded="true"]').forEach(button => {
      button.setAttribute('aria-expanded', 'false');
      root.querySelector('#' + button.getAttribute('aria-controls')).hidden = true;
    });
  };
  const starred = starredStats();
  const row = (id, label, explanation, cells) => {
    const description = el('p', {class: 'advanced-explainer', id: 'advanced-info-' + id, hidden: true}, explanation);
    const info = el('button', {class: 'advanced-info', type: 'button', 'aria-label': 'About ' + label,
      'aria-expanded': 'false', 'aria-controls': description.id, onclick: () => {
        const open = info.getAttribute('aria-expanded') !== 'true';
        closeInfo(); info.setAttribute('aria-expanded', String(open)); description.hidden = !open;
        if (open) section.scrollIntoView?.({block: 'nearest'});
      }}, el('span', {'aria-hidden': 'true'}, 'i'));
    const on = starred.includes(id);
    const star = el('button', {class: 'advanced-star' + (on ? ' on' : ''), type: 'button', 'aria-pressed': String(on),
      'aria-label': (on ? 'Unstar ' : 'Star ') + label, onclick: () => toggleStarredStat(id)}, on ? '★' : '☆');
    if (id === 'only-moves' && !busy && !S.analysisError && progressiveReview()
      && (panelWarmJob?.fill && !panelWarmJob.finished || stats.some(stat => stat && !stat.critical) && missingReviewLines(2).length)) {
      const button = el('button', {class:'advanced-calculate', type:'button', onclick:toggleFullReview,
        'aria-describedby':description.id});
      updateFullReviewControl(button);
      description.append(' ', i18n.workspace('This checks all remaining positions for both players. You can cancel and resume later.'));
      cells = [button];
    }
    const section = el('section', {class: 'advanced-row' + (on ? ' starred' : ''), 'data-metric': id, 'aria-label': label},
      el('div', {class: 'advanced-label'}, star, el('span', {}, label), info),
      el('div', {class: 'advanced-pair'}, ...cells), description);
    return section;
  };
  root.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const info = root.querySelector('.advanced-info[aria-expanded="true"]');
    if (info) { event.stopPropagation(); closeInfo(); info.focus(); }
  });
  // Starred rows gather in their own group at the top, in report order, and
  // leave their home group so each metric appears once.
  const groups = [];
  const group = (name, rows) => groups.push({name, rows});
  const mount = () => {
    const isStarred = row => row.classList.contains('starred');
    const pinned = groups.flatMap(({rows}) => rows.filter(isStarred));
    const sections = pinned.length ? [{name: 'Starred', rows: pinned, starred: true}] : [];
    for (const {name, rows} of groups) {
      const rest = rows.filter(row => !isStarred(row));
      if (rest.length) sections.push({name, rows: rest});
    }
    root.append(...sections.map(({name, rows, starred}) => el('div', {class: 'advanced-group' + (starred ? ' advanced-group-starred' : '')},
      el('h4', {class: 'advanced-group-label'}, name), ...rows)));
    return root;
  };
  const sampleCells = (key, {source = 'insights', missing = 'No scored decisions'} = {}) => stats.map((stat, i) => {
    const sample = stat?.[source]?.[key];
    return cell(i, decimal(sample?.accuracy), {plies: sample?.plies,
      detail: sample == null && stat?.[source] ? missing : sample?.count ? sample.count + (sample.count === 1 ? ' decision' : ' decisions') + (sample.plies?.length ? ' · revisit ↗' : '') : sample ? 'No such decisions' : missing});
  });
  const ratioCells = (read, {noun, missing}) => stats.map((stat, i) => {
    const ratio = read(stat);
    return cell(i, ratio?.total ? percent(100 * ratio.found / ratio.total) : null, {plies: ratio?.plies,
      detail: ratio?.total ? ratio.found + ' of ' + ratio.total + ' ' + noun + (ratio.plies?.length ? ' · revisit ↗' : '') : ratio ? 'No ' + noun : missing});
  });
  group('Decision quality', [
    row('strength', 'Strength', 'Estimates Lichess blitz strength from this game without using either player’s rating. One game can give a misleading estimate. Select a value for details.', strengthCells(sides, busy)),
    row('loss', 'Average centipawn loss', 'How much your moves gave away on average compared with the engine’s best move. Lower is better. 100 centipawns is roughly one pawn. Forced moves and mate scores are left out.', stats.map((stat, i) =>
      cell(i, decimal(stat?.averageCpLoss), {detail: stat?.cpMoves ? stat.cpMoves + ' decisions' : 'No scored decisions'}))),
    row('match', 'Engine top-move match', 'How often you chose the engine’s first-choice move. A different move can still be very good, so a lower match rate does not automatically mean poor play. Forced replies are left out.', stats.map((stat, i) => cell(i, percent(stat?.topMatch)))),
    row('turning', 'Turning point', 'Your biggest drop in expected score of at least 0.10. A win is 1, a draw is 0.5 and a loss is 0. Forced moves, clear wins you kept and positions already clearly lost are excluded. Select the move to revisit it.', stats.map((stat, i) => {
      const turn = stat?.turningPoint;
      return cell(i, turn ? '−' + turn.loss.toFixed(2) : null, {detail: turn ? moveName(turn.ply) + ' ↗'
        : stat?.topMatch == null ? 'No scored decisions' : 'No turning point', jump: turn?.ply, className: 'acc-loss'});
    })),
    row('largest', 'Largest evaluation loss', 'Your single biggest drop compared with the engine’s best move, measured in centipawns. 100 centipawns is roughly one pawn. Select the move underneath to revisit it. Mate scores are left out.', stats.map((stat, i) => {
      const loss = stat?.largestLoss;
      return cell(i, loss ? Math.round(loss.loss) + ' cp' : null, {detail: loss?.loss > 0 ? moveName(loss.ply) + ' ↗' : 'No scored loss',
        jump: loss?.loss > 0 ? loss.ply : null, className: 'acc-loss'});
    })),
    row('streak', 'Longest clean streak', 'Your longest run of decisions rated Good or better, including opening-book moves. Inaccuracies, mistakes, missed chances and blunders end the run. Forced replies do not add to or break it. Select a value to revisit the start.', stats.map((stat, i) => {
      const streak = stat?.cleanStreak;
      return cell(i, streak ? String(streak.count) : null, {detail: streak?.count > 0 ? 'decisions · revisit ↗' : 'No clean decisions', jump: streak?.count > 0 ? streak.startPly : null});
    })),
    row('balanced', 'Accuracy in balanced positions', 'How accurately you played when the engine’s evaluation before your move was less than one pawn in either direction. A useful look at your decisions when neither side had a clear advantage. Mate scores and forced replies are left out. Select a value to step through those decisions.', sampleCells('balanced')),
    row('defending', 'Accuracy while defending', 'How accurately you played when you started your turn at least one pawn behind in the engine’s evaluation. It shows the quality of your resistance, even if you eventually lost. Mate scores and forced replies are left out. Select a value to step through those decisions.', sampleCells('defending')),
    row('winning', 'Accuracy while ahead', 'How accurately you played when you started your turn at least one pawn ahead in the engine’s evaluation. It helps you see how well you handled an advantage. Mate scores and forced replies are left out. Select a value to step through those decisions.', sampleCells('winning')),
    row('punish', 'Punished opponent mistakes', 'How often you found a strong reply right after your opponent’s Mistake, Miss or Blunder. A reply rated Excellent or better counts as punished. Mistakes where your reply was forced are left out. Select a value to step through your replies.',
      ratioCells(stat => stat?.replies?.punished, {noun: 'mistakes', missing: 'Needs classified moves'})),
    row('bounce-back', 'Bounce-back accuracy', 'How accurately you played the decision straight after each of your own errors: Inaccuracy, Mistake, Miss or Blunder. It shows whether a slip rattled you or you steadied yourself right away. Forced replies are skipped. Select a value to step through those decisions.',
      sampleCells('recovery', {source: 'replies', missing: 'Needs classified moves'})),
    row('only-moves', 'Only moves found', 'How often you found the best move when the next choice cost at least 0.05 in expected score. We count mates and limit both evaluations to ±5 pawns for this comparison. Select a value to revisit the moves.',
      ratioCells(stat => stat?.critical, {noun: 'critical decisions', missing: 'Needs two analysis lines'})),
  ]);
  group('On the clock', [
    row('clock', 'Clock advantage', 'How often you had more time left than your opponent. We compare after each full move: one turn by each player. For example, 70% means you were ahead after 7 of 10 compared moves. Ties count for neither player; moves with missing clock data are skipped.', stats.map((stat, i) => {
      const clock = stat?.clock?.advantage;
      return cell(i, percent(clock?.percent));
    })),
    row('think-average', 'Average thinking time', 'How long you spent on a move on average. We subtract the increment so bonus seconds are not mistaken for thinking time. Only moves with usable before-and-after clocks are included. Some time controls do not provide enough information.', stats.map((stat, i) =>
      cell(i, duration(stat?.clock?.averageThink), {detail: stat?.clock?.thinkMoves ? stat.clock.thinkMoves + ' clocked moves' : 'Clock data needed'}))),
    row('think-longest', 'Longest think', 'The most time you spent on a single recorded move, with any increment removed. Select the value to revisit the decision that made you pause.', stats.map((stat, i) => {
      const think = stat?.clock?.longestThink;
      return cell(i, duration(think?.seconds), {detail: think ? moveName(think.ply) + ' ↗' : 'Clock data needed', jump: think?.ply});
    })),
    row('pressure', 'Accuracy in time trouble', 'How accurately you played with little time left: under a tenth of the starting time, or under ten seconds if that is more. We look at your clock before each move. Select a value to step through those decisions. Needs clock data and a simple time control with a base time.',
      sampleCells('pressure', {source: 'timing', missing: 'Needs clocks and time control'})),
    row('quick', 'Accuracy on snap moves', 'How accurately you played the moves you spent under five seconds on, with any increment removed. It shows whether your instincts hold up when you move fast. Select a value to step through those moves.',
      sampleCells('quick', {source: 'timing', missing: 'Clock data needed'})),
    row('deep', 'Accuracy on long thinks', 'How accurately you played the moves where you spent at least twice your average thinking time, with the increment removed. It shows whether your deepest thinks paid off. Select a value to step through those moves.',
      sampleCells('deep', {source: 'timing', missing: 'Clock data needed'})),
  ]);
  return mount();
}
// Default stacks the labels above each pair of scores when space allows.
// Default v2 uses compact rows, smaller decimals and performance colours.
// Both share the same Quality and Advanced pages.
const MODERN_ACCURACY_DESIGNS = ['phases-modern', 'phases-modern-v2', 'phases-compact', 'phases-gauge', 'phases-band', ...SIDES_DESIGNS];
const SPLIT_SCORE_DESIGNS = ['phases-gauge', 'phases-band'];
function updateRatingProgress(done, total) {
  for (const bar of UI.stats.querySelectorAll(".rating-progress")) {
    bar.max = total;
    bar.value = done;
    bar.title = "Calculating strength · " + done + " / " + total;
  }
}
function renderStats() {
  const design = panelDesign('accuracy', S.settings);
  if (S.accuracyPage !== 2 || !MODERN_ACCURACY_DESIGNS.includes(design)) cancelAdvancedStrength();
  const phaseReport2 = design === 'phases2';
  const phaseModern = MODERN_ACCURACY_DESIGNS.includes(design);
  const phaseReport = design === 'phases' || phaseReport2 || phaseModern;
  const reveal = design === 'reveal' || phaseReport;
  // Background multi-line searches refine statistics after a review finishes;
  // those updates must not count the totals up again (revealOnce).
  const revealOnce = JSON.stringify([design, S.batchGen, S.meSide]);
  const revealKey = JSON.stringify([design, S.batchGen, S.meSide, S.acc, S.calibrated?.w.rating, S.calibrated?.b.rating,
    S.calibrated?.w.ratingMethod, S.calibrated?.b.ratingMethod, i18n.language, S.gameStats,
    S.settings.ratingMode, ratingEstimates.revision]);
  const animate = S.settings.uiAnim !== false && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (reveal && !S.analyzing && !S.accuracyPage && animate
      && overviewReveal.matches(UI.stats.firstChild, S.positions, revealKey)) return;
  overviewReveal.stop();
  if (design === 'original') {
    Object.values(phaseReveals).forEach(reveal => reveal.stop());
    return renderOriginalStats();
  }
  if (design === 'pages') return renderPagedStats();
  const sides = [S.meSide, S.meSide === "w" ? "b" : "w"];
  const page = S.accuracyPage || 0, busy = S.analyzing && !S.blank;
  // Keep the analysis animation and keyboard focus intact while results arrive.
  if (busy && statsRefs?.design === design && statsRefs.page === page) {
    if (page === 0) updateAccuracyPhases(sides, busy, design);
    for (const [k, row] of Object.entries(statsRefs.rows)) sides.forEach((side, i) => {
      const count = S.counts[side][k] || 0;
      row[i].textContent = count;
      row[i].disabled = !count;
      row[i].classList.toggle('zero', !count);
      row[i].setAttribute('aria-label', S.players[side].name + ': ' + count + ' ' + categoryName(k) + ' moves. Cycle through moves.');
    });
    if (page === 1) updateQualityDistribution(UI.stats, sides);
    scheduleAccuracyFit();
    return;
  }
  // Preserve phases already counting up when the overall results finish.
  let livePhases = null;
  if (!busy && page === 0 && S.progressiveAccuracy && statsRefs?.design === design && statsRefs.page === page) {
    updateAccuracyPhases(sides, busy, design);
    livePhases = UI.stats.querySelector('.acc-phases,.phase-report');
  } else Object.values(phaseReveals).forEach(reveal => reveal.stop());
  const pair = (className, values) => el('div', {class: className}, ...values);
  const number = value => value == null ? '—' : value.toFixed(1) + '%';
  const pending = value => busy ? '···' : value;
  const comparison = (label, values, note = null, className = '') => el('div', {class: 'acc-comparison ' + className},
    el('div', {class: 'acc-metric-label'}, label), pair('acc-metric-values', values),
    note ? el('p', {class: 'acc-note'}, note) : null);
  const players = pair('acc-players' + (phaseReport2 && page === 0 ? ' phase2-players' : ''), [
    phaseReport2 && page === 0 ? el('span', {'aria-hidden': 'true'}) : null,
    ...sides.map(side => el('div', {class: 'acc-player'},
    page === 0 || phaseModern ? null : el('span', {class: 'acc-side ' + side, 'aria-label': side === 'w' ? 'White' : 'Black'}),
    accuracyPlayerName(side)))]);
  const rows = {};
  let content;
  if (page === 0 && phaseReport2) {
    content = renderPhaseOverview2(sides, busy);
  } else if (page === 0 && SIDES_DESIGNS.includes(design)) {
    content = renderSidesOverview(design, {el, sides, busy, accuracy: S.acc, name: accuracyPlayerName,
      loader: () => loaderNode('acc-val'), piece: code => _url('pieces-img/cburnett/' + code + '.svg'),
      phases: order => renderSidesPhases(design, order, busy), rating: () => overviewRating(sides, busy)});
  } else if (page === 0 && phaseReport) {
    content = renderPhaseOverview(sides, busy, phaseModern);
  } else if (page === 0) {
    content = el('div', {class: 'acc-overview'},
      pair('acc-scorecards', sides.map(side => {
        return el('div', {class: 'acc-scorecard'}, accuracyDial(S.acc[side], busy),
          el('div', {class: 'acc-estimate'}, ratingValue(side, busy),
            el('span', {class: 'acc-elo-label'}, reveal ? 'Estimated rating' : 'Estimated Elo')));
      })),
      renderAccuracyPhases(sides, busy));
  } else if (page === 1) {
    content = renderMoveQuality(sides, rows);
  } else if (phaseModern) {
    content = renderModernAdvanced(sides, busy);
  } else {
    const stats = sides.map(side => S.gameStats?.[side]);
    content = el('div', {class: 'acc-advanced'},
      comparison('Average centipawn loss', stats.map(stat => el('strong', {class: 'acc-stat-value',
        'aria-label': busy ? 'Analyzing' : (stat?.averageCpLoss == null ? 'Unavailable' : stat.averageCpLoss.toFixed(1) + ' centipawns, from ' + stat.cpMoves + ' moves')},
        pending(stat?.averageCpLoss == null ? '—' : stat.averageCpLoss.toFixed(1)))), 'Lower is better · 100 cp = 1 pawn'),
      comparison('Engine top-move match', stats.map(stat => el('strong', {class: 'acc-stat-value'}, pending(number(stat?.topMatch))))),
      comparison('Largest evaluation loss', stats.map((stat, i) => {
        const loss = busy ? null : stat?.largestLoss, position = loss && S.positions[loss.ply];
        return el('button', {type: 'button', class: 'acc-loss', disabled: !loss || loss.loss === 0,
          'aria-label': S.players[sides[i]].name + ': ' + (loss ? loss.loss + ' centipawns lost on ' + position.san + '. Jump to move.' : 'No scored loss'),
          onclick: () => gotoMainline(loss.ply)},
          el('strong', {class: 'acc-stat-value'}, pending(loss ? Math.round(loss.loss) + ' cp' : '—')),
          loss && loss.loss > 0 ? el('span', {}, Math.ceil(loss.ply / 2) + (position.color === 'w' ? '. ' : '… ') + position.san + ' ↗') : null);
      })));
  }
  if (livePhases) content.querySelector('.acc-phases,.phase-report')?.replaceWith(livePhases);
  const fitPage = phaseModern && page < 2;
  const sidesDesign = SIDES_DESIGNS.includes(design);
  // Columns and rows name each player on their own colour.
  const header = page === 0 && ['sides-columns', 'sides-rows'].includes(design) ? [] : [players];
  const compactOverview = design === 'phases-band' || design === 'phases-compact';
  UI.stats.replaceChildren(el('div', {class: 'panel accuracy-panel accuracy-dials accuracy-book' + (reveal ? ' accuracy-reveal' : '') + (phaseReport ? ' accuracy-phase-report' : '') + (phaseReport2 && page === 0 ? ' accuracy-phase-report-2' : '') + (phaseModern ? ' accuracy-phase-modern' : '') + (design === 'phases-modern-v2' ? ' accuracy-phase-modern-v2' : '') + (compactOverview ? ' accuracy-phase-compact' : '') + (SPLIT_SCORE_DESIGNS.includes(design) ? ' accuracy-phase-gauge' : '') + (design === 'phases-band' ? ' accuracy-phase-band' : '') + (sidesDesign ? ' accuracy-sides accuracy-' + design : ''), 'data-design': design,
    'data-first': sidesDesign ? (page === 0 ? sidesOrder(design, sides) : sides)[0] : null, 'aria-label': 'Accuracy'},
    accuracyPager(),
    el('div', {class: 'panel-body acc-page' + (fitPage ? ' acc-fit-page' : '') + (page === 0 ? ' acc-page-overview' : phaseModern ? page === 1 ? ' acc-page-quality' : ' acc-page-advanced' : ''), id: 'accuracy-page', role: 'tabpanel', tabindex: 0,
      'aria-labelledby': 'accuracy-tab-' + page}, ...(fitPage ? [el('div', {class: 'acc-fit-content'}, ...header, content)] : [players, content]))));
  statsRefs = busy ? {design, page, rows} : null;
  if (UI.canvas.classList.contains('full-hd-reference')) applyLayout();
  accuracyNavigation?.sync(page);
  showGreatChecks();
  scheduleAccuracyFit();
  // Saved reviews open with their full results. Live reviews have already shown
  // their phases, so finishing must not count those scores up from zero again.
  if (reveal && page === 0 && !busy && !S.blank && !S.restoredAnalysis && Object.values(S.acc).some(Number.isFinite)) {
    overviewReveal.mount(UI.stats.firstChild, {game: S.positions, key: revealKey, once: revealOnce, enabled: animate, includePhases: !S.progressiveAccuracy});
  }
}

let accuracyFitPending = false;
function scheduleAccuracyFit() {
  if (accuracyFitPending) return;
  accuracyFitPending = true;
  // Resize and result updates also run in background/offscreen review frames,
  // where animation frames may be suspended. Fit before the next paint anyway.
  Promise.resolve().then(() => {
    accuracyFitPending = false;
    const page = UI.stats?.querySelector('.acc-fit-page'), content = page?.querySelector('.acc-fit-content');
    if (!content || !page.clientHeight) return;
    const style = getComputedStyle(page);
    const available = page.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom) - 1;
    if (available <= 0) return;
    // Keep the original design and fit its contents proportionally. Reset before
    // measuring so a larger window restores the full size; never enlarge it.
    content.style.zoom = '1';
    content.classList.remove('acc-dense', 'acc-compact', 'acc-compact-tight');
    page.classList.remove('acc-fit-scroll');
    content.style.removeProperty('--q-row');
    content.style.removeProperty('--acc-dial');
    content.style.removeProperty('--acc-room');
    const phaseOverview = page.classList.contains('acc-page-overview') && content.querySelector('.phase-overview');
    // Keep Default v2's labels between the scores, growing the rows before
    // distributing any remaining space between sections.
    const alwaysCompact = phaseOverview && page.closest('.accuracy-phase-compact');
    if (alwaysCompact) {
      content.classList.add('acc-compact');
      content.style.setProperty('--acc-dial', ACC_DIAL_MAX + 'px');
      if (fitCompactRoom(content, available) && page.scrollHeight <= page.clientHeight) return;
    }
    if (page.scrollHeight <= page.clientHeight) return;
    // Short panels (laptops, scaled displays) first switch to a compact
    // arrangement of the same figures, so they stay readable at full size.
    if (page.classList.contains('acc-page-quality') && fitQualityRows(page, content)
      && page.scrollHeight <= page.clientHeight) return;
    if (phaseOverview) {
      content.classList.add('acc-compact');
      if (fitAccuracyDials(page, content)) return;
      content.classList.add('acc-compact-tight');
      if (alwaysCompact) fitCompactRoom(content, available);
      if (page.scrollHeight <= page.clientHeight) return;
    }
    // Quality's category labels stay legible: past QUALITY_ZOOM_MIN the list
    // scrolls instead, without a visible scroll bar (only the shortest windows).
    const floor = page.classList.contains('acc-page-quality') ? QUALITY_ZOOM_MIN : 0;
    for (let i = 0; i < 3; i++) {
      const scale = Math.max(floor, Math.min(1, available / content.scrollHeight));
      if (!Number.isFinite(scale) || scale <= 0) break;
      content.style.zoom = String(scale);
      if (page.scrollHeight <= page.clientHeight || scale === floor) break;
    }
    page.classList.toggle('acc-fit-scroll', page.scrollHeight > page.clientHeight);
  });
}
// The compact overview's dials take the height its rows leave, from the desktop
// size down to ACC_DIAL_MIN (a dial's height equals its width). Below that the
// rings give way to plain figures (acc-compact-tight).
const ACC_DIAL_MAX = 100, ACC_DIAL_MIN = 54;
function fitAccuracyDials(page, content) {
  const dial = content.querySelector('.acc-dial');
  let size = ACC_DIAL_MAX;
  for (let i = 0; dial && i < 4; i++) {
    content.style.setProperty('--acc-dial', size + 'px');
    const over = page.scrollHeight - page.clientHeight;
    if (over <= 0 || size === ACC_DIAL_MIN) break;
    size = Math.max(ACC_DIAL_MIN, Math.floor(Math.min(size, dial.offsetHeight) - over));
  }
  return page.scrollHeight <= page.clientHeight;
}
// Grow rows and figures into spare height (--acc-room, 0 to 1, read by
// panel-designs.css). Share the rest below the names and between sections.
function fitCompactRoom(content, available) {
  const overview = content.querySelector('.phase-overview');
  // Measure the content's own layout height (not stretched to the panel). It grows
  // almost linearly with the room; text rounding can add a pixel, so check.
  const natural = room => {
    content.style.setProperty('--acc-room', String(Math.max(0, Math.floor(room * 1000) / 1000)));
    return content.offsetHeight;
  };
  content.style.flexGrow = overview.style.flexGrow = '0';
  const low = natural(0), high = natural(1), slope = Math.max(1, high - low);
  let room = low > available ? 0 : Math.min(1, (available - low) / slope);
  for (let i = 0, height = natural(room); i < 4 && room > 0 && height > available; i++) {
    room = Math.max(0, room - (height - available + .5) / slope);
    height = natural(room);
  }
  content.style.flexGrow = overview.style.flexGrow = '';
  if (room > 0) return true;
  content.style.removeProperty('--acc-room');
  return low <= available;
}
// Zooming the whole Quality list made its text unreadable in short panels
// (6–8px at a 1080p screen with 150% scaling). Instead, tighten the rows so they
// share the free height, keeping the text at 12px or larger. Below that minimum
// only a small remainder is zoomed away, down to QUALITY_ZOOM_MIN (10px labels).
// Accuracy pages never show a scroll bar.
const QUALITY_ROW_MIN = 13;
const QUALITY_ZOOM_MIN = .85;
function fitQualityRows(page, content) {
  const rows = content.querySelectorAll('.qbreak-row');
  if (!rows.length) return false;
  let row = Math.max(QUALITY_ROW_MIN, rows[0].offsetHeight || QUALITY_ROW_MIN);
  content.style.setProperty('--q-row', row + 'px');
  content.classList.add('acc-dense');
  for (let i = 0; i < 4; i++) {
    const overflow = page.scrollHeight - page.clientHeight;
    if (overflow <= 0 || row === QUALITY_ROW_MIN) break;
    row = Math.max(QUALITY_ROW_MIN, Math.floor(row - overflow / rows.length));
    content.style.setProperty('--q-row', row + 'px');
  }
  return true;
}

function renderPhaseOverview2(sides, busy) {
  return el('div', {class: 'phase-overview phase-overview-2'},
    el('div', {class: 'phase2-overall'},
      el('span', {class: 'phase-summary-label phase2-label'}, 'Accuracy'),
      ...sides.map(side => busy ? loaderNode('acc-val', 'var(--accent)')
        : el('strong', {class: 'acc-val'}, S.acc[side] == null ? '—' : S.acc[side] >= 100 ? '100' : S.acc[side].toFixed(1)))),
    renderPhaseReport(sides, busy, true),
    el('div', {class: 'phase-rating phase2-rating'},
      el('span', {class: 'acc-elo-label phase2-label'}, 'Estimated rating'),
      ...sides.map(side => ratingValue(side, busy))));
}

// Each score gets a bar: a meter under the number, or the track it sits on.
function renderSidesPhases(design, sides, busy) {
  const report = renderPhaseReport(sides, busy);
  for (const row of report.children) [...row.querySelectorAll('.phase-report-cell')].forEach((cell, i) => {
    const fill = sidesFill(el, row.dataset.pending === 'true' ? null : S.gameStats?.[sides[i]]?.phases[row.dataset.phase]?.accuracy);
    if (design === 'sides-bars') cell.prepend(fill);
    else cell.append(el('span', {class: 'sides-meter', 'aria-hidden': 'true'}, fill));
  });
  return report;
}
function renderPhaseReport(sides, busy, compact = false) {
  return el('div', {class: 'phase-report' + (compact ? ' phase2-report' : ''), 'aria-label': 'Accuracy by game phase'}, ...GAME_PHASES.map((phase, index) => {
    const pending = accuracyPhasePending(phase, busy);
    const name = ['Opening', 'Middlegame', 'Endgame'][index];
    const cells = sides.map(side => {
      const stats = S.gameStats?.[side]?.phases[phase], value = stats?.accuracy;
      const band = pending ? null : phasePerformance(value), label = band ? categoryName(band.category) : pending ? 'Analyzing' : 'Not scored';
      const firstPly = band && stats.firstPly;
      return el(firstPly ? 'button' : 'div', {class: 'phase-report-cell' + (band ? '' : ' unavailable'), 'data-phase-category': band?.category || '',
        ...(firstPly ? {type: 'button', 'aria-description': 'First move', onclick: () => gotoMainline(firstPly)} : {}),
        style: {'--phase-color': band ? QUALITY[band.category].color : 'var(--ink-3)'},
        'aria-label': S.players[side].name + ', ' + name + ': ' + (pending ? 'analyzing' : value == null ? 'not scored' : value.toFixed(1) + ' accuracy, ' + label + ', ' + stats.decisions + ' scored decisions')},
        el('strong', {class: 'phase-report-score'}, pending ? accuracyPendingValue() : value == null ? '—' : value.toFixed(1)));
    });
    return el('div', {class: 'phase-report-row' + (compact ? ' phase2-row' : ''), 'data-phase': phase, 'data-pending': String(pending)},
      el(compact ? 'span' : 'div', {class: 'phase-report-name'}, name),
      ...(compact ? cells : [el('div', {class: 'phase-report-cells'}, ...cells)]));
  }));
}
function renderPhaseOverview(sides, busy, modern = false) {
  const design = panelDesign('accuracy', S.settings), banded = design === 'phases-band';
  return el('div', {class: 'phase-overview'},
    el('div', {class: 'phase-summary'},
      el('span', {class: 'phase-summary-label'}, 'Accuracy'),
      el('div', {class: 'phase-overall-values'}, ...sides.map(side => modern ? accuracyDial(S.acc[side], busy, {
        split: SPLIT_SCORE_DESIGNS.includes(design), banded})
        : busy ? loaderNode('acc-val', 'var(--accent)')
        : el('strong', {class: 'acc-val'}, S.acc[side] == null ? '—' : S.acc[side] >= 100 ? '100' : S.acc[side].toFixed(1))))),
    renderPhaseReport(sides, busy),
    design === 'phases-modern' || banded ? overviewRating(sides, busy) : el('div', {class: 'phase-rating'},
      el('span', {class: 'acc-elo-label'}, 'Estimated rating'),
      el('div', {class: 'phase-rating-values'}, ...sides.map(side => ratingValue(side, busy)))));
}

function overviewRating(sides, busy) {
  const footer = el('div', {class:'phase-rating rating-result', 'aria-live':'polite'});
  updateOverviewRating(footer, sides, busy);
  return footer;
}

function refreshOverviewRating() {
  const footer = UI.stats?.querySelector('.accuracy-panel > :not(.acc-turn-leaf) .phase-rating.rating-result');
  if (!footer || S.analyzing) return false;
  updateOverviewRating(footer, [S.meSide, S.meSide === 'w' ? 'b' : 'w'], false);
  scheduleAccuracyFit();
  return true;
}

function updateOverviewRating(footer, sides, busy) {
  const design = panelDesign('accuracy', S.settings);
  const values = sides.map(side => ratingValue(side, busy, {
    original:design === 'original',
    category:design === 'phases-band' && !busy ? phasePerformance(S.acc[side])?.category : undefined,
  }));
  const fallback = values.filter(node => node.dataset.ratingMethod === 'moves' && !node.classList.contains('rating-status'));
  const caption = !fallback.length ? 'Estimated rating' : fallback.length === 2 ? 'No peer comparison · Showing strength' :
    sides[values.indexOf(fallback[0])] === 'w' ? 'White shows strength · No peers' : 'Black shows strength · No peers';
  if (design === 'sides-rows') {
    footer.replaceChildren(el('div', {class:'phase-rating-values'}, ...sidesOrder(design, values).map(value =>
      el('div', {class:'sides-rating-line'}, el('span', {class:'acc-elo-label'}, fallback.includes(value) ? 'Strength' : 'Estimated rating'), value))));
    return;
  }
  footer.replaceChildren(el('span', {class:'acc-elo-label rating-caption'}, caption),
    el('div', {class:'phase-rating-values'}, ...values));
}

// Strength is a separate view of the same review. Never change the overview's
// scoring mode, accuracy, saved settings or analysis key to display it.
let strengthRequest = null;
function cancelAdvancedStrength() {
  if (!strengthRequest) return;
  strengthRequest = null;
  ratingEstimates.cancelStrength();
}

function refreshAdvancedStrength() {
  const pair = UI.stats?.querySelector('#accuracy-page [data-metric="strength"] .advanced-pair');
  if (!pair || S.analyzing) return;
  pair.replaceChildren(...strengthCells([S.meSide, S.meSide === 'w' ? 'b' : 'w'], false));
}

function strengthCells(sides, busy) {
  const wrap = node => el('div', {class:'advanced-value'}, node);
  if (busy) return sides.map(() => wrap(accuracyPendingValue()));
  const {positions, bests, batchGen:batch} = S;
  if (S.blank || S.analysisError || !S.calibrated || !CALIB || !scoringEvidenceComplete(bests, S.total, CALIB)) {
    return sides.map(() => wrap('—'));
  }
  if (bests[0]?.calibration?.build === 'nnue' && !ratingEvidenceComplete(positions, bests, S.players, 'moves', CALIB)) {
    if (!strengthRequest) {
      const job = strengthRequest = {positions, bests, batch, done:0, total:1};
      Promise.resolve().then(() => collectAdvancedStrength(job));
    }
    const job = strengthRequest;
    if (job.failed) return [el('button', {type:'button', class:'strength-retry', onclick:() => {
      cancelAdvancedStrength();
      refreshAdvancedStrength();
    }}, 'Retry')];
    return [el('div', {class:'strength-progress'},
      el('span', {}, 'Calculating strength with Stockfish 18…'),
      el('progress', {class:'rating-progress', 'aria-label':'Calculating strength', max:job.total, value:job.done}))];
  }
  const review = {...S, settings:{...S.settings, ratingMode:'moves'},
    calibrated:calibratedReview(positions, bests, CALIB, S.players, 'moves')};
  return sides.map(side => {
    const value = ratingValue(side, false, {review});
    value.classList.remove('acc-elo');
    value.classList.add('acc-stat-value');
    return wrap(value);
  });
}

async function collectAdvancedStrength(job) {
  const {positions, bests, batch} = job;
  const current = () => job === strengthRequest && batch === S.batchGen && positions === S.positions &&
    bests === S.bests && !S.analyzing && S.accuracyPage === 2;
  if (!current()) return;
  const plan = ratingSearchPlan(positions, S.players, 'moves', CALIB, 'nnue');
  const colors = ['w','b'].filter(c => plan[c] && S.calibrated[c].ratingMoves.length !== S.calibrated[c].moves.length);
  const evidence = await ratingEstimates.strengthEvidence(S, CALIB, colors, () => new Engine(ENGINE_BUILDS.nnue),
    (done, total) => {
      if (!current()) return;
      Object.assign(job, {done, total});
      updateRatingProgress(done, total);
    });
  if (!current()) return;
  if (!evidence || !ratingEvidenceComplete(positions, evidence, S.players, 'moves', CALIB)) {
    job.failed = true;
  } else {
    strengthRequest = null;
    // Keep any lines added in the background while collecting these scores.
    S.bests = bests.map((root, i) => evidence[i]?.ratingEvidence ? {...root, ratingEvidence:evidence[i].ratingEvidence} : root);
    saveToLibrary();
  }
  refreshAdvancedStrength();
}

function renderOriginalStats() {
  const opSide = S.meSide === "w" ? "b" : "w";
  const meAcc = S.acc[S.meSide], opAcc = S.acc[opSide];
  // Compact list by default; the expander arrow unfolds the whole list (incl. book moves).
  const list = S.originalAccuracyExpanded ? QBREAK_FULL : QBREAK_SUMMARY;

  // In-place counter update during analysis (so the loader animation doesn't restart).
  if (S.analyzing && statsRefs?.design === 'original' && statsRefs.expanded === S.originalAccuracyExpanded) {
    for (const k of list) {
      const r = statsRefs.rows[k]; if (!r) continue;
      const cMe = S.counts[S.meSide][k] || 0, cOp = S.counts[opSide][k] || 0;
      for (const [i, count] of [cMe, cOp].entries()) {
        r[i].textContent = count; r[i].classList.toggle("zero", !count); r[i].disabled = !count;
        r[i].setAttribute('aria-label', S.players[i === 0 ? S.meSide : opSide].name + ': ' + count + ' ' + categoryName(k) + ' moves. Cycle through moves.');
      }
    }
    return;
  }

  const rows = {};
  const qbreak = originalQualityBreakdown([S.meSide, opSide], rows, S.originalAccuracyExpanded, () => {
    S.originalAccuracyExpanded = !S.originalAccuracyExpanded;
    renderStats(); reflowAccuracy(S.originalAccuracyExpanded); applyLayout();
    UI.stats.querySelector('.qbreak-toggle')?.focus({preventScroll: true});
  });

  UI.stats.replaceChildren(el("div", { class: "panel accuracy-panel accuracy-original", "data-design": "original", "aria-label": "Accuracy" },
    el("div", { class: "panel-head acc-head" }, el("h3", {}, "Accuracy")),
    el("div", { class: "panel-body" },
      el("div", { class: "acc-row" },
        el("div", { class: "acc-cell" },
          accuracyPlayerName(S.meSide),
          S.analyzing
            ? loaderNode("acc-val", "var(--accent)")
            : el("span", { class: "acc-val", style: { color: "var(--accent)" }, onmouseenter: (e) => showInfoTip(e.currentTarget, "Accuracy", ACCURACY_INFO), onmouseleave: hideQTip }, meAcc == null ? "—" : meAcc.toFixed(1)),
          el("span", { class: "acc-bar" }, el("i", { style: { width: (S.analyzing ? 0 : (meAcc || 0)) + "%", background: "var(--accent)" } })),
        ),
        el("span", { class: "acc-vs" }, "VS"),
        el("div", { class: "acc-cell right" },
          accuracyPlayerName(opSide),
          S.analyzing
            ? loaderNode("acc-val", "var(--accent)")
            : el("span", { class: "acc-val", style: { color: "var(--ink-2)" }, onmouseenter: (e) => showInfoTip(e.currentTarget, "Accuracy", ACCURACY_INFO), onmouseleave: hideQTip }, opAcc == null ? "—" : opAcc.toFixed(1)),
          el("span", { class: "acc-bar" }, el("i", { style: { width: (S.analyzing ? 0 : (opAcc || 0)) + "%", background: "var(--ink-3)", marginLeft: (100 - (S.analyzing ? 100 : (opAcc || 0))) + "%" } })),
        ),
      ),
      overviewRating([S.meSide, opSide], S.analyzing),
      qbreak,
    ),
  ));
  statsRefs = S.analyzing ? { design: 'original', expanded: S.originalAccuracyExpanded, rows } : null;
  if(UI.canvas.classList.contains("full-hd-reference"))applyLayout();
}

function renderPagedStats() {
  const sides = [S.meSide, S.meSide === "w" ? "b" : "w"];
  const page = S.accuracyPage || 0, busy = S.analyzing && !S.blank;
  // Keep the analysis animation and keyboard focus intact while results arrive.
  if (busy && statsRefs?.design === 'pages' && statsRefs.page === page) {
    if (page === 0) updateAccuracyPhases(sides, busy, 'pages');
    for (const [k, row] of Object.entries(statsRefs.rows)) sides.forEach((side, i) => {
      const count = S.counts[side][k] || 0;
      row[i].textContent = count;
      row[i].disabled = !count;
      row[i].classList.toggle('zero', !count);
      row[i].setAttribute('aria-label', S.players[side].name + ': ' + count + ' ' + categoryName(k) + ' moves. Cycle through moves.');
    });
    if (page === 1) updateQualityDistribution(UI.stats, sides);
    return;
  }
  Object.values(phaseReveals).forEach(reveal => reveal.stop());
  const pair = (className, values) => el('div', {class: className}, ...values);
  const number = value => value == null ? '—' : value.toFixed(1) + '%';
  const pending = value => busy ? '···' : value;
  const comparison = (label, values, note = null, className = '') => el('div', {class: 'acc-comparison ' + className},
    el('div', {class: 'acc-metric-label'}, label), pair('acc-metric-values', values),
    note ? el('p', {class: 'acc-note'}, note) : null);
  const players = pair('acc-players', sides.map(side => el('div', {class: 'acc-player'},
    page === 0 ? null : el('span', {class: 'acc-side ' + side, 'aria-label': side === 'w' ? 'White' : 'Black'}),
    accuracyPlayerName(side))));
  const rows = {};
  let content;
  if (page === 0) {
    content = el('div', {class: 'acc-overview'},
      comparison('Game accuracy', sides.map(side => busy ? loaderNode('acc-val', 'var(--accent)')
        : el('strong', {class: 'acc-val'}, S.acc[side] == null ? '—' : S.acc[side].toFixed(1))), null, 'acc-overall'),
      comparison('Estimated Elo', sides.map(side => ratingValue(side, busy))),
      renderAccuracyPhases(sides, busy, false),
      el('p', {class: 'acc-note'}, S.blank ? 'Load a game to see its accuracy.'
        : busy ? 'Phase scores appear as analysis progresses.' : '— Phase not reached or no scored decisions.'));
  } else if (page === 1) {
    content = renderMoveQuality(sides, rows);
  } else {
    const stats = sides.map(side => S.gameStats?.[side]);
    content = el('div', {class: 'acc-advanced'},
      comparison('Average centipawn loss', stats.map(stat => el('strong', {class: 'acc-stat-value',
        'aria-label': busy ? 'Analyzing' : (stat?.averageCpLoss == null ? 'Unavailable' : stat.averageCpLoss.toFixed(1) + ' centipawns, from ' + stat.cpMoves + ' moves')},
        pending(stat?.averageCpLoss == null ? '—' : stat.averageCpLoss.toFixed(1)))), 'Lower is better · 100 cp = 1 pawn'),
      comparison('Engine top-move match', stats.map(stat => el('strong', {class: 'acc-stat-value'}, pending(number(stat?.topMatch))))),
      comparison('Largest evaluation loss', stats.map((stat, i) => {
        const loss = busy ? null : stat?.largestLoss, position = loss && S.positions[loss.ply];
        return el('button', {type: 'button', class: 'acc-loss', disabled: !loss || loss.loss === 0,
          'aria-label': S.players[sides[i]].name + ': ' + (loss ? loss.loss + ' centipawns lost on ' + position.san + '. Jump to move.' : 'No scored loss'),
          onclick: () => gotoMainline(loss.ply)},
          el('strong', {class: 'acc-stat-value'}, pending(loss ? Math.round(loss.loss) + ' cp' : '—')),
          loss && loss.loss > 0 ? el('span', {}, Math.ceil(loss.ply / 2) + (position.color === 'w' ? '. ' : '… ') + position.san + ' ↗') : null);
      })),
      el('p', {class: 'acc-note acc-evidence'}, busy ? 'Stats appear when analysis finishes.'
        : 'Forced moves excluded. Centipawn stats omit mate scores.'));
  }
  UI.stats.replaceChildren(el('div', {class: 'panel accuracy-panel accuracy-pages accuracy-book', 'data-design': 'pages', 'aria-label': 'Accuracy'},
    el('div', {class: 'panel-head acc-head'}, el('h3', {}, 'Accuracy'), el('span', {class: 'acc-page-count'}, (page + 1) + ' / 3')),
    accuracyPager(),
    el('div', {class: 'panel-body acc-page', id: 'accuracy-page', role: 'tabpanel', tabindex: 0,
      'aria-labelledby': 'accuracy-tab-' + page}, players, content)));
  statsRefs = busy ? {design: 'pages', page, rows} : null;
  if (UI.canvas.classList.contains('full-hd-reference')) applyLayout();
  accuracyNavigation?.sync(page);
}

/* ---------------- Eval graph ---------------- */
function graphPositionText(ply) {
  if (!ply) return 'Starting position';
  return `${Math.ceil(ply / 2)}${ply % 2 ? '.' : '…'} ${S.positions[ply]?.san || ''}`.trim();
}
function updateGraphReadout(refs) {
  if (!refs.chart) return;
  const e = S.evals[S.idx], cp = e == null ? null : scoreToCp(e);
  const rounded = cp == null ? null : Math.abs(cp / 100).toFixed(1);
  const side = cp > 0 ? 'White' : 'Black';
  const label = e == null ? (S.blank ? 'Load a game' : 'Calculating…')
    : e.mate != null ? `${side} mates` : rounded === '0.0' ? 'Equal position' : `${side} ahead`;
  if (refs.readout) {
    refs.readout.textContent = e == null ? '—' : e.mate != null ? 'M' + Math.abs(e.mate) : rounded === '0.0' ? '0.0' : evalText(e);
    refs.readout.dataset.side = cp == null || rounded === '0.0' && e.mate == null ? 'equal' : cp > 0 ? 'white' : 'black';
  }
  const description = e == null ? label : e.mate != null ? `${side} has mate in ${Math.abs(e.mate)}`
    : rounded === '0.0' ? label : `${side} is ahead by ${rounded} pawns`;
  const category = ['timeline2', 'bars', 'bars2', 'bars3', 'bars4'].includes(panelDesign('graph', S.settings)) && S.idx > 0 && e && S.classif[S.idx]
    ? ` ${gradeLabel(S.classif[S.idx], S.moveGrades[S.idx], categoryName(S.classif[S.idx]))}.` : '';
  refs.chart.setAttribute('aria-valuenow', Math.min(S.idx, refs.lastPly));
  refs.chart.setAttribute('aria-valuetext', `${graphPositionText(S.idx)}. ${description}.${category} Positive scores favor White; negative scores favor Black.`);
  refs.chart.setAttribute('aria-disabled', String(!!S.practice || refs.lastPly === 0));
  for (const badge of refs.chart.querySelectorAll('.evaluation-move-badge')) {
    badge.classList.toggle('current', Number(badge.dataset.ply) === S.idx);
  }
}
function renderGraph() {
  const restoreFocus = document.activeElement === UI.graphRefs?.chart;
  const show = S.settings.evalView === "both" || S.settings.evalView === "graph";
  const mod = UI.graph.closest(".mod");
  if (mod) mod.hidden = !show;   // hidden, not just emptied, so the layout closes the gap
  if (!show) { UI.graph.replaceChildren(); UI.graphRefs = null; return; }
  const design = panelDesign('graph', S.settings), modern = design !== 'original', compact = design === 'minimal';
  const bars = ['bars', 'bars2', 'bars3', 'bars4'].includes(design);
  const W = 384, H = 120, mid = H / 2;
  const maxPly = Math.max(1, S.total);
  const toX = (p) => bars ? ((p + .5) / (maxPly + 1)) * W : (p / maxPly) * W;
  const fromFraction = fraction => Math.round(bars ? fraction * (maxPly + 1) - .5 : fraction * maxPly);
  // Workers finish out of order. Draw every returned evaluation, leaving gaps
  // for pending positions instead of letting one slow search hide later results.
  const pts = [], runs = [];
  for (let p = 0; p <= S.total; p++) {
    if (!S.evals[p]) continue;
    const point = {ply: p, cp: scoreToCp(S.evals[p])};
    if (pts.at(-1)?.ply !== p - 1) runs.push([]);
    runs.at(-1).push(point); pts.push(point);
  }
  // A slow earlier search must not lock out later results or the gaps before
  // them. Keep the rest of the game locked until a completed evaluation arrives.
  const lastPly = mainlineNavigationLimit();
  const pathFor = (run, y, closeY) => {
    let points = run.map(p => ({x: toX(p.ply), y: y(p.cp)}));
    if (points.length === 1) {
      // Give an isolated result a visible sliver until its neighbors arrive.
      const {x, y} = points[0], half = Math.min(1, W / maxPly / 2);
      points = [{x: Math.max(0, x - half), y}, {x: Math.min(W, x + half), y}];
    }
    const path = 'M' + points.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' L');
    return closeY == null ? path : path + ` L${points.at(-1).x.toFixed(1)},${closeY} L${points[0].x.toFixed(1)},${closeY} Z`;
  };
  // Move bars fit the analyzed game's range (at least one pawn, at most ten).
  // asinh is nearly linear near equality and compresses large advantages smoothly,
  // keeping small changes legible without flattening everything beyond five pawns.
  // Mate scores reach the edge but do not squeeze the finite evaluations.
  const barLimit = pts.reduce((limit, p) => S.evals[p.ply].mate != null ? limit
    : Math.max(limit, Math.min(1000, Math.abs(p.cp))), 100);
  const toY = (cp) => {
    const fraction = bars ? Math.asinh(Math.max(-barLimit, Math.min(barLimit, cp)) / 100) / Math.asinh(barLimit / 100)
      : Math.max(-500, Math.min(500, cp)) / 500;
    return mid - fraction * (mid - 8);
  };
  // The "color" style flips the y-axis (White advantage pushes the boundary DOWN); the hover marker
  // re-uses whichever mapping the active style draws with, so the dot rides the visible curve.
  const toYc = (cp) => { const c = Math.max(-500, Math.min(500, cp)); return mid + (c / 500) * (mid - 8); };
  const graphKey = JSON.stringify([design,S.total,S.settings.graphStyle || "area",pts,S.classif,S.blank,
    design === 'timeline2' ? S.moveGrades : null, bars ? barLimit : null, lastPly]);
  const markerVisible = modern ? !!S.evals[S.idx] : S.idx > 0 && S.idx < S.total;
  // Stop the v3 guide at the bar's tip, including the minimum-height equal bar.
  const barTip = cp => cp >= 0 ? Math.min(mid - .8, toY(cp)) : Math.max(mid + .8, toY(cp));
  const updateBarGuide = chart => {
    const guide = chart.querySelector('.evaluation-position-guide');
    if (!guide) return;
    const x = toX(Math.min(S.idx, maxPly));
    guide.setAttribute('x1', x); guide.setAttribute('x2', x);
    if (markerVisible) guide.setAttribute('y1', barTip(scoreToCp(S.evals[S.idx])));
    guide.style.display = markerVisible ? '' : 'none';
  };
  const retained = UI.graphRefs;
  if (retained?.key === graphKey && retained.marker.isConnected) {
    const x = toX(Math.min(S.idx,maxPly));
    if (bars) retained.marker.style.left = `${x / W * 100}%`;
    else if (retained.marker.getAttribute("x1") !== String(x)) { retained.marker.setAttribute("x1",x); retained.marker.setAttribute("x2",x); }
    retained.marker.style.display = markerVisible ? "" : "none";
    if (design === 'bars3') updateBarGuide(retained.chart);
    updateGraphReadout(retained);
    return;
  }
  const line = runs.map(run => pathFor(run, toY)).join(' ');
  const fill = runs.map(run => pathFor(run, toY, mid)).join(' ');
  const dots = pts.filter((s) => ["blunder", "mistake", "miss", "brilliant", "great"].includes(S.classif[s.ply]));
  const markerX = toX(Math.min(S.idx, maxPly));
  const midLine = `<line x1="0" y1="${mid}" x2="${W}" y2="${mid}" stroke="var(--line)" stroke-width="1" stroke-dasharray="3 3"/>`;
  const marker = `<line class="eval-position" x1="${markerX}" y1="0" x2="${markerX}" y2="${H}" stroke="var(--accent)" stroke-width="1.5" opacity="0.7" style="display:${markerVisible ? "" : "none"}"/>`;
  const style = S.settings.graphStyle || "area";
  // Classification dots are drawn on every style except the bare "minimal" one.
  const dotsSvg = style === "minimal" ? "" : dots.map((s) =>
    `<circle cx="${toX(s.ply)}" cy="${toY(s.cp)}" r="3.2" fill="${QUALITY[S.classif[s.ply]].color}" stroke="var(--panel)" stroke-width="1.4"/>`).join("");
  let inner;
  if (style === "color") {
    // Black/White: the graph is split into a white field (top) and a black field (bottom) by the
    // eval curve, so a single glance tells you who's ahead — when White is winning the white field
    // swells downward and dominates the chart, and vice-versa. (Uses its own y-mapping where a White
    // advantage pushes the boundary DOWN, matching the familiar eval-graph look.)
    const boundary = runs.map(run => pathFor(run, toYc)).join(' ');
    const whiteArea = runs.map(run => pathFor(run, toYc, 0)).join(' ');
    const blackArea = runs.map(run => pathFor(run, toYc, H)).join(' ');
    // Classification dots ride on the boundary (re-projected with this style's y-mapping).
    const dotsC = dots.map((s) =>
      `<circle cx="${toX(s.ply)}" cy="${toYc(s.cp)}" r="3.2" fill="${QUALITY[S.classif[s.ply]].color}" stroke="var(--panel)" stroke-width="1.4"/>`).join("");
    // The 0.00 "ground" line sits dead-centre, drawn over both fields in a light grey so it reads
    // against the white above and the black below.
    const groundLine = `<line x1="0" y1="${mid}" x2="${W}" y2="${mid}" stroke="#c7c5bc" stroke-width="1.4"/>`;
    inner = (whiteArea ? `<path d="${whiteArea}" fill="#f4f2ea"/>` : '')
      + (blackArea ? `<path d="${blackArea}" fill="#262626"/>` : "")
      + groundLine
      + (boundary ? `<path d="${boundary}" fill="none" stroke="#9a9a9a" stroke-width="1.2" stroke-linejoin="round"/>` : "")
      + dotsC + marker;
  } else if (style === "line") {
    // Just the evaluation curve (no fill) + dots.
    inner = midLine + (line ? `<path d="${line}" fill="none" stroke="var(--accent)" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>` : "") + dotsSvg + marker;
  } else if (style === "minimal") {
    // Thin, quiet curve — no fill, no dots.
    inner = midLine + (line ? `<path d="${line}" fill="none" stroke="color-mix(in oklab, var(--accent) 80%, var(--ink-3))" stroke-width="1.4" stroke-linejoin="round"/>` : "") + marker;
  } else {
    // "area" (default): tinted top half + filled area under the curve + curve + dots.
    inner = `<rect x="0" y="0" width="${W}" height="${mid}" fill="color-mix(in oklab, var(--accent) 8%, transparent)"/>`
      + (fill ? `<path d="${fill}" fill="color-mix(in oklab, var(--accent) 22%, transparent)"/>` : "")
      + midLine
      + (line ? `<path d="${line}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round"/>` : "")
      + dotsSvg + marker;
  }
  // Hover marker: a vertical guide + a dot that rides the curve, both hidden until the mouse enters.
  if (modern) {
    const guides = `<line x1="0" y1="${mid}" x2="${W}" y2="${mid}" class="evaluation-zero"/>`;
    if (compact) {
      // White grows downward as its advantage increases. Leave pending positions empty.
      const whiteArea = runs.map(run => pathFor(run, toYc, 0)).join(' ');
      const blackArea = runs.map(run => pathFor(run, toYc, H)).join(' ');
      inner = pts.length
        ? `<path class="evaluation-field-white" d="${whiteArea}" fill="#fff"/>`
          + `<path class="evaluation-field-black" d="${blackArea}" fill="#000"/>` + marker
        : marker;
    } else if (design === 'timeline' || design === 'timeline2') {
      inner = guides + (fill ? `<path d="${fill}" class="evaluation-area"/>` : '')
        + (line ? `<path d="${line}" class="evaluation-curve" vector-effect="non-scaling-stroke"/>` : '')
        + (design === 'timeline2' ? '' : dotsSvg) + marker;
    } else {
      // Keep every analyzed position: a bar represents its evaluation, not a score change.
      const unit = W / (maxPly + 1), width = Math.max(.25, unit * .72);
      inner = pts.map(p => {
        const y = toY(p.cp), height = Math.max(.8, Math.abs(y - mid));
        const category = design === 'bars4' && p.ply > 0 && QUALITY[S.classif[p.ply]] ? S.classif[p.ply] : null;
        const color = category ? ` data-category="${category}" style="fill:${QUALITY[category].color}"` : '';
        return `<rect class="evaluation-column ${p.cp >= 0 ? 'white' : 'black'}"${color} x="${p.ply * unit + (unit - width) / 2}" y="${p.cp >= 0 ? mid - height : mid}" width="${width}" height="${height}" rx="${Math.min(1.5,width/3)}"/>`;
      }).join('') + guides;
      if (design === 'bars3') inner += `<line class="evaluation-position-guide" y1="${mid}" y2="${H}" vector-effect="non-scaling-stroke"/>`;
    }
  }
  const hoverY = compact || !modern && style === "color" ? toYc : toY;
  const hover = `<g class="eval-hover" style="display:none">${bars ? '' : `<line class="eval-hover-line" x1="0" y1="0" x2="0" y2="${H}" vector-effect="non-scaling-stroke"/>`}<circle class="eval-hover-dot" cx="0" cy="0" r="4.7"/></g>`;
  const svg = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${inner}${hover}</svg>`;
  // Map a pointer event to the nearest plotted ply (0..last ply that has an eval).
  const plyFromEvent = (e) => {
    const badge = e.target.closest?.('.evaluation-move-badge');
    if (badge) return Number(badge.dataset.ply);
    const r = e.currentTarget.getBoundingClientRect();
    if (!r.width || !pts.length) return null;
    const ply = Math.max(0, Math.min(pts.at(-1).ply, fromFraction((e.clientX - r.left) / r.width)));
    return S.evals[ply] ? ply : null;
  };
  // Click anywhere on the graph → jump straight to that move (instant, no stepping through).
  const jumpFromEvent = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    if (!r.width) return;
    const ply = Math.max(0, Math.min(lastPly, fromFraction((e.clientX - r.left) / r.width)));
    gotoMainline(ply);
  };
  // Move the hover marker to the pointed ply and float its eval value above the dot.
  const evalTip = () => { let t = document.querySelector(".eval-tip"); if (!t) { t = el("div", { class: "eval-tip" }); document.body.append(t); } return t; };
  const hideHover = () => {
    const g = UI.graph.querySelector(".eval-hover"); if (g) g.style.display = "none";
    const t = document.querySelector(".eval-tip"); if (t) t.classList.remove("show");
  };
  const hoverMove = (e) => {
    const ply = plyFromEvent(e);
    if (ply == null) { hideHover(); return; }
    const x = toX(ply), y = hoverY(scoreToCp(S.evals[ply]));
    const g = e.currentTarget.querySelector(".eval-hover");
    if (g) {
      const guide = g.querySelector(".eval-hover-line");
      guide?.setAttribute("x1", x);
      guide?.setAttribute("x2", x);
      const dot = g.querySelector(".eval-hover-dot");
      dot.setAttribute("cx", x); dot.setAttribute("cy", y);
      g.style.display = "";
    }
    const r = e.currentTarget.getBoundingClientRect();
    const t = evalTip();
    t.textContent = evalText(S.evals[ply]);
    t.style.left = (r.left + (x / W) * r.width) + "px";
    t.style.top = (r.top + (y / H) * r.height - 10) + "px";
    t.classList.add("show");
  };
  hideHover();
  if (modern) {
    const onkey = e => {
      if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key)) return;
      e.preventDefault(); e.stopPropagation();
      if (S.practice || S.blank) return;
      const target = e.key === 'Home' ? 0 : e.key === 'End' ? lastPly
        : S.idx + (['ArrowLeft','ArrowDown'].includes(e.key) ? -1 : 1);
      gotoMainline(Math.max(0, Math.min(lastPly, target)));
    };
    const chart = el('div', {class: 'evalgraph clickable-graph', html: svg, role: 'slider', tabindex: 0,
      'aria-label': 'Game evaluation. Use arrow keys to explore moves.', 'aria-valuemin': 0, 'aria-valuemax': lastPly,
      onclick: jumpFromEvent, onmousemove: hoverMove, onmouseleave: hideHover, onblur: hideHover, onkeydown: onkey});
    if (bars) {
      chart.append(el('span', {class: 'eval-position evaluation-position-marker', 'aria-hidden': 'true',
        style: {left: `${markerX / W * 100}%`, display: markerVisible ? '' : 'none'}}));
      // Fixed-size HTML circles stay round even when the underlying SVG is stretched.
      for (const p of dots.filter(p => design !== 'bars4' && p.ply > 0 && (design !== 'bars' || S.classif[p.ply] !== 'mistake'))) {
        chart.append(el('span', {class: 'evaluation-move-dot', 'data-ply': p.ply,
          'data-category': S.classif[p.ply], 'aria-hidden': 'true',
          style: {left: `clamp(3.5px, ${toX(p.ply) / W * 100}%, calc(100% - 3.5px))`,
            top: `clamp(3.5px, ${toY(p.cp) / H * 100}%, calc(100% - 3.5px))`,
            background: QUALITY[S.classif[p.ply]].color}}));
      }
      if (design === 'bars3') updateBarGuide(chart);
    }
    if (design === 'timeline2') {
      // HTML overlays keep the shared badges circular when the SVG stretches to fit the panel.
      for (const p of pts.filter(p => p.ply > 0 && NOTEWORTHY.has(S.classif[p.ply]))) {
        chart.append(gradeBadge(S.classif[p.ply], S.moveGrades[p.ply], 'evaluation-move-badge', {
          'data-ply': p.ply,
          style: {left: `clamp(var(--evaluation-badge-radius), ${toX(p.ply) / W * 100}%, calc(100% - var(--evaluation-badge-radius)))`,
            top: `clamp(var(--evaluation-badge-radius), ${toY(p.cp) / H * 100}%, calc(100% - var(--evaluation-badge-radius)))`},
          onclick: e => { e.stopPropagation(); gotoMainline(p.ply); },
        }));
      }
    }
    if (compact) {
      UI.graph.replaceChildren(el('div', {class: 'panel eval-side evaluation-panel evaluation-minimal', 'data-design': design, 'aria-label': 'Evaluation'},
        chart, !pts.length ? el('span', {class: 'evaluation-empty'}, S.blank ? 'Load a game to see its evaluation' : 'Waiting for analysis…') : null));
      UI.graphRefs = {key:graphKey, marker:chart.querySelector('.eval-position'), chart, lastPly};
      updateGraphReadout(UI.graphRefs);
      if (restoreFocus) chart.focus({preventScroll: true});
      return;
    }
    const readout = el('strong', {class: 'evaluation-score', title: 'Positive favors White; negative favors Black. M means mate.'});
    UI.graph.replaceChildren(el('div', {class: 'panel eval-side evaluation-panel evaluation-' + design + (bars && design !== 'bars' ? ' evaluation-bars' : ''), 'data-design': design, 'aria-label': 'Evaluation'},
      readout,
      el('div', {class: 'evaluation-plot'}, chart,
        !pts.length ? el('span', {class: 'evaluation-empty'}, S.blank ? 'Load a game to see its evaluation' : 'Waiting for analysis…') : null)));
    UI.graphRefs = {key:graphKey, marker:chart.querySelector('.eval-position'), readout, chart, lastPly};
    updateGraphReadout(UI.graphRefs);
    if (restoreFocus) chart.focus({preventScroll: true});
    return;
  }
  UI.graph.replaceChildren(el("div", { class: "panel eval-side", 'data-design': design },
    el("div", { class: "panel-head" }, el("h3", {}, "Evaluation")),
    el("div", { class: "panel-body", style: { paddingTop: "8px", paddingBottom: "8px" } },
      el("div", { class: "evalgraph clickable-graph", html: svg, onclick: jumpFromEvent, onmousemove: hoverMove, onmouseleave: hideHover })),
  ));
  UI.graphRefs = {key:graphKey,marker:UI.graph.querySelector(".eval-position")};
}

/* ---------------- Move list ---------------- */
function moveCell(ply) {
  if (ply > S.total || ply < 1) return el("span");
  const pos = S.positions[ply];
  const cls = S.classif[ply];
  const showBadge = cls && (NOTEWORTHY.has(cls) || S.settings.badgeStyle === "dot");
  const glyph = GLYPH[pos.san && /^[KQRBN]/.test(pos.san) ? pos.san[0] : "P"];
  return el("span", { class: "ml-move" + (!S.analysisMode && ply === S.idx ? " current" : ""), "data-ply": ply,
    "data-class": cls || "", onclick: () => gotoMainline(ply) },
    el("span", { class: "pc", style: { color: pos.color === "w" ? "var(--ink)" : "var(--ink-2)" } }, glyph),
    el("span", {}, pos.san),
    showBadge ? qBadge(cls, S.moveGrades[ply]) : null,
  );
}
function qBadge(k, score = null) {
  const cfg = QUALITY[k]; const st = S.settings.badgeStyle;
  if (st === "dot") return el("span", { class: "qb dot", "data-badge-category": k,
    role: "img", "aria-label": categoryName(k), style: { background: cfg.color } });
  if (st === "label") return el("span", { class: "qb label", style: { background: cfg.color } }, categoryName(k));
  // "icon" → the real SVG badge
  return gradeBadge(k, score, "qb icon");
}
// Move the .current highlight to the cell for S.idx and auto-scroll it into view, without
// touching the rest of the list. Used both after a full rebuild and on a plain step.
function highlightCurrentMove(forceScroll = false) {
  const prev = UI.movesBody.querySelector(".ml-move.current");
  const previousPly = prev?.dataset.ply;
  if (prev) prev.classList.remove("current");
  // In analysis mode no mainline cell is "current" (the original render never marked one).
  const cur = S.analysisMode ? null : UI.movesBody.querySelector('.ml-move[data-ply="' + S.idx + '"]');
  if (cur) {
    cur.classList.add("current");
    if (forceScroll || previousPly !== cur.dataset.ply) {
      const cr = cur.getBoundingClientRect(), sr = UI.movesBody.getBoundingClientRect();
      // Rectangles are screen pixels, while scrollTop/clientHeight are unscaled
      // layout pixels. Convert before scrolling the scaled Full HD panel.
      const scale=UI.movesBody.offsetHeight?sr.height/UI.movesBody.offsetHeight:1;
      const top=sr.top+UI.movesBody.clientTop*scale,bottom=top+UI.movesBody.clientHeight*scale;
      const padding=8*scale;
      if(cr.bottom>bottom-padding)UI.movesBody.scrollTop+=(cr.bottom-bottom+padding)/scale;
      else if(cr.top<top+padding)UI.movesBody.scrollTop+=(cr.top-top-padding)/scale;
    }
  }
}
let _movesSig = null;
let _movesClassSig = null;
function updateMovesDesign() {
  const panel = UI.movesBody.closest('.moves-panel'), design = panelDesign('moves', S.settings);
  if (panel.dataset.design === design) return;
  const scroll = UI.movesBody.scrollTop;
  panel.querySelector('.moves-head')?.remove();
  panel.querySelector('.moves-foot')?.remove();
  panel.dataset.design = design;
  if (design === 'original') {
    panel.prepend(el('div', {class: 'panel-head moves-head'}, el('h3', {}, 'Moves')));
    panel.append(el('div', {class: 'moves-foot', 'aria-hidden': 'true'}));
  }
  UI.movesBody.scrollTop = scroll;
  highlightCurrentMove(true);
}
function renderMoves() {
  updateMovesDesign();
  if (S.blank && UI.archive) return;
  const ml = S.settings.mlStyle;
  // Keep move cells mounted while classifications arrive. Replacing the list during analysis
  // drops the hovered element and makes its hover state flicker; only changed badges need updates.
  const sig = ml + "|" + S.settings.badgeStyle + "|" + S.total + "|" + (S.analysisMode ? 1 : 0) + "|" + S.pgn;
  const classSig = JSON.stringify([S.classif, S.moveGrades]);
  if (sig === _movesSig && UI.movesBody.firstChild) {
    if (classSig !== _movesClassSig) {
      for (const cell of UI.movesBody.querySelectorAll(".ml-move[data-ply]")) {
        const cls = S.classif[+cell.dataset.ply];
        if (cell.dataset.class === (cls || "")) {
          const badge = cell.querySelector(".grade-badge");
          if (badge) updateGradeBadge(badge, cls, S.moveGrades[+cell.dataset.ply]);
          continue;
        }
        cell.dataset.class = cls || "";
        const old = cell.querySelector(".qb");
        if (old) old.remove();
        if (cls && (NOTEWORTHY.has(cls) || S.settings.badgeStyle === "dot")) cell.append(qBadge(cls, S.moveGrades[+cell.dataset.ply]));
      }
      _movesClassSig = classSig;
    }
    highlightCurrentMove(); return;
  }
  _movesSig = sig;
  _movesClassSig = classSig;
  const rows = [];
  for (let ply = 1; ply <= S.total; ply++) {
    const number = Number(S.positions[ply - 1].fen.split(" ")[5]);
    if (!rows.length || rows[rows.length - 1].number !== number) rows.push({number, w:0, b:0});
    rows[rows.length - 1][S.positions[ply].color] = ply;
  }
  let list;
  if (ml === "compact") {
    list = el("div", { class: "movelist ml-compact ml-scroll" });
    for (const row of rows) list.append(el("span", { class: "ml-num" }, row.number + (row.w ? "." : "...")), moveCell(row.w), moveCell(row.b));
  } else {
    list = el("div", { class: "movelist " + (ml === "cards" ? "ml-cards" : "ml-rows") + " ml-scroll" });
    for (const row of rows) list.append(el("div", { class: "ml-pair" }, el("span", { class: "ml-num" }, row.number), moveCell(row.w), moveCell(row.b)));
  }
  UI.movesBody.style.padding = ml === "rows" ? "0" : "var(--pad)";
  UI.movesBody.replaceChildren(list);
  // auto-scroll to the current move
  highlightCurrentMove(true);
}

function revealLoadedMoves() {
  if (S.settings.uiAnim === false || document.hidden || sectionRailPending || learningWorkspace || profileOwnsBoard()
      || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  // Rows land in a quick cascade. Compact notation gets the same rhythm per move.
  // Bound the stagger so even a long game is fully revealed in under half a second.
  const rows = UI.movesBody.querySelectorAll(".ml-pair");
  const entries = rows.length ? rows : UI.movesBody.querySelectorAll(".ml-move");
  for (const [index, node] of entries.entries()) {
    node.animate?.([
      {opacity: 0, transform: "perspective(500px) translateY(8px) rotateX(-12deg)", transformOrigin: "center top"},
      {opacity: 1, transform: "none", transformOrigin: "center top"},
    ], {duration: 180, delay: Math.min(index * 16, 240), easing: "cubic-bezier(.16,1,.3,1)", fill: "backwards"});
  }
}

/* ---------------- Engine lines ---------------- */
function enginePanelLineLimit() {
  return ENGINE_MAX_LINES;
}
function enginePanelLineCount() {
  return normalizeEngineLineCount(S.settings.engineLines);
}
// Focus and Minimal share variation controls; Minimal moves playback into the header.
function focusedEnginePanel(content, {locked = false, playable = false} = {}) {
  const name = activeEngineName();
  const minimal = panelDesign('engine', S.settings) === 'minimal';
  const count = enginePanelLineCount();
  const lineControl = (delta, label) => el('button', {
    type: 'button', class: delta > 0 ? 'engine-minimal-add' : 'engine-minimal-remove',
    disabled: locked || (delta > 0 ? !playable : S.blank),
    'aria-label': delta > 0 ? 'Add another engine line' : 'Remove the last engine line',
    onclick: async e => {
      e.currentTarget.disabled = true;
      // The panel's +/− and the Engine settings share one line count.
      await setEngineSetting('classifyLines', Math.max(1, Math.min(enginePanelLineLimit(), enginePanelLineCount() + delta)));
      const target = UI.engine.querySelector(delta > 0 ? '.engine-minimal-add' : '.engine-minimal-remove')
        || UI.engine.querySelector('.engine-minimal-controls button');
      target?.focus({preventScroll: true});
    },
  }, label);
  const play = el('button', {type: 'button', class: 'engine-focus-play' + (S.bestWalking ? ' on' : ''),
    disabled: locked || !playable && !S.bestWalking,
    'aria-label': S.bestWalking ? 'Stop playing best moves' : 'Play best moves from this position',
    onclick: () => { if (S.bestWalking) { stopBestWalk(); renderControls(); renderEngineCurrent(); } else playBestMoves(); },
  }, minimal ? (S.bestWalking ? '■' : '▶') : S.bestWalking ? '■ Stop' : '▶ Play best moves from here');
  const panel = el('div', {class: 'panel engine-focus' + (minimal ? ' engine-minimal' : ''), 'data-design': minimal ? 'minimal' : 'focus', 'aria-label': 'Engine'},
    el('div', {class: 'panel-head engine-focus-head'}, el('h3', {}, 'Engine'),
      el('span', {class: 'count', title: locked ? 'Engine lines are hidden during practice' : name + ' · target search depth ' + reviewDepth()},
        locked ? 'Practice' : minimal ? 'Depth ' + reviewDepth() : name + ' · depth ' + reviewDepth()),
      minimal ? play : null),
    el('div', {class: 'panel-body engine-body'}, content,
      minimal ? el('div', {class: 'engine-minimal-controls'},
        count > 1 ? lineControl(-1, '− Remove line') : null,
        count < enginePanelLineLimit() ? lineControl(1, '+ Add line') : null) : null),
    minimal ? null : el('div', {class: 'engine-focus-foot'}, play));
  UI.engine.replaceChildren(panel);
  fitEnginePanel();
}
// While solving a practice position, the engine lines would give the answer away → hide them.
function renderEnginePractice() {
  if (panelDesign('engine', S.settings) !== 'original') {
    focusedEnginePanel(el('div', {class: 'engine-empty', role: 'status'}, 'Engine lines are hidden until you solve it.'), {locked: true});
    return;
  }
  UI.engine.replaceChildren(el("div", { class: "panel" },
    el("div", { class: "panel-head" }, el("h3", {}, "Engine"), el("span", { class: "count" }, "Practice")),
    el("div", { class: "panel-body engine-body" },
      el("div", { class: "engine-empty", role:"status" }, "Engine lines are hidden until you solve it.")),
  ));
  fitEnginePanel();
}
// Choose the source of the engine lines for the shown position and draw the panel.
function renderEngineCurrent() {
  if(S.blank){
    if (panelDesign('engine', S.settings) !== 'original') {
      focusedEnginePanel(el('div', {class: 'engine-empty'}, 'Load a game to explore the best moves.'));
      return;
    }
    UI.engine.replaceChildren(el("div",{class:"panel"},
      el("div",{class:"panel-head"},el("h3",{},"Engine")),
      el("div",{class:"panel-body engine-body"},el("div",{class:"engine-empty"},"No game loaded."))));
    fitEnginePanel();
    return;
  }
  // Hide the engine lines for the whole practice flow, not just the solve: while rolling/skipping to
  // the next mistake (or replaying the demo) the lines would briefly flash the answer for the upcoming
  // position. They only reappear once practice is fully finished/exited.
  if (S.practice && (S.practice.solving || S.practice.rolling || S.practice.demoing)) { renderEnginePractice(); return; }
  if (S.analysisMode && S.variation) {
    reuseVariationAnalysis(S.variation, S.variation.idx);
    const pos = activePos(), b = pos.best;
    renderEngine(b ? b.lines : null, !!b && variationNeedsLines(pos));
  } else {
    const b = S.bests[S.idx];
    let lines = b ? b.lines : null;
    if (S._panelNeedsLive && !terminalScore(S.positions[S.idx].fen)) lines = null;
    // The scoring batch stores its own evidence; prefer the richer candidates from panel searches.
    const panel = cachedPanelLines();
    const want = enginePanelLineCount();
    const panelReady = panel?.count >= want;
    if (panel && (!lines || panel.lines.length > lines.length)) lines = panel.lines;
    // Keep this position's known candidates visible while a newly requested rank is pending.
    const padFromCache = want > 1 && !panelReady && !!lines && lines.length < want;
    renderEngine(lines, padFromCache);
    requestPanelLines();
  }
}
// Panel evidence is separate from calibrated scoring. Keep the richest result for each
// position/settings/history, including when the displayed candidate count changes.
const panelLineCache = new Map();
function engineContextKey(fen, history) {
  return JSON.stringify([fen, history,
    S.settings.enginePath, S.engineFallbackBuild || S.activeEngineBuild || S.settings.enginePath,
    reviewDepth(), S.settings.engineHash, S.settings.engineSkill]);
}
function panelContextKey(i = S.idx) {
  return engineContextKey(S.positions[i]?.fen, searchHistory(S.positions, i));
}
function cachedPanelLines(i = S.idx) {
  if (!panelLineCache.size) return null;
  const key = panelContextKey(i), entry = panelLineCache.get(key);
  if (entry) { panelLineCache.delete(key); panelLineCache.set(key, entry); }
  return entry;
}
function rememberPanelLines(i, key, count, lines, fen = S.positions[i]?.fen) {
  const entry = {idx: i, fen, count, lines};
  if ((panelLineCache.get(key)?.count || 0) > count) return panelLineCache.get(key);
  if (key.length <= 16384) {
    panelLineCache.set(key, entry);
    // Retain an entire game's precalculated positions, with a small minimum for navigation.
    if (panelLineCache.size > Math.max(16, S.positions.length)) panelLineCache.delete(panelLineCache.keys().next().value);
  }
  return entry;
}
let panelWarmJob = null;
let backgroundActivityBound = false, backgroundInteractionAt = 0;
function pauseBackgroundAnalysis() {
  backgroundInteractionAt = Date.now();
  const job = panelWarmJob;
  if (job?.pending && !(job.priority && job.idx === S.idx && !document.hidden)) {
    job.interrupted = true;
    job.engine?.cancelPending(); job.engine?.stop();
  }
}
function bindBackgroundAnalysisActivity() {
  if (backgroundActivityBound) return;
  backgroundActivityBound = true;
  for (const type of ['pointerdown', 'keydown', 'wheel']) document.addEventListener(type, pauseBackgroundAnalysis, {capture: true, passive: true});
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseBackgroundAnalysis(); });
}
function waitForBackgroundAnalysis(job, delay) {
  return new Promise(resolve => {
    job.resume = resolve;
    job.timer = setTimeout(() => { job.resume = null; resolve(!job.cancelled); }, delay);
  });
}
function backgroundAnalysisBusy() {
  return document.hidden || learningWorkspace?.embedded || profileOwnsBoard() || S.analysisMode || !!S.practice || S.bestWalking || S.lineWalking
    || !!S._panelRequest || !!S.liveEngine?.current || !!S.helperEngine?.current
    || Date.now() - backgroundInteractionAt < 500;
}
function validCandidateLines(i, count, result) {
  const top = Array.isArray(result?.lines) && result.lines[0];
  if (typeof top?.pv !== 'string' || !Number.isInteger(top.depth) || top.depth < reviewDepth()
    || result.bestmove !== (top.pv || '').split(' ')[0]) return false;
  const legal = new Set(new Chess(S.positions[i].fen).moves({verbose: true}).map(move => move.lan));
  const lines = result.lines.slice(0, Math.min(count, legal.size));
  if (lines.length < Math.min(count, legal.size) || lines.some((line, rank) => typeof line?.pv !== 'string' || line.multipv !== rank + 1
    || line.depth !== top.depth || line.bound !== 'exact' || !legal.has((line.pv || '').split(' ')[0])
    || (line.score?.mate != null ? !Number.isInteger(line.score.mate) || line.score.mate === 0 : !Number.isFinite(line.score?.cp)))
    || new Set(lines.map(line => line.pv.split(' ')[0])).size !== lines.length) return false;
  return lines;
}
function rememberAnnotationSearch(i, key, count, result, refresh = true) {
  const root = S.bests[i];
  if ((S.settings.classifyLines <= 1 && !S.brilliantChecks.includes(i)) || !root || i > S.total || (refresh && i === S.total && !progressiveReview())
    || key !== panelContextKey(i) || count < 2) return false;
  // At reduced skill the UCI bestmove can be a deliberately weaker choice
  // outside MultiPV. Rank alternatives by the exact first PV, retaining the
  // skill choice separately. Never change the primary scoring observation.
  const pv = result?.lines?.[0]?.pv;
  const first = typeof pv === 'string' && pv.split(' ')[0];
  if (S.settings.engineSkill < 20 && first && first !== result.bestmove) {
    const legal = new Chess(S.positions[i].fen).moves({verbose:true});
    if (!legal.some(move => move.lan === result.bestmove)) return false;
    result = {...result, skillMove:result.bestmove, bestmove:first};
  }
  const lines = validCandidateLines(i, count, result);
  if (!lines) return false;
  root.annotationSearch = {key, count, result: {...result, lines}};
  if (refresh && i < S.total) {
    // Exploring an ordinary variation should not rewrite or reorder the library.
    // Keep it in memory and include it with the next review checkpoint.
    const checkpoint = progressiveReview() && S.greatChecks.includes(i);
    const saved = refreshAnnotations(i);
    if (checkpoint && !saved) saveToLibrary();
  }
  return true;
}
function refreshAnnotations(i) {
  const criticalBefore = JSON.stringify(['w', 'b'].map(side => S.gameStats?.[side]?.critical));
  if (S.greatChecks?.includes(i) || S.offerChecks.includes(i) || S.brilliantChecks.includes(i)
    || ['best', 'excellent', 'great', 'brilliant'].includes(S.classif[i + 1])) {
    const before = JSON.stringify({classif: S.classif, grades: S.moveGrades});
    computeDerived();
    showPendingOffers();
    showGreatChecks();
    if (before !== JSON.stringify({classif: S.classif, grades: S.moveGrades})) {
      if (S.analysisMode) classifyVariationMoves();
      paintBoard(); renderBestArrow(); renderReview(); renderStats(); renderGraph(); renderMoves();
      saveToLibrary();
      return true;
    }
  } else refreshGameStatistics();
  // The Advanced page's only-move figure waits for every decision's second line.
  if (criticalBefore !== JSON.stringify(['w', 'b'].map(side => S.gameStats?.[side]?.critical))) renderStats();
}
// Run cold SF19 pairs first. They can add decisive roots to the two-line
// queue below. Keep the worker private and yield to navigation between pairs.
async function checkOffers(job, positions) {
  if (!S.offerChecks.length) return;
  const interrupted = () => job.cancelled || job.interrupted || S.positions !== positions || S.analyzing;
  for (const i of [...S.offerChecks]) {
    const root = S.bests[i], key = offerSearchKey(S, i + 1), p = positions[i + 1];
    do {
      job.interrupted = false;
      while (backgroundAnalysisBusy()) if (!await waitForBackgroundAnalysis(job, 500)) return;
      if (interrupted()) return;
      if (!job.engine) job.engine = await createEngine({Threads:1, Hash:32, 'Skill Level':20,
        UCI_ShowWDL:true, UCI_LimitStrength:false}, 'sf19lite');
      if (interrupted() || job.engine.buildKey !== 'sf19lite') return;
      if (backgroundAnalysisBusy()) { job.interrupted = true; continue; }
      const started = Date.now();
      job.pending = verifySf19Offer(job.engine, {fen:positions[i].fen, history:searchHistory(positions, i),
        played:p.from + p.to + (p.promotion || ''), interrupted});
      const result = await job.pending.catch(() => null);
      job.pending = null;
      if (job.cancelled || S.positions !== positions || S.analyzing || S.bests[i] !== root) return;
      if (!job.interrupted && result) {
        const search = {...result, key};
        if (validOfferSearch(search, S, i + 1)) {
          root.offerSearch = search;
          job.dirty = true;
          refreshAnnotations(i);
        }
      }
      if (!await waitForBackgroundAnalysis(job, Math.max(250, (Date.now() - started) * 3))) return;
    } while (job.interrupted);
  }
  if (!job.cancelled) await job.engine.setOptions({Hash:16, 'Skill Level':S.settings.engineSkill, UCI_ShowWDL:false});
}
// Great candidates run first on one private worker. Foreground navigation
// owns the visible position. Only an explicit Advanced request fills the rest.
async function runPriorityChecks(job, positions) {
  const active = () => !job.cancelled && S.positions === positions && !S.analyzing
    && progressiveReview() && job.generation === S.batchGen;
  async function search(i, fill) {
    const key = panelContextKey(i);
    while (active() && (!fill || job.fill)) {
      const extra = S.bests[i]?.annotationSearch;
      if (extra?.key === key && extra.count >= 2) return;
      if (backgroundAnalysisBusy()) {
        if (!await waitForBackgroundAnalysis(job, 250)) return;
        continue;
      }
      if (!job.engine) {
        job.engine = await createEngine({Threads:1, Hash:16, 'Skill Level':S.settings.engineSkill, UCI_ShowWDL:false}, 'sf19lite');
        if (job.engine.buildKey !== 'sf19lite') throw Error('Review engine changed');
        continue;
      }
      if (panelContextKey(i) !== key) return;
      job.idx = i;
      job.interrupted = false;
      job.pending = job.engine.analyse(positions[i].fen, reviewDepth(), 2, searchHistory(positions, i), null, {cold:true});
      let result;
      try { result = await job.pending; }
      catch (error) { if (!job.interrupted) throw error; }
      finally { job.idx = null; job.pending = null; }
      if (!active() || panelContextKey(i) !== key) return;
      if (job.interrupted) continue;
      if (!rememberAnnotationSearch(i, key, 2, result, false)) throw Error('Incomplete review lines');
      rememberPanelLines(i, key, 2, result.lines);
      // A category change already checkpoints all previous results.
      const saved = !fill && refreshAnnotations(i);
      job.dirty = !saved;
      if (S.idx === i && !S.analysisMode) renderEngineCurrent();
      return;
    }
  }
  for (const i of [...S.greatChecks]) {
    if (!active()) return;
    await search(i, false);
  }
  if (!active()) return;
  if (S.offerChecks.length) {
    // Offer verification has a separate hash size and search protocol.
    job.engine?.terminate(); job.engine = null;
    await checkOffers(job, positions);
  }
  if (!active()) return;
  for (const i of [...S.brilliantChecks]) {
    if (!active()) return;
    await search(i, false);
  }
  if (!active() || !job.fill) return;
  for (const i of job.fill.indices) {
    if (!active()) return;
    await search(i, true);
    if (!active()) return;
    job.fill.done++;
    updateFullReviewControl();
  }
}
function stopPanelPrecalculation() {
  if (!panelWarmJob) return;
  panelWarmJob.cancelled = true;
  clearTimeout(panelWarmJob.timer);
  panelWarmJob.resume?.(false);
  panelWarmJob.engine?.terminate();
  panelWarmJob = null;
  showPendingOffers();
  showGreatChecks();
}
function schedulePanelPrecalculation(fill = null) {
  const panelCount = Math.max(enginePanelLineCount(), S.settings.classifyLines || 1);
  const priority = progressiveReview();
  const targeted = panelCount === 1 && !S._panelNeedsLive;
  if (S.blank || S.analyzing || S.analysisError || (targeted && !S.brilliantChecks.length && !S.offerChecks.length)) return;
  const context = JSON.stringify([S.batchGen, S.pgn, panelContextKey(0), panelCount, S.settings.classifyLines]);
  if (priority && !fill && !S.greatChecks.length && !S.offerChecks.length && !S.brilliantChecks.length) return;
  const retry = fill || panelWarmJob?.finished && !priority && (S.offerChecks.length || S.brilliantChecks.length);
  if (panelWarmJob?.context === context && !retry) return;
  stopPanelPrecalculation();
  const job = {context, priority, fill, generation:S.batchGen, cancelled: false, engine: null, idx: null, pending: null, interrupted: false, dirty: false};
  panelWarmJob = job;
  showPendingOffers();
  showGreatChecks();
  const positions = S.positions;
  // Let the foreground request claim the visible position first. Statistics never await this job.
  job.timer = setTimeout(() => { job.promise = (async () => {
    try {
      if (priority) {
        await runPriorityChecks(job, positions);
        return;
      }
      if (!await waitForBackgroundAnalysis(job, 500)) return;
      await checkOffers(job, positions);
      if (job.cancelled || S.positions !== positions || S.analyzing) return;
      // Prioritize rare decisive offers. A one-line review normally visits only
      // those roots, without filling the panel cache or enabling Great.
      const order = new Set(S.brilliantChecks);
      if (!targeted) {
        order.add(S.idx);
        positions.forEach((_, i) => order.add(i));
      }
      const indices = [...order];
      for (let cursor = 0; cursor < indices.length; cursor++) {
        const i = indices[cursor];
        if (job.cancelled || S.positions !== positions || S.analyzing) return;
        if (!S.bests[i]?.lines || terminalScore(positions[i].fen)) continue;
        const verify = S.brilliantChecks.includes(i);
        if (targeted && !verify) continue;
        const count = verify ? Math.max(2, panelCount) : panelCount;
        const key = panelContextKey(i);
        if (S._panelRequest?.key === key && S._panelRequest.count >= count) await S._panelRequest.promise;
        if (job.cancelled) return;
        const cached = cachedPanelLines(i);
        if (!verify && (cached?.count >= count || !S._panelNeedsLive && S.bests[i].lines.length >= count)) continue;
        const extra = S.bests[i].annotationSearch;
        if (extra?.key === key && extra.count >= count) {
          rememberPanelLines(i, key, count, extra.result.lines); continue;
        }
        while (backgroundAnalysisBusy()) { if (!await waitForBackgroundAnalysis(job, 500)) return; }
        // One worker regardless of the foreground pool size; cap hash and leave
        // three times the search duration idle (at most 25% of one core on average).
        if (!job.engine) job.engine = await createEngine({Threads: 1, Hash: 16, 'Skill Level': S.settings.engineSkill});
        if (job.cancelled) { job.engine.terminate(); return; }
        while (backgroundAnalysisBusy()) { if (!await waitForBackgroundAnalysis(job, 500)) return; }
        job.idx = i;
        job.interrupted = false;
        const started = Date.now();
        job.pending = job.engine.analyse(positions[i].fen, reviewDepth(), count, searchHistory(positions, i));
        const result = await job.pending;
        if (job.cancelled || S.positions !== positions || panelContextKey(i) !== key) return;
        job.idx = null; job.pending = null;
        if (job.interrupted) {
          // Resume this position after interaction settles. An interrupted search
          // cannot certify a category or leave a partial result in the cache.
          if (!await waitForBackgroundAnalysis(job, 500)) return;
          cursor--; continue;
        }
        job.dirty = rememberAnnotationSearch(i, key, count, result) || job.dirty;
        if (!targeted) {
          const entry = rememberPanelLines(i, key, panelCount, result.lines.slice(0, panelCount));
          if (!S.analysisMode && S.idx === i) {
            S._panelCache = entry;
            renderEngineCurrent();
          }
        }
        if (!await waitForBackgroundAnalysis(job, Math.max(250, (Date.now() - started) * 3))) return;
      }
    } catch { /* Foreground navigation can retry an interrupted or failed background search. */ }
    finally {
      job.engine?.terminate(); job.engine = null; job.idx = null; job.pending = null;
      job.finished = true;
      if (panelWarmJob === job) {
        showPendingOffers();
        showGreatChecks();
        if (job.fill) {
          refreshGameStatistics();
          renderStats();
        }
      }
      if (job.dirty && !job.cancelled && S.positions === positions) saveToLibrary();
    }
  })(); }, 0);
}
async function requestPanelLines() {
  if (S.analyzing || S.analysisMode) return;          // not during the batch, not in variation mode
  schedulePanelPrecalculation();
  const want = enginePanelLineCount();
  if (!want || want <= 1 && !S._panelNeedsLive) {
    if (S._panelRequest) { S.panelToken++; S._panelRequest = null; S.liveEngine?.cancelPending(); S.liveEngine?.stop(); }
    return;
  }
  const key = panelContextKey();
  if (S._panelRequest && (S._panelRequest.key !== key || S._panelRequest.count !== want)) {
    S.panelToken++; S._panelRequest = null;
    S.liveEngine?.cancelPending(); S.liveEngine?.stop();
  }
  const i = S.idx;
  const stored = S.bests[i];
  if (!stored || !stored.lines) return;               // position not analysed yet
  if (stored.lines.length >= want && !S._panelNeedsLive) return;
  if (cachedPanelLines()?.count >= want) return; // includes forced positions with fewer legal moves
  if (S._panelRequest?.key === key) return S._panelRequest.promise;
  if (panelWarmJob?.idx === i && panelWarmJob.pending && !panelWarmJob.interrupted) {
    return panelWarmJob.pending.catch(() => null);
  }
  const fen = S.positions[i].fen;
  if (terminalScore(fen)) return;
  const token = ++S.panelToken;
  const entry = {key, count: want, promise: null};
  S._panelRequest = entry;
  entry.promise = (async () => { try {
    // Publish ownership before engine startup can re-render the panel.
    await Promise.resolve();
    pauseBackgroundAnalysis();
    const eng = await ensureLiveEngine();
    if (token !== S.panelToken || S.analysisMode || panelContextKey() !== key) return;
    eng.cancelPending(); eng.stop();
    const priority = progressiveReview();
    const res = await eng.analyse(fen, reviewDepth(), want, searchHistory(S.positions, i), null, {cold:priority});
    if (token !== S.panelToken || S.idx !== i || S.analysisMode || panelContextKey() !== key) return;
    const strict = priority && want === 2;
    if (strict && !rememberAnnotationSearch(i, key, want, res)) return;
    S._panelCache = rememberPanelLines(i, key, want, res.lines);
    if (!strict) rememberAnnotationSearch(i, key, want, res);
    // Clear before rendering so a failed/uncacheable result cannot leave stale ownership.
    if (S._panelRequest === entry) S._panelRequest = null;
    renderEngine(res.lines);
  } catch { /* A later explicit request can retry a failed panel search. */ }
  finally { if (S._panelRequest === entry) S._panelRequest = null; } })();
  return entry.promise;
}
const ENGINE_NAME = { nnue: "Stockfish 18 NNUE", sf19lite: "Stockfish 19 Lite" };
// Unscaled height reserved for each candidate row: Minimal's and Original's fixed
// rows, and Focus's tallest (two-line) variation, so a wrapping line never resizes it.
const ENGINE_ROW_HEIGHT = {minimal: 22, focus: 50, original: 46};
const ENGINE_FIT_MS = 280;
// What the rendered Engine panel needs (unscaled CSS px) for the selected line count.
// Rows are reserved by count, not by what the search has returned so far, so pending,
// final or forced positions never resize the panel between moves. Only a longer
// message (practice, an engine error) can ask for more. 0 when nothing is laid out.
function engineContentHeight() {
  const panel = UI.engine?.firstElementChild, body = panel?.querySelector(':scope > .engine-body');
  if (!body || !panel.offsetHeight) return 0;
  const sum = (style, ...props) => props.reduce((total, prop) => total + (parseFloat(style[prop]) || 0), 0);
  const outer = node => node.offsetHeight + sum(getComputedStyle(node), 'marginTop', 'marginBottom');
  const rows = enginePanelLineCount() * (ENGINE_ROW_HEIGHT[panelDesign('engine', S.settings)] ?? ENGINE_ROW_HEIGHT.original);
  const bodyStyle = getComputedStyle(body), items = [...body.children];
  let height = sum(getComputedStyle(panel), 'borderTopWidth', 'borderBottomWidth', 'paddingTop', 'paddingBottom')
    + sum(bodyStyle, 'borderTopWidth', 'borderBottomWidth', 'paddingTop', 'paddingBottom')
    + (parseFloat(bodyStyle.rowGap) || 0) * Math.max(0, items.length - 1);
  for (const child of panel.children) if (child !== body) height += outer(child);
  items.forEach((child, i) => { height += i ? outer(child) : Math.max(rows, outer(child)); });
  return Math.ceil(height);
}
// Glide Accuracy's bottom edge and Engine's top edge together while the content
// fit changes. Accuracy refits its contents every frame so nothing clips mid-way.
function startEngineFitMotion() {
  if (S.settings.uiAnim === false || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    || document.body.hasAttribute('data-starting')) return;
  const canvas = UI.canvas, end = performance.now() + ENGINE_FIT_MS;
  canvas.classList.add('engine-fit-motion');
  clearTimeout(S._engineFitMotionT); cancelAnimationFrame(S._engineFitFrame);
  const follow = () => { scheduleAccuracyFit(); if (performance.now() < end) S._engineFitFrame = requestAnimationFrame(follow); };
  S._engineFitFrame = requestAnimationFrame(follow);
  S._engineFitMotionT = setTimeout(() => { canvas.classList.remove('engine-fit-motion'); scheduleAccuracyFit(); }, ENGINE_FIT_MS + 40);
}
// Modern gives Engine's unused height to Accuracy (fitEngineToContent). Re-fit when
// the rendered content needs a different height. Changes the user causes (adding or
// removing a line, practice, another Engine design) animate; window resizes, layout
// passes and the first measurement after startup or a setup switch apply at once.
function syncEngineFit(animate) {
  if (S._engineFitting) return;
  if (S.settings.engineAutoHeight !== true || !isResponsiveModern() || !UI.canvas?.classList.contains('full-hd-reference')) {
    S._engineFit = 0; S._engineFitKey = null;
    clearTimeout(S._engineFitMotionT); cancelAnimationFrame(S._engineFitFrame);
    UI.canvas?.classList.remove('engine-fit-motion');
    return;
  }
  // Live analysis re-renders Engine many times a second with the same shape;
  // measure only when something that can change its height did.
  const mod = UI.engine.closest('.mod'), body = UI.engine.querySelector('.engine-body');
  const lead = body?.firstElementChild;
  const key = JSON.stringify([panelDesign('engine', S.settings), enginePanelLineCount(), mod.style.width,
    mod.querySelector('.mod-inner')?.style.width, document.fonts?.status, UI.engine.querySelector('.panel-head')?.textContent,
    lead?.className, lead?.classList.contains('engine-candidates') ? '' : lead?.textContent, body?.childElementCount]);
  if (key === S._engineFitKey && S._engineFit) return;
  const height = engineContentHeight();
  S._engineFitKey = height ? key : null;
  if (!height || Math.abs(height - (S._engineFit || 0)) < 1) return;
  if (animate && S._engineFit) startEngineFitMotion();
  S._engineFit = height;
  S._engineFitting = true;
  try { applyLayout(); } finally { S._engineFitting = false; }
}
// Keep Engine in its allotted panel. Candidate lines scroll instead of pushing
// playback or learning controls outside the viewport when more lines are shown.
function fitEnginePanel({animate = true} = {}) {
  const mod=UI.engine?.closest('.mod');if(!mod)return;
  mod.classList.toggle('engine-auto-height', S.settings.engineAutoHeight === true);
  syncEngineFit(animate);
  if(!isCustomLayout()||isResponsiveModern()){mod.style.minHeight="";return;}
  const engine=S.layout.engine;
  // Nothing to size before the first render; that render fits the panel.
  if(!engine||!UI.engine.firstElementChild){mod.style.minHeight="";return;}
  if(S.settings.engineAutoHeight !== true){
    const height=(panelDesign('engine', S.settings) === 'minimal' ? 128 : 120)*panelScale(engine);
    mod.style.minHeight=height+'px';engine.h=Math.max(engine.h,height);
    applyPanelBox(mod,engine);growCanvas();return;
  }
  // Room for every line, or less when fewer are shown: an arrangement frozen from
  // Modern's fitted boxes keeps its geometry instead of jumping on the first edit.
  const scale=panelScale(engine),need=engineContentHeight();
  const height=Math.min(panelDesign('engine', S.settings) === 'minimal' ? 128 : 120,need||Infinity)*scale;
  mod.style.minHeight=height+'px';
  const grow=height-engine.h,acc=S.layout.accuracy;
  if(grow>.5){
    // Directly under Accuracy, take the extra height from it, keeping the gap and
    // Engine's bottom edge, rather than pushing Engine over the panel below.
    const gap=acc?engine.y-(acc.y+acc.h):Infinity;
    const stacked=acc&&acc.x<engine.x+engine.w&&acc.x+acc.w>engine.x&&gap>=-1&&gap<=32*scale;
    const up=stacked?Math.min(grow,Math.max(0,acc.h-MINH*panelScale(acc))):0;
    if(up>0){acc.h-=up;engine.y-=up;applyPanelBox(UI.canvas.querySelector('.mod[data-mod="accuracy"]'),acc);}
    engine.h+=grow;
  }
  applyPanelBox(mod,engine);growCanvas();
}
function renderEngine(lines, padFromCache = false) {
  const design = panelDesign('engine', S.settings), focus = design !== 'original';
  const curFen = activePos().fen;
  const historyKey = JSON.stringify(activeSearchHistory());
  const configKey = JSON.stringify([S.settings.enginePath, S.activeEngineBuild, S.engineFallbackBuild,
    reviewDepth(), S.settings.engineHash, S.settings.engineSkill, S.settings.classifyLines]);
  const want = enginePanelLineCount();
  // The last full set of real lines we rendered, kept (with the fen they were computed for, so the
  // SAN stays correct) to fill slots that the new position hasn't searched yet — and to hold the
  // panel steady while the engine re-computes (lines === null, e.g. "Play best moves from here").
  const cached = S._lastEngineLines?.fen === curFen && S._lastEngineLines?.historyKey === historyKey && S._lastEngineLines?.configKey === configKey ? S._lastEngineLines : null;
  const renderKey = JSON.stringify([design,curFen,historyKey,configKey,want,S.analysisMode,S.liveError,S.bestWalking,
    padFromCache,lines,(!lines || padFromCache) && cached?.lines]);
  if (UI.engineRenderKey === renderKey && UI.engineRenderNode === UI.engine.firstChild) return;
  let body;
  if (S.analysisMode && S.liveError) {
    body = el("div", { class: "engine-empty" }, S.liveError);
  } else if (lines && !lines.length) {
    S._lastEngineLines = null; // final position: nothing worth keeping
    body = el("div", { class: "engine-empty" }, "Final position.");
  } else if (!lines && !cached) {
    body = el("div", { class: "engine-empty" }, "Analyzing …");
  } else {
    // Build up to `want` slots. Each slot carries its OWN fen: new lines use the current position,
    // any slot the new search hasn't filled yet falls back to the previous render's line for that
    // slot — so the second line stays visible until the new one lands and the panel never resizes.
    const cur = lines || [];
    const useCache = padFromCache || !lines; // null lines → keep the whole previous set on screen
    const slots = [];
    for (let i = 0; i < want; i++) {
      if (cur[i]) slots.push({ l: cur[i], fen: curFen });
      else if (useCache && cached && cached.lines[i]) slots.push({ l: cached.lines[i], fen: cached.fen });
      else slots.push(null); // no line for this slot (e.g. a forced move) → keep a blank row so the panel height never changes
    }
    // Only overwrite the cache with a complete fresh set, so partial (single-line) batch renders
    // don't wipe the previous second line we still want to show.
    if (cur.length >= want) S._lastEngineLines = { lines: cur, fen: curFen, historyKey, configKey };
    body = el("div", {},
      ...slots.map((slot, index) => {
        // Empty slot (a forced move with no second line, etc.) → a blank row of the same height so
        // the panel keeps the size of `want` lines and never resizes between moves.
        if (!slot) return focus ? el('div', {class: 'engine-focus-pending', role: 'status'},
          padFromCache ? 'Finding another line…' : 'No other candidate')
          : el("div", { class: "engine-line" }, el("span", { class: "ev" }, " "), el("span", { class: "moves" }, " "));
        const { l, fen } = slot;
        const wr = whiteRel(l.score, fen); const cp = scoreToCp(wr);
        const evTxt = wr.mate != null ? evalText(wr) : (cp >= 0 ? "+" : "") + (cp / 100).toFixed(2);
        const toks = uciLineToSan(fen, (l.pv || "").split(/\s+/).filter(Boolean), 6);
        if (focus) {
          const moves = [...toks];
          if (moves.length && fen.split(' ')[1] === 'b') moves[0] = fen.split(' ')[5] + '… ' + moves[0];
          const evaluation = wr.mate != null ? `${cp >= 0 ? 'White' : 'Black'} can force mate in ${Math.abs(wr.mate)}`
            : cp === 0 ? 'Equal position' : `${cp > 0 ? 'White' : 'Black'} has an advantage of ${Math.abs(cp / 100).toFixed(2)} pawns`;
          return el('button', {type: 'button', class: 'engine-focus-candidate', disabled: !moves.length,
            'aria-label': `${index === 0 ? 'Best line' : 'Alternative ' + (index + 1)}: ${moves.join(' ')}. ${evaluation}. Explore variation.`,
            onclick: () => playLine(l.pv)},
            el('span', {class: 'ev engine-focus-eval ' + (cp >= 0 ? 'pos' : 'neg')}, evTxt),
            el('span', {class: 'moves engine-focus-variation'}, ...moves.flatMap((move, i) => {
              const number = move.match(/^\d+[.…]\s*/)?.[0] || '';
              return [el('span', {class: 'engine-focus-token'},
                number ? el('span', {class: 'engine-focus-number'}, number) : null,
                el(i === 0 ? 'strong' : 'span', {}, move.slice(number.length))), ' '];
            })));
        }
        // Click a line to open a variation for manual navigation.
        return el("button", { type:"button", class: "engine-line clickable", tabindex:"-1", "aria-label":"Explore variation " + toks.join(" ") + ", evaluation " + evTxt, onclick: () => playLine(l.pv) },
          el("span", { class: "ev " + (cp >= 0 ? "pos" : "neg") }, evTxt),
          el("span", { class: "moves" }, ...toks.map((t) => /^\d/.test(t) ? el("b", {}, t + " ") : el("span", {}, t + " "))),
        );
      }),
    );
  }
  if (focus) {
    focusedEnginePanel(el('div', {class: 'engine-candidates'}, body), {
      playable: !S.liveError && lines?.length !== 0 && !!(lines?.some(line => line.pv?.trim()) || cached?.lines.some(line => line.pv?.trim())),
    });
    UI.engineRenderKey = renderKey; UI.engineRenderNode = UI.engine.firstChild;
    return;
  }
  // Play each position's best move until mate/draw or the user takes over, reusing completed
  // searches rather than treating an engine line's unsearched tail as position analysis.
  const bestWalkBtn = el("button", {
    class: "engine-bestwalk" + (S.bestWalking ? " on" : ""),
    onclick: () => { if (S.bestWalking) { stopBestWalk(); renderControls(); renderEngineCurrent(); } else playBestMoves(); },
  }, S.bestWalking ? "■ Stop" : "▶ Play best moves from here");
  UI.engine.replaceChildren(el("div", { class: "panel" },
    el("div", { class: "panel-head" }, el("h3", {}, "Engine"),
      el("span", { class: "count" }, `${activeEngineName()} · depth ${reviewDepth()}`)),
    el("div", { class: "panel-body engine-body" },
      el("div", { class: "engine-candidates", style: { minHeight: `calc(${want} * var(--engine-line-h, 46px))` } }, body), bestWalkBtn),
  ));
  UI.engineRenderKey = renderKey; UI.engineRenderNode = UI.engine.firstChild;
  fitEnginePanel();
}

/* ---------------- Settings ---------------- */
// A setting label. If `info` is given, hovering it shows the same explanation tooltip as the
// accuracy panel (with a subtle dotted underline to hint it's there).
function setLabel(label, info) {
  const props = { class: "set-lbl" + (info ? " has-info" : "") };
  if (info) {
    props.onmouseenter = (e) => showInfoTip(e.currentTarget, settingsText(label), settingsText(info));
    props.onmouseleave = hideQTip;
  }
  return el("span", props, label);
}
// Settings accordion: opening one section closes the previously expanded section.
function section(title, ...children) {
  const kids = children.filter(Boolean);
  if (S.setOpen[title] == null) S.setOpen[title] = false; // default closed for a cleaner overview
  const open = S.setOpen[title];
  const head = el("button", {
    class: "set-sect-head" + (open ? " open" : ""),
    "aria-expanded": open ? "true" : "false",
    onclick: () => {
      const wasOpen = S.setOpen[title];
      for (const key of Object.keys(S.setOpen)) S.setOpen[key] = false;
      S.setOpen[title] = !wasOpen;
      renderSettings();
    },
  }, el("span", {}, title), icon("chevron"));
  const body = el("div", { class: "set-sect-body" }, ...kids);
  return el("div", { class: "set-section" + (open ? " open" : "") }, head, body);
}
function seg(label, key, options, info, fmt = (value) => value) {
  return el("div", { class: "set-row" },
    setLabel(label, info),
    el("div", { class: "set-seg", role: "group", "aria-label": label || key },
      ...options.map((o) => el("button", { type:"button", "data-setting":key, "data-value":String(o),
        "aria-pressed": String(S.settings[key] === o), class: S.settings[key] === o ? "on" : "", onclick: () => setSetting(key, o) }, fmt(o)))),
  );
}
function settingDropdown(label, key, options, info) {
  const field = ddField(S.settings[key], options, async value => {
    await setSetting(key, value);
    UI.settings.querySelector('.lib-dd-btn[data-setting="' + key + '"]')?.focus({preventScroll: true});
  });
  field.classList.add("set-dropdown");
  const button = field.querySelector(".lib-dd-btn");
  button.dataset.setting = key;
  button.setAttribute("aria-label", label);
  button.setAttribute("aria-haspopup", "listbox");
  field.querySelector(".lib-dd-menu").setAttribute("role", "listbox");
  field.querySelector(".lib-dd-menu").setAttribute("aria-label", label);
  field.querySelectorAll(".lib-dd-opt").forEach((option, index) => {
    option.dataset.setting = key;
    option.dataset.value = options[index][0];
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", String(options[index][0] === S.settings[key]));
  });
  return el("div", {class: "set-row"}, setLabel(label, info), field);
}
// Generic slider. opts: { fmt(v)→text, onChange(v) }. Updates + saves live
// without rebuilding the whole panel (so you can drag smoothly without losing the slider).
function slider(label, key, min, max, step, opts = {}) {
  const fmt = opts.fmt || ((v) => v.toFixed(2));
  const out = el("b", {}, fmt(+S.settings[key]));
  return el("div", { class: "set-ctrl" },
    el("div", { class: "set-ctrl-top" }, setLabel(label, opts.info), out),
    el("input", {
      type: "range", "data-setting":key, min, max, step, value: S.settings[key],
      oninput: (e) => {
        const v = +e.target.value;
        out.textContent = settingsText(fmt(v));
        S.settings[key] = v;
        writeSettings({ [key]: v });
        opts.onChange?.(v);
      },
    }),
  );
}
function pieceGrid() {
  return el("div", { class: "set-row" },
    el("span", { class: "set-lbl" }, "Pieces"),
    el("div", { class: "set-pieces" },
      ...PIECE_STYLES.map((o) => el("button", { class: S.settings.pieceStyle === o ? "on" : "", onclick: () => setSetting("pieceStyle", o) }, PIECE_STYLE_LABEL[o] || o))),
  );
}
function colorChips(label, key, entries) {
  return el("div", { class: "set-row" },
    label ? el("span", { class: "set-lbl" }, label) : null,
    el("div", { class: "set-chips" },
      ...entries.map((e) => { const chip = el("button", { class: "set-chip" + (S.settings[key] === e.value ? " on" : ""), title: e.title || e.value, onclick: e.onClick || (() => setSetting(key, e.value)) }); e.render(chip); return chip; })),
  );
}
// Custom colors retain the preset swatch size, with a small palette icon to identify the picker.
function colorPickerChip(chip, colors) {
  chip.classList.add("chip-custom");
  chip.setAttribute("aria-label", chip.title);
  chip.setAttribute("aria-haspopup", "dialog");
  chip.append(el("span", { class: "chip-swatch", "aria-hidden": "true" }), icon("palette"));
  paintColorPickerChip(chip, colors);
}
function paintColorPickerChip(chip, colors) {
  const swatch = chip.querySelector(".chip-swatch");
  if (!swatch) return;
  swatch.style.background = colors[0];
  swatch.replaceChildren(...(colors.length > 1 ? [el("span", { class: "half r", style: { background: colors[1] } })] : []));
}
// Colour popovers open outside the settings panel, so they are translated separately.
function localizedSettingsPopup(pop) {
  pop.lang = i18n.language;
  return i18n.localize(pop);
}
let _accentPickCleanup = null;
function openAccentColorPicker(anchor) {
  if (_accentPickCleanup) _accentPickCleanup();
  S.settings.accent = "custom";
  writeSettings({ accent: "custom" });
  applySettings();
  anchor.parentElement.querySelectorAll(".set-chip").forEach((chip) => chip.classList.toggle("on", chip === anchor));
  const picker = buildColorPicker(S.settings.accentCustom || DEFAULT_SETTINGS.accentCustom,
    (hex) => { S.settings.accentCustom = hex; paintColorPickerChip(anchor, [hex]); applySettings(); },
    (hex) => { S.settings.accentCustom = hex; paintColorPickerChip(anchor, [hex]);
      writeSettings({ accentCustom: S.settings.accentCustom }); },
  );
  const pop = el("div", { class: "board-cpick", role: "dialog", "aria-label": "Custom accent color" },
    el("div", { class: "cpick-title" }, "Custom accent"), picker.el);
  document.body.append(localizedSettingsPopup(pop));
  const r = anchor.getBoundingClientRect(), pr = pop.getBoundingClientRect();
  pop.style.left = Math.max(8, Math.min(r.left, window.innerWidth - pr.width - 8)) + "px";
  pop.style.top = Math.max(8, r.bottom + pr.height + 6 > window.innerHeight ? r.top - pr.height - 6 : r.bottom + 6) + "px";
  const onDown = (e) => { if (!pop.contains(e.target)) close(); };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  const close = () => {
    document.removeEventListener("pointerdown", onDown);
    document.removeEventListener("keydown", onKey);
    pop.remove(); _accentPickCleanup = null;
    writeSettings({ accentCustom: S.settings.accentCustom });
  };
  setTimeout(() => document.addEventListener("pointerdown", onDown), 0);
  document.addEventListener("keydown", onKey);
  _accentPickCleanup = close;
}
// Current custom board colours [light, dark] (with sane fallbacks).
function customBoardColors() {
  return [S.settings.boardCustomLight || "#e6e1d4", S.settings.boardCustomDark || "#7d6b58"];
}
// --- colour maths (hex ↔ HSV) for the in-app picker ---
const _clamp01 = (x) => Math.max(0, Math.min(1, x));
function hexToRgb(hex) {
  let h = String(hex || "").replace("#", "").trim();
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h, 16) || 0;
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
function rgbToHex(r, g, b) {
  const t = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return "#" + t(r) + t(g) + t(b);
}
function accentFromHex(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex || "")) hex = DEFAULT_SETTINGS.accentCustom;
  const { r, g, b } = hexToRgb(hex);
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return { accent: hex, strong: rgbToHex(r * .82, g * .82, b * .82),
    ink: luminance > .58 ? "#11111a" : "#ffffff" };
}
function rgbToHsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) {
    if (mx === r) h = ((g - b) / d) % 6;
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h = h * 60; if (h < 0) h += 360;
  }
  return { h, s: mx ? d / mx : 0, v: mx };
}
function hsvToRgb(h, s, v) {
  const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
  return { r: (r + m) * 255, g: (g + m) * 255, b: (b + m) * 255 };
}
const hexToHsv = (hex) => { const { r, g, b } = hexToRgb(hex); return rgbToHsv(r, g, b); };
const hsvToHex = (h, s, v) => { const { r, g, b } = hsvToRgb(h, s, v); return rgbToHex(r, g, b); };

// A themed HSV colour picker (saturation/value square + hue slider + hex input). onLive fires
// continuously while dragging; onCommit fires when a drag/edit settles. Returns { el, setHex }.
function buildColorPicker(initialHex, onLive, onCommit) {
  let { h, s, v } = hexToHsv(initialHex);
  const sv = el("div", { class: "cpick-sv" }), svThumb = el("div", { class: "cpick-sv-thumb" });
  sv.append(svThumb);
  const hue = el("div", { class: "cpick-hue" }), hueThumb = el("div", { class: "cpick-hue-thumb" });
  hue.append(hueThumb);
  const hex = el("input", { class: "cpick-hexin mono", type: "text", spellcheck: "false", maxlength: "7" });
  const render = () => {
    const cur = hsvToHex(h, s, v);
    sv.style.backgroundColor = `hsl(${h} 100% 50%)`;
    svThumb.style.left = (s * 100) + "%";
    svThumb.style.top = ((1 - v) * 100) + "%";
    svThumb.style.background = cur;
    hueThumb.style.left = (h / 360 * 100) + "%";
    if (document.activeElement !== hex) hex.value = cur.toUpperCase();
  };
  const live = () => { render(); onLive(hsvToHex(h, s, v)); };
  const drag = (elm, onPos) => {
    const at = (e) => { const r = elm.getBoundingClientRect(); onPos(_clamp01((e.clientX - r.left) / r.width), _clamp01((e.clientY - r.top) / r.height)); live(); };
    elm.addEventListener("pointerdown", (e) => {
      e.preventDefault(); try { elm.setPointerCapture(e.pointerId); } catch {} at(e);
      const mv = (ev) => at(ev);
      const up = (ev) => { elm.removeEventListener("pointermove", mv); elm.removeEventListener("pointerup", up); try { elm.releasePointerCapture(ev.pointerId); } catch {} onCommit(hsvToHex(h, s, v)); };
      elm.addEventListener("pointermove", mv); elm.addEventListener("pointerup", up);
    });
  };
  drag(sv, (x, y) => { s = x; v = 1 - y; });
  drag(hue, (x) => { h = x * 360; });
  hex.addEventListener("input", () => {
    const m = hex.value.trim().match(/^#?([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/);
    if (m) { const o = hexToHsv("#" + m[1]); h = o.h; s = o.s; v = o.v; render(); onLive(hsvToHex(h, s, v)); }
  });
  hex.addEventListener("change", () => { render(); onCommit(hsvToHex(h, s, v)); });
  render();
  return {
    el: el("div", { class: "cpick-pick" }, sv, hue, el("div", { class: "cpick-hexrow" }, hex)),
    setHex: (hx) => { const o = hexToHsv(hx); h = o.h; s = o.s; v = o.v; render(); },
  };
}

// Use the same themed picker and swatch as the custom board colours.
let _arrowPickCleanup = null;
function closeArrowColorPicker() { if (_arrowPickCleanup) _arrowPickCleanup(); }
function openArrowColorPicker(anchor, key = "bestArrowColor") {
  closeArrowColorPicker();
  const title = key === "threatArrowColor" ? "Threat arrow" : "Best-move arrow";
  const update = (hex) => {
    S.settings[key] = hex;
    paintColorPickerChip(anchor, [hex]);
    refreshArrows();
  };
  const save = () => writeSettings({ [key]: S.settings[key] });
  const picker = buildColorPicker(S.settings[key] || DEFAULT_SETTINGS[key], update, save);
  const pop = el("div", { class: "board-cpick", role: "dialog", "aria-label": title + " color" },
    el("div", { class: "cpick-title" }, title), picker.el);
  document.body.append(localizedSettingsPopup(pop));
  const r = anchor.getBoundingClientRect(), pr = pop.getBoundingClientRect();
  pop.style.left = Math.max(8, Math.min(r.left, window.innerWidth - pr.width - 8)) + "px";
  pop.style.top = Math.max(8, r.bottom + pr.height + 6 > window.innerHeight - 8
    ? r.top - pr.height - 6 : r.bottom + 6) + "px";
  const onDown = (e) => { if (!pop.contains(e.target) && !anchor.contains(e.target)) closeArrowColorPicker(); };
  const onKey = (e) => {
    if (e.key === "Escape") { e.stopPropagation(); closeArrowColorPicker(); anchor.focus(); }
  };
  const listenTimer = setTimeout(() => document.addEventListener("pointerdown", onDown), 0);
  document.addEventListener("keydown", onKey);
  _arrowPickCleanup = () => {
    _arrowPickCleanup = null;
    clearTimeout(listenTimer);
    document.removeEventListener("pointerdown", onDown);
    document.removeEventListener("keydown", onKey);
    pop.remove();
    save();
  };
}

// Themed colour-picker popover for the custom board chip: pick Light/Dark squares with an in-app
// HSV picker (matches the app's dark theme). The board updates live; the choice persists on commit.
let _boardPickCleanup = null;
function closeBoardColorPicker() { if (_boardPickCleanup) { _boardPickCleanup(); _boardPickCleanup = null; } }
function openBoardColorPicker(anchor) {
  closeBoardColorPicker();
  // Select custom without replacing the button that anchors the open picker.
  S.settings.boardTheme = "custom";
  applySettings();
  writeSettings({ boardTheme: "custom" });
  anchor.parentElement.querySelectorAll(".set-chip").forEach((chip) => chip.classList.toggle("on", chip === anchor));
  let target = "boardCustomLight"; // which square colour is being edited
  const swL = el("button", { class: "cpick-target on" }), swD = el("button", { class: "cpick-target" });
  const paint = () => {
    const [lt, dk] = customBoardColors();
    paintColorPickerChip(anchor, [lt, dk]);
    swL.replaceChildren(el("span", { class: "cpick-tsw", style: { background: lt } }), el("span", {}, settingsText("Light", "board-squares")));
    swD.replaceChildren(el("span", { class: "cpick-tsw", style: { background: dk } }), el("span", {}, settingsText("Dark", "board-squares")));
  };
  const picker = buildColorPicker(S.settings[target],
    (hex) => { S.settings[target] = hex; applySettings(); paint(); },         // live
    (hex) => { S.settings[target] = hex; writeSettings({ [target]: hex }); }, // commit
  );
  const setActive = (key, btn) => {
    target = key;
    swL.classList.toggle("on", btn === swL); swD.classList.toggle("on", btn === swD);
    picker.setHex(S.settings[key]);
  };
  swL.addEventListener("click", () => setActive("boardCustomLight", swL));
  swD.addEventListener("click", () => setActive("boardCustomDark", swD));
  paint();
  const pop = el("div", { class: "board-cpick", role: "dialog", "aria-label": "Custom board colors" },
    el("div", { class: "cpick-title" }, "Custom board"),
    el("div", { class: "cpick-targets", "data-i18n-context": "board-squares" }, swL, swD),
    picker.el,
  );
  document.body.append(localizedSettingsPopup(pop));
  // Anchor under the chip, kept inside the viewport.
  const r = anchor.getBoundingClientRect(), pr = pop.getBoundingClientRect();
  let left = r.left, top = r.bottom + 6;
  if (left + pr.width > window.innerWidth - 8) left = window.innerWidth - 8 - pr.width;
  if (top + pr.height > window.innerHeight - 8) top = r.top - 6 - pr.height;
  pop.style.left = Math.max(8, left) + "px";
  pop.style.top = Math.max(8, top) + "px";
  const onDown = (e) => { if (!pop.contains(e.target)) closeBoardColorPicker(); };
  const onKey = (e) => { if (e.key === "Escape") closeBoardColorPicker(); };
  setTimeout(() => document.addEventListener("pointerdown", onDown), 0);
  document.addEventListener("keydown", onKey);
  _boardPickCleanup = () => {
    document.removeEventListener("pointerdown", onDown);
    document.removeEventListener("keydown", onKey);
    pop.remove();
    // refresh the chip preview behind the popover
    if (UI.settings && !UI.settings.hidden) { const sc = UI.settings.scrollTop; renderSettings(); UI.settings.scrollTop = sc; }
  };
}
// On/Off toggle row (reused in several places).
function toggleRow(label, key, onSet = setSetting, info) {
  return el("div", { class: "set-row" },
    setLabel(label, info),
    el("div", { class: "set-seg" },
      el("button", { type:"button", "data-setting":key, "data-value":"true", class: S.settings[key] ? "on" : "", onclick: () => onSet(key, true) }, "On"),
      el("button", { type:"button", "data-setting":key, "data-value":"false", class: !S.settings[key] ? "on" : "", onclick: () => onSet(key, false) }, "Off"),
    ),
  );
}
// Engine segment/slider: changing it saves + triggers re-analysis (scheduleReanalyze via setEngineSetting).
function engineSeg(label, key, options, fmt, info) {
  const selected = key === 'engineLines' ? enginePanelLineCount() : S.settings[key];
  return el("div", { class: "set-row" },
    setLabel(label, info),
    el("div", { class: "set-seg" },
      ...options.map((o) => el("button", { type:"button", "data-setting":key, "data-value":String(o), class: selected === o ? "on" : "", onclick: () => setEngineSetting(key, o) }, fmt ? fmt(o) : String(o)))),
  );
}
function engineSlider(label, key, min, max, step, opts = {}) {
  const fmt = opts.fmt || ((v) => String(v));
  const out = el("b", {}, fmt(+S.settings[key]));
  return el("div", { class: "set-ctrl" },
    el("div", { class: "set-ctrl-top" }, setLabel(label, opts.info), out),
    el("input", {
      type: "range", "data-setting":key, min, max, step, value: S.settings[key],
      oninput: (e) => {
        const v = +e.target.value;
        out.textContent = settingsText(fmt(v));
        if (key === "engineDepth") return; // preview while dragging; confirm once on release
        S.settings[key] = v;
        writeSettings({ [key]: v });
        // Workers only change how fast positions are searched, never the results: keep a finished
        // review, and let a running one resize its pool without discarding completed positions.
        if (key === "engineWorkers") { if (S.analyzing) scheduleReanalyze(true); return; }
        S.engineFallbackBuild = null; S.activeEngineBuild = null;
        resetLiveEngine();
        invalidateVariationEvals();
        resetHelperEngine();
        S.threatCache.clear();
        scheduleReanalyze();
      },
      onchange: async e => {
        if (key !== "engineDepth") return;
        await setEngineSetting(key, +e.target.value);
        e.target.value = S.settings[key]; out.textContent = settingsText(fmt(+S.settings[key]));
      },
    }),
  );
}
// Reset every Engine-tab setting to its default and re-run the analysis.
async function resetEngineSettings() {
  strengthRequest = null;
  ratingEstimates.reset();
  for (const k of ENGINE_SETTING_KEYS) S.settings[k] = DEFAULT_SETTINGS[k];
  S.engineFallbackBuild = null;
  S.activeEngineBuild = null;
  await writeSettings(Object.fromEntries(ENGINE_SETTING_KEYS.map(key => [key, S.settings[key]])), ENGINE_SETTING_KEYS);
  resetLiveEngine();
  invalidateVariationEvals();
  resetHelperEngine();
  S.threatCache.clear();
  scheduleReanalyze();
  if (UI.settings && !UI.settings.hidden) renderSettings();
}
const ARROW_SETTING_KEYS = ["bestArrow", "showThreat", "bestArrowColor", "threatArrowColor", "arrowOpacity", "arrowShaft", "arrowHead"];
const BACKGROUND_SETTING_KEYS = ["bg", "bgFit", "bgTile", "bgCustom", "bgHue", "bgSat", "bgLight"];
const BADGE_SETTING_KEYS = ["badgeFont", "badgeTooltip", "badgeSymbols", "badgeAppearance", "checkmateBadge"];
const SOUND_SETTING_KEYS = ["sound", "soundVolume", "soundFx", "puzzleSuccessSound", "puzzleIncorrectSound"];
const VISUAL_SETTING_KEYS = [
  ...PANEL_DESIGNS.map(design => design.setting),
  "theme", "accent", "accentCustom", "density", "evalView", "mlStyle", "badgeStyle", "badgeScale",
  ...BADGE_SETTING_KEYS,
  "graphStyle", "barStyle", "showCoords", "coordSize", ...BACKGROUND_SETTING_KEYS,
  "boardTheme", "pieceStyle", "boardCustomLight", "boardCustomDark",
  ...ARROW_SETTING_KEYS,
  "moveAnim", "uiAnim", "animSpeed", "learningTransition", "engineAutoHeight",
];
function resetSettingKeys(keys) {
  for (const key of keys) S.settings[key] = structuredClone(DEFAULT_SETTINGS[key]);
  return writeSettings(Object.fromEntries(keys.map(key => [key, S.settings[key]])), keys);
}
function resetArrowSettings() {
  closeArrowColorPicker();
  resetSettingKeys(ARROW_SETTING_KEYS);
  refreshArrows(); renderSettings();
}
function resetBackgroundSettings() {
  resetSettingKeys(BACKGROUND_SETTING_KEYS);
  applyBackground(); renderSettings();
}
async function resetVisualSettings() {
  closeArrowColorPicker();
  if (_accentPickCleanup) _accentPickCleanup();
  closeBoardColorPicker();
  delete S.settings.wrongSound; // remove obsolete saved choices from older versions
  await resetSettingKeys(VISUAL_SETTING_KEYS);
  _ipSig = null;
  await applyUiSetup('modern');
  applySettings(); buildBoard(); renderEvalBar(); renderGraph(); renderMoves();
  renderCoachAvatar(); renderReview(); renderStats(); renderControls(); renderEngineCurrent();
  renderSettings();
}
// Controls for the "Background" section: preset/custom picker, fit mode, tile size, upload button.
function bgControls() {
  const swatch = (c, css) => { c.style.background = css; c.style.backgroundSize = "cover"; c.style.backgroundPosition = "center"; };
  const h = S.settings.bgHue ?? DEFAULT_SETTINGS.bgHue, s = S.settings.bgSat ?? DEFAULT_SETTINGS.bgSat, l = S.settings.bgLight ?? DEFAULT_SETTINGS.bgLight;
  const colorCss = `radial-gradient(120% 80% at 50% -10%, hsl(${h} ${s}% ${Math.min(100, l + 12)}%), hsl(${h} ${s}% ${l}%) 60%)`;
  const isColor = S.settings.bg === "color";
  const entries = [
    { value: "color", render: (c) => { c.title = "Custom colour"; swatch(c, colorCss); } },
    { value: "olive", render: (c) => { c.title = "Dark"; swatch(c, "radial-gradient(120% 80% at 50% -10%, #141414, #0a0a0a 60%)"); } },
    { value: "slate", render: (c) => { c.title = "Slate"; swatch(c, `url("${BG_PRESETS.slate}")`); } },
  ];
  if (S.settings.bgCustom) entries.push({ value: "custom", render: (c) => { c.title = "Your image"; swatch(c, `url("${S.settings.bgCustom}")`); } });
  return [
    colorChips("Image", "bg", entries),
    // HSL pickers — only when the "Custom colour" tone is selected. onChange repaints live.
    isColor ? slider("Hue", "bgHue", 0, 360, 1, { fmt: (v) => Math.round(v) + "°", onChange: applyBackground }) : null,
    isColor ? slider("Saturation", "bgSat", 0, 100, 1, { fmt: (v) => Math.round(v) + "%", onChange: applyBackground }) : null,
    isColor ? slider("Lightness", "bgLight", 0, 100, 1, { fmt: (v) => Math.round(v) + "%", onChange: applyBackground }) : null,
    // Fit / tiling only apply to image backgrounds.
    isColor ? null : seg("Fit", "bgFit", ["cover", "tile"]),
    (!isColor && S.settings.bgFit === "tile") ? seg("Tile size", "bgTile", ["small", "medium", "large"]) : null,
    el("div", { class: "set-row" },
      el("span", { class: "set-lbl" }, "Custom"),
      el("button", { class: "set-reset", style: { margin: 0 }, onclick: uploadBackground }, "Upload image")),
    el("button", { class: "set-reset", onclick: resetBackgroundSettings }, "Reset to default"),
  ];
}
function visualSettings() {
  const boardEntries = Object.entries(BOARD_THEMES).map(([k, [lt, dk]]) => ({
    value: k, title: BOARD_THEME_LABEL[k] || k,
    render: (chip) => chip.append(el("span", { class: "half l", style: { background: lt } }), el("span", { class: "half r", style: { background: dk } })),
  }));
  // Custom colour chip — always first. Clicking it selects custom and opens the colour picker.
  {
    const [lt, dk] = customBoardColors();
    boardEntries.unshift({
      value: "custom",
      title: "Choose custom board colors",
      onClick: (e) => openBoardColorPicker(e.currentTarget),
      render: (chip) => {
        colorPickerChip(chip, [lt, dk]);
      },
    });
  }
  const accentEntries = Object.keys(ACCENTS).map((hex) => ({
    value: hex, render: (chip) => { chip.style.background = "transparent"; chip.append(el("span", { class: "set-accent", style: { background: hex } })); },
  }));
  accentEntries.unshift({ value: "custom", title: "Choose custom accent color", onClick: (e) => openAccentColorPicker(e.currentTarget),
    render: (chip) => colorPickerChip(chip, [S.settings.accentCustom]) });
  return el("div", {},
    section("Interface presets",
      seg("Setup", "uiSetup", ["modern", "old", "custom"].filter(id => UI_SETUPS[id]), null, value => UI_SETUPS[value].label),
    ),
    section("Tabs",
      ...PANEL_DESIGNS.filter(design => design.panel === "evalbar" || design.versions.length > 1).map(design =>
        design.panel === "evalbar" ? settingDropdown("Evaluation bar", "barStyle",
          [["flat2", "Default"], ["gradient", "Gradient"], ["classic", "Solid"], ["mono", "Mono"], ["accent", "Accent"]])
          : settingDropdown(design.label, design.setting, design.versions.map(version => [version.id, version.label]))),
      toggleRow("Resize to fit lines", "engineAutoHeight", setSetting,
        "Adjusts Engine's height to the displayed lines. In the Modern layout, Accuracy takes the freed space. Off keeps the original fixed height."),
    ),
    section("Theme",
      colorChips("Accent", "accent", accentEntries),
    ),
    section("Board & Pieces",
      colorChips("", "boardTheme", boardEntries),
      pieceGrid(),
      toggleRow("Board coordinates", "showCoords"),
      slider("Size", "coordSize", 10, 25, 1, {
        fmt: (v) => v + " px",
        onChange: (v) => document.documentElement.style.setProperty("--coord-size", v + "px"),
      }),
    ),
    section("Best-move/Threat arrow",
      toggleRow("Show best-move arrow", "bestArrow"),
      arrowColorSetting("Best-move color", "bestArrowColor"),
      toggleRow("Show threat arrow", "showThreat"),
      arrowColorSetting("Threat color", "threatArrowColor"),
      slider("Opacity", "arrowOpacity", 0.3, 1, 0.02, { onChange: refreshArrows }),
      slider("Shaft width", "arrowShaft", 0.14, 0.42, 0.01, { onChange: refreshArrows }),
      slider("Head size", "arrowHead", 0.22, 0.55, 0.01, { onChange: refreshArrows }),
      el("button", { class: "set-reset", onclick: resetArrowSettings }, "Reset to default"),
    ),
    section("Animations",
      toggleRow("Interface animations", "uiAnim", setSetting,
        "Adds motion to lesson transitions, stats, puzzle changes and other interface effects. If your device is set to reduce motion, that setting is respected."),
      toggleRow("Piece moves", "moveAnim"),
      slider("Piece speed", "animSpeed", 1, 10, 1, { fmt: (v) => (440 - v * 40) + " ms" }),
    ),
    section("Layout",
      el("button", { class: "set-reset reorg-toggle-btn", onclick: toggleReorganize }, S.reorganize ? "Done reorganizing" : "Reorganize panels"),
      el("button", { class: "set-reset", onclick: resetLayout }, "Reset layout"),
      el("div", { class: "set-row layout-file" },
        el("span", { class: "set-lbl" }, "Layout file"),
        el("div", { class: "set-button-pair" },
          el("button", { class: "set-reset", title: "Save this panel arrangement as a file", onclick: exportPanelLayout }, "Export"),
          el("button", { class: "set-reset", title: "Load a panel arrangement from an exported file", onclick: importPanelLayout }, "Import"))),
    ),
    section("Move list",
      seg("Style", "mlStyle", ["rows", "cards", "compact"]),
      seg("Badges", "badgeStyle", ["icon", "dot", "label"]),
    ),
    section("Badges", badgeSettings()),
    section("Background", ...bgControls()),
    el("button", { class: "set-reset", onclick: resetVisualSettings }, "Reset all visual settings"),
  );
}
// Preview a Dopamine reaction on whichever board is showing: the review board, or the
// learning workspace's board (centred there, since its position isn't the game's).
function previewReviewEffect(category) {
  const learning = learningWorkspace?.boardElement;
  const board = learning || UI.boardWrap.querySelector(".board");
  reviewEffects.show(board, {
    category, square: learning ? null : activePos().to, flipped: S.flipped, motion: S.settings.uiAnim !== false,
  });
}
const REVIEW_SETTING_KEYS = ["reviewMode", "coach", "insightFont"];
// Restore the Review & Coach defaults, then reload the coach and repaint everything they affect.
// Engine explanations keep their current state: an unset choice follows the review mode, so it is
// pinned before the mode goes back to Normal.
async function resetReviewSettings() {
  const coachEngineReplies = engineExplanationsEnabled();
  for (const key of REVIEW_SETTING_KEYS) S.settings[key] = structuredClone(DEFAULT_SETTINGS[key]);
  S.settings.coachEngineReplies = coachEngineReplies;
  await writeSettings({ ...Object.fromEntries(REVIEW_SETTING_KEYS.map(key => [key, S.settings[key]])), coachEngineReplies }, REVIEW_SETTING_KEYS);
  _ipSig = null;
  applySettings();
  paintBoard(); renderCoachAvatar(); renderReview(); fitViewport();
  if (UI.settings && !UI.settings.hidden) renderSettings();
}
function reviewSettings() {
  return el("div", {},
    section("Review experience",
      seg("Review experience", "reviewMode", ["normal", "dopamine"], null, value => value === "dopamine" ? "Dopamine" : "Normal"),
      S.settings.reviewMode === "dopamine" ? el("div", { class: "dopamine-preview-buttons" }, ...["brilliant", "blunder"].map(category =>
        el("button", { type: "button", class: "set-reset", disabled: S.reorganize,
          onclick: () => previewReviewEffect(category) }, settingsFormat("Preview {0} effect", categoryName(category))))) : null,
    ),
    section("Coach",
      coachPicker(),
      el("div", { class: "set-row" },
        setLabel("Engine explanations", "Short explanations from the existing local Stockfish analysis. Hides the coach portrait to make room for the explanation. Also available in Insights."),
        el("div", { class: "set-seg", role: "group", "aria-label": "Engine explanations" },
          ...[true, false].map(enabled => el("button", { type: "button", "data-setting": "coachEngineReplies", "data-value": String(enabled),
            "aria-pressed": String(engineExplanationsEnabled() === enabled), class: engineExplanationsEnabled() === enabled ? "on" : "",
            onclick: () => setCoachEngineReplies(enabled) }, enabled ? "On" : "Off")),
        ),
      ),
      slider("Text size", "insightFont", 11, 25, 1, {
        fmt: (v) => v + " px",
        onChange: (v) => document.documentElement.style.setProperty("--ip-font", v + "px"),
      }),
    ),
    el("button", { class: "set-reset", onclick: resetReviewSettings }, "Reset all Review & Coach settings"),
  );
}
// Each sound event is its own collapsible section.
function soundSettings() {
  return el("div", {},
    section("General",
      toggleRow("Sound effects", "sound"),
      slider("Master volume", "soundVolume", 0, 100, 1, { fmt: (v) => v + " %" }),
    ),
    ...SOUND_EVENTS.map(([key, label]) => section(label, fxEventControls(key, label))),
    section("Puzzle success", fxEventControls("puzzleSuccess", "Puzzle success")),
    section("Incorrect puzzle", fxEventControls("puzzleIncorrect", "Incorrect puzzle")),
    section("Puzzle intro",
      el("div", { class: "set-fx", "data-sound-event": "runStart" },
        fxSlider("runStart", "volume", "Volume", 0, 100, 1, (v) => v + " %"))),
    el("button", {class:"set-reset", onclick:async () => {
      await resetSettingKeys(SOUND_SETTING_KEYS); renderSettings();
    }}, "Reset all sound settings"),
  );
}
function developerSettings() {
  return el("div", {},
    section("Developer debugger",
      el("button", {class:"set-reset","data-debug":"screen-previews",onclick:openScreenSizePreview}, "Open screen-size preview"),
      el("div", {class:"set-row hint"},el("span",{class:"set-note"},"Preview layouts at different screen sizes. Changes are not saved.")),
    ),
  );
}

function arrowColorSetting(label, key) {
  return colorChips(label, key, [{
    value: S.settings[key] || DEFAULT_SETTINGS[key], title: "Choose " + label.toLowerCase(),
    onClick: event => openArrowColorPicker(event.currentTarget, key),
    render: chip => colorPickerChip(chip, [S.settings[key] || DEFAULT_SETTINGS[key]]),
  }]);
}
// Coach dropdown — only coaches that have a built animated character. Uses the
// library's custom dropdown (ddField) rather than a native <select> so the option hover matches the
// app theme instead of the OS's blue highlight. It always opens downwards.
function coachPicker() {
  const cur = S.settings.coach || "";
  const opts = [["", "No coach"], ...COACH_LIST.filter(([id]) => COACH_RIGS[id])];
  const portrait = (id, label) => el("span", { class: "coach-choice" },
    id ? el("img", { class: "coach-thumbnail", src: browserAPI.runtime.getURL("data/coaches-anim/thumbnails/" + id + ".svg"), alt: "", width: 28, height: 32 }) : null,
    el("span", {}, i18n.workspaceExact("Coach: " + label) ?? label));
  const dropdown = ddField(cur, opts, (v) => setCoach(v), portrait);
  dropdown.classList.add("coach-dropdown", "set-dropdown-down");
  return el("div", { class: "set-row" }, el("span", { class: "set-lbl" }, "Coach"), dropdown);
}
// Controls for one event: a sound dropdown plus volume, pitch and speed knobs.
// Everything previews on change. The dropdown re-renders the panel so its label updates;
// the sliders save + preview live without a rebuild (so the drag isn't interrupted).
function fxEventControls(ev, label) {
  const cfg = fxConfig(ev);
  let opts = [["default", "Lichess"], ...FX_SOUNDS.map(([id, label]) => [id, label]), ["none", "Off"]];
  if (ev === "puzzleSuccess") opts = [...PUZZLE_SUCCESS_SOUNDS.map(([id, label]) => [id, label]), ["none", "Off"]];
  else if (ev === "puzzleIncorrect") opts = [...PUZZLE_INCORRECT_SOUNDS.map(([id, label]) => [id, label]), ["none", "Off"]];
  const cls = ev === "puzzleSuccess" ? " set-puzzle-success" : ev === "puzzleIncorrect" ? " set-puzzle-incorrect" : "";
  const dropdown = ddField(cfg.snd, opts, async (value) => {
    await setFx(ev, "snd", value);
    triggerFx(ev);
    if (UI.settings && !UI.settings.hidden) {
      renderSettings();
      UI.settings.querySelector(`[data-sound-event="${ev}"] .lib-dd-btn`)?.focus({preventScroll: true});
    }
  });
  dropdown.classList.add("set-dropdown");
  const button = dropdown.querySelector(".lib-dd-btn"), menu = dropdown.querySelector(".lib-dd-menu");
  button.setAttribute("aria-label", label + " sound");
  button.setAttribute("aria-haspopup", "listbox");
  menu.setAttribute("role", "listbox");
  menu.setAttribute("aria-label", label + " sound");
  menu.querySelectorAll(".lib-dd-opt").forEach((option, index) => {
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", String(opts[index][0] === cfg.snd));
  });
  return el("div", { class: "set-fx" + cls, "data-sound-event": ev },
    el("div", { class: "set-row" }, el("span", { class: "set-lbl" }, "Sound"), dropdown),
    fxSlider(ev, "volume", "Volume", 0, 100, 1, (v) => v + " %"),
    fxSlider(ev, "pitch", "Pitch", -12, 12, 1, (v) => (v > 0 ? "+" : "") + v + " st"),
    fxSlider(ev, "speed", "Speed", 0.5, 2, 0.05, (v) => (+v).toFixed(2) + "×"),
  );
}
// Slider bound to a nested soundFx field. oninput saves + updates the readout live (no rebuild, so the
// drag survives); previewing on change (release) keeps the cue from machine-gunning while dragging.
function fxSlider(ev, field, label, min, max, step, fmt) {
  const out = el("b", {}, fmt(fxConfig(ev)[field]));
  const eventLabel = {puzzleSuccess: "Puzzle success", puzzleIncorrect: "Incorrect puzzle", runStart: "Puzzle intro"}[ev] || _eventDef(ev)[1];
  return el("div", { class: "set-ctrl set-fx-knob" },
    el("div", { class: "set-ctrl-top" }, el("span", { class: "set-lbl" }, label), out),
    el("input", {
      type: "range", min, max, step, value: fxConfig(ev)[field], "aria-label": eventLabel + " " + field,
      oninput: (e) => { const v = +e.target.value; out.textContent = settingsText(fmt(v)); setFx(ev, field, v); },
      onchange: () => { if (ev !== "runStart") triggerFx(ev); },
    }),
  );
}
function motorSettings() {
  return el("div", {},
    section("Engine",
      el("div", { class: "set-row" },
        setLabel("Build", ENGINE_INFO.enginePath),
        el("div", { class: "set-seg" },
          el("button", { class: S.settings.enginePath === "sf19lite" ? "on" : "", onclick: () => setEngineSetting("enginePath", "sf19lite") }, "Stockfish 19 Lite"),
          el("button", { class: S.settings.enginePath === "nnue" ? "on" : "", onclick: () => setEngineSetting("enginePath", "nnue") }, "Stockfish 18 NNUE"),
        ),
      ),
      // Keep the warning visible when any analysis worker had to use a fallback.
      (S.engineFallbackBuild && S.engineFallbackBuild !== S.settings.enginePath)
        ? el("div", { class: "set-row hint" },
            el("span", { class: "set-note" },
              settingsFormat("⚠ At least one worker couldn't start \"{0}\" and used {1} instead.",
                ENGINE_NAME[S.settings.enginePath] || S.settings.enginePath, ENGINE_NAME[S.engineFallbackBuild] || S.engineFallbackBuild)))
        : null,
      S.settings.enginePath === "sf19lite" ? el("div", { class: "set-row hint" },
        el("span", { class: "set-note" }, "SF19 reviews use fixed calibration settings at full strength. Depth and hash controls affect the live engine panel.")) : null,
      engineSlider("Strength (Skill)", "engineSkill", 0, 20, 1, { fmt: (v) => (v >= 20 ? "Max (20)" : String(v)), info: ENGINE_INFO.engineSkill }),
      engineSlider("Hash (MB)", "engineHash", 16, 256, 16, { fmt: (v) => v + " MB", info: ENGINE_INFO.engineHash }),
    ),
    section("Search",
      engineSeg("Analysis lines", "classifyLines", [1, 2, 3], null, ENGINE_INFO.classifyLines),
      engineSlider("Depth", "engineDepth", 8, 22, 1, { info: ENGINE_INFO.engineDepth }),
      engineSlider("Workers", "engineWorkers", 1, 8, 1, { fmt: (v) => v + (v === 1 ? " (single)" : " parallel"), info: ENGINE_INFO.engineWorkers }),
    ),
    el("button", { class: "set-reset", onclick: resetEngineSettings }, "Reset all engine settings"),
  );
}
function badgeLabelPicker() {
  return settingDropdown("Hover labels", "badgeTooltip",
    Object.entries(BADGE_LABEL_STYLES).map(([id, option]) => [id, option.name]),
    "Show the category for two seconds after each move.");
}
async function setCategoryBadgeSymbol(category, symbol) {
  if (!Object.hasOwn(CATEGORY_SYMBOL_OPTIONS, category)) return;
  const selected = cleanBadgeSymbols({ [category]: symbol })[category];
  const symbols = { ...S.settings.badgeSymbols };
  if (selected === undefined) delete symbols[category];
  else symbols[category] = selected;
  S.settings.badgeSymbols = symbols;
  await writeSettings({ badgeSymbols: { [category]: selected } });
  refreshBadgeAppearance();
  if (UI.settings && !UI.settings.hidden) renderSettings();
}
function categoryBadgePicker(category) {
  const selected = categoryBadgeSymbol(category, S.settings);
  const options = [
    ...(category === "book" ? [] : [["numbers", "Number notation (default)"]]),
    ...CATEGORY_SYMBOL_OPTIONS[category].map(id => [id, CATEGORY_SYMBOLS[id].name + (category === "book" && id === "book" ? " (default)" : "")]),
  ];
  const field = ddField(selected, options, async symbol => {
    await setCategoryBadgeSymbol(category, symbol);
    UI.settings.querySelector(`[data-badge-picker="${category}"]`)?.focus({ preventScroll: true });
  }, (id, label) => el("span", { class: "badge-symbol-choice" },
    el("span", { class: "badge-symbol-sample", "aria-hidden": "true", html: gradeSvg(category, null, categoryName(category), true,
      { ...S.settings, badgeSymbols: { [category]: id } }) }),
    el("span", {}, label)));
  field.classList.add("set-dropdown", "badge-symbol-dropdown");
  field.dataset.i18nContext = "badge-symbol"; // "Check" here is a check mark, not a chess check
  const button = field.querySelector(".lib-dd-btn"), menu = field.querySelector(".lib-dd-menu");
  button.dataset.badgePicker = category;
  const currentName = options.find(([id]) => id === selected)[1];
  button.setAttribute("aria-label", categoryName(category) + " badge: " + currentName);
  button.title = currentName;
  button.setAttribute("aria-haspopup", "listbox");
  menu.setAttribute("role", "listbox");
  menu.setAttribute("aria-label", categoryName(category) + " badge symbol");
  menu.querySelectorAll(".lib-dd-opt").forEach((option, i) => {
    option.dataset.symbol = options[i][0];
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", String(options[i][0] === selected));
  });
  return el("div", { class: "badge-symbol-row", "data-symbol-category": category },
    el("span", { class: "badge-symbol-name" }, categoryName(category)), field);
}
function checkmateBadgePicker() {
  const options = Object.entries(CHECKMATE_BADGES).map(([id, badge]) => [id, badge.name]);
  const field = ddField(S.settings.checkmateBadge, options, async value => {
    await setSetting("checkmateBadge", value);
    UI.settings.querySelector('[data-setting="checkmateBadge"].lib-dd-btn')?.focus({preventScroll:true});
  }, (id, label) => el("span", {class:"badge-symbol-choice"},
    el("span", {class:"badge-symbol-sample", "aria-hidden":"true", html:checkmateBadgeSvg({...S.settings,checkmateBadge:id})}),
    el("span", {}, label)));
  field.classList.add("set-dropdown", "badge-symbol-dropdown");
  const button = field.querySelector(".lib-dd-btn"), menu = field.querySelector(".lib-dd-menu");
  button.dataset.setting = "checkmateBadge";
  button.setAttribute("aria-label", "Checkmate badge"); button.setAttribute("aria-haspopup", "listbox");
  menu.setAttribute("role", "listbox"); menu.setAttribute("aria-label", "Checkmate badge");
  menu.querySelectorAll(".lib-dd-opt").forEach((option, index) => {
    option.dataset.setting = "checkmateBadge"; option.dataset.value = options[index][0];
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", String(options[index][0] === S.settings.checkmateBadge));
  });
  return el("div", {class:"badge-symbol-row", "data-checkmate-picker":""},
    el("span", {class:"badge-symbol-name"}, "Checkmate"), field);
}
// Number font dropdown: each choice shows its name, style and a sample in that font.
function badgeFontPicker() {
  const options = Object.entries(BADGE_FONTS).map(([id, font]) => [id, font.name]);
  const field = ddField(S.settings.badgeFont, options, async id => {
    await setSetting("badgeFont", id);
    UI.settings.querySelector('.lib-dd-btn[data-setting="badgeFont"]')?.focus({ preventScroll: true });
  }, (id, label) => el("span", { class: "badge-font-choice" },
    el("span", { class: "badge-font-name" }, label, el("small", {}, BADGE_FONTS[id].style)),
    el("span", { class: "badge-font-sample", "aria-hidden": "true", style: { fontFamily: BADGE_FONTS[id].family } }, "9.0 6.4")));
  field.classList.add("set-dropdown", "set-dropdown-down", "badge-font-dropdown");
  const button = field.querySelector(".lib-dd-btn"), menu = field.querySelector(".lib-dd-menu");
  button.dataset.setting = "badgeFont";
  button.setAttribute("aria-label", "Number font: " + (BADGE_FONTS[S.settings.badgeFont]?.name || options[0][1]));
  button.setAttribute("aria-haspopup", "listbox");
  menu.setAttribute("role", "listbox"); menu.setAttribute("aria-label", "Number font");
  menu.querySelectorAll(".lib-dd-opt").forEach((option, index) => {
    Object.assign(option.dataset, { setting: "badgeFont", value: options[index][0], font: options[index][0] });
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", String(options[index][0] === S.settings.badgeFont));
  });
  return field;
}
function badgeSettings() {
  return el("div", { class: "badge-settings" },
    seg("Badge appearance", "badgeAppearance", Object.keys(BADGE_APPEARANCES), null, value => BADGE_APPEARANCES[value]),
    el("div", { class: "badge-preview badge-category-grid", "aria-label": "Badge preview" },
      ...QUALITY_ORDER.map(category => el("div", { class: "badge-category-preview" },
        gradeBadge(category, null, "badge-preview-item", {}, true),
        el("span", {}, categoryName(category))))),
    slider("Badge size", "badgeScale", 0.7, 1.6, 0.05, {
      fmt: (v) => Math.round(v * 100) + " %",
      onChange: (v) => document.documentElement.style.setProperty("--badge-scale", v),
    }),
    el("div", { class: "badge-symbol-editor" }, ...QUALITY_ORDER.map(categoryBadgePicker), checkmateBadgePicker()),
    QUALITY_ORDER.some(category => categoryBadgeSymbol(category, S.settings) === "numbers") ? el("div", { class: "badge-number-settings" },
      el("div", { class: "set-lbl" }, "Number font"), badgeFontPicker()) : null,
    badgeLabelPicker());
}
// The flag in the top bar, right of Settings, shows the interface language and opens
// the list of languages. Choosing applies at once, keeps the game and workspace as
// they are, and saves the choice under its own key (see LANGUAGE_STORAGE_KEY).
function currentLanguage() {
  return LANGUAGES.find(language => language.id === i18n.language) || LANGUAGES.find(language => language.id === DEFAULT_LANGUAGE);
}
function languageToggle() {
  const button = el("button", { type: "button", class: "icon-btn lang-toggle", "data-language-toggle": "",
    "aria-haspopup": "menu", "aria-expanded": "false", "aria-controls": "languageMenu", translate: "no",
    onclick: event => { event.stopPropagation(); UI.languageMenu ? closeLanguageMenu() : openLanguageMenu(); } },
    el("img", { class: "lang-toggle-flag", alt: "", width: 22, height: 16, draggable: "false" }));
  updateLanguageToggle(button);
  return button;
}
function updateLanguageToggle(button = document.querySelector("[data-language-toggle]")) {
  if (!button) return;
  const language = currentLanguage();
  button.querySelector("img").setAttribute("src", "flags/" + language.flag + ".svg");
  button.setAttribute("aria-label", i18n.t("language.settings.title") + ": " + language.nativeName);
}
function languageMenu() {
  const options = LANGUAGES.map(language => {
    const checked = language.id === i18n.language, alt = i18n.t("language.name." + language.id);
    return el("button", { type: "button", class: "lang-option", role: "menuitemradio",
      "aria-checked": String(checked), tabindex: "-1", "data-language": language.id,
      // Pressing keeps focus where it was, so no language is ever focused for the arrow keys.
      onmousedown: event => event.preventDefault(),
      // The list stays open (showing the new choice) while the translations notice
      // is up beside it; otherwise choosing closes it.
      onclick: event => {
        event.stopPropagation(); document.activeElement?.blur();
        chooseUiLanguage(language.id).then(noticeShown => { if (!noticeShown) closeLanguageMenu(); });
      } },
      el("img", { class: "lang-option-flag", src: "flags/" + language.flag + ".svg", alt: "", width: 24, height: 18, draggable: "false" }),
      el("span", { class: "lang-option-names" },
        el("span", { class: "lang-option-native", lang: language.id, translate: "no" }, language.nativeName),
        alt !== language.nativeName ? el("span", { class: "lang-option-alt", translate: "no" }, alt) : null),
      el("span", { class: "lang-option-check", "aria-hidden": "true" }, checked ? "✓" : ""));
  });
  return el("div", { class: "lang-menu", id: "languageMenu", role: "menu", lang: i18n.language,
    "aria-label": i18n.t("language.settings.title") }, ...options);
}
// A language is chosen only by pressing it with the mouse. The list never takes
// keyboard focus, so the arrow keys keep moving through the game (see languageMenuKey).
function openLanguageMenu() {
  const button = document.querySelector("[data-language-toggle]");
  if (!button) return;
  closeLanguageMenu(); closeLanguageNotice(); closeDropdowns(); closeArrowColorPicker();
  // Only one top-bar popover at a time: the language list replaces an open Settings panel.
  if (UI.settings && !UI.settings.hidden) { setSettingsOpen(false); learningWorkspace?.settingsLayoutChanged(); }
  const menu = languageMenu();
  (button.closest(".app") || document.body).append(menu);
  UI.languageMenu = menu;
  button.setAttribute("aria-expanded", "true");
  positionLanguageMenu();
  menu.querySelector('[aria-checked="true"]')?.scrollIntoView?.({ block: "nearest" });
}
function closeLanguageMenu({ focus = false } = {}) {
  if (!UI.languageMenu) return;
  UI.languageMenu.remove();
  UI.languageMenu = null;
  const button = document.querySelector("[data-language-toggle]");
  button?.setAttribute("aria-expanded", "false");
  if (focus) button?.focus({ preventScroll: true });
  positionLanguageNotice();
}
// The list hangs below the flag, its right edge on the flag's right edge, and
// scrolls when the window is too short to show every language.
// The language list and notice open 12 px under the top bar, the same gap as the
// Settings panel (top: 64px under the 52 px bar).
function languagePopupTop(button) {
  return (button.closest(".topbar") || button).getBoundingClientRect().bottom + 12;
}
function positionLanguageMenu() {
  const menu = UI.languageMenu, button = document.querySelector("[data-language-toggle]");
  if (!menu || !button) return;
  const rect = button.getBoundingClientRect(), top = languagePopupTop(button);
  menu.style.top = top + "px";
  menu.style.right = Math.max(8, window.innerWidth - rect.right) + "px";
  menu.style.maxHeight = Math.max(120, window.innerHeight - top - 8) + "px";
}
// While the list is open, Escape closes it and the game keys close it and then do
// what they always do. Returns true when the key is used up here.
const GAME_NAVIGATION_KEYS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"];
function languageMenuKey(event) {
  if (!UI.languageMenu) return false;
  if (event.key === "Escape") { event.preventDefault(); closeLanguageMenu(); return true; }
  if (event.key === "Tab" || GAME_NAVIGATION_KEYS.includes(event.key)) closeLanguageMenu();
  return false;
}
// Switch the interface language in place. Nothing is reloaded, so the current
// game, analysis, layout and open panels stay exactly as they are. A language
// whose catalog is not loaded (see loadUiLanguage) shows English.
function applyUiLanguage(id) {
  const next = isSupportedLanguage(id) ? createTranslator(id).language : DEFAULT_LANGUAGE;
  if (next === i18n.language) return false;
  i18n = createTranslator(next);
  if (i18n.hasWorkspace) workspaceLocalization ||= createWorkspaceLocalization(document.body);
  if (workspaceLocalization) {
    workspaceLocalization.setLanguage(i18n);
    profileWorkspace?.refreshLanguage();
    if (sectionRail) placeSectionRail();
  }
  document.querySelector("[data-settings-toggle]")?.setAttribute("aria-label", settingsText("Settings"));
  updateLanguageToggle();
  closeLanguageNotice();
  // A list left open (a language followed from another tab) is written again in place.
  if (UI.languageMenu) { const scroll = UI.languageMenu.scrollTop; openLanguageMenu(); if (UI.languageMenu) UI.languageMenu.scrollTop = scroll; }
  // Engine explanations are worded in the language, so the shown one is written again.
  if (UI.review && S.positions?.length) renderReview();
  hideQTip();
  if (UI.settings && !UI.settings.hidden) renderSettings();
  return true;
}
// Loads the catalog, then switches. Resolves false (and stays English) when the
// catalog cannot be loaded; it never throws, so startup always continues.
// Only the latest request applies when choices arrive faster than catalogs load.
let uiLanguageRequest = 0;
async function loadUiLanguage(id) {
  const request = ++uiLanguageRequest;
  const loaded = isSupportedLanguage(id) && await loadLanguage(id);
  if (request !== uiLanguageRequest) return false;
  applyUiLanguage(loaded ? id : DEFAULT_LANGUAGE);
  return loaded;
}
// Resolves true when the translations notice was shown.
async function chooseUiLanguage(id) {
  if (!isSupportedLanguage(id)) return false;
  if (!await loadUiLanguage(id)) return false;
  try { await browserAPI.storage.local.set({ [LANGUAGE_STORAGE_KEY]: id }); }
  catch (error) { console.warn("[Chess Review] language choice could not be saved:", error); }
  return id !== DEFAULT_LANGUAGE && await offerLanguageNotice(id);
}
// The first time someone picks a language other than English, a small card says
// the translations are new and asks for help with clumsy ones. It sits left of the
// still open language list (under the flag when there is no room, or once the list
// closes), and dismissing it closes both. Each language shows it once
// (LANGUAGE_NOTICE_KEY); a language saved earlier, or one followed from another
// tab, never shows it.
const LANGUAGE_NOTICE_KEY = "languageNoticeSeen";
async function offerLanguageNotice(id) {
  let seen = [];
  try { seen = (await browserAPI.storage.local.get(LANGUAGE_NOTICE_KEY))?.[LANGUAGE_NOTICE_KEY] || []; } catch {}
  if (!Array.isArray(seen)) seen = [];
  if (seen.includes(id) || i18n.language !== id) return false;
  showLanguageNotice();
  try { await browserAPI.storage.local.set({ [LANGUAGE_NOTICE_KEY]: [...seen, id] }); }
  catch (error) { console.warn("[Chess Review] language notice could not be saved:", error); }
  return Boolean(UI.languageNotice);
}
function showLanguageNotice() {
  const button = document.querySelector("[data-language-toggle]");
  if (!button) return;
  closeLanguageNotice();
  const dismiss = () => closeLanguageNotice({ focus: true, menu: true });
  const notice = el("div", { class: "lang-notice", role: "dialog", "aria-labelledby": "languageNoticeTitle",
    "aria-describedby": "languageNoticeText", lang: i18n.language, translate: "no",
    onkeydown: event => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); dismiss(); } } },
    el("img", { class: "lang-notice-flag", src: "flags/" + currentLanguage().flag + ".svg", alt: "", width: 40, height: 30, draggable: "false" }),
    el("p", { class: "lang-notice-title", id: "languageNoticeTitle" }, i18n.t("language.notice.title")),
    el("p", { class: "lang-notice-text", id: "languageNoticeText" }, i18n.t("language.notice.body")),
    el("div", { class: "lang-notice-actions" },
      el("button", { type: "button", class: "lang-notice-english", "data-notice-action": "english",
        onclick: () => { dismiss(); chooseUiLanguage(DEFAULT_LANGUAGE); } }, i18n.t("language.notice.english")),
      el("button", { type: "button", class: "lang-notice-ok", "data-notice-action": "ok", onclick: dismiss }, i18n.t("language.notice.ok"))));
  (button.closest(".app") || document.body).append(notice);
  UI.languageNotice = notice;
  // Too narrow a window for the card beside the list: the list closes and the card hangs from the flag.
  const menu = UI.languageMenu?.getBoundingClientRect();
  if (menu?.width && menu.left - LANGUAGE_NOTICE_GAP - 8 < LANGUAGE_NOTICE_MIN_WIDTH) closeLanguageMenu();
  positionLanguageNotice();
  notice.querySelector(".lang-notice-ok").focus({ preventScroll: true });
}
// `menu` also closes the language list: the person is done with both.
function closeLanguageNotice({ focus = false, menu = false } = {}) {
  if (!UI.languageNotice) return;
  const hadFocus = UI.languageNotice.contains(document.activeElement);
  UI.languageNotice.remove();
  UI.languageNotice = null;
  if (menu) closeLanguageMenu();
  if (focus || hadFocus) document.querySelector("[data-language-toggle]")?.focus({ preventScroll: true });
}
const LANGUAGE_NOTICE_GAP = 10, LANGUAGE_NOTICE_MIN_WIDTH = 260;
function positionLanguageNotice() {
  const notice = UI.languageNotice, button = document.querySelector("[data-language-toggle]");
  if (!notice || !button) return;
  const menu = UI.languageMenu?.getBoundingClientRect();
  if (menu) {
    notice.style.top = menu.top + "px";
    notice.style.right = window.innerWidth - menu.left + LANGUAGE_NOTICE_GAP + "px";
    notice.style.maxWidth = Math.max(LANGUAGE_NOTICE_MIN_WIDTH, menu.left - LANGUAGE_NOTICE_GAP - 8) + "px";
    return;
  }
  const rect = button.getBoundingClientRect();
  notice.style.top = languagePopupTop(button) + "px";
  notice.style.right = Math.max(8, window.innerWidth - rect.right) + "px";
  notice.style.maxWidth = "";
}
// Another tab saved a language: follow it here.
function languageStorageChanged(changes, area) {
  if (area && area !== "local") return;
  const change = changes?.[LANGUAGE_STORAGE_KEY];
  if (!change || !isSupportedLanguage(change.newValue)) return;
  return loadUiLanguage(change.newValue);
}
// Visual comes first and is where Settings opens each time the workspace loads.
// The language is chosen from the flag beside the Settings button (languageToggle).
const SETTINGS_CATEGORIES = [
  {id:"visual", label:"Visual", icon:"palette", render:visualSettings},
  {id:"engine", label:"Engine", icon:"cpu", render:motorSettings},
  {id:"review", label:"Review & Coach", icon:"chat", render:reviewSettings},
  {id:"sound", label:"Sound", icon:"sound", render:soundSettings},
  {id:"developer", label:"Developer tools", icon:"code", render:developerSettings},
];
const settingsScroll = new Map();
function selectSettingsCategory(id) {
  if (!SETTINGS_CATEGORIES.some(category => category.id === id)) return;
  const changed = S.settingsTab !== id;
  settingsScroll.set(S.settingsTab, UI.settings.scrollTop);
  if (changed) for (const title of Object.keys(S.setOpen)) S.setOpen[title] = false;
  S.settingsTab = id;
  renderSettings(changed);
  UI.settings.scrollTop = settingsScroll.get(id) || 0;
  UI.settings.querySelector('.set-category .lib-dd-btn').focus({preventScroll:true});
}
function settingsCategoryPicker() {
  const field = ddField(S.settingsTab, SETTINGS_CATEGORIES.map(({id,label}) => [id,label]), selectSettingsCategory,
    (id, label) => {
      const category = SETTINGS_CATEGORIES.find(item => item.id === id);
      return el("span", {class:"set-category-choice"},
        el("span", {class:"set-category-icon", "aria-hidden":"true"}, icon(category.icon)),
        el("span", {class:"set-category-copy"}, el("span", {class:"set-category-name"}, label)));
    });
  field.classList.add('set-category');
  field.dataset.motion = S.settings.uiAnim === false ? 'off' : 'on';
  const button = field.querySelector('.lib-dd-btn'), menu = field.querySelector('.lib-dd-menu');
  button.querySelector('.set-category-copy')?.setAttribute('data-eyebrow', settingsText("Settings")); // CSS ::before label
  button.setAttribute('aria-label', settingsFormat("Settings category: {0}", settingsText(SETTINGS_CATEGORIES.find(category => category.id === S.settingsTab).label)));
  button.setAttribute('aria-haspopup', 'menu');
  button.setAttribute('aria-controls', 'settingsCategoryMenu');
  menu.id = 'settingsCategoryMenu'; menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', 'Settings categories');
  // The top layer keeps this overlay outside the scrolling panel's clipping bounds.
  if (menu.showPopover) menu.setAttribute('popover', 'manual');
  [...menu.children].forEach((option, index) => {
    const category = SETTINGS_CATEGORIES[index];
    option.dataset.category = category.id;
    option.setAttribute('role', 'menuitemradio');
    option.setAttribute('aria-checked', String(category.id === S.settingsTab));
    option.setAttribute('tabindex', '-1');
    option.setAttribute('aria-controls', 'settingsCategoryContent');
    option.append(el('span', {class:'set-category-check', 'aria-hidden':'true'}, category.id === S.settingsTab ? '✓' : ''));
  });
  field.addEventListener('focusout', event => {
    // During native pointer focus changes activeElement can briefly be body.
    // relatedTarget keeps the menu open while focus moves to one of its items.
    if (field.contains(event.relatedTarget)) return;
    field.classList.remove('open'); button.setAttribute('aria-expanded', 'false');
    field.querySelector('.lib-dd-menu[popover]')?.hidePopover();
  });
  return field;
}
function renderSettings(animate = false) {
  const category = SETTINGS_CATEGORIES.find(item => item.id === S.settingsTab) || SETTINGS_CATEGORIES[0];
  S.settingsTab = category.id;
  closeArrowColorPicker();
  const scroll = UI.settings.scrollTop; // keep scroll position when a setting changes
  const focusedBadgePicker = UI.settings.contains(document.activeElement) && document.activeElement.closest(".badge-symbol-dropdown")?.querySelector("[data-badge-picker]")?.dataset.badgePicker;
  const focusedSection = UI.settings.contains(document.activeElement) && document.activeElement.closest(".set-sect-head")?.querySelector("span")?.textContent;
  const activeSetting = UI.settings.contains(document.activeElement) ? document.activeElement.dataset.setting : null;
  const activeValue = document.activeElement?.dataset.value;
  const focusContext = node => ({section:node.closest(".set-section")?.querySelector(".set-sect-head span")?.textContent,
    row:node.closest(".set-row,.set-ctrl")?.querySelector(".set-lbl")?.textContent, text:node.textContent,
    kind:node.className.replace(/\bon\b/g, "").trim()});
  const activeButton = UI.settings.contains(document.activeElement) && document.activeElement.tagName === "BUTTON" ? focusContext(document.activeElement) : null;
  const content = category.render();
  content.id = 'settingsCategoryContent';
  content.classList.add('set-category-content');
  content.setAttribute('role', 'region'); content.setAttribute('aria-label', settingsFormat("{0} settings", settingsText(category.label)));
  content.dataset.enter = String(animate && S.settings.uiAnim !== false);
  [...content.children].forEach((child, index) => child.style.setProperty('--set-order', Math.min(index, 5)));
  const picker = settingsCategoryPicker();
  UI.settings.lang = i18n.language;
  i18n.localize(picker);
  i18n.localize(content);
  UI.settings.replaceChildren(picker, content);
  UI.settings.scrollTop = scroll;
  if (focusedBadgePicker) UI.settings.querySelector(`[data-badge-picker="${focusedBadgePicker}"]`)?.focus({ preventScroll: true });
  if (focusedSection) [...UI.settings.querySelectorAll(".set-sect-head")].find(head => head.querySelector("span")?.textContent === focusedSection)?.focus({ preventScroll: true });
  if (activeSetting) {
    const candidates = [...UI.settings.querySelectorAll("[data-setting]")].filter(node => node.dataset.setting === activeSetting);
    (candidates.find(node => node.classList.contains("lib-dd-btn")) || candidates.find(node => node.dataset.value === activeValue))?.focus({preventScroll:true});
  }
  else if (activeButton && !UI.settings.contains(document.activeElement)) {
    const matches = [...UI.settings.querySelectorAll("button")].filter(node => JSON.stringify(focusContext(node)) === JSON.stringify(activeButton));
    if(matches.length === 1)matches[0].focus({preventScroll:true});
  }
  positionSettings();
}
function positionSettings() {
  if (!UI.settings || UI.settings.hidden) return;
  const app=UI.canvas.closest('.app'),reference=UI.canvas.classList.contains('full-hd-reference');
  const chromeScale=reference?parseFloat(app.style.getPropertyValue('--reference-chrome-scale'))||1:1;
  let scale=chromeScale;
  if(reference){
    const currentScale=parseFloat(getComputedStyle(UI.settings).zoom)||1;
    const width=UI.settings.getBoundingClientRect().width/currentScale;
    const right=Math.max(0,...[...UI.canvas.querySelectorAll('.mod')]
      .filter(mod=>!mod.hidden&&getComputedStyle(mod).display!=='none')
      .map(mod=>mod.getBoundingClientRect().right));
    const available=window.innerWidth-right-24-12;
    // Fit the remaining desktop gutter independently of the growing panels.
    // Small windows retain the regular popover rather than illegible controls.
    if(width>0&&available>=width*.6)scale=Math.min(scale,available/width);
  }
  UI.settings.style.setProperty('--settings-scale',scale);
  // Fixed offsets are in the popover's zoomed coordinates; keep the screen inset constant.
  UI.settings.style.right = window.innerWidth <= 520 ? "" : 24/scale+"px";
  const picker = UI.settings.querySelector('.set-category.open');
  if (picker) positionSettingsDropdown(picker);
}
function setSettingsOpen(open) {
  UI.settings.hidden = !open;
  document.querySelector("[data-settings-toggle]")?.setAttribute("aria-expanded", String(open));
}
async function toggleSettings() {
  closeArrowColorPicker();
  closeDropdowns();
  setSettingsOpen(UI.settings.hidden);
  if (!UI.settings.hidden) renderSettings();
  learningWorkspace?.settingsLayoutChanged();
}

/* ---------------- Credits & attributions ----------------
   The legal disclaimer and third-party asset credits live here, behind the
   info button in the top bar — kept out of the way but one click from anywhere. */
const CREDITS = [
  {
    title: "Move classifier — Brilliant-Chess",
    by: "Delo (wdeloo); adapted for Chess Review. Copyright © 2025 Delo.",
    lic: "MIT",
    note: "Full copyright and licence notice in THIRD_PARTY_NOTICES.md.",
    href: "https://github.com/wdeloo/Brilliant-Chess",
  },
  {
    title: "Chess pieces — Cburnett",
    by: "Colin M.L. Burnett (“Cburnett”), distributed by Lichess.",
    lic: "GPLv2+",
    href: "https://github.com/lichess-org/lila/tree/master/public/piece/cburnett",
  },
  {
    title: "Chess pieces — Merida",
    by: "Armando Hernández Marroquín, distributed by Lichess.",
    lic: "GPLv2+",
    href: "https://github.com/lichess-org/lila/tree/master/public/piece/merida",
  },
  {
    title: "Move sounds",
    by: "Lichess sound set (lila)",
    lic: "Licensed",
    href: "https://github.com/lichess-org/lila/blob/master/LICENSE",
  },
  {
    title: "Stockfish 19 Lite (default)",
    by: "Lite single-threaded Stockfish.js 19.0.0 by Nathan Rugg (“nmrugg”), © 2026 Chess.com, LLC; lite network by sscg13; based on the Stockfish team's engine.",
    lic: "GPLv3",
    href: "https://github.com/nmrugg/stockfish.js/tree/v19.0.0",
  },
  {
    title: "Stockfish 18 NNUE",
    by: "NNUE build © Chess.com, LLC — distributed as JS/WASM via Nathan Rugg’s (“nmrugg”) Stockfish.js.",
    lic: "GPLv3",
    href: "https://github.com/nmrugg/stockfish.js/tree/v18.0.0",
  },
  {
    title: "Chess engine — upstream",
    by: "Official Stockfish by T. Romstad, M. Costalba, J. Kiiski, G. Linscott & contributors.",
    lic: "GPLv3",
    href: "https://github.com/official-stockfish/Stockfish",
  },
  {
    title: "Neural networks (NNUE)",
    by: "Stockfish team and network contributors; Stockfish 18's lite network by Linmiao Xu (“linrock”).",
    lic: "GPLv3",
    href: "https://tests.stockfishchess.org/nns",
  },
];
const CONTRIBUTORS = [
  { name: "aciokie", username: "aciokie", role: "Contributor" },
  { name: "neuroflowinfinix", username: "neuroflowinfinix", role: "Contributor" },
  { name: "Kristian Julsgaard", username: "Julsgaard", role: "Contributor" },
  { name: "Arthur Guedes", username: "arthurhguedes", role: "Contributor" },
  { name: "Thomas Murray", username: "MurrayThomas", role: "Contributor" },
  { name: "lautpuspa", username: "lautpuspa", role: "Contributor" },
  { name: "lightskip", username: "lightskip", role: "Contributor" },
  { name: "titiyi", username: "titiyi", role: "Contributor" },
  { name: "UnaiZelaia", username: "UnaiZelaia", role: "Contributor" },
  { name: "Kakashi21O", username: "Kakashi21O", role: "Contributor" },
  { name: "T-Julsgaard", username: "T-Julsgaard", role: "Creator & lead developer" },
];
// Authors of open and closed GitHub issues through #56. Contributors are credited above.
const ISSUE_REPORTERS = [
  "Lwies5170", "neuroflowinfinix", "R23RENNER", "T-Julsgaard", "titiyi",
  "Trsitamskull", "UnaiZelaia", "vivanotica", "Xyvir",
];
const REPO_URL = "https://github.com/T-Julsgaard/Chess-Review";
let _closeCredits = null;
function openCredits() {
  _closeCredits?.();
  const previousFocus = document.activeElement, app = document.querySelector(".app"), previousInert = !!app.inert;
  const close = () => { overlay.remove(); document.removeEventListener("keydown", onKey, true); app.inert = previousInert; _closeCredits = null; if(previousFocus?.isConnected)previousFocus.focus(); };
  const onKey = e => {
    if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); close(); }
    else if (e.key === "Tab") {
      const nodes = [...card.querySelectorAll("button,a[href]")], first = nodes[0], last = nodes[nodes.length-1];
      if (e.shiftKey && (document.activeElement === first || !card.contains(document.activeElement))) {e.preventDefault();last.focus();}
      else if (!e.shiftKey && document.activeElement === last) {e.preventDefault();first.focus();}
    } else if (e.key.startsWith("Arrow") || ["Home","End","f"].includes(e.key)) e.stopImmediatePropagation();
  };

  const contributors = el("section", { class: "credits-team", "aria-label": "Contributors & Maintainers" },
    el("h4", {}, "Contributors & Maintainers"),
    ...CONTRIBUTORS.map((person) =>
      el("a", { class: "credit-person", href: "https://github.com/" + person.username, target: "_blank", rel: "noopener noreferrer" },
        el("span", { class: "credit-title" }, person.name),
        el("span", { class: "credit-by" }, person.role),
      ),
    ),
  );
  const contributorLogins = new Set(CONTRIBUTORS.map(person => person.username.toLowerCase()));
  const reporters = ISSUE_REPORTERS.filter(username => !contributorLogins.has(username.toLowerCase()));
  const thanks = reporters.length ? el("section", { class: "credits-team credits-thanks", "aria-label": "Thanks to" },
    el("h4", {}, "Thanks to"),
    el("ul", { translate: "no" }, reporters.map(username =>
      el("li", {}, el("a", { href: "https://github.com/" + username, target: "_blank", rel: "noopener noreferrer" }, username)),
    )),
  ) : null;
  const entries = [...CREDITS].reverse().map((c) =>
    el("a", { class: "credit-row", href: c.href, target: "_blank", rel: "noopener noreferrer" },
      el("div", { class: "credit-main" },
        el("div", { class: "credit-title" }, c.title),
        el("div", { class: "credit-by" }, c.by),
        c.note ? el("div", { class: "credit-note" }, c.note) : null,
      ),
      el("span", { class: "credit-lic" }, c.lic),
    ),
  );

  // Prominent source-code link at the very top — the canonical answer to "how do I get the source".
  const sourceRow = el("a", { class: "credits-source", href: REPO_URL, target: "_blank", rel: "noopener noreferrer" },
    el("div", { class: "credit-main" },
      el("div", { class: "credit-title" }, "Source code on GitHub"),
      el("div", { class: "credit-by" }, "Free & open source (GPLv3)"),
    ),
    icon("share"),
  );

  const card = el("div", { class: "credits-card", role: "dialog", "aria-modal":"true", "aria-label": "Credits and attributions" },
    el("div", { class: "credits-head" },
      el("h3", {}, "Credits & attributions"),
      el("button", { type:"button", class: "icon-btn", "aria-label": "Close credits", onclick: close }, icon("close")),
    ),
    sourceRow,
    el("p", { class: "credits-disclaimer" },
      "Chess Review is an independent, unofficial tool. It is not affiliated with, endorsed by, " +
      "or sponsored by Chess.com or Lichess.",
      el("br"),
      "All trademarks belong to their respective owners."),
    el("div", { class: "credits-list" }, contributors, thanks, ...entries),
    el("div", { class: "credits-foot" },
      el("div", { class: "credits-foot-links" },
        el("a", { href: REPO_URL + "/blob/main/LICENSE", target: "_blank", rel: "noopener noreferrer" }, "Full license (GPLv3)"),
        " · ",
        el("a", { href: REPO_URL + "/blob/main/ATTRIBUTIONS.md", target: "_blank", rel: "noopener noreferrer" }, "All attributions"),
      ),
    ),
  );

  const overlay = el("div", { class: "credits-overlay", onclick: (e) => { if (e.target === overlay) close(); } }, card);
  document.body.append(overlay);
  app.inert = true; _closeCredits = close;
  document.addEventListener("keydown", onKey, true); card.querySelector("button").focus();
}
let _settingsWriteQueue = Promise.resolve();
function mergeSettingsPatch(base, patch, replaceKeys = [], path = "") {
  const result = { ...(base || {}) };
  for (const [key, value] of Object.entries(patch)) {
    if (["__proto__", "constructor", "prototype"].includes(key)) continue;
    const field = path ? path + "." + key : key;
    if (value === undefined) delete result[key];
    else if (value && typeof value === "object" && !Array.isArray(value) && !replaceKeys.includes(field)) {
      result[key] = mergeSettingsPatch(result[key], value, replaceKeys, field);
    } else result[key] = structuredClone(value);
  }
  return result;
}
// Persist only the user's deliberate edit. Other open reviews retain their active
// configuration until reloaded, so their cached analysis remains tied to that configuration.
function writeSettings(patch, replaceKeys = []) {
  patch = structuredClone(patch);
  const commit = async () => {
    const stored = await browserAPI.storage.local.get("settings");
    await browserAPI.storage.local.set({ settings: mergeSettingsPatch(stored.settings, patch, replaceKeys) });
  };
  const pending = navigator.locks?.request
    ? navigator.locks.request("chess-review-settings", commit)
    : (_settingsWriteQueue = _settingsWriteQueue.catch(() => {}).then(commit));
  pending.catch(error => console.warn("Settings save failed", error));
  return pending;
}
async function setSetting(key, value) {
  if (key === 'uiSetup') return applyUiSetup(value);
  const design = PANEL_DESIGNS.find(item => item.setting === key);
  if (design) value = panelDesign(design.panel, {[key]: value});
  if (key === "badgeTooltip") value = badgeLabelStyle(value);
  if (key === "badgeAppearance") value = Object.hasOwn(BADGE_APPEARANCES, value) ? value : "solid";
  if (key === "checkmateBadge") value = Object.hasOwn(CHECKMATE_BADGES, value) ? value : "slab";
  if (key === "badgeSymbols") value = cleanBadgeSymbols(value);
  const setupPatch = design && S.settings[key] !== value ? customUiSetupPatch() : {};
  S.settings[key] = value;
  await writeSettings({ [key]: value, ...setupPatch }, key === "badgeSymbols" ? ["badgeSymbols"] : []);
  applySettings();
  if (key === "reviewMode") { renderCoachAvatar(); paintBoard(); renderReview(); fitViewport(); }
  if (design?.panel.startsWith('accuracy')) { statsRefs = null; hideQTip(); renderStats(); if(key==='accuracyDesign')reflowAccuracy(accuracyLayoutExpanded()); }
  if (key === 'movesDesign') updateMovesDesign();
  if (key === 'engineDesign') renderEngineCurrent();
  if (key === 'engineAutoHeight') applyLayout();
  if (key === 'uiAnim' && S.settings.uiAnim === false) {
    finishCoachPresence();
    overviewReveal.stop();
    Object.values(phaseReveals).forEach(reveal => reveal.stop());
  }
  if (key === "pieceStyle") buildBoard();
  if (key === "mlStyle" || key === "badgeStyle") renderMoves();
  if (key === "evalView" || key === "graphStyle" || key === "barStyle" || key === "evalbarDesign" || key === "graphDesign" || key === "uiAnim") { renderEvalBar(); renderGraph(); }
  if (key === "bestArrow") renderBestArrow();
  if (key === "showThreat") renderThreatArrow();
  if (key === "bestArrowColor" || key === "threatArrowColor") refreshArrows();
  if (BADGE_SETTING_KEYS.includes(key)) refreshBadgeAppearance();
  if (key === "badgeTooltip") syncBoardBadgeLabel(true);
  if (UI.settings && !UI.settings.hidden) renderSettings();
}
async function applyUiSetup(value) {
  const setup = UI_SETUPS[value];
  if (!setup) return;
  if (value === 'custom') {
    await writeSettings(customUiSetupPatch());
    if (UI.settings && !UI.settings.hidden) renderSettings();
    return;
  }
  cancelPanelGesture?.();
  const patch = {uiSetup:value, uiSetupBase:value, ...setup.designs, evalView:'both', ...(value === 'modern' ? {modernEngineVersion:1,modernMovesVersion:1,modernGraphVersion:2,modernQualityVersion:1,modernAccuracyVersion:2} : {})};
  Object.assign(S.settings, patch);
  S.originalAccuracyExpanded = false; S.qbreakExpanded = false; S.accuracyPage = 0;
  statsRefs = null; hideQTip(); overviewReveal.stop();
  applySettings(); renderEvalBar(); renderGraph(); renderMoves(); renderStats(); renderEngineCurrent(); renderReview();
  const savedSettings = writeSettings(patch);
  await Promise.all([savedSettings, resetLayout()]);
  if (UI.settings && !UI.settings.hidden) renderSettings();
}
// Engine setting: save, discard the live engine (new build/options), and re-analyze.
let calibrationWarningPending = null;
function calibrationWarning(title, message, remainLabel, recommended = false) {
  if (calibrationWarningPending) return calibrationWarningPending;
  calibrationWarningPending = new Promise(resolve => {
    const previousFocus = document.activeElement;
    const finish = proceed => {
      overlay.remove(); document.removeEventListener("keydown", onKey, true);
      calibrationWarningPending = null; previousFocus?.focus(); resolve(proceed);
    };
    const revert = el("button", { type: "button", class: recommended ? "recommended" : "", onclick: () => finish(false) },
      el("span", { class: "calibration-warning-choice-label" }, remainLabel),
      recommended ? el("small", {}, "Recommended") : null);
    const proceed = el("button", { type: "button", onclick: () => finish(true) }, "Continue");
    const overlay = el("div", { class: "calibration-warning-overlay" },
      el("div", { class: "calibration-warning", role: "alertdialog", "aria-modal": "true",
        "aria-labelledby": "calibrationWarningTitle calibrationWarningContext", "aria-describedby": "calibrationWarningBody" },
      el("h3", { id: "calibrationWarningTitle" }, "Warning"),
      el("h4", { id: "calibrationWarningContext" }, title),
      el("p", { id: "calibrationWarningBody" }, message),
      el("div", { class: "calibration-warning-actions" }, revert, proceed)));
    const onKey = e => {
      if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); finish(false); }
      else if (e.key === "Tab") { e.preventDefault(); e.stopImmediatePropagation(); (document.activeElement === revert ? proceed : revert).focus(); }
      else if (e.key.startsWith("Arrow") || ["Home", "End", "f"].includes(e.key)) e.stopImmediatePropagation();
    };
    document.body.append(overlay); document.addEventListener("keydown", onKey, true); revert.focus();
  });
  return calibrationWarningPending;
}
// `warn: false` skips the calibration warnings, for a depth the user picked where it is labeled.
async function setEngineSetting(key, value, {warn = true} = {}) {
  if (key === 'ratingMode') cancelAdvancedStrength();
  if (key === 'engineLines' || key === 'classifyLines') value = normalizeEngineLineCount(value);
  const patch = {[key]: value};
  // Selecting analysis lines also selects the candidates shown in the evaluation panel.
  if (key === 'classifyLines') patch.engineLines = value;
  if (Object.entries(patch).every(([name, next]) => S.settings[name] === next)) return;
  if (warn && key === "engineDepth" && value !== 16 && S.settings.enginePath === "nnue" && S.settings.engineDepth === 16) {
    const proceed = await calibrationWarning("Change the calibrated depth?",
      "Our accuracy and estimated-rating calibration is built primarily around Stockfish 18 NNUE at depth 16. Other depths have less validation behind their review scores, so changing the depth may produce less reliable results. We recommend keeping depth 16 for the most consistent game reviews.", "Keep depth 16", true);
    if (!proceed) return;
  }
  const previous = {pgn:S.pgn, settingsKey:analysisSettingsKey(), bests:S.bests, evals:S.evals,
    engineBuild:S.engineFallbackBuild || S.activeEngineBuild};
  if (key === "enginePath") {
    strengthRequest = null;
    ratingEstimates.reset();
    statsRefs = null;
    hideQTip();
  }
  // A depth chosen in Settings replaces the open review's own depth, if it had one.
  if (key === "engineDepth") S.reviewDepth = null;
  Object.assign(S.settings, patch);
  await writeSettings(patch);
  if (key === "engineWorkers") {
    if (S.analyzing) scheduleReanalyze(true);
    if (UI.settings && !UI.settings.hidden) renderSettings();
    return;
  }
  if (Object.hasOwn(patch, 'engineLines')) {
    // A display-count change must not discard previously calculated candidates or scores.
    stopPanelPrecalculation();
    S.panelToken++; S._panelRequest = null;
    if (!S.analysisMode) { S.liveEngine?.cancelPending(); S.liveEngine?.stop(); }
    // Redraw Engine before the other panels: their layout passes measure Engine's
    // height for "Resize to fit lines", and must see the new number of rows.
    renderEngineCurrent();
    if (key === 'classifyLines') {
      statsRefs = null;
      hideQTip();
      computeDerived();
      if (S.analysisMode) classifyVariationMoves();
      paintBoard(); renderReview(); renderStats(); renderGraph(); renderMoves();
      if (!S.analyzing) saveToLibrary();
    }
    schedulePanelPrecalculation();
    renderEngineCurrent();
    if (S.analysisMode && S.variation) requestLiveEval();
    if (UI.settings && !UI.settings.hidden) renderSettings();
    return;
  }
  const lineKey = key === "engineLines" || key === "fastLines" || key === "fastAnalysis";
  const scoringBuild = S.analyzing ? S.evalEngines[0]?.buildKey : previous.engineBuild;
  const fixedProtocol = (["engineDepth","engineHash","engineSkill","classifyLines","ratingMode"].includes(key)
    && S.settings.enginePath === "sf19lite" && scoringBuild === "sf19lite"
    && (S.analyzing || reusableSf19Analysis(previous)))
    || (key === "ratingMode" && !S.analyzing && reusableRatingAnalysis(previous));
  if (!lineKey && !fixedProtocol) { S.engineFallbackBuild = null; S.activeEngineBuild = null; }
  resetLiveEngine();
  invalidateVariationEvals();
  // The helper engine (threat preview / practice judging) must also be rebuilt with the new
  // build/options, and any cached threat arrows recomputed.
  resetHelperEngine();
  S.threatCache.clear();
  // In analysis mode: reset the variation's cached evals, so they're recomputed with new options.
  if (S.analysisMode && S.variation) {
    requestLiveEval();
  }
  // Numerical scores use the fixed single-line protocol. Changing panel
  // options can refresh the alternatives without invalidating those scores.
  if (fixedProtocol) {
    if (["engineDepth","engineHash","engineSkill"].includes(key)) S._panelNeedsLive = true;
    computeDerived(); renderReview(); renderStats(); renderGraph(); renderMoves();
    if (!S.analyzing) saveToLibrary();
  } else if (!lineKey) scheduleReanalyze();
  renderEngineCurrent();
  if (UI.settings && !UI.settings.hidden) renderSettings();
}
function applySettings() {
  if (UI.canvas) UI.canvas.dataset.archiveMotion = S.settings.uiAnim === false ? "off" : "on";
  const r = document.documentElement;
  const dopamine = S.settings.reviewMode === "dopamine";
  r.dataset.reviewMode = dopamine ? "dopamine" : "normal";
  if (!dopamine || S.settings.uiAnim === false) reviewEffects.clear();
  // Only the dark theme is supported now — force it (also for old saved "light").
  S.settings.theme = "dark";
  r.setAttribute("data-theme", "dark");
  r.setAttribute("data-density", S.settings.density);
  const a = dopamine ? accentFromHex("#a78bfa") : S.settings.accent === "custom"
    ? accentFromHex(S.settings.accentCustom)
    : (ACCENTS[S.settings.accent] || ACCENTS["#7fb45f"]);
  r.style.setProperty("--accent", a.accent);
  r.style.setProperty("--accent-strong", a.strong);
  r.style.setProperty("--accent-ink", a.ink);
  const bt = S.settings.boardTheme === "custom"
      ? customBoardColors()
      : (BOARD_THEMES[S.settings.boardTheme] || BOARD_THEMES.maple);
  r.style.setProperty("--sq-light", bt[0]);
  r.style.setProperty("--sq-dark", bt[1]);
  r.style.setProperty("--badge-scale", S.settings.badgeScale ?? 1);
  r.style.setProperty("--ip-font", (S.settings.insightFont ?? 13) + "px");
  r.style.setProperty("--coord-size", (S.settings.coordSize ?? 12) + "px");
  r.classList.toggle("hide-coords", S.settings.showCoords === false);
  clearBoardArt(UI.boardWrap && UI.boardWrap.querySelector(".board"));
  for (const button of document.querySelectorAll(".review-entry-button")) {
    button.dataset.motion = S.settings.uiAnim === false ? "off" : "on";
  }
  applyBackground();
  learningWorkspace?.refreshSettings();
  syncSectionRail();
}
// Bundled background presets (relative to the extension's analysis page).
const BG_PRESETS = { slate: "backgrounds/bg-slate.webp" };
const BG_TILE_PX = { small: 240, medium: 440, large: 760 };
// Paint the chosen background on the .app shell. "color" paints an HSL tone (with a faint top
// vignette, like the original gradient); a preset/custom image is shown stretched ("cover") or
// repeated ("tile"). Anything unrecognised clears the inline image so the CSS gradient shows.
function applyBackground() {
  const app = document.querySelector(".app");
  if (!app) return;
  if (S.settings.reviewMode === "dopamine") {
    app.style.backgroundImage = "radial-gradient(ellipse at 30% 0%, #221735, #0e0e16 70%)";
    app.style.backgroundSize = "cover";
    return;
  }
  if (S.settings.bg === "color") {
    const h = S.settings.bgHue ?? DEFAULT_SETTINGS.bgHue, s = S.settings.bgSat ?? DEFAULT_SETTINGS.bgSat, l = S.settings.bgLight ?? DEFAULT_SETTINGS.bgLight;
    // base tone at the bottom, ~5% lighter toward the top edge for a subtle sense of depth
    app.style.backgroundImage = `radial-gradient(120% 80% at 50% -10%, hsl(${h} ${s}% ${Math.min(100, l + 5)}%), hsl(${h} ${s}% ${l}%) 60%)`;
    app.style.backgroundSize = app.style.backgroundRepeat = app.style.backgroundPosition = "";
    return;
  }
  // "Dark" — a fixed near-black tone (no image file; replaces the old "Dark oak" preset).
  if (S.settings.bg === "olive") {
    app.style.backgroundImage = "radial-gradient(120% 80% at 50% -10%, #141414, #0a0a0a 60%)";
    app.style.backgroundSize = app.style.backgroundRepeat = app.style.backgroundPosition = "";
    return;
  }
  const url = S.settings.bg === "custom" ? (S.settings.bgCustom || null) : BG_PRESETS[S.settings.bg] || null;
  if (!url) {
    app.style.backgroundImage = app.style.backgroundSize = app.style.backgroundRepeat = app.style.backgroundPosition = "";
    return;
  }
  app.style.backgroundImage = `url("${url}")`;
  if (S.settings.bgFit === "tile") {
    const w = BG_TILE_PX[S.settings.bgTile] || BG_TILE_PX.medium;
    app.style.backgroundSize = w + "px auto";   // keep the image's aspect ratio while repeating
    app.style.backgroundRepeat = "repeat";
    app.style.backgroundPosition = "top left";
  } else {
    app.style.backgroundSize = "cover";
    app.style.backgroundRepeat = "no-repeat";
    app.style.backgroundPosition = "center";
  }
}
// Custom upload: read an image file as a data URL, store it, and switch to it.
function uploadBackground() {
  const inp = el("input", { type: "file", accept: "image/png,image/jpeg,image/webp,image/gif,image/avif,image/bmp", style: { display: "none" } });
  inp.addEventListener("change", () => {
    const f = inp.files && inp.files[0];
    if (!f) { inp.remove(); return; }
    if (f.size > 25 * 1024 * 1024) { toast("That image is very large (>25 MB) — try a smaller one."); inp.remove(); return; }
    const rd = new FileReader();
    rd.onload = async () => {
      S.settings.bgCustom = String(rd.result);
      S.settings.bg = "custom";
      await writeSettings({ bgCustom: S.settings.bgCustom, bg: S.settings.bg });
      applySettings();
      if (UI.settings && !UI.settings.hidden) renderSettings();
    };
    rd.onerror = () => toast("Couldn't read that image.");
    rd.readAsDataURL(f);
    inp.remove();
  });
  document.body.append(inp);
  inp.click();
}
// Current boards use flat colors only. Clear image-based styling left by older versions.
function clearBoardArt(boardEl) {
  if (!boardEl) return;
  boardEl.classList.remove("cc-board");
  boardEl.style.backgroundImage = "";
  boardEl.style.backgroundSize = "";
}

/* ---------------- Practice your mistakes ----------------
   Replays the game and stops at every position where YOU (S.meSide) blundered/mistook/missed,
   asking you to find the stored best move. Other moves fail immediately without another search.
   Between solves it fast-rolls through the intervening moves rather
   than teleporting, so you keep the thread of the game. */
function practiceSpots() {
  const out = [];
  for (let i = 1; i <= S.total; i++) {
    if (S.positions[i].color !== S.meSide) continue;
    const cls = S.classif[i];
    if ((cls === "blunder" || cls === "mistake" || cls === "miss")
        && S.bests[i - 1] && S.bests[i - 1].lines && S.bests[i - 1].lines.length) out.push(i);
  }
  return out;
}
function startPractice() {
  if (S.analyzing || S.practice) return false;
  const spots = practiceSpots();
  if (!spots.length) return false;
  pauseBackgroundAnalysis();
  if (S.analysisMode) exitAnalysis();
  if (S.autoTimer) { clearInterval(S.autoTimer); S.autoTimer = null; }
  S.practice = { spots, i: 0, solving: false, busy: false, rolling: false, rollT: null, advancing: false };
  S.selectedSq = null;
  renderStats();
  // Replay from wherever the user currently is to the first mistake — forward if it's ahead,
  // backward if they've already moved past it (no more fixed jump near the opening).
  practiceRoll(spots[0] - 1, practiceEnterSolve);
}
function clearDemoTimers() {
  const p = S.practice; if (!p || !p.demoT) return;
  for (const t of p.demoT) clearTimeout(t);
  p.demoT = [];
}
function removeMoveCallout() {
  const co = UI.boardWrap && UI.boardWrap.querySelector(".move-callout");
  if (co) co.remove();
}
function clearPracticeResult() {
  if (!S.practice?.resultBadge) return;
  const square = sqByName[S.practice.resultBadge.square];
  S.practice.resultBadge = null;
  square?.classList.remove('has-badge');
  square?.querySelectorAll('.puzzle-result-badge').forEach(n => n.remove());
}
function exitPractice() {
  if (!S.practice) return;
  _cancelPromotion?.();
  if (S.practice.rollT) clearTimeout(S.practice.rollT);
  clearDemoTimers();
  S.practice = null;
  S.practiceHint = null;
  S.selectedSq = null;
  removeMoveCallout();
  renderStats(); paintBoard(); renderEvalBar(); renderPlayers();
  renderControls(); renderReview(); renderMoves(); renderGraph(); renderEngineCurrent();
}
function finishPractice() {
  markCurrentSolved();   // every mistake re-solved → this game is now "solved"
  exitPractice();
}
// Mark the current game as solved in the library (after completing its practice).
function markCurrentSolved() {
  const id = currentGameId();
  return updateLibrary(library => library.map(rec => rec.id === id ? { ...rec, solved: true } : rec));
}
// Replay roll timing. Short rolls tick at a steady ROLL_STEP; longer ones start at that pace and
// speed up gradually so the whole roll (lead-in included) never takes more than ~3 seconds.
const ROLL_LEAD = 240, ROLL_STEP = 95, ROLL_TOTAL = 3000, ROLL_MIN_TICK = 16, ROLL_SOUND_GAP = 60;
// times[k] = ms after the first ply lands at which the (k+1)-th ply lands; times[n] = arrival.
function practiceRollTimes(n) {
  const budget = ROLL_TOTAL - ROLL_LEAD;
  let r = 1;
  if (n * ROLL_STEP > budget) {
    // Geometric speed-up: ROLL_STEP · (1 − rⁿ) / (1 − r) = budget, solved for r in (0, 1).
    let lo = 0, hi = 1;
    for (let i = 0; i < 50; i++) {
      const mid = (lo + hi) / 2;
      if (ROLL_STEP * (1 - mid ** n) / (1 - mid) > budget) hi = mid; else lo = mid;
    }
    r = lo;
  }
  const times = [0];
  for (let k = 0, d = ROLL_STEP; k < n; k++, d *= r) times.push(times[k] + d);
  return times;
}
// Replay roll: step from the CURRENT position to `target`, forward or backward, playing the
// move tick each step (lightweight renders only, so it stays snappy). Calls done() on arrival.
// When the steps get faster than a frame, several plies land per tick so the timing still holds.
function practiceRoll(target, done) {
  const p = S.practice; if (!p) return;
  p.solving = false; p.rolling = true;
  target = Math.max(0, Math.min(S.total, target));
  paintBoard(); renderEvalBar(); renderMoves(); renderGraph(); renderControls(); renderReview();
  if (S.idx === target) { p.rolling = false; done(); return; }
  const from = S.idx, dir = target > from ? 1 : -1, n = Math.abs(target - from);
  const times = practiceRollTimes(n);
  // Virtual clock (what we asked the timers for) or real time, whichever is further along: a late
  // timer then skips ahead instead of stretching the roll.
  let clock = 0, startedAt = 0, lastSound = -Infinity;
  const tick = () => {
    if (S.practice !== p) return;
    const elapsed = Math.max(clock, performance.now() - startedAt);
    let landed = 0;
    while (landed <= n && times[landed] <= elapsed) landed++;
    const idx = from + dir * Math.min(landed, n);
    if (S.idx !== idx) {
      S.idx = idx;
      paintBoard(); renderEvalBar(); renderMoves(); renderGraph();
      if (elapsed - lastSound >= ROLL_SOUND_GAP) { playMoveSound(S.idx); lastSound = elapsed; }
    }
    if (landed > n) { p.rolling = false; done(); return; }
    clock = Math.max(elapsed + ROLL_MIN_TICK, times[landed]);
    p.rollT = setTimeout(tick, clock - elapsed);
  };
  p.rollT = setTimeout(() => { startedAt = performance.now(); tick(); }, ROLL_LEAD);
}
// We've rolled to the position right before the mistake. Reset per-spot state and replay the
// actual wrong move (so the player remembers what they did) before handing control over.
function practiceEnterSolve() {
  const p = S.practice; if (!p) return;
  const solvePos = p.spots[p.i] - 1;
  clearDemoTimers(); removeMoveCallout();
  S.idx = solvePos;
  p.solving = false; p.busy = false; p.fails = 0; p.hinted = false; p.advancing = false; p.demoing = true;
  p.explained = null;
  p.demoT = [];
  S.selectedSq = null;
  S.practiceHint = null;
  paintBoard(); renderEvalBar(); renderPlayers(); renderMoves(); renderGraph();
  renderControls(); renderReview(); renderEngineCurrent();
  practiceDemo(solvePos);
}
// Replay the mistake: pause, play the wrong move (with its category shown on the board),
// flag it as wrong (buzz + red flash), then put the piece back and let the player guess.
function practiceDemo(solvePos) {
  const p = S.practice; if (!p) return;
  const spot = solvePos + 1;
  const mv = S.positions[spot];
  if (!mv || !mv.from || !mv.to) { practiceBeginSolve(solvePos); return; } // nothing to show
  p.demoT.push(setTimeout(() => {
    if (!S.practice) return;
    S.idx = spot;                          // show the position after the wrong move (badge + tint)
    paintBoard(); renderEvalBar(); renderMoves(); renderGraph(); renderControls(); renderReview();
    if (S.settings.moveAnim) animatePly(mv, S.positions[solvePos].fen);
    p.demoT.push(setTimeout(() => {
      if (!S.practice) return;
      flashSquares([mv.from, mv.to], "bad");   // signal it was a mistake
      buzzBoard();
      playWrongSound();                        // the same "wrong" cue as a failed attempt, once
      p.demoT.push(setTimeout(() => {
        if (!S.practice) return;
        removeMoveCallout();
        S.idx = solvePos;
        practiceBeginSolve(solvePos);          // piece back → the player's turn to find better
      }, 780));
    }, 760));
  }, 650));
}
function practiceBeginSolve(solvePos) {
  const p = S.practice; if (!p) return;
  S.idx = solvePos;
  p.solving = true; p.demoing = false; p.busy = false;
  p.resultBadge = null;
  S.selectedSq = null; S.practiceHint = null;
  paintBoard(); renderEvalBar(); renderPlayers(); renderMoves(); renderGraph();
  renderControls(); renderReview(); renderEngineCurrent();
  // Hint pressed (once or twice) before it was our turn.
  if (p.hintQueued) { const steps = +p.hintQueued; p.hintQueued = false; for (let k = 0; k < steps; k++) showPracticeHint(); }
}
function practiceAdvance() {
  if (learningWorkspace || profileOwnsBoard()) { deferredPracticeAdvance = true; return; }
  const p = S.practice; if (!p) return;
  p.i++;
  p.solving = false;
  p.advancing = true;   // keep the "✓ Correct! Moving on…" message during the roll to the next spot
  S.practiceHint = null;
  if (p.i >= p.spots.length) { finishPractice(); return; }
  practiceRoll(p.spots[p.i] - 1, practiceEnterSolve);   // roll from where we are to the next mistake
}
// Flash the from/to squares green (good) or red (bad) as quick feedback.
const practiceFlashTimers = new WeakMap();
function flashSquares(names, kind) {
  const cls = kind === "good" ? "flash-good" : "flash-bad";
  const squares = names.map(n => sqByName[n]).filter(Boolean);
  for (const sq of squares) {
    clearTimeout(practiceFlashTimers.get(sq));
    sq.classList.remove("flash-good", "flash-bad");
  }
  // Repeated attempts on the same squares must replay the fade from its start.
  if (squares.length) void squares[0].offsetWidth;
  for (const sq of squares) {
    sq.classList.add(cls);
    practiceFlashTimers.set(sq, setTimeout(() => {
      sq.classList.remove(cls); practiceFlashTimers.delete(sq);
    }, 680));
  }
}
// Short "buzz" on the board to make a rejected move feel like a wrong answer (instead of the
// piece just silently snapping back). The class is removed once the keyframes finish.
const practiceBuzzTimers = new WeakMap();
function buzzBoard() {
  const board = UI.boardWrap && UI.boardWrap.querySelector(".board");
  if (!board) return;
  clearTimeout(practiceBuzzTimers.get(board));
  board.classList.remove("buzz");
  void board.offsetWidth;             // restart the animation if it's still mid-buzz
  board.classList.add("buzz");
  practiceBuzzTimers.set(board, setTimeout(() => {
    board.classList.remove("buzz"); practiceBuzzTimers.delete(board);
  }, 420));
}
// Reveal the answer for the current practice spot in two steps: the first press lights up the
// piece to move, the second also draws the arrow to its target square.
// Pressed while the board is still rolling, replaying the mistake or celebrating a solve, the
// hint is queued (up to both steps) and shown the moment the (next) position is the player's to solve.
function showPracticeHint() {
  const p = S.practice; if (!p) return;
  if (!p.solving) { p.hintQueued = Math.min(2, (+p.hintQueued || 0) + 1); renderControls(); return; }
  if (S.practiceHint?.level >= 2) return;
  const solvePos = p.spots[p.i] - 1;
  const best = S.bests[solvePos];
  const uci = best && best.bestmove;
  if (!uci) { toast("No hint available for this position."); return; }
  p.hinted = true;
  S.practiceHint = { from: uci.slice(0, 2), to: uci.slice(2, 4), level: S.practiceHint ? 2 : 1 };
  paintBoard(); renderControls(); renderReview();
}
// Paint the practice hint (called from paintBoard so it survives re-renders). The first step just
// lights up the square of the PIECE to move — same red highlight as a right-clicked square — so it
// points you at the piece without giving it all away. The second step's arrow is drawn by renderBestArrow.
function renderPracticeHint() {
  for (const sq of Object.values(sqByName)) sq.classList.remove("hint-from");
  const h = S.practiceHint; if (!h) return;
  if (sqByName[h.from]) sqByName[h.from].classList.add("hint-from");
}
// After a correct answer: the plain pause before the next mistake, and the reading time an
// explanation gets instead (longer text waits longer, within these bounds).
const PRACTICE_ADVANCE_MS = 1300;
const PRACTICE_READ_BASE_MS = 2000, PRACTICE_READ_MIN_MS = 3000, PRACTICE_READ_MAX_MS = 10000, PRACTICE_READ_MS_PER_CHAR = 75;
const PRACTICE_EXPLANATION_CHARS = 104;   // the explanations' own two-line budget
// Why the practice answer works, from Engine explanations (null while they are off). The answer's
// own reason comes first; when the engine can only rate it ("Stockfish's top move"), the
// explanation of the original mistake says why a better move was needed. Static, no search.
function practiceExplanation(solvePos, afterFen) {
  if (!engineExplanationsEnabled()) return null;
  const spot = solvePos + 1, beforeFen = S.positions[solvePos].fen;
  const pv = explanationPv(S.bests[solvePos]);
  const line = String(pv || "").trim().split(/\s+/);
  const before = S.evals[solvePos], mover = beforeFen.split(" ")[1];
  // The answer keeps the position's evaluation; a mate it delivers comes one move closer.
  const after = Number.isFinite(before?.mate) && before.mate !== 0 && (before.mate > 0) === (mover === "w")
    ? { mate: before.mate - Math.sign(before.mate) } : before;
  let explanation = explainMove({
    beforeFen, afterFen, category: "best",
    earlierFens: S.positions.slice(Math.max(0, solvePos - 12), solvePos).map(position => position.fen),
    viewerSide: S.playerKnown === true ? S.meSide : null,
    beforeScore: before, afterScore: after,
    beforePv: pv, afterPv: line[0] === S.bests[solvePos]?.bestmove ? line.slice(1).join(" ") || null : null,
    workspace: i18n.workspace, language: i18n.explanations,
  }), mistake = false;
  if (!explanation || explanation.generic) {
    const why = playedMoveExplanation(spot);
    if (why?.summary) { explanation = why; mistake = true; }
  }
  if (!explanation?.summary) return null;
  const withDetail = explanation.detail && explanation.summary.length + 1 + explanation.detail.length <= PRACTICE_EXPLANATION_CHARS;
  const plain = parts => parts.map(part => ({ text: part.text }));
  const parts = plain([...explanation.summaryParts, ...(withDetail ? [{ text: " " }, ...explanation.detailParts] : [])]);
  const shorter = (explanation.shorter || []).map(plain);
  const text = parts.map(part => part.text).join("");
  const cls = S.classif[spot], san = S.positions[spot].san || "";
  const assessment = mistake ? categoryText(COMMENT_PHRASE[cls] ? COMMENT_PHRASE[cls](san) : `${san}.`) : "";
  const delay = Math.min(PRACTICE_READ_MAX_MS, Math.max(PRACTICE_READ_MIN_MS,
    PRACTICE_READ_BASE_MS + PRACTICE_READ_MS_PER_CHAR * (text.length + assessment.length)));
  return { key: "practice:" + spot + ":" + text, spot, mistake, assessment, text, parts, shorter, delay,
    started: performance.now(), written: false };
}
// The explanation under "✓ Correct!", plus a thin bar that runs out when practice moves on.
// A re-render keeps the bar's place instead of restarting it.
function renderPracticeExplanation(why) {
  const nodes = [];
  if (why.mistake) {
    const cls = S.classif[why.spot];
    nodes.push(el("div", { class: "ip-assessment-row practice-mistake" },
      QUALITY[cls] ? gradeBadge(cls, S.moveGrades[why.spot], "ip-badge") : null,
      el("div", { class: "ip-assessment" }, why.assessment)));
  }
  const text = el("div", { class: "ip-text practice-explanation" });
  writeFittedExplanation(text, why.text, { key: why.key, fresh: !why.written, parts: why.parts, shorter: why.shorter });
  why.written = true;
  const elapsed = Math.min(why.delay, performance.now() - why.started);
  nodes.push(text, el("div", { class: "practice-read-timer", "aria-hidden": "true",
    style: { "--practice-read": why.delay + "ms", "--practice-read-elapsed": -elapsed + "ms" } }));
  return nodes;
}
// Compare the complete move, including promotion, with the stored answer.
function judgePass(solvePos, userUci) {
  return S.bests[solvePos]?.bestmove === userUci;
}
async function practiceAttempt(from, to, promotion = "q") {
  const p = S.practice;
  if (!p || !p.solving || p.busy) return;
  const solvePos = p.spots[p.i] - 1;
  const fen = S.positions[solvePos].fen;
  let c, mv;
  try { c = new Chess(fen); mv = c.move({ from, to, promotion }); } catch { mv = null; }
  if (!mv) { S.selectedSq = null; renderSelection(); return; }
  const userUci = mv.from + mv.to + (mv.promotion || "");
  if (judgePass(solvePos, userUci)) {
    p.resultBadge = null;
    UI.boardWrap.querySelectorAll('.puzzle-result-badge').forEach(n => {n.parentElement.classList.remove('has-badge');n.remove();});
    p.solving = false;              // lock out further attempts until the next spot
    S.practiceHint = null;
    renderPracticeHint(); renderBestArrow();   // remove the tint and arrow before the success flash can fade
    S.selectedSq = null; renderSelection();
    // Visually play the correct move so the piece lands on its square and STAYS there for a beat
    // — confirming the answer instead of snapping straight back.
    // A Chess960 castle is recorded king-to-rook; the king itself lands on kingTo.
    const kingTo = mv.kingTo || mv.to;
    const fromSq = sqByName[mv.from], toSq = sqByName[kingTo];
    if (fromSq && toSq) {
      const pieceAt = sq => sq.querySelector(".piece, .piece-svg, .piece-img");
      // Castling: the rook must move too — slide both so the full castle plays out instead of
      // leaving the rook stranded. Pick both up first: in Chess960 one may land where the other stood.
      const rfSq = mv.rookFrom && sqByName[mv.rookFrom], rtSq = mv.rookTo && sqByName[mv.rookTo];
      const pieceEl = pieceAt(fromSq), rookEl = rfSq && rtSq ? pieceAt(rfSq) : null;
      pieceEl?.remove(); rookEl?.remove();
      toSq.querySelectorAll(".piece, .piece-svg, .piece-img, .sq-badge").forEach((n) => n.remove());
      if (mv.promotion) toSq.append(makePiece(mv.promotion,mv.color));
      else if (pieceEl) toSq.append(pieceEl);
      if (rookEl) {
        rtSq.querySelectorAll(".piece, .piece-svg, .piece-img").forEach((n) => n.remove());
        rtSq.append(rookEl);
        if (S.settings.moveAnim) { animateMove(mv.from, kingTo); animateMove(mv.rookFrom, mv.rookTo); }
      }
      // Confirm the puzzle outcome without assigning an engine review grade.
      toSq.classList.add("has-badge");
      toSq.append(puzzleResultBadge(document, "correct"));
    }
    flashSquares([mv.from, kingTo], "good");
    playSanSound(mv.san);
    playPuzzleSuccess();
    // With Engine explanations on, Insights says why the answer works and the next mistake
    // waits until there has been time to read it.
    p.explained = practiceExplanation(solvePos, c.fen());
    renderControls(); renderReview();
    setTimeout(() => { if (S.practice === p) practiceAdvance(); }, p.explained ? p.explained.delay : PRACTICE_ADVANCE_MS);
  } else {
    const result = p.resultBadge = {solvePos, square:mv.from, status:"incorrect"};
    setTimeout(() => {
      if (S.practice === p && p.resultBadge === result) clearPracticeResult();
    }, 1000);
    p.fails = (p.fails || 0) + 1;
    S.selectedSq = null; paintBoard(); renderControls(); renderReview();
    flashSquares([mv.from, mv.to], "bad");
    buzzBoard();
    playWrongSound();
  }
}

/* ---------------- Library (left hover-sidebar) ----------------
   Every fully-analyzed game is saved to browserAPI.storage.local under "library". The sidebar
   lives off the left edge and slides in on hover; games can be sorted (recent / your accuracy /
   opponent rating) and filtered (result, time class). Clicking a game re-opens it for analysis. */
// Preserve existing PGN-based library IDs.
function simpleHash(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
// "win" / "loss" / "draw" / "" from the result, relative to the user's side.
function myResult() {
  const res = S.players[S.meSide].result;
  if (res === "1-0") return S.meSide === "w" ? "win" : "loss";
  if (res === "0-1") return S.meSide === "b" ? "win" : "loss";
  if (res && res.includes("1/2")) return "draw";
  return "";
}
// Normalize the game's time class to Bullet / Blitz / Rapid / Classical / Daily.
function gameType() {
  const tc = (S.meta && S.meta.timeClass) || "";
  if (tc) return tc.charAt(0).toUpperCase() + tc.slice(1);
  const base = parseInt((S.headers.TimeControl || "").toString().split("+")[0], 10);
  if (!isNaN(base)) {
    if (base < 180) return "Bullet";
    if (base < 600) return "Blitz";
    if (base < 1800) return "Rapid";
    return "Classical";
  }
  return "";
}
function currentGameId({pgn, meta} = S) {
  return (meta && (meta.gameId || meta.libraryId)) || ("pgn:" + simpleHash(pgn || ""));
}

// A review analyzed at a depth of its own (an import at another depth) keeps that depth: it is
// scored, saved and reopened at it. Every other review uses the Engine depth setting.
function validReviewDepth(depth) { return Number.isInteger(depth) && depth >= 1 && depth <= 40 ? depth : null; }
function reviewDepth() { return S.reviewDepth ?? S.settings.engineDepth; }
function scoringSettingsSnapshot() {
  return {...S.settings, engineDepth: reviewDepth(), classifyLines: 1};
}
function analyzedSettings() {
  const settings = {...S.settings, engineDepth: reviewDepth()};
  return Object.fromEntries(["enginePath","engineDepth","engineHash","engineSkill","classifyLines"].map(key => [key,settings[key]]));
}
function analysisSettingsKey() {
  const settings = scoringSettingsSnapshot();
  return JSON.stringify(["public-scoring-v4", CALIB?.version, CALIB?.context?.sf19?.candidateVersion, settings.ratingMode, settings.enginePath, settings.engineDepth, settings.classifyLines,
    settings.engineHash, settings.engineSkill]);
}

function reusableSf19Analysis(saved) {
  if (S.settings.enginePath !== "sf19lite" || saved?.engineBuild !== "sf19lite"
    || saved.pgn !== S.pgn || !completeAnalysis(saved, S.total + 1)
    || !scoringEvidenceComplete(saved.bests, S.total, CALIB)) return false;
  let previous, current;
  try { previous = JSON.parse(saved.settingsKey); current = JSON.parse(analysisSettingsKey()); } catch { return false; }
  if (!Array.isArray(previous) || previous.length !== current.length
    || [0,1,2,4].some(i => previous[i] !== current[i])) return false;
  const expectedContext = S.positions[0].fen === new Chess().fen() ? CALIB.context.sf19.candidateVersion : null;
  const wdl = score => Array.isArray(score?.wdl) && score.wdl.length === 3
    && score.wdl.every(n => Number.isInteger(n) && n >= 0) && score.wdl.reduce((a,b)=>a+b,0) === 1000;
  return saved.bests.slice(0,S.total).every(root => root.calibration.contextVersion === expectedContext
    && root.ratingEvidence?.candidateVersion === CALIB.movesOnly.sf19.candidateVersion
    && root.ratingEvidence.bestmove === root.bestmove && wdl(root.ratingEvidence.best) && wdl(root.ratingEvidence.played));
}

// The rating mode only changes how a finished review's evidence is summarized, so switching
// recalculates instead of re-analyzing. The exception is Moves only on Stockfish 18: games with
// supported peers skip its extra per-move rating search, which must then still be run.
function reusableRatingAnalysis(saved) {
  if (saved?.pgn !== S.pgn || !completeAnalysis(saved, S.total + 1)
    || !scoringEvidenceComplete(saved.bests, S.total, CALIB)) return false;
  let previous, current;
  try { previous = JSON.parse(saved.settingsKey); current = JSON.parse(analysisSettingsKey()); } catch { return false; }
  // Index 3 of the settings key is the rating mode; everything else must match.
  if (!Array.isArray(previous) || previous.length !== current.length
    || previous.some((value, i) => i !== 3 && value !== current[i])) return false;
  return ratingEvidenceComplete(S.positions, saved.bests, S.players, S.settings.ratingMode, CALIB);
}
function completeAnalysis(saved, count) {
  return !!saved && Array.isArray(saved.bests) && saved.bests.length === count
    && saved.bests.every(Boolean) && Array.isArray(saved.evals) && saved.evals.length === count
    && saved.evals.every(e => e && (Number.isFinite(e.cp) || Number.isFinite(e.mate)));
}

function canRestoreAnalysis(saved) {
  return completeAnalysis(saved, S.total + 1) && saved.pgn === S.pgn
    && (!saved.engineBuild || Object.hasOwn(ENGINE_BUILDS, saved.engineBuild))
    && (saved.settingsKey === analysisSettingsKey() || reusableSf19Analysis(saved)
      || (saved.engineBuild === 'nnue' && S.settings.enginePath === 'nnue' && reusableRatingAnalysis(saved)))
    && scoringEvidenceComplete(saved.bests, S.total, CALIB)
    && ratingEvidenceComplete(S.positions, saved.bests, S.players, S.settings.ratingMode, CALIB);
}

let _libraryWriteQueue = Promise.resolve();
const _libraryCleanup = new Set();
const _pendingReviewSaves = new Map();
const _savingReviewSnapshots = new WeakMap();
let _reviewSaveRetry = null;
let _reviewSaveWarning = false;
function warnUnsavedReview(event) { if (_pendingReviewSaves.size) { event.preventDefault(); event.returnValue = ""; } }
function renderReviewSaveStatus() {
  if (_pendingReviewSaves.size && !_reviewSaveWarning) { window.addEventListener("beforeunload", warnUnsavedReview); _reviewSaveWarning = true; }
  if (!_pendingReviewSaves.size && _reviewSaveWarning) { window.removeEventListener("beforeunload", warnUnsavedReview); _reviewSaveWarning = false; }
  if (!UI.saveStatus) return;
  const failures = [..._pendingReviewSaves.values()].filter(snapshot => snapshot.failed);
  const hadFocus = UI.saveStatus.contains(document.activeElement);
  UI.saveStatus.hidden = failures.length === 0;
  if (!failures.length) {
    UI.saveStatus.replaceChildren();
    if (hadFocus) UI.controls?.querySelector("button")?.focus({preventScroll:true});
    return;
  }
  const busy = !!_reviewSaveRetry || failures.some(snapshot => _savingReviewSnapshots.has(snapshot));
  if (!UI.saveStatus.firstChild) UI.saveStatus.append(el("span"), el("button", {type:"button", onclick:retryReviewSaves}));
  UI.saveStatus.firstChild.textContent = failures.length === 1 ? "1 review has not been saved." : failures.length + " reviews have not been saved.";
  const retry = UI.saveStatus.querySelector("button");
  retry.textContent = busy ? "Saving…" : "Retry saving";
  retry.setAttribute("aria-disabled", String(busy));
}
async function retryReviewSaves() {
  if (_reviewSaveRetry) return _reviewSaveRetry;
  _reviewSaveRetry = (async () => { for (const snapshot of [..._pendingReviewSaves.values()]) await persistReviewSnapshot(snapshot); })();
  renderReviewSaveStatus();
  try { await _reviewSaveRetry; } finally { _reviewSaveRetry = null; renderReviewSaveStatus(); }
}
function updateLibrary(update, analysisWrites = {}) {
  const commit = async () => {
    const stored = await browserAPI.storage.local.get("library");
    const current = Array.isArray(stored.library) ? stored.library : S.library;
    const change = update(current);
    const next = Array.isArray(change) ? change : change.library;
    const writes = Array.isArray(change) ? analysisWrites : change.analysisWrites;
    const { library, dropped } = trimLibrary(next);
    await browserAPI.storage.local.set({ ...writes, library });
    S.library = library;
    renderLibrary();
    for (const rec of dropped) _libraryCleanup.add("analysis:" + rec.id);
    const retained = new Set(library.map(rec => "analysis:" + rec.id));
    for (const key of retained) _libraryCleanup.delete(key);
    const cleanup = [..._libraryCleanup];
    if (cleanup.length) {
      try { await browserAPI.storage.local.remove(cleanup); cleanup.forEach(key => _libraryCleanup.delete(key)); }
      catch (error) { console.warn("Library cleanup will be retried", error); }
    }
    return true;
  };
  // Every analysis tab shares storage. Serialize read/modify/write across the
  // extension origin so an older tab cannot overwrite games or favorites saved
  // by another tab. The local queue also supports test/non-browser contexts.
  const task = navigator.locks?.request
    ? navigator.locks.request("chess-review-library", commit)
    : (_libraryWriteQueue = _libraryWriteQueue.catch(() => {}).then(commit));
  return task.catch(error => { console.warn("library save failed", error); return false; });
}
function persistReviewSnapshot(snapshot) {
  if (_savingReviewSnapshots.has(snapshot)) return _savingReviewSnapshots.get(snapshot);
  const pending = (async () => {
    let resolvedId = snapshot.id;
    const saved = await updateLibrary(library => {
      if (!snapshot.rec.meta.gameId) {
        const same = library.find(game => game.pgn === snapshot.rec.pgn && (game.id === snapshot.id || (typeof game.id === "string" && game.id.startsWith(snapshot.id + ":"))));
        resolvedId = same?.id || snapshot.id;
        let suffix = 1;
        while (library.some(game => game.id === resolvedId && game.pgn !== snapshot.rec.pgn)) resolvedId = snapshot.id + ":" + suffix++;
      }
      const prev = library.find(game => game.id === resolvedId);
      const rec = {...snapshot.rec, id:resolvedId, meta:{...snapshot.rec.meta, libraryId:resolvedId}, fav:!!prev?.fav, solved:snapshot.noMistakes || !!prev?.solved};
      return {library:[rec, ...library.filter(game => game.id !== resolvedId)], analysisWrites:{["analysis:" + resolvedId]:snapshot.analysis}};
    });
    snapshot.failed = !saved;
    if (saved) {
      if (_pendingReviewSaves.get(snapshot.pendingKey) === snapshot) _pendingReviewSaves.delete(snapshot.pendingKey);
      if (S.pgn === snapshot.rec.pgn && !S.meta.gameId) { S.meta.libraryId = resolvedId; rememberReviewJob(); }
    }
    return saved;
  })();
  _savingReviewSnapshots.set(snapshot, pending);
  pending.finally(() => { _savingReviewSnapshots.delete(snapshot); renderReviewSaveStatus(); });
  return pending;
}
function openScreenSizePreview() {
  if(screenPreview?.viewport){window.parent.focus();return;}
  const job=S.blank?{source:"blank",analysis:null}:{pgn:S.pgn,meta:S.meta||{},source:"pgn"};
  if(!S.blank&&!S.analyzing&&!S.analysisError&&completeAnalysis(S,S.total+1))job.analysis={
    pgn:S.pgn,settingsKey:analysisSettingsKey(),engineBuild:S.activeEngineBuild,
    panelNeedsLive:!!S._panelNeedsLive,evals:S.evals,bests:S.bests,multipv:S.analyzedMultipv,
  };
  if(job.analysis&&S.reviewDepth!=null)job.analysis.depth=S.reviewDepth;
  // window.open copies this tab's session storage synchronously. The preview
  // receives a snapshot without writing a handoff into persistent account data.
  const key="screen-size-preview",previous=window.sessionStorage.getItem(key);
  const display={width:window.innerWidth,height:window.innerHeight};
  try {
    window.sessionStorage.setItem(key,JSON.stringify({job,idx:S.idx,display,preferences:{settings:S.settings,
      layout:layoutForSave(),layoutMode:S.layoutMode,layoutVersion:LAYOUT_VERSION}}));
    const opened=window.open(_url("screen-preview.html"),"_blank");
    if(!opened)return browserAPI.tabs.create({url:_url("screen-preview.html")});
  } finally {
    if(previous==null)window.sessionStorage.removeItem(key);else window.sessionStorage.setItem(key,previous);
  }
}
// A restored review can lose an old award on board evidence alone, without
// scheduling a search or a normal save. Repair only that game's summaries.
function syncRestoredBrilliants() {
  if (S.offerChecks.length || S.brilliantChecks.length || screenPreview) return;
  const saved = S.library.find(rec => rec.id === currentGameId() && rec.pgn === S.pgn);
  if (!saved) return;
  const brilliants = brilliantMoves(S.positions, S.classif);
  if (JSON.stringify(saved.brilliants) === JSON.stringify(brilliants)) return;
  const buttonSummary = reviewButtonSummary(S);
  return updateLibrary(library => library.map(rec =>
    rec.id === saved.id && rec.pgn === saved.pgn && rec.savedAt === saved.savedAt
      ? {...rec, brilliants, buttonSummary} : rec));
}
function saveToLibrary() {
  try {
    if (!S.pgn || S.total === 0 || S.analyzing || S.analysisError
      || !completeAnalysis(S, S.total + 1)) return;
    const id = currentGameId();
    const opSide = S.meSide === "w" ? "b" : "w";
    // "solved" = no mistakes to practice (clean game) OR practice was already completed before.
    const noMistakes = practiceSpots().length === 0;
    const rec = {
      id, savedAt: Date.now(), pgn: S.pgn, meta: S.meta || {},
      meSide: S.meSide, playerKnown: S.playerKnown === true,
      myName: S.players[S.meSide].name, opName: S.players[opSide].name,
      myAcc: S.acc[S.meSide], opAcc: S.acc[opSide],
      buttonSummary: reviewButtonSummary(S),
      myRating: parseInt(S.players[S.meSide].rating, 10) || null,
      opRating: parseInt(S.players[opSide].rating, 10) || null,
      result: myResult(), type: gameType(),
      eco: S.opening ? S.opening.eco : "", opening: S.opening ? S.opening.name : "",
      date: S.headers.UTCDate || S.headers.Date || "",
      url: (S.meta && S.meta.url) || "",
      brilliants: brilliantMoves(S.positions, S.classif),
    };
    // The heavy analysis (evals + engine lines) is stored under its own key so the library list
    // stays light, and so re-opening a saved game can render instantly WITHOUT re-analyzing.
    const analysis = {
      pgn: S.pgn, settingsKey: analysisSettingsKey(), engineBuild: S.activeEngineBuild,
      panelNeedsLive: !!S._panelNeedsLive,
      evals: S.evals, bests: S.bests, multipv: S.analyzedMultipv,
    };
    if (S.reviewDepth != null) analysis.depth = S.reviewDepth;
    // Before library collision resolution, distinct PGNs may share the short ID.
    const pendingKey = S.meta.gameId ? "game:" + id : "pgn:" + S.pgn;
    const snapshot = structuredClone({id, pendingKey, rec, analysis, noMistakes, failed:false});
    _pendingReviewSaves.set(pendingKey, snapshot);
    renderReviewSaveStatus();
    return persistReviewSnapshot(snapshot);
  } catch (e) { console.warn("library save failed", e); }
}
// The import queue replaces the entire game after a short pause. Give pending
// offers a chance to finish first, without waiting for unrelated panel lines.
// A hidden tab, a stopped worker or user navigation must not stall the queue.
async function saveImportedReview(saved) {
  const positions = S.positions, job = panelWarmJob;
  if (!job || !libraryImport?.running() || !(S.offerChecks.length || S.brilliantChecks.length)) return saved;
  for (let tick = 0; tick < 50; tick++) {
    if (job.cancelled || S.positions !== positions || document.hidden || !libraryImport?.running()) break;
    if (!S.offerChecks.length && !S.brilliantChecks.length) return saveToLibrary();
    if (job.finished) break;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  return saved;
}
// The library import drives the normal review: it opens each game and waits for it to be saved.
let libraryImport = null;
const libraryImportHooks = {
  settings: () => S.settings,
  workers: () => engineWorkerCount(S.settings.engineWorkers),
  library: () => S.library,
  openGame: payload => applyGame(payload),
  progress: () => ({pgn: S.pgn, completed: reviewCompleted(), scored: S.completed, total: S.total, analyzing: S.analyzing,
    error: S.analysisError, complete: !S.blank && !S.analysisError && completeAnalysis(S, S.total + 1)}),
  save: () => saveImportedReview(saveToLibrary()).then(Boolean),
  savedId: () => currentGameId(),
  current: () => S.blank || !S.pgn ? null : {pgn: S.pgn, meta: {...S.meta}},
  openSaved: id => { const rec = S.library.find(game => game.id === id); return rec ? openLibraryGame(rec) : null; },
  restore: game => applyGame(game).catch(() => closeReviewGame()),
  closeGame: () => closeReviewGame(),
  setOpen: open => setLibraryOpen(open),
  field: (value, options, onChange, render) => ddField(value, options, onChange, render),
  now: () => Date.now(),
};
let _librarySelection = 0;
async function openLibraryGame(rec, brilliantMove = null) {
  const selection = ++_librarySelection;
  _pendingBrilliantPly = null;
  if (rec.id === currentGameId()) {
    if (brilliantMove) jumpToBrilliant(brilliantMove);
    return;
  }
  // Pull the stored analysis so the re-opened game shows up already analyzed (no re-run).
  let analysis = null;
  try { const s = await browserAPI.storage.local.get("analysis:" + rec.id); analysis = s["analysis:" + rec.id] || null; } catch {}
  if (selection !== _librarySelection) return;
  // Switch in place — no page reload, no black flash. The sidebar stays open (it only closes when
  // the mouse leaves the library area), so you can pick another game right away. Preserve an
  // explicit orientation. Platform games without one can use newly learned account evidence;
  // legacy records without a known platform retain their saved side.
  const flip = (rec.meta && rec.meta.flip != null) ? rec.meta.flip : historyGame(rec) ? null : (rec.meSide === "b");
  const known = rec.playerKnown === true || (rec.playerKnown == null && !!rec.myName && (rec.meSide === "b" || rec.myName.toLowerCase() === S.username.toLowerCase()));
  const meta = {...(rec.meta || {}), libraryId:rec.id, flip, playerKnown:known, myName:known ? rec.myName : ""};
  return applyGame({ pgn: rec.pgn, meta, source: "library", analysis, brilliantMove });
}
// Toggle a game's favorite flag and persist it.
function toggleFav(id) {
  return updateLibrary(library => library.map(rec => rec.id === id ? { ...rec, fav: !rec.fav } : rec));
}
// Apply the active sort + filters.
function libRecords() {
  let recs = S.library.slice();
  if (S.libResult !== "all") recs = recs.filter((r) => r.result === S.libResult);
  if (S.libType !== "all") recs = recs.filter((r) => r.type === S.libType);
  if (S.libSort === "brilliant") return recs; // brilliantEntries orders the filtered games.
  // "Unsolved" and "Favorites" live in the Sort dropdown — they filter, then fall back to recency order.
  if (S.libSort === "unsolved") recs = recs.filter((r) => !r.solved);
  else if (S.libSort === "favorite") recs = recs.filter((r) => r.fav);
  if (S.libSort === "accuracy") recs.sort((a, b) => (b.myAcc ?? -1) - (a.myAcc ?? -1));
  else if (S.libSort === "rating") recs.sort((a, b) => (b.opRating ?? -1) - (a.opRating ?? -1));
  else recs.sort((a, b) => b.savedAt - a.savedAt);
  return recs;
}
// A sleek custom dropdown (native <select> popups can't be de-blued on Windows). `options` is
// [[value, label], …]. Clicking outside closes it (handled by a global listener in buildUI).
// ddField is the standalone control (button + menu); libDropdown wraps it with an inline label for
// the library rail, and the settings panel reuses ddField on its own so its menus match (no blue).
function closeDropdowns() {
  document.querySelectorAll(".lib-dd-field.open").forEach(field => {
    field.classList.remove("open");
    field.querySelector(".lib-dd-btn").setAttribute("aria-expanded", "false");
    field.querySelector('.lib-dd-menu[popover]')?.hidePopover();
  });
}
function positionSettingsDropdown(field, {reposition = false} = {}) {
  const settings = field.closest('#settings');
  if (!settings) return;
  const menu = field.querySelector('.lib-dd-menu');
  if (field.classList.contains('set-dropdown-down') && menu.showPopover) {
    // Downward lists open in the top layer, so they can extend past the settings panel to the
    // bottom of the window. Only scroll the panel when the window itself has too little room.
    if (!menu.hasAttribute('popover')) menu.setAttribute('popover', 'manual');
    if (!menu.matches(':popover-open')) menu.showPopover();
    let rect = field.getBoundingClientRect();
    const wanted = Math.min(240, menu.scrollHeight);
    if (!reposition && window.innerHeight - rect.bottom - 12 < wanted) {
      settings.scrollTop += wanted - (window.innerHeight - rect.bottom - 12);
      rect = field.getBoundingClientRect();
    }
    const scale = menu.getBoundingClientRect().width / parseFloat(getComputedStyle(menu).width) || 1;
    menu.style.left = rect.left / scale + 'px';
    menu.style.top = rect.bottom / scale + 4 + 'px';
    menu.style.width = rect.width / scale + 'px';
    menu.style.maxHeight = Math.max(40, Math.min(360, (window.innerHeight - rect.bottom - 12) / scale)) + 'px';
    return;
  }
  if (field.classList.contains('set-category')) {
    menu.showPopover?.();
    const rect = field.getBoundingClientRect();
    // Top-layer fixed coordinates still follow CSS zoom. Measure that scale so
    // the menu aligns with the existing independently scaled desktop popover.
    const scale = menu.getBoundingClientRect().width / parseFloat(getComputedStyle(menu).width) || 1;
    menu.style.left = rect.left / scale + 'px';
    menu.style.top = rect.bottom / scale + 6 + 'px';
    menu.style.width = rect.width / scale + 'px';
    menu.style.maxHeight = Math.max(40, Math.min(360, (window.innerHeight - rect.bottom - 12) / scale)) + 'px';
    return;
  }
  menu.classList.remove('above'); menu.style.maxHeight = '';
  let bounds = settings.getBoundingClientRect(), rect = field.getBoundingClientRect();
  if (field.classList.contains('set-dropdown-down')) {
    // These lists always open downwards; scroll the panel to make room when needed.
    const wanted = Math.min(300, window.innerHeight * .4, menu.scrollHeight);
    const room = Math.min(bounds.bottom, window.innerHeight) - rect.bottom - 8;
    if (room < wanted) { settings.scrollTop += wanted - room; rect = field.getBoundingClientRect(); bounds = settings.getBoundingClientRect(); }
    menu.style.maxHeight = Math.max(40, Math.min(wanted, Math.min(bounds.bottom, window.innerHeight) - rect.bottom - 8)) + 'px';
    return;
  }
  const below = Math.min(bounds.bottom, window.innerHeight) - rect.bottom - 8;
  const above = rect.top - Math.max(0, bounds.top) - 8;
  const flip = below < menu.getBoundingClientRect().height && above > below;
  menu.classList.toggle('above', flip);
  menu.style.maxHeight = Math.max(40, Math.min(300, window.innerHeight * .4, flip ? above : below)) + 'px';
}
function ddField(value, options, onChange, renderOption = (_value, label) => label) {
  const [currentValue, currentLabel] = options.find(([v]) => v === value) || options[0] || ["", "—"];
  const menu = el("div", { class: "lib-dd-menu" },
    ...options.map(([v, t]) => el("button", { class: "lib-dd-opt" + (v === value ? " sel" : ""),
      onclick: (e) => { e.stopPropagation(); closeDropdowns(); onChange(v); } }, renderOption(v, t))));
  const field = el("div", { class: "lib-dd-field" },
    el("button", { class: "lib-dd-btn", "aria-expanded": "false", onclick: (e) => {
      e.stopPropagation();
      const willOpen = !field.classList.contains("open");
      closeDropdowns();
      field.classList.toggle("open", willOpen);
      e.currentTarget.setAttribute("aria-expanded", String(willOpen));
      if (willOpen) positionSettingsDropdown(field);
    } }, el("span", { class: "lib-dd-cur" }, renderOption(currentValue, currentLabel)), el("span", { class: "lib-dd-chev", html: ICONS.chevron })),
    menu);
  field.addEventListener("keydown", event => {
    const button = field.querySelector(".lib-dd-btn"), items = [...menu.children];
    if (event.key === "Escape") {
      if (!field.classList.contains("open")) return;
      event.preventDefault(); event.stopPropagation(); closeDropdowns(); button.focus();
    } else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault(); event.stopPropagation(); closeDropdowns();
      field.classList.add("open"); button.setAttribute("aria-expanded", "true");
      positionSettingsDropdown(field);
      const index = items.indexOf(document.activeElement);
      const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1
        : index < 0 ? Math.max(0, items.findIndex(item => item.classList.contains("sel")))
        : (index + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
      items[next]?.focus();
    } else if (event.key === "Tab") closeDropdowns();
  });
  return field;
}
function libDropdown(label, value, options, onChange) {
  return el("div", { class: "lib-dd" }, el("span", { class: "lib-dd-lbl" }, label), ddField(value, options, onChange));
}
function setLibraryOpen(open, {force = false} = {}) {
  // A running import keeps the library open so its games can be watched arriving.
  if (!open && !force && libraryImport?.pinned()) open = true;
  S.libraryOpen = open;
  if (!UI.libRail) return;
  UI.libRail.classList.toggle("open", open);
  UI.libPanel.inert = !open;
  UI.libRail.querySelector(".lib-tab").setAttribute("aria-expanded", String(open));
}
function libCard(r) {
  const curId = currentGameId();
  const rLetter = r.result === "win" ? "W" : r.result === "loss" ? "L" : r.result === "draw" ? "D" : "·";
  return el("div", { class: "lib-card" + (r.id === curId ? " active" : ""), "data-game-id":r.id },
    el("button", { tabindex:"-1", class: "lc-fav" + (r.fav ? " on" : ""), title: r.fav ? "Remove favorite" : "Favorite",
      onclick: (e) => { e.stopPropagation(); toggleFav(r.id); } }, r.fav ? "★" : "☆"),
    el("button", {type:"button", class:"lc-open", tabindex:"-1", "aria-label":"Open game against " + (r.opName || "unknown player"), onclick:()=>openLibraryGame(UI.libraryCards?.get(r.id)?.rec || r)},
    el("div", { class: "lc-top" },
      el("span", { class: "lc-result lc-" + (r.result || "none") }, rLetter),
      el("span", { class: "lc-opp" }, "vs " + (r.opName || "?")),
      r.type ? el("span", { class: "lc-type" }, r.type) : null),
    el("div", { class: "lc-bot" },
      el("span", { class: "lc-acc" }, r.myAcc == null ? "—" : r.myAcc.toFixed(1), el("i", {}, "%")),
      el("span", { class: "lc-status " + (r.solved ? "solved" : "unsolved") }, r.solved ? "Solved" : "Unsolved"))));
}
function renderLibrary() {
  if (!UI.libList) return;
  const active = document.activeElement, focusedCard = active.closest(".lib-card"), focusedFilter = active.closest(".lib-dd");
  const restore = () => {
    if (focusedCard) {
      const key = focusedCard.dataset.entry ? "entry" : "gameId";
      const card = [...UI.libList.querySelectorAll(".lib-card")].find(node => node.dataset[key] === focusedCard.dataset[key]);
      const action = active.matches(".bm-share") ? ".bm-share" : active.matches(".lc-fav") ? ".lc-fav" : ".lc-open";
      (card?.querySelector(action) || UI.libControls.querySelector("button"))?.focus({preventScroll:true});
    } else if (focusedFilter) [...UI.libControls.querySelectorAll(".lib-dd")].find(node => uiSource(node.querySelector(".lib-dd-lbl").firstChild) === uiSource(focusedFilter.querySelector(".lib-dd-lbl").firstChild))?.querySelector("button")?.focus({preventScroll:true});
  };
  const recs = libRecords();
  if (UI.libCount) UI.libCount.textContent = String(S.library.length);

  const setSort = (value) => {
    S.libSort = value;
    if (value === "brilliant") fillLibraryBrilliants();
    renderLibrary();
  };
  const setRes  = (v) => { S.libResult = v; renderLibrary(); };
  const setType = (v) => { S.libType = v; renderLibrary(); };
  const types = Array.from(new Set(S.library.map((r) => r.type).filter(Boolean)));
  const controlsKey = JSON.stringify([S.libSort,S.libResult,S.libType,types]);
  if (UI.libraryControlsKey !== controlsKey) UI.libControls.replaceChildren(
    libDropdown("Sort", S.libSort, [["history", "Most recent"], ["accuracy", "Highest accuracy"], ["rating", "Highest rating"], ["unsolved", "Unsolved"], ["favorite", "Favorites"], ["brilliant", "Brilliant moves"]], setSort),
    libDropdown("Result", S.libResult, [["all", "All results"], ["win", "Wins"], ["loss", "Losses"], ["draw", "Draws"]], setRes),
    libDropdown("Type", S.libType, [["all", "All types"], ...types.map((t) => [t, t])], setType),
  );
  UI.libraryControlsKey = controlsKey;
  UI.libraryCards ||= new Map();
  const ids = new Set(S.library.map(rec=>rec.id));
  for (const id of UI.libraryCards.keys()) if (!ids.has(id)) UI.libraryCards.delete(id);

  if (S.libSort === "brilliant") {
    renderBrilliantList(recs);
    restore();
    return;
  }
  UI.brilliantListKey = null;
  if (!recs.length) {
    const message = S.library.length ? "No games match these filters." : "Analyzed games are saved here automatically. Analyze a game to start your library.";
    if (uiSource(UI.libList.firstChild?.firstChild) !== message) UI.libList.replaceChildren(el("div", { class: "lib-empty" },message));
    restore();
    return;
  }
  let cursor = UI.libList.firstChild;
  const current = currentGameId();
  for (const rec of recs) {
    const key = JSON.stringify([rec.fav,rec.result,rec.opName,rec.type,rec.myAcc,rec.solved]);
    let entry = UI.libraryCards.get(rec.id);
    if (!entry || entry.key !== key) {
      const arrived = !entry && libraryImport?.running();
      entry = {key,node:libCard(rec),rec}; UI.libraryCards.set(rec.id,entry);
      if (arrived) entry.node.classList.add("lib-arrive");
    }
    else entry.rec = rec;
    entry.node.classList.toggle("active",rec.id === current);
    if (entry.node !== cursor) UI.libList.insertBefore(entry.node,cursor);
    cursor = entry.node.nextSibling;
  }
  while (cursor) { const next = cursor.nextSibling; cursor.remove(); cursor = next; }
  restore();
}

/* ---------------- Brilliant moves (library sort) ----------------
   Show moves for the saved side of each matching game. Recover moves from older
   saved analyses the first time this sort is selected. */
let _brilliantFill = null;
let _pendingBrilliantPly = null;
const _brilliantTried = new Set();
let _closeBrilliantImage = null;
function brilliantCard(entry) {
  const {rec, move} = entry;
  const details = [entry.platform?.name, pgnDate(entry.date)].filter(Boolean).join(" · ");
  return el("div", { class: "lib-card bm-card" + (rec.id === currentGameId() ? " active" : ""), "data-entry": entry.id },
    el("button", { type: "button", class: "bm-share", tabindex: "-1", title: "Make an image of this move", "aria-label": "Make an image of this move",
      onclick: event => { event.stopPropagation(); openBrilliantImage(entry); } }, icon("image")),
    el("button", { type: "button", class: "lc-open", tabindex: "-1",
      onclick: () => openLibraryGame(S.library.find(game => game.id === rec.id) || rec, move) },
      el("div", { class: "lc-top" },
        el("span", { class: "bm-badge", "aria-hidden": "true" }, "!!"),
        el("span", { class: "bm-move", translate: "no" }, moveLabel(move))),
      el("div", { class: "lc-bot" },
        el("span", { class: "bm-opp" }, "vs " + (entry.opponent || "?")),
        details ? el("span", { class: "bm-details", translate: "no" }, details) : null)));
}
function renderBrilliantList(records) {
  const entries = brilliantEntries(records), current = currentGameId(), busy = !!_brilliantFill;
  const noMatches = !records.length && S.library.length > 0;
  const key = JSON.stringify([busy, current, noMatches, entries.map(({rec, ...details}) => details)]);
  if (UI.brilliantListKey === key) return;
  UI.brilliantListKey = key;
  const searching = busy ? el("div", { class: "lib-empty" }, "Looking for brilliant moves in your saved games …") : null;
  if (!entries.length) {
    const message = noMatches ? "No games match these filters." : "Your brilliant moves from analyzed games appear here.";
    UI.libList.replaceChildren(searching || el("div", { class: "lib-empty" }, message));
    return;
  }
  UI.libList.replaceChildren(...entries.map(brilliantCard), ...(searching ? [searching] : []));
}
function jumpToBrilliant(move) {
  const position = S.positions[move.ply];
  if (!position || position.san !== move.san || position.fen !== move.fen) return;
  if (S.autoTimer) toggleAuto();
  exitPractice();
  exitAnalysis();
  // An incompatible saved review starts a fresh search. Wait for navigation to unlock.
  if (move.ply > mainlineNavigationLimit()) _pendingBrilliantPly = move.ply;
  else go(move.ply);
}
// The brilliant moves of a saved game, from its saved analysis; null when it has none to read.
async function savedBrilliants(rec) {
  try {
    const key = "analysis:" + rec.id;
    const analysis = (await browserAPI.storage.local.get(key))[key];
    if (!analysis || analysis.pgn !== rec.pgn) return null;
    const positions = buildPositions(rec.pgn);
    if (!completeAnalysis(analysis, positions.length)) return null;
    const state = { positions, evals: analysis.evals, bests: analysis.bests, settings: S.settings,
      players: { w: {}, b: {} }, openingHeader: null, total: positions.length - 1 };
    classifyLine(state);
    return brilliantMoves(positions, state.classif);
  } catch (error) {
    console.warn("Brilliant moves could not be read from a saved game", error);
    return null;
  }
}
function fillLibraryBrilliants() {
  if (_brilliantFill) return _brilliantFill;
  const todo = S.library.filter(rec => needsBrilliants(rec) && !_brilliantTried.has(String(rec.id)));
  if (!todo.length) return Promise.resolve();
  _brilliantFill = (async () => {
    // Classifying needs the opening book and the calibration, which a blank workspace has not loaded.
    await Promise.all([loadBook(), loadCalibration().catch(() => null)]);
    if (!validCalibration(CALIB)) return;
    const found = new Map();
    for (const rec of todo) {
      _brilliantTried.add(String(rec.id));
      const moves = await savedBrilliants(rec);
      if (moves) found.set(String(rec.id), {pgn: rec.pgn, moves});
      await new Promise(resolve => setTimeout(resolve, 0));   // keep the page responsive
    }
    if (!found.size) return;
    const saved = await updateLibrary(library => library.map(rec => {
      const result = found.get(String(rec.id));
      return result && result.pgn === rec.pgn && needsBrilliants(rec) ? { ...rec, brilliants: result.moves } : rec;
    }));
    if (!saved) for (const id of found.keys()) _brilliantTried.delete(id);
  })().finally(() => {
    _brilliantFill = null;
    if (S.libSort === "brilliant") renderLibrary();
  });
  return _brilliantFill;
}
// The board colours and piece set the review board uses, for the image.
function boardColors() {
  const [light, dark] = S.settings.boardTheme === "custom" ? customBoardColors() : (BOARD_THEMES[S.settings.boardTheme] || BOARD_THEMES.maple);
  return { light, dark };
}
async function openBrilliantImage(entry) {
  _closeBrilliantImage?.();
  const previousFocus = document.activeElement, app = document.querySelector(".app"), previousInert = !!app.inert;
  let url = null, blob = null;
  const close = () => {
    overlay.remove(); document.removeEventListener("keydown", onKey, true); app.inert = previousInert;
    if (url) URL.revokeObjectURL(url);
    _closeBrilliantImage = null;
    if (previousFocus?.isConnected) previousFocus.focus();
  };
  const onKey = event => {
    if (event.key === "Escape") { event.preventDefault(); event.stopImmediatePropagation(); close(); }
    else if (event.key === "Tab") {
      const nodes = [...card.querySelectorAll("button:not([disabled])")], first = nodes[0], last = nodes[nodes.length - 1];
      if (event.shiftKey && (document.activeElement === first || !card.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    } else if (event.key.startsWith("Arrow") || ["Home", "End", "f"].includes(event.key)) event.stopImmediatePropagation();
  };
  const preview = el("div", { class: "bm-preview", "aria-busy": "true" }, el("span", { class: "bm-status" }, "Making the image …"));
  const download = el("button", { type: "button", class: "bm-action primary", disabled: true, onclick: () => {
    const link = el("a", { href: url, download: imageFileName(entry) });
    document.body.append(link); link.click(); link.remove();
  } }, icon("image"), el("span", {}, "Download image"));
  const canCopy = !!navigator.clipboard?.write && typeof ClipboardItem !== "undefined";
  const copy = canCopy ? el("button", { type: "button", class: "bm-action", disabled: true, onclick: async () => {
    try { await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]); toast("Image copied."); }
    catch (error) { console.warn("The image could not be copied", error); toast("The image could not be copied."); }
  } }, "Copy image") : null;
  const card = el("div", { class: "bm-dialog", role: "dialog", "aria-modal": "true", "aria-label": "Share your brilliant move" },
    el("div", { class: "credits-head" },
      el("h3", {}, "Share your brilliant move"),
      el("button", { type: "button", class: "icon-btn", "aria-label": "Close", onclick: close }, icon("close"))),
    preview,
    el("div", { class: "bm-actions" }, copy, download));
  const overlay = el("div", { class: "credits-overlay", onclick: event => { if (event.target === overlay) close(); } }, card);
  document.body.append(overlay);
  app.inert = true;
  document.addEventListener("keydown", onKey, true);
  _closeBrilliantImage = close;
  card.querySelector(".icon-btn").focus();
  try {
    const pieceSet = BUNDLED_PIECE_SETS[S.settings.pieceStyle] || BUNDLED_PIECE_SETS.image;
    const canvas = await renderBrilliantImage({ document, entry, board: boardColors(), scale: 2,
      pieceUrl: code => _url(`pieces-img/${pieceSet}/${code}.svg`) });
    blob = await canvasPng(canvas);
    if (!overlay.isConnected) return;
    url = URL.createObjectURL(blob);
    preview.replaceChildren(el("img", { src: url, alt: moveLabel(entry.move) }));
    preview.removeAttribute("aria-busy");
    download.disabled = false;
    if (copy) copy.disabled = false;
  } catch (error) {
    console.warn("The brilliant move image could not be made", error);
    if (!overlay.isConnected) return;
    preview.removeAttribute("aria-busy");
    preview.replaceChildren(el("span", { class: "bm-status" }, "The image could not be made."));
  }
}

/* ---------------- Navigation ---------------- */
function mainlineNavigationLimit() {
  // Completion order is independent of game order. Use the furthest published
  // evaluation, not the uninterrupted prefix or number of completed positions.
  for (let ply = Math.min(S.total, S.evals.length - 1); ply > 0; ply--) {
    if (S.evals[ply] != null) return ply;
  }
  return 0;
}
function go(to, { animate = true, sound = true } = {}) {
  _pendingBrilliantPly = null;
  _categoryJump = null;
  _cancelPromotion?.();
  _cancelBoardDrag?.();
  const prev = S.idx;
  // Cross unfinished earlier positions, stopping at the furthest completed one.
  S.idx = Math.max(0, Math.min(mainlineNavigationLimit(), to));
  // Changing moves resets the user's own arrows, square marks and piece selection. The sound must
  // match the move that actually animates: stepping FORWARD = the move just made (lands on idx);
  // stepping BACK = the move being UNDONE (the one that left `prev`). Keying both on idx made
  // stepping back onto a quiet move play the capture sound of whatever move had created that
  // position (e.g. back off g5 onto fxe5 buzzed a capture though only a pawn slid back).
  if (S.idx !== prev) {
    S.userArrows = []; S.userMarks = []; S.selectedSq = null;
    if (sound) playMoveSound(S.idx > prev ? S.idx : prev);
  }
  paintBoard();
  // Smooth animation on single-step navigation (forward OR backward) — but snap instead of sliding
  // when the user is scrubbing fast, so the board keeps up with the keys instead of lagging behind.
  if (animate && S.settings.moveAnim && Math.abs(S.idx - prev) === 1 && !navFastScrub()) {
    if (S.idx === prev + 1) animatePly(S.positions[S.idx], S.positions[prev].fen);
    else animatePly(S.positions[prev], S.positions[S.idx].fen, true);
  }
  renderEvalBar();
  renderPlayers();
  renderControls();
  renderReview();
  renderMoves();
  renderGraph();
  renderEngineCurrent();
}
// Navigation buttons/keys: in analysis mode we page through the variation, otherwise the mainline.
// User-initiated navigation: stop any running engine-line walkthrough at the current spot.
function navNext() { if (S.practice) return; stopLineWalk(); if (S.analysisMode) variationStep(1); else go(S.idx + 1); }
function navPrev() { if (S.practice) return; stopLineWalk(); if (S.analysisMode) variationStep(-1); else go(S.idx - 1); }
// Jump to a mainline position (exits analysis mode if active).
function gotoMainline(ply) { if (S.practice) return; stopLineWalk(); if (S.analysisMode) exitAnalysis(); go(ply); }
// Jump to a variation position while reviewing a game.
function gotoVar(idx) {
  if (S.practice) return;
  stopLineWalk();
  if (!S.variation) return;
  const v = S.variation;
  if (idx < 0 || idx >= v.positions.length) return;
  v.idx = idx; S.selectedSq = null;
  paintBoard(); playSanSound(v.positions[v.idx]?.san); renderEvalBar(); renderPlayers(); renderControls();
  renderReview(); renderEngineCurrent(); requestLiveEval();
}
function variationStep(delta) {
  const v = S.variation; if (!v) return;
  const ni = v.idx + delta;
  if (ni <= 0) { exitAnalysis(v.branchIdx); return; }   // back before the branch → exit mode
  if (ni >= v.positions.length) return;                  // no more variation moves
  v.idx = ni;
  S.selectedSq = null;
  paintBoard();
  // Same rule as the mainline: forward = the move just played (idx); back = the move being undone
  // (idx+1) — so stepping back doesn't buzz the landed move's (possibly capture) sound.
  playSanSound((delta > 0 ? v.positions[v.idx] : v.positions[v.idx + 1])?.san);
  if (S.settings.moveAnim && !navFastScrub()) {
    const cur = v.positions[v.idx];
    if (delta > 0) animatePly(cur, v.positions[v.idx - 1]?.fen);
    else if (delta < 0) animatePly(v.positions[v.idx + 1], cur.fen, true);
  }
  renderEvalBar(); renderPlayers(); renderControls(); renderReview(); renderEngineCurrent();
  requestLiveEval();
}
function toggleFlip() {
  if (profileOwnsBoard()) return;
  if (learningWorkspace?.embedded) {
    learningWorkspace.flipBoard();
    return;
  }
  S.flipped = !S.flipped; buildBoard(); renderPlayers(); renderEvalBar();
}
function toggleAuto() {
  if (profileOwnsBoard()) return;
  if (S.autoTimer) { clearInterval(S.autoTimer); S.autoTimer = null; }
  else S.autoTimer = setInterval(() => {
    if (S.analysisMode || S.idx >= S.total) { clearInterval(S.autoTimer); S.autoTimer = null; renderControls(); return; }
    if (S.idx >= mainlineNavigationLimit()) {
      // Wait without repeating a move; resume when another result extends the limit.
      if (S.analyzing) return;
      clearInterval(S.autoTimer); S.autoTimer = null; renderControls(); return;
    }
    go(S.idx + 1);
  }, 900);
  renderControls();
}
document.addEventListener("keydown", (e) => {
  if (languageMenuKey(e)) return;
  if (e.key === "Tab" && e.target?.closest?.(".insight-panel,.review-entry-button")) return;
  if (learningWorkspace?.closing && e.target?.closest?.('.section-btn')
      && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) {
    e.preventDefault();
    document.activeElement?.blur();
    // The return animation must not restore button focus after navigation starts.
    learningWorkspace.previousFocus = null;
  }
  if (learningWorkspace || profileOwnsBoard() || S.blank) return;
  if (e.key === "Tab" && !e.target?.closest?.('.section-rail,#settings,.accuracy-panel,.engine-focus,[role="dialog"],[role="alertdialog"]')) {
    e.preventDefault();
    if ((e.target === document.body || e.target === document) && sectionRail && !sectionRail.element.hidden) {
      sectionRail.buttons.get(e.shiftKey ? "playstyle" : "review")?.focus({preventScroll:true});
    }
    return;
  }
  if (UI.libRail?.contains(e.target)) return;
  if (UI.settings?.contains(e.target)) {
    const reviewKey = ["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key);
    // A selected settings button should not capture the next review shortcut.
    // Open lists and editable controls keep their own keyboard interaction.
    if (!reviewKey || !e.target?.closest?.("button") || e.target.closest(".lib-dd-field.open")
        || e.ctrlKey || e.metaKey || e.altKey) return;
  }
  if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  // During practice the only shortcut is Escape to exit; nav keys are disabled.
  if (S.practice) { if (e.key === "Escape") exitPractice(); return; }
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) {
    // Navigation takes focus away from the last clicked control (e.g. Feedback).
    document.activeElement?.blur();
  }
  if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) e.preventDefault();
  if (e.key === "ArrowLeft") navPrev();
  else if (e.key === "ArrowRight") navNext();
  else if (e.key === "Home") { if (S.analysisMode) gotoVar(0); else gotoMainline(0); }
  else if (e.key === "End") { if (S.analysisMode) gotoVar(S.variation.positions.length - 1); else gotoMainline(S.total); }
  else if (e.key === "Escape") { if (S.analysisMode) exitAnalysis(); }
  else if (e.key === "f" && !e.ctrlKey && !e.metaKey) toggleFlip(); // Ctrl+F must not flip the board
});

/* ---------------- Analysis batch + re-analysis ----------------
   The game is analyzed by a POOL of independent Stockfish workers pulling positions from a
   shared queue. Each position is searched exactly as before (cold ucinewgame + go depth), so
   the results are bit-identical to a sequential run — only the wall-clock is parallelized
   across CPU cores. If the engine settings change, startAnalysis() runs again: a generation
   token (S.batchGen) invalidates the old pool so only the newest analysis continues.
   UI updates during analysis are throttled: computeDerived()+renders are O(N), so doing them
   on every completion is O(N²) and stalls the message loop that feeds the workers. */
let _reanalyzeT = null;
function scheduleReanalyze(preserveCompleted = false) {
  clearTimeout(_reanalyzeT);
  if(S.blank)return;
  _reanalyzeT = setTimeout(() => {
    startAnalysis({preserveCompleted});
  }, 400);
}
function terminateEngines() {
  strengthRequest = null;
  ratingEstimates.reset();
  if (S.evalEngines) for (const e of S.evalEngines) { try { e.terminate(); } catch {} }
  S.evalEngines = [];
}
// Throttled progress render (~7 fps) so the worker pool isn't starved by O(N) recompute/render.
// The interval adapts to the machine: when one refresh costs more than the interval itself, the
// next waits twice that cost (capped at a second) so input and the engine messages still get the
// main thread. Hidden tabs defer refreshes entirely and catch up once when they become visible.
const PROGRESS_INTERVAL_MS = 140, PROGRESS_INTERVAL_MAX_MS = 1000;
let _progScheduled = null, _progLast = 0, _progCost = 0, _progDeferred = null;
function flushProgress(gen) {
  // Completion can beat the last throttled update. Don't let it redraw a
  // finished review while the user is switching between rating estimates.
  clearTimeout(_progScheduled);
  _progScheduled = null; _progDeferred = null;
  const started = Date.now();
  _progLast = started;
  if (gen !== S.batchGen) return;
  computeDerived();
  if (S.analysisMode || S.practice) _pendingBrilliantPly = null;
  // A library import shows each move as soon as it and every move before it are analyzed.
  const follow = S.analysisMode || S.practice ? null : libraryImport?.follow(S.idx, S.progress) ?? null;
  if (_pendingBrilliantPly != null && _pendingBrilliantPly <= mainlineNavigationLimit()) {
    go(_pendingBrilliantPly);
    renderBestArrow(); renderStats();
  } else if (follow != null && follow !== S.idx) {
    _quietNav = true;
    try { go(follow); } finally { _quietNav = false; }
    renderBestArrow(); renderStats();
  } else {
    if (!S.analysisMode) { paintBoard(); renderEvalBar(); renderBestArrow(); renderEngineCurrent(); }
    renderControls();
    // Batch progress must not replace a live variation's explanation under the pointer.
    if (!S.analyzing || !S.analysisMode || revRefs) renderReview();
    renderStats(); renderGraph(); renderMoves();
  }
  if (follow != null) libraryImport.followed(S.idx);
  _progCost = Date.now() - started;
}
function progressDelay(now = Date.now()) {
  const interval = Math.min(PROGRESS_INTERVAL_MAX_MS, Math.max(PROGRESS_INTERVAL_MS, 2 * _progCost));
  return Math.max(0, interval - (now - _progLast));
}
function requestProgress(gen) {
  // Nobody can see a hidden tab. Completion still renders directly through flushProgress().
  if (document.hidden) { _progDeferred = gen; return; }
  if (_progScheduled) return;
  _progScheduled = setTimeout(() => flushProgress(gen), progressDelay());
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden || _progDeferred === null) return;
  const gen = _progDeferred;
  _progDeferred = null;
  requestProgress(gen);
});
// The depth-based alternatives are for annotations and the Engine panel only.
// Keep the calibrated single-PV best/played observations intact for scores.
function missingReviewLines(count) {
  const missing = [];
  if (count < 2) return missing;
  for (let i = 0; i <= S.total; i++) {
    const root = S.bests[i], extra = root?.annotationSearch;
    if (terminalScore(S.positions[i].fen, i)) continue;
    const key = panelContextKey(i);
    if (extra?.key === key && extra.count >= count && validCandidateLines(i, count, extra.result)) {
      rememberPanelLines(i, key, extra.count, extra.result.lines);
    } else {
      // A broken cache entry must not be used by computeDerived while its replacement is pending.
      if (extra?.key === key && extra.count >= count) delete root.annotationSearch;
      missing.push(i);
    }
  }
  return missing;
}

async function completeReviewLines(engines, gen, selectedBuild) {
  const active = () => gen === S.batchGen && S.analyzing && selectedBuild === S.settings.enginePath;
  while (active() && S.settings.classifyLines > 1 && !progressiveReview()) {
    const count = S.settings.classifyLines, depth = reviewDepth(), context = panelContextKey(0);
    const current = () => active() && count === S.settings.classifyLines && context === panelContextKey(0);
    const indices = missingReviewLines(count);
    if (!indices.length) return;
    const work = S.lineWork = {done:0, total:indices.length};
    requestProgress(gen);
    let next = 0;
    async function worker(engine) {
      await engine.setOptions({Hash:16, 'Skill Level':S.settings.engineSkill, UCI_ShowWDL:false});
      while (current()) {
        const i = indices[next++];
        if (i == null) return;
        const fen = S.positions[i].fen, history = searchHistory(S.positions, i), key = panelContextKey(i);
        const result = await engine.analyse(fen, depth, count, history, null, {cold:true});
        if (!current()) return;
        if (!rememberAnnotationSearch(i, key, count, result, false)) {
          throw Error('Incomplete candidate lines at position ' + i);
        }
        rememberPanelLines(i, key, count, result.lines);
        work.done++;
        requestProgress(gen);
      }
    }
    await Promise.all(engines.slice(0, indices.length).map(worker));
    if (current()) return;
    // The user changed the line count or search settings while the pool was running.
  }
}

async function startAnalysis({preserveCompleted = false} = {}) {
  if(S.blank)return;
  stopPanelPrecalculation();
  S.lineWork = null;
  S.progressiveAccuracy = true;
  if (S.practice) exitPractice();
  S._lastEngineLines = null;
  panelLineCache.clear(); S._panelRequest = null; S.panelToken++;
  S.liveEngine?.cancelPending(); S.liveEngine?.stop();
  preserveCompleted = preserveCompleted && S.analyzedSettingsKey === analysisSettingsKey()
    && !S.engineFallbackBuild && S.activeEngineBuild === S.settings.enginePath;
  const priorBuild = preserveCompleted ? S.activeEngineBuild : null;
  S.analyzedSettingsKey = analysisSettingsKey();
  S.analyzedSettings = analyzedSettings();
  const gen = ++S.batchGen;
  // Freeze the scoring protocol for this run. Candidate preferences can change mid-search.
  const scoringSettings = scoringSettingsSnapshot();
  S.engineFallbackBuild = null;
  S.activeEngineBuild = null;
  terminateEngines();
  if (!preserveCompleted) {
    S.evals = new Array(S.total + 1).fill(null);
    S.bests = new Array(S.total + 1).fill(null);
    S._panelNeedsLive = false;
  }
  S.searchPreviews = new Array(S.total + 1).fill(null);
  S._sacCache = []; S._forcedCache = []; S._panelCache = null;
  S.progress = 0;
  while (S.progress < S.total && S.bests[S.progress] && S.bests[S.progress + 1]) S.progress++;
  S.completed = S.bests.slice(1).filter(Boolean).length;
  S.analysisError = null;
  S.analyzing = true;
  revRefs = null; statsRefs = null;
  computeDerived();
  renderControls(); renderReview(); renderStats(); renderGraph(); renderMoves();
  if (!S.analysisMode) { renderEvalBar(); renderBestArrow(); renderEngineCurrent(); }

  try { await loadCalibration(); }
  catch (error) {
    if (gen !== S.batchGen) return;
    S.analyzing = false; S.analysisError = error.message;
    computeDerived(); renderControls(); renderReview(); renderStats(); renderEngineCurrent();
    libraryImport?.analysisFailed({pgn: S.pgn, message: S.analysisError});
    return;
  }
  if (gen !== S.batchGen) return;

  // Scores and ratings always use the calibrated single-line search.
  const multipv = scoringSettings.classifyLines;
  S.analyzedSettingsKey = analysisSettingsKey();
  S.analyzedMultipv = multipv; // remember how many lines this run computed (for setEngineSetting)
  const nWorkers = engineWorkerCount(S.settings.engineWorkers, S.total + 1);
  // createEngine() readies each worker AND falls back down the build chain if the chosen build can't
  // load — so the whole batch survives e.g. NNUE failing, and S.activeEngineBuild reflects the build
  // actually in use. If no build can start at all, surface it instead of leaving a stuck "Analyzing…".
  const starts = await Promise.allSettled(
    Array.from({ length: nWorkers }, () => createEngine({ Hash: S.settings.engineHash, "Skill Level": S.settings.engineSkill }))
  );
  let engines = starts.filter(r => r.status === "fulfilled").map(r => r.value);
  if (gen !== S.batchGen) { engines.forEach(e => e.terminate()); return; }
  const failed = starts.find(r => r.status === "rejected");
  if (!engines.length) {
    console.error("[Chess Review] no Stockfish build could be started:", failed.reason);
    S.evalEngines = []; S.analyzing = false;
    S.analysisError = failed.reason?.code === "ENGINE_UNSUPPORTED"
      ? failed.reason.message : "the engine could not be started in this browser.";
    S.verdict = "Engine unavailable — couldn't start Stockfish in this browser.";
    flushProgress(gen);
    libraryImport?.analysisFailed({pgn: S.pgn, message: S.analysisError});
    return;
  }
  // A failed allocation in one worker need not prevent the others reviewing
  // the game. Keep one build throughout the review so its scoring model agrees
  // with every position, even if individual startups took different fallbacks.
  const build = engines.find(engine => engine.buildKey === scoringSettings.enginePath)?.buildKey ?? engines[0].buildKey;
  if (priorBuild && build !== priorBuild) {
    S.bests.fill(null); S.evals.fill(null); S.progress = 0; S.completed = 0;
  }
  for (const eng of engines) if (eng.buildKey !== build) eng.terminate();
  engines = engines.filter(eng => eng.buildKey === build);
  if (build) {
    S.engineFallbackBuild = build === S.settings.enginePath ? null : build;
    setActiveEngineBuild(build);
  }
  if (failed) console.warn("[Chess Review] continuing with a smaller engine pool:", failed.reason);
  S.evalEngines = engines;
  const ratingPlan = ratingSearchPlan(S.positions, S.players, scoringSettings.ratingMode, CALIB, build);

  // Shared work queue. `nextIdx++` is atomic (no await between read and increment in a
  // single-threaded runtime), so each position is handed to exactly one worker. Completion
  // order doesn't affect the final values — computeDerived() is a pure function of the
  // filled arrays. `contig` tracks the completed prefix; navigation uses the
  // furthest completed evaluation and the graph keeps gaps for pending scores.
  let nextIdx = 0, contig = -1;
  while (contig + 1 <= S.total && S.bests[contig + 1]) contig++;
  async function worker(eng) {
    while (gen === S.batchGen) {
      const i = nextIdx++;
      if (i > S.total) return;
      if (S.bests[i]) continue;
      const terminal = terminalScore(S.positions[i].fen, i);
      const res = terminal ? { score: terminal, bestmove: null, pv: "", lines: [] }
        : await analyseCalibratedPosition(eng, {fen: S.positions[i].fen, history: searchHistory(S.positions, i),
          played: i < S.total ? S.positions[i + 1].from + S.positions[i + 1].to + (S.positions[i + 1].promotion || "") : null,
          settings: scoringSettings, calibration: CALIB,
          needMovesOnly: i < S.total && ratingPlan[S.positions[i + 1].color],
          onProgress: preview => {
          if (gen !== S.batchGen) return;
          S.searchPreviews[i] = preview;
          requestProgress(gen);
        }});
      if (gen !== S.batchGen) return;
      S.bests[i] = res;
      S.searchPreviews[i] = null;
      // Terminal positions (mate/stalemate) are decided from the board — not from the engine's "mate 0".
      S.evals[i] = terminal || whiteRel(res.score, S.positions[i].fen);
      if (i > 0) S.completed++;
      while (contig + 1 <= S.total && S.bests[contig + 1]) contig++;
      S.progress = Math.max(0, contig);
      requestProgress(gen);
    }
  }
  // Timed for the library import's estimate of how fast this computer reviews a game.
  const runPgn = S.pgn, runPositions = S.bests.filter(best => !best).length, runStarted = performance.now();
  try {
    await Promise.all(engines.map((e) => worker(e)));
    if (!progressiveReview(build)) await completeReviewLines(engines, gen, scoringSettings.enginePath);
    // A build switch schedules a fresh pool after a short debounce. Never save
    // the old pool's scores or candidates under the newly selected engine.
    if (scoringSettings.enginePath !== S.settings.enginePath) return;
  } catch (e) {
    if (gen !== S.batchGen) return;
    console.error("[Chess Review] engine stopped during batch analysis:", e);
    terminateEngines();
    S.searchPreviews.fill(null);
    S.analyzing = false;
    S.analysisError = "the engine stopped responding.";
    S.verdict = "Analysis stopped before the game was complete.";
    flushProgress(gen);
    renderReview();
    renderStats();
    if (!S.analysisMode) renderEngineCurrent();
    libraryImport?.analysisFailed({pgn: S.pgn, message: S.analysisError});
    return;
  }
  if (gen !== S.batchGen) return;            // a newer analysis took over
  terminateEngines();
  S.analyzing = false;
  S.progress = S.total;
  S.completed = S.total;
  flushProgress(gen);
  renderReview();
  renderStats();
  if (!S.analysisMode) renderEngineCurrent();
  const saved = saveToLibrary();   // the game is fully analyzed → keep it in the user's library
  schedulePanelPrecalculation();
  libraryImport?.analysisDone({pgn: runPgn, positions: runPositions, ms: performance.now() - runStarted,
    workers: engines.length, settings: {...analyzedSettings(), enginePath: build || scoringSettings.enginePath}, saved:saveImportedReview(saved)});
}

/* ---------------- Render everything ---------------- */
function renderAll() {
  buildBoard();
  renderEvalBar();
  renderPlayers();
  renderControls();
  renderReview();
  renderStats();
  renderGraph();
  renderMoves();
  renderEngineCurrent();
}

/* A blank launch has no game or engine work; learning and saved games stay available. */
function setBlankWorkspace(blank) {
  S.blank=blank;
  if (blank) {
    UI.archive ||= createReviewArchive({ui: UI, el, icon, openGame: applyGame, renderControls, settings: S.settings, storage: browserAPI?.storage?.local});
    UI.archive.mount();
  } else UI.archive?.unmount();
  for(const button of document.querySelectorAll('[data-game-action]'))button.hidden=blank;
}
function showBlankWorkspace() {
  S.analyzing=false;S.pgn="";S.total=0;S.idx=0;
  S.positions=[{fen:new Chess().fen()}];
  S.evals=[null];S.bests=[null];S.meta={};S.headers={};
  S.players={w:{name:"White"},b:{name:"Black"}};
  document.title="Chess Review";
  applySettings();
  setBlankWorkspace(true);
  computeDerived();
  renderAll();
}

function closeReviewGame() {
  if (S.blank) return;
  ++_librarySelection;
  if (S.reorganize) toggleReorganize();
  resetReviewGame();
  const hash = location.hash.slice(1);
  try {
    window.sessionStorage.removeItem("job:blank-workspace");
    if (hash) window.sessionStorage.removeItem("job:" + hash);
  } catch { /* The page still switches to the search if session storage is unavailable. */ }
  if (hash) window.history.replaceState(null, "", location.pathname + location.search);
  Object.assign(S, {
    flipped: false, meSide: "w", playerKnown: false, clocks: [], searchPreviews: [],
    openingHeader: null, progress: 0, completed: 0, analysisError: null,
    restoredAnalysis: false, progressiveAccuracy: false, _panelNeedsLive: false, reviewDepth: null,
    _sacCache: [], _forcedCache: [],
  });
  UI.evalbar.replaceChildren();
  showBlankWorkspace();
  renderCoachAvatar();
  renderLibrary();
  UI.archive.focus();
}

/* ---------------- Load / switch a game ----------------
   Loads a game's data into the already-built UI and renders it. Used both for the first load
   and for switching to another library game in place — no page reload, so there's no black flash
   between games; only the panels' data and the board orientation change. */
async function applyGame(payload) {
  assertReviewableVariant({pgn: payload.pgn});
  const positions = buildPositions(payload.pgn);
  if (positions.length < 2) throw new Error("Load a game with moves to review. Standalone positions are not supported.");
  const wasBlank=S.blank, selection=++_librarySelection;
  const inferredName = await rememberAnalyzedGame(payload, browserAPI.storage.local);
  if(selection!==_librarySelection)return;
  const platformGame = historyGame(payload);
  const automaticIdentity = !!platformGame || payload.meta?.identityMode === "automatic" || (!payload.meta?.myName && payload.meta?.playerKnown == null);
  if(automaticIdentity){
    // Platform games use the layered resolver (signed-in account → remembered account →
    // game history → verified bottom player); anything else keeps the history inference.
    let myName=inferredName, identitySource=inferredName?"history":null;
    if(platformGame){
      const identity=await identityForGame(browserAPI.storage.local,{site:platformGame.site,
        players:{w:platformGame.white,b:platformGame.black},perspective:payload.meta?.perspective});
      myName=identity.name;identitySource=identity.source;
    }
    payload={...payload,meta:{...payload.meta,identityMode:"automatic",myName,playerKnown:!!myName,identitySource}};
  }
  if(selection!==_librarySelection)return;
  if(wasBlank){
    await Promise.all([loadBook(),loadCalibration().catch(error=>{console.warn(error);return null;})]);
    if(selection!==_librarySelection)return;
  }
  // Resolve the cache before replacing the current review so a close or another choice can win.
  let saved = payload.analysis;
  if (!("analysis" in payload)) {
    const key = "analysis:" + currentGameId(payload);
    try { saved = (await browserAPI.storage.local.get(key))[key]; } catch {}
    if (selection !== _librarySelection) return;
  }
  mountReviewGame(payload, positions, saved, wasBlank);
  if (payload.brilliantMove) jumpToBrilliant(payload.brilliantMove);
  if (wasBlank && payload.source === "archive") revealLoadedMoves();
}

function mountReviewGame(payload, positions, saved, wasBlank) {
  if(wasBlank){setBlankWorkspace(false);renderCoachAvatar();}
  resetReviewGame();

  applySettings();

  S.analyzing = true;
  S.pgn = payload.pgn;
  S.meta = payload.meta || {};
  S.headers = parseHeaders(payload.pgn);
  S.clocks = parseClocks(payload.pgn, true);
  S.positions = positions;
  S.total = S.positions.length - 1;
  S.evals = new Array(S.total + 1).fill(null);
  S.bests = new Array(S.total + 1).fill(null);
  S.searchPreviews = new Array(S.total + 1).fill(null);
  S._sacCache = []; S._forcedCache = []; S._panelCache = null;
  S.progress = 0;
  S.completed = 0;
  S.analysisError = null;
  S.openingHeader = deriveOpening(S.headers);
  S.opening = S.openingHeader;
  const { players, meSide, playerKnown } = derivePlayers(S.headers, S.meta, "");
  S.players = players;
  const flip = S.meta && S.meta.flip;
  const side = flip === true ? "b" : flip === false ? "w" : meSide;
  // An imported game is seen from the imported player's side, though only named "you" if it is you.
  const viewSide = !playerKnown && S.meta?.imported === true && typeof flip === "boolean" ? side : meSide;
  S.meSide = viewSide; S.playerKnown = playerKnown; S.flipped = side === "b"; S.idx = 0;

  // An imported review brings its depth; a saved one reopens at the depth it was analyzed at.
  S.reviewDepth = validReviewDepth(payload.depth) ?? (saved?.pgn === payload.pgn ? validReviewDepth(saved.depth) : null);
  const restored = canRestoreAnalysis(saved);
  S.restoredAnalysis = restored;
  S.lineWork = null;
  S.progressiveAccuracy = false;
  S._panelNeedsLive = false;
  if (restored) {
    const oldSettings = JSON.parse(saved.settingsKey), currentSettings = JSON.parse(analysisSettingsKey());
    S._panelNeedsLive = !!saved.panelNeedsLive || [5,7,8].some(i => oldSettings[i] !== currentSettings[i]);
    S.analyzedSettings = analyzedSettings();
    S.evals = saved.evals;
    S.bests = saved.bests;
    S.analyzedMultipv = saved.multipv || null;
    S.activeEngineBuild = saved.engineBuild || S.settings.enginePath;
    S.analyzedSettingsKey = analysisSettingsKey();
    // Validate and hydrate any saved variations even for a progressive review.
    const missing = missingReviewLines(S.settings.classifyLines);
    S.analyzing = missing.length > 0 && !progressiveReview();
    S.progress = S.total;
    S.completed = S.total;
  }

  document.title = `${players.w.name} vs ${players.b.name} — Chess Review`;
  computeDerived();
  renderAll();
  if (!accuracyLayoutExpanded()) reflowAccuracy(false);
  renderLibrary();
  requestAnimationFrame(alignPlayers);
  rememberReviewJob();
  if (!restored) startAnalysis();
  else if (S.analyzing) startAnalysis({preserveCompleted:true});
  else {
    if (progressiveReview()) schedulePanelPrecalculation();
    syncRestoredBrilliants();
  }
  if(wasBlank)initTabZoom();
}

function resetReviewGame() {
  _pendingBrilliantPly = null;
  libraryImport?.gameReset();
  explanationPreview.cancel();
  _cancelPromotion?.();
  _cancelBoardDrag?.();
  clearTimeout(_reanalyzeT);
  clearTimeout(_typeT);
  coachTalk(false);
  resetLiveEngine();
  S.batchGen++;
  S.engineFallbackBuild = null;
  S.activeEngineBuild = null;
  terminateEngines();
  resetHelperEngine();
  S.threatCache.clear();
  if (S.autoTimer) { clearInterval(S.autoTimer); S.autoTimer = null; }
  stopLineWalk();
  clearTimeout(S.practice?.rollT);
  clearDemoTimers(); removeMoveCallout();
  S.practice = null; S.practiceHint = null;
  S.analysisMode = false; S.variation = null;
  S.selectedSq = null; S.userArrows = []; S.userMarks = [];
  revRefs = null; statsRefs = null; _lastCommentKey = -1; _ipSig = null;
  _movesSig = null; _movesClassSig = null;
}

/* ---------------- Start ---------------- */
// Layout follows the CSS viewport. Opening and resizing preserve browser zoom;
// only an explicit layout reset restores 100%.
const TOPBAR_H = 52;
let _fittedDip = null;
let _zoomInit = null;
let _zoomResizeBound = false;
function layoutPageSize(layout) {
  const {maxR,maxB}=layoutExtent(layout);
  return {pageW:maxR+CANVAS_MARGIN,pageH:TOPBAR_H+maxB+CANVAS_MARGIN};
}
function fitViewport() {
  if(!UI.canvas)return;
  _fittedDip={w:window.innerWidth,h:window.innerHeight};
  applyLayout();growCanvas();requestAnimationFrame(alignPlayers);
}
async function initTabZoom({resetZoom=false}={}) {
  if(!_zoomInit)_zoomInit=(async()=>{
    try {
      const tabs=browserAPI?.tabs;
      // Changing zoom while the loading mark is visible makes it resize and move,
      // and opens Chrome's zoom bubble. Only change it for an explicit reset.
      // Iframes always render their requested CSS size and never change the host tab.
      if(resetZoom&&!screenPreview&&tabs?.getCurrent){
        const tab=await tabs.getCurrent();
        if(tab?.id!=null&&Math.abs((await tabs.getZoom(tab.id))-1)>.005){
          await tabs.setZoomSettings(tab.id,{scope:"per-tab",mode:"automatic"}).catch(()=>{});
          if(Math.abs((await tabs.getZoom(tab.id))-1)>.005)await tabs.setZoom(tab.id,1);
        }
      }
    } finally {fitViewport();}
  })().catch(()=>{_zoomInit=null;fitViewport();});
  await _zoomInit;
  if(!_zoomResizeBound){
    _zoomResizeBound=true;
    window.addEventListener('resize',fitViewport);
  }
  // Allow later explicit resets to restore 100% after manual browser zoom.
  _zoomInit=null;
}
function dismissStartup() {
  document.body.removeAttribute("data-starting");
  const root = document.getElementById("root");
  root.removeAttribute("inert");
  root.removeAttribute("aria-busy");
  document.getElementById("startup")?.remove();
}
async function showReadyWorkspace() {
  if (!document.body.hasAttribute("data-starting")) return;
  // Decode the actual saved piece set, including a flipped board, before revealing it.
  // A missing image must not leave the workspace stuck behind the startup screen.
  await Promise.all([...document.querySelectorAll("#boardWrap .piece-img")].map(img => img.decode?.().catch(() => {})));
  await new Promise(resolve => requestAnimationFrame(() => {
    alignPlayers();
    document.body.removeAttribute("data-starting");
    resolve();
  }));
  const startup = document.getElementById("startup");
  if (startup && S.settings.uiAnim !== false && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    // Paint the closed shutters before changing their transforms, even on a warm launch.
    // Keep the workspace inert until the reveal finishes. A fallback also handles
    // background tabs or a motion preference changing during the transition.
    await new Promise(resolve => requestAnimationFrame(resolve));
    await new Promise(resolve => {
      const finish = event => {
        if (event && (event.target !== shutter || event.propertyName !== "transform")) return;
        clearTimeout(timer);
        shutter.removeEventListener("transitionend", finish);
        resolve();
      };
      const shutter = startup.querySelector(".startup-top");
      const timer = setTimeout(finish, 650);
      shutter.addEventListener("transitionend", finish);
      startup.classList.add("opening");
    });
  }
  dismissStartup();
}
(async function main() {
  try {
    if(screenPreview){
      let snapshot=null;
      if(screenPreview.viewport)try{snapshot=JSON.parse(window.sessionStorage.getItem("screen-size-preview"));}catch{}
      await screenPreview.configure(await platformAPI.storage.local.get(screenPreview.viewport?null:["settings","layout","layoutMode","layoutVersion"]),snapshot);
    }
    else await resetSettingsForRelease({ reason: "startup" });
    // Load review data alongside the job and preferences while the startup mark is visible.
    const dataReady = blankLaunch&&!screenPreview ? Promise.resolve()
      : Promise.all([loadBook(), loadCalibration().catch(error => {console.warn(error);return null;})]);
    const [payload, store] = await Promise.all([loadJob(), browserAPI.storage.local.get(["settings", "username", "layout", "layoutMode", "layoutVersion", "library", LANGUAGE_STORAGE_KEY])]);
    // English unless the person chose another language from the flag beside Settings.
    // The browser's language is never used to guess one.
    const savedLanguage = isSupportedLanguage(store[LANGUAGE_STORAGE_KEY]) ? store[LANGUAGE_STORAGE_KEY] : null;
    if (savedLanguage && savedLanguage !== DEFAULT_LANGUAGE) await loadUiLanguage(savedLanguage);
    if (!screenPreview) browserAPI.storage.onChanged?.addListener(languageStorageChanged);
    S.library = Array.isArray(store.library) ? store.library : [];
    S.settings = { ...DEFAULT_SETTINGS, ...(store.settings || {}) };
    const loadedSettings = structuredClone(S.settings);
    if (!store.settings?.uiSetup && !store.layout && !PANEL_DESIGNS.some(design => store.settings?.[design.setting] != null)) {
      Object.assign(S.settings, UI_SETUPS.modern.designs, {uiSetup: 'modern', uiSetupBase: 'modern'});
    }
    if (!store.settings?.nativeSizingVersion) {
      if (S.settings.insightFont === 18) S.settings.insightFont = 16;
      S.settings.nativeSizingVersion = 1;
    }
    S.settings.learningTransition = presentationFor(store.settings || {});
    for (const key of ["showConcepts", "conceptsEnabled", "conceptGroups", "disabledConcepts", "conceptsView", "conceptsDefaultedOff"]) delete S.settings[key];
    migrateVisualAssetSettings(S.settings);
    normalizePanelDesigns(S.settings);
    // Upgrade Modern's former default once; later individual design choices stick.
    if (S.settings.uiSetup === 'modern' && !S.settings.modernEngineVersion) {
      if (S.settings.engineDesign === 'original') S.settings.engineDesign = 'minimal';
      S.settings.modernEngineVersion = 1;
    }
    if (S.settings.uiSetup === 'modern' && !S.settings.modernMovesVersion) {
      if (['original', 'full'].includes(S.settings.movesDesign)) S.settings.movesDesign = 'zoom20';
      S.settings.modernMovesVersion = 1;
    }
    if (S.settings.uiSetup === 'modern' && (S.settings.modernGraphVersion || 0) < 2) {
      if (S.settings.graphDesign === 'bars' || !S.settings.modernGraphVersion && S.settings.graphDesign === 'original') {
        S.settings.graphDesign = UI_SETUPS.modern.designs.graphDesign;
      }
      S.settings.modernGraphVersion = 2;
    }
    if (S.settings.uiSetup === 'modern' && !S.settings.modernQualityVersion) {
      if (S.settings.accuracyQualityDesign === 'original') S.settings.accuracyQualityDesign = 'distribution';
      S.settings.modernQualityVersion = 1;
    }
    // Restore the stacked overview once for Modern. Keep Custom layouts and later selections.
    if (S.settings.uiSetup === 'modern' && (S.settings.modernAccuracyVersion || 0) < 2) {
      if (S.settings.accuracyDesign === 'phases-band') S.settings.accuracyDesign = UI_SETUPS.modern.designs.accuracyDesign;
      S.settings.modernAccuracyVersion = 2;
    }
    migrateEngineSettings(S.settings);
    delete S.settings.wrongSound; // older selectable mistake cues were removed
    delete S.settings.loaderStyle;
    if (S.settings.barStyle === "flat") S.settings.barStyle = "flat2"; // Flat was retired in favour of Flat v2
    if (S.settings.bg === "default" || S.settings.bg === "ember") S.settings.bg = "color";
    if (S.settings.coach === "old_soviet_rework") S.settings.coach = "old_soviet"; // the rework became the canonical "Old Soviet"
    S.settings.density = "compact"; // density picker removed — compact is the only layout now
    // New default coach is Old Soviet — bump anyone still on the old "mentor" default
    // (one-time, so a later deliberate choice of any coach sticks).
    if (!S.settings.coachDefaulted) {
      if (!store.settings || store.settings.coach == null || store.settings.coach === "mentor") {
        S.settings.coach = "old_soviet";
      }
      S.settings.coachDefaulted = true;
    }
    delete S.settings.coachPlain; // Retired special replies setting.
    // One-time bump of the old shallow default depth (12) to the new classification depth.
    // Keyed on a flag so a deliberate later choice of a low depth isn't overridden again.
    if (!S.settings.depthBumped) {
      if ((store.settings?.engineDepth ?? 12) <= 12) S.settings.engineDepth = Math.max(S.settings.engineDepth, 16);
      S.settings.depthBumped = true;
    }
    // Retain older saved preferences within the current three-line limit.
    if (S.settings.engineLines > ENGINE_MAX_LINES) S.settings.engineLines = ENGINE_MAX_LINES;
    // Existing edited presets become Custom without changing their designs or saved boxes.
    const savedLayout = store.layoutVersion === LAYOUT_VERSION && store.layout;
    const trackedSetup = store.settings?.uiSetupBase === S.settings.uiSetup;
    if (!UI_SETUPS[S.settings.uiSetup] || (S.settings.uiSetup !== 'custom' &&
      (!setupDesignsMatch() || !trackedSetup && savedLayout && !setupLayoutMatches(savedLayout,store.layoutMode)))) {
      customUiSetupPatch();
    }
    const migration = {};
    if (!store.settings?.nativeSizingVersion) migration.nativeSizingVersion = 1;
    for (const key of new Set([...Object.keys(loadedSettings), ...Object.keys(S.settings)])) {
      if (JSON.stringify(loadedSettings[key]) !== JSON.stringify(S.settings[key])) migration[key] = S.settings[key];
    }
    if (Object.keys(migration).length) await writeSettings(migration, Object.keys(migration));
    // Use the saved layout if it matches the current version; otherwise the new default.
    const useStored = store.layoutVersion === LAYOUT_VERSION && store.layout;
    S.layout = useStored ? { ...setupLayout(), ...store.layout } : setupLayout();
    S.layoutMode = useStored ? (store.layoutMode === "custom" ? "custom" : "auto") : setupLayoutMode();
    S._accReflow = null;
    if (!useStored) saveLayout();

    S.username = store.username || "";

    // Resolve review data before mounting. The startup screen also covers async work inside
    // applyGame(), such as remembering the player's identity, so the empty shell never paints.
    await dataReady;         // book + calibration (downloaded in parallel; usually already resolved)
    if(blankLaunch&&payload.source!=="blank"&&!screenPreview)
      await Promise.all([loadBook(),loadCalibration().catch(error=>{console.warn(error);return null;})]);
    // Resolve stored analysis from the payload before mounting.
    if (payload.source!=="blank"&&payload.source!=="profile"&&!("analysis" in payload)) {
      let saved = null;
      try {
        const k = "analysis:" + currentGameId(payload);
        const s = await browserAPI.storage.local.get(k);
        saved = s[k] || null;
      } catch {}
      payload.analysis = saved;
    }
    const sharedProfile = payload.source==="profile" && payload.profile && typeof payload.profile === "object" ? payload.profile : null;
    S.blank=!!sharedProfile||(payload.source==="blank"&&(blankLaunch||screenPreview?.id==="workspace-blank"||screenPreview?.viewport===true));
    buildUI();               // built once; switching games re-uses it (no full page reload)
    if(S.blank)showBlankWorkspace();
    else await applyGame(payload);
    // Fit and reveal the board as soon as it can paint; engine analysis continues normally.
    await initTabZoom();
    await showReadyWorkspace();
    if (sharedProfile) { const sharedJob = location.hash.replace(/^#/, ""); if (sharedJob) await browserAPI.storage.local.remove(`job:${sharedJob}`); selectSection("playstyle", {shared:sharedProfile}); }
    // Two-phase load: now that initialization succeeded, remove the job data so it doesn't accumulate.
    const jobId = location.hash.replace(/^#/, "");
    if (jobId && rememberReviewJob()) {
      await browserAPI.storage.local.remove(`job:${jobId}`);
    }
    if (!screenPreview) learningAnnouncement = mountLearningAnnouncement({document, storage:browserAPI.storage.local,
      motion:()=>S.settings.uiAnim!==false, setEngineExplanations:setCoachEngineReplies, prepare:prepareTourSections,
      navigate:async section=>{
        await selectSection(section, {fromTour:true});
        return currentSection() === section;
      }});
    if(screenPreview?.viewport){
      if(!S.blank&&Number.isInteger(screenPreview.idx))go(screenPreview.idx);
      document.body.dataset.previewReady="true";
    }else if(screenPreview){
      const {mountScreenPreview}=await loadScreenPreviewController();
      await mountScreenPreview({context:screenPreview,document,state:S,openLearning,workspace:()=>learningWorkspace,
        renderAll,renderSettings,toggleSettings,toggleReorganize,openCredits,go,applyUserMove,startPractice,
        stopAnalysis:()=>{S.batchGen++;terminateEngines();S.analyzing=false;},
        close:async()=>{const tab=await platformAPI.tabs.getCurrent();if(tab?.id!=null)await platformAPI.tabs.remove(tab.id);}});
    }
  } catch (err) {
    document.getElementById("root").hidden = true;
    dismissStartup();
    const e = document.getElementById("error");
    e.hidden = false;
    e.textContent = "Error: " + err.message;
    console.error(err);
  }
})();
