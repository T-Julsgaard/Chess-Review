import {mkdir, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {panel,hash,json,read,fingerprints,revision} from '../E281-paired-accuracy/panel.mjs';

export const study='research/experiments/E282-rating-models';
export const ledger='research/datasets/D004-rating-prefix';
const roles=['train','validation','test'];
export function ordered(items,salt) {
  return items.map(x=>[hash('E282:'+salt+':'+x.id),x]).sort(([a],[b])=>a<b?-1:a>b?1:0).map(x=>x[1]);
}
export function clocks(text,n) {
  const values=Array.from(text.matchAll(/\[%clk (\d+):(\d+):(\d+(?:\.\d+)?)\]/g),
    m=>3600*Number(m[1])+60*Number(m[2])+Number(m[3]));
  return values.length===n?values:null;
}
export async function cohort(purpose,register=false) {
  const base=await panel(purpose);
  const {metadata,normalize,recordsIn,tagsFor}=await import(pathToFileURL(resolve(
    process.env.E281_SOURCE||'scratch/verify-d001-qJi4j5','research/fresh-format.mjs')).href);
  const {data}=base, folder='research/datasets/D002-fresh-prefix/';
  const old=[...await data.readJson(folder+'games.json.gz'),...base.games];
  const prior=[...old,...await data.readJson('tools/calibration/public/dataset.json.gz')];
  const ids=new Set(prior.map(g=>g.id)), people=new Set(prior.flatMap(g=>g.players.map(p=>p.id.toLowerCase())));
  const games=[],counts={};
  for(const s of (await data.readJson(folder+'sources.json')).sources){
    const artifact=s.frames[0].artifact, frame=await data.readFrame(artifact);
    for(const g of old.filter(g=>g.sourceMonth===s.month&&g.split!=='test')){
      const {start,end}=g.locator,bytes=frame.subarray(start,end);
      assert.equal(hash(bytes),g.locator.sha256);
      games.push({...g,clock:clocks(tagsFor(bytes).text,g.moves.length),later:null});
    }
    const pool=[],byPlayer=new Map();
    const available=g=>!ids.has(g.id)&&!g.players.some(p=>people.has(p.id));
    for(const loc of recordsIn(frame)){
      const bytes=frame.subarray(loc.start,loc.end);
      let meta;
      try{meta=metadata(bytes,s.month)}catch{continue}
      if(!available(meta))continue;
      const {tags}=tagsFor(bytes);
      if([tags.WhiteTitle,tags.BlackTitle].includes('BOT')||!/^\d\d:\d\d:\d\d$/.test(tags.UTCTime))continue;
      const g={...meta,at:meta.date+' '+tags.UTCTime,bytes,locator:{artifact,...loc,sha256:hash(bytes)}};
      pool.push(g);
      for(const {id} of g.players){
        if(!byPlayer.has(id))byPlayer.set(id,[]);
        byPlayer.get(id).push(g);
      }
    }
    function index(g){
      try{
        const v=normalize(g.bytes,s.month,g.locator);
        return {...v,at:g.at,clock:clocks(g.text,v.moves.length)};
      }catch{return null}
    }
    const pairs=[],singles=[];
    for(const g of ordered(pool,'pair')){
      if(pairs.length===300)break;
      if(!available(g))continue;
      const candidates=g.players.flatMap(p=>byPlayer.get(p.id)).filter(h=>h.at>g.at&&available(h)
        &&h.players.filter(p=>g.players.some(q=>p.id===q.id)).length===1);
      if(!candidates.length)continue;
      const first=index(g);
      if(!first)continue;
      const h=ordered(candidates,'later')[0];
      const focal=h.players.find(p=>g.players.some(q=>p.id===q.id));
      const opponent=h.players.find(p=>p!==focal);
      pairs.push({...first,later:{id:h.id,at:h.at,locator:h.locator,result:h.result,
        focal:focal.id,color:focal.color,opponent}});
      ids.add(g.id);ids.add(h.id);
      for(const p of [...g.players,opponent])people.add(p.id);
    }
    for(const g of ordered(pool,'single')){
      if(singles.length===800)break;
      if(!available(g))continue;
      const first=index(g);
      if(!first)continue;
      singles.push({...first,later:null});
      ids.add(g.id);g.players.forEach(p=>people.add(p.id));
    }
    counts[s.month]={pairs:pairs.length,singles:singles.length};
    assert.deepEqual(counts[s.month],{pairs:300,singles:800},s.month+' insufficient groups '+JSON.stringify(counts[s.month]));
    for(const [a,n,v] of [[pairs,100,50],[singles,400,100]])
      ordered(a,'split').forEach((g,i)=>games.push({...g,split:roles[i<n?0:i<n+v?1:2]}));
  }
  const check=new Set(),gameIds=new Set();
  for(const g of games){
    for(const id of [g.id,...(g.later?[g.later.id]:[])]){assert(!gameIds.has(id));gameIds.add(id)}
    for(const p of [...g.players,...(g.later?[g.later.opponent]:[])]){
      assert(!check.has(p.id));check.add(p.id);
    }
    if(g.later)assert(g.later.at>g.at&&g.players.some(p=>p.id===g.later.focal));
  }
  const depth=new Set(games.filter(g=>g.later));
  for(const role of roles)ordered(games.filter(g=>!g.later&&g.split===role),'depth')
    .forEach((g,i)=>{if(i%4===0)depth.add(g)});
  for(const g of games)g.depth=depth.has(g);
  assert.deepEqual(roles.map(role=>games.filter(g=>g.split===role).length),[2850,900,1350]);
  const normalized=Buffer.from(JSON.stringify(games));
  const manifest={id:'D004',sourceIds:base.manifest.sourceIds,revision,parents:base.manifest.parents,
    parentManifests:base.receipt.manifestHashes,D003:hash(json(base.manifest)),counts,
    code:await fingerprints([study+'/panel.mjs']),games:games.length,people:check.size,depth:depth.size,
    normalized:{bytes:normalized.length,sha256:hash(normalized)}};
  if(register){
    assert.equal(purpose,'collect');
    await mkdir(ledger,{recursive:true});
    for(const [file,x] of [['manifest',manifest],['admission',base.receipt]])
      await writeFile(ledger+'/'+file+'.json',json(x),{flag:'wx'});
  }else assert.deepEqual(manifest,await read(ledger+'/manifest.json'));
  return {...base,games,d004:manifest};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {d004}=await cohort('collect',process.argv[2]==='register');
  console.log(d004.counts,d004.games,d004.depth,d004.people);
}
