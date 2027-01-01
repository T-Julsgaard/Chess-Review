import assert from 'node:assert/strict';
import {engineExpectedPoints,expectedPoints} from '../../../lib/public-scoring.js';
import {hash} from '../E281-paired-accuracy/panel.mjs';
import {decode,encode,verifyLegal} from '../E282-rating-models/compact.mjs';
import {validateSearch} from '../E008-human-quality-curves/code/queries.mjs';
import {classify} from '../E287-decision-evidence/measure.mjs';
import {cases,names,verifyLine} from '../E285-engine-performance/lines.mjs';
import {uci} from '../E294-decisive-mistakes/legal.mjs';

export const digest=x=>hash(JSON.stringify(x));
export const arms=['miss','near'];
export const each=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
const fixed=s=>expectedPoints(s,{slopePerPawn:.5});
const eps=1e-12;

export function gap(original,alt){
  const wdl=engineExpectedPoints(original.score)-engineExpectedPoints(alt.score);
  const curve=fixed(original.score)-fixed(alt.score);
  return {wdl,curve,severe:Math.min(wdl,curve)>=.30-eps,close:Math.max(Math.abs(wdl),Math.abs(curve))<=.02+eps};
}
export function pair(best,row){return best.bestmove===row.bestmove?[best]:[best,row];}
export function assess(best,original,alt,outcome){
  const delta=gap(original,alt);
  const small=r=>classify(pair(best,r),outcome).included;
  return {...delta,near:delta.close&&small(original)&&small(alt)};
}
export function pick(best,original,rows,outcome){
  const valid={miss:[],near:[]};
  const seen=new Set([original.bestmove]);
  for(const row of rows){
    assert(!seen.has(row.bestmove));seen.add(row.bestmove);
    const x=assess(best,original,row,outcome);
    if(x.severe)valid.miss.push(row.bestmove);
    if(x.near)valid.near.push(row.bestmove);
  }
  return each(arms,k=>({count:valid[k].length,move:valid[k].sort()[0]??null}));
}

export function compact(row){
  const {cp,mate,wdl}=row.score;
  if(row.rawInfo)validateSearch(row);
  const x=row.rawInfo?encode(row):[row.bestmove,cp??null,mate??null,...(wdl??[])];
  const check=decode(x);
  assert.equal(check.bestmove,row.bestmove);
  assert.equal(check.score.cp??null,cp??null);assert.equal(check.score.mate??null,mate??null);
  assert.deepEqual(check.score.wdl??[],wdl??[]);
  engineExpectedPoints(check.score);
  return x;
}
export const token=(n,nodes,history,restricted)=>digest([n,nodes,history,restricted]);
export function remember(cache,key,row){
  const value=compact(row);
  if(cache.has(key))assert.deepEqual(cache.get(key),value,'Conflicting evidence for the same query');
  else cache.set(key,value);
}
export function rootFor(Chess,line,color,at=20){
  const b=new Chess();
  let n=0,root=null;
  for(const [j,u] of line.moves.entries()){
    const legal=b._moves().map(uci).sort();
    if(b.turn()===color&&legal.length>1){
      n++;assert.equal(line.rows[j][0].bestmove,u);
      if(n===at){
        const history=line.moves.slice(0,j);
        const prefix=line.rows.slice(0,j).map(pair=>pair.map(compact));
        root={key:digest(history),history,color,legal,original:u,prefix};
      }
    }
    verifyLegal(b,line.rows[j],u);
  }
  return {root,n};
}
export function insert(map,root,i){
  const {key}=root;
  if(map.has(key))assert.deepEqual(map.get(key).root,root);
  else map.set(key,{root,scenarios:[]});
  map.get(key).scenarios.push(i);
}
export function sources(Chess,lines,id){
  const cache=new Map(),groups=new Map();
  for(const l of lines){
    const {id:ref,n,source,i}=l.signature;
    assert.equal(ref,id);assert(names.includes(n)&&names.includes(source)&&cases[i]);
    verifyLine(Chess,l,i,n===source);
    const key=[n,source,i].join('/');
    assert(!groups.has(key));groups.set(key,l);
    for(const [j,pair] of l.rows.entries())for(const [k,row] of pair.entries()){
      const restricted=k?l.moves[j]:null;
      if(row.rawInfo)assert.equal(row.restricted,restricted);
      remember(cache,token(n,20000,l.moves.slice(0,j),restricted),row);
    }
  }
  assert.equal(groups.size,96);
  const map=new Map(),missing=[],full=new Set();
  let total=0;
  for(const [i,c] of cases.entries()){
    for(const source of names)assert.deepEqual(groups.get('nodes19/'+source+'/'+i).moves,groups.get('nodes18/'+source+'/'+i).moves);
    const line=groups.get('nodes19/nodes19/'+i);
    const {root,n}=rootFor(Chess,line,c.color);
    full.add(digest(line.moves));total+=n;
    if(root)insert(map,root,i);else missing.push(i);
  }
  assert.equal(total,719);assert.equal(full.size,23);
  const roots=[...map.values()].map(({root,scenarios})=>({...root,scenarios}));
  assert.equal(roots.reduce((s,r)=>s+r.scenarios.length,0)+missing.length,cases.length);
  return {cache,roots,missing};
}

export const get=(cache,r,n,move=null,nodes=20000)=>{
  const best=cache.get(token(n,nodes,r.history,null));
  const k=move&&best?.[0]===move?null:move;
  const x=cache.get(token(n,nodes,r.history,k));
  assert(x,'Required query absent');
  assert(r.legal.includes(x[0])&&(!move||x[0]===move));
  return decode(x);
};
export function choose(roots,cache,outcome){
  return roots.map(r=>{
    const row=u=>get(cache,r,'nodes18',u);
    const alternatives=r.legal.filter(u=>u!==r.original).map(row);
    return {...r,choice:pick(row(null),row(r.original),alternatives,outcome)};
  });
}
export const phases=['screen','review','deep18','deep19'];
export function schedule(phase,roots,cache){
  assert(phases.includes(phase));
  const n=phase==='screen'||phase==='deep18'?'nodes18':'nodes19';
  const deep=phase.startsWith('deep'),nodes=deep?160000:20000;
  let reused=0,needed=0;
  const jobs=[];
  for(const [index,r] of roots.entries()){
    const selected=phase==='screen'?r.legal.filter(m=>m!==r.original):arms.map(k=>r.choice[k].move).filter(Boolean);
    const moves=deep&&selected.length?[r.original,...selected]:selected;
    assert.equal(moves.length,new Set(moves).size);
    for(const move of moves){
      assert(r.legal.includes(move));
      needed++;
      const key=token(n,nodes,r.history,move);
      if(cache.has(key)||(!deep&&get(cache,r,n).bestmove===move)){
        assert.equal(get(cache,r,n,move,nodes).bestmove,move);
        reused++;
      }else jobs.push({index,n,nodes,move,key});
    }
  }
  assert.equal(needed,reused+jobs.length);
  assert.equal(new Set(jobs.map(q=>q.key)).size,jobs.length);
  return {jobs,needed,reused,n,nodes};
}
export function admit(job,row,r,cache){
  const {n,nodes,move,key}=job;
  assert.equal(key,token(n,nodes,r.history,move));
  assert(r.legal.includes(move));
  assert.equal(row.restricted,move);assert.equal(row.bestmove,move);
  assert(!row.exactRecovery&&!cache.has(key));
  validateSearch(row);
  remember(cache,key,row);
}
