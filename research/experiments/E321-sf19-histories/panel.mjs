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
import {study,ledger,frames} from './source.mjs';

const {metadata,normalize,recordsIn,tagsFor}=await import(pinned('research/fresh-format.mjs'));
export {study,ledger,band};
export const targets={general:16000,below:120,lower:0,midLow:0,midHigh:0,upper:0};
const roles=['fit','cal','test'];
export const roleFor=(i,sample)=>sample==='general'&&i%2===0?'cal':'test';
export const limits={below:Infinity,lower:Infinity,midLow:250,midHigh:200,upper:150};
const D22='research/datasets/D022-beginner-intervals';
const file=r=>ledger+'/'+r+'.json.gz',index=ledger+'/manifest.json';
export const bucket=(q,k)=>q.general<targets.general?'general':k;
export const rating=g=>g.players.find(p=>p.id===g.focal).rating;
export const side=g=>g.players.find(p=>p.id===g.focal).color;
const eligible=(g,tags)=>!['WhiteTitle','BlackTitle'].some(k=>tags[k]==='BOT')&&
  tags.Termination==='Normal'&&g.players.every(p=>p.rating<2500)&&
  Math.abs(g.players[0].rating-g.players[1].rating)<=200&&/^\d{2}:\d{2}:\d{2}$/.test(tags.UTCTime);

export function validate(group){
  assert.equal(group.length,3);
  assert(group[0].sample==='general'||group[0].sample===group[0].stratum);
  assert(roles.includes(group[0].role));
  const a=group[0],opponents=new Set();
  for(const [i,g] of group.entries()){
    for(const k of ['focal','sample','role','stratum','sourceMonth','timeControl'])assert.equal(g[k],a[k]);
    assert(g.players.some(p=>p.id===g.focal));
    opponents.add(g.players.find(p=>p.id!==g.focal).id);
    assert(!i||g.at>group[i-1].at);
  }
  assert.equal(opponents.size,3);assert.equal(a.stratum,band(rating(a)));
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
export function draw(games,role){
  const strata=quotas(),selected=[],groups=[];
  for(let i=0;i<games.length;i+=3){
    const g=games[i];
    if(g.role!==role)continue;
    const history=games.slice(i,i+3);
    if(g.sample!=='general'){
      assert(role==='test'&&g.sample==='below');
      for(const row of history)selected.push({...row,weight:0});
      continue;
    }
    strata[g.stratum]++;
    groups.push({k:hash('E321-sample:'+g.focal),history});
  }
  const picked=quotas();
  for(const {history} of groups.sort((a,b)=>compare(a.k,b.k))){
    const band=history[0].stratum,n=Math.min(limits[band],strata[band]);
    if(picked[band]>=n)continue;
    picked[band]++;
    for(const g of history)selected.push({...g,weight:strata[band]/n});
  }
  return {selected,strata,picked};
}

// Only D022's previously assigned training supplement is reused.
// Its focal accounts and all opponents remain blocked in the new frame.
async function extras({data,verifyArtifact}){
  const index=D22+'/manifest.json',file=D22+'/train.json.gz';
  const m=await read(index);
  committed(await fingerprints([index]),head());
  assert.equal(m.receipt,hash(json({...data.receipt,purpose:'collect'})));
  committed(m.code,m.revision);assert.deepEqual(m.code,await fingerprints(Object.keys(m.code)));
  const rows=JSON.parse(verifyArtifact(await readFile(file),m.files.train,file));
  assert(rows.every(g=>g.role==='train'));
  const fit=rows.filter(g=>['below','lower'].includes(g.sample)).map(g=>({...g,role:'fit',weight:1}));
  assert.equal(fit.length,1236);
  return fit;
}
async function register(replay){
  const revision=head(),start=Date.now();
  const code=await fingerprints(['research/datasets/D017-longer-history/prior.json','research/datasets/D017-longer-history/manifest.json','research/experiments/E297-longer-history/prior.mjs',ledger+'/acquisition.json',D22+'/manifest.json','research/datasets/D023-sf19-bands/manifest.json',
    'research/experiments/E318-sf19-bands/prior.mjs','research/experiments/E318-sf19-bands/panel.mjs',
    ...['panel.mjs','plan.md','source.mjs','prior.mjs'].map(k=>study+'/'+k),
    'research/experiments/E282-rating-models/panel.mjs','research/experiments/E294-decisive-mistakes/panel.mjs',
    'research/experiments/E291-error-direction/base.mjs']);
  committed(code,revision);
  const admission=await permission('collect'),{data}=admission;
  const {blockedGame,blockedPlayer}=await roster(admission);
  const counts={frames:0,complete:0,metadata:0,ineligible:0,prior:0,duplicate:0,retained:0,invalid:0,overlapSkips:0};
  const pool=new Map(),seen=new Set();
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
      const item={id,players:g.players.map(p=>({id:copy(p.id),rating:p.rating})),month,
        at:g.date+' '+tags.UTCTime,loc:{artifact,start,end},bytes:Buffer.from(bytes)};
      counts.retained++;
      for(const p of item.players){
        const k=copy(p.id+'|'+month+'|'+g.timeControl);
        if(!pool.has(k))pool.set(k,[]);
        pool.get(k).push(item);
      }
    }
    counts.frames++;
    if(counts.frames===1||counts.frames%12===0){
      const rss=process.memoryUsage().rss;
      console.log('Verified frames',counts.frames,'RSS MiB',Math.round(rss/2**20));
      assert(rss<7*2**30&&counts.retained>0);
    }
  }
  assert.equal(counts.frames,240-(await read(ledger+'/acquisition.json')).frames.filter(x=>x.skip).length);
  const candidates=[];
  for(const [k,a] of pool)if(a.length>=3)candidates.push({key:hash('E321:'+k),a,focal:k.split('|')[0]});
  pool.clear();seen.clear();
  candidates.sort((a,b)=>compare(a.key,b.key));
  const games=[],q=quotas(),people=new Set(),ids=new Set();
  for(const {a,focal} of candidates){
    if(people.has(focal))continue;
    const picked=[],opponents=new Set();
    a.sort((x,y)=>compare(x.at,y.at)||compare(x.id,y.id));
    for(const x of a){
      const other=x.players.find(p=>p.id!==focal).id;
      if(ids.has(x.id)||people.has(other)||opponents.has(other)||x.at===picked.at(-1)?.at){
        counts.overlapSkips++;continue;
      }
      const stratum=picked[0]?.stratum??band(x.players.find(p=>p.id===focal).rating);
      const sample=bucket(q,stratum);
      if(q[sample]>=targets[sample])break;
      let g;
      try{g=parse(x.bytes,x.loc,x.month)}catch{counts.invalid++;continue}
      assert.equal(g.id,x.id);assert.equal(g.at,x.at);
      picked.push({...g,focal,stratum,sample,role:roleFor(q[sample],sample)});opponents.add(other);
      if(picked.length===3){
        validate(picked);games.push(...picked);q[sample]++;people.add(focal);
        for(const p of opponents)people.add(p);
        for(const g of picked)ids.add(g.id);
        if(games.length%1200===0)console.log('Selected players',games.length/3);
        break;
      }
    }
    if(Object.keys(q).every(k=>q[k]===targets[k]))break;
  }
  assert.equal(ids.size,games.length);assert.equal(people.size,4*games.length/3);assert(q.general>0);
  assert.equal(q.general,targets.general);
  const fit=await extras(admission);
  const files={},design={};
  await mkdir(ledger,{recursive:true});
  async function save(role,rows){
    const [bytes,entry]=pack(rows);
    files[role]={...entry,games:rows.length};
    if(!replay)await writeFile(file(role),bytes,{flag:'wx'});
  }
  for(const role of ['cal','test']){
    const {selected,strata,picked}=draw(games,role);
    design[role]={strata,picked};
    await save(role,selected);
  }
  // Store membership for future exclusion even when an account was
  // enumerated but no engine work was requested for that history.
  const sorted=set=>[...set].map(id=>hash('D024:'+id)).sort();
  const [rosterBytes,excluded]=pack({people:sorted(people),games:sorted(ids)});
  if(!replay)await writeFile(file('roster'),rosterBytes,{flag:'wx'});
  await save('fit',fit);
  const inv={id:'D024',revision,code,seed:321,design,excluded,command:'node '+study+'/panel.mjs '+(replay?'replay':'register'),
    receipt:hash(json(data.receipt)),counts,quotas:q,accounts:people.size,games:games.length,
    files,node:process.version,platform:process.platform,
    durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS};
  await mkdir('research/runs/E321',{recursive:true});
  await writeFile('research/runs/E321/panel-receipt.json',json(data.receipt),{flag:'wx'});
  await writeFile(replay?'research/runs/E321/registration-replay.json':index,json(inv),{flag:'wx'});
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
  const games=[],ids=new Set(),people=new Set(),bySource=new Map();
  const replay=await read(ledger+'/registration-replay.json');
  for(const k of ['code','revision','receipt','counts','quotas','accounts','games','files','design','excluded'])
    assert.deepEqual(manifest[k],replay[k]);
  const rosterFile=file('roster');
  const reserve=JSON.parse(verifyArtifact(await readFile(rosterFile),manifest.excluded,rosterFile));
  const reservedIds=new Set(reserve.games),reservedPeople=new Set(reserve.people);
  assert.equal(reservedIds.size,manifest.games);assert.equal(reservedPeople.size,manifest.accounts);
  let checked=0;
  for(const role of purpose==='train'?['fit','cal']:purpose==='test'?['test']:roles){
    const entry=manifest.files[role],path=file(role);
    const rows=JSON.parse(verifyArtifact(await readFile(path),entry,path));
    assert.equal(rows.length,entry.games);assert(rows.every(g=>g.role===role));
    if(role==='fit'){
      assert.equal(hash(json(rows)),hash(json(await extras(base))));
      checked+=rows.length;
    }
    const q=quotas();
    let extra=0;
    for(let i=0;i<rows.length;i+=3){
      const group=rows.slice(i,i+3),[a]=group;validate(group);
      if(role!=='fit'){
        const {strata,picked}=manifest.design[role];
        if(a.sample==='general'){
          q[a.stratum]++;
          assert.equal(a.weight,strata[a.stratum]/picked[a.stratum]);
        }else{
          assert(role==='test'&&a.sample==='below'&&a.weight===0);extra++;
        }
      }
      const accounts=new Set();
      for(const g of group){
        assert.equal(g.weight,a.weight);
        assert(!ids.has(g.id));ids.add(g.id);
        for(const p of g.players)accounts.add(p.id);
        if(role==='fit')continue;
        assert(!blockedGame(g.id)&&reservedIds.has(hash('D024:'+g.id)));
        const key=g.locator.artifact;
        if(!bySource.has(key))bySource.set(key,[]);
        bySource.get(key).push(g);
      }
      assert.equal(accounts.size,4);
      for(const id of accounts){
        assert(!people.has(id));people.add(id);
        if(role!=='fit')assert(!blockedPlayer(id)&&reservedPeople.has(hash('D024:'+id)));
        else assert(blockedPlayer(id)&&!reservedPeople.has(hash('D024:'+id)));
      }
    }
    if(role!=='fit'){
      assert.deepEqual(q,manifest.design[role].picked);
      assert.equal(extra,role==='test'?manifest.quotas.below:0);
      assert.equal(Object.values(manifest.design[role].strata).reduce((a,b)=>a+b),8000);
    }
    games.push(...rows);
  }
  assert.equal(ids.size,games.length);assert.equal(people.size,4*games.length/3);
  for await(const {month,artifact,frame} of frames(data)){
    for(const g of bySource.get(artifact)??[]){
      const {start,end}=g.locator;
      const original={...g};
      for(const field of ['focal','stratum','sample','role','weight'])delete original[field];
      const rebuilt=parse(frame.subarray(start,end),{artifact,start,end},month);
      assert.equal(hash(json(rebuilt)),hash(json(original)));checked++;
    }
  }
  assert.equal(checked,games.length);
  const {Chess}=await import(pinned('lib/chess.js'));
  assert.equal(manifest.id,'D024');
  const membership=hash(json(games.map(g=>hash(json(g)))));
  return {...base,games,manifest,Chess,membership};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  assert(['register','replay'].includes(process.argv[2]));await register(process.argv[2]==='replay');
}
