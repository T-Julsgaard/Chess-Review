// Use the browser UCI parser and coordinator, with the calibrated Node host
// replacing only the worker transport. No interaction with the extension.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createInterface} from 'node:readline';
import {Engine,positionCommand} from '../../../engine/uci.js';
import {Engine as Host} from '../../../tools/calibration/engine.mjs';


const file='engine/stockfish-19-lite-single.js';
const options={Hash:16,'Skill Level':20};
class PipeWorker {
  constructor(url) {
    assert.equal(url.split('#')[0],file);
    this.host=new Host(file);
    this.exit=once(this.host.child,'exit');
    this.commands=[];
    this.progress={nodes:0,depth:0,last:0};
    createInterface({input:this.host.child.stdout}).on('line',data=>{
      advance(this.progress,data,performance.now());
      this.onmessage?.({data});
    });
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

export async function timed(engine,fn,ms=15000) {
  let timeout=false;
  const timer=setTimeout(()=>{timeout=true;engine.terminate();},ms);
  try {return await fn();}
  catch (error) {
    if(timeout) throw Error(`SF19 timed out after ${ms} ms`);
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
      const before=performance.now(),exit=engine.worker?.exit;
      engine.terminate();
      await exit;
      exits.push(performance.now()-before);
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
  assert.deepEqual(expected,['go depth 16']);
}

export function advance(p,line,at) {
  if(!line.startsWith('info depth '))return;
  const depth=Number(line.match(/^info depth (\d+)\b/)?.[1]||0);
  const nodes=Number(line.match(/\bnodes (\d+)\b/)?.[1]||0);
  if(depth>p.depth||nodes>p.nodes)p.last=at;
  p.depth=Math.max(p.depth,depth);
  p.nodes=Math.max(p.nodes,nodes);
}
export const durations=[],exits=[];
export async function verify({fen,history}) {
  return worker(async engine=>{
    const position=positionCommand(fen,history);
    const start=performance.now();
    const progress=engine.worker.progress;
    let result;
    try{result=await timed(engine,()=>engine.analyse(fen,16,2,history),60000);}
    catch(error){
      console.error('Verification stopped',progress.depth,progress.nodes,
        'ms since advancement',Math.round(performance.now()-(progress.last||start)));
      throw error;
    }
    const elapsed=performance.now()-start;
    assert(elapsed<60000);
    durations.push(elapsed);
    const commands=engine.worker.commands;
    checkCommands(commands,position,['go depth 16']);
    assert(commands.includes('setoption name MultiPV value 2'));
    return {position,commands:[...commands],result};
  });
}
