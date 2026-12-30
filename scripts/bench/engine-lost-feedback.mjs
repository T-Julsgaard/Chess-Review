// Read-only synthetic experiment. See LOST-FEEDBACK.md. No imports from this file in the extension.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {createInterface} from 'node:readline';
import {Chess} from '../../lib/chess.js';
import {Engine} from '../../engine/uci.js';
import {Engine as Host, engineConfig} from '../../tools/calibration/engine.mjs';
import {analyseCalibratedPosition} from '../../lib/calibrated-search.js';
import {app, loadGame} from '../../tests/helpers/app.mjs';

const builds = {nnue:'engine/stockfish-nnue.js',sf19lite:'engine/stockfish-19-lite-single.js'};
const patterns = {
  'queen-check': ['5r1k/6pp/8/q7/8/1Q6/1PPP4/2K5','b3g8'],
  'rook-check': ['5r1k/7p/8/q7/8/6R1/1PPP4/2K5','g3g8'],
  'queen-quiet': ['3q1rk1/5ppp/8/8/1p6/8/Q1PPP3/2K5','a2a3'],
  'rook-quiet': ['3q1rk1/5ppp/8/8/p7/2P5/1R1PP3/2K5','b2b3'],
  'counter-mate': ['4r1k1/5ppp/8/8/8/1Q6/1PPP4/2K5','b3e6'],
  stalemate: ['8/8/8/8/1p6/5kq1/Q7/7K','a2a3'],
  sacrifice: ['5r1k/6pp/7N/q7/8/1Q6/1PPP4/2K5','b3g8'],
  capture: ['5rrk/6pp/8/q7/8/1Q6/1PPP4/2K5','b3g8'],
  resistance: ['3q1rk1/5ppp/8/8/1p6/8/Q1PPP3/2K5','d2d3'],
  minor: ['3q1rk1/5ppp/8/8/1p6/8/N1PPP3/2K5','a2c3'],
  forced: ['8/8/8/8/8/6k1/3B4/4q2K','d2e1']
};
patterns.near = patterns['queen-check'];
patterns.top = patterns['rook-check'];
patterns.deeper = ['5r1k/4r1pp/3N3N/q7/8/1Q6/1PPP4/2K5','b3g8'];
const exposures = new Set(['queen-check','rook-check','queen-quiet','rook-quiet']);
const rescues = new Set(['counter-mate','stalemate','sacrifice']);
const cleanups = [];
const a = app({after:f => cleanups.push(f)});
const calibration = a.context.__publicCalibration;
a.run('CALIB = __publicCalibration; BOOK = {}');

function setup(name,black) {
  const [layout,uci] = patterns[name];
  const ranks = black ? layout.split('/').reverse().join('/').replace(/[a-z]/ig,
    ch=>ch===ch.toUpperCase()?ch.toLowerCase():ch.toUpperCase()) : layout;
  const fen = ranks+(black?' b':' w')+' - - 0 1';
  const orient = s => black ? s.replace(/[1-8]/g,i=>String(9-Number(i))) : s;
  const played = orient(uci);
  const board = new Chess(fen);
  const king = board.board().flat().find(p => p?.type==='k' && p.color!==board.turn());
  assert(!board.isAttacked(king.square,board.turn()) && !board.isGameOver());
  const legal = board.moves({verbose:true});
  assert.equal(legal.length===1,name==='forced');
  const move = board.move(played);
  const replies = board.moves({verbose:true});
  const direct = replies.filter(r=>r.to===move.to && r.captured===move.piece);
  const mateNext = r=>new Chess(r.after).moves().some(san=>san.endsWith('#'));
  if (exposures.has(name)) {
    assert(direct.length && !move.captured);
    assert(direct.every(r=>!new Chess(r.after).moves({verbose:true}).some(m=>m.captured||m.san.endsWith('#'))));
    assert(!replies.some(r=>mateNext(r)||new Chess(r.after).isDraw()));
    assert(legal.some(m=>m.from===move.from && !new Chess(m.after).moves({verbose:true})
      .some(r=>r.to===m.to && r.captured===m.piece)));
  }
  if (name==='stalemate') assert(direct.some(r=>new Chess(r.after).isStalemate()));
  if (name==='counter-mate') assert(direct.length && replies.some(r=>!r.captured && mateNext(r)));
  if (name==='sacrifice') assert(replies.length===1 && direct.length===1 && mateNext(direct[0]));
  if (name==='deeper') {
    assert(direct.length===1 && !mateNext(direct[0]));
    for (const step of ['f8g8','d6f7','e7f7','h6f7']) {
      if (board.turn()!==move.color) assert.equal(board.moves().length,1);
      board.move(orient(step));
    }
    assert(board.isCheckmate());
  }
  if (name==='capture') assert(move.captured);
  if (name==='minor') assert(direct.length && move.piece==='n');
  return {name,black,fen,played,legal,move,id:name+(black?'-b':'-w')};
}
const cases = Object.keys(patterns).flatMap(name=>[setup(name,false),setup(name,true)]);

function zero(score) {
  const wdl = score?.wdl;
  return Number.isInteger(score?.cp) && score.mate==null && Array.isArray(wdl)
    && wdl.length===3 && wdl[0]===0 && wdl[1]===0 && wdl[2]===1000;
}

// Input contract: completed, exact primary score pair and final label.
// No new grade or adjustment. A null suggestion leaves all feedback unchanged.
function candidate(c, {final,top,best,played,exact}) {
  const broad = exact===true && final==='excellent' && top===false && c.legal.length>1
    && zero(best) && zero(played);
  const large = broad && best.cp<=-500 && best.cp-played.cp>=150;
  const result = {broad,large,guarded:false,cautious:false,suggestion:null};
  if (!large) return result;
  const m = c.move;
  if (m.captured || m.promotion || !['r','q'].includes(m.piece)) return result;
  const after = new Chess(m.after);
  const replies = after.moves({verbose:true});
  if (replies.length>32 || !replies.some(r=>r.to===m.to && r.captured===m.piece)) return result;
  const offer = {};
  if (!a.call('isSacrifice',m,offer) || offer.square!==m.to || offer.type!==m.piece || offer.mateOnly) return result;
  let canCheck = false;
  for (const reply of replies) {
    const next = new Chess(reply.after);
    const choices = next.moves();
    if (next.isDraw() || choices.some(san=>san.endsWith('#'))) return result;
    if (reply.to===m.to && reply.captured===m.piece && choices.some(san=>san.endsWith('+'))) canCheck = true;
  }
  const piece = m.piece==='q'?'queen':'rook';
  return {...result,guarded:true,cautious:!canCheck,suggestion:canCheck?null:{label:'Hard to judge',
    detail:'The engine gave both lines zero expected points. Your opponent could take the '+piece+'.'}};
}

function label(c,build,root) {
  const pgn = '[SetUp "1"]\n[FEN "'+c.fen+'"]\n\n'+(c.black?'1... ':'1. ')+c.move.san+' *';
  const s = loadGame(a,pgn);
  assert.equal(s.total,1);
  assert.equal(s.positions[0].fen,c.fen);
  assert.equal(s.positions[1].fen,c.move.after);
  Object.assign(s.settings,{enginePath:build,engineDepth:16,engineHash:16,engineSkill:20,classifyLines:1});
  s.activeEngineBuild = build;
  s.bests[0] = root;
  a.call('classifyLine',s);
  const final = s.classif[1];
  assert(final && !s.brilliantChecks.length);
  const input = {final,top:root.bestmove===c.played,best:root.score,played:root.playedScore,
    exact:root.lines[0].bound==='exact'};
  const snapshot = () => JSON.stringify([s.bests,s.classif,s.moveGrades,s.calibrated,s.acc]);
  const before = snapshot();
  const result = candidate(c,input);
  assert.equal(snapshot(),before);
  return {id:c.id,...input,...result};
}

function controlled(c,build) {
  const bestmove = c.name==='top' || c.name==='forced' ? c.played : c.legal.find(m=>m.lan!==c.played).lan;
  const score = {cp:-1500,wdl:[0,0,1000]};
  const playedScore = {...score,cp:bestmove===c.played?-1500:c.name==='near'?-1510:-1800};
  const root = {bestmove, score, playedScore, calibration:{build},
    lines:[{pv:bestmove,bound:'exact',multipv:1,depth:16,score}]};
  return label(c,build,root);
}

function safeguards() {
  const c = cases[0], row = controlled(c,'sf19lite');
  assert(row.guarded);
  const changed = [
    {top:true},{top:null},{exact:false},{exact:null},
    ...['best','great','brilliant','good','book','miss','inacc','mistake','blunder',null].map(final=>({final})),
    ...['best','played'].flatMap(key=>[
      {mate:-2,wdl:[0,0,1000]},{cp:-1700},{cp:-1700,wdl:[0,1,999]},{cp:-1700,wdl:[0,0,999]},
      {cp:-1700,wdl:[0,0,1000,0]},{cp:-1700,mate:1,wdl:[0,0,1000]},null
    ].map(value=>({[key]:value}))),
    {best:{...row.best,cp:-499}}, {played:{...row.played,cp:-1649}}
  ];
  for (const patch of changed) assert(!candidate(c,{...row,...patch}).guarded);
  assert(candidate(c,{...row,best:{...row.best,cp:-500},played:{...row.played,cp:-650}}).large);
  return changed.length;
}
// Standalone CLI adapter. The shipped UCI implementation parses and validates
// the output. Only the worker transport is replaced with the pinned Node host.
class WorkerPipe {
  constructor(url) {
    const file = url.split('#')[0];
    assert(Object.values(builds).includes(file));
    this.host = new Host(file);
    const child = this.host.child;
    this.exit = once(child,'exit');
    createInterface({input:child.stdout}).on('line', data=>this.onmessage?.({data}));
    child.once('exit',()=>{if (!this.closed) this.onerror?.({message:'unexpected engine exit'});});
  }
  postMessage(cmd) { this.host.send(cmd); }
  terminate() { this.closed = true; this.host.close(); }
}

async function actual(c,build) {
  const engine = new Engine(builds[build]);
  engine.buildKey = build;
  let timeout = false;
  const timer = setTimeout(()=>{timeout=true;engine.terminate();},10000);
  try {
    const root = await analyseCalibratedPosition(engine,{fen:c.fen, history:{initialFen:c.fen,moves:[]},
      played:c.played, settings:{enginePath:build,engineDepth:16,engineHash:16,engineSkill:20},calibration});
    assert(c.legal.some(m=>m.lan===root.bestmove));
    assert(root.lines[0].bound==='exact');
    return label(c,build,root);
  } catch (e) {
    if (timeout) throw Error('timeout');
    throw e;
  } finally { clearTimeout(timer); engine.terminate(); await engine.worker?.exit; }
}

const rules = ['broad','large','guarded','cautious'];
function summary(rows) {
  return {count:rows.length, ...Object.fromEntries(rules.map(key=>[key,rows.filter(r=>r[key]).length]))};
}

function simulation(build) {
  const rows = cases.map(c=>controlled(c,build));
  const select = predicate => rows.filter((_,i)=>predicate(cases[i].name));
  const result = {
    exposures:summary(select(n=>exposures.has(n))),
    preservedControlsChanged:summary(select(n=>!exposures.has(n)&&n!=='deeper')),
    extraChallengeChanged:summary(select(n=>n==='deeper'))
  };
  if (process.argv.includes('--details')) result.rows = rows;
  return result;
}

// Warm timing on the most expensive path. Excludes classification, preparation,
// rendering, engine searches and all ineligible rows. No predicted frame rate.
function timeControls() {
  const targets = cases.filter(c=>exposures.has(c.name)).map(c=>[c,controlled(c,'sf19lite')]);
  const ms = [];
  for (let pass=0; pass<10; pass++) for (const [c,row] of targets) {
    const start = performance.now();
    const result = candidate(c,row);
    ms.push(performance.now()-start);
    assert(result.cautious);
  }
  ms.sort((a,b)=>a-b);
  return {calls:ms.length,median:(ms[39]+ms[40])/2,maximum:ms.at(-1)};
}

// Replay the earlier benchmark in its own process. It covers the actual
// targeted MultiPV checks. Only the known offer needs the new board guard.
function originalPanel() {
  const json = execFileSync(process.execPath,['scripts/bench/engine-game-quality.mjs'],{encoding:'utf8',windowsHide:true});
  const result = {};
  for (const [build,rows] of Object.entries(JSON.parse(json).engines)) {
    assert.equal(rows.length,22);
    const tested = rows.map(r=>{
      assert(!r.error && (!r.verification || r.verification.accepted));
      const c = cases.find(c=>r.id==='unprotected-'+(c.black?'b':'w') && c.name==='queen-check');
      const input = {...r, exact:true};
      if (!c) {
        // Other rows are ruled out directly by the final label or scores.
        // Fail closed on new eligible rows until their boards are linked.
        assert(r.final!=='excellent' || r.top || !zero(r.best) || !zero(r.played),r.id);
        return {...r,broad:false,large:false,guarded:false,cautious:false};
      }
      return {...r,...candidate(c,input)};
    });
    result[build] = {panel:summary(tested),
      brilliant:summary(tested.filter(r=>r.final==='brilliant')),
      best:summary(tested.filter(r=>r.final==='best')),
      mate:summary(tested.filter(r=>r.best.mate!=null||r.played.mate!=null)),
      changed:tested.filter(r=>r.cautious).map(r=>r.id)};
  }
  return result;
}

const priorWorker = globalThis.Worker;
try {
  const report = {preservationChecks:safeguards(), controlled:{}};
  for (const build of Object.keys(builds)) report.controlled[build] = simulation(build);
  if (process.argv.includes('--time-controls')) report.milliseconds = timeControls();
  if (!process.argv.includes('--controlled-only')) {
    globalThis.Worker = WorkerPipe;
    report.actual = {};
    for (const [build,file] of Object.entries(builds)) {
      await engineConfig(file);
      const rows = report.actual[build] = [];
      for (const c of cases.filter(c=>(exposures.has(c.name)||rescues.has(c.name))
        && !['queen-check','sacrifice'].includes(c.name))) {
        try { rows.push(await actual(c,build)); }
        catch(e) {rows.push({id:c.id,error:e.message});process.exitCode=1;}
      }
    }
    if (!process.argv.includes('--skip-replay')) report.original = originalPanel();
  }
  console.log(JSON.stringify(report));
} finally {
  if (priorWorker===undefined) delete globalThis.Worker;
  else globalThis.Worker=priorWorker;
  for (const f of cleanups) f();
}
