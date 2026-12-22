// Player profile — collection orchestration. Fetches the account's games for the
// requested period, replays them into feature rows in small chunks that yield to
// the page, merges into the store and reports progress. Cancellable; a later run
// reuses everything already collected.
import {collectChesscom, collectLichess, normalizeChesscom} from './sources.js';
import {fetchMonthGames, parseGameId, recentChesscomGames} from '../../chesscom.js';
import {monthUrl} from './pgn-source.js';
import {gameFeatures, needsReplay} from './features.js';
import {checkImport, createImportRequest} from '../import-request.js';

function missingGames(games, knownIds) {
  const missing = [];
  for (const raw of games) {
    if (knownIds.has(parseGameId(raw?.url)?.id)) continue;
    const game = normalizeChesscom(raw);
    if (!game || knownIds.has(game.id)) continue;
    knownIds.add(game.id);
    missing.push(game);
  }
  return missing;
}

// A profile can still be fresh locally while the player has just reviewed
// another game. Supplement it without resetting the archive refresh clock.
export async function loadSavedProfile(store, site, account, {checkCurrent, signal} = {}) {
  const saved = await store.loadRows(site, account);
  if (site !== 'chesscom' || !saved.updatedAt) return saved;
  const ids = new Set(saved.rows.map(row => row.id));
  const games = missingGames(await recentChesscomGames(account), ids);
  checkImport(signal);
  // On a new Playstyle request, check just the current month between full
  // refreshes. A failed freshness check must not block a saved profile.
  const checking = checkCurrent?.(saved);
  if (checking) {
    let month = [];
    // A slow optional request should not hold a saved profile for the full import timeout.
    const budget = createImportRequest(signal, 5000);
    try { month = await fetchMonthGames(monthUrl(account, Date.now() / 1000), {signal:budget.signal}); }
    catch { checkImport(signal); }
    finally { budget.dispose(); }
    games.push(...missingGames(month, ids));
  }
  if (!games.length) return saved;
  const extra = [];
  let deadline = performance.now() + 14;
  for (const game of games) {
    checkImport(signal);
    const row = gameFeatures(game, account);
    if (row) extra.push(row);
    if (performance.now() > deadline) { await yieldToPage(); deadline = performance.now() + 14; }
  }
  checkImport(signal);
  if (checking && extra.length) {
    try { return await store.mergeRows(site, account, extra, {supplement:true}); }
    catch { checkImport(signal); } // Keep the profile usable when storage is full.
  }
  return {...saved, rows: saved.rows.concat(extra)};
}

export const PERIODS = [
  {id: 'year', label: 'Past 12 months', months: 12},
  {id: 'calendar', label: 'This year', months: null},
  {id: 'all', label: 'All time', months: Infinity},
  {id: 'custom', label: 'Custom period'},
];
/** Date inputs describe inclusive UTC calendar days, independent of the viewer's timezone. */
export function customPeriodBounds(range) {
  const day = value => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return NaN;
    const ms = Date.parse(value + 'T00:00:00Z');
    return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === value ? ms / 1000 : NaN;
  };
  const start = day(range?.start), end = day(range?.end);
  return Number.isFinite(start) && Number.isFinite(end) && start <= end ? {start, end: end + 86400} : null;
}
export function periodLabel(id, range) {
  if (id !== 'custom') return (PERIODS.find(p => p.id === id) || PERIODS[0]).label;
  const bounds = customPeriodBounds(range);
  if (!bounds) return 'Custom period';
  const date = t => new Date(t * 1000).toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'});
  return `${date(bounds.start)} – ${date(bounds.end - 86400)}`;
}
export function periodStart(id, now = new Date(), range) {
  if (id === 'custom') return customPeriodBounds(range)?.start ?? NaN;
  const period = PERIODS.find(p => p.id === id) || PERIODS[0];
  if (period.id === 'calendar') return Date.UTC(now.getUTCFullYear(), 0, 1) / 1000;
  if (period.months === Infinity) return 0;
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - period.months, 1) / 1000;
}
export function periodRows(rows, id, now = new Date(), range) {
  const period = PERIODS.find(p => p.id === id) || PERIODS[0];
  if (id === 'custom') {
    const bounds = customPeriodBounds(range);
    return bounds ? rows.filter(row => row.t != null && row.t >= bounds.start && row.t < bounds.end && row.t <= now.getTime() / 1000 + 3600).sort((a, b) => a.t - b.t) : [];
  }
  const start = periodStart(period.id, now), end = now.getTime() / 1000 + 3600;
  return rows.filter(row => row.t != null && row.t >= start && row.t <= end).sort((a, b) => a.t - b.t);
}

const yieldToPage = () => new Promise(resolve => setTimeout(resolve, 0));

/**
 * Collect rows for {site, account} back to `since`. Reports via onProgress
 * ({phase:'archives'|'month'|'replay'|'done', ...}). Returns the merged store data.
 */
export async function collectProfile({site, account, since = 0, store, signal, onProgress, onRows, now = new Date()}) {
  const name = String(account || '').trim();
  if (!name) throw new Error('Choose a player first.');
  const existing = await store.loadRows(site, name);
  const known = new Set(existing.months);
  // A wider period than before must revisit months the previous run never asked for.
  const sinceBefore = existing.since || 0;
  // Rows saved before the move-time buckets or the mate-in-one count existed are replayed once more.
  const upgrade = existing.rows.some(needsReplay);
  if (existing.rows.length && (since < sinceBefore || upgrade)) known.clear();
  let replayed = 0, kept = 0, pending = [], months = [];
  const flush = async () => {
    if (!pending.length && !months.length) return;
    const rows = pending; pending = [];
    await store.mergeRows(site, name, rows, {months, since, complete: false});
    months = [];
  };
  const replay = async games => {
    let batch = [], pgns = new Map();
    const publish = () => { if (batch.length) { onRows?.(batch, pgns); batch = []; pgns = new Map(); } };
    let budget = performance.now() + 14;
    for (const game of games) {
      checkImport(signal);
      const row = gameFeatures(game, name);
      replayed++;
      if (row) {
        pending.push(row); batch.push(row); kept++;
        // The engine can use moves already downloaded instead of exporting each
        // game again. These PGNs are transient; stored feature rows stay small.
        const result = game.result === 'w' ? '1-0' : game.result === 'b' ? '0-1' : '1/2-1/2';
        pgns.set(row.id, `[Result "${result}"]\n\n${game.moves.join(' ')} ${result}`);
      }
      if (batch.length >= 40 || performance.now() > budget) { publish(); onProgress?.({phase: 'replay', replayed, kept}); await yieldToPage(); budget = performance.now() + 14; }
    }
    publish();
    if (pending.length >= 200) await flush();
  };
  onProgress?.({phase: 'archives'});
  if (site === 'chesscom') {
    const ids = new Set(existing.rows.map(row => row.id));
    await collectChesscom(name, {since, known, signal, now,
      onMonth: async (url, games, {current}) => {
        await replay(games);
        for (const game of games) ids.add(game.id);
        if (!current) months.push(url);
        if (pending.length >= 200) await flush();
      },
      onProgress: info => onProgress?.({phase: 'month', ...info, replayed, kept})});
    const recent = missingGames(await recentChesscomGames(name, now), ids);
    checkImport(signal);
    await replay(recent);
  } else if (site === 'lichess') {
    const from = existing.rows.length && existing.complete !== false && since >= sinceBefore && !upgrade ? Math.max(since, existing.updatedAt ? Math.floor(existing.updatedAt / 1000) - 86400 : since) : since;
    await collectLichess(name, {since: from, signal, onBatch: replay, onProgress: info => onProgress?.({phase: 'month', ...info, replayed, kept})});
  } else throw new Error('Unsupported site.');
  await flush();
  const data = await store.mergeRows(site, name, [], {since, complete: true});
  onProgress?.({phase: 'done', replayed, kept, total: data.rows.length});
  return data;
}
