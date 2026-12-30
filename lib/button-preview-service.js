import {previewGameKey, savedButtonSummary, highlightCategories, BUTTON_PREVIEW_VERSION} from './button-preview.js';
import {MOVE_GRADE_CONFIG, gradeText} from '../move-grades.js';
import {finishedPreviewGame} from './preview-analysis.js';
import {createImportRequest, checkImport, waitImport} from './import-request.js';
import {PLAYER_HISTORY_KEY} from './player-history.js';
import {IDENTITY_KEY, resolveIdentity} from './identity.js';

// Local estimates outlive the background worker's idle shutdown: revisiting a finished game page
// reuses the stored estimate instead of running the preview engine again. Entries are keyed by the
// game and its exact PGN, bounded, versioned, and kept apart from saved full-review evidence.
export const BUTTON_PREVIEW_CACHE_KEY = 'buttonPreviewCache:v1';
export const STORED_PREVIEW_LIMIT = 50;
const validAccuracy = accuracy => ['w','b'].every(side => Number.isFinite(accuracy?.[side]) && accuracy[side] >= 0 && accuracy[side] <= 100);
export function storedPreview(entries, key, pgn) {
  if (!Array.isArray(entries)) return null;
  const entry = entries.find(e => e?.key === key && e.pgn === pgn && e.summary?.version === BUTTON_PREVIEW_VERSION && e.summary.estimated === true);
  return entry && validAccuracy(entry.summary.accuracy) ? entry.summary : null;
}
export function rememberedPreviews(entries, entry) {
  const kept = (Array.isArray(entries) ? entries : []).filter(e => e?.key && e.key !== entry.key);
  return [...kept, entry].slice(-STORED_PREVIEW_LIMIT);
}

// Only send the selected counts and mean grades to the page. Totals are
// integer tenths so rounding happens once, after averaging the review grades.
export function buttonResponse(result) {
  if (!result?.ok || !result.counts) return result;
  const {counts, totals, legacy, ...response} = result;
  response.highlights = {};
  const selections = result.me ? ['w','b'] : ['w','b','both'];
  for (const side of selections) {
    // When neither account nor orientation is known, the button can show
    // explicitly labelled game totals. Combine before ranking and averaging.
    const amounts = {}, sums = {};
    for (const color of side === 'both' ? ['w','b'] : [side]) {
      for (const key of Object.keys(MOVE_GRADE_CONFIG)) {
        const value = counts[color]?.[key], total = totals?.[color]?.[key];
        if (!Number.isInteger(value) || value <= 0 || value > 1024) continue;
        amounts[key] = (amounts[key] || 0) + value;
        sums[key] = (sums[key] ?? 0) + (Number.isInteger(total) ? total : NaN);
      }
    }
    response.highlights[side] = highlightCategories(amounts, result.estimated, legacy).map(({key,rank}) => {
      const count = amounts[key] || 0;
      const name = key === 'inacc' ? 'Inaccuracy' : key[0].toUpperCase() + key.slice(1);
      const {color,min,max} = MOVE_GRADE_CONFIG[key];
      const mean = min === max ? min : sums[key] / (10 * count);
      const grade = count && mean >= min && mean <= max ? gradeText(mean,true) : null;
      return {name,count,grade,color,rank};
    });
  }
  return response;
}

export function createButtonPreviewService({api, loadGame, runPreview}) {
  const pending = new Map(), cache = new Map();
  const cancel = (tabId, key) => {
    const job = pending.get(tabId);
    if (job && (!key || job.key === key)) {job.request.cancel(); pending.delete(tabId);}
  };
  return {cancel, async get(tabId, key) {
    if (!Number.isInteger(tabId) || !/^(chesscom:(?:computer:)?\d{4,}|lichess:[a-z0-9]{8})$/i.test(key || '')) return {ok:false};
    const previous = pending.get(tabId);
    if (previous?.key === key) return previous.promise;
    cancel(tabId);
    if (pending.size >= 8) return {ok:false,key};
    const request = createImportRequest(undefined,25000), job = {key,request};
    job.promise = (async () => {
      const payload = await waitImport(loadGame(tabId,{signal:request.signal,previewKey:key}),request.signal);
      checkImport(request.signal);
      if (previewGameKey(payload?.meta?.url) !== key) throw Error('Game changed during lookup');
      const parsed = finishedPreviewGame(payload.pgn,{setup:true});
      const stored = await waitImport(api.storage.local.get([IDENTITY_KEY,PLAYER_HISTORY_KEY,'library',BUTTON_PREVIEW_CACHE_KEY]),request.signal);
      // Identity is re-resolved on every request (never cached): it can be learned between games.
      const identity = resolveIdentity({site:key.split(':')[0],players:parsed.players,
        perspective:payload.meta?.perspective,store:stored});
      const me = {me:identity.side,meSource:identity.source};
      let saved;
      for (const record of Array.isArray(stored.library) ? stored.library : []) {
        saved = savedButtonSummary(record,payload,key);
        if (saved) break;
      }
      const respond = summary => ({ok:true,...summary,accuracy:saved?.accuracy || summary.accuracy,players:parsed.players,...me});
      if (saved?.counts) return respond(saved);
      // Accuracy-only records can reuse a cached estimate for their missing
      // categories. Keep the saved score even when the preview cannot run.
      const cacheKey = key + '\n' + payload.pgn;
      if (cache.has(cacheKey)) return respond(cache.get(cacheKey));
      const remembered = storedPreview(stored[BUTTON_PREVIEW_CACHE_KEY],key,payload.pgn);
      if (remembered) {
        const result = {...remembered,key,players:parsed.players};
        cache.set(cacheKey,result);
        return respond(result);
      }
      let summary;
      try {summary = await waitImport(runPreview(payload.pgn,request.signal),request.signal);}
      catch (error) {
        checkImport(request.signal);
        if (saved) return respond(saved);
        throw error;
      }
      checkImport(request.signal);
      const result = {...summary,key,players:parsed.players};
      cache.set(cacheKey,result);
      while (cache.size > 30) cache.delete(cache.keys().next().value);
      // Remembered without delaying the button. A full or unavailable store only means the next
      // visit recomputes the estimate.
      try {
        Promise.resolve(api.storage.local.set?.({[BUTTON_PREVIEW_CACHE_KEY]:
          rememberedPreviews(stored[BUTTON_PREVIEW_CACHE_KEY],{key,pgn:payload.pgn,summary:result})})).catch(() => {});
      } catch {}
      return respond(result);
    })().then(buttonResponse).catch(error => {
      // Publication lag merits a retry. Do not retry denied or rate-limited requests.
      const status = error?.cause?.status ?? error?.status;
      if ([401,403,429].includes(status)) return {ok:false,key,retry:false};
      if (error?.code === 'ARCHIVE_MISS' && error.publicationPending) return {ok:false,key,publicationPending:true};
      return {ok:false,key};
    }).finally(() => {
      request.dispose(); if (pending.get(tabId) === job) pending.delete(tabId);
    });
    pending.set(tabId,job);
    return job.promise;
  }};
}
