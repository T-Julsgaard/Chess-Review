// Use the browser UCI parser and coordinator, with the calibrated Node host
// replacing only the worker transport. No interaction with the extension.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createInterface} from 'node:readline';
import {Chess} from '../../../lib/chess.js';
import {Engine,positionCommand} from '../../../engine/uci.js';
import {Engine as Host,engineConfig} from '../../../tools/calibration/engine.mjs';
import {analyseCalibratedPosition} from '../../../lib/calibrated-search.js';

const file='engine/stockfish-19-lite-single.js';
const budget={kind:'nodes',value:20000};
const options={Hash:16,'Skill Level':20};
export async function configuration() {
  const validated=await engineConfig(file,budget);
  assert.equal(validated.majorVersion,19);
  return {...validated,position:'setup FEN plus all prior UCI moves',
    verification:{freshWorker:true,depth:16,Hash:16,MultiPV:2,skill:20,reset:'ucinewgame'}};
}
class PipeWorker {
  constructor(url) {
    assert.equal(url.split('#')[0],file);
    this.host=new Host(file);
    this.exit=once(this.host.child,'exit');
    this.commands=[];
    createInterface({input:this.host.child.stdout}).on('line',data=>this.onmessage?.({data}));
    this.host.child.once('exit',()=>{if(!this.closed) this.onerror?.({message:'unexpected engine exit'});});
  }
  postMessage(command) {
    this.commands.push(command);
    this.host.send(command);
  }
  terminate() {
    this.closed=true;
    this.host.close();
  }
}

async function timed(engine,fn) {
  let timeout=false;
  const timer=setTimeout(()=>{timeout=true;engine.terminate();},15000);
  try {return await fn();}
  catch (error) {
    if(timeout) throw Error('SF19 timed out after 15 seconds');
    throw error;
  } finally {clearTimeout(timer);}
}

async function worker(fn) {
  const original=globalThis.Worker;
  let engine;
  try {
    globalThis.Worker=PipeWorker;
    engine=new Engine(file);
    engine.buildKey='sf19lite';
    await timed(engine,()=>engine.setOptions(options));
    assert.match(engine.identity,/^Stockfish 19\b/);
    const value=await fn(engine);
    return {identity:engine.identity,value};
  } finally {
    if(engine) {
      engine.terminate();
      await engine.worker?.exit;
    }
    if(original===undefined) delete globalThis.Worker;
    else globalThis.Worker=original;
  }
}

// Check the actual command sequence, not just the intended coordinator inputs.
export function checkCommands(commands,position,expected) {
  const positions=commands.filter(s=>s.startsWith('position '));
  const go=commands.filter(s=>s.startsWith('go '));
  assert.deepEqual(positions,expected.map(()=>position));
  assert.deepEqual(go,expected);
  if(expected[0]==='go nodes 20000') {
    for(const word of ['ucinewgame','setoption name Clear Hash']) {
      assert.equal(commands.filter(s=>s===word).length,expected.length);
    }
  }
}

export async function score(inputs,settings,calibration) {
  return worker(async engine=>{
    const rows=[];
    for(const input of inputs) {
      const {fen,history,played}=input;
      const position=positionCommand(fen,history);
      const start=engine.worker.commands.length;
      const root=await timed(engine,()=>analyseCalibratedPosition(engine,{...input,settings,calibration}));
      const expected=['go nodes 20000'];
      if(root.exactRecovery) expected.push('go nodes 20000 searchmoves '+root.bestmove);
      if(root.bestmove!==played) expected.push('go nodes 20000 searchmoves '+played);
      const commands=engine.worker.commands.slice(start);
      checkCommands(commands,position,expected);
      const legal=new Set(new Chess(fen).moves({verbose:true}).map(m=>m.lan));
      assert(legal.has(played)&&legal.has(root.bestmove));
      assert.equal(root.lines[0].bound,'exact');
      assert.equal(root.lines[0].pv.split(' ')[0],root.bestmove);
      assert.equal(root.calibration.build,'sf19lite');
      assert.equal(root.calibration.nodes,20000);
      for(const s of [root.score,root.playedScore]) {
        assert(Number.isFinite(s.cp)||Number.isInteger(s.mate)&&s.mate!==0);
        if(s.mate==null) assert.equal(s.wdl?.length,3);
      }
      rows.push({position,played,commands,root});
    }
    return rows;
  });
}

export async function verify({fen,history}) {
  return worker(async engine=>{
    const position=positionCommand(fen,history);
    const result=await timed(engine,()=>engine.analyse(fen,16,2,history));
    const commands=engine.worker.commands;
    checkCommands(commands,position,['go depth 16']);
    assert(commands.includes('setoption name MultiPV value 2'));
    return {position,commands:[...commands],result};
  });
}
