import assert from 'node:assert/strict';
import {validateSearch} from '../E008-human-quality-curves/code/queries.mjs';
import {decode,encode} from '../E282-rating-models/compact.mjs';
import {uci} from '../E294-decisive-mistakes/legal.mjs';
import {key} from '../E314-fresh-800/sparse.mjs';

export const limit=8,count=6645,cap=128*2**20;
export const pilot=Array.from({length:24},(_,i)=>Math.floor(count*(i+.5)/24));
export function projection({done,workerMs,compressed,plies,totalPlies}){
  assert(done===pilot.length&&plies>0&&totalPlies>=plies&&workerMs>=0&&compressed>0);
  const hours=workerMs*totalPlies/plies/limit/3600000;
  const bytes=Math.ceil(compressed*totalPlies/plies);
  return {hours,bytes,pass:hours<=2&&bytes<=cap};
}

export function asCompact(row){
  const {bestmove,score}=row;
  const tuple=[bestmove,score.cp??null,score.mate??null,...(score.wdl??[])];
  if(score.wdl){
    assert(score.wdl.length===3&&score.wdl.every(n=>Number.isInteger(n)&&n>=0));
    assert.equal(score.wdl.reduce((s,n)=>s+n,0),1000);
  }
  assert.deepEqual(decode(tuple),{bestmove,score});
  return tuple;
}

export function insert(cache,k,row){
  const tuple=asCompact(row);
  if(cache.has(k))assert.deepEqual(asCompact(cache.get(k)),tuple,'Inconsistent exact query');
  else cache.set(k,decode(tuple));
}

// Play every move including skipped plies. For dense originals every
// ply has evidence. For late games only focal nonforced roots do.
export function inspect(Chess,g,rows,sparse,visit){
  const b=new Chess(),history=[],choices={w:0,b:0};
  const color=g.players.find(p=>p.id===g.focal).color;
  assert.equal(rows.length,g.moves.length);
  let queries=0;
  for(const [ply,u] of g.moves.entries()){
    const moves=b._moves(),turn=b.turn(),actual=moves.find(m=>uci(m)===u);
    assert(actual);
    if(moves.length>1)choices[turn]++;
    const pair=rows[ply];
    if(sparse&&(turn!==color||moves.length===1))assert.equal(pair,null);
    else{
      assert(Array.isArray(pair)&&pair.length);
      const best=pair[0].bestmove;
      assert(moves.some(m=>uci(m)===best));
      assert.equal(pair.length,best===u?1:2);
      assert.equal(pair.at(-1).bestmove,u);
      const path=history.join(' ');
      for(const [j,row] of pair.entries()){
        const restriction=j?u:null;
        visit(row,key(history,restriction),path,restriction);
        queries++;
      }
    }
    history.push(u);b._makeMove(actual);
  }
  assert.deepEqual(choices,g.decisionCounts);
  return queries;
}

export function checkCompact(Chess,g,packed,sparse,shared,cache){
  const rows=packed.map(pair=>pair===null?null:pair.map(tuple=>{
    const row=decode(tuple);
    assert.deepEqual(asCompact(row),tuple);
    return row;
  }));
  inspect(Chess,g,rows,sparse,(row,k,path)=>{
    if(shared.has(path))insert(cache,k,row);
  });
}

// Independently bind each result to either admitted compact evidence
// or exact UCI output. Shared raw proofs must agree across games.
export function checkPayload(Chess,g,p,known,shared,observed){
  let recovery=0,raw=0,required=0,requiredRecoveries=0;
  for(const v of [p.calls,p.hits,p.workerMs])assert(Number.isSafeInteger(v)&&v>=0);
  const queries=inspect(Chess,g,p.rows,true,(row,k,path,restricted)=>{
    if(row.rawInfo){
      assert(!known.has(k));
      validateSearch(row);
      assert.equal(row.restricted,restricted);
      assert.deepEqual(encode(row),asCompact(row));
      assert(!row.exactRecovery||restricted===null);
      recovery+=Number(!!row.exactRecovery);raw++;
      if(!shared.has(path)){
        required+=row.exactRecovery?2:1;
        requiredRecoveries+=Number(!!row.exactRecovery);
      }
    }else{
      assert(known.has(k));
      assert.deepEqual(row,known.get(k));
    }
    if(shared.has(path)){
      insert(observed,k,row);
      if(row.rawInfo)observed.set(k,row);
    }
  });
  assert(p.calls+p.hits>=queries+requiredRecoveries&&p.calls+p.hits<=queries+recovery);
  assert(p.calls>=required&&p.calls<=raw+recovery);
  return {queries,raw};
}
