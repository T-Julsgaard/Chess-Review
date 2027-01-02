import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {mkdir} from 'node:fs/promises';
import {json,read} from '../E281-paired-accuracy/panel.mjs';
import {digest,atomic} from '../E282-rating-models/evidence.mjs';
import {move} from '../E474-alternative-mates/proof.mjs';
import {solve,checkResult} from '../E482-longer-mates/proof.mjs';

const name=m=>m.from+m.to+(m.promotion||'');
export function before(Chess,{history,played,fen}){
  const b=new Chess();
  for(const u of history)assert.equal(name(b.move(move(u))),u);
  assert.equal(b.fen(),fen);
  const legal=b.moves({verbose:true});
  const permits=u=>{
    assert.equal(name(b.move(move(u))),u);
    try{return b.moves({verbose:true}).some(m=>m.san.endsWith('#'));}
    finally{assert.equal(name(b.undo()),u);}
  };
  assert(permits(played));
  assert(legal.some(m=>name(m)!==played&&!permits(name(m))));
  assert.equal(b.fen(),fen);
  return b;
}

export async function prove(Chess,cases,queries,binding,root,stage){
  const dir=root+'/'+stage+'/legal',records=[];
  await mkdir(dir,{recursive:true});
  for(const {q} of cases.filter(c=>c.high)){
    if(existsSync(root+'/pause'))return null;
    const input=queries[q],key=digest([binding,stage,q,input]);
    const file=dir+'/'+key+'.json';
    if(!existsSync(file)){
      const answer=solve(before(Chess,input),0);
      await atomic(file,json({key,answer,hash:digest([key,answer])}));
    }
    const saved=await read(file);
    assert.equal(saved.key,key);assert.equal(saved.hash,digest([key,saved.answer]));
    checkResult(before(Chess,input),saved.answer,0);
    records.push({q,result:saved.answer});
    console.log(stage,'legal verification',records.length);
  }
  return records;
}

export function replay(Chess,cases,queries,records){
  assert.deepEqual(records.map(r=>r.q),cases.filter(c=>c.high).map(c=>c.q));
  const stats=new Map();
  for(const {q,result} of records){
    assert(!stats.has(q));
    const {longest,branches}=checkResult(before(Chess,queries[q]),result,0);
    if(longest)assert(longest>1);
    stats.set(q,{longest,branches,limited:!longest&&result.passes.at(-1).stopped,
      trials:result.passes.reduce((a,t)=>a+t.trials,0)});
  }
  return stats;
}
