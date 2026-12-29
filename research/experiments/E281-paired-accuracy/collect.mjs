import {mkdir, writeFile, appendFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import os from 'node:os';
import assert from 'node:assert/strict';
import {Engine, engineConfig} from '../../../tools/calibration/engine.mjs';
import {validateSearch} from '../E008-human-quality-curves/code/queries.mjs';
import {panel,choose,collectorFiles,hash,json,ledger,study,head,fingerprints} from './panel.mjs';

const start=Date.now(), revision=head();
const out='research/runs/E281/'+revision.slice(0,12);
const {games,Chess,manifest,receipt,data:prior}=await panel('collect');
const selection=games.map(g=>choose(g,Chess));
const protocols={};
for(const [name,file,budget] of [
  ['depth18','stockfish-nnue',{kind:'depth',value:16}],
  ['nodes18','stockfish-nnue',{kind:'nodes',value:20000}],
  ['nodes19','stockfish-19-lite-single',{kind:'nodes',value:20000}],
]) {
  const path='engine/'+file+'.js', config=await engineConfig(path,budget);
  if(name==='depth18') config.options.Hash=16;
  protocols[name]={path,config,digest:hash(JSON.stringify(config)),cache:new Map(),calls:0,hits:0,used:new Map()};
}
const key=(history,move)=>JSON.stringify([history,move]);
const needed=new Set(selection.map(s=>s.history.join(' ')));
const imports={};
for(const file of Object.keys(receipt.inputHashes).filter(f=>f.endsWith('/sf18-evidence.json.gz') ||
    /\/(sf1[89]-observations|observations)\.json\.gz$/.test(f))) {
  const d=await prior.readJson(file);
  imports[file]=0;
  for(const item of d.searches||d.newSearches||[]) {
    if(!item.history || !needed.has(item.history.join(' '))) continue;
    const digest=item.configHash||d.configHash;
    const p=Object.values(protocols).find(v=>v.digest===digest);
    if(!p) continue;
    const restricted=item.restricted??item.played??null;
    const row={...item,restricted,source:file};
    validateSearch(row);
    p.cache.set(key(item.history,restricted),row);
    imports[file]++;
  }
}
const meta={revision,command:'node '+study+'/collect.mjs',node:process.version,platform:process.platform,
  arch:process.arch,cpu:os.cpus()[0].model,threads:os.availableParallelism(),admission:receipt,
  dataset:hash(json(manifest)),code:await fingerprints([...collectorFiles,'research/experiments/E008-human-quality-curves/code/queries.mjs']),
  selection:hash(JSON.stringify(selection)),imports};
await mkdir(out,{recursive:true});
await writeFile(out+'/header.json',json(meta),{flag:'wx'});
console.log('Verified',games.length,'games, imported',Object.values(imports).reduce((a,b)=>a+b,0),'matching queries');
const engines=[];
async function launch(name) {
  const p=protocols[name], e=new Engine(p.path);engines.push(e);
  const {identity}=await e.init(p.config);
  p.identity=identity;
  return {e,p};
}
async function run({e,p},index) {
  const {history,played,foil,legal}=selection[index];
  const search=async restricted=>{
    const k=key(history,restricted);
    if(!p.cache.has(k)) {
      p.cache.set(k,(async()=>{
        const result=await e.search(history,restricted,p.config.budget);
        p.calls+=result.exactRecovery?2:1;
        const row={history,restricted,...result};
        validateSearch(row);
        await appendFile(out+'/progress.jsonl',JSON.stringify({protocol:p.digest,index,row})+'\n');
        return row;
      })());
    } else p.hits++;
    const row=await p.cache.get(k);
    assert(legal.includes(row.bestmove));
    p.used.set(k,row);
    return row;
  };
  const top=await search(null);
  if(top.bestmove!==played) await search(played);
  if(top.bestmove!==foil) await search(foil);
}

try {
  const names=Object.keys(protocols);
  const pool=await Promise.all(Array.from({length:12},(_,i)=>launch(names[i%3])));
  const pilot=Date.now();
  assert(games.slice(0,12).every(g=>g.split==='train'));
  await Promise.all(pool.map(async (w,i)=>{for(let k=0;k<3;k++)await run(w,3*Math.floor(i/3)+k)}));
  const pilotMs=Date.now()-pilot;
  console.log('Training smoke',pilotMs,'ms for 12 games across 3 protocols');
  assert(pilotMs<120000,'Pilot cost check');
  // Give the slower depth protocol eight workers and each node protocol two.
  for(const i of [7,8,10,11]) {pool[i].e.close();pool[i]=await launch('depth18');}
  const progress=new Map(names.map(name=>[protocols[name],12]));
  let last=0;
  await Promise.all(pool.map(async w=>{
    while(progress.get(w.p)<games.length) {
      const i=progress.get(w.p);progress.set(w.p,i+1);
      await run(w,i);
      if(Date.now()-last>30000) {
        last=Date.now();console.log('Assigned',...progress.values(),'of',games.length,'each, seconds',Math.round((last-start)/1000));
      }
    }
  }));
  const files={}, counts={};
  for(const [name,p] of Object.entries(protocols)){
    const searches=[...p.used.entries()].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([,r])=>r);
    const bytes=Buffer.from(JSON.stringify({config:p.config,identity:p.identity,searches})+'\n');
    const compressed=gzipSync(bytes);
    const file=ledger+'/'+name+'.json.gz';
    files[file]={parents:[ledger+'/manifest.json',...new Set(searches.map(r=>r.source).filter(Boolean))],
      bytes:compressed.length,sha256:hash(compressed),uncompressedSha256:hash(bytes)};
    await writeFile(file,compressed,{flag:'wx'});
    counts[name]={requests:p.calls,unique:searches.length,reused:p.hits,prior:searches.filter(r=>r.source).length,
      recoveries:searches.filter(r=>r.exactRecovery).length};
  }
  await writeFile(ledger+'/observations.json',json({...meta,files,counts,pilotMs,ms:Date.now()-start}),{flag:'wx'});
  console.log('Complete',counts,Date.now()-start,'ms');
} finally {for(const engine of engines)engine.close();}
