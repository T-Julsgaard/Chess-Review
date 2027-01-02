import test from 'node:test';
import assert from 'node:assert/strict';
import {mark,percentile,join,balance,audit,contrast,screen} from './consensus.mjs';

function history(base,raw,severe=false,lostMate=false){
  const legacy={tactics:{n:21},severe,lostMate,raw};
  const source={y:920,weight:1,fold:2,sample:'general',games:Array(3).fill({legacy})};
  const row={band:'lower',sample:'general',pool:2,games:Array.from({length:3},()=>
    ({start:920,y:930,n:21,tactics:legacy.tactics,unsupported:raw===null}))};
  const run=()=>join([row],0,'fit',[source],Array(3).fill({y:930,base}));
  return {row,run};
}

test('midranks shrink toward the center and preserve equal scores',()=>{
  const ref=[1,2,2,3];
  assert.equal(percentile(ref,2),.5);assert.equal(percentile(ref,4),.9);
  assert.equal(percentile(ref,0),.1);assert.throws(()=>percentile([],0));
});
test('neutral high requires an original vote, existing tails and abstentions stay fixed',()=>{
  for(const [args,expected,solo] of [
    [[[.9,.8],0],1,1],[[[.89,.8],0],0,1],[[[.95,.99],1],0,0],[[[0,.01],-1],0,0],
    [[[null,1],null],0,0],[[[.99,.99],0,true],0,0],[[[1,.9],0,false,true],0,0]]){
    const {row,run}=history(...args);
    assert.equal(run(),1);
    const g=row.games[0];
    assert.equal(mark(g,.90).add,expected);assert.equal(mark(g,.90).solo,solo);
    assert.equal(mark(g,null).add,0);assert.equal(mark(g,.899).add,0);
  }
});
test('alignment errors and unreproduced legacy flags stop the join',()=>{
  assert.throws(history([.9,.95],0).run);
  for(const key of ['pool','band']){
    const {run,row}=history([.9,.95],1);
    row[key]=1;assert.throws(run);
  }
  const {run,row}=history([.9,.8],0);
  row.games[2].y=970;assert.throws(run);
});
test('volume control splits ties, preserving abstention and veto',()=>{
  const a=[[.91,true,true],[.96,false,true],[.96,false,true],[.98,true,false],[null,true,true]]
    .map(([p,vote,eligible])=>({eligible,signal:{moves:mark({vote,eligible},p)}}));
  balance(a,'moves');
  assert.deepEqual(a.map(g=>g.signal.moves.same),[0,.5,.5,0,0]);
  balance([],'moves');
});
test('safety distinguishes proven finishes and actual avoidable mates',()=>{
  const rows=['none','proved','unknown','offer'].map(status=>({status,taken:status==='offer',
    allProved:status==='proved',unproved:['unknown','offer'].includes(status),
    risk:{n:22,adverse:0,realized:0}}));
  assert.deepEqual(audit(rows,()=>1),{n:4,clean:2,offer:1,taken:1,unknown:2,proved:1,adverse:0,realized:0});
});
test('joint votes cancel, strata retain player weights and bootstrap reproducibility',()=>{
  const rows=[{stratum:0,pair:[1,0],weight:2},{stratum:1,pair:[0,1],weight:1},
    {stratum:1,pair:[1,1],weight:1}];
  const a=contrast(rows,x=>x,476);
  assert.equal(a.delta,.25);assert.equal(a.halfCreditChange,.125);assert.equal(a.both,1);assert.deepEqual(a.ci,[0,.5]);
  assert.deepEqual(a,contrast(rows,x=>x,476));assert.equal(contrast([],x=>x,10).delta,null);
});
test('a single unsafe addition, wrong exceptional side or negative subset blocks advancement',()=>{
  const a=['general','cal'].map(sample=>{
    const f=()=>({n:40,delta:.1,ci:[.01,.22],worse:0});
    return {sample,band:'lower',all:f(),exceptional:f(),incomplete:f(),symmetric:f(),games:{}};
  });
  assert(screen(a).pass);assert(!screen(a.slice(0,1)).pass);
  for(const [key,field,value] of [['games','offer',1],['exceptional','worse',1],['incomplete','delta',-.01],['symmetric','n',0]]){
    const b=structuredClone(a);b[0][key][field]=value;assert(!screen(b).pass);
  }
});
