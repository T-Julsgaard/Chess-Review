// Migration diagnostic only. Run standalone, no browser profile or external game inputs.
import assert from 'node:assert/strict';
import {mock} from 'node:test';
import {setImmediate as flush} from 'node:timers/promises';
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';
import {readFile} from 'node:fs/promises';
import {Engine} from '../../engine/uci.js';
import {Chess} from '../../lib/chess.js';
import {engineConfig} from '../../tools/calibration/engine.mjs';
import {analyseCalibratedPosition} from '../../lib/calibrated-search.js';

const file = fileURLToPath(new URL('../../engine/stockfish-19-lite-single.js', import.meta.url));
const host = fileURLToPath(new URL('../../tools/calibration/engine-host.cjs', import.meta.url));
const start = new Chess().fen(), history = {initialFen:start, moves:[]};
const invalid = 'SYNTHETIC_INVALID_BOARD';
const critical = 'info string CRITICAL ERROR: Command `position fen ' + invalid + '` failed. Invalid FEN.';
const nodeBudget = {kind:'nodes', value:20000};
const gaps = [];
function check(name, passed) {
  console.log((passed ? 'OK  ' : 'GAP ') + name);
  if (!passed) gaps.push(name);
}

// Observe settlement without waiting on a job that may never complete. Attach a
// rejection handler immediately. Never log the exception text or position data.
function observe(promise) {
  const result = {state:'pending'};
  promise.then(value => Object.assign(result, {state:'resolved', value}),
    error => Object.assign(result, {state:'rejected', error}));
  return result;
}
const failed = r => r.state === 'rejected';
const redacted = r => failed(r) && !String(r.error?.message).includes(invalid);
const exact = {requireExact:true, cold:true, budget:nodeBudget};
const search = engine => engine.analyse(start, 16, 1, history, null, exact);

class SimulatedWorker {
  commands = [];
  postMessage(text) { this.commands.push(text); }
  terminate() { this.terminated = true; }
  line(data) { this.onmessage({data}); }
  complete() {
    this.line('info depth 10 score cp 20 wdl 320 400 280 pv e2e4');
    this.line('bestmove e2e4');
  }
}
async function simulation(fn, ready = true) {
  const engine = new Engine(file);
  const w = engine.worker;
  try {
    assert.equal(w.commands[0], 'uci');
    if (ready) {
      w.line('id name Stockfish 19 WASM');
      w.line('uciok');
      w.line('readyok');
      await engine.setOptions({Hash:32});
    }
    await fn(engine, w, ms => mock.timers.tick(ms));
  } finally {
    engine.terminate();
    await flush();
    assert(w.terminated && engine.dead && !engine.current && !engine.queue.length);
  }
}

async function simulatedChecks() {
  globalThis.Worker = SimulatedWorker;
  mock.timers.enable({apis:['Date','setTimeout'], now:1});
  await simulation(async (e,w,tick) => {
    const ready = observe(e.setOptions());
    tick(60000);
    await flush();
    check('silent startup rejected within 60 s', failed(ready) && w.terminated);
  }, false);

  await simulation(async (e,w,tick) => {
    const first = observe(search(e)), next = observe(search(e));
    await flush();
    w.line('readyok');
    assert(w.commands.includes('go nodes 20000'));
    tick(120000);
    await flush();
    check('silent search rejected active and queued jobs within 120 s', failed(first) && failed(next) && w.terminated);
  });

  // Finite work must have a wall-clock bound even if a worker repeats an old
  // line. Do not equate this stress horizon to a proposed production timeout.
  for (const budget of [nodeBudget, {kind:'depth',value:16}]) {
    await simulation(async (e,w,tick) => {
      const current = observe(e.analyse(start,16,1,history,null,{...exact,budget}));
      const queued = observe(search(e));
      await flush();
      w.line('readyok');
      assert(w.commands.includes('go ' + budget.kind + ' ' + budget.value));
      for (let i=0; i<30 && !e.dead; ++i) {
        tick(60000);
        w.line('info depth 5 score cp 5 nodes 5000 pv e2e4');
        await flush();
      }
      check(budget.kind + ' job bound under repeated output for 30 min', failed(current) && failed(queued) && w.terminated);
      if (!e.dead) {
        tick(120000);
        await flush();
        check(budget.kind + ' job rejected after output ceased', failed(current) && failed(queued) && w.terminated);
      }
    });
  }

  await simulation(async (e,w) => {
    const current = observe(e.analyse(start,16)), queued = observe(e.analyse(start,16));
    await flush();
    e.cancelPending();
    e.stop();
    await flush();
    check('stop sent and queued job discarded', w.commands.at(-1)==='stop' && failed(queued) && current.state==='pending');
    w.complete();
    await flush();
    const next = observe(search(e));
    await flush();
    w.line('readyok');
    w.complete();
    await flush();
    check('responsive live stop followed by exact search', current.value?.bestmove==='e2e4' && next.value?.bestmove==='e2e4');
  });

  await simulation(async (e,w,tick) => {
    const current = observe(e.analyse(start,16));
    await flush();
    e.stop();
    for (let i=0; i<6 && !e.dead; ++i) {
      tick(60000);
      w.line('info string worker busy');
      await flush();
    }
    check('ignored stop bounded despite six minutes of chatter', failed(current) && w.terminated);
    e.terminate();
    await flush();
    check('explicit termination settles live job', failed(current) && w.terminated);
  });

  await simulation(async (e,w) => {
    const current = observe(search(e)), queued = observe(search(e));
    await flush();
    w.line('readyok');
    w.onerror({message:critical});
    await flush();
    check('crash terminated worker and rejected both jobs', failed(current) && failed(queued) && w.terminated);
    check('worker error omitted synthetic position marker', redacted(current) && redacted(queued));
    w.complete();
    assert(failed(current) && failed(queued));
  });

  await simulation(async (e,w) => {
    const job = observe(search(e));
    await flush();
    w.line('readyok');
    w.complete();
    await flush();
    check('fresh worker retry after crash', job.value?.bestmove === 'e2e4');
  });

  await simulation(async (e,w) => {
    const bad = observe(e.analyse(invalid,16,1,history));
    await flush();
    check('invalid position with history rejected locally', failed(bad) && !w.commands.some(s=>s.includes(invalid)));
    const bare = observe(e.analyse(invalid,16));
    await flush();
    check('invalid position without history rejected locally', failed(bare) && !w.commands.some(s=>s.includes(invalid)));
  });

  await simulation(async (e,w) => {
    const current = observe(search(e)), queued = observe(search(e));
    await flush();
    w.line('readyok');
    w.line(critical);
    await flush();
    check('critical UCI diagnostic rejected both jobs immediately with redaction',
      redacted(current) && redacted(queued) && w.terminated);
    // Fault injection, not a claim that the real engine sends a late result.
    w.complete();
    await flush();
    check('late bestmove after critical diagnostic could not commit a score', current.state !== 'resolved');
  });

  await simulation(async (e,w) => {
    const ready = observe(e.setOptions());
    w.line(critical);
    await flush();
    check('critical diagnostic during startup rejected cleanly', redacted(ready) && w.terminated);
  }, false);
}

// Bridge the pinned upstream CLI to the actual wrapper. No network, no browser
// and no additional worker pool. Do not copy native error messages to stdout.
class CliWorker {
  constructor() {
    this.child = spawn(process.execPath,[host,file],{windowsHide:true,stdio:['pipe','pipe','ignore']});
    const fail = () => { if (!this.closed) this.onerror?.({message:'CLI transport closed'}); };
    this.child.stdin.on('error',fail);
    this.child.on('error',fail);
    this.exit = new Promise(resolve => this.child.once('close',()=>{resolve(); fail();}));
    createInterface({input:this.child.stdout}).on('line',data=>{
      if (data.startsWith('info string CRITICAL ERROR:')) this.criticalSeen = true;
      if (data.includes(invalid)) this.markerEchoed = true;
      this.onmessage?.({data});
    });
  }
  postMessage(command) {
    if (command.includes(invalid)) this.invalidSent = true;
    this.child.stdin.write(command+'\n');
  }
  terminate() {
    if (this.closed) return;
    this.closed = true;
    this.child.kill();
  }
}

async function realSmoke() {
  const config = await engineConfig(file,nodeBudget);
  assert.equal(config.majorVersion,19);
  const calibration = JSON.parse(await readFile(new URL('../../data/calibration.json',import.meta.url)));
  globalThis.Worker = CliWorker;
  const engine = new Engine(file);
  let timedOut = false;
  const deadline = setTimeout(()=>{ timedOut=true; engine.terminate(); },15000);
  try {
    await engine.setOptions({Hash:32, 'Skill Level':20});
    assert.match(engine.identity,/^Stockfish 19\b/);
    const legal = new Chess().moves({verbose:true}).map(move=>move.lan);
    let stopped = false;
    const live = await engine.analyse(start,16,1,history,()=>{
      if (!stopped) { stopped=true; engine.stop(); }
    });
    assert(stopped && legal.includes(live.bestmove));
    const board = new Chess();
    board.move('d4');
    const before = board.fen();
    const settings = {enginePath:'sf19lite', engineDepth:16};
    const run = () => analyseCalibratedPosition(engine,{fen:before,history:{initialFen:start,moves:['d2d4']},
      settings,calibration,played:'a7a6'});
    const r = await run(), repeat = await run();
    assert(board.moves({verbose:true}).some(m=>m.lan===r.bestmove));
    assert.equal(r.calibration.build,'sf19lite');
    assert.equal(r.calibration.nodes,20000);
    assert.deepEqual(repeat.ratingEvidence,r.ratingEvidence);
    for(const s of [r.score,r.playedScore]){
      assert(Number.isFinite(s.cp));
      assert.equal(s.wdl.reduce((a,b)=>a+b),1000);
    }
    check('pinned 19 Lite handled a stop request and completed two cold scoring passes',true);

    // Last request only. A malformed board may deliberately close the CLI.
    // Observe the diagnostic shape, never forward its raw text to the report.
    const bad = observe(engine.analyse(invalid,1));
    const wait = performance.now();
    while (bad.state==='pending' && performance.now()-wait<1500) {
      await new Promise(resolve=>setTimeout(resolve,10));
    }
    assert(!timedOut,'SF19 Lite smoke exceeded its 15 s deadline');
    console.log(JSON.stringify({invalidPosition:bad.state, sent:!!engine.worker.invalidSent,
      criticalOnStdout:!!engine.worker.criticalSeen, markerOnStdout:!!engine.worker.markerEchoed}));
    check('invalid synthetic board rejected within 1.5 s without exposing the marker',redacted(bad));
  } finally {
    clearTimeout(deadline);
    engine.terminate();
    await engine.worker?.exit;
  }
}

const saved = globalThis.Worker;
try {
  try { await simulatedChecks(); }
  finally { mock.timers.reset(); }
  await realSmoke();
} finally {
  if (saved===undefined) delete globalThis.Worker;
  else globalThis.Worker=saved;
}
console.log('Unmet migration checks:',gaps.length);
if (process.argv.includes('--strict') && gaps.length) process.exitCode = 1;
