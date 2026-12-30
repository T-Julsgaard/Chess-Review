import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {pinned,permission,ledger as D6} from '../E284-high-ratings/source.mjs';
import {panel as priorPanel,ledger as D15,study as E295} from '../E295-recovery/panel.mjs';
import {validate,band} from '../E294-decisive-mistakes/panel.mjs';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {clocks} from '../E282-rating-models/panel.mjs';

import {study,ledger,frames as sourceFrames} from './source.mjs';
export {study,ledger};
const training=ledger+'/calibrate.json.gz',file=ledger+'/test.json.gz',index=ledger+'/manifest.json';
const {metadata,normalize,recordsIn,tagsFor}=await import(pinned('research/fresh-format.mjs'));
export const targets={calibrate:600,general:200,below:70,lower:50,midLow:40,midHigh:20,upper:0};
export {band};
export function bucket(quotas,stratum){
  if(quotas.calibrate<targets.calibrate)return 'calibrate';
  return quotas.general<targets.general?'general':stratum;
}
async function exclusions(purpose){
  const july=await priorPanel(purpose),recent=july.prior,last=recent.prior,prior=last.prior;
  const {data,roster}=prior.prior,people=new Set(),ids=new Set();
  const manifest=await read(D6+'/manifest.json');
  assert.equal(hash(json(manifest)),prior.manifest.parentD006);
  function ban(g){ids.add(g.id);for(const p of g.players)people.add(p.id.toLowerCase())}
  for(const g of [...prior.games,...prior.prior.games,...prior.prior.fit,...prior.prior.prior.games,...prior.prior.prior.prior.prior.games,
    ...prior.prior.prior.prior.games,...Object.values(roster).flat()])ban(g);
  for(const g of await data.readJson('tools/calibration/public/dataset.json.gz'))ban(g);
  for(const s of (await data.readJson('research/datasets/D002-fresh-prefix/sources.json')).sources){
    const frame=await data.readFrame(s.frames[0].artifact);
    for(const {start,end} of recordsIn(frame)){
      let g;
      try{g=metadata(frame.subarray(start,end),s.month)}catch{continue}
      ban(g);
    }
  }
  assert.equal(people.size,prior.manifest.counts.priorPlayers+prior.manifest.accounts);
  assert.equal(ids.size,prior.manifest.counts.priorGames+prior.manifest.games);
  last.games.forEach(ban);
  assert.equal(people.size,last.manifest.counts.priorPlayers+last.manifest.accounts);
  assert.equal(ids.size,last.manifest.counts.priorGames+last.manifest.games);
  recent.games.forEach(ban);
  assert.equal(people.size,recent.manifest.counts.priorPlayers+recent.manifest.accounts);
  assert.equal(ids.size,recent.manifest.counts.priorGames+recent.manifest.games);
  july.games.forEach(ban);
  assert.equal(people.size,july.manifest.counts.priorPlayers+july.manifest.accounts);
  assert.equal(ids.size,july.manifest.counts.priorGames+july.manifest.games);
  return {...july,prior:july,manifest,ban,people,ids};
}
function eligible(g,tags){
  const [a,b]=g.players;
  return ![tags.WhiteTitle,tags.BlackTitle].includes('BOT')&&tags.Termination==='Normal'&&
    Math.max(a.rating,b.rating)<2500&&Math.abs(a.rating-b.rating)<=200;
}
function parse(frame,loc,month){
  const bytes=frame.subarray(loc.start,loc.end);
  const g=normalize(bytes,month,loc);
  return {...g,clock:clocks(tagsFor(bytes).text,g.moves.length)};
}
async function register(){
  const start=Date.now(),revision=head(),code=await fingerprints([study+'/plan.md',study+'/panel.mjs',
    study+'/source.mjs',ledger+'/acquisition.json',E295+'/panel.mjs',D15+'/manifest.json',D6+'/manifest.json','research/experiments/E282-rating-models/panel.mjs']);
  committed(code,revision);
  const {data,manifest,ban,people,ids}=await exclusions('collect');
  const counts={priorPlayers:people.size,priorGames:ids.size,complete:0,metadata:0,ineligible:0,
    prior:0,duplicate:0,invalid:0,overlapSkips:0};
  const frames=new Map(),pool=new Map(),seen=new Set();
  for await(const {month,artifact,frame} of sourceFrames(data)){
      frames.set(artifact,frame);
      for(const {start,end} of recordsIn(frame)){
        counts.complete++;
        const bytes=frame.subarray(start,end);
        let g;
        try{g=metadata(bytes,month)}catch{counts.metadata++;continue}
        if(ids.has(g.id)||g.players.some(p=>people.has(p.id))){counts.prior++;continue}
        const {tags}=tagsFor(bytes);
        if(!eligible(g,tags)||!/^\d{2}:\d{2}:\d{2}$/.test(tags.UTCTime)){
          counts.ineligible++;continue;
        }
        if(seen.has(g.id)){counts.duplicate++;continue}
        seen.add(g.id);
        const item={id:g.id,players:g.players,month,at:g.date+' '+tags.UTCTime,
          loc:{artifact,start,end}};
        for(const p of g.players){
          const k=[p.id,month,g.timeControl].join('|');
          if(!pool.has(k))pool.set(k,[]);
          pool.get(k).push(item);
        }
      }
    if(frames.size%6===0)console.log('Checked',frames.size,'frames');
  }
  const groups=[];
  for(const [k,a] of pool)if(a.length>=3)groups.push({key:hash('E296:'+k),a,focal:k.split('|')[0]});
  groups.sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0);
  const games=[],quotas=Object.fromEntries(Object.keys(targets).map(k=>[k,0]));
  for(const {a,focal} of groups){
    if(people.has(focal))continue;
    const picked=[],opponents=new Set();
    a.sort((x,y)=>x.at.localeCompare(y.at,'en')||x.id.localeCompare(y.id,'en'));
    for(const x of a){
      const other=x.players.find(p=>p.id!==focal).id;
      if(ids.has(x.id)||people.has(other)||opponents.has(other)||x.at===picked.at(-1)?.at){
        counts.overlapSkips++;continue;
      }
      const stratum=picked[0]?.stratum??band(x.players.find(p=>p.id===focal).rating);
      const sample=bucket(quotas,stratum);
      if(quotas[sample]>=targets[sample])break;
      let g;
      try{g=parse(frames.get(x.loc.artifact),x.loc,x.month)}
      catch{counts.invalid++;continue}
      assert.equal(x.id,g.id);opponents.add(other);
      picked.push({...g,at:x.at,split:sample==='calibrate'?'calibrate':'test',focal,stratum,sample});
      if(picked.length===3){
        validate(picked);games.push(...picked);picked.forEach(ban);quotas[sample]++;break;
      }
    }
    if(Object.keys(targets).every(k=>targets[k]===quotas[k]))break;
  }
  console.log({quotas,counts});
  const accounts=4*games.length/3;
  assert(games.length&&people.size-counts.priorPlayers===accounts);
  assert.equal(quotas.calibrate,targets.calibrate);
  assert.equal(quotas.general,targets.general);
  const files={},archives=[];
  for(const [role,path] of [['calibrate',training],['test',file]]){
    const members=games.filter(g=>g.split===role);
    const bytes=Buffer.from(JSON.stringify(members)),compressed=gzipSync(bytes);
    files[path]={kind:'games',role,games:members.length,parents:[...new Set(members.map(g=>g.locator.artifact))].sort(),
      sha256:hash(compressed),bytes:compressed.length,uncompressedSha256:hash(bytes)};
    archives.push([path,compressed]);
  }

  const result={id:'D016',revision,code,command:'node '+study+'/panel.mjs register',seed:296,
    parentD015:hash(json(await read(D15+'/manifest.json'))),
    sourceIds:manifest.sourceIds,parentD006:hash(json(manifest)),admission:hash(json(data.receipt)),counts,quotas,
    games:games.length,accounts,durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS,
    files};
  await mkdir(ledger,{recursive:true});
  for(const [f,b] of [...archives,[ledger+'/admission.json',json(data.receipt)],[index,json(result)]])
    await writeFile(f,b,{flag:'wx'});
}
export async function panel(purpose){
  assert(['collect','test'].includes(purpose));
  const {prior,manifest:parent,people,ids,ban,Chess,data,verifyArtifact}=await exclusions(purpose);
  const manifest=await read(index);
  committed(await fingerprints([index]),head());
  assert.deepEqual(manifest.code,await fingerprints(Object.keys(manifest.code)));
  committed(manifest.code,manifest.revision);
  assert.equal(manifest.admission,hash(json({...data.receipt,purpose:'collect'})));
  assert.equal(manifest.parentD006,hash(json(parent)));
  assert.equal(manifest.parentD015,hash(json(prior.manifest)));
  assert.equal(people.size,manifest.counts.priorPlayers);assert.equal(ids.size,manifest.counts.priorGames);
  const games=[];
  for(const path of [training,file])games.push(...JSON.parse(verifyArtifact(await readFile(path),manifest.files[path],path)));
  assert.equal(games.length,manifest.games);
  const quotas=Object.fromEntries(Object.keys(targets).map(k=>[k,0]));
  for(let i=0;i<games.length;i+=3){
    const group=games.slice(i,i+3);validate(group);
    for(const g of group)assert(!ids.has(g.id)&&g.players.every(p=>!people.has(p.id)));
    const sample=bucket(quotas,group[0].stratum);
    assert(group.every(g=>g.sample===sample));
    assert(++quotas[sample]<=targets[sample]);
    group.forEach(ban);
  }
  assert.equal(ids.size-manifest.counts.priorGames,games.length);
  let checked=0;
  for await(const {artifact,frame} of sourceFrames(data)){
    for(const g of games.filter(g=>g.locator.artifact===artifact)){
      const {stratum,split,at,focal,sample,...rest}=g;
      assert.equal(split,sample==='calibrate'?'calibrate':'test');assert.deepEqual(parse(frame,g.locator,g.sourceMonth),rest);
      const {tags}=tagsFor(frame.subarray(g.locator.start,g.locator.end));
      assert(eligible(g,tags));assert.equal(at,g.date+' '+tags.UTCTime);checked++;
    }
  }
  assert.equal(checked,games.length);assert.deepEqual(quotas,manifest.quotas);
  assert.equal(people.size-manifest.counts.priorPlayers,manifest.accounts);
  const test=games.slice(3*targets.calibrate);
  assert.equal(test.length,manifest.files[file].games);
  return {games:test,calibration:games.slice(0,3*targets.calibrate),manifest,prior,data,verifyArtifact,Chess};
}

// Separate training entry point. Never open the held-out triplets.
export async function calibration(){
  const {data,verifyArtifact}=await permission('train');
  const {Chess}=await import(pinned('lib/chess.js'));
  const manifest=await read(index);
  committed(await fingerprints([index]),head());
  assert.deepEqual(manifest.code,await fingerprints(Object.keys(manifest.code)));
  committed(manifest.code,manifest.revision);
  assert.equal(manifest.admission,hash(json({...data.receipt,purpose:'collect'})));
  const games=JSON.parse(verifyArtifact(await readFile(training),manifest.files[training],training));
  assert.equal(games.length,targets.calibrate*3);
  const people=new Set();
  for(let i=0;i<games.length;i+=3){
    const group=games.slice(i,i+3);validate(group);
    for(const g of group)for(const p of g.players)people.add(p.id);
  }
  assert.equal(people.size,targets.calibrate*4);
  let checked=0;
  for await(const {artifact,frame} of sourceFrames(data)){
    for(const g of games.filter(g=>g.locator.artifact===artifact)){
      const {stratum,split,at,focal,sample,...rest}=g;
      assert.equal(split,'calibrate');assert.equal(sample,split);
      assert.equal(hash(json(parse(frame,g.locator,g.sourceMonth))),hash(json(rest)));
      const {tags}=tagsFor(frame.subarray(g.locator.start,g.locator.end));
      assert(eligible(g,tags));assert.equal(at,g.date+' '+tags.UTCTime);checked++;
    }
  }
  assert.equal(checked,games.length);
  return {games,manifest,Chess,data,verifyArtifact};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  assert.equal(process.argv[2],'register');await register();
}
