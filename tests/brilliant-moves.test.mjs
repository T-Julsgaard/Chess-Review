import test from 'node:test';
import assert from 'node:assert/strict';
import { app, branch, loadGame, settle } from './helpers/app.mjs';
import { brilliantMoves, needsBrilliants, platformOf, moveLabel, brilliantEntries, pgnDate, imageFileName } from '../lib/brilliant-moves.js';
import { fenPieces } from '../lib/brilliant-image.js';
import { Chess } from '../lib/chess.js';

const PGN = '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4 4. Nxe5 Qg5';
const positions = (pgn = PGN) => {
  const chess = new Chess(); chess.loadPgn(pgn);
  const moves = chess.history({verbose: true});
  return [{fen: moves[0].before, san: null}, ...moves.map(m => ({fen: m.after, san: m.san, from: m.from, to: m.to, color: m.color}))];
};
const game = (id, savedAt, extra = {}) => ({id, savedAt, pgn: PGN, meSide: 'w', myName: 'me', opName: 'them', date: '2026.11.03',
  meta: {url: 'https://lichess.org/abcdEFGH'}, brilliants: [], ...extra});

test('a classified game gives its brilliant moves with their move numbers and sides', () => {
  const classif = [null, null, null, null, null, null, 'brilliant', 'best', 'brilliant'];
  assert.deepEqual(brilliantMoves(positions(), classif).map(({ply, san, moveNo, side, from, to}) => ({ply, san, moveNo, side, from, to})), [
    {ply: 6, san: 'Nd4', moveNo: 3, side: 'b', from: 'c6', to: 'd4'},
    {ply: 8, san: 'Qg5', moveNo: 4, side: 'b', from: 'd8', to: 'g5'},
  ]);
  assert.deepEqual(brilliantMoves(positions(), []), []);
});

test('moves are labelled with the move number and "!!", and Black moves with an ellipsis', () => {
  assert.equal(moveLabel({moveNo: 23, side: 'w', san: 'Rxf7+'}), '23. Rxf7+!!');
  assert.equal(moveLabel({moveNo: 15, side: 'b', san: 'Nxe4'}), '15… Nxe4!!');
});

test('the site comes from the game URL or its PGN headers', () => {
  assert.deepEqual(platformOf({meta: {url: 'https://www.chess.com/game/live/1'}}), {id: 'chesscom', name: 'Chess.com'});
  assert.deepEqual(platformOf({pgn: '[Site "https://lichess.org/abcdEFGH"]\n\n1. e4'}), {id: 'lichess', name: 'Lichess'});
  assert.deepEqual(platformOf({pgn: '[Site "Chess.com"]\n\n1. e4'}), {id: 'chesscom', name: 'Chess.com'});
  assert.equal(platformOf({pgn: '[Site "Berlin"]\n\n1. e4'}), null);
  assert.equal(platformOf({meta: {url: 'https://notchess.com.example.org/'}}), null);
});

test('the collection lists the saved side\'s brilliant moves, newest game first', () => {
  const move = (ply, side) => ({ply, san: 'Nd4', from: 'c6', to: 'd4', fen: '8/8/8/8/8/8/8/8 w - - 0 1', moveNo: 3, side});
  const entries = brilliantEntries([
    game('old', 1, {brilliants: [move(6, 'w'), move(5, 'b')]}),
    game('new', 2, {meSide: 'b', myRating: 1500, brilliants: [move(6, 'b'), move(8, 'b'), move(7, 'w')]}),
    game('none', 3, {brilliants: undefined}),
  ]);
  assert.deepEqual(entries.map(entry => entry.id), ['new:6', 'new:8', 'old:6']);
  assert.equal(entries[0].flipped, true);
  assert.equal(entries[0].rating, 1500);
  assert.equal(entries[2].flipped, false);
  assert.deepEqual(entries[2].platform, {id: 'lichess', name: 'Lichess'});
});

test('games saved before brilliant moves were recorded are the ones still to fill', () => {
  assert.equal(needsBrilliants({pgn: PGN}), true);
  assert.equal(needsBrilliants({pgn: PGN, brilliants: []}), false);
  assert.equal(needsBrilliants({}), false);
});

test('dates and file names', () => {
  assert.equal(pgnDate('2026.11.03'), '2026-11-03');
  assert.equal(pgnDate('2026.11.??'), '2026-11');
  assert.equal(pgnDate('????.??.??'), '');
  assert.equal(imageFileName({player: 'Unai Z', move: {san: 'Rxf7+'}, date: '2026.11.03'}), 'brilliant-Unai-Z-Rxf7-2026-11-03.png');
  assert.equal(imageFileName({player: '', move: {san: 'O-O'}, date: ''}), 'brilliant-O-O.png');
});

test('the image board reads every piece of the FEN', () => {
  const pieces = fenPieces('4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1');
  assert.deepEqual(pieces, [{code: 'bK', file: 4, rank: 7}, {code: 'wR', file: 0, rank: 0}, {code: 'wK', file: 4, rank: 0}, {code: 'wR', file: 7, rank: 0}]);
});

function libraryApp(t) {
  const a = app(t);
  loadGame(a, PGN); a.call('computeDerived');
  return a;
}

test('saving a reviewed game records its brilliant moves', async t => {
  const a = libraryApp(t);
  a.state.meta = {gameId: 'g1'};
  a.state.classif[6] = 'brilliant';
  await a.call('saveToLibrary');
  const [saved] = a.store.library;
  assert.equal(saved.buttonSummary.insights.b.kind, 'brilliant');
  assert.notEqual(saved.buttonSummary.insights.w.kind, 'brilliant');
  assert.deepEqual(saved.brilliants.map(move => [move.ply, move.san, move.side]), [[6, 'Nd4', 'b']]);
});

function chooseLibraryOption(doc, label, option) {
  const field = [...doc.querySelectorAll('#libControls .lib-dd')].find(node => node.querySelector('.lib-dd-lbl').textContent === label);
  field.querySelector('.lib-dd-btn').click();
  const choice = [...field.querySelectorAll('.lib-dd-opt')].find(button => button.textContent === option);
  assert.ok(choice, `Missing ${option} in ${label}`);
  choice.click();
}

test('the Brilliant moves sort respects both filters and switches back to games', async t => {
  const a = libraryApp(t), doc = a.dom.window.document;
  a.call('buildUI');
  const fen = positions()[6].fen;
  const brilliants = [{ply: 6, san: 'Nd4', from: 'c6', to: 'd4', fen, moveNo: 3, side: 'b'}];
  a.state.library = [
    game('g1', 2, {meSide: 'b', opName: 'Rival', result: 'win', type: 'Blitz', brilliants}),
    game('g2', 1, {meSide: 'b', result: 'loss', type: 'Rapid', brilliants}),
  ];
  a.call('renderLibrary');
  assert.equal(doc.querySelector('#libraryRail .lib-views'), null);
  assert.equal(doc.querySelectorAll('#libList .lib-card').length, 2);
  chooseLibraryOption(doc, 'Sort', 'Brilliant moves');
  await settle();
  assert.equal(doc.querySelector('#libControls .lib-dd-cur').textContent, 'Brilliant moves');
  assert.equal(doc.querySelectorAll('#libList .bm-card').length, 2);
  chooseLibraryOption(doc, 'Result', 'Wins');
  const cards = doc.querySelectorAll('#libList .bm-card');
  assert.equal(cards.length, 1);
  assert.equal(doc.querySelector('#libList').textContent.includes('null'), false);
  assert.equal(cards[0].querySelector('.bm-move').textContent, '3… Nd4!!');
  assert.equal(cards[0].querySelector('.bm-opp').textContent, 'vs Rival');
  assert.match(cards[0].querySelector('.bm-details').textContent, /Lichess · 2026-11-03/);
  chooseLibraryOption(doc, 'Type', 'Rapid');
  assert.match(doc.querySelector('#libList').textContent, /No games match/);
  chooseLibraryOption(doc, 'Type', 'Blitz');
  assert.equal(doc.querySelectorAll('#libList .bm-card').length, 1);
  chooseLibraryOption(doc, 'Sort', 'Most recent');
  assert.equal(doc.querySelector('#libList .bm-card'), null);
  assert.equal(doc.querySelectorAll('#libList .lib-card').length, 1);
  chooseLibraryOption(doc, 'Sort', 'Brilliant moves');
  assert.equal(doc.querySelector('#libList .bm-opp').textContent, 'vs Rival');
});

test('an empty collection says where brilliant moves come from', async t => {
  const a = libraryApp(t), doc = a.dom.window.document;
  a.call('buildUI');
  a.state.library = [game('g1', 1)];
  chooseLibraryOption(doc, 'Sort', 'Brilliant moves');
  await settle();
  assert.match(doc.querySelector('#libList').textContent, /appear here/);
});

function brilliantReview(t) {
  const a = libraryApp(t);
  const [move] = brilliantMoves(a.state.positions, {6: 'brilliant'});
  const rec = game('saved', 1, {meSide: 'b', brilliants: [move]});
  a.state.library = [rec];
  a.call('buildUI');
  a.call('renderAll');
  chooseLibraryOption(a.dom.window.document, 'Sort', 'Brilliant moves');
  a.replace('startAnalysis', () => {});
  return {a, rec, move};
}

test('a brilliant card waits for reanalysis to unlock the move, then jumps once', async t => {
  const {a, rec, move} = brilliantReview(t);
  a.dom.window.document.querySelector('.bm-card .lc-open').click();
  await settle();
  assert.equal(a.call('currentGameId'), rec.id);
  assert.equal(a.state.restoredAnalysis, false);
  a.state.evals[2] = {cp: 0};
  a.call('flushProgress', a.state.batchGen);
  assert.equal(a.state.idx, 0);
  a.state.evals[move.ply] = {cp: 0};
  a.call('flushProgress', a.state.batchGen);
  assert.equal(a.state.idx, move.ply);
  a.call('go', 1);
  a.call('flushProgress', a.state.batchGen);
  assert.equal(a.state.idx, 1);
});

test('manual navigation cancels a pending brilliant move', async t => {
  const {a, rec, move} = brilliantReview(t);
  await a.call('openLibraryGame', rec, move);
  a.state.evals[2] = {cp: 0};
  a.call('go', 2);
  a.state.evals[move.ply] = {cp: 0};
  a.call('flushProgress', a.state.batchGen);
  assert.equal(a.state.idx, 2);
});

test('opening a brilliant move in the current game leaves the variation', async t => {
  const {a, rec, move} = brilliantReview(t);
  a.state.meta = {gameId: rec.id};
  branch(a);
  await a.call('openLibraryGame', rec, move);
  assert.equal(a.state.analysisMode, false);
  assert.equal(a.state.variation, null);
  assert.equal(a.state.idx, move.ply);
});

test('a saved move refreshes its card when player details change', t => {
  const {a, rec} = brilliantReview(t);
  a.state.library = [{...rec, opName: 'Updated'}];
  a.call('renderLibrary');
  assert.equal(a.dom.window.document.querySelector('.bm-opp').textContent, 'vs Updated');
});

test('a failed backfill can retry and cannot attach moves to a replacement game', async t => {
  const a = libraryApp(t);
  const old = game('old', 1, {brilliants: undefined});
  a.state.library = [old];
  a.replace('savedBrilliants', async () => brilliantMoves(a.state.positions, {6: 'brilliant'}));
  const updateLibrary = a.run('updateLibrary');
  a.replace('updateLibrary', async () => false);
  await a.call('fillLibraryBrilliants');
  a.replace('updateLibrary', updateLibrary);
  a.store.library = [{...old, pgn: '1. d4 d5'}];
  await a.call('fillLibraryBrilliants');
  assert.equal(a.state.library[0].pgn, '1. d4 d5');
  assert.equal(a.store.library[0].brilliants, undefined);
});

test('games saved earlier get their brilliant moves from their saved analysis, once', async t => {
  const a = libraryApp(t);
  const count = positions().length;
  const analysis = {pgn: PGN, evals: Array.from({length: count}, () => ({cp: 0})), bests: Array.from({length: count}, () => ({bestmove: 'a1a1', score: {cp: 0}, lines: []}))};
  a.store.library = [game('done', 3), game('old', 2, {brilliants: undefined}), game('lost', 1, {brilliants: undefined})];
  a.store['analysis:old'] = analysis;
  a.state.library = structuredClone(a.store.library);
  for (const name of ['loadBook', 'loadCalibration']) a.replace(name, async () => null);
  let classified = 0;
  a.replace('classifyLine', state => { classified++; state.classif = new Array(state.total + 1).fill(null); state.classif[8] = 'brilliant'; });
  await a.call('fillLibraryBrilliants');
  assert.equal(classified, 1, 'only the game with a saved analysis is classified');
  const byId = Object.fromEntries(a.store.library.map(rec => [rec.id, rec]));
  assert.deepEqual(byId.old.brilliants.map(move => move.san), ['Qg5']);
  assert.equal(byId.lost.brilliants, undefined, 'a game without analysis waits for its next review');
  assert.deepEqual(byId.done.brilliants, []);
  await a.call('fillLibraryBrilliants');
  assert.equal(classified, 1, 'a game is not read again in the same visit');
});
