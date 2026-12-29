import {readFile,writeFile,rename,statfs} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';
import {gzipSync,gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {engineConfig} from '../../../tools/calibration/engine.mjs';
import {validateSearch} from '../E008-human-quality-curves/code/queries.mjs';
import {hash,json,read,study as previous,ledger as d003} from '../E281-paired-accuracy/panel.mjs';
import {ordered} from './panel.mjs';

export const root='research/runs/E282/collection-v1';
export const names=['nodes19','nodes18','depth18'];
export const digest=x=>hash(JSON.stringify(x));
export async function configs(){
  const protocols={};
  for(const name of names){
    const path='engine/'+(name==='nodes19'?'stockfish-19-lite-single':'stockfish-nnue')+'.js';
    const config=await engineConfig(path,name==='depth18'?{kind:'depth',value:16}:{kind:'nodes',value:20000});
    if(name==='depth18')config.options.Hash=16;
    protocols[name]={path,config,digest:digest(config)};
  }
  return protocols;
}
export function queue(games,name){
  return ['train','validation','test'].flatMap(role=>ordered(
    games.filter(g=>g.split===role&&(name!=='depth18'||g.depth)),'jobs'));
}
export async function atomic(path,bytes){
  const tmp=path+'.'+process.pid+'.tmp';
  await writeFile(tmp,bytes,{flush:true});
  for(let i=0;;i++){
    try{return await rename(tmp,path)}
    catch(e){if(i>=10||!['EBUSY','EPERM','EACCES'].includes(e.code))throw e;await delay(60)}
  }
}
export async function space(){
  const {bavail,bsize}=await statfs(root);
  return bavail*bsize;
}
const key=(history,restricted)=>history.join(' ')+'|'+(restricted||'');
export async function imports(base,protocols){
  const inv=await read(d003+'/observations.json'),whole=await read(previous+'/whole.json');
  assert.equal(inv.dataset,hash(json(base.manifest)));
  assert.equal(whole.registered,hash(json(inv)));
  assert.deepEqual(inv.admission,base.receipt);
  assert.deepEqual(whole.admission,base.receipt);
  const files={...inv.files,...whole.files};
  const caches=Object.fromEntries(names.map(n=>[n,new Map()]));
  for(const file of [...Object.keys(inv.imports),...Object.keys(files)]){
    const d=files[file]?JSON.parse(base.verifyArtifact(await readFile(file),files[file],file)):await base.data.readJson(file);
    const configHash=files[file]?digest(d.config):d.configHash;
    for(const item of d.searches||d.newSearches||[]){
      const name=names.find(n=>protocols[n].digest===(item.configHash||configHash));
      if(!name||!item.history)continue;
      const {history,played,...row}=item;
      row.restricted=item.restricted??played??null;
      row.source=file;
      validateSearch(row);
      caches[name].set(key(history,row.restricted),row);
    }
  }
  return {caches,parents:[hash(json(inv)),hash(json(whole))]};
}
// Keep all and only repeated prefixes in the new cache. Prefixes that
// occur more than once must be shared with a neighbor in lexical order.
export function sharedPrefixes(games){
  const paths=games.map(g=>g.moves.join(' ')).sort(),shared=new Set();
  for(let i=1;i<paths.length;i++){
    const a=paths[i-1].split(' '),b=paths[i].split(' ');
    for(let j=0;j<Math.min(a.length,b.length);j++){
      shared.add(a.slice(0,j).join(' '));
      if(a[j]!==b[j])break;
    }
  }
  return shared;
}
export function unpack(bytes,expected){
  const {payload,sha256}=JSON.parse(gunzipSync(bytes));
  assert.equal(digest(payload),sha256,'Checkpoint checksum mismatch');
  assert.deepEqual(payload.signature,expected);
  return payload;
}
export function pack(payload){
  return gzipSync(JSON.stringify({payload,sha256:digest(payload)}));
}
export function validate(payload,g,cache,shared){
  assert.equal(payload.rows.length,g.moves.length);
  for(const [i,rows] of payload.rows.entries()){
    const top=rows[0],played=g.moves[i];
    assert.equal(top.restricted,null);
    assert.equal(rows.length,played===top.bestmove?1:2);
    if(rows.length===2)assert.equal(rows[1].restricted,played);
    const prefix=g.moves.slice(0,i).join(' ');
    for(const row of rows){
      validateSearch(row);
      if(cache&&shared.has(prefix))cache.set(prefix+'|'+(row.restricted||''),row);
    }
  }
}
export async function searchGame(engine,g,p,cache,shared,signature,stopping){
  const start=performance.now(),rows=[];
  let calls=0,hits=0;
  for(let i=0;i<g.moves.length;i++){
    if(stopping())return null;
    const history=g.moves.slice(0,i),played=g.moves[i];
    async function lookup(restricted){
      const k=key(history,restricted);
      if(cache.has(k)){hits++;return cache.get(k)}
      const pending=engine.search(history,restricted,p.config.budget).then(result=>{
        calls+=result.exactRecovery?2:1;
        const row={...result,restricted};
        validateSearch(row);
        return row;
      });
      if(shared.has(history.join(' ')))cache.set(k,pending);
      return pending;
    }
    const best=await lookup(null);
    rows.push(played===best.bestmove?[best]:[best,await lookup(played)]);
  }
  return {signature,rows,calls,hits,workerMs:Math.round(performance.now()-start)};
}
export function projection(totals){
  let hours=0,bytes=0;
  for(const {workerMs,compressed,plies,totalPlies} of Object.values(totals)){
    assert(plies>0);
    hours+=workerMs*totalPlies/plies/12/3600000;
    bytes+=compressed*totalPlies/plies;
  }
  return {hours,bytes:Math.ceil(bytes),pass:hours<=36&&bytes<=4*2**30};
}
