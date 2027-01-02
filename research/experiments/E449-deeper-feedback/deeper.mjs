import assert from 'node:assert/strict';
import {once} from 'node:events';
import {existsSync} from 'node:fs';
import {mkdir} from 'node:fs/promises';
import {Engine,engineConfig} from '../../../tools/calibration/engine.mjs';
import {validateSearch} from '../E008-human-quality-curves/code/queries.mjs';
import {json,read} from '../E281-paired-accuracy/panel.mjs';
import {digest,atomic} from '../E282-rating-models/evidence.mjs';
import {encode,decode,verifyLegal} from '../E282-rating-models/compact.mjs';

export const workers=8,budget={kind:'nodes',value:250000};
const builds={sf19:'engine/stockfish-19-lite-single.js',sf18:'engine/stockfish-nnue.js'};
export function unpack(saved,key,restricted,tag){
  const {record}=saved;
  assert.equal(saved.digest,digest([tag,record]));
  assert.equal(record.key,key);
  const x=decode(record.packed);
  if(restricted)assert.equal(x.bestmove,restricted);
  assert(Number.isSafeInteger(record.nodes)&&record.nodes>0);
  assert(Number.isSafeInteger(record.depth)&&record.depth>0);
  assert.match(record.pv,/^[0-9a-f]{64}$/);
  assert.equal(typeof record.recovered,'boolean');
  return record;
}

export function pilot(n){
  assert(Number.isInteger(n)&&n>=32);
  return new Set(Array.from({length:32},(_,i)=>Math.floor((i+.5)*n/32)));
}

export async function collect(cases,Chess,binding,root,stage){
  const configs={},summary={},results=cases.map(()=>({}));
  const stopped=()=>existsSync(root+'/pause');
  for(const [name,path] of Object.entries(builds)){
    const config=await engineConfig(path,budget);
    configs[name]=config;
    const tag=digest([binding,stage,path,config]);
    const dir=root+'/'+stage+'/'+tag;
    await mkdir(dir,{recursive:true});
    const cache=new Map();
    const pool=[];
    let fresh=0,done=0,identity;
    const started=Date.now();
    async function query(engine,history,restricted){
      const key=digest([config.majorVersion,history,restricted,budget]);
      if(!cache.has(key))cache.set(key,(async()=>{
        const file=dir+'/'+key+'.json';
        if(!existsSync(file)){
          const raw=await engine.search(history,restricted,budget);
          const v={...raw,restricted};
          validateSearch(v);
          const packed=encode(v);
          assert.deepEqual(decode(packed),{score:v.score,bestmove:v.bestmove});
          const record={key,packed,pv:digest(v.pv),depth:v.depth,nodes:v.nodes,recovered:!!v.exactRecovery};
          await atomic(file,json({record,digest:digest([tag,record])}));
          fresh++;
        }
        return unpack(await read(file),key,restricted,tag);
      })());
      return cache.get(key);
    }
    const batch=async ids=>{
      let next=0,failed=false;
      const jobs=await Promise.allSettled(pool.map(async e=>{
        try{
          while(!failed&&!stopped()&&next<ids.length){
            const i=ids[next++],{history,played,fen}=cases[i];
            const proof=[await query(e,history,null)];
            if(stopped())return;
            if(proof[0].packed[0]!==played)proof.push(await query(e,history,played));
            verifyLegal(new Chess(fen),proof.map(v=>decode(v.packed)),played);
            results[i][name]=proof;
            if(++done%100===0)console.log(stage,name,done,'of',cases.length,'new queries',fresh);
            assert(Date.now()-started<3600000);
          }
        }catch(error){failed=true;throw error;}
      }));
      const error=jobs.find(j=>j.status==='rejected');
      if(error)throw error.reason;
    };
    try{
      if(stopped())return null;
      for(let j=0;j<workers;j++)pool.push(new Engine(path));
      const ids=await Promise.all(pool.map(async e=>(await e.init(config)).identity));
      assert.equal(new Set(ids).size,1);identity=ids[0];
      const smoke=pilot(cases.length);
      const before=Date.now();
      await batch([...smoke]);
      if(stopped())return null;
      const projected=(Date.now()-before)*cases.length/smoke.size;
      console.log(stage,name,'pilot projected seconds',Math.round(projected/1000));
      assert(projected<=3600000);
      await batch(cases.map((_,i)=>i).filter(i=>!smoke.has(i)));
      if(stopped())return null;
    }finally{
      await Promise.all(pool.map(async e=>{
        if(e.child.exitCode!==null||e.child.signalCode!==null)return;
        const ended=once(e.child,'exit');e.close();await ended;
      }));
    }
    assert.equal(done,cases.length);
    const proofs=await Promise.all(cache.values());
    const recoveries=proofs.filter(v=>v.recovered).length;
    console.log(stage,name,'seconds',Math.round((Date.now()-started)/1000),'fresh',fresh,'unique',cache.size);
    summary[name]={identity,queries:cache.size,recoveries,calls:cache.size+recoveries,
      shared:results.reduce((n,r)=>n+r[name].length,0)-cache.size};
  }
  return {configs,summary,results};
}
