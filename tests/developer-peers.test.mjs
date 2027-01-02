import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gzipSync, gunzipSync} from 'node:zlib';
import calibration from '../data/calibration.json' with {type: 'json'};
import {Chess} from '../lib/chess.js';
import {calibratedReview} from '../lib/calibrated-review.js';
import {estimatePeers, loadPeerModel} from '../lib/developer-peers.js';
import {contextualRating} from '../lib/public-scoring.js';
import {display} from '../research/experiments/E285-engine-performance/performance.mjs';
import {decisions} from '../research/experiments/E311-sf19-peers/model.mjs';
import {soften} from '../research/experiments/E313-narrow-peers/model.mjs';
import {qualities, score} from '../research/experiments/E330-peer-quality/quality.mjs';

const file = new URL('../data/developer/e335.json.gz', import.meta.url);
const bytes = await readFile(file);
const board = new Chess();
board.loadPgn('1. d4 d6 2. e4 e5 3. dxe5 dxe5 4. Qxd8+ Kxd8 5. Nf3 Bd6 6. Bc4 Nf6 7. Nc3 Ke7 8. O-O Nc6 9. Re1 Re8 10. Bg5 Kf8 11. Rad1 Be6 12. Nd5 Bxd5');
const line = board.history({verbose: true}).map(m => {
  const choices = new Chess(m.before).moves({verbose: true});
  return {...m, fen: m.after, legal: choices.length, other: choices.find(x => x.lan !== m.lan)?.lan};
});

function game({perfect = false, lost = false, plies = line.length} = {}) {
  const players = {w: {rating: '1802'}, b: {rating: 850}};
  const positions = [{fen: new Chess().fen()}, ...line.slice(0, plies)];
  const bests = positions.slice(1).map((m, i) => {
    const bestmove = !perfect && i % 3 && m.other ? m.other : m.lan;
    const best = lost ? {mate: -2} : i % 5 === 0 ? {mate: 3} :
      i % 4 === 1 ? {cp: -350, wdl: [0, 50, 950]} : {cp: 25, wdl: [300, 500, 200]};
    const played = bestmove === m.lan ? best : i === 4 ? {mate: -1} : {cp: -80, wdl: [100, 300, 600]};
    return {bestmove, score: best, playedScore: played,
      calibration: {build: 'sf19lite', nodes: 20000, version: calibration.version,
        contextVersion: calibration.context.sf19.candidateVersion},
      ratingEvidence: {bestmove, best, played, candidateVersion: calibration.movesOnly.sf19.candidateVersion}};
  });
  return {positions, bests, players, calibrated: calibratedReview(positions, bests, calibration, players)};
}

async function load(t, payload = bytes) {
  t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url.href, file.href);
    return new Response(payload);
  });
  return loadPeerModel();
}

test('developer Peers loads only the reproducible local distribution', async t => {
  assert.equal(createHash('sha256').update(bytes).digest('hex'),
    '3f45733a61edba88340d63fb85684d585e239411521469c5345bab6eb35d5e20');
  const data = JSON.parse(gunzipSync(bytes));
  assert.deepEqual(Object.keys(data), ['schema','source','version','contextVersion','ratingVersion','slopePerPawn','temperature','bins']);
  const model = await load(t);
  assert.equal(model.peers.length, 30000);
  assert.equal(model.bandwidth, 200);
  assert(data.bins.every(b => b.length === 2 && b[1].every((v,i,a) => !i || v >= a[i-1])));
  assert.equal(model.peers[0].rating, 400);
  assert.equal(model.peers.at(-1).rating, 2497);
});

test('a truncated reference cannot become a smaller comparison pool', async t => {
  const data = JSON.parse(gunzipSync(bytes));
  data.bins.pop();
  await assert.rejects(load(t, gzipSync(JSON.stringify(data))), /Incomplete Peers reference/);
});

test('both colors match archived E311/E330 scores on synthetic SF19 Lite evidence, including a forced reply', async t => {
  const model = await load(t);
  const reference = model.peers.map(({rating, quality}) => ({rating, fresh: quality, rms: quality, worst: quality, blend: quality}));
  const pack = (move, s) => [move, s.cp ?? null, s.mate ?? null, ...(s.wdl ?? [])];
  for (const perfect of [false, true]) {
    const state = game({perfect}), before = JSON.stringify(state);
    const out = estimatePeers(state, model);
    assert.equal(JSON.stringify(state), before);
    const packed = state.bests.map((r, i) => r.bestmove === line[i].lan ? [pack(r.bestmove, r.score)] :
      [pack(r.bestmove, r.score), pack(line[i].lan, r.playedScore)]);
    for (const color of ['w', 'b']) {
      const rating = Number(state.players[color].rating);
      const roots = line.flatMap(({color:c, legal},ply) => c === color && legal > 1 ? [{ply, legal}] : []);
      if (color === 'b') assert(roots.length < line.length / 2);
      const rows = decisions(packed, roots, line.map(m => m.lan), calibration.quality);
      // Other E330 comparison arms use the same synthetic control pool here.
      const control = score(rows, rating, {five: model}, calibration, reference, true);
      const quality = qualities(rows).rms;
      const expected = contextualRating(rating, quality, roots.length, model);
      assert.equal(out[color].quality, quality);
      assert.equal(out[color].percentile, expected.percentile);
      assert.equal(out[color].value, soften(rating, expected.rating));
      assert.equal(display(out[color].value), control.rms);
      assert.equal(out[color].extrapolated, false);
      assert(out[color].nearby > 20);
      if (perfect) assert.equal(quality, 100);
    }
  }
});

test('3200 is visibly extrapolated, and exact ties can genuinely reproduce the account', async t => {
  const model = await load(t), state = game({perfect: true});
  state.players.w.rating = '3200';
  const {w} = estimatePeers(state, model);
  assert(w.value > 3200 && w.extrapolated && w.nearby === 0 && w.effectiveSides >= 20);
  const peers = Array.from({length: 32}, () => ({rating: 3200, quality: 100, weight: 1}));
  assert.equal(estimatePeers(state, {...model, peers}).w.value, 3200);
  assert.deepEqual(estimatePeers(state, {...model, peers: peers.slice(0, 19)}), {});
});

test('unsupported evidence or a missing rating never falls back to the recorded value', async t => {
  const model = await load(t);
  assert.deepEqual(estimatePeers(game({lost: true}), model), {});
  assert.deepEqual(estimatePeers(game({plies: 18}), model), {});
  assert.deepEqual(Object.keys(estimatePeers(game({plies: 20}), model)), ['w']);
  const state = game();
  for (const rating of ['', '?', '0x400', 0, null, NaN, true, '1500?', 5001, 1500.5]) {
    state.players.w.rating = rating;
    assert.deepEqual(Object.keys(estimatePeers(state, model)), ['b']);
  }
  for (const alter of [
    s => { s.bests[0].calibration.build = 'nnue'; },
    s => { s.bests[4].calibration.nodes = 19999; },
    s => { s.bests[0].calibration.contextVersion = null; },
    s => { s.positions[0].fen = s.positions[1].fen; },
  ]) {
    const s = game(); alter(s);
    assert.deepEqual(estimatePeers(s, model), {});
  }
  for (const alter of [
    s => { s.bests[0].ratingEvidence = null; },
    s => { s.bests[2].ratingEvidence.candidateVersion = 'stale'; },
    s => { s.bests[2].ratingEvidence.best = {cp: 15}; },
    s => { s.bests[2].score.wdl = [999, 0, 0]; },
    s => { s.calibrated.w.ratingMoves[1].bestExpected = 0; },
    s => { s.calibrated.w.moves[1].quality = -1; },
    s => { s.calibrated.w.ratingMoves.reverse(); },
    s => { s.calibrated.w.complete = false; },
  ]) {
    const s = game(); alter(s);
    assert.deepEqual(Object.keys(estimatePeers(s, model)), ['b']);
  }
});
