import {scoringEvidenceComplete} from './calibrated-review.js';
import {MIN_RATING_DECISIONS} from './public-scoring.js';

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

function sf19Detail(base, predictions, color, mode) {
  const peer = predictions.peers[color];
  if (mode === 'context' && supported(peer)) {
    const performance = {...base, method:'context', variant:'peers', label:'Performance', fallback:''};
    // The peer model already ignores zero-weight positions. Keep the decisive
    // error in the score and check the remaining evidence for this side only.
    if (base.tail) {
      const count = peer.contributing;
      const ending = 'The final ' + base.tail + ' decisions were excluded because Stockfish expected a loss even with best play.';
      if (!Number.isInteger(count) || count < MIN_RATING_DECISIONS) {
        return {...performance, estimate:null, state:'limited',
          note:'A comparison needs at least ' + MIN_RATING_DECISIONS + ' decisions that count toward the score. ' +
            (Number.isInteger(count) ? 'Only ' + count + ' qualified. ' : '') + ending};
      }
      performance.lowerConfidence = true;
      performance.note = 'This comparison uses ' + count + ' of ' + base.total + ' nonforced decisions. The decisive mistake still counts. ' + ending;
    }
    return {...performance,
      estimate:rounded(peer.value), percentile:peer.percentile, nearby:peer.nearby,
      explanation:'This comparison gives larger mistakes more weight. It compares this game with historical Lichess blitz games at similar ratings.'};
  }
  const direct = predictions.moves[color];
  const fallback = mode !== 'context' ? '' : !base.account ? 'No recorded rating was available.' :
    !peer ? 'There was not enough evidence for a peer comparison.' :
    'Too few nearby games support a peer comparison at this rating.';
  if (!Number.isFinite(direct?.value)) {
    return {...base, state:'unavailable', estimate:null, first:null, method:null, fallback:'',
      label:'No estimate', note:'This review lacks compatible Stockfish 19 evidence for this estimate.'};
  }
  return {...base, state:base.first === base.total ? 'exact' : 'measured', method:'moves', variant:'direct', label:'Strength', fallback,
    estimate:rounded(direct.value), inputs:direct.assumed ? 'Assumed 3+0' : 'Game time control',
    explanation:'This estimate uses the moves and time control from this game. It ignores both account ratings. It estimates Lichess blitz strength and can miss exceptional performances.'};
}

export function createEngineScorer(refresh, load = loadEngineScorers) {
  const models = new Map();
  let cache;
  function clear() { cache = null; }
  function retry() {
    for (const [mode, model] of models) if (model.error) models.delete(mode);
    clear();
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
    if (!['nnue','sf19lite'].includes(build) || base.state === 'short' || !base.method || state.analyzing || state.analysisError ||
        !scoringEvidenceComplete(state.bests, state.positions.length - 1, calibration)) {
      if (base.state === 'short') return base;
      return {...base, estimate:null, first:null, method:null, state:'unavailable', fallback:'',
        label:'No estimate', note:'A complete standard review from one engine is required.'};
    }
    if (build === 'nnue') return base;
    const {output, pending} = results(state, calibration);
    if (output) return sf19Detail(base, output, color, state.settings.ratingMode);
    return {...base, pending, retry:!pending, state:'unavailable', label:'Estimated rating', method:null,
      estimate:null, first:null, fallback:'', note:pending ? 'Loading rating estimates…' :
        'Could not calculate this estimate. Click to retry.'};
  }
  return {detail, clear, retry};
}
