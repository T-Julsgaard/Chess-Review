import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {decode,verifyLegal} from '../E282-rating-models/compact.mjs';
import {digest} from '../E282-rating-models/evidence.mjs';
import {classify} from '../E329-brilliant-depth/metrics.mjs';
import {band} from '../E334-fresh-brilliant-labels/selection.mjs';

export const arms=['from','middle','final'];
export const id=r=>r.index+'/'+r.ply;
export const rootKey=(initialFen,moves)=>digest([initialFen,moves]);
export const eligible=k=>k==='ordinary'||k==='decisive';
export const selected=r=>eligible(r.key)||r.key==='near';
export const affected=item=>new Set(arms.map(k=>item.pairs[k].route)).size>1;

// Under the fixed one-line policy every decisive request is a played
// top move. Verification distinguishes a CP win from each exact mate.
export function route(key,best) {
  if(key!=='decisive') return key==='ordinary'?'direct':'reject';
  assert(best.mate>0||best.cp>=500);
  return best.mate>0?'mate'+best.mate:'win';
}

function proofPair(proof,history,played,value,seen) {
  assert(proof.length===1||proof.length===2);
  return proof.map((p,j)=>{
    assert.equal(p.key,digest([history,j?played:null,{kind:'nodes',value}]));
    assert(Number.isSafeInteger(p.nodes)&&p.nodes>0&&Number.isSafeInteger(p.depth)&&p.depth>0);
    assert.match(p.pv,/^[a-f0-9]{64}$/);
    assert.equal(typeof p.recovered,'boolean');
    if(j) assert(!p.recovered);
    if(seen.has(p.key)) assert.deepEqual(seen.get(p.key),p);
    else seen.set(p.key,p);
    return decode(p.packed);
  });
}

export function bind(record,row,g,entry,first,seen) {
  const {index,ply,offer}=record;
  assert.equal(id(record),id(row));
  assert(selected(record)&&offer&&g.role==='test'&&first.role==='test'&&first.focal===g.focal);
  assert(g.sample===first.sample&&g.weight===first.weight);
  assert(g.sample==='general'?g.weight>=1:g.sample==='below'&&g.weight===0);
  const focal=game=>game.players.find(p=>p.id===game.focal);
  const y=focal(first).rating;
  assert(y>0&&y<2500);
  assert.equal(row.general,g.weight>0);
  assert.equal(row.under,y<2000);
  assert.equal(row.voluntary,!!record.other);
  assert.equal(row.detailChanged,!!record.other&&JSON.stringify(offer)!==JSON.stringify(record.other));
  assert.equal(entry[0],digest(g));
  assert.equal(row.game,entry[0]);
  assert(ply>=2&&ply<=g.moves.length&&entry[1].length===g.moves.length);
  assert.equal(row.from,record.key);
  assert.equal(row.top,record.top);
  const b=new Chess(),initial=b.fen(),moves=g.moves.slice(0,ply);
  const history=moves.slice(0,-1),played=moves.at(-1);
  let prior;
  for(const uci of history) {
    prior=b.fen();
    assert.equal(b.move(uci).lan,uci);
  }
  assert.equal(b.turn(),focal(g).color);
  assert.equal(b.isCheck(),record.check);
  assert(b._moves().length>1);
  const before=b.fen(),pairs={};
  for(const arm of arms) {
    const proof=arm==='middle'?row.proof:arm==='final'?row.reference:null;
    const pair=proof?proofPair(proof,history,played,arm==='middle'?200000:1000000,seen):
      entry[1][ply-1].map(decode);
    assert.equal(!!proof,arm!=='from');
    verifyLegal(new Chess(before),pair,played);
    const {key,top}=classify(pair,played,offer);
    assert.equal(key,row[arm]);
    if(arm==='from') assert.equal(top,row.top);
    const {bestmove,score}=pair[0],playedScore=pair.at(-1).score;
    // E333's validateSearch checked exactness and pv.split(' ')[0]
    // against this bestmove. There is no retained continuation to append.
    const lines=proof?[{multipv:1,depth:proof[0].depth,pv:bestmove,score,bound:'exact'}]:[];
    pairs[arm]={key,top,route:route(key,score),
      root:{bestmove,score,playedScore,lines,calibration:{build:'sf19lite'}}};
  }
  const after=b.move(played).after;
  const meta={index,ply,under:row.under,general:row.general,band:band(y),top:row.top,
    voluntary:row.voluntary,from:row.from,middle:row.middle,final:row.final};
  return {meta,offer,pairs,initial,prior,before,after,played,moves,root:rootKey(initial,history)};
}

export function workClass(item,cache,bookMatch) {
  if(bookMatch||!arms.some(k=>item.pairs[k].key==='decisive')) return 'app';
  if(item.pairs.from.key==='decisive'&&!cache.fresh.has(item.root)) return 'recover';
  return cache.checks.has(item.root)?'app':'verify';
}

export function pilot(groups) {
  return Object.entries(groups).map(([name,indices])=>{
    const n=Math.min(6,indices.length);
    const sample=Array.from({length:n},(_,i)=>indices[Math.floor((i+.5)*indices.length/n)]);
    return {name,count:indices.length,sample};
  }).filter(r=>r.count);
}
