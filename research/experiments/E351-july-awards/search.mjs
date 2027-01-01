import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {mkdir} from 'node:fs/promises';
import {once} from 'node:events';
import {Engine} from '../../../tools/calibration/engine.mjs';
import {validateSearch} from '../E008-human-quality-curves/code/queries.mjs';
import {read,json} from '../E281-paired-accuracy/panel.mjs';
import {atomic,digest} from '../E282-rating-models/evidence.mjs';
import {encode,decode} from '../E282-rating-models/compact.mjs';
import {classify} from '../E329-brilliant-depth/metrics.mjs';
import {sample} from '../E333-fresh-verification/metrics.mjs';
import {rating} from '../E335-peer-confirmation/panel.mjs';
import {bind,arms,affected,pilot,workClass} from '../E343-deeper-awards/selection.mjs';
import {enginePath,queryKey,inherited,checkProof} from './metrics.mjs';

export const workers=4;
const now=()=>Date.now();
async function checkpoint(file,bound,key,compute){
  if(!existsSync(file)){
    const value=await compute();
    await atomic(file,json({value,signature:digest([bound,key,value])}));
  }
  const {value,signature}=await read(file);
  assert.equal(signature,digest([bound,key,value]));
  return value;
}

export async function search({records,games,entries,configs,old,out,bound,check}){
  const start=now(),pool=[],memo=new Map(),rows=new Array(records.length);
  const work=configs.map(({budget})=>({value:budget.value,occurrences:0,unique:0,reused:0,
    newQueries:0,newRecoveries:0,newRequested:0}));
  const directory=out+'/queries';
  await mkdir(directory,{recursive:true});
  async function query(engine,history,restricted,j){
    const {budget}=configs[j],key=queryKey(history,restricted,budget.value),cost=work[j];
    cost.occurrences++;
    if(!memo.has(key))memo.set(key,(async()=>{
      cost.unique++;
      const saved=inherited(old.modern,old.legacy,history,restricted,budget.value);
      if(saved){cost.reused++;return saved;}
      const p=await checkpoint(directory+'/'+key+'.json',bound,key,async()=>{
        const result={...await engine.search(history,restricted,budget),restricted};
        validateSearch(result);
        const packed=encode(result);
        assert.deepEqual(decode(packed),{score:result.score,bestmove:result.bestmove});
        return {key,packed,pv:digest(result.pv),depth:result.depth,nodes:result.nodes,
          recovered:!!result.exactRecovery};
      });
      checkProof(p,key);
      if(restricted)assert(!p.recovered&&p.packed[0]===restricted);
      cost.newQueries++;cost.newRecoveries+=Number(p.recovered);
      cost.newRequested+=budget.value*(1+Number(p.recovered));
      return p;
    })());
    return memo.get(key);
  }

  let done=0;
  async function one(i,engine){
    check();assert(now()-start<7200000);
    const r=records[i],{index,ply,offer}=r,g=games[index];
    assert(index%3===0&&(!i||records[i-1].index<index||
      records[i-1].index===index&&records[i-1].ply<ply));
    const history=g.moves.slice(0,ply-1),played=g.moves[ply-1],pairs=[],keys=[];
    for(const j of [0,1]){
      const proof=[await query(engine,history,null,j)];
      if(proof[0].packed[0]!==played)proof.push(await query(engine,history,played,j));
      keys.push(classify(proof.map(p=>decode(p.packed)),played,offer).key);
      pairs.push(proof);
    }
    rows[i]={index,ply,game:entries[index][0],top:r.top,under:rating(g)<2000,general:g.weight>0,
      from:r.key,middle:keys[0],final:keys[1],proof:pairs[0],reference:pairs[1],voluntary:!!r.other,
      detailChanged:!!r.other&&JSON.stringify(offer)!==JSON.stringify(r.other)};
    if(++done%50===0)console.log('Verified deeper pairs',done,'/',records.length);
  }
  async function batch(order){
    let next=0,stopped=false;
    const jobs=await Promise.allSettled(pool.map(async engine=>{
      try{while(!stopped&&next<order.length)await one(order[next++],engine);}
      catch(error){stopped=true;throw error;}
    }));
    const failed=jobs.find(j=>j.status==='rejected');
    if(failed)throw failed.reason;
  }
  const pilot=sample(records.length);
  let projected;
  try{
    check();
    for(let i=0;i<workers;i++)pool.push(new Engine(enginePath));
    const identity=await Promise.all(pool.map(async e=>(await e.init(configs[0])).identity));
    assert(identity.every(s=>s===old.identity));
    await batch([...pilot]);
    projected=(now()-start)*records.length/pilot.size;
    console.log('Projected deeper seconds',Math.round(projected/1000));assert(projected<=7200000);
    await batch(records.map((_,i)=>i).filter(i=>!pilot.has(i)));
  }finally{
    await Promise.all(pool.map(async e=>{
      if(e.child.exitCode!==null||e.child.signalCode!==null)return;
      const exit=once(e.child,'exit');e.close();await exit;
    }));
  }
  assert.equal(done,records.length);
  const seen=new Map();
  const items=records.map((r,i)=>bind(r,rows[i],games[r.index],entries[r.index],games[r.index],seen));
  assert.equal(seen.size,memo.size);
  for(const [key,p] of seen)assert.deepEqual(p,await memo.get(key));
  assert(now()-start<=7200000);
  return {items,rows,work,timing:{projected,ms:now()-start}};
}

export async function awards({items,old,out,bound,book,check}){
  const start=now(),cache=old.cache,rows=new Array(items.length);
  const {reviewer}=await import('../E343-deeper-awards/review.mjs');
  const folder=out+'/app';
  await mkdir(folder,{recursive:true});
  const harness=reviewer(book,cache,old.identity);
  const groups={app:[],verify:[],recover:[]},timing={pilot:[]};
  const guard=()=>{check();assert(now()-start<2400000);};
  async function run(i){
    guard();
    const item=items[i],key=item.root;
    assert(!rows[i]);
    rows[i]=await harness.analyze(item);
    for(const k of ['fresh','checks']){
      const saved=cache[k].get(key);
      if(!saved||saved.source==='prior')continue;
      const file=folder+'/'+key+'-'+k+'.json';
      assert.deepEqual(await checkpoint(file,bound,[key,k],async()=>saved),saved);
    }
    guard();
  }
  try{
    for(const [i,item] of items.entries()){
      if(!affected(item)){await run(i);continue;}
      for(const k of ['fresh','checks']){
        const file=folder+'/'+item.root+'-'+k+'.json';
        if(!existsSync(file))continue;
        const saved=await checkpoint(file,bound,[item.root,k],()=>assert.fail());
        if(cache[k].has(item.root))assert.deepEqual(cache[k].get(item.root),saved);
        cache[k].set(item.root,saved);
      }
      groups[workClass(item,cache,harness.bookMatch(item))].push(i);
    }
    timing.projected=now()-start;
    for(const {name,count,sample} of pilot(groups)){
      const before=performance.now();
      for(const i of sample)await run(i);
      const ms=performance.now()-before;
      timing.pilot.push({name,count,n:sample.length,ms});
      timing.projected+=ms*count/sample.length;
    }
    assert(timing.projected<=2400000);
    for(const [i] of items.entries())if(!rows[i])await run(i);
  }finally{harness.close();}
  timing.ms=now()-start;
  const evidence=(k,predicate)=>[...new Set(rows.filter(predicate).map(r=>r.root))].sort().map(key=>{
    const v=cache[k].get(key);
    assert(v);
    return [key,{source:v.source==='prior'?'retained':'E351',value:v.value}];
  });
  const primary=evidence('fresh',r=>r.status?.from.requested);
  const checks=evidence('checks',r=>arms.some(k=>r.status?.[k].requested));
  const costs=a=>({distinct:a.length,reused:a.filter(([,v])=>v.source==='retained').length,
    new:a.filter(([,v])=>v.source==='E351').length});
  return {proof:{rows,primary,checks},timing,work:{primary:costs(primary),checks:costs(checks),
    recoveries:primary.filter(([,v])=>v.source==='E351'&&v.value.recovered).length}};
}
