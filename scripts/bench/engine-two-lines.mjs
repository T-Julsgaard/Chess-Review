// Run from the repository root. See docs/benchmarks/2027-01-02-two-lines.
import {sum,median,elapsed,policy,greatCounts,agreements,comparePanels} from './two-line-metrics.mjs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createInterface} from 'node:readline';
import {cpus} from 'node:os';
import {existsSync, readFileSync, mkdirSync, writeFileSync, renameSync} from 'node:fs';
import {permission} from '../../research/experiments/E284-high-ratings/source.mjs';
import {Engine as Host, engineConfig} from '../../tools/calibration/engine.mjs';
import {hash} from '../../tools/calibration/io.mjs';
import {app, loadGame} from '../../tests/helpers/app.mjs';
import {Chess} from '../../lib/chess.js';
import {Engine} from '../../engine/uci.js';
import {analyseCalibratedPosition} from '../../lib/calibrated-search.js';

const pilot = process.argv.includes('--pilot'), replay = process.argv.includes('--replay');
const depths = process.argv.includes('--depths');
assert(!(depths && pilot));
const workers = pilot || depths ? 4 : 10;
const nodeTests = [16,20000,40000,80000], builds = depths ? [16,12,14] : nodeTests;
const file = 'engine/stockfish-19-lite-single.js';
const config = await engineConfig(file, {kind:'nodes', value:20000});
assert.equal(config.majorVersion, 19);
const {data} = await permission('analyze', false);
const panel = await data.readJson('tools/calibration/public/dataset.json.gz');
const strata = Array.from({length:5}, (_,band) => panel.filter(g => g.split === 'train' && g.band === band)
  .sort((a,b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
const games = Array.from({length:20}, (_,i) => strata.map(group => group[i])).flat();
assert.equal(new Set(games.map(g => g.id)).size, 100);
const dir = 'scratch/two-line-budgets' + (pilot ? '-pilot' : '');
const read = path => JSON.parse(readFileSync(path, 'utf8'));
function store(path, value) {
  writeFileSync(path+'.tmp', JSON.stringify(value));
  renameSync(path+'.tmp', path);
}
const dependencies = ['analysis.js','engine/uci.js','engine/progress.js','lib/chess.js','lib/game-statistics.js',
  'lib/public-scoring.js','lib/calibrated-search.js','lib/calibrated-review.js','tests/helpers/app.mjs',
  'data/calibration.json','data/book.json','tools/calibration/engine.mjs','tools/calibration/engine-host.cjs',file,file.replace('.js','.wasm')];
const inputs = Object.fromEntries(dependencies.map(f => [f,hash(readFileSync(f))]));
const fingerprint = hash(JSON.stringify([inputs, data.receipt, games.map(g => g.id), pilot ? 4 : 10, nodeTests, 15, pilot]));
mkdirSync(dir, {recursive:true});
const manifest = dir+'/manifest.json';
if (depths || replay) assert(existsSync(manifest), 'Run the node collection first');
if (existsSync(manifest)) assert.equal(read(manifest).fingerprint, fingerprint);
else store(manifest, {fingerprint,inputs,receipt:data.receipt,workers,config,builds,secondHash:16,
  node:process.version,cpu:cpus()[0].model,started:new Date(),revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
  collector:hash(readFileSync(import.meta.filename))});

// The shipped UCI parser receives the actual final lines. No provisional snapshot.
class Transport {
  constructor(url) {
    assert.equal(url.split('#')[0], file);
    const host = this.host = new Host(file);
    createInterface({input:host.child.stdout}).on('line', data => {
      host.lines.length = 0;
      this.onmessage?.({data});
    });
    host.child.once('exit', () => { if (!this.closed) this.onerror?.({message:'unexpected exit'}); });
  }
  postMessage(command) { this.host.send(command); }
  terminate() { this.closed = true; this.host.close(); }
}

const cleanup = [], a = app({after:f => cleanup.push(f)});
a.context.__book = read('data/book.json').epd;
a.run('BOOK=__book; CALIB=__publicCalibration');
const calibration = a.context.__publicCalibration;
const only = a.run('onlyGoodReply'), gates = [];
a.replace('onlyGoodReply', (i,s) => { gates.push(i-1); return only(i,s); });
function setup(game) {
  const board = new Chess();
  for (const move of game.moves) board.move({from:move.slice(0,2),to:move.slice(2,4),promotion:move[4]});
  const s = loadGame(a, board.pgn());
  s.activeEngineBuild = 'sf19lite';
  s.players = Object.fromEntries(game.players.map(p => [p.color,p]));
  Object.assign(s.settings,{enginePath:'sf19lite', engineDepth:16, engineSkill:20, classifyLines:2, engineLines:2});
  assert.equal(s.total, game.moves.length);
  return s.positions.map(({fen},i) => {
    const history = a.call('searchHistory',s.positions,i);
    assert.deepEqual([...history.moves],game.moves.slice(0,i));
    return {fen, history, played:game.moves[i] || null, terminal:a.call('terminalScore',fen,i)};
  });
}
function classify(primary, alternatives = []) {
  const s = a.state;
  s.bests = structuredClone(primary);
  s.evals = primary.map((r,i) => a.call('whiteRel',r.score,s.positions[i].fen));
  s._sacCache = []; s._forcedCache = [];
  for (const [i,r] of alternatives) s.bests[i].annotationSearch = {key:a.call('panelContextKey',i),count:2,result:r};
  gates.length = 0;
  a.call('classifyLine',s);
  const classes = Array.from(s.classif.slice(1));
  assert(classes.every(Boolean));
  return {classes, gates:gates.slice()};
}

const pool = [];
async function batch(indices, search) {
  let next = 0;
  const rows = new Array(indices.length);
  await Promise.all(pool.map(async engine => {
    while (next < indices.length) {
      const k = next++;
      rows[k] = await search(engine,indices[k]);
    }
  }));
  return rows;
}
async function collect(game, number) {
  const path = dir+'/'+number+'.json';
  if (existsSync(path)) {
    const row = read(path);
    assert.equal(row.id, game.id);
    assert.equal(row.fingerprint, fingerprint);
    return row;
  }
  assert(!replay, 'Missing game '+number);
  const started = performance.now(), inputs = setup(game);
  const scored = await batch(inputs.map((_,i)=>i), async (engine,i) => {
    const input = inputs[i], start = performance.now();
    const result = input.terminal ? {score:input.terminal,bestmove:null,lines:[]} :
      await analyseCalibratedPosition(engine,{...input,settings:a.call('scoringSettingsSnapshot'),calibration});
    return {result,ms:performance.now()-start};
  });
  const primary = scored.map(x=>x.result);
  const {gates} = classify(primary);
  const full = number < 15;
  const indices = inputs.map((_,i)=>i).filter(i=>!inputs[i].terminal && (full || gates.includes(i)));
  if (pilot) indices.splice(10);
  await Promise.all(pool.map(e => e.setOptions({Hash:16,'Skill Level':20,UCI_ShowWDL:false})));
  const rows = await batch(indices,async (e,i) => {
    const {fen,history} = inputs[i], results = {};
    for (let j=0;j<builds.length;j++) {
      const n = builds[(i+number+j)%builds.length];
      const budget = n===16 ? {kind:'depth',value:16} : {kind:'nodes',value:n};
      const start = performance.now();
      const result = await e.analyse(fen,16,2,history,null,{cold:true,budget});
      results[n] = {result,ms:performance.now()-start};
    }
    return {i,results};
  });
  const record = {fingerprint,id:game.id,full,scored,gates,rows,seconds:(performance.now()-started)/1000};
  store(path,record);
  console.log(number+1,'games',game.moves.length,'plies',gates.length,'gated',indices.length,'searched',Math.round(record.seconds*10)/10,'s');
  return record;
}

// Follow-up: measure a complete parallel sweep per depth. Do not mix
// timings from these four-worker blocks with the ten-worker observation set.
async function fixedDepth(record, number) {
  const path = dir+'/depth-'+number+'.json';
  const base = hash(readFileSync(dir+'/'+number+'.json'));
  if (!existsSync(path)) {
    assert(!replay, 'Missing depth control '+number);
    const inputs = setup(games[number]), times = {}, byDepth = {};
    for (let j=0;j<builds.length;j++) {
      const n = builds[(number+j)%builds.length];
      const start = performance.now();
      byDepth[n] = await batch(record.rows.map(row=>row.i), async (engine,i) => {
        const {fen,history} = inputs[i], t = performance.now();
        const result = await engine.analyse(fen,n,2,history,null,{cold:true});
        return {result,ms:performance.now()-t};
      });
      times[n] = performance.now()-start;
    }
    const rows = record.rows.map(({i},k)=>({i,results:Object.fromEntries(builds.map(n=>[n,byDepth[n][k]]))}));
    store(path,{base,times,rows,workers,startedAt:runStarted,collector:hash(readFileSync(import.meta.filename))});
    console.log(number+1,'depth checks',rows.length,'roots',Math.round(sum(Object.values(times)))/1000,'s');
  }
  const check = read(path);
  assert.equal(check.base,base);
  assert.equal(check.workers,workers);
  assert.deepEqual(check.rows.map(row=>row.i),record.rows.map(row=>row.i));
  const differences = check.rows.filter((r,i)=>JSON.stringify(r.results[16].result)!==JSON.stringify(record.rows[i].results[16].result)).length;
  return {...record,rows:check.rows,times:check.times,differences};
}

const records = [], runStarted = new Date();
try {
  if (!replay) {
    globalThis.Worker = Transport;
    for (let i=0;i<workers;i++) {
      const e = new Engine(file);
      e.buildKey = 'sf19lite';
      pool.push(e);
    }
    await Promise.all(pool.map(e => e.setOptions({'Skill Level':20,Hash:16})));
    for (const e of pool) assert.match(e.identity,/^Stockfish 19\b/);
  }
  if (depths) await Promise.all(pool.map(e => e.setOptions({'Skill Level':20,Hash:16,UCI_ShowWDL:false})));
  for (const [i,game] of games.slice(0,pilot?1:100).entries()) {
    if (depths) assert(existsSync(dir+'/'+i+'.json'));
    const record = await collect(game,i);
    records.push(depths ? await fixedDepth(record,i) : record);
  }
} finally {
  for (const e of pool) e.terminate();
  if (!replay) delete globalThis.Worker;
}
if (!pilot) {
  const summary = summarize();
  const path = dir+(depths?'/depth-summary.json':'/summary.json');
  store(path,summary);
  console.log('Saved',path);
}
for (const close of cleanup) close();


function summarize() {
  const choices = depths ? builds.slice(1) : [...builds.slice(1),'ladder'];
  const policies = choices.flatMap(n => (n==='ladder'?[true]:[false,true]).map(protect => ({n,protect,
    all:[],raw:[],full:[],samples:[],games:[],primary:[],ref:[],strict:[],ms:[],plain:[],depths:[]})));
  let gatesTotal=0, plies=0, fullPlies=0, searched=0, playedRoots=0;
  const evidence = [];
  for (const [k,record] of records.entries()) {
    const {full,scored,gates,rows}=record, game=games[k];
    evidence.push(hash(readFileSync(dir+'/'+(depths?'depth-':'')+k+'.json')));
    setup(game);
    const s = a.state, primary = scored.map(x=>x.result);
    assert.deepEqual(classify(primary).gates,gates);
    const isValid = a.run('validCandidateLines');
    for (const {i,results} of rows) {
      for (const n of builds) {
        const sample = results[n];
        sample.strict = !!isValid(i,2,sample.result);
        if (n===16) assert(sample.strict,'Depth 16 did not complete');
        // Change just the acceptance floor in the sandbox. Even at the lower
        // floor the two final moves must be exact, legal and at the same depth.
        s.reviewDepth = depths ? n : 4;
        sample.valid = !!isValid(i,2,sample.result);
        s.reviewDepth = null;
      }
    }
    const base = classify(primary,rows.map(r=>[r.i,r.results[16].result]));
    assert.deepEqual(base.gates,gates);
    assert(gates.every(i=>rows.some(row=>row.i===i)));
    gatesTotal += gates.length;
    searched += rows.length;
    plies += game.moves.length;
    if (full) {
      fullPlies += game.moves.length;
      playedRoots += rows.filter(r=>r.i<s.total).length;
    }
    // Identical sets of alternatives give the same deterministic labels.
    const cache = new Map();
    const evaluate = pairs => {
      const key = JSON.stringify(pairs);
      if (!cache.has(key)) cache.set(key,classify(primary,pairs));
      return cache.get(key);
    };
    for (const p of policies) {
      const {n,protect}=p;
      const chosen = rows.map(r=>policy(r,n,gates.includes(r.i),protect));
      const variant = evaluate(rows.map((r,j)=>[r.i,chosen[j].result]));
      assert.deepEqual(variant.gates,gates);
      const scores = greatCounts(base.classes,variant.classes);
      assert.equal(variant.classes.length,game.moves.length);
      assert.equal(scores.changed,scores.lost+scores.added);
      if (protect) assert.equal(scores.changed,0);
      p.all.push(scores);
      if (n!=='ladder') p.raw.push(greatCounts(base.classes, evaluate(rows.filter(r=>r.results[n].valid)
        .map(r=>[r.i,r.results[n].result])).classes));
      if (!full) continue;
      p.full.push(scores);
      const time = chosen.map(x=>x.ms), reference = rows.map(r=>r.results[16].ms);
      const scoring = scored.map(x=>x.ms);
      p.primary.push(sum(scoring));
      p.ref.push(sum(reference));
      p.ms.push(sum(time));
      if (n!=='ladder') p.plain.push(sum(rows.map(r=>r.results[n].ms)));
      if (n!=='ladder') p.strict.push(sum(rows.map(r=>r.results[n].ms+(r.results[n].strict?0:r.results[16].ms))));
      p.games.push({workerSaving:1-sum(time)/sum(reference),
        simulated:1-(elapsed(scoring)+elapsed(time))/(elapsed(scoring)+elapsed(reference))});
      for (const [j,{i,results}] of rows.entries()) {
        const compared = comparePanels(results[16].result,chosen[j].result,r=>
          i<s.total && !!a.context.criticalReply(s.positions[i],s.positions[i+1].color,r,
            a.context.SF19_OUTCOME,calibration.clsWp.inacc)?.critical);
        const {valid,strict,result}=n==='ladder' ? chosen[j] : results[n];
        const mixed = result.lines.length>1 && result.lines[0].depth!==result.lines[1].depth;
        const gated = gates.includes(i);
        const retry = chosen[j].retry;
        p.samples.push({...compared,valid,strict,mixed,retry,gated});
        if (!retry && !chosen[j].direct) p.depths.push(result.lines[0].depth);
      }
    }
  }
  const first=policies[0];
  return {games:records.length,plies,gates:gatesTotal,searched,fullGames:first.full.length,fullPlies,playedRoots,
    fullRoots:first.samples.length,referenceMs:sum(first.ref),scoreMs:sum(first.primary),
    fingerprint,...(depths ? {repeatDifferences:sum(records.map(r=>r.differences)),
      fullWallMs:Object.fromEntries(builds.map(n=>[n,sum(records.filter(r=>r.full).map(r=>r.times[n]))])),
      wallSaving:Object.fromEntries(builds.slice(1).map(n=>[n,records.filter(r=>r.full).map(r=>1-r.times[n]/r.times[16])]))}
      : {seconds:sum(records.map(r=>r.seconds))}), evidence:hash(JSON.stringify(evidence)),
    policies:policies.map(p=>{
      const count = key=>p.samples.filter(s=>s[key]).length;
      return {...(depths?{depth:p.n}:{nodes:p.n}),protect:p.protect,all:agreements(p.all),full:agreements(p.full),
        ...(p.n==='ladder' ? {} : {withoutRetry:agreements(p.raw),valid:count('valid'),strict:count('strict'),
          mixed:count('mixed'),rawSaving:1-sum(p.plain)/sum(p.ref),strictSaving:1-sum(p.strict)/sum(p.ref)}),
        retries:count('retry'),gated:count('gated'),depthMedian:median(p.depths),
        paired:p.samples.filter(s=>s.second!==null).length,first:count('first'),second:count('second'),pair:count('pair'),
        criticalLost:count('criticalLost'),criticalAdded:count('criticalAdded'),
        secondSaving:1-sum(p.ms)/sum(p.ref),totalSaving:1-(sum(p.primary)+sum(p.ms))/(sum(p.primary)+sum(p.ref)),
        medianSaving:median(p.games.map(g=>g.workerSaving)),medianFourWorkerSaving:median(p.games.map(g=>g.simulated)),
        faster:p.games.filter(g=>g.workerSaving>0).length};
    })};
}
