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

export const IMPORT_COUNTS = [5, 10, 25, 50, 100];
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

/** Speeds are kept per engine and search budget; depth does not apply to the node-limited Lite build. */
export function speedKey(settings = {}) {
  return settings.enginePath === 'sf19lite' ? 'sf19lite' : `${settings.enginePath || 'nnue'}:d${Number(settings.engineDepth) || 16}`;
}
/** One engine's time per position before this computer has been measured. */
export function guessWorkerMs(settings = {}) {
  if (settings.enginePath === 'sf19lite') return 450;
  return Math.round(1600 * 1.45 ** ((Number(settings.engineDepth) || 16) - 16));
}
/** Measured (or guessed) milliseconds one engine spends per position with these settings. */
export function workerMs(speeds, settings) {
  const saved = speeds?.[speedKey(settings)]?.ms;
  return Number.isFinite(saved) && saved > 0 ? saved : guessWorkerMs(settings);
}
export function speedMeasured(speeds, settings) {
  return Number.isFinite(speeds?.[speedKey(settings)]?.ms);
}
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
 * The `count` most recent finished standard games of a player, newest first, skipping the
 * ones `skip` rejects (already in the library). Walks back month by month and stops after
 * `maxEmpty` quiet months in a row, so an account's start ends the search.
 */
export async function recentGames(loadMonth, {count, skip = () => false, signal, now = new Date(), maxMonths = 60, maxEmpty = 8, onMonth} = {}) {
  const found = [], seen = new Set();
  let empty = 0;
  for (let back = 0; back < maxMonths && found.length < count; back++) {
    if (back) await importDelay(120, signal);
    const rows = [];
    await loadMonth(monthStart(now, -back), signal, batch => { rows.push(...batch); });
    rows.sort((a, b) => (b.date || 0) - (a.date || 0));
    for (const row of rows) {
      if (found.length >= count) break;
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
/** The payload a queued game is opened with: the account's side faces the user. */
export function importPayload(game, account) {
  const black = String(game.black || '').toLowerCase() === account.toLowerCase();
  return {pgn: game.pgn, source: 'import',
    meta: {...game.meta, flip: black, perspective: {bottom: account, boardFlip: black}}};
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
 * openSaved(id), restore(game), closeGame(), setOpen(open), now(); optional archive(site, account)
 * → loadMonth (tests) and gap (ms between games).
 */
export function createLibraryImport({el, storage, hooks, doc = globalThis.document}) {
  const win = doc.defaultView || globalThis;
  let phase = 'idle';                 // idle | form | fetching | running | done
  let site = 'chesscom', count = 10, prefs = {accounts: {}}, speeds = {}, store = {};
  let request = null, queue = [], index = 0, done = 0, failed = 0, rate = null, startedAt = 0;
  let waiter = null, loading = false, gameStartedAt = 0, following = true, lastFollowed = null, lastProgress = 0;
  let message = '', previous = null, lastSavedId = null, ticker = null, stopping = false;

  const button = el('button', {type: 'button', class: 'lib-import-btn', 'aria-expanded': 'false',
    'aria-controls': 'libraryImport', title: 'Import your recent games', onclick: () => toggleForm()},
  el('span', {class: 'lib-import-ico', html: IMPORT_ICON}), el('span', {}, 'Import'));

  // Form
  const sites = el('div', {class: 'li-sites', role: 'group', 'aria-label': 'Chess site'});
  for (const [key, name] of Object.entries(SITES)) sites.append(el('button', {type: 'button', 'data-site': key, onclick: () => chooseSite(key)}, name));
  const input = el('input', {class: 'li-input', type: 'text', maxlength: '30', autocomplete: 'off', spellcheck: 'false', autocapitalize: 'none'});
  input.addEventListener('input', () => { prefs.accounts[site] = input.value.trim(); showError(''); });
  const counts = el('div', {class: 'li-counts', role: 'radiogroup', 'aria-label': 'Number of games'});
  for (const n of IMPORT_COUNTS) counts.append(el('button', {type: 'button', role: 'radio', 'data-count': n,
    onclick: () => { count = n; renderForm(); }}, String(n)));
  counts.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const at = IMPORT_COUNTS.indexOf(count) + (event.key === 'ArrowRight' ? 1 : -1);
    count = IMPORT_COUNTS[Math.max(0, Math.min(IMPORT_COUNTS.length - 1, at))];
    renderForm();
    counts.querySelector(`[data-count="${count}"]`)?.focus();
  });
  const estimateValue = el('b');
  const estimate = el('span', {class: 'li-est'}, el('small', {}, 'On this device'), estimateValue);
  const go = el('button', {type: 'submit', class: 'li-go'}, 'Import');
  const error = el('p', {class: 'li-error', role: 'alert', hidden: true});
  const form = el('form', {class: 'li-form', 'aria-label': 'Import games', onsubmit: event => { event.preventDefault(); start(); }},
    sites, input,
    el('div', {class: 'li-row'}, el('span', {class: 'li-lbl'}, 'Games'), counts),
    el('div', {class: 'li-foot'}, estimate, go), error);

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
  function renderForm() {
    for (const b of counts.children) {
      const on = Number(b.dataset.count) === count;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    }
    const settings = hooks.settings();
    const ms = estimateMs({games: count, plies: count * TYPICAL_PLIES, msPerWorker: workerMs(speeds, settings), workers: hooks.workers()});
    estimateValue.textContent = approx(ms);
    estimate.title = speedMeasured(speeds, settings)
      ? 'Estimated from earlier reviews on this computer, for games of typical length.'
      : 'A first guess for this computer. It sharpens once games have been analyzed.';
  }
  async function loadStores() {
    try {
      const got = await storage.get([IMPORT_STORE_KEY, SPEED_STORE_KEY, IDENTITY_KEY, PLAYER_HISTORY_KEY]) || {};
      store = got;
      const saved = got[IMPORT_STORE_KEY];
      if (saved && typeof saved === 'object') {
        prefs = {accounts: {...(saved.accounts || {})}};
        if (SITES[saved.site]) site = saved.site;
        if (IMPORT_COUNTS.includes(saved.count)) count = saved.count;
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
    chooseSite(site);
    renderForm();
    setPhase('form');
    (input.value ? go : input).focus({preventScroll: true});
  }
  function setPhase(next) {
    phase = next;
    panel.dataset.state = next;
    panel.inert = next === 'idle';
    // The content stays put while the drawer closes, so it never flashes the other view.
    if (next !== 'idle') panel.dataset.view = next === 'form' ? 'form' : 'status';
    button.setAttribute('aria-expanded', String(next !== 'idle'));
    button.classList.toggle('on', next !== 'idle');
    if (next === 'fetching' || next === 'running') { if (!ticker) ticker = win.setInterval(renderStatus, 500); }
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
    const shown = current && p.pgn === current.pgn ? Math.min(moves, Math.ceil(Math.max(0, p.completed) / 2)) : 0;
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
    storage.set({[IMPORT_STORE_KEY]: {site, count, accounts: {...prefs.accounts}}}).catch?.(() => {});
    request = new AbortController();
    const {signal} = request;
    queue = []; index = 0; done = 0; failed = 0; message = ''; stopping = false; lastSavedId = null;
    startedAt = hooks.now();
    hooks.setOpen(true);
    setPhase('fetching');
    const known = libraryIds(hooks.library());
    let games;
    try {
      games = await recentGames((hooks.archive || playerArchive)(site, account), {count, signal,
        skip: row => known.has(String(row.meta?.gameId || ''))});
    } catch (cause) {
      if (signal.aborted) { setPhase('form'); return; }
      setPhase('form');
      showError(cause instanceof ProfileAccountNotFoundError ? cause.message
        : /429/.test(cause?.message) ? 'Too many requests. Give it a moment and try again.' : 'Couldn’t load games. Check your connection and try again.');
      return;
    }
    if (signal.aborted) return;
    queue = games.map(row => ({...row, plies: pliesOf(row.pgn)})).filter(row => row.plies > 0);
    if (!queue.length) {
      message = 'No new games to import.';
      setPhase('done');
      return;
    }
    const settings = hooks.settings();
    rate = createRate(workerMs(speeds, settings) / Math.max(1, hooks.workers()));
    previous = hooks.current();
    startedAt = hooks.now();
    setPhase('running');
    for (index = 0; index < queue.length; index++) {
      if (signal.aborted) break;
      renderStatus();
      const outcome = await analyze(queue[index], account);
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

  function analyze(row, account) {
    return new Promise(resolve => {
      let settled = false;
      const finish = outcome => { if (settled) return; settled = true; if (waiter?.finish === finish) waiter = null; resolve(outcome); };
      waiter = {pgn: row.pgn, finish};
      following = true; lastFollowed = null; lastProgress = 0; gameStartedAt = 0;
      loading = true;
      Promise.resolve().then(() => hooks.openGame(importPayload(row, account))).then(async () => {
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
