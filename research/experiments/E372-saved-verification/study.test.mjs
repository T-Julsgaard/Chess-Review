import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Script} from 'node:vm';
import {Chess} from '../../../lib/chess.js';
import {arms,program,instance,checkRuntime,lock} from './source.mjs';
import {reusable,overlay,attach,catalog} from './policy.mjs';

const fen=new Chess().fen();
const valid={
  key:'context',count:2,result:{bestmove:'e2e4',score:{cp:650},
    verificationBuild:{build:'sf19lite',name:'Stockfish 19 synthetic'},
    lines:['e2e4','d2d4'].map((pv,i)=>({pv,depth:16,bound:'exact',multipv:i+1,score:{cp:i?550:650}}))}};
const accepts=extra=>reusable(extra,'context','sf19lite',fen,16);

test('assembly compiles against all locked sources and fixture can be serialized',()=>{
  checkRuntime();
  assert.throws(()=>lock('unfrozen'));
  for(const arm of arms) new Script(program(arm));
  const {api,record,warnings}=instance('stock');
  const snapshot=JSON.parse(JSON.stringify(api.seed({cut:0})));
  assert.equal(snapshot.analysis.bests.length,9);
  assert.equal(snapshot.analysis.evals.length,9);
  assert.equal(snapshot.rec.pgn,snapshot.analysis.pgn);
  assert.deepEqual(record.workers,[]);
  assert.deepEqual(warnings,[]);
});

test('accept a valid negative result independent of whether it would award the move',()=>{
  assert(accepts(valid));
  const other=structuredClone(valid);
  other.result.bestmove=other.result.lines[0].pv='d2d4';
  other.result.lines[1].pv='e2e4';
  assert(accepts(other));
});

test('reject incomplete, stale and contradictory evidence conservatively',()=>{
  assert.equal(accepts(null),false);
  for(const edit of [
    x=>delete x.result, x=>x.count=1,x=>x.key+='x',x=>delete x.result.verificationBuild,
    x=>x.result.verificationBuild.name='Stockfish 18 synthetic',
    x=>x.result.verificationBuild.build='nnue',x=>x.result.lines.pop(),
    x=>x.result.lines[0]=null,x=>x.result.lines[1].multipv=1,
    x=>x.result.lines[1].bound='lowerbound',x=>x.result.lines[1].depth--,
    x=>x.result.lines[0].score.cp--, x=>x.result.lines[1].pv='e2e4',
    x=>x.result.lines[1].pv='a1a8',x=>x.result.lines[1].score={mate:0},
    x=>x.result.lines[1].score={cp:0,mate:2},x=>x.result.lines[1].score.cp=Infinity
  ]) {
    const value=structuredClone(valid);
    edit(value);
    assert.equal(accepts(value),false);
  }
  assert.equal(reusable(valid,'context','sf19lite',fen,17),false);
});

test('detached overlay copies verified entries only and refuses another snapshot',()=>{
  const base={bests:[{score:{cp:650}},{score:{cp:10}},{}]};
  const updated=structuredClone(base);
  updated.bests[0].annotationSearch=valid;
  updated.bests[1].annotationSearch={...valid,count:1};
  const delta=overlay('A',updated,[1],(_,entry)=>accepts(entry));
  assert.deepEqual(delta.entries.map(e=>e.index),[0]);
  const merged=attach('A',base,delta);
  assert.deepEqual(merged.bests[0].annotationSearch,valid);
  assert.equal(merged.bests[1].annotationSearch,undefined);
  assert.deepEqual(attach('B',base,delta),base);
  assert.deepEqual(attach('A',base,{...delta,entries:[null]}),base);
  assert.deepEqual(attach('A',base,{...delta,entries:[...delta.entries,null]}),base);
  assert.deepEqual(attach('A',base,{...delta,entries:delta.entries.concat(delta.entries)}),base);
  assert.equal(base.bests[0].annotationSearch,undefined);
});

test('a pending index does not advertise an empty final result',()=>{
  assert.equal(catalog([],[]).status,'complete');
  assert.equal(catalog([],[0]).status,'pending');
  assert.equal(catalog([2],[0]).status,'pending');
});
