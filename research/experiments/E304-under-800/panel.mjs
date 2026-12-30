import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {pinned,permission} from '../E284-high-ratings/source.mjs';
import {band} from '../E294-decisive-mistakes/panel.mjs';
import {clocks} from '../E282-rating-models/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {pack} from '../E291-error-direction/base.mjs';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {roster} from './prior.mjs';
import {study as prior,ledger as D18} from '../E299-independent-ranks/source.mjs';
import * as aug from '../E294-decisive-mistakes/source.mjs';
import * as jul from '../E295-recovery/source.mjs';
import * as jun from '../E296-protect-strength/source.mjs';
import * as late from '../E297-longer-history/source.mjs';
import {ledger as D19,study as E303} from '../E303-beginner-evidence/panel.mjs';
const sources=[aug,jul,jun,late];
async function* frames(data){
  const paths=new Set();
  for(const source of sources)for await(const f of source.frames(data)){
    assert(!paths.has(f.artifact));paths.add(f.artifact);
    yield f;
  }
  assert.equal(paths.size,235);
}
const study='research/experiments/E304-under-800',ledger='research/datasets/D020-under-800';

const {metadata,normalize,recordsIn,tagsFor}=await import(pinned('research/fresh-format.mjs'));
export {study,ledger,band};
export const targets={below:1600};
const file=ledger+'/test.json.gz',index=ledger+'/manifest.json';
export const bucket=(q,k)=>{assert.equal(k,'below');return k};
export const rating=g=>g.players.find(p=>p.id===g.focal).rating;
export const side=g=>g.players.find(p=>p.id===g.focal).color;
const eligible=(g,tags)=>!['WhiteTitle','BlackTitle'].some(k=>tags[k]==='BOT')&&
  tags.Termination==='Normal'&&g.players.every(p=>p.rating<2500)&&
  Math.abs(g.players[0].rating-g.players[1].rating)<=200&&/^\d{2}:\d{2}:\d{2}$/.test(tags.UTCTime);

export const choose=id=>parseInt(hash('E304-side:'+id)[0],16)%2;
const order=id=>hash('E304:'+id);
export function validate(g){
  assert.equal(g.players.length,2);
  assert.equal(g.focal,g.players[choose(g.id)].id);
  assert.equal(g.stratum,band(rating(g)));assert.equal(g.stratum,'below');
}
const quotas=()=>Object.fromEntries(Object.keys(targets).map(k=>[k,0]));
const compare=(a,b)=>a<b?-1:a>b?1:0;
function parse(bytes,loc,month){
  const g=normalize(bytes,month,loc);
  const {tags,text}=tagsFor(bytes);
  assert(eligible(g,tags));
  return {...g,at:g.date+' '+tags.UTCTime,clock:clocks(text,g.moves.length)};
}

// Retain bytes only for eligible games. Copy small IDs so the decoded
// PGN strings and complete frames can be released at each iteration.
const copy=x=>Buffer.from(x).toString();
async function register(replay){
  const revision=head(),start=Date.now();
  const code=await fingerprints(['research/datasets/D017-longer-history/prior.json','research/datasets/D017-longer-history/manifest.json','research/experiments/E297-longer-history/prior.mjs',D18+'/acquisition.json',D18+'/manifest.json',prior+'/prior.mjs',prior+'/source.mjs',E303+'/prior.mjs',E303+'/panel.mjs',D19+'/manifest.json',
    ...sources.flatMap(x=>[x.study+'/source.mjs',x.ledger+'/acquisition.json']),
    ...['panel.mjs','plan.md','prior.mjs'].map(k=>study+'/'+k),
    'research/experiments/E282-rating-models/panel.mjs','research/experiments/E294-decisive-mistakes/panel.mjs',
    'research/experiments/E291-error-direction/base.mjs']);
  committed(code,revision);
  const admission=await permission('collect'),{data}=admission;
  const {blockedGame,blockedPlayer}=await roster(admission);
  const counts={frames:0,complete:0,metadata:0,ineligible:0,prior:0,duplicate:0,outsideBand:0,retained:0,invalid:0,overlapSkips:0};
  const candidates=[],seen=new Set();
  for await(const {month,artifact,frame} of frames(data)){
    for(const {start,end} of recordsIn(frame)){
      counts.complete++;
      const bytes=frame.subarray(start,end);
      let g;
      try{g=metadata(bytes,month)}catch{counts.metadata++;continue}
      const {tags}=tagsFor(bytes);
      if(!eligible(g,tags)){counts.ineligible++;continue}
      if(blockedGame(g.id)||g.players.some(p=>blockedPlayer(p.id))){counts.prior++;continue}
      if(g.players[choose(g.id)].rating>=800){counts.outsideBand++;continue}
      if(seen.has(g.id)){counts.duplicate++;continue}
      const id=copy(g.id);seen.add(id);
      candidates.push({id,key:order(id),month,loc:{artifact,start,end},bytes:Buffer.from(bytes),
        players:g.players.map(p=>({id:copy(p.id),rating:p.rating}))});
      counts.retained++;
    }
    counts.frames++;
    if(counts.frames===1||counts.frames%12===0){
      const rss=process.memoryUsage().rss;
      console.log('Verified frames',counts.frames,'RSS MiB',Math.round(rss/2**20));
      assert(rss<7*2**30);
    }
  }
  assert.equal(counts.frames,235);
  candidates.sort((a,b)=>compare(a.key,b.key));
  const games=[],q=quotas(),people=new Set(),ids=new Set();
  for(const x of candidates){
    const p=x.players[choose(x.id)],stratum=band(p.rating),sample=bucket(q,stratum);
    if(q[sample]>=targets[sample])continue;
    if(x.players.some(y=>people.has(y.id))){counts.overlapSkips++;continue}
    let game;
    try{game=parse(x.bytes,x.loc,x.month)}catch{counts.invalid++;continue}
    assert.equal(game.id,x.id);
    const g={...game,focal:p.id,stratum,sample};
    validate(g);
    games.push(g);ids.add(g.id);q[sample]++;
    for(const y of g.players)people.add(y.id);
    if(games.length%1000===0)console.log('Selected players',games.length);
    if(Object.keys(q).every(k=>q[k]===targets[k]))break;
  }
  assert.equal(ids.size,games.length);assert.equal(people.size,2*games.length);assert(q.below>0);
  const [bytes,entry]=pack(games);
  const inv={id:'D020',revision,code,seed:304,command:'node '+study+'/panel.mjs '+(replay?'replay':'register'),
    receipt:hash(json(data.receipt)),counts,quotas:q,accounts:people.size,games:games.length,
    role:'independent test',file:entry,node:process.version,platform:process.platform,
    durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS};
  await mkdir('research/runs/E304',{recursive:true});
  await mkdir(ledger,{recursive:true});
  if(replay){
    const original=await read(index);
    for(const k of ['code','receipt','counts','quotas','accounts','games','file'])assert.deepEqual(inv[k],original[k]);
  }else await writeFile(file,bytes,{flag:'wx'});
  await writeFile('research/runs/E304/panel-receipt.json',json(data.receipt),{flag:'wx'});
  await writeFile(replay?'research/runs/E304/registration-replay.json':index,json(inv),{flag:'wx'});
  console.log(q,counts,entry.sha256,inv.durationMs);
}

export async function panel(purpose){
  assert(['collect','test'].includes(purpose));
  const base=await permission(purpose),{data,verifyArtifact}=base;
  const manifest=await read(index);
  committed(await fingerprints([index]),head());
  assert.deepEqual(manifest.code,await fingerprints(Object.keys(manifest.code)));
  committed(manifest.code,manifest.revision);
  assert.equal(manifest.receipt,hash(json({...data.receipt,purpose:'collect'})));
  const {blockedGame,blockedPlayer}=await roster(base);
  const games=JSON.parse(verifyArtifact(await readFile(file),manifest.file,file));
  const q=quotas(),ids=new Set(),people=new Set(),bySource=new Map();
  let last='';
  for(const g of games){
    validate(g);
    const key=order(g.id);
    assert(key>last);last=key;
    assert.equal(g.sample,bucket(q,g.stratum));
    assert(++q[g.sample]<=targets[g.sample]);
    assert(!ids.has(g.id)&&!blockedGame(g.id));ids.add(g.id);
    for(const {id} of g.players){
      assert(!people.has(id)&&!blockedPlayer(id));people.add(id);
    }
    const path=g.locator.artifact;
    if(!bySource.has(path))bySource.set(path,[]);
    bySource.get(path).push(g);
  }
  assert.deepEqual(q,manifest.quotas);assert.equal(ids.size,manifest.games);
  assert.equal(people.size,manifest.accounts);
  let checked=0;
  for await(const {month,artifact,frame} of frames(data)){
    for(const g of bySource.get(artifact)??[]){
      const {start,end}=g.locator;
      const {focal,stratum,sample,...original}=g;
      const rebuilt=parse(frame.subarray(start,end),{artifact,start,end},month);
      assert.equal(hash(json(rebuilt)),hash(json(original)));checked++;
    }
  }
  assert.equal(checked,games.length);
  const {Chess}=await import(pinned('lib/chess.js'));
  assert.equal(manifest.role,'independent test');
  const membership=hash(json(games.map(g=>hash(json(g)))));
  return {...base,games,manifest,Chess,membership};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  assert(['register','replay'].includes(process.argv[2]));await register(process.argv[2]==='replay');
}
