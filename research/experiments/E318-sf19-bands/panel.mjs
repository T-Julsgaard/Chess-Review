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
import {study as prior,ledger as D22,frames} from '../E317-beginner-intervals/source.mjs';
const study='research/experiments/E318-sf19-bands',ledger='research/datasets/D023-sf19-bands';

const {metadata,normalize,recordsIn,tagsFor}=await import(pinned('research/fresh-format.mjs'));
export {study,ledger,band};
export const targets={general:2200,below:1350,lower:850,midLow:0,midHigh:0,upper:0};
export const roleFor=(sample,i)=>sample==='general'?(i%11<5?'cal':'test'):(i%5<3?'fit':'test');
export const roles=['fit','cal','test'];
const file=r=>ledger+'/'+r+'.json.gz',index=ledger+'/manifest.json';
export const bucket=(q,k)=>q.general<targets.general?'general':k;
export const rating=g=>g.players.find(p=>p.id===g.focal).rating;
export const side=g=>g.players.find(p=>p.id===g.focal).color;
const eligible=(g,tags)=>!['WhiteTitle','BlackTitle'].some(k=>tags[k]==='BOT')&&
  tags.Termination==='Normal'&&g.players.every(p=>p.rating<2500)&&
  Math.abs(g.players[0].rating-g.players[1].rating)<=200&&/^\d{2}:\d{2}:\d{2}$/.test(tags.UTCTime);

export const choose=id=>parseInt(hash('E318-side:'+id)[0],16)%2;
const order=id=>hash('E318:'+id);
export function validate(g){
  assert.equal(g.players.length,2);
  assert(g.sample==='general'||g.sample===g.stratum);
  assert(roles.includes(g.role));
  assert(g.role!=='fit'||['below','lower'].includes(g.sample));
  assert(g.role!=='cal'||g.sample==='general');
  assert.equal(g.focal,g.players[choose(g.id)].id);
  assert.equal(g.stratum,band(rating(g)));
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
  const code=await fingerprints(['research/datasets/D017-longer-history/prior.json','research/datasets/D017-longer-history/manifest.json','research/experiments/E297-longer-history/prior.mjs',D22+'/acquisition.json',D22+'/manifest.json',prior+'/prior.mjs',prior+'/source.mjs',prior+'/panel.mjs',
    ...['panel.mjs','plan.md','prior.mjs'].map(k=>study+'/'+k),
    'research/experiments/E282-rating-models/panel.mjs','research/experiments/E294-decisive-mistakes/panel.mjs',
    'research/experiments/E291-error-direction/base.mjs']);
  committed(code,revision);
  const admission=await permission('collect'),{data}=admission;
  const {blockedGame,blockedPlayer}=await roster(admission);
  const counts={frames:0,complete:0,metadata:0,ineligible:0,prior:0,duplicate:0,retained:0,invalid:0,overlapSkips:0};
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
      assert(rss<7*2**30&&counts.retained>0);
    }
  }
  assert.equal(counts.frames,209);
  candidates.sort((a,b)=>compare(a.key,b.key));
  const games=[],q=quotas(),people=new Set(),ids=new Set();
  for(const x of candidates){
    const p=x.players[choose(x.id)],stratum=band(p.rating),sample=bucket(q,stratum);
    if(q[sample]>=targets[sample])continue;
    if(x.players.some(y=>people.has(y.id))){counts.overlapSkips++;continue}
    let game;
    try{game=parse(x.bytes,x.loc,x.month)}catch{counts.invalid++;continue}
    assert.equal(game.id,x.id);
    const g={...game,focal:p.id,stratum,sample,role:roleFor(sample,q[sample])};
    validate(g);
    games.push(g);ids.add(g.id);q[sample]++;
    for(const y of g.players)people.add(y.id);
    if(games.length%1000===0)console.log('Selected players',games.length);
    if(Object.keys(q).every(k=>q[k]===targets[k]))break;
  }
  assert.equal(ids.size,games.length);assert.equal(people.size,2*games.length);assert(q.general>0);
  const files={};
  await mkdir(ledger,{recursive:true});
  for(const role of roles){
    const rows=games.filter(g=>g.role===role),[bytes,entry]=pack(rows);
    files[role]={...entry,games:rows.length};
    if(!replay)await writeFile(file(role),bytes,{flag:'wx'});
  }
  const inv={id:'D023',revision,code,seed:318,command:'node '+study+'/panel.mjs '+(replay?'replay':'register'),
    receipt:hash(json(data.receipt)),counts,quotas:q,accounts:people.size,games:games.length,
    files,node:process.version,platform:process.platform,
    durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS};
  await mkdir('research/runs/E318',{recursive:true});
  await mkdir(ledger,{recursive:true});
  await writeFile('research/runs/E318/panel-receipt.json',json(data.receipt),{flag:'wx'});
  await writeFile(replay?'research/runs/E318/registration-replay.json':index,json(inv),{flag:'wx'});
  console.log(q,counts,inv.games,inv.durationMs);
}

export async function panel(purpose){
  assert(['collect','train','test'].includes(purpose));
  const base=await permission(purpose),{data,verifyArtifact}=base;
  const manifest=await read(index);
  committed(await fingerprints([index]),head());
  assert.deepEqual(manifest.code,await fingerprints(Object.keys(manifest.code)));
  committed(manifest.code,manifest.revision);
  assert.equal(manifest.receipt,hash(json({...data.receipt,purpose:'collect'})));
  const {blockedGame,blockedPlayer}=await roster(base);
  const games=[],expected=quotas();
  const replay=await read(ledger+'/registration-replay.json');
  for(const k of ['code','revision','receipt','counts','quotas','accounts','games','files'])assert.deepEqual(manifest[k],replay[k]);
  for(const role of purpose==='train'?['fit','cal']:purpose==='test'?['test']:roles){
    const entry=manifest.files[role],path=file(role);
    const rows=JSON.parse(verifyArtifact(await readFile(path),entry,path));
    assert.equal(rows.length,entry.games);
    assert(rows.every(g=>g.role===role));
    const q=quotas();
    for(const g of rows)q[g.sample]++;
    for(const [k,n] of Object.entries(manifest.quotas)){
      assert(n<=targets[k]);
      assert.equal(q[k],Array.from({length:n},(_,i)=>roleFor(k,i)).filter(r=>r===role).length);
      expected[k]+=q[k];
    }
    games.push(...rows);
  }
  const q=quotas(),ids=new Set(),people=new Set(),bySource=new Map();
  const last={};
  for(const g of games){
    validate(g);
    const key=order(g.id);
    assert(key>(last[g.role]||''));last[g.role]=key;
    assert(++q[g.sample]<=targets[g.sample]);
    assert(!ids.has(g.id)&&!blockedGame(g.id));ids.add(g.id);
    for(const {id} of g.players){
      assert(!people.has(id)&&!blockedPlayer(id));people.add(id);
    }
    const path=g.locator.artifact;
    if(!bySource.has(path))bySource.set(path,[]);
    bySource.get(path).push(g);
  }
  assert.deepEqual(q,expected);assert.equal(ids.size,games.length);
  assert.equal(people.size,2*games.length);
  let checked=0;
  for await(const {month,artifact,frame} of frames(data)){
    for(const g of bySource.get(artifact)??[]){
      const {start,end}=g.locator;
      const original={...g};
      for(const field of ['focal','stratum','sample','role'])delete original[field];
      const rebuilt=parse(frame.subarray(start,end),{artifact,start,end},month);
      assert.equal(hash(json(rebuilt)),hash(json(original)));checked++;
    }
  }
  assert.equal(checked,games.length);
  const {Chess}=await import(pinned('lib/chess.js'));
  assert.equal(manifest.id,'D023');
  const membership=hash(json(games.map(g=>hash(json(g)))));
  return {...base,games,manifest,Chess,membership};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  assert(['register','replay'].includes(process.argv[2]));await register(process.argv[2]==='replay');
}
