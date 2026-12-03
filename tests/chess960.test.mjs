import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../lib/chess.js';
import {Engine, commandNeedsChess960} from '../engine/uci.js';
import {gameVariant, variantByName, chesscomVariantsPage, assertReviewableVariant, isChess960Start} from '../lib/variant.js';
import {finishedPreviewGame, PreviewPositions} from '../lib/preview-analysis.js';
import {app, loadGame} from './helpers/app.mjs';

// Chess.com writes Chess960 castling rights as rook files (Shredder-FEN).
const CHESSCOM_960 = `[Event "Live Chess - Chess960"]
[Site "Chess.com"]
[White "Alice"]
[Black "Bob"]
[Result "1-0"]
[Variant "Chess960"]
[SetUp "1"]
[FEN "bbrnqnkr/pppppppp/8/8/8/8/PPPPPPPP/BBRNQNKR w HChc - 0 1"]
[ECO "A01"]
[ECOUrl "https://www.chess.com/openings/Nimzowitsch-Larsen-Attack"]
[TimeControl "300"]

1. b3 {[%clk 0:04:50]} 1... Nc6 {[%clk 0:04:57]} 2. c4 {[%clk 0:04:49.1]} 2... d6 {[%clk 0:04:52.7]} 3. f3 {[%clk 0:04:43.4]} 3... Nd4 {[%clk 0:04:46.3]} 4. e3 {[%clk 0:04:38.3]} 4... b5 {[%clk 0:04:44.8]} 5. exd4 {[%clk 0:04:37.1]} 5... Bxf3 {[%clk 0:04:42.4]} 6. gxf3 {[%clk 0:04:35.1]} 6... Qc6 {[%clk 0:04:35]} 7. Qg3 {[%clk 0:04:34.2]} 7... f5 {[%clk 0:04:32.1]} 8. d5 {[%clk 0:04:33.4]} 8... Qd7 {[%clk 0:04:28.3]} 9. Qxg7# {[%clk 0:04:32.8]} 1-0`;

// Lichess writes them as X-FEN KQkq, naming the outermost rook.
const LICHESS_960 = `[Event "Rated Chess960 game"]
[White "Alice"]
[Black "Bob"]
[Result "1-0"]
[Variant "Chess960"]
[FEN "nnbrkbqr/pppppppp/8/8/8/8/PPPPPPPP/NNBRKBQR w KQkq - 0 1"]
[SetUp "1"]

1. d4 f5 2. Nb3 Nb6 3. f3 Nc6 4. e4 d6 5. Qe3 g6 6. Bb5 a6 7. Bxc6+ bxc6 8. O-O Bg7 1-0`;

function perft(chess, depth) {
  if (!depth) return 1;
  const moves = chess._moves();
  if (depth === 1) return moves.length;
  let nodes = 0;
  for (const move of moves) { chess._makeMove(move); nodes += perft(chess, depth - 1); chess._undoMove(); }
  return nodes;
}

test('move generation matches published perft counts for standard chess and Chess960', () => {
  for (const [fen, counts] of [
    ['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', [20, 400, 8902]],
    ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039]],
    ['bqnb1rkr/pp3ppp/3ppn2/2p5/5P2/P2P4/NPP1P1PP/BQ1BNRKR w HFhf - 2 9', [21, 528, 12189]],
    ['2nnrbkr/p1qppppp/8/1ppb4/6PP/3PP3/PPP2P2/BQNNRBKR w HEhe - 1 9', [21, 807, 18002]],
    ['b1q1rrkb/pppppppp/3nn3/8/P7/1PPP4/4PPPP/BQNNRKRB w GE - 1 9', [20, 479, 10471]],
    ['1nbbnrkr/p1p1ppp1/3p4/1p3P1p/3Pq2P/8/PPP1P1P1/QNBBNRKR w HFhf - 0 9', [28, 1120, 31058]],
  ]) {
    const chess = new Chess(fen);
    assert.deepEqual(counts.map((_, i) => perft(chess, i + 1)), counts, fen);
    assert.equal(chess.fen(), fen, 'perft leaves the board as it found it');
  }
});

test('standard FENs keep KQkq; Shredder and X-FEN Chess960 rights load and write as rook files', () => {
  const standard = new Chess();
  assert.equal(standard.isChess960(), false);
  assert.equal(standard.fen(), 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  const xfen = new Chess('nnbrkbqr/pppppppp/8/8/8/8/PPPPPPPP/NNBRKBQR w KQkq - 0 1');
  assert.equal(xfen.isChess960(), true);
  assert.equal(xfen.fen(), 'nnbrkbqr/pppppppp/8/8/8/8/PPPPPPPP/NNBRKBQR w HDhd - 0 1');
  // The standard array written in Shredder-FEN stays a Chess960 board: its castles are king-to-rook.
  const sp518 = new Chess('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w HAha - 0 1');
  assert.equal(sp518.isChess960(), true);
  // A right without a rook to castle with is dropped rather than kept.
  assert.equal(new Chess('4k3/8/8/8/8/8/8/4K3 w KQkq - 0 1').fen(), '4k3/8/8/8/8/8/8/4K3 w - - 0 1');
});

test('Chess960 castles are recorded king-to-rook and also accept the king\'s destination', () => {
  const fen = 'r3k1r1/pppppppp/8/8/8/8/PPPPPPPP/1R2K1R1 w GBga - 0 1';
  const castles = new Chess(fen).moves({square: 'e1', verbose: true}).filter(move => move.kingTo);
  assert.deepEqual(castles.map(move => [move.san, move.lan, move.kingTo, move.rookFrom, move.rookTo]),
    [['O-O', 'e1g1', 'g1', 'g1', 'f1'], ['O-O-O', 'e1b1', 'c1', 'b1', 'd1']]);
  const chess = new Chess(fen);
  assert.equal(chess.move({from: 'e1', to: 'c1'}).san, 'O-O-O');
  assert.equal(chess.fen(), 'r3k1r1/pppppppp/8/8/8/8/PPPPPPPP/2KR2R1 b ga - 1 1');
  chess.undo();
  assert.equal(chess.fen(), fen);
  // A king already on its castled square castles by taking its rook; a plain step stays a step.
  const still = new Chess('4k3/8/8/8/8/8/8/5KR1 w G - 0 1');
  assert.equal(still.move({from: 'f1', to: 'g1'}).san, 'O-O');
  assert.equal(new Chess('7k/8/8/8/8/8/8/1K2R3 w E - 0 1').move({from: 'b1', to: 'c1'}).san, 'Kc1');
  // Standard castles are unchanged.
  assert.equal(new Chess('4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1').move('O-O').lan, 'e1g1');
});

test('castling may not unmask an attack along the home rank', () => {
  // The castling rook shields c1 from the a1 rook; once it moves to d1 the king would stand in check.
  const chess = new Chess('4k3/8/8/8/8/8/8/rR3K2 w B - 0 1');
  assert.equal(chess.moves().includes('O-O-O'), false);
});

test('Chess.com and Lichess Chess960 PGNs replay, castle, and keep their rights in the written FEN', () => {
  for (const [pgn, start] of [
    [CHESSCOM_960, 'bbrnqnkr/pppppppp/8/8/8/8/PPPPPPPP/BBRNQNKR w HChc - 0 1'],
    [LICHESS_960, 'nnbrkbqr/pppppppp/8/8/8/8/PPPPPPPP/NNBRKBQR w HDhd - 0 1'],
  ]) {
    const chess = new Chess(); chess.loadPgn(pgn);
    const history = chess.history({verbose: true});
    assert.equal(history[0].before, start);
    for (const move of history) assert.equal(new Chess(move.before).move({from: move.from, to: move.to, promotion: move.promotion}).after, move.after);
  }
  const castle = (() => { const chess = new Chess(); chess.loadPgn(LICHESS_960); return chess.history({verbose: true}).find(move => move.kingTo); })();
  assert.deepEqual([castle.san, castle.lan, castle.kingTo, castle.rookFrom], ['O-O', 'e1h1', 'g1', 'h1']);
  assert.match(castle.after, / b hd - /);
});

test('Stockfish switches to Chess960 mode only for positions that castle that way', async t => {
  class WorkerStub { commands = []; postMessage(cmd) { this.commands.push(cmd); } terminate() {} line(data) { this.onmessage({data}); } }
  const previous = globalThis.Worker; globalThis.Worker = WorkerStub;
  const eng = new Engine(); t.after(() => { eng.terminate(); globalThis.Worker = previous; });
  eng.worker.line('uciok'); eng.worker.line('readyok');
  const search = async fen => {
    const pending = eng.analyse(fen, 1); await Promise.resolve(); await Promise.resolve();
    eng.worker.line('info depth 1 score cp 0 pv a2a3'); eng.worker.line('bestmove a2a3'); await pending;
  };
  const toggles = () => eng.worker.commands.filter(cmd => cmd.startsWith('setoption name UCI_Chess960'));
  await search(new Chess().fen());
  assert.deepEqual(toggles(), []);
  await search('bbrnqnkr/pppppppp/8/8/8/8/PPPPPPPP/BBRNQNKR w HChc - 0 1');
  await search('bbrnqnkr/pppppppp/8/8/8/8/PPPPPPPP/BBRNQNKR w HChc - 0 1');
  await search(new Chess().fen());
  assert.deepEqual(toggles(), ['setoption name UCI_Chess960 value true', 'setoption name UCI_Chess960 value false']);
  const commands = eng.worker.commands;
  assert.ok(commands.indexOf('setoption name UCI_Chess960 value true') < commands.indexOf('position fen bbrnqnkr/pppppppp/8/8/8/8/PPPPPPPP/BBRNQNKR w HChc - 0 1'));
  assert.equal(commandNeedsChess960('position fen nnbrkbqr/pppppppp/8/8/8/8/PPPPPPPP/NNBRKBQR w KQkq - 0 1'), true);
  assert.equal(commandNeedsChess960('position fen 4k3/8/8/8/8/8/8/4K3 w - - 0 1 moves e1e2'), false);
  assert.equal(commandNeedsChess960('position2'), false);
});

test('variants are recognised by every name the sites use, and only playable ones pass', () => {
  for (const [label, key, supported] of [
    ['Standard', 'standard', true], ['Chess960', 'chess960', true], ['Fischer Random', 'chess960', true],
    ['From Position', 'fromPosition', true], ['Odds Chess', 'fromPosition', true],
    ['Crazyhouse', 'crazyhouse', false], ['Bughouse', 'bughouse', false], ['King of the Hill', 'kingOfTheHill', false],
    ['kingofthehill', 'kingOfTheHill', false], ['Three-check', 'threeCheck', false], ['3-check', 'threeCheck', false],
    ['Antichess', 'antichess', false], ['Atomic', 'atomic', false], ['Horde', 'horde', false],
    ['Racing Kings', 'racingKings', false], ['4 Player Chess', 'fourPlayer', false],
  ]) assert.deepEqual([variantByName(label).key, variantByName(label).supported], [key, supported], label);
  assert.equal(gameVariant({pgn: '[Variant "Atomic"]\n\n1. e4 *'}).key, 'atomic');
  assert.equal(gameVariant({pgn: '1. e4 *', rules: 'crazyhouse'}).key, 'crazyhouse');
  assert.equal(gameVariant({pgn: '[FEN "8/8/8/8/8/8/8/K6k w - - 0 1"]\n\n*'}).key, 'fromPosition');
  assert.equal(gameVariant({pgn: '1. e4 *'}).key, 'standard');
  assert.equal(gameVariant({pgn: '[Variant "Blitz"]\n\n1. e4 *'}).supported, true, 'an unfamiliar label lets the moves decide');
  assert.throws(() => assertReviewableVariant({pgn: '[Variant "King of the Hill"]\n\n1. e4 e5 *'}),
    error => error.code === 'UNSUPPORTED_VARIANT' && /^King of the Hill games can't be reviewed\. .*Chess960/.test(error.message));
  assert.equal(assertReviewableVariant({pgn: CHESSCOM_960}).key, 'chess960');
  assert.deepEqual(chesscomVariantsPage('https://www.chess.com/variants/3-check/game/12345678'), variantByName('threeCheck'));
  assert.equal(chesscomVariantsPage('https://www.chess.com/variants/some-new-thing/game/12345678').name, 'Some new thing');
  assert.equal(chesscomVariantsPage('https://www.chess.com/game/live/12345678'), null);
});

test('whole games start from one of the 960 arrays; set-ups and excerpts do not', () => {
  assert.equal(isChess960Start(new Chess().fen()), true);
  assert.equal(isChess960Start('bbrnqnkr/pppppppp/8/8/8/8/PPPPPPPP/BBRNQNKR w HChc - 0 1'), true);
  assert.equal(isChess960Start('bbrnqnkr/pppppppp/8/8/8/8/PPPPPPPP/BBRNQNKR w HChc - 0 9'), false);
  assert.equal(isChess960Start('bbrnqnkr/pppppppp/8/8/8/8/PPPPPPPP/BBRNQNKR b HChc - 0 1'), false);
  assert.equal(isChess960Start('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKB1R w KQkq - 0 1'), false, 'odds');
  assert.equal(isChess960Start('bbrnqnkr/pppppppp/8/8/8/8/PPPPPPPP/BBRNQNKR w HChc - 0 1'.replace(/BBRNQNKR/, 'RBBNQNKR')), false, 'mismatched sides');
  assert.equal(isChess960Start('brbnqnkr/pppppppp/8/8/8/8/PPPPPPPP/BRBNQNKR w HBhb - 0 1'), false, 'bishops on one colour');
});

test('the button preview accepts Chess960 and set-up games from their own start; profiles stay standard', () => {
  assert.throws(() => finishedPreviewGame(CHESSCOM_960), /Unsupported preview position/);
  const parsed = finishedPreviewGame(CHESSCOM_960, {setup: true});
  assert.equal(parsed.initialFen, 'bbrnqnkr/pppppppp/8/8/8/8/PPPPPPPP/BBRNQNKR w HChc - 0 1');
  assert.equal(parsed.moves.length, 17);
  const prepared = new PreviewPositions(parsed.moves, () => {}, parsed.initialFen);
  assert.equal(prepared.roots.length, 17);
  assert.ok(prepared.command(prepared.roots[0].fen, prepared.roots[0].history).startsWith('position fen bbrnqnkr/'));
  assert.throws(() => finishedPreviewGame('[Result "1-0"]\n[Variant "Atomic"]\n\n1. e4 e5 1-0', {setup: true}), /Unsupported preview position/);
});

test('Review loads a Chess960 game without the opening name its source attached, and refuses other variants', async t => {
  const a = app(t);
  a.replace('startAnalysis', () => {}); a.call('buildUI');
  await a.call('applyGame', {pgn: CHESSCOM_960, meta: {}, analysis: null});
  assert.equal(a.state.total, 17);
  assert.equal(a.state.positions[0].fen, 'bbrnqnkr/pppppppp/8/8/8/8/PPPPPPPP/BBRNQNKR w HChc - 0 1');
  assert.equal(a.state.opening, null);
  for (const variant of ['Crazyhouse', 'King of the Hill', 'Three-check', 'Atomic', 'Antichess', 'Horde', 'Racing Kings']) {
    await assert.rejects(a.call('applyGame', {pgn: `[Variant "${variant}"]\n\n1. e4 e5 *`, meta: {}, analysis: null}),
      new RegExp(`^Error: ${variant} games can't be reviewed`));
  }
  assert.equal(a.state.pgn, CHESSCOM_960, 'a refused game leaves the current review open');
});

test('on the board, a Chess960 king castles onto its rook or its destination', t => {
  const a = app(t), S = loadGame(a, LICHESS_960);
  a.call('buildUI');
  S.idx = 14; // before 8. O-O: king e1, rook h1
  const fen = S.positions[S.idx].fen;
  assert.equal(a.call('isLegalTarget', fen, 'e1', 'h1'), true);
  assert.equal(a.call('isLegalTarget', fen, 'e1', 'g1'), true);
  assert.equal(JSON.stringify(a.call('plySlides', S.positions[15], fen)), JSON.stringify([['e1', 'g1'], ['h1', 'f1']]));
  a.call('applyUserMove', 'e1', 'g1', false);
  assert.equal(S.analysisMode, false, 'the recorded castle is followed on the mainline');
  assert.equal(S.idx, 15);
  S.classif = []; S.classif[15] = 'best';
  a.call('buildBoard'); a.call('paintBoard');
  assert.ok(a.run('sqByName.g1.querySelector(".sq-badge")'), 'the grade sits where the king landed');
  assert.equal(a.run('sqByName.h1.querySelector(".sq-badge")'), null);
  assert.equal(a.run('[...document.querySelectorAll(".sq.hl")].map(s => Object.keys(sqByName).find(k => sqByName[k] === s)).sort().join()'), 'e1,g1');
});

test('a whole Chess960 game gets SF18 accuracy, but no rating estimate or accuracy for a set-up excerpt', async () => {
  const {readFile} = await import('node:fs/promises');
  const {analyseCalibratedPosition} = await import('../lib/calibrated-search.js');
  const {calibratedReview} = await import('../lib/calibrated-review.js');
  const {fakeEngine} = await import('./helpers/app.mjs');
  const calibration = JSON.parse(await readFile(new URL('../data/calibration.json', import.meta.url)));
  const review = async pgn => {
    const game = new Chess(); game.loadPgn(pgn);
    const history = game.history({verbose: true}), moves = history.map(move => move.lan);
    const positions = [{fen: history[0].before}, ...history.map(move => ({...move, fen: move.after}))];
    const eng = {...fakeEngine(async (fen, depth, count, h, progress, config) => {
      const bestmove = config.searchMove || new Chess(fen).moves({verbose: true})[0].lan;
      const score = {cp: config.searchMove ? -40 : 10, wdl: [300, 400, 300]};
      return {bestmove, score, lines: [{pv: bestmove, score, depth, multipv: 1, bound: 'exact'}]};
    }), buildKey: 'nnue'};
    const settings = {engineDepth: 16, engineHash: 16, engineSkill: 20, engineWorkers: 1, classifyLines: 1, enginePath: 'nnue'}, bests = [];
    for (let i = 0; i < moves.length; i++) bests.push(await analyseCalibratedPosition(eng, {
      fen: positions[i].fen, history: {initialFen: positions[0].fen, moves: moves.slice(0, i)}, played: moves[i], settings, calibration}));
    return calibratedReview(positions, bests, calibration, {w: {rating: 1500}, b: {rating: 1500}});
  };
  const whole = await review(CHESSCOM_960);
  for (const color of ['w', 'b']) {
    assert.ok(Number.isFinite(whole[color].accuracy), color + ' accuracy');
    assert.equal(whole[color].ratingMethod === 'context', false, 'context ratings stay standard-only');
  }
  const excerpt = await review('[SetUp "1"]\n[FEN "bbrnqnkr/pppppppp/8/8/8/8/PPPPPPPP/BBRNQNKR w HChc - 0 9"]\n[Result "*"]\n\n9. b3 Nc6 10. c4 d6 *');
  for (const color of ['w', 'b']) assert.equal(excerpt[color].accuracy, null);
});
