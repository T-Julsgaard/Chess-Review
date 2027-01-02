// SF19 E335/E469 single-game Peers comparison. The E330 reference
// contains anonymous distributions only. No engine work or saved state.
import {Chess} from './chess.js';
import {contextualRating, engineExpectedPoints, MIN_RATING_DECISIONS, publicMoveQuality} from './public-scoring.js';

const start = new Chess().fen();
const source = '9a8efc76b9e9c02fcaf44fae16887541eac58dcf502ac28d55d159b7f45277f5';

export async function loadPeerModel() {
  const response = await fetch(new URL('../data/developer/e335.json.gz', import.meta.url));
  if (!response.ok) throw Error('Missing local Peers model');
  const data = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json();
  const {schema, version, contextVersion, ratingVersion, slopePerPawn, temperature, bins} = data;
  if (schema !== 'e335-sf19lite-rms-v1' || data.source !== source || !version || !contextVersion || !ratingVersion ||
      !Number.isFinite(slopePerPawn) || slopePerPawn <= 0 || !Number.isFinite(temperature) || temperature <= 0 ||
      !Array.isArray(bins)) throw Error('Invalid local Peers model');
  const peers = [];
  for (const [rating, values] of bins) {
    if (!Number.isInteger(rating) || rating <= (peers.at(-1)?.rating ?? 0) || rating >= 2500 ||
        !Array.isArray(values) || !values.length) throw Error('Invalid Peers rating bin');
    for (const quality of values) {
      if (!Number.isFinite(quality) || quality < 0 || quality > 100) throw Error('Invalid Peers quality');
      peers.push({rating, quality, weight: 1});
    }
  }
  if (peers.length !== 30000) throw Error('Incomplete Peers reference');
  return {version, contextVersion, ratingVersion, bandwidth: 200, peers,
    quality: {outcome: {slopePerPawn}, choice: {temperature}}};
}

function sameScore(a, b) {
  if (!a || !b) return false;
  if (a.mate != null || b.mate != null) return Number.isInteger(a.mate) && a.mate !== 0 && a.mate === b.mate;
  return Number.isFinite(a.cp) && a.cp === b.cp && Array.isArray(a.wdl) && a.wdl.length === 3 &&
    a.wdl.every((value, i) => value === b.wdl?.[i]);
}

function estimateSide({positions, bests, players, calibrated}, color, model) {
  const recorded = players?.[color]?.rating;
  if (typeof recorded !== 'number' && !(typeof recorded === 'string' && /^\d+$/.test(recorded.trim()))) return;
  const rating = Number(recorded), side = calibrated?.[color];
  if (!Number.isInteger(rating) || rating <= 0 || rating > 5000 || !side?.complete ||
      !Array.isArray(side.moves) || !Array.isArray(side.ratingMoves)) return;
  let count = 0, decisions = 0, contributing = 0, total = 0, squares = 0;
  for (let ply = 1; ply < positions.length; ply++) {
    const position = positions[ply];
    if (position.color !== color) continue;
    const move = side.moves[count], row = side.ratingMoves[count++];
    const root = bests[ply - 1], evidence = root.ratingEvidence;
    const played = position.from + position.to + (position.promotion || '');
    const top = root.bestmove === played;
    if (move?.ply !== ply || row?.ply !== ply || move.engine !== 'sf19lite' || row.engine !== 'sf19' ||
        !Number.isInteger(row.legalChoices) || row.legalChoices < 1 || row.top !== top ||
        row.eligible !== (row.legalChoices > 1) || move.eligible !== row.eligible ||
        !root.bestmove || evidence?.candidateVersion !== model.ratingVersion || evidence.bestmove !== root.bestmove ||
        !sameScore(evidence.best, root.score) || !sameScore(evidence.played, root.playedScore) ||
        (top && !sameScore(evidence.best, evidence.played))) return;
    // Reconcile both views of the fixed-node observation, even on a saved review.
    const b = engineExpectedPoints(evidence.best), p = engineExpectedPoints(evidence.played);
    const {quality} = publicMoveQuality(evidence.best, evidence.played, model.quality, {top, forced: !row.eligible});
    if (row.bestExpected !== b || row.loss !== (top || !row.eligible ? 0 : Math.max(0, b - p)) ||
        move.quality !== quality) return;
    if (!row.eligible) continue;
    decisions++;
    // E313 smoothstep opportunity weight, applied once to the squared deficit.
    const x = Math.min(b / .05, 1), w = x * x * (3 - 2 * x), d = 100 - quality;
    if (w > 0) contributing++;
    total += w;
    squares += w * (d * d);
  }
  if (count !== side.moves.length || count !== side.ratingMoves.length || decisions !== side.decisions ||
      decisions < MIN_RATING_DECISIONS || !total) return;
  const quality = Math.max(0, 100 - Math.sqrt(squares / total));
  const estimate = contextualRating(rating, quality, decisions, model);
  if (!estimate?.adjusted || !Number.isFinite(estimate.rating)) return;
  const {percentile, effectiveSides} = estimate;
  const d = estimate.rating - rating;
  const value = Math.abs(d) <= 50 ? estimate.rating : rating + Math.sign(d) * (50 + (Math.abs(d) - 50) / 2);
  const minRating = model.peers[0].rating, maxRating = model.peers.at(-1).rating;
  // Effective sample size alone can look large far beyond the observed ratings.
  const nearby = model.peers.reduce((n, peer) => n + Number(Math.abs(peer.rating - rating) <= model.bandwidth), 0);
  return {value, percentile, effectiveSides, quality, nearby, minRating, maxRating, contributing,
    extrapolated: rating < minRating || rating > maxRating};
}

export function estimatePeers(state, model) {
  const {positions, bests} = state ?? {}, result = {};
  if (!model?.peers?.length || !Array.isArray(positions) || positions[0]?.fen !== start || !Array.isArray(bests)) return result;
  for (let i = 1; i < positions.length; i++) {
    const tag = bests[i - 1]?.calibration;
    if (!['w', 'b'].includes(positions[i]?.color) || tag?.build !== 'sf19lite' || tag.nodes !== 20000 ||
        tag.version !== model.version || tag.contextVersion !== model.contextVersion) return result;
  }
  for (const color of ['w', 'b']) {
    try {
      const prediction = estimateSide(state, color, model);
      if (prediction) result[color] = prediction;
    } catch { /* Invalid per-side evidence cannot supply a comparison. */ }
  }
  return result;
}
