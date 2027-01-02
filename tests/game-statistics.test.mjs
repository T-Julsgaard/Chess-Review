import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../lib/chess.js';
import {gamePhases, gameStatistics, criticalReply} from '../lib/game-statistics.js';
import {SF19_OUTCOME, publicGameAccuracy} from '../lib/public-scoring.js';

const opening = new Chess().fen();
const middle = 'r2q1rk1/ppp2ppp/2nbpn2/3p4/3P4/2NBPN2/PPPQ1PPP/R4RK1 w - - 0 10';
const ending = '6k1/pp3ppp/8/3r4/3R4/8/PP3PPP/6K1 w - - 0 30';
function fixture(engine = 'nnue') {
  const positions = [{fen: opening}, {fen: middle, color: 'w', from: 'e2', to: 'e4'},
    {fen: ending, color: 'b', from: 'e7', to: 'e5'}, {fen: ending, color: 'w', from: 'd4', to: 'd5'},
    {fen: ending, color: 'b', from: 'g8', to: 'f8'}, {fen: ending, color: 'w', from: 'd5', to: 'd6'}];
  const bests = positions.slice(1).map((position, i) => ({bestmove: i === 0 ? 'e2e4' : 'different',
    score: {cp: 100}, playedScore: {cp: i === 2 ? -200 : 50}}));
  const calibrated = Object.fromEntries(['w', 'b'].map(color => [color, {complete: true,
    moves: positions.flatMap((position, ply) => position.color === color ? [{ply, eligible: true, engine, quality: 100 - ply * 10}] : [])}]));
  return {positions, bests, calibrated};
}

test('phases use board development and material, begin at the pre-move position, and never regress', () => {
  assert.deepEqual(gamePhases([opening, middle, ending, middle, opening].map(fen => ({fen}))),
    ['opening', 'middlegame', 'endgame', 'endgame', 'endgame']);
  const f = fixture(), stats = gameStatistics(f.positions, f.bests, f.calibrated);
  assert.equal(stats.w.phases.opening.accuracy, 90);
  assert.equal(stats.b.phases.middlegame.accuracy, 80);
  assert.equal(stats.w.phases.endgame.accuracy, 60);
  assert.equal(stats.b.phases.opening.accuracy, null);
});

test('a custom black-to-move FEN can begin in the endgame without fabricating earlier phases', () => {
  const f = fixture(); f.positions[0].fen = ending.replace(' w ', ' b '); f.positions[1].color = 'b';
  const phases = gamePhases(f.positions);
  assert.ok(phases.every(phase => phase === 'endgame'));
  const stats = gameStatistics(f.positions, f.bests, f.calibrated);
  assert.equal(stats.w.phases.opening.moves, 0);
  assert.equal(stats.w.phases.opening.firstPly, null);
  assert.equal(stats.b.phases.endgame.firstPly, 1);
  assert.equal(stats.w.phases.opening.accuracy, null);
});

test('both engines use the published game scorer and missing observations never become perfect scores', () => {
  const f = fixture('sf19lite');
  const stats = gameStatistics(f.positions, f.bests, f.calibrated);
  assert.equal(stats.w.phases.endgame.accuracy, publicGameAccuracy(f.calibrated.w.moves.slice(1)));
  assert.equal(stats.w.phases.endgame.accuracy, 60);
  f.calibrated.w.complete = false; f.calibrated.w.moves.pop();
  const partial = gameStatistics(f.positions, f.bests, f.calibrated);
  assert.equal(partial.w.phases.opening.accuracy, 90);
  assert.equal(partial.w.phases.endgame.accuracy, null);
  assert.equal(partial.w.averageCpLoss, null);
  assert.equal(partial.w.topMatch, null);
});

test('centipawn losses are mover-relative, top matches use the best score, and largest loss retains the ply', () => {
  const f = fixture(), stats = gameStatistics(f.positions, f.bests, f.calibrated);
  assert.equal(stats.w.averageCpLoss, 350 / 3);
  assert.equal(stats.b.averageCpLoss, 50);
  assert.equal(stats.w.topMatch, 100 / 3);
  assert.equal(stats.b.topMatch, 0);
  assert.deepEqual(stats.w.largestLoss, {ply: 3, loss: 300});
  f.bests[1].playedScore.cp = 150;
  assert.equal(gameStatistics(f.positions, f.bests, f.calibrated).b.averageCpLoss, 25);
});

test('forced decisions and mate scores do not pollute centipawn units or top-move matches', () => {
  const f = fixture();
  f.calibrated.w.moves[1].eligible = false;
  f.bests[4].playedScore = {mate: -3};
  const stats = gameStatistics(f.positions, f.bests, f.calibrated);
  assert.equal(stats.w.averageCpLoss, 0); assert.equal(stats.w.cpMoves, 1);
  assert.equal(stats.w.topMatch, 50);
  assert.equal(stats.w.phases.endgame.accuracy, 50);
  assert.equal(stats.w.phases.endgame.firstPly, 3, 'a forced first move still starts the phase');
  f.calibrated.w.moves.forEach(move => { move.eligible = false; });
  const forced = gameStatistics(f.positions, f.bests, f.calibrated);
  assert.equal(forced.w.phases.opening.accuracy, null);
  assert.equal(forced.w.phases.endgame.accuracy, null);
  assert.equal(forced.w.averageCpLoss, null); assert.equal(forced.w.topMatch, null);
});

test('missing and mixed-engine evidence produces unavailable statistics', () => {
  const f = fixture(); f.calibrated.w.moves.at(-1).engine = 'sf19lite';
  const stats = gameStatistics(f.positions, f.bests, f.calibrated);
  assert.equal(stats.w.phases.endgame.accuracy, null);
  assert.equal(stats.w.averageCpLoss, null);
  const empty = gameStatistics([{fen: opening}], [], null);
  for (const side of ['w', 'b']) {
    assert.equal(empty[side].topMatch, null);
    assert.equal(empty[side].averageCpLoss, null);
    assert.equal(empty[side].phases.opening.accuracy, null);
  }
});

test('clean streaks follow the player’s decisions, skip forced replies, break on errors, and retain earliest ties', () => {
  const f = fixture();
  const classifications = [null, 'book', 'blunder', 'best', 'good', 'excellent'];
  let stats = gameStatistics(f.positions, f.bests, f.calibrated, {classifications});
  assert.deepEqual(stats.w.cleanStreak, {count: 3, startPly: 1, endPly: 5});
  assert.deepEqual(stats.b.cleanStreak, {count: 1, startPly: 4, endPly: 4});
  f.calibrated.w.moves[1].eligible = false;
  classifications[3] = 'best';
  stats = gameStatistics(f.positions, f.bests, f.calibrated, {classifications});
  assert.deepEqual(stats.w.cleanStreak, {count: 2, startPly: 1, endPly: 5});
  f.calibrated.w.moves[1].eligible = true; classifications[3] = 'miss';
  assert.deepEqual(gameStatistics(f.positions, f.bests, f.calibrated, {classifications}).w.cleanStreak,
    {count: 1, startPly: 1, endPly: 1});
  classifications[5] = null;
  assert.equal(gameStatistics(f.positions, f.bests, f.calibrated, {classifications}).w.cleanStreak, null);
});

test('clock advantage compares paired turns with ties in the denominator, independent of time control', () => {
  const f = fixture();
  const options = {clocks: [null, '1:35', '1:25', '1:20', '1:20', '1:10']};
  const stats = gameStatistics(f.positions, f.bests, f.calibrated, options);
  assert.deepEqual(stats.w.clock.advantage, {percent: 50, ahead: 1, samples: 2, total: 2});
  assert.equal(stats.b.clock.advantage.percent, 0);
  assert.equal(stats.w.clock.averageThink, null, 'Unknown increment must not produce thinking times');
  const staged = gameStatistics(f.positions, f.bests, f.calibrated, {...options, headers: {TimeControl: '40/7200:3600'}});
  assert.equal(staged.w.clock.advantage.percent, 50, 'Remaining clocks can still be compared with staged controls');
});

test('clock pairs never bridge gaps, handle black-to-move starts, and preserve fractions', () => {
  const f = fixture();
  const missing = gameStatistics(f.positions, f.bests, f.calibrated, {clocks: [null, '1:30', null, '1:20', '1:10']});
  assert.deepEqual(missing.w.clock.advantage, {percent: 100, ahead: 1, samples: 1, total: 2});
  const excerpt = [{fen: opening.replace(' w ', ' b ')},
    ...['b', 'w', 'b', 'w'].map(color => ({fen: ending, color, from: 'a1', to: 'a2'}))];
  const clock = gameStatistics(excerpt, [], null, {clocks: [null, '1:35.5', '1:35.25', '1:20', '1:30']}).b.clock;
  assert.equal(clock.advantage.percent, 50);
  assert.equal(gameStatistics(f.positions, f.bests, f.calibrated).w.clock.advantage, null);
  assert.equal(gameStatistics(f.positions, f.bests, f.calibrated, {clocks: [null, '1:99', '1:00']}).w.clock.advantage, null);
});

test('thinking times remove increments, include zero-second moves, and do not bridge missing clocks', () => {
  const f = fixture(), headers = {TimeControl: '100+5'};
  const stats = gameStatistics(f.positions, f.bests, f.calibrated,
    {clocks: [null, '1:35.5', '1:45', '1:20', null, '1:00'], headers});
  assert.equal(stats.w.clock.thinkMoves, 3);
  assert.equal(stats.w.clock.averageThink, 55 / 3);
  assert.deepEqual(stats.w.clock.longestThink, {seconds: 25, ply: 5});
  assert.equal(stats.b.clock.averageThink, 0);
  const gap = gameStatistics(f.positions, f.bests, f.calibrated,
    {clocks: [null, null, '1:35', '1:20', '1:10', '1:00'], headers}).w.clock;
  assert.equal(gap.thinkMoves, 1);
  assert.equal(gap.longestThink.ply, 5);
  assert.equal(gap.longestThink.seconds, 25);
});

test('decision insights use mover-relative starting positions and only eligible decisions', () => {
  const f = fixture();
  f.bests[0].score.cp = 0; f.bests[2].score.cp = -100; f.bests[4].score.cp = 100;
  const stats = gameStatistics(f.positions, f.bests, f.calibrated,
    {classifications: [null, 'book', 'good', 'mistake', 'inaccuracy', 'excellent']});
  assert.deepEqual(stats.w.insights.balanced, {accuracy: 90, count: 1, plies: [1]});
  assert.equal(stats.w.insights.defending.accuracy, 70);
  assert.deepEqual(stats.w.insights.winning.plies, [5]);
  assert.equal(stats.w.insights.cleanShare, undefined);
  assert.equal(stats.w.insights.bestStretch, undefined);
  assert.deepEqual(stats.b.insights.defending, {accuracy: null, count: 0, plies: []}, 'No matching sample is unavailable, not zero');
  f.calibrated.w.moves[1].eligible = false;
  assert.equal(gameStatistics(f.positions, f.bests, f.calibrated).w.insights.defending.count, 0);
  f.calibrated.w.complete = false;
  assert.equal(gameStatistics(f.positions, f.bests, f.calibrated).w.insights, null);
});

test('reply insights count punished opponent mistakes and recovery after own errors, skipping forced replies', () => {
  const f = fixture();
  // Plies: 1 w book, 2 b blunder, 3 w best (punished), 4 b mistake, 5 w inacc (not punished).
  let classifications = [null, 'book', 'blunder', 'best', 'mistake', 'inacc'];
  let stats = gameStatistics(f.positions, f.bests, f.calibrated, {classifications});
  assert.deepEqual(stats.w.replies.punished, {found: 1, total: 2, plies: [3, 5]});
  assert.deepEqual(stats.b.replies.punished, {found: 0, total: 0, plies: []}, 'White made no clear errors to punish');
  assert.equal(stats.w.replies.recovery.count, 0, 'The last-move inaccuracy has no later decision');
  // Black's blunder on ply 2 is followed by the ply 4 decision; ply 5 forced reply does not count.
  classifications = [null, 'good', 'blunder', 'best', 'mistake', 'best'];
  f.calibrated.w.moves[2].eligible = false;
  stats = gameStatistics(f.positions, f.bests, f.calibrated, {classifications});
  assert.deepEqual(stats.w.replies.punished, {found: 1, total: 1, plies: [3]}, 'The forced reply to the ply 4 mistake leaves the sample');
  assert.deepEqual(stats.b.replies.recovery, {accuracy: 60, count: 1, plies: [4]});
  classifications[2] = null;
  stats = gameStatistics(f.positions, f.bests, f.calibrated, {classifications});
  assert.equal(stats.w.replies.punished, null, 'An unclassified opponent move leaves punishment unavailable');
  assert.equal(stats.b.replies.recovery, null);
  f.calibrated.w.complete = false;
  assert.equal(gameStatistics(f.positions, f.bests, f.calibrated, {classifications}).w.replies, null);
});

function lines(first, second, score, alternative) {
  return {bestmove: first, lines: [first, second].map((pv, i) => ({
    multipv: i + 1, depth: 16, bound: 'exact', pv, score: i ? alternative : score,
  }))};
}

test('critical decisions use outcome gaps and mate signs, excluding other clear wins and already lost positions', () => {
  const f = fixture('sf19lite'), board = new Chess();
  f.positions = [{fen: board.fen()}, ...['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'].map(san => {
    const {color, from, to} = board.move(san);
    return {fen: board.fen(), color, from, to};
  })];
  const annotations = [
    lines('e2e4', 'd2d4', {cp: 60}, {cp: -35}), // <100 cp, still a meaningful gap
    lines('c7c5', 'e7e5', {cp: 1000}, {cp: 850}),
    lines('d2d4', 'g1f3', {mate: 2}, {cp: -200}),
    lines('b8c6', 'g8f6', {cp: -500}, {mate: -2}),
    lines('f1c4', 'd2d4', {mate: 2}, {cp: 500}),
  ];
  const stats = () => gameStatistics(f.positions, f.bests, f.calibrated, {annotations, outcomeForPly: () => SF19_OUTCOME});
  assert.deepEqual(stats().w.critical, {found: 1, total: 2, plies: [1, 3]});
  assert.deepEqual(stats().b.critical, {found: 0, total: 0, plies: []});
  annotations[1].lines[0].score = {cp: 0};
  annotations[1].lines[1].score = {mate: -2};
  assert.deepEqual(stats().b.critical, {found: 0, total: 1, plies: [2]}, 'Black missed the only defense');
  annotations[2].lines[1].score = {mate: 3};
  assert.deepEqual(stats().w.critical, {found: 1, total: 1, plies: [1]});
  annotations[0].lines.pop();
  assert.equal(stats().w.critical, null, 'A partial sample never becomes a percentage');
  f.calibrated.w.moves[0].eligible = false;
  assert.deepEqual(stats().w.critical, {found: 0, total: 0, plies: []});
});

test('a mate and another easy win stay noncritical across the five-pawn boundary, for either side', () => {
  for (const curve of [SF19_OUTCOME, {slopePerPawn: 0.21367705872097242}]) {
    const read = (a, b) => criticalReply({fen: opening}, 'w', lines('e2e4', 'd2d4', a, b), curve);
    for (const cp of [495, 508, 441]) {
      assert.equal(read({mate: 1}, {cp}).critical, false);
      assert.equal(read({cp: -cp}, {mate: -1}).critical, false);
    }
    assert.equal(read({mate: 2}, {cp: 0}).critical, true);
    assert.equal(read({cp: 0}, {mate: -2}).critical, true);
    assert.equal(read({cp: -1}, {cp: 1}), null, 'Reversed ranks do not prove a comparison');
  }
});

test('only-move proof checks the board, ranks, promotions, outcome curve and exact depth', () => {
  const before = {fen: '7k/P7/8/8/8/8/8/6K1 w - - 0 1'};
  const root = lines('a7a8q', 'a7a8r', {cp: 60}, {cp: 0});
  const read = () => criticalReply(before, 'w', root, SF19_OUTCOME);
  assert.equal(read().critical, true);
  assert.equal(criticalReply(before, 'w', root, {slopePerPawn: 0.21}).critical, false);
  assert.equal(criticalReply(before, 'w', root, SF19_OUTCOME, 6).critical, false);
  assert.equal(criticalReply(before, 'b', root, SF19_OUTCOME), null);
  const next = root.lines[1];
  for (const edit of [{bound: 'lowerbound'}, {depth: 15}, {pv: 'a7a8q'}, {pv: 'a7a8'}, {multipv: 1},
    {score: {mate: 0}}, {score: {mate: 1.5}}, {score: {cp: NaN}}]) {
    root.lines[1] = {...next, ...edit};
    assert.equal(read(), null);
  }
  root.lines[1] = next;
  root.lines.push(next);
  assert.equal(read(), null);
  root.lines.pop();
  before.fen = opening;
  assert.equal(read(), null, 'The same object with a different board must be rechecked');
});

test('turning points use scored loss including mates, not raw cp, forced moves or incomplete samples', () => {
  const f = fixture(), moves = f.calibrated.w.moves;
  const stats = () => gameStatistics(f.positions, f.bests, f.calibrated).w;
  f.bests[0].bestmove = 'd2d4';
  f.bests[0].score = {mate: 3};
  f.bests[2].score = {cp: 1200};
  f.bests[2].playedScore = {cp: 500};
  f.bests[4].playedScore = {mate: -1};
  moves[0].loss = .47; moves[1].loss = .18; moves[2].loss = .55;
  assert.equal(stats().largestLoss.ply, 3);
  assert.deepEqual(stats().turningPoint, {ply: 5, loss: .55});
  moves[2].loss = .47;
  assert.equal(stats().turningPoint.ply, 1, 'Earliest tied decision');
  moves[2].eligible = false;
  moves[0].loss = .1;
  assert.equal(stats().turningPoint.ply, 1);
  moves[0].loss = .0999;
  assert.equal(stats().turningPoint, null);
  f.bests[2].score = {cp: -500};
  f.bests[2].playedScore = {mate: -2};
  assert.equal(stats().turningPoint, null);
  moves[0].loss = .47;
  f.calibrated.w.complete = false;
  assert.equal(stats().turningPoint, null);
});

test('timing insights sample time trouble, snap moves and long thinks from the player’s own clocks', () => {
  const f = fixture(), headers = {TimeControl: '100+0'};
  // White thinks: ply 1 → 4s, ply 3 → 6s, ply 5 → 20s (average 10s). Clocks before: 100, 96, 90.
  const clocks = [null, '1:36', '1:30', '1:30', '1:20', '1:10'];
  const stats = gameStatistics(f.positions, f.bests, f.calibrated, {clocks, headers});
  assert.deepEqual(stats.w.timing.quick, {accuracy: 90, count: 1, plies: [1]});
  assert.deepEqual(stats.w.timing.deep, {accuracy: 50, count: 1, plies: [5]});
  assert.deepEqual(stats.w.timing.pressure, {accuracy: null, count: 0, plies: []}, 'Nobody dropped below ten seconds');
  const trouble = gameStatistics(f.positions, f.bests, f.calibrated, {clocks: [null, '0:09', '1:30', '0:08', '1:20', '0:05'], headers});
  assert.deepEqual(trouble.w.timing.pressure.plies, [3, 5], 'Decisions on plies 3 and 5 began under ten seconds');
  assert.ok(Number.isFinite(trouble.w.timing.pressure.accuracy));
  const noControl = gameStatistics(f.positions, f.bests, f.calibrated, {clocks});
  assert.equal(noControl.w.timing.pressure, null, 'Time trouble needs a base time');
  assert.equal(noControl.w.timing.quick, null, 'Thinking times need an increment');
  assert.equal(gameStatistics(f.positions, f.bests, f.calibrated).w.timing.deep, null);
});

test('samples list their decision plies in game order for the report to walk through', () => {
  const positions = [{fen: opening}], moves = [];
  for (let i = 1; i <= 12; i++) {
    positions.push({fen: opening, color: i % 2 ? 'w' : 'b', from: 'a1', to: 'a2'});
    if (i % 2) moves.push({ply: i, eligible: i !== 7, quality: 90, engine: 'sf19lite'});
  }
  const bests = positions.slice(1).map(() => ({score: {cp: 0}}));
  const stats = gameStatistics(positions, bests, {w: {complete: true, moves: [...moves].reverse()}});
  assert.deepEqual(stats.w.insights.balanced.plies, [1, 3, 5, 9, 11]);
  assert.equal(stats.w.insights.balanced.accuracy, publicGameAccuracy(moves.filter(move => move.eligible)));
});
