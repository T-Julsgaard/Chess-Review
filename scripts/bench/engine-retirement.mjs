// Run from the repository root. See docs/benchmarks/2026-12-30-engine-retirement.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {cpus, freemem} from 'node:os';
import {deflateRawSync} from 'node:zlib';
import {permission} from '../../research/experiments/E284-high-ratings/source.mjs';
import {Engine, engineConfig} from '../../tools/calibration/engine.mjs';
import {hash, hashFile, json} from '../../tools/calibration/io.mjs';
import {Chess} from '../../lib/chess.js';
import {analyseCalibratedPosition, fixedRatingEvidence} from '../../lib/calibrated-search.js';
import {calibratedReview, ratingSearchPlan, scoringEvidenceComplete, ratingEvidenceComplete} from '../../lib/calibrated-review.js';
import {expectedPoints} from '../../lib/public-scoring.js';
import {app, loadGame} from '../../tests/helpers/app.mjs';

const pilot = process.argv.includes('--pilot');
const out = 'scratch/engine-check-' + Date.now();
await mkdir(out);
const save = (name, obj) => writeFile(out + '/' + name + '.json', JSON.stringify(obj, null, 2), {flag: 'wx'});
const {data} = await permission('inspect', false);
const panel = await data.readJson('tools/calibration/public/dataset.json.gz');
const games = ['oneIHkm8', 'aQ903hcx', 'nhuWmN0z'].map(id => {
  const game = panel.find(g => g.split === 'train' && g.id === id);
  assert(game);
  return game;
});
assert.equal(games.reduce((n, g) => n + g.moves.length, 0), 251);
if (pilot) games.splice(1);
const calibration = await json('data/calibration.json');
const book = (await json('data/book.json')).epd;
const files = {nnue: 'engine/stockfish-nnue.js', sf19lite: 'engine/stockfish-19-lite-single.js',
  full18: 'scratch/stockfish-reference/package/src/stockfish-18-single.js',
  full19: 'scratch/stockfish-reference/package/bin/stockfish-19-single.js'};
const pairs = file => [file, file.replace(/\.js$/, '.wasm')];
const inputs = ['scripts/bench/engine-retirement.mjs', 'analysis.js', 'lib/chess.js', 'data/book.json',
  'data/calibration.json', 'lib/public-scoring.js', 'lib/calibrated-review.js', 'lib/calibrated-search.js',
  'tests/helpers/app.mjs', 'tools/calibration/engine.mjs', 'tools/calibration/engine-host.cjs', ...Object.values(files).flatMap(pairs)];
const hashes = {};
for (const file of inputs) hashes[file] = await hashFile(file);
assert.deepEqual([...pairs(files.full18), ...pairs(files.full19)].map(file => hashes[file]), [
  '0c745dded6825d54a925095aa2698b38d95895b02e4c3560e9dc4e2af36163af',
  'f611ac05ddb248fe975a4f180ac9fec7f7fb650f8f17f5fe4230fcc0fe6419c7',
  '72772f8bdd7353e4e24245d946bb831f56bcccf02fa16a779c1b92a6c00e5cc2',
  '8725c26572762617fd96b2ea83ff130e6640b85815890d682bf8c49db0820721'
]);
const fixed = {kind: 'nodes', value: 20000}, reference = {kind: 'nodes', value: pilot ? 2000 : 200000};
const configs = {nnue: await engineConfig(files.nnue, {kind: 'depth', value: 16}),
  sf19lite: await engineConfig(files.sf19lite, fixed)};
const options = configs.nnue.options;
for (const key of ['full18', 'full19']) configs[key] = {majorVersion: Number(key.slice(-2)), options, budget: reference};
configs.nnue = {...configs.nnue, options: {...options, Hash: 16}};
configs.extra = {...configs.nnue, options, budget: fixed};
files.extra = files.nnue;
const bytes = {};
for (const key of ['nnue', 'sf19lite']) {
  const assets = await Promise.all(pairs(files[key]).map(file => readFile(file)));
  bytes[key] = {raw: assets.reduce((n, b) => n + b.length, 0), deflate: assets.reduce((n, b) => n + deflateRawSync(b).length, 0)};
}
const workers = pilot ? 2 : Math.max(1, Math.min(10, Math.floor(freemem() / 750000000), cpus().length - 1));
const cpu = cpus()[0].model;
await save('manifest', {pilot, started: new Date(), cpu, workers, node: process.version, hashes, configs, bytes,
  revision: execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(), receipt: data.receipt,
  games: games.map(g => ({id: g.id, moves: hash(JSON.stringify(g.moves))}))});
console.log(out, {workers, pilot});
async function withEngine(key, run) {
  const start = performance.now(), engine = new Engine(files[key]);
  try {
    await engine.init(configs[key]);
    return await run(engine, performance.now() - start);
  } finally { engine.close(); }
}

function prepare(game) {
  const chess = new Chess(), positions = [{fen: chess.fen()}], history = [];
  const roots = (pilot ? game.moves.slice(0, 3) : game.moves).map(played => {
    const legal = chess.moves({verbose: true}).map(m => m.lan);
    const root = {played, history: {initialFen: positions[0].fen, moves: history.slice()}, fen: chess.fen(), legal};
    const move = chess.move({from: played.slice(0, 2), to: played.slice(2, 4), promotion: played[4]});
    positions.push({...move, fen: chess.fen()});
    history.push(played);
    return root;
  });
  const players = Object.fromEntries(game.players.map(p => [p.color, p]));
  return {positions, players, roots, pgn: chess.pgn()};
}

async function timed(game, key) {
  return withEngine(key, async (engine, startup) => {
    // Bridge the production scoring protocol to the pinned CLI. Options are constant per pass.
    let searches = 0, recoveries = 0;
    const adapter = {identity: engine.identity, buildKey: key,
      setOptions(opts) { for (const [k,v] of Object.entries(opts)) assert.equal(configs[key].options[k], v); },
      async analyse(fen, depth, lines, history, progress, opts) {
        assert.equal(lines, 1);
        assert.deepEqual(opts.budget, configs[key].budget);
        const row = await engine.search(history.moves, opts.searchMove, opts.budget);
        searches++;
        if (row.exactRecovery) recoveries++;
        return {...row, lines: [{score: row.score, depth: row.depth, bound: 'exact', multipv: 1, pv: row.pv}]};
      }};
    const settings = {enginePath: key, engineDepth: 16, engineSkill: 20, engineHash: 16};
    const start = performance.now();
    for (const root of game.roots) {
      const args = {...root, settings, calibration};
      root[key] = key === 'extra' ? await fixedRatingEvidence(adapter, args) : await analyseCalibratedPosition(adapter, args);
      assert(root.legal.includes(root[key].bestmove));
    }
    const result = {key, startup, ms: performance.now() - start, searches, recoveries};
    console.log(key, game.roots.length, Math.round(result.ms), 'ms');
    return result;
  });
}
function score(game, key) {
  const {positions, players, roots} = game;
  const bests = roots.map(root => root[key]);
  assert(scoringEvidenceComplete(bests, roots.length, calibration));
  const results = {};
  for (const mode of ['context', 'moves']) {
    const plan = ratingSearchPlan(positions, players, mode, calibration, key);
    const evidence = bests.map((b, i) => key === 'nnue' && plan[positions[i + 1].color] ? {...b, ratingEvidence: roots[i].extra} : b);
    assert(ratingEvidenceComplete(positions, evidence, players, mode, calibration));
    const review = calibratedReview(positions, evidence, calibration, players, mode);
    results[mode] = ['w','b'].map(c => {
      const {accuracy, rating, ratingMethod} = review[c];
      if (!pilot) assert([accuracy, rating].every(Number.isFinite));
      return {accuracy, rating, ratingMethod, extra: key === 'nnue' && plan[c]};
    });
  }
  const cleanups = [], a = app({after: f => cleanups.push(f)});
  try {
    a.context.__book = book;
    a.run('BOOK = __book; CALIB = __publicCalibration');
    const s = loadGame(a, game.pgn);
    assert.deepEqual(Array.from(s.positions, p => p.fen), positions.map(p => p.fen));
    s.settings.enginePath = key;
    s.players = players;
    s.bests = [...bests, null];
    s.evals = [...bests.map((b, i) => a.call('whiteRel', b.score, positions[i].fen)), null];
    a.call('classifyLine', s);
    results.categories = Array.from(s.classif.slice(1));
    results.brilliantChecks = s.brilliantChecks.length;
    assert(results.categories.every(Boolean));
  } finally { for (const f of cleanups) f(); }
  return results;
}

const keys = ['nnue', 'sf19lite'], refs = ['full18', 'full19'];
const runs = [];
for (const [index, input] of games.entries()) {
  const game = prepare(input), times = [];
  for (const key of [...(index % 2 ? keys.slice().reverse() : keys), 'extra']) times.push(await timed(game, key));
  await save('timing-' + index, {times, roots: game.roots});
  const scores = Object.fromEntries(keys.map(key => [key, score(game, key)]));
  await save('scores-' + index, scores);
  runs.push({times, scores, roots: game.roots});
}

const all = runs.flatMap(g => g.roots);
const point = s => expectedPoints(s, calibration.quality.outcome);
async function judge(engine, root) {
  const search = async move => {
    const r = await engine.search(root.history.moves, move, reference);
    assert(root.legal.includes(r.bestmove));
    return {move: r.bestmove, score: r.score, depth: r.depth, nodes: r.nodes, recovered: !!r.exactRecovery};
  };
  const top = await search(null);
  const scores = {[top.move]: top};
  for (const m of [root.played, ...keys.map(k => root[k].bestmove)]) scores[m] ??= await search(m);
  const loss = m => Math.max(0, point(top.score) - point(scores[m].score));
  return {top: top.move, scores, playedLoss: loss(root.played),
    regret: Object.fromEntries(keys.map(k => [k, loss(root[k].bestmove)]))};
}
for (const key of refs) {
  let index = 0, completed = 0;
  await Promise.all(Array.from({length: workers}, () => withEngine(key, async engine => {
    while (index < all.length) {
      const i = index++;
      all[i][key] = await judge(engine, all[i]);
      await save(key + '-' + i, all[i][key]);
      if (++completed % 50 === 0) console.log(key, completed, '/', all.length);
    }
  })));
}
const count = f => all.filter(f).length;
const summarize = values => ({mean: values.reduce((a,b) => a+b, 0) / values.length, max: Math.max(...values)});
const severe = c => ['mistake','blunder','miss'].includes(c);
const categories = keys.map(k => runs.flatMap(g => g.scores[k].categories));
const shifts = {};
for (const field of ['accuracy','context','moves']) {
  const values = keys.map(k => runs.flatMap(g => g.scores[k][field === 'accuracy' ? 'context' : field]
    .map(r => field === 'accuracy' ? r.accuracy : r.rating)));
  shifts[field] = values[0].map((x,i) => [x, values[1][i]].every(Number.isFinite) ? values[1][i] - x : null);
}
const output = {pilot, cpu, workers, bytes, timings: runs.map(g => g.times), shifts,
  methods: runs.map(g => keys.map(k => g.scores[k].context.map(r => [r.ratingMethod, r.extra]))),
  roots: all.length, recommendationsChanged: count(r => r.nnue.bestmove !== r.sf19lite.bestmove),
  mateSignChanged: count(r => Math.sign(r.nnue.score.mate || 0) !== Math.sign(r.sf19lite.score.mate || 0)),
  categoriesChanged: count((r,i) => categories[0][i] !== categories[1][i]),
  seriousChanged: count((r,i) => severe(categories[0][i]) !== severe(categories[1][i])),
  referenceDisagreement: count(r => r.full18.top !== r.full19.top), referenceChecks: {}};
for (const [j,key] of keys.entries()) {
  const loss = r => Math.max(0, point(r[key].score) - point(r[key].playedScore));
  const result = output[key] = {serious: categories[j].filter(severe).length,
    brilliantChecks: runs.reduce((n,g) => n + g.scores[key].brilliantChecks, 0),
    bothRegret: count(r => refs.every(k => r[k].regret[key] >= 0.1)),
    bothMiss: count(r => refs.every(k => r[k].playedLoss >= 0.2) && loss(r) < 0.2),
    bothExtra: count(r => refs.every(k => r[k].playedLoss < 0.2) && loss(r) >= 0.2)};
  for (const k of refs) {
    result[k] = {match: count(r => r[key].bestmove === r[k].top),
      regret: summarize(all.map(r => r[k].regret[key])), large: count(r => r[k].regret[key] >= 0.1),
      lossError: summarize(all.map(r => Math.abs(loss(r) - r[k].playedLoss))),
      miss: count(r => r[k].playedLoss >= 0.2 && loss(r) < 0.2),
      extra: count(r => r[k].playedLoss < 0.2 && loss(r) >= 0.2)};
  }
}
for (const k of refs) {
  const searches = all.flatMap(r => Object.values(r[k].scores));
  output.referenceChecks[k] = {searches: searches.length, recovered: searches.filter(x => x.recovered).length,
    depth: summarize(searches.map(x => x.depth)), largePlayedLoss: count(r => r[k].playedLoss >= 0.2)};
}
for (const file of inputs) assert.equal(await hashFile(file), hashes[file], file);
await save('summary', output);
console.log(JSON.stringify(output));
