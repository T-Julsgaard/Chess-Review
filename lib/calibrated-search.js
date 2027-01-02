const common = {'UCI_ShowWDL': true, UCI_LimitStrength: false, UCI_Chess960: false};

async function exactSearch(engine, fen, history, depth, count, progress, config, interrupted) {
  try { return await engine.analyse(fen, depth, count, history, progress, config); }
  catch (error) {
    if (interrupted?.() || config.searchMove || !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(error.scoringMove || '')) throw error;
    const observation = await engine.analyse(fen, depth, 1, history, null, {...config, searchMove: error.scoringMove});
    observation.exactRecovery = true;
    return observation;
  }
}

// Separate annotation evidence. Never feed this pair into the numerical review.
export async function verifySf19Offer(engine, {fen, history, played, interrupted}) {
  if (engine.buildKey !== 'sf19lite' || !/^Stockfish 19\b/.test(engine.identity)) return null;
  const options = {cold:true, requireExact:true, budget:{kind:'nodes', value:200000}};
  const best = await exactSearch(engine, fen, history, 16, 1, null, options, interrupted);
  if (interrupted()) return null;
  const actual = best.bestmove === played ? best
    : await engine.analyse(fen, 16, 1, history, null, {...options, searchMove:played});
  if (interrupted() || actual.bestmove !== played) return null;
  return {bestmove:best.bestmove, best:best.lines[0], played:actual.lines[0]};
}

// Shared by Moves only and the on-demand Strength calculation.
export async function fixedRatingEvidence(engine, {fen, history, played, calibration}) {
  await engine.setOptions({...common, Hash: 32, 'Skill Level': 20});
  if (engine.identity && !/^Stockfish 18\b/.test(engine.identity)) throw Error('Scoring engine identity differs');
  const ratingOptions = {cold: true, requireExact: true, budget: {kind: 'nodes', value: 20000}};
  const best = await exactSearch(engine, fen, history, 16, 1, null, ratingOptions);
  const move = best.bestmove === played ? best : await engine.analyse(fen, 16, 1, history, null, {...ratingOptions, searchMove: played});
  return {candidateVersion: calibration.movesOnly.sf18.candidateVersion,
    best: best.score, played: move.score, bestmove: best.bestmove};
}

// The numerical model's observations are separate from panel/variation searches.
export async function analyseCalibratedPosition(engine, {fen, history, played, settings, calibration, needMovesOnly, onProgress}) {
  const build = engine.buildKey || settings.enginePath, sf19 = build === 'sf19lite';
  const major = sf19 ? 19 : 18;
  if (engine.identity && !new RegExp(`^Stockfish ${major}\\b`).test(engine.identity)) throw Error('Scoring engine identity differs');
  const primaryOptions = {...common, Hash: sf19 ? 32 : settings.engineHash, 'Skill Level': sf19 ? 20 : settings.engineSkill};
  await engine.setOptions(primaryOptions);
  const budget = sf19 ? {kind: 'nodes', value: 20000} : {kind: 'depth', value: settings.engineDepth};
  // Extra annotation lines run after this scoring pass, under their own budget.
  const lines = 1;
  const options = {cold: true, requireExact: true, budget};
  const root = await exactSearch(engine, fen, history, settings.engineDepth, lines, onProgress, options);
  if (!played) return root;
  const actual = root.bestmove === played ? root : await engine.analyse(fen, settings.engineDepth, 1, history, null, {...options, searchMove: played});
  const standardStart = history?.initialFen === 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const compatible = !sf19 && standardStart && settings.engineDepth === 16 && settings.engineHash === 16 && settings.engineSkill === 20 && lines === 1;
  root.playedScore = actual.score;
  root.calibration = {version: calibration.version, build, nodes: sf19 ? 20000 : null,
    contextVersion: sf19 && standardStart ? calibration.context.sf19?.candidateVersion : null,
    qualityVersion: compatible ? calibration.quality.candidateVersion : null};
  if (sf19) root.ratingEvidence = {candidateVersion: calibration.movesOnly.sf19.candidateVersion,
    best: root.score, played: actual.score, bestmove: root.bestmove};
  else if (needMovesOnly) {
    root.ratingEvidence = await fixedRatingEvidence(engine, {fen, history, played, calibration});
    await engine.setOptions(primaryOptions);
  }
  return root;
}
