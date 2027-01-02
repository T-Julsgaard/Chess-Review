import fs from 'node:fs';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';
import { Chess } from '../../lib/chess.js';
import { flagCodeForCountryId, countryNameForId } from '../../flags.js';
import { BADGE_APPEARANCES, BADGE_FONTS, MOVE_GRADE_CONFIG, moveGrade, gradeText, gradeLabel, gradeSvg } from '../../move-grades.js';
import { CATEGORY_SYMBOLS, CATEGORY_SYMBOL_OPTIONS, categoryBadgeSymbol, cleanBadgeSymbols } from '../../lib/category-badges.js';
import { CATEGORY_LABEL_FONT, categoryLabelPng } from '../../lib/category-label.js';
import {expectedPoints, SF19_OUTCOME} from '../../lib/public-scoring.js';
import {createRatingEstimates, createButton as ratingButton} from '../../lib/rating-comparison.js';
import {calibratedReview,scoringEvidenceComplete,ratingEvidenceComplete,ratingSearchPlan} from '../../lib/calibrated-review.js';
import {gameStatistics,GAME_PHASES,criticalReply,CLEAR_WIN_CP} from '../../lib/game-statistics.js';
import {PANEL_DESIGNS,panelDesign,normalizePanelDesigns} from '../../lib/panel-designs.js';
import {UI_SETUPS,MODERN_LAYOUT} from '../../lib/ui-setups.js';
import {createOverviewReveal} from '../../lib/overview-reveal.js';
import {SIDES_DESIGNS,renderSidesOverview,sidesFill,sidesOrder} from '../../lib/accuracy-sides.js';
import {createAccuracyNavigation} from '../../lib/accuracy-navigation.js';
import {createReviewArchive} from '../../lib/review-archive.js';
import {createLibraryImport} from '../../lib/library-import.js';
import {trimLibrary} from '../../lib/library-capacity.js';
import {reviewButtonSummary} from '../../lib/button-preview.js';
import {brilliantMoves, needsBrilliants, brilliantEntries, moveLabel, pgnDate, imageFileName} from '../../lib/brilliant-moves.js';
import {phasePerformance} from '../../lib/phase-performance.js';
import {analyseCalibratedPosition, verifySf19Offer} from '../../lib/calibrated-search.js';
import {LearningWorkspace} from '../../lib/learning/workspace.js';
import {mountLearningAnnouncement} from '../../lib/learning-announcement.js';
import {presentationFor} from '../../lib/learning/presentations.js';
import {panelScale,panelGroupBounds,scalePanelGroup,movePanelGroup} from '../../lib/panel-layout.js';
import {fullHdReferenceLayout,viewportGrowth,sectionRailFitsBeside,SECTION_ROW_HEIGHT} from '../../lib/full-hd-layout.js';
import {createScreenPreviewContext,loadScreenPreviewController} from '../../lib/screen-previews.js';
import {puzzleResultBadge} from '../../lib/puzzle-badge.js';
import {CHECKMATE_BADGES,checkmateBadgeSvg,matedKingSquare,mateMark} from '../../lib/mate-mark.js';
import {moveAnimationDuration, MOVE_ANIMATION_EASING} from '../../lib/move-animation.js';
import {rememberAnalyzedGame,historyGame} from '../../lib/player-history.js';
import {identityForGame, knownAccounts, IDENTITY_KEY} from '../../lib/identity.js';
import {inferredPlayer, inferredPlayerProfile, PLAYER_HISTORY_KEY} from '../../lib/player-history.js';
import {ProfileWorkspace} from '../../lib/profile/workspace.js';
import {StoryWorkspace} from '../../lib/profile/designs/story.js';
import {createReviewEffects} from '../../lib/review-effects.js';
import {createSectionRail} from '../../lib/section-rail.js';
import {explainMove, explanationPv} from '../../lib/move-explanation.js';
import {createMovePreview} from '../../lib/move-preview.js';
import {assertReviewableVariant, variantByName} from '../../lib/variant.js';
import {createTranslator, loadLanguage, LANGUAGES, DEFAULT_LANGUAGE, LANGUAGE_STORAGE_KEY, isSupportedLanguage} from '../../lib/i18n/index.js';
import {createWorkspaceLocalization, uiSource} from '../../lib/i18n/workspace.js';

// Execute the real application in a DOM, stubbing only browser/engine boundaries.
// Automatic startup and imports are omitted; production needs no test exports.
const raw = fs.readFileSync(new URL('../../analysis.js', import.meta.url), 'utf8');
const startup = raw.indexOf('(async function main()');
if (startup < 0) throw Error('Application startup marker missing');
const source = raw.slice(0, startup).replace(/^import .*;\r?\n/gm, '');

// languages: the browser's ordered preferences (never used to pick a language).
// savedLanguage: the stored choice; null leaves it unset, as for a new user.
// settingsTab: the category Settings opens on. The app itself opens on Visual,
// which most suites exercise. null keeps the app's own.
export function app(t, {hardware,languages=['en-US'],savedLanguage='en',settingsTab='visual',url='https://extension.test/analysis.html#test-game',html='<!doctype html><div id="root"></div>'} = {}) {
  const dom = new JSDOM(html, { url, pretendToBeVisual: true });
  Object.defineProperties(dom.window.navigator, {
    language: {configurable:true,value:languages[0]},
    languages: {configurable:true,value:Object.freeze([...languages])},
  });
  if (hardware) Object.defineProperties(dom.window.navigator, {
    hardwareConcurrency: {configurable:true,value:hardware.hardwareConcurrency},
    deviceMemory: {configurable:true,value:hardware.deviceMemory},
  });
  const store = savedLanguage == null ? {} : {language: savedLanguage}, writes = [], timers = new Set();
  const browserAPI = {
    runtime: { getURL: p => `https://extension.test/${p}` },
    storage: { local: {
      async get(key) { return typeof key === 'string' ? { [key]: store[key] } : { ...store }; },
      async set(values) { writes.push(structuredClone(values)); Object.assign(store, structuredClone(values)); },
      async remove(key) { for (const k of Array.isArray(key) ? key : [key]) delete store[k]; },
    } },
  };
  const context = vm.createContext({
    createTranslator, loadLanguage, LANGUAGES, DEFAULT_LANGUAGE, LANGUAGE_STORAGE_KEY, isSupportedLanguage, createWorkspaceLocalization, uiSource,
    window: dom.window, document: dom.window.document, navigator: dom.window.navigator, LearningWorkspace,
    loadLearningWorkspace:async () => ({LearningWorkspace}), presentationFor, mountLearningAnnouncement,
    panelScale,panelGroupBounds,scalePanelGroup,movePanelGroup,fullHdReferenceLayout,viewportGrowth,sectionRailFitsBeside,SECTION_ROW_HEIGHT,UI_SETUPS,MODERN_LAYOUT,
    location: dom.window.location, Node: dom.window.Node, HTMLElement: dom.window.HTMLElement,
    getComputedStyle: dom.window.getComputedStyle, performance, structuredClone,
    URL, TextEncoder, btoa, console, Chess, flagCodeForCountryId, countryNameForId, browserAPI,platformAPI:browserAPI,
    createScreenPreviewContext,loadScreenPreviewController,
    rememberAnalyzedGame,historyGame,identityForGame,knownAccounts,IDENTITY_KEY,inferredPlayer,inferredPlayerProfile,PLAYER_HISTORY_KEY,
    loadProfileWorkspace:async () => ({ProfileWorkspace}),
    loadProfileStory:async () => ({StoryWorkspace}),
    createReviewEffects, createSectionRail, createReviewArchive, createLibraryImport, trimLibrary,
    brilliantMoves, needsBrilliants, brilliantEntries, moveLabel, pgnDate, imageFileName, reviewButtonSummary,
    renderBrilliantImage: async () => { throw Error('No canvas in tests'); }, canvasPng: async () => null,
    explainMove, explanationPv, createMovePreview, assertReviewableVariant, variantByName,
    BADGE_APPEARANCES, BADGE_FONTS, MOVE_GRADE_CONFIG, moveGrade, gradeText, gradeLabel, gradeSvg, puzzleResultBadge, CHECKMATE_BADGES, checkmateBadgeSvg, matedKingSquare, mateMark,
    CATEGORY_SYMBOLS, CATEGORY_SYMBOL_OPTIONS, categoryBadgeSymbol, cleanBadgeSymbols,
    moveAnimationDuration, MOVE_ANIMATION_EASING,
    criticalReply, CLEAR_WIN_CP, createRatingEstimates, ratingButton,
    CATEGORY_LABEL_FONT, categoryLabelPng,
    expectedPoints, SF19_OUTCOME, calibratedReview, scoringEvidenceComplete, ratingEvidenceComplete, ratingSearchPlan, gameStatistics, GAME_PHASES, PANEL_DESIGNS, panelDesign, normalizePanelDesigns, createOverviewReveal, SIDES_DESIGNS, renderSidesOverview, sidesFill, sidesOrder, createAccuracyNavigation, phasePerformance, analyseCalibratedPosition,
    verifySf19Offer, Engine: class { constructor() { throw Error('Unexpected real engine'); } },
    fetch: async () => { throw Error('Unexpected network access'); },
    requestAnimationFrame: () => 0, cancelAnimationFrame() {},
    setTimeout(fn, ms) { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; },
    clearTimeout(id) { clearTimeout(id); timers.delete(id); }, setInterval, clearInterval,
  });
  vm.runInContext(source, context, { filename: 'analysis.js' });
  const run = code => vm.runInContext(code, context);
  const state = run('S');
  if (settingsTab) state.settingsTab = settingsTab;
  Object.assign(state.settings, { sound: false, moveAnim: false, uiAnim: false, coach: '', showThreat: false, engineDepth: 4 });
  context.__publicCalibration = JSON.parse(fs.readFileSync(new URL('../../data/calibration.json', import.meta.url), 'utf8'));
  run('BOOK = {}; CALIB = { ...__publicCalibration, quality: { ...__publicCalibration.quality, outcome: { ...__publicCalibration.quality.outcome, slopePerPawn: 0.3 } } };');
  const replace = (name, fn) => { context.__replacement = fn; run(`${name} = __replacement`); delete context.__replacement; };
  t.after(() => { run('explanationPreview.cancel()'); for (const id of timers) clearTimeout(id); dom.window.close(); });
  return { run, state, context, dom, store, writes, replace,
    start: () => vm.runInContext(raw.slice(startup), context, { filename: 'analysis.js' }),
    call: (name, ...args) => run(name)(...args) };
}

export function loadGame(a, pgn, evals) {
  const S = a.state;
  S.pgn = pgn; S.meta = {}; S.headers = {}; S.openingHeader = null;
  S.positions = a.call('buildPositions', pgn); S.total = S.positions.length - 1;
  S.evals = evals || S.positions.map(() => ({ cp: 0 }));
  S.bests = S.positions.map(() => ({ bestmove: 'a1a1', score: { cp: 0 }, lines: [] }));
  S.players = { w: { name: 'White' }, b: { name: 'Black' } };
  S._sacCache = []; S._forcedCache = []; S.analyzing = false; S.progress = S.total;
  return S;
}

export function branch(a, ply = 0, idx = a.state.total - ply) {
  const S = a.state;
  S.analysisMode = true;
  S.variation = { branchIdx: ply, idx,
    positions: S.positions.slice(ply).map((p, i) => ({ ...p, eval: S.evals[ply + i], best: S.bests[ply + i] })),
  };
  return S.variation;
}

export function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

export async function settle() { for (let i = 0; i < 12; i++) await Promise.resolve(); }

export function fakeEngine(analyse = async (fen,depth,count) => {
  if (!(count > 1)) return {score:{cp:0},bestmove:'e2e4',lines:[]};
  const lines = new Chess(fen).moves({verbose:true}).slice(0,count).map((move,i) =>
    ({score:{cp:0},pv:move.lan,depth,multipv:i+1,bound:'exact'}));
  return {score:{cp:0},bestmove:lines[0]?.pv,lines};
}) {
  return { dead: false, analyse, async setOptions() {}, stop() {}, cancelPending() {}, terminate() { this.dead = true; } };
}
