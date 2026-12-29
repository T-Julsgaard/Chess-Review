import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {cohort,clocks} from '../E282-rating-models/panel.mjs';
import {hash,json,read,fingerprints,head} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';

export const study='research/experiments/E283-performance-review',ledger='research/datasets/D005-performance-review';
export async function fresh(purpose,register=false){
  const base=await cohort(purpose);
  const {metadata,normalize,recordsIn,tagsFor}=await import(pathToFileURL(resolve(
    process.env.E281_SOURCE||'scratch/verify-d001-qJi4j5','research/fresh-format.mjs')).href);
  const {data}=base,folder='research/datasets/D002-fresh-prefix/';
  const prior=[...await data.readJson('tools/calibration/public/dataset.json.gz'),
    ...await data.readJson(folder+'games.json.gz')];
  const root=resolve(process.env.E281_SOURCE||'scratch/verify-d001-qJi4j5');
  const {selectCohort}=await import(pathToFileURL(resolve(root,'research/fresh-format.mjs')).href);
  const frames=[];
  for(const s of (await data.readJson(folder+'sources.json')).sources){
    const name=s.frames[0].artifact;
    frames.push({name,month:s.month,decoded:await data.readFrame(name)});
  }
  const {games:d003}=selectCohort(frames,{gameIds:prior.map(g=>g.id),
    playerIds:prior.flatMap(g=>g.players.map(p=>p.id.toLowerCase()))},600);
  assert.equal(hash(JSON.stringify(d003)),base.manifest.normalized.sha256);
  const banned=new Set(),ids=new Set();
  for(const g of [...prior,...base.games,...d003]){
    ids.add(g.id);for(const p of g.players)banned.add(p.id.toLowerCase());
    if(g.later){ids.add(g.later.id);banned.add(g.later.opponent.id)}
  }
  const games=[],counts={};
  for(const s of (await data.readJson(folder+'sources.json')).sources){
    const artifact=s.frames[0].artifact,frame=await data.readFrame(artifact),pool=[];
    for(const loc of recordsIn(frame)){
      const bytes=frame.subarray(loc.start,loc.end);
      let meta;
      try{meta=metadata(bytes,s.month)}catch{continue}
      const {tags}=tagsFor(bytes);
      if([tags.WhiteTitle,tags.BlackTitle].includes('BOT'))continue;
      pool.push({meta,loc,bytes,key:hash('E283:'+meta.id)});
    }
    pool.sort((a,b)=>a.key<b.key?-1:1);
    const high=item=>Math.max(...item.meta.players.map(p=>p.rating));
    function select(name,limit,items){
      let n=0;
      for(const {meta,bytes,loc} of items){
        if(ids.has(meta.id)||meta.players.some(p=>banned.has(p.id)))continue;
        let g;
        try{g=normalize(bytes,s.month,{artifact,...loc})}catch{continue}
        ids.add(g.id);g.players.forEach(p=>banned.add(p.id));
        games.push({...g,clock:clocks(meta.text,g.moves.length),stratum:name,split:'test'});
        if(++n===limit)break;
      }
      return n;
    }
    const ordinary=select('ordinary',100,pool);
    assert.equal(ordinary,100);
    const upper=select('upper',20,pool.filter(x=>high(x)>=2200).sort((a,b)=>Number(high(b)>=2500)-Number(high(a)>=2500)));
    const lower=select('lower',20,pool.filter(x=>x.meta.players.some(p=>p.rating<1000)));
    counts[s.month]={ordinary,upper,lower};
  }
  assert.equal(new Set(games.flatMap(g=>g.players.map(p=>p.id))).size,games.length*2);
  const code=await fingerprints([study+'/fresh.mjs',study+'/plan.md']);
  committed(code,head());
  const manifest={id:'D005',sourceIds:base.d004.sourceIds,parents:base.d004.parents,
    D004:hash(json(base.d004)),code,counts,games:games.length,sha256:hash(JSON.stringify(games))};
  if(register){
    assert.equal(purpose,'collect');
    await mkdir(ledger,{recursive:true});
    for(const [name,value] of [['manifest',manifest],['admission',base.receipt]])
      await writeFile(ledger+'/'+name+'.json',json(value),{flag:'wx'});
  }else assert.deepEqual(manifest,await read(ledger+'/manifest.json'));
  return {base,games,manifest};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {manifest}=await fresh('collect',process.argv[2]==='register');
  console.log(manifest.counts,manifest.games);
}
