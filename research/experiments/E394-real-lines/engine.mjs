import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createInterface} from 'node:readline';
import {Engine,positionCommand} from '../../../engine/uci.js';
import {Engine as Host,engineConfig} from '../../../tools/calibration/engine.mjs';
import {analyseCalibratedPosition} from '../../../lib/calibrated-search.js';
import {builds} from './source.mjs';

export async function binaryLock(){
  const result={};
  for(const [build,file] of Object.entries(builds)){
    const {majorVersion,loaderSha256,wasmSha256,network}=await engineConfig(file,{kind:'depth',value:10});
    assert.equal(majorVersion,build==='nnue'?18:19);
    result[build]={majorVersion,loaderSha256,wasmSha256,network};
  }
  return result;
}

let active=null;
export function interrupt(){active?.terminate();}
export function blocks(name){
  const stages=['primary','two','three','repeat'];
  if(name==='tactics')stages.push('coldTwo','coldThree','coldRepeat');
  return stages;
}
export function width(stage){
  return stage==='primary'?1:['three','coldThree'].includes(stage)?3:2;
}
export function checkCommands(commands,input,{depth,build},stage,result){
  const position=positionCommand(input.fen,input.history);
  const number=width(stage),cold=stage==='primary'||stage.startsWith('cold');
  const searches=[];
  if(stage==='primary'){
    const budget=build==='nnue'?'go depth '+depth:'go nodes 20000';
    const group=(go,root)=>{
      searches.push(go);
      if(root.exactRecovery)searches.push(go+' searchmoves '+root.bestmove);
      if(input.played&&input.played!==root.bestmove)searches.push(go+' searchmoves '+input.played);
    };
    group(budget,result);
    if(build==='nnue'&&input.needMovesOnly){
      // fixedRatingEvidence does not return the exactRecovery flag.
      const fixed='go nodes 20000';
      const go=commands.filter(c=>c.startsWith('go '));
      group(fixed,{bestmove:result.ratingEvidence.bestmove,
        exactRecovery:go[searches.length+1]===fixed+' searchmoves '+result.ratingEvidence.bestmove});
    }
  }else searches.push('go depth '+depth);
  assert.deepEqual(commands.filter(c=>c.startsWith('go ')),searches);
  assert.deepEqual(commands.filter(c=>c.startsWith('position ')),searches.map(()=>position));
  assert.equal(commands.filter(c=>c==='ucinewgame').length,searches.length);
  assert.equal(commands.filter(c=>c==='setoption name Clear Hash').length,cold?searches.length:0);
  assert.equal(commands.filter(c=>c==='isready').length,cold?searches.length:0);
  if(number>1)assert(commands.every(c=>!c.startsWith('setoption name MultiPV ')||
    c==='setoption name MultiPV value '+number));
}

export async function collect(spec,stage,requests,order){
  const {depth,build}=spec,file=builds[build];
  assert(!active&&!globalThis.Worker);
  // Same local CLI bridge as E326, no external process except one bundled
  // single-thread engine. The app wrapper owns search and parsing.
  class Transport{
    constructor(url){
      assert.equal(url.split('#')[0],file);
      const host=this.host=new Host(file);
      this.exit=once(host.child,'exit');
      this.names=[];
      this.commands=[];
      createInterface({input:host.child.stdout}).on('line',data=>{
        if(data.startsWith('id name '))this.names.push(data.slice(8));
        this.onmessage?.({data});
      });
      host.child.once('exit',()=>{if(!this.closed)this.onerror?.({message:'unexpected engine exit'});});
    }
    postMessage(command){this.commands.push(command);this.host.send(command);}
    terminate(){if(!this.closed){this.closed=true;this.host.close();}}
  }
  globalThis.Worker=Transport;
  const timed=async fn=>{
    const timer=setTimeout(interrupt,45000);
    try{return await fn();}finally{clearTimeout(timer);}
  };
  try{
    const engine=active=new Engine(file);
    engine.buildKey=build;
    const options=stage==='primary'?{Hash:16,'Skill Level':20}:{Threads:1,Hash:16,'Skill Level':20};
    await timed(()=>engine.setOptions(options));
    const identity=engine.identity,worker=engine.worker;
    assert.match(identity,build==='nnue'?/^Stockfish 18\b/:/^Stockfish 19\b/);
    const entries=[];
    for(const i of order){
      const offset=worker.commands.length,input=requests[i];
      const result=await timed(()=>stage==='primary'?analyseCalibratedPosition(engine,input):
        engine.analyse(input.fen,depth,width(stage),input.history,null,{cold:stage.startsWith('cold')}));
      const commands=worker.commands.slice(offset);
      checkCommands(commands,input,spec,stage,result);
      assert.equal(engine.identity,identity);
      assert.deepEqual(worker.names,[identity]);
      entries.push({i,commands,result});
    }
    if(width(stage)>1)assert.equal(worker.commands.filter(
      c=>c==='setoption name MultiPV value '+width(stage)).length,1);
    return {options,identity,entries};
  }finally{
    try{
      active?.terminate();
      await active?.worker?.exit;
    }finally{
      active=null;
      delete globalThis.Worker;
    }
  }
}
