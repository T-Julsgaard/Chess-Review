// Library import: fetch a player's most recent games and review them one after another in
// the open review, so the board, the panels and the library fill in as each game is analyzed.
// The review itself is the normal one (same engine, scoring and saving); this module only
// queues games, estimates how long the queue takes on this computer and drives the
// library's import drawer.
import {monthStart, playerArchive} from './review-archive-source.js';
import {ProfileAccountNotFoundError, parseMovetext} from './profile/sources.js';
import {knownAccounts, IDENTITY_KEY} from './identity.js';
import {inferredPlayer, PLAYER_HISTORY_KEY} from './player-history.js';
import {importDelay} from './import-request.js';
import {LIBRARY_LIMIT, importRoom, displacedBy} from './library-capacity.js';

/** What to import: a number of recent games, or every game of a period (counted before anything is analyzed). */
export const IMPORT_RANGES = [
  {id: 'last10', label: 'Last 10 games', count: 10},
  {id: 'last25', label: 'Last 25 games', count: 25},
  {id: 'last50', label: 'Last 50 games', count: 50},
  {id: 'last100', label: 'Last 100 games', count: 100},
  {id: 'week', label: 'Past 7 days', days: 7},
  {id: 'month', label: 'Past 30 days', days: 30},
  {id: 'quarter', label: 'Past 3 months', days: 91},
  {id: 'year', label: 'This year', year: true},
];
export const rangeById = id => IMPORT_RANGES.find(range => range.id === id) || IMPORT_RANGES[0];
/** A period never queues more games than the library keeps. */
export const IMPORT_LIMIT = LIBRARY_LIMIT;
/** Depths offered for an import; the current Engine depth setting is added when it is another. */
export const IMPORT_DEPTHS = [12, 14, 16, 18, 20];
const DEPTH_NAMES = {12: 'Fast', 16: 'Recommended', 20: 'Deep'};
export function depthLabel(depth) { return DEPTH_NAMES[depth] ? `${depth} · ${DEPTH_NAMES[depth]}` : String(depth); }
/** How much longer each extra ply of depth takes, roughly. */
const DEPTH_GROWTH = 1.45;
export const IMPORT_STORE_KEY = 'libraryImport:v1';
export const SPEED_STORE_KEY = 'analysisSpeed:v1';
/** Plies assumed per game before the games themselves are known. */
export const TYPICAL_PLIES = 80;
/** Per game: loading it onto the board and starting the engines. */
export const GAME_OVERHEAD_MS = 1500;
/** How many positions the first guess is worth against live measurements. */
const PRIOR_POSITIONS = 40;
const SITES = {chesscom: 'Chess.com', lichess: 'Lichess'};
const USERNAME = /^[\w-]{2,30}$/;

/* ---------------- Time estimates ---------------- */

// Keep the original one-line keys. Alternatives add a depth-based search
// even when the scoring pass uses the fixed Lite node budget.
function speedGroup(settings) {
  const path = settings.enginePath || 'nnue';
  return settings.classifyLines > 1 ? path + ':pv' + settings.classifyLines : path;
}
export function speedKey(settings = {}) {
  const group = speedGroup(settings);
  return group === 'sf19lite' ? group : group + ':d' + (Number(settings.engineDepth) || 16);
}
/** Rough starting cost until this computer has measured the selected line count. */
export function guessWorkerMs(settings = {}) {
  const depthCost = 1600 * DEPTH_GROWTH ** ((Number(settings.engineDepth) || 16) - 16);
  const primary = settings.enginePath === 'sf19lite' ? 450 : depthCost;
  return Math.round(primary + depthCost * Math.max(0, (settings.classifyLines || 1) - 1));
}
/**
 * Milliseconds one engine spends per position with these settings, and where the number
 * comes from: 'measured' at this depth, 'scaled' from the nearest measured depth of the same
 * engine, or a first 'guess'.
 */
export function workerSpeed(speeds, settings = {}) {
  const exact = speeds?.[speedKey(settings)]?.ms;
  if (Number.isFinite(exact) && exact > 0) return {ms: exact, source: 'measured'};
  const path = speedGroup(settings);
  if (path !== 'sf19lite') {
    const depth = Number(settings.engineDepth) || 16;
    let nearest = null;
    for (const [key, value] of Object.entries(speeds || {})) {
      const match = /^(.+):d(\d+)$/.exec(key);
      if (!match || match[1] !== path || !(value?.ms > 0)) continue;
      const measured = Number(match[2]);
      if (!nearest || Math.abs(measured - depth) < Math.abs(nearest.depth - depth)) nearest = {depth: measured, ms: value.ms};
    }
    if (nearest) {
      const factor = settings.enginePath === 'sf19lite'
        ? guessWorkerMs(settings) / guessWorkerMs({...settings, engineDepth: nearest.depth})
        : DEPTH_GROWTH ** (depth - nearest.depth);
      return {ms: Math.round(nearest.ms * factor), source: 'scaled'};
    }
  }
  return {ms: guessWorkerMs(settings), source: 'guess'};
}
export function workerMs(speeds, settings) { return workerSpeed(speeds, settings).ms; }
/** Fold one finished review into the stored speeds. Tiny runs say little and are ignored. */
export function recordSpeed(speeds, settings, {positions, ms, workers = 1}, now = Date.now()) {
  if (!(positions >= 8) || !(ms > 0)) return speeds;
  const sample = ms * Math.max(1, workers) / positions;
  const previous = speeds?.[speedKey(settings)]?.ms;
  const next = Number.isFinite(previous) ? previous * 0.6 + sample * 0.4 : sample;
  return {...speeds, [speedKey(settings)]: {ms: Math.round(next), at: now}};
}
/** Wall-clock milliseconds to review `games` games with `plies` moves between them. */
export function estimateMs({games, plies, msPerWorker, workers = 1}) {
  if (!games) return 0;
  return (plies + games) * msPerWorker / Math.max(1, workers) + games * GAME_OVERHEAD_MS;
}
export function formatDuration(ms) {
  const minutes = Math.round(ms / 60000);
  if (ms < 45000 || minutes < 1) return 'under a minute';
  if (minutes < 60) return minutes + ' min';
  const hours = Math.floor(minutes / 60), rest = minutes % 60;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}
/** "≈ 6 min", or "< 1 min" for anything shorter. */
export function approx(ms) {
  const text = formatDuration(ms);
  return text === 'under a minute' ? '< 1 min' : '≈ ' + text;
}
/**
 * Live rate for the running queue: the first guess counts as PRIOR_POSITIONS positions,
 * then every analyzed position (finished games and the one in progress) refines it.
 */
export function createRate(priorWallMs) {
  let ms = 0, positions = 0;
  return {
    finish(gamePositions, gameMs) { if (gamePositions > 0 && gameMs > 0) { positions += gamePositions; ms += gameMs; } },
    perPosition(currentPositions = 0, currentMs = 0) {
      // Engine start-up shows as elapsed time with no positions yet; let it count only once work arrives.
      const liveMs = currentPositions > 0 ? currentMs : 0;
      return (priorWallMs * PRIOR_POSITIONS + ms + liveMs) / (PRIOR_POSITIONS + positions + (currentPositions > 0 ? currentPositions : 0));
    },
  };
}

/* ---------------- Finding games ---------------- */

/**
 * The `count` most recent finished games of a player, newest first, played since `since`
 * (seconds, 0 for any time), skipping the ones `skip` rejects (already in the library). Walks
 * back month by month and stops after `maxEmpty` quiet months in a row, so an account's
 * start ends the search.
 */
export async function recentGames(loadMonth, {count, since = 0, skip = () => false, signal, now = new Date(), maxMonths = 60, maxEmpty = 8, onMonth} = {}) {
  const found = [], seen = new Set();
  let empty = 0;
  for (let back = 0; back < maxMonths && found.length < count; back++) {
    // A month that ended before `since` holds nothing wanted, nor does any older one.
    if (since && monthStart(now, 1 - back).getTime() / 1000 <= since) break;
    if (back) await importDelay(120, signal);
    const rows = [];
    await loadMonth(monthStart(now, -back), signal, batch => { rows.push(...batch); });
    rows.sort((a, b) => (b.date || 0) - (a.date || 0));
    for (const row of rows) {
      if (found.length >= count || (since && (row.date || 0) < since)) break;
      const id = row.meta?.gameId;
      if ((id && seen.has(id)) || skip(row)) continue;
      if (id) seen.add(id);
      found.push(row);
    }
    onMonth?.(found.length);
    empty = rows.length ? 0 : empty + 1;
    if (empty >= maxEmpty) break;
  }
  return found;
}
/** Start of a period range in seconds (0 for a number of games). */
export function rangeSince(range, now = new Date()) {
  if (range.year) return Date.UTC(now.getUTCFullYear(), 0, 1) / 1000;
  return range.days ? Math.floor(now.getTime() / 1000) - range.days * 86400 : 0;
}
/** Plies in a PGN's main line. */
export function pliesOf(pgn) {
  return parseMovetext(pgn).moves.length;
}
/** Library ids and platform game ids already reviewed. */
export function libraryIds(library = []) {
  const ids = new Set();
  for (const rec of library) {
    if (rec?.id) ids.add(String(rec.id));
    if (rec?.meta?.gameId) ids.add(String(rec.meta.gameId));
  }
  return ids;
}
/**
 * The payload a queued game is opened with: the account's side faces the user. It carries no
 * page perspective, so the imported account is never taken for the user, and `imported` keeps
 * it out of the evidence of who the user is.
 */
/** `depth`, when given, is the depth this review is analyzed and kept at, apart from the Engine depth setting. */
export function importPayload(game, account, depth = null) {
  const black = String(game.black || '').toLowerCase() === account.toLowerCase();
  const payload = {pgn: game.pgn, source: 'import', meta: {...game.meta, imported: true, flip: black}};
  if (depth != null) payload.depth = depth;
  return payload;
}
/** Prefill: the last import's account, then the saved profile account, the signed-in one, the recurring player. */
export function suggestedAccount(site, {prefs = {}, settings = {}, store = {}} = {}) {
  for (const name of [prefs.accounts?.[site], settings.profileAccounts?.[site], knownAccounts(store, site)[0], inferredPlayer(store, site)])
    if (typeof name === 'string' && USERNAME.test(name.trim())) return name.trim();
  return '';
}

/* ---------------- Drawer + queue ---------------- */

const IMPORT_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/></svg>';
const CLOSE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

/**
 * hooks: settings(), workers(), library(), openGame(payload), progress() → {pgn, completed, total,
 * analyzing, complete, error}, save() → Promise<boolean>, savedId(), current() → {pgn, meta} | null,
 * openSaved(id), restore(game), closeGame(), setOpen(open),
 * field(value, options, onChange, render) → dropdown element, now(); optional archive(site, account)
 * → loadMonth (tests) and gap (ms between games).
 */
export function createLibraryImport({el, storage, hooks, doc = globalThis.document}) {
  const win = doc.defaultView || globalThis;
  let phase = 'idle';                 // idle | form | fetching | running | done
  let site = 'chesscom', rangeId = IMPORT_RANGES[0].id, depth = 16, prefs = {accounts: {}}, speeds = {}, store = {};
  let request = null, queue = [], index = 0, done = 0, failed = 0, rate = null, startedAt = 0;
  let waiter = null, loading = false, gameStartedAt = 0, following = true, lastFollowed = null, lastProgress = 0;
  let message = '', previous = null, lastSavedId = null, ticker = null, stopping = false, settleTimer = null;
  // The games a range holds are counted as soon as the form knows the account, so the estimate
  // is for those exact games. Counting only reads the game lists; nothing is analyzed.
  let preview = null, previewTimer = null;

  const buttonLabel = el('span', {class: 'lib-import-txt'}, 'Import');
  const button = el('button', {type: 'button', class: 'lib-import-btn', 'aria-expanded': 'false',
    'aria-controls': 'libraryImport', title: 'Import recent games from Chess.com or Lichess', onclick: () => toggleForm()},
  el('span', {class: 'lib-import-ico', html: IMPORT_ICON}), buttonLabel);

  // Form
  const sites = el('div', {class: 'li-sites', role: 'group', 'aria-label': 'Chess site'});
  for (const [key, name] of Object.entries(SITES)) sites.append(el('button', {type: 'button', 'data-site': key, onclick: () => { chooseSite(key); schedulePreview(0); }}, name));
  const input = el('input', {class: 'li-input', type: 'text', maxlength: '30', autocomplete: 'off', spellcheck: 'false', autocapitalize: 'none'});
  input.addEventListener('input', () => { prefs.accounts[site] = input.value.trim(); showError(''); schedulePreview(700); });
  // Which games and how deep: two fields side by side. The depth field reads "Depth 16"; its
  // menu names the depths worth naming.
  const rangeSlot = el('div', {class: 'li-slot li-range', title: 'Which games to import'});
  const depthSlot = el('div', {class: 'li-slot li-depth', title: 'How deep the engine analyzes these games. Your Engine depth setting stays as it is.'});
  const picks = el('div', {class: 'li-picks'}, rangeSlot, depthSlot);
  const depthOption = value => el('span', {class: 'li-depth-opt'}, el('span', {class: 'li-k'}, 'Depth '), String(value),
    DEPTH_NAMES[value] ? el('small', {}, DEPTH_NAMES[value]) : null);
  // What it adds up to: the time, then what it is for, then anything to know before starting.
  const estimateValue = el('b');
  const estimateUnit = el('span', {class: 'li-unit'}, 'on this computer');
  const estimateNote = el('span', {class: 'li-est-note'});
  const estimate = el('div', {class: 'li-est', role: 'status'}, el('div', {class: 'li-time'}, estimateValue, estimateUnit), estimateNote);
  const warn = el('p', {class: 'li-warn', hidden: true});
  const go = el('button', {type: 'submit', class: 'li-go'}, 'Import games');
  const error = el('p', {class: 'li-error', role: 'alert', hidden: true});
  const form = el('form', {class: 'li-form', 'aria-label': 'Import games', onsubmit: event => { event.preventDefault(); start(); }},
    el('div', {class: 'li-group'}, sites, input, error), picks, el('div', {class: 'li-sum'}, estimate, warn, go));

  // Progress
  const headline = el('span', {class: 'li-head'});
  const stop = el('button', {type: 'button', class: 'li-stop', onclick: () => stopImport()}, 'Stop');
  const dismiss = el('button', {type: 'button', class: 'li-dismiss', 'aria-label': 'Close', html: CLOSE_ICON, onclick: () => setPhase('idle')});
  const fill = el('i');
  const bar = el('div', {class: 'li-bar', role: 'progressbar', 'aria-label': 'Import progress', 'aria-valuemin': '0', 'aria-valuemax': '100'}, fill);
  const game = el('span', {class: 'li-game'});
  const left = el('span', {class: 'li-left'});
  const status = el('div', {class: 'li-status', 'aria-live': 'polite'},
    el('div', {class: 'li-line'}, headline, stop, dismiss), bar, el('div', {class: 'li-sub'}, game, left));

  const panel = el('div', {class: 'lib-import', id: 'libraryImport', 'data-state': 'idle', 'data-view': 'form'},
    el('div', {class: 'li-inner'}, form, status));
  panel.inert = true;

  function showError(text) {
    error.textContent = text; error.hidden = !text;
    input.classList.toggle('invalid', !!text);
    if (text) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  }
  function chooseSite(key) {
    site = key;
    sites.dataset.site = key;
    for (const b of sites.children) b.setAttribute('aria-pressed', String(b.dataset.site === key));
    input.placeholder = SITES[key] + ' username';
    input.setAttribute('aria-label', input.placeholder);
    input.value = suggestedAccount(key, {prefs, settings: hooks.settings(), store});
    showError('');
  }
  const lite = () => hooks.settings().enginePath === 'sf19lite';
  const importSettings = () => ({...hooks.settings(), engineDepth: depth});
  // The depth these games are reviewed at. The form opens on the Engine depth setting, and
  // picking another depth here never changes that setting: each imported review keeps its own.
  const reviewDepth = () => lite() || depth === (Number(hooks.settings().engineDepth) || 16) ? null : depth;
  function mountDropdowns(refocus) {
    rangeSlot.replaceChildren(hooks.field(rangeId, IMPORT_RANGES.map(range => [range.id, range.label]), id => {
      rangeId = id; mountDropdowns(rangeSlot); schedulePreview(0);
    }));
    const depths = [...new Set([...IMPORT_DEPTHS, Number(hooks.settings().engineDepth) || 16])].sort((a, b) => a - b);
    depthSlot.replaceChildren(hooks.field(depth, depths.map(value => [value, depthLabel(value)]), value => {
      depth = value; mountDropdowns(depthSlot); renderForm();
    }, depthOption));
    depthSlot.hidden = lite();
    picks.classList.toggle('solo', lite());
    // The library's dropdown buttons are untyped; inside this form they would submit it.
    for (const node of [rangeSlot, depthSlot]) for (const b of node.querySelectorAll('button')) b.type = 'button';
    refocus?.querySelector('.lib-dd-btn')?.focus({preventScroll: true});
  }
  const previewKey = () => [site, input.value.trim().toLowerCase(), rangeId].join('|');
  /** Games of the chosen range not yet in the library, newest first, with their lengths. */
  async function findGames(account, signal) {
    const range = rangeById(rangeId), known = libraryIds(hooks.library());
    const games = await recentGames((hooks.archive || playerArchive)(site, account), {signal,
      count: range.count ?? IMPORT_LIMIT + 1, since: rangeSince(range, new Date(hooks.now())),
      skip: row => known.has(String(row.meta?.gameId || ''))});
    return games.map(row => ({...row, plies: pliesOf(row.pgn)})).filter(row => row.plies > 0);
  }
  function failure(cause) {
    return cause instanceof ProfileAccountNotFoundError ? cause.message
      : /429/.test(cause?.message) ? 'Too many requests. Give it a moment and try again.' : 'Couldn’t load games. Check your connection and try again.';
  }
  function schedulePreview(delay) {
    win.clearTimeout(previewTimer);
    const key = previewKey(), account = input.value.trim();
    if (preview?.key === key && preview.status !== 'error') { renderForm(); return; }
    preview?.controller?.abort();
    preview = null;
    if (USERNAME.test(account)) {
      preview = {key, status: 'loading'};
      previewTimer = win.setTimeout(() => runPreview(key, account), delay);
    }
    renderForm();
  }
  async function runPreview(key, account) {
    if (preview?.key !== key) return;
    const controller = new AbortController();
    preview.controller = controller;
    try {
      const games = await findGames(account, controller.signal);
      if (preview?.key !== key) return;
      preview = {key, status: 'ready', games, at: hooks.now()};
    } catch (cause) {
      if (controller.signal.aborted || preview?.key !== key) return;
      preview = {key, status: 'error', error: failure(cause)};
      showError(preview.error);
    }
    renderForm();
  }
  function renderForm() {
    const range = rangeById(rangeId), workers = hooks.workers();
    const speed = workerSpeed(speeds, importSettings());
    const ready = preview?.status === 'ready' && preview.key === previewKey();
    const library = hooks.library(), room = importRoom(library);
    let games = 0, plies = 0, note, removed = 0, full = false;
    if (ready) {
      const queued = preview.games.slice(0, room);
      games = queued.length;
      for (const row of queued) plies += row.plies;
      removed = displacedBy(library, games);
      full = preview.games.length > 0 && !room;
      note = !preview.games.length ? 'No new games in this range'
        : full ? 'The library is full of favorites'
        : preview.games.length > room ? `The newest ${room} new games, as the library keeps ${LIBRARY_LIMIT}`
        : `${games} new ${games === 1 ? 'game' : 'games'}`;
    } else if (preview?.status === 'loading') note = 'Counting games…';
    else if (preview?.status === 'error') note = 'Couldn’t count the games';
    else note = range.count ? `For ${range.count} games of typical length` : 'Enter a username to count the games';
    // Before the count arrives a number of games is estimated at a typical length.
    if (!ready && range.count) { games = range.count; plies = range.count * TYPICAL_PLIES; }
    const known = ready || (range.count && preview?.status !== 'error');
    const timed = known && !full && games > 0;
    estimateValue.textContent = timed ? approx(estimateMs({games, plies, msPerWorker: speed.ms, workers})) : known && !full ? 'Up to date' : '—';
    estimateUnit.hidden = !timed;
    estimateNote.textContent = note;
    estimate.title = speed.source === 'measured' ? 'From earlier reviews on this computer.'
      : speed.source === 'scaled' ? 'From earlier reviews on this computer at another depth.'
      : 'A first guess for this computer. It sharpens once games have been analyzed.';
    estimate.dataset.loading = String(preview?.status === 'loading');
    // Making room removes the games saved longest ago; favorites always stay.
    warn.textContent = full ? 'Unstar some games to make room for new ones.'
      : removed ? `Your library keeps ${LIBRARY_LIMIT} games, so this removes the ${removed === 1 ? 'game' : removed + ' games'} saved longest ago. Favorites stay.` : '';
    warn.hidden = !warn.textContent;
    go.textContent = ready && games ? `Import ${games} ${games === 1 ? 'game' : 'games'}` : 'Import games';
    go.disabled = preview?.status === 'loading' || (ready && !games);
  }
  async function loadStores() {
    try {
      const got = await storage.get([IMPORT_STORE_KEY, SPEED_STORE_KEY, IDENTITY_KEY, PLAYER_HISTORY_KEY]) || {};
      store = got;
      const saved = got[IMPORT_STORE_KEY];
      if (saved && typeof saved === 'object') {
        prefs = {accounts: {...(saved.accounts || {})}};
        if (SITES[saved.site]) site = saved.site;
        if (IMPORT_RANGES.some(range => range.id === saved.range)) rangeId = saved.range;
      }
      if (got[SPEED_STORE_KEY] && typeof got[SPEED_STORE_KEY] === 'object') speeds = got[SPEED_STORE_KEY];
    } catch {}
  }
  async function toggleForm() {
    if (phase === 'fetching' || phase === 'running') return;
    if (phase === 'form') { setPhase('idle'); return; }
    if (phase !== 'done') {
      await loadStores();
      if (!SITES[site]) site = hooks.settings().profileSite === 'lichess' ? 'lichess' : 'chesscom';
    }
    depth = Number(hooks.settings().engineDepth) || 16;
    chooseSite(site);
    mountDropdowns();
    setPhase('form');
    schedulePreview(0);
    (input.value ? go : input).focus({preventScroll: true});
  }
  function setPhase(next) {
    phase = next;
    panel.dataset.state = next;
    panel.inert = next === 'idle';
    // The content stays put while the drawer closes, so it never flashes the other view.
    if (next !== 'idle') panel.dataset.view = next === 'form' ? 'form' : 'status';
    // Once open, menus may reach past the drawer; while it slides they are clipped with it.
    panel.classList.remove('settled');
    win.clearTimeout(settleTimer);
    if (next !== 'idle') settleTimer = win.setTimeout(() => panel.classList.add('settled'), 300);
    else { win.clearTimeout(previewTimer); preview?.controller?.abort(); if (preview?.status === 'loading') preview = null; }
    const busy = next === 'fetching' || next === 'running';
    button.setAttribute('aria-expanded', String(next !== 'idle'));
    button.classList.toggle('on', next !== 'idle');
    button.classList.toggle('busy', busy);
    // The pill keeps its width while busy (the title beside it never shrinks); its icon moves instead.
    button.title = busy ? 'Importing games' : 'Import recent games from Chess.com or Lichess';
    if (busy) { if (!ticker) ticker = win.setInterval(renderStatus, 500); }
    else if (ticker) { win.clearInterval(ticker); ticker = null; }
    if (next !== 'form') renderStatus();
  }

  function positionsLeft() {
    const p = hooks.progress();
    const current = queue[index];
    const inGame = current && p.pgn === current.pgn ? Math.max(0, current.plies + 1 - Math.max(0, p.completed + 1)) : (current ? current.plies + 1 : 0);
    let rest = 0;
    for (let i = index + 1; i < queue.length; i++) rest += queue[i].plies + 1;
    return {inGame, rest, games: queue.length - index - 1, completed: current && p.pgn === current.pgn ? p.completed : 0, p};
  }
  function renderStatus() {
    if (phase === 'idle' || phase === 'form') return;
    const total = queue.length;
    stop.hidden = !(phase === 'fetching' || phase === 'running');
    stop.disabled = stopping;
    dismiss.hidden = !stop.hidden;
    if (phase === 'fetching') {
      headline.textContent = 'Finding games…';
      bar.classList.add('busy'); fill.style.width = '';
      bar.removeAttribute('aria-valuenow');
      game.textContent = SITES[site] + ' · ' + (prefs.accounts[site] || '');
      left.textContent = '';
      return;
    }
    bar.classList.remove('busy');
    if (phase === 'done') {
      if (total) headline.replaceChildren(el('strong', {}, `${done} of ${total}`), ' analyzed');
      else headline.textContent = 'Up to date';
      const percent = total ? Math.round(100 * done / total) : 0;
      fill.style.width = percent + '%';
      bar.setAttribute('aria-valuenow', String(percent));
      game.textContent = message;
      left.textContent = total ? 'took ' + approx(hooks.now() - startedAt).replace('≈ ', '') : '';
      return;
    }
    const {inGame, rest, games, completed, p} = positionsLeft();
    const current = queue[index];
    const elapsed = gameStartedAt ? hooks.now() - gameStartedAt : 0;
    const wall = rate.perPosition(completed, elapsed);
    const remaining = (inGame + rest) * wall + games * GAME_OVERHEAD_MS;
    let all = 0, finished = 0;
    for (let i = 0; i < queue.length; i++) {
      all += queue[i].plies + 1;
      if (i < index) finished += queue[i].plies + 1;
    }
    const percent = all ? Math.min(100, 100 * (finished + Math.max(0, completed)) / all) : 0;
    headline.replaceChildren(el('strong', {}, `${done} of ${total}`), ' analyzed');
    fill.style.width = percent.toFixed(1) + '%';
    bar.setAttribute('aria-valuenow', String(Math.round(percent)));
    if (stopping) { game.textContent = 'Stopping…'; left.textContent = ''; return; }
    const opponent = current ? (String(current.black).toLowerCase() === (prefs.accounts[site] || '').toLowerCase() ? current.white : current.black) : '';
    const moves = current ? Math.ceil(current.plies / 2) : 0;
    const shown = current && p.pgn === current.pgn ? Math.min(moves, Math.ceil(Math.max(0, p.scored ?? p.completed) / 2)) : 0;
    game.textContent = current ? `vs ${opponent} · move ${shown}/${moves}` : '';
    left.textContent = approx(remaining) + ' left';
  }

  function saveSpeed(settings, run) {
    speeds = recordSpeed(speeds, settings, run, hooks.now());
    storage.set({[SPEED_STORE_KEY]: speeds}).catch?.(() => {});
  }

  async function start() {
    const account = input.value.trim();
    if (!USERNAME.test(account)) {
      showError(account ? 'Use 2–30 letters, numbers, underscores or hyphens.' : 'Enter a username to import games.');
      input.focus();
      return;
    }
    prefs.accounts[site] = account;
    storage.set({[IMPORT_STORE_KEY]: {site, range: rangeId, accounts: {...prefs.accounts}}}).catch?.(() => {});
    // A fresh count is used as it is; anything older is fetched again.
    const counted = preview?.status === 'ready' && preview.key === previewKey() && hooks.now() - preview.at < 5 * 60000 ? preview.games : null;
    request = new AbortController();
    const {signal} = request;
    queue = []; index = 0; done = 0; failed = 0; message = ''; stopping = false; lastSavedId = null;
    startedAt = hooks.now();
    hooks.setOpen(true);
    let games = counted;
    if (!games) {
      setPhase('fetching');
      try { games = await findGames(account, signal); }
      catch (cause) {
        setPhase('form');
        if (!signal.aborted) showError(failure(cause));
        return;
      }
      if (signal.aborted) return;
    }
    const known = libraryIds(hooks.library());
    queue = games.filter(row => !known.has(String(row.meta?.gameId || ''))).slice(0, importRoom(hooks.library()));
    preview = null;
    if (!queue.length) {
      message = 'No new games to import.';
      setPhase('done');
      return;
    }
    rate = createRate(workerMs(speeds, importSettings()) / Math.max(1, hooks.workers()));
    previous = hooks.current();
    startedAt = hooks.now();
    setPhase('running');
    for (index = 0; index < queue.length; index++) {
      if (signal.aborted) break;
      renderStatus();
      const outcome = await analyze(queue[index], account, reviewDepth());
      if (outcome === 'done') done++;
      else if (outcome === 'skipped') failed++;
      else if (outcome?.fatal) { message = 'Stopped: ' + outcome.fatal; break; }
      else { if (!signal.aborted) message = 'Stopped because another game was opened.'; break; }
      if (signal.aborted) break;
      // A short pause shows the finished game before the next one replaces it.
      if (index < queue.length - 1) { try { await importDelay(hooks.gap ?? 700, signal); } catch { break; } }
    }
    const userStopped = signal.aborted;
    request = null;
    index = Math.min(index, queue.length);
    if (!message) message = userStopped ? 'Stopped.' : failed ? `${failed} could not be analyzed.` : 'All done.';
    stopping = false;
    setPhase('done');
    if (userStopped) {
      // Leave a finished review on the board: the last imported game, else the game from before.
      if (lastSavedId) await hooks.openSaved(lastSavedId);
      else if (previous) await hooks.restore(previous);
      else hooks.closeGame();
    }
  }

  function analyze(row, account, depth) {
    return new Promise(resolve => {
      let settled = false;
      const finish = outcome => { if (settled) return; settled = true; if (waiter?.finish === finish) waiter = null; resolve(outcome); };
      waiter = {pgn: row.pgn, finish};
      following = true; lastFollowed = null; lastProgress = 0; gameStartedAt = 0;
      loading = true;
      Promise.resolve().then(() => hooks.openGame(importPayload(row, account, depth))).then(async () => {
        loading = false;
        if (settled) return;
        gameStartedAt = hooks.now();
        const p = hooks.progress();
        if (p.pgn !== row.pgn) finish('stopped');
        else if (!p.analyzing && p.complete) { if (await hooks.save()) lastSavedId = hooks.savedId(); finish('done'); }
        else if (!p.analyzing && p.error) finish({fatal: p.error});
      }, () => { loading = false; finish('skipped'); });
    });
  }

  function stopImport() {
    if (!request) return;
    stopping = true;
    renderStatus();
    request.abort();
    waiter?.finish('stopped');
  }

  return {
    button, panel,
    /** The drawer keeps the library open while games are being found or analyzed. */
    pinned: () => phase === 'fetching' || phase === 'running',
    running: () => phase === 'running',
    /**
     * Where the board should be while the queue runs: the newest move whose evaluation and
     * every earlier one are known. Returns null when the user has moved away (following
     * resumes once they come back to the newest analyzed move).
     */
    follow(idx, progress) {
      if (phase !== 'running' || !waiter || loading || stopping) return null;
      const caughtUp = idx >= lastProgress;
      lastProgress = progress;
      if (!following) {
        if (!caughtUp) return null;
        following = true;
      } else if (lastFollowed != null && idx !== lastFollowed) { following = false; return null; }
      return progress;
    },
    followed(idx) { lastFollowed = idx; },
    /** Every finished review reports here: it refines this computer's speed and advances the queue. */
    analysisDone({pgn, positions, ms, workers, settings, saved}) {
      saveSpeed(settings, {positions, ms, workers});
      if (!waiter || waiter.pgn !== pgn) return;
      const {finish} = waiter;
      rate?.finish(positions, ms);
      Promise.resolve(saved).then(ok => { if (ok) lastSavedId = hooks.savedId(); }, () => {})
        .finally(() => finish('done'));
    },
    analysisFailed({pgn, message: text}) {
      if (waiter && waiter.pgn === pgn) waiter.finish({fatal: text || 'the engine stopped.'});
    },
    /** The open review was replaced or closed by something other than the queue. */
    gameReset() {
      if (waiter && !loading) waiter.finish('stopped');
    },
    destroy() { request?.abort(); if (ticker) win.clearInterval(ticker); },
  };
}
