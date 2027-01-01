// E351 application replay with the extended verification deadline only.
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {mkdir} from 'node:fs/promises';
import {app} from '../../../tests/helpers/app.mjs';
import {read,json} from '../E281-paired-accuracy/panel.mjs';
import {atomic,digest} from '../E282-rating-models/evidence.mjs';
import {score} from '../E326-brilliant-verification/engine.mjs';
import {arms,affected,pilot,workClass} from '../E343-deeper-awards/selection.mjs';
import {replay} from '../E343-deeper-awards/review.mjs';
import {verify} from './verify.mjs';

const bookAt=(a,item)=>a.call('bookLookup',item.after)!==undefined;

export function reviewer(book,cache,identity) {
  const cleanups=[];
  const a=app({after:f=>cleanups.push(f)});
  a.context.__epd=book;
  a.run('CALIB=__publicCalibration; BOOK=__epd');
  assert.equal(a.run('CALIB.clsWp.good'),2);
  assert.equal(a.run('S.settings.classifyLines'),1);
  for(const name of ['paintBoard','renderBestArrow','renderReview','renderStats','renderGraph',
    'renderMoves','saveToLibrary']) a.replace(name,()=>{});
  return {close(){for(const f of cleanups) f();},
    bookMatch:item=>bookAt(a,item),
    analyze:item=>replay(item,a,cache,{score,verify,identity})};
}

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

export async function awards({items,old,out,bound,book,check}){
  const start=now(),cache=old.cache,rows=new Array(items.length);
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
