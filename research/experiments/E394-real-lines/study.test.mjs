import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {positionCommand} from '../../../engine/uci.js';
import {SF19_OUTCOME} from '../../../lib/public-scoring.js';
import {validate,trials} from './source.mjs';
import {review} from './review.mjs';
import {blocks,width,checkCommands} from './engine.mjs';
import {compare,evidence,project,summarize} from './compare.mjs';

const resources={book:{},calibration:{context:{model:{bandwidth:200,peers:[{rating:1300,weight:1}]}},
  version:'synthetic',quality:{outcome:SF19_OUTCOME,
  choice:{temperature:3},candidateVersion:'toy'},movesOnly:{sf19:{candidateVersion:'toy',model:{}}}}};
function line(pv,j){
  return {multipv:j+1,depth:10,score:{cp:20-j},pv,bound:'exact'};
}
function response(input,n){
  const legal=new Set(new Chess(input.fen).moves({verbose:true}).map(m=>m.lan));
  const top=input.played||[...legal][0];
  legal.delete(top);
  const lines=[top,...legal].slice(0,n).map(line);
  const root={pv:top,bestmove:top,score:lines[0].score,lines};
  if(n===1&&input.played){
    root.score.wdl=[400,400,200];
    root.playedScore=root.score;
    root.ratingEvidence={candidateVersion:'toy',bestmove:top,best:root.score,played:root.score};
    root.calibration={version:'synthetic',nodes:20000,build:'sf19lite',qualityVersion:null,contextVersion:null};
  }
  return root;
}
const sample=trials.find(x=>x.name==='rooks'&&x.build==='sf19lite'&&x.depth===10);
test('synthetic PGNs and replay history bind all four fixtures to both builds',()=>{
  validate();
  assert.equal(trials.length,10);
  for(const spec of trials){
    const app=review(spec,resources);
    for(const [i,input] of app.requests.entries()){
      assert.equal(input.history.moves.length,i);
      positionCommand(input.fen,input.history);
      assert.equal(input.settings.enginePath,spec.build);
      assert.equal(input.settings.engineDepth,spec.depth);
      assert.equal(input.settings.classifyLines,1);
    }
  }
});

test('protocol checks separate clear-hash controls from ordinary resident searches',()=>{
  const input=review(sample,resources).requests[2],p=positionCommand(input.fen,input.history);
  const gen=['ucinewgame',p,'go depth 10'],cold=['ucinewgame','setoption name Clear Hash','isready',p,'go depth 10'];
  checkCommands(gen,input,sample,'two');
  checkCommands(cold,input,sample,'coldTwo');
  assert.throws(()=>checkCommands(cold,input,sample,'two'));
  assert.throws(()=>checkCommands(gen,input,sample,'coldTwo'));
  assert.throws(()=>checkCommands(['ucinewgame',p,'go depth 16'],input,sample,'three'));
  assert.throws(()=>checkCommands(['ucinewgame','position startpos','go depth 10'],input,sample,'two'));
});

test('paired evidence distinguishes score, continuation, swap, missing and inverted ranks',()=>{
  const x={result:{lines:['e2e4','d2d4'].map(line)}};
  assert(evidence(x,x).exact);
  for(const [mutate,reason] of [
    [a=>a.result.lines.reverse(),'swap'],
    [a=>a.result.lines[1].pv='d2d4 d7d5','continuation'],
    [a=>a.result.lines[0].score.cp--,'score'],
    [a=>a.result.lines[0].pv='b1c3','winner'],
    [a=>a.result.lines[1].pv='b1c3','runnerUp']
  ]){
    const y=structuredClone(x);
    mutate(y);
    assert.equal(evidence(x,y).reason,reason);
  }
  assert(!evidence(null,x).paired);
  assert(evidence(x,{result:{lines:x.result.lines.slice().reverse()}}).nextInverted);
});

test('mock trace reaches real classifier and E390, distinguishes absent tags and one drifting rank',()=>{
  const app=review(sample,resources);
  const data={};
  let order=app.requests.map((_,i)=>i);
  for(const stage of blocks(sample.name)){
    const n=width(stage),primary=n===1;
    const entries=order.map((i,j)=>{
      const input=app.requests[i],result=response(input,n);
      const commands=[...(!j&&!primary?['setoption name MultiPV value '+n]:[]),'ucinewgame',
        ...(primary?['setoption name Clear Hash','isready']:[]),positionCommand(input.fen,input.history),
        primary?'go nodes 20000':'go depth 10'];
      return {i,result,commands};
    });
    if(primary)order=app.apply(entries.map(r=>r.result)).order;
    data[stage]={stage,identity:'Stockfish 19 synthetic',entries,options:{...primary?{}:{Threads:1},Hash:16,'Skill Level':20}};
  }
  const both=project(sample,app,data);
  assert.equal(both.length,2);
  assert(both.every(x=>x.game.exact));
  assert(both[0].game.tagged&&!both[0].game.original);
  const three=data.three.entries[0];
  three.result.lines[1].score.cp--;
  const changed=project(sample,app,data);
  const g=summarize(changed)['sf19lite/10/panel/widen'];
  assert.equal(g.decisions.tagged,7);
  assert.equal(g.games.tagged,0);
  assert.equal(g.reasons.score,1);
  assert.equal(g.decisions.original,0);
  const primary=data.primary.entries.map(e=>e.result);
  const baseline=app.apply(primary);
  const tampered=structuredClone(baseline);
  tampered.numerical+='!';
  assert.throws(()=>compare(baseline,tampered,'Stockfish 19 synthetic','repeat'));
  three.commands[0]='go depth 10';
  assert.throws(()=>project(sample,app,data));
});

test('primary coordinator protocol admits exact recovery, played search and fixed rating pass only when requested',()=>{
  const spec={...sample,build:'nnue'};
  const input={...review(spec,resources).requests[0],needMovesOnly:true},pos=positionCommand(input.fen,input.history);
  const best='a1a2',played=input.played;
  assert.notEqual(best,played);
  const root={bestmove:best,exactRecovery:true,ratingEvidence:{bestmove:best}};
  const commands=['go depth 10','go nodes 20000'].flatMap(go=>
    [go,go+' searchmoves '+best,go+' searchmoves '+played].flatMap(x=>
      ['ucinewgame','setoption name Clear Hash','isready',pos,x]));
  checkCommands(commands,input,spec,'primary',root);
  assert.throws(()=>checkCommands(commands.slice(0,-5),input,spec,'primary',root));
  assert.throws(()=>checkCommands(commands,{...input,needMovesOnly:false},spec,'primary',root));
});
