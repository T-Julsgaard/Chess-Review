import {Chess} from './chess.js';
import {engineExpectedPoints, publicMoveQuality, publicGameAccuracy, contextPeers, contextualRating, movesOnlyRating, ratingGameQuality, MIN_RATING_DECISIONS} from './public-scoring.js';
import {isChess960Start} from './variant.js';

const legalCounts = new WeakMap();
const scoringBuilds = new Set(['nnue', 'sf19lite']);
function currentProtocol(tag, calibration) {
  return !!calibration?.version && tag?.version === calibration.version
    && scoringBuilds.has(tag.build) && (tag.build !== 'sf19lite' || tag.nodes === 20000);
}
function validScore(score) {
  return score?.mate != null ? Number.isInteger(score.mate) && score.mate !== 0 : Number.isFinite(score?.cp);
}
function legalCount(position) {
  const previous = legalCounts.get(position);
  if (previous?.fen === position.fen) return previous.count;
  const count = new Chess(position.fen).moves().length;
  legalCounts.set(position, {fen: position.fen, count});
  return count;
}

// SF19 supplies fixed-node evidence in its primary search. SF18 has to
// request it separately, and only for the player who will need it.
export function ratingSearchPlan(positions, players, mode, calibration, build) {
  const plan = {w: false, b: false};
  const counts = {w: 0, b: 0};
  for (let i = 1; i < positions.length; i++) counts[positions[i].color]++;
  for (const color of ['w', 'b']) {
    // Even counting forced moves, a shorter game cannot yield Moves only.
    if (counts[color] < MIN_RATING_DECISIONS) continue;
    plan[color] = build === 'sf19lite' || mode === 'moves'
      || !contextPeers(Number(players[color]?.rating), calibration.context.model)?.supported;
  }
  return plan;
}

function ratingObservation(root, calibration) {
  const rating = root?.ratingEvidence, engine = root?.calibration?.build === 'sf19lite' ? 'sf19' : 'sf18';
  if (!rating?.candidateVersion || rating.candidateVersion !== calibration?.movesOnly?.[engine]?.candidateVersion
      || !rating.bestmove || (engine === 'sf19' && rating.bestmove !== root.bestmove)) return null;
  try {
    return {engine, bestExpected: engineExpectedPoints(rating.best), playedExpected: engineExpectedPoints(rating.played)};
  } catch { return null; }
}

// Called after scoringEvidenceComplete has verified the main search protocol.
export function ratingEvidenceComplete(positions, bests, players, mode, calibration) {
  const plan = ratingSearchPlan(positions, players, mode, calibration, bests[0]?.calibration?.build);
  return positions.every((position, i) => !i || !plan[position.color] || ratingObservation(bests[i - 1], calibration));
}

export function calibratedReview(positions, bests, calibration, players = {}, mode = 'context') {
  const result = {w: {moves: [], ratingMoves: []}, b: {moves: [], ratingMoves: []}};
  const standardStart = positions[0]?.fen === new Chess().fen();
  // A Chess960 game is whole from its start too, so it gets accuracy; rating estimates were
  // calibrated on standard games only.
  const wholeGame = standardStart || isChess960Start(positions[0]?.fen);
  let fullContext = positions.length > 1;
  let fullSf19Context = positions.length > 1;
  for (let i = 1; i < positions.length; i++) {
    const position = positions[i], root = bests[i - 1], tag = root?.calibration;
    const side = result[position.color];
    if (!side) throw Error('Missing mover color');
    const played = position.from + position.to + (position.promotion || '');
    const top = root?.bestmove === played, actual = top ? root?.score : root?.playedScore;
    const legalChoices = legalCount(positions[i - 1]), forced = legalChoices === 1;
    const protocol = currentProtocol(tag, calibration);
    const valid = protocol && actual;
    // A null qualityVersion records a custom SF18 search, not missing scores.
    // Keep its numerical estimates available without claiming a calibrated run.
    // Stale model versions and setup-FEN excerpts remain outside this fallback.
    const sf18Quality = valid && tag.build === 'nnue'
      && (tag.qualityVersion === calibration?.quality?.candidateVersion
        || (wholeGame && tag.qualityVersion === null));
    fullContext &&= !!sf18Quality && standardStart;
    fullSf19Context &&= !!(valid && tag.build === 'sf19lite' && tag.nodes === 20000
      && calibration?.context?.sf19?.candidateVersion
      && tag.contextVersion === calibration.context.sf19.candidateVersion);
    let decision = null;
    try {
      // Both engines use the published move-quality model.
      if (sf18Quality || (valid && tag.build === 'sf19lite' && tag.nodes === 20000)) {
        decision = publicMoveQuality(root.score, actual, calibration.quality, {top, forced});
      }
    } catch { /* A missing/ambiguous observation contributes no numerical score. */ }
    if (decision) side.moves.push({ply: i, engine: tag.build, ...decision});
    const observation = protocol && ratingObservation(root, calibration);
    if (observation) {
      const {engine, bestExpected, playedExpected} = observation, ratingTop = root.ratingEvidence.bestmove === played;
      side.ratingMoves.push({ply: i, legalChoices, top: ratingTop, eligible: !forced, bestExpected,
        loss: forced || ratingTop ? 0 : Math.max(0, bestExpected - playedExpected), engine});
    }
  }
  for (const color of ['w', 'b']) {
    const side = result[color], total = positions.slice(1).filter(p => p.color === color).length;
    const engines = new Set(side.moves.map(move => move.engine));
    side.decisions = side.moves.filter(m => m.eligible).length;
    side.complete = side.moves.length === total;
    // Missing decisions must not silently turn an excerpt into whole-game accuracy.
    side.accuracy = !side.complete || engines.size > 1 ? null : publicGameAccuracy(side.moves);
    side.rating = null; side.ratingMethod = null; side.shortExcerpt = false;
    const recorded = Number(players[color]?.rating);
    const ratingComplete = side.ratingMoves.length === total && new Set(side.ratingMoves.map(m => m.engine)).size === 1;
    const sf19Context = fullSf19Context && ratingComplete && side.ratingMoves[0]?.engine === 'sf19';
    let estimate = null;
    if (mode === 'context' && fullContext && side.complete && side.accuracy != null && recorded > 0) {
      estimate = contextualRating(recorded, side.accuracy, side.decisions, calibration.context.model);
    } else if (mode === 'context' && sf19Context && recorded > 0) {
      const quality = ratingGameQuality(side.ratingMoves);
      estimate = contextualRating(recorded, quality, side.ratingMoves.filter(m => m.eligible).length, calibration.context.sf19.model);
    }
    // The published model retains the input when it cannot make a comparison.
    // Never present that sentinel as a performance estimate. A genuine median
    // performance can still round to exactly the player's recorded rating.
    if (estimate?.adjusted) {
      side.rating = estimate.rating; side.shortExcerpt = estimate.shortExcerpt; side.ratingMethod = 'context';
    } else if (ratingComplete) {
      const engine = side.ratingMoves[0]?.engine;
      if (engine) { side.rating = movesOnlyRating(side.ratingMoves, calibration.movesOnly[engine].model); side.ratingMethod = 'moves'; }
    } else if (fullContext && side.complete && total > 0 && total < MIN_RATING_DECISIONS) {
      // The planner skipped an unnecessary second search. Explain the minimum
      // in the UI even though no fixed-node observations were collected.
      side.ratingMethod = 'moves';
    }
  }
  return result;
}

export function scoringEvidenceComplete(bests, total, calibration) {
  if (!Array.isArray(bests) || !Number.isSafeInteger(total) || total < 0 || bests.length < total) return false;
  let build = null;
  for (let i = 0; i < total; i++) {
    const root = bests[i], tag = root?.calibration;
    if (!currentProtocol(tag, calibration) || !validScore(root.score) || !validScore(root.playedScore)
        || (build && tag.build !== build)) return false;
    build = tag.build;
  }
  return true;
}
