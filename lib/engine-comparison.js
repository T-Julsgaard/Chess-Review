import {scoringEvidenceComplete} from './calibrated-review.js';

// Model weights stay local. Loading them never starts a second engine or alters a saved review.
async function loadEngineScorers(mode) {
  const direct = await import('./developer-direct.js');
  const peers = mode === 'context' ? await import('./developer-peers.js') : null;
  const [tree, reference] = await Promise.all([direct.loadDirectModel(), peers?.loadPeerModel()]);
  return (state, calibration) => {
    const comparisons = peers?.estimatePeers(state, reference) ?? {};
    const moves = colors.every(c => supported(comparisons[c])) ? {} : direct.estimateDirect(state, tree, calibration);
    return {moves, peers:comparisons};
  };
}

const colors = ['w', 'b'];
const rounded = value => Number.isFinite(value) ? Math.round(Math.max(0, Math.min(5000, value)) / 50) * 50 : null;

function supported(peer) {
  return Number.isFinite(peer?.value) && peer.effectiveSides >= 20 && peer.nearby >= 20 && !peer.extrapolated;
}

function researchDetail(base, predictions, color, mode) {
  const peer = predictions.peers[color];
  if (mode === 'context' && supported(peer)) {
    if (base.tail) return {...base, estimate:null, state:'limited', label:'RMS Peers', method:'context',
      variant:'peers', fallback:'', note:'The final decisions had no measurable loss left. A peer comparison could be inflated.'};
    return {...base, method:'context', variant:'peers', label:'RMS Peers · E335', fallback:'',
      estimate:rounded(peer.value), percentile:peer.percentile, nearby:peer.nearby,
      explanation:'This experimental peer comparison gives larger mistakes more weight. It compares this game with historical Lichess blitz games at similar ratings.'};
  }
  const direct = predictions.moves[color];
  const fallback = mode !== 'context' ? '' : !base.account ? 'No recorded rating was available.' :
    !peer ? 'There was not enough evidence for a peer comparison.' :
    'Too few nearby games support a peer comparison at this rating.';
  if (!Number.isFinite(direct?.value)) {
    return {...base, state:'unavailable', estimate:null, first:null, method:null, fallback:'',
      label:'No research estimate', note:'This review lacks compatible Stockfish 19 evidence for the research models.'};
  }
  return {...base, state:base.first === base.total ? 'exact' : 'measured', method:'moves', variant:'direct', label:'Moves only · E315', fallback,
    estimate:rounded(direct.value), inputs:direct.assumed ? 'Assumed 3+0' : 'Game time control',
    explanation:'This experimental estimate uses the moves and time control from this game. It ignores both account ratings. It estimates Lichess blitz strength and can miss exceptional performances.'};
}

export function createEngineComparison(refresh, load = loadEngineScorers) {
  const models = new Map();
  let cache, game, ratings, summaries = {};
  function clear() { cache = null; }
  function retry() {
    for (const [mode, model] of models) if (model.error) models.delete(mode);
    clear();
  }
  function remember(state, calibration) {
    // Only the two most recent completed summaries for this open game, never the positions of another game.
    const key = JSON.stringify([state.headers?.TimeControl, ...colors.map(c => state.players[c]?.rating)]);
    if (game !== state.positions || key !== ratings) {
      game = state.positions;
      ratings = key;
      summaries = {};
      clear();
    }
    const build = state.bests?.[0]?.calibration?.build;
    if (state.blank || state.analyzing || state.analysisError || !state.calibrated ||
        !colors.every(c => state.calibrated[c]?.complete) || state.positions.length < 2 ||
        !scoringEvidenceComplete(state.bests, state.positions.length - 1, calibration)) return;
    const depth = state.reviewDepth ?? state.settings.engineDepth;
    const mode = state.settings.ratingMode;
    summaries[build] = {
      mode,
      label:build === 'nnue' ? 'SF18 · d' + depth : 'SF19 · 20k',
      accuracy:colors.map(c => state.calibrated[c].accuracy),
      methods:colors.map(c => state.calibrated[c].ratingMethod === 'moves' ? 'Moves only' :
        state.calibrated[c].ratingMethod === 'context' ? 'Peers' : ''),
      rating:colors.map(c => rounded(state.calibrated[c].rating)),
    };
    return build;
  }
  function results(state, calibration) {
    const mode = state.settings.ratingMode;
    if (!models.has(mode)) {
      const model = {};
      models.set(mode, model);
      Promise.resolve().then(() => load(mode)).then(fn => { model.score = fn; }, () => { model.error = true; }).then(refresh);
    }
    const model = models.get(mode);
    if (!model.score) return {pending:!model.error};
    if (cache?.review !== state.calibrated || cache.mode !== mode || cache.calibration !== calibration) {
      cache = {review:state.calibrated, mode, calibration};
      try { cache.output = model.score(state, calibration); }
      catch { cache.output = null; }
    }
    return cache;
  }
  function detail(state, calibration, color, base) {
    const build = state.bests[0]?.calibration?.build;
    if (base.state === 'short' || !base.method || state.analyzing || state.analysisError ||
        !scoringEvidenceComplete(state.bests, state.positions.length - 1, calibration)) {
      if (base.state === 'short') return base;
      return {...base, estimate:null, first:null, method:null, state:'unavailable', fallback:'',
        label:'No estimate', note:'A complete standard review from one engine is required.'};
    }
    if (build === 'nnue') return base;
    const {output, pending} = results(state, calibration);
    if (output) return researchDetail(base, output, color, state.settings.ratingMode);
    return {...base, pending, retry:!pending, state:'unavailable', label:'Research rating', method:null,
      estimate:null, first:null, fallback:'', note:pending ? 'Loading the local Stockfish 19 models…' :
        'Could not calculate the research rating. Click to retry.'};
  }
  function snapshot(details) {
    const values = details.map(d => d.estimate ?? (d.pending ? '…' : d.state === 'short' ? 'Short' : d.state === 'limited' ? 'Limited' : '—'));
    const methods = details.map(d => d.variant === 'peers' ? 'RMS Peers' : d.variant === 'direct' ? 'E315' : '');
    if (!details.some(d => d.pending || d.retry)) summaries.sf19lite.research = {values, methods};
    return {values, methods};
  }
  function fill(row, note, state, details, active) {
    if (!active) {
      note('A completed review from one engine is required.');
      return;
    }
    const a = summaries.nnue, b = summaries.sf19lite;
    for (const build of ['nnue','sf19lite']) {
      const data = summaries[build];
      if (!data) continue;
      row(data.label, data.accuracy.map(x => Number.isFinite(x) ? x.toFixed(1)+'%' : '—'),
        [], build === active ? 'linked' : null);
    }
    if (a && b) {
      row('Δ accuracy', b.accuracy.map((x,i) => {
        if (![x,a.accuracy[i]].every(Number.isFinite)) return null;
        const diff = Math.round(Number(x.toFixed(1))*10) - Math.round(Number(a.accuracy[i].toFixed(1))*10);
        return (diff > 0 ? '+' : '') + (diff/10).toFixed(1) + ' pp';
      }));
    }
    row('Recorded', details.map(d => d.account));
    const mode = state.settings.ratingMode;
    const older = a?.mode === mode ? a : null, newer = b?.mode === mode ? b : null;
    if (older) row('SF18 rating', older.rating, older.methods, active === 'nnue' ? 'linked' : null);
    if (newer) row('SF19 current', newer.rating, newer.methods);
    if (active === 'sf19lite') {
      const {values, methods} = snapshot(details);
      row('SF19 test', values, methods, 'linked');
      for (const message of new Set(details.map(d => d.fallback || (d.estimate == null && d.note)).filter(Boolean))) note(message);
    } else if (newer?.research) {
      row('SF19 test', newer.research.values, newer.research.methods);
    }
    if (active === 'nnue') for (const message of new Set(details.map(d => d.fallback).filter(Boolean))) note(message+' Using Moves only.');
    if (a && b) note('Accuracy difference in percentage points, SF19 minus SF18.' +
      (older && newer ? '' : ' Switch builds for ratings in this mode.'));
    else note('Switch builds to compare accuracy for this game.');
    if (active !== state.settings.enginePath) note('Showing the engine that supplied the review. The requested build differs.');
  }
  return {detail, fill, clear, retry, remember, snapshot};
}
