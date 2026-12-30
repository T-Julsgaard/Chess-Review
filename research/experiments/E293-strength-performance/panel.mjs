import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {name,pinned,sourceFile,ledger as D6} from '../E284-high-ratings/source.mjs';
import {panel as priorPanel,ledger as D12,study as E292} from '../E292-peer-confirmation/panel.mjs';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {clocks} from '../E282-rating-models/panel.mjs';

export const study='research/experiments/E293-strength-performance',ledger='research/datasets/D013-repeat-players';
const file=ledger+'/test.json.gz',index=ledger+'/manifest.json';
const {metadata,normalize,recordsIn,tagsFor}=await import(pinned('research/fresh-format.mjs'));
const {decodeFragment}=await import(pinned('research/d001-format.mjs'));
export const targets={below:60,lower:50,midLow:65,midHigh:65,upper:60};
export const band=y=>y<800?'below':y<1000?'lower':y<1400?'midLow':y<1800?'midHigh':'upper';
export function validate(group){
  assert.equal(group.length,3);
  const a=group[0],opponents=new Set();
  for(const [i,g] of group.entries()){
    assert.equal(g.focal,a.focal);assert.equal(g.stratum,a.stratum);
    assert.equal(g.timeControl,a.timeControl);assert.equal(g.sourceMonth,a.sourceMonth);
    assert(g.players.some(p=>p.id===g.focal));
    opponents.add(g.players.find(p=>p.id!==g.focal).id);
    assert(!i||g.at>group[i-1].at);
  }
  assert.equal(opponents.size,3);
  assert.equal(a.stratum,band(a.players.find(p=>p.id===a.focal).rating));
}
async function exclusions(purpose){
  const prior=await priorPanel(purpose);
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
  return {...prior,prior,manifest,ban,people,ids};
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
    E292+'/panel.mjs',D12+'/manifest.json',D6+'/manifest.json','research/experiments/E282-rating-models/panel.mjs']);
  committed(code,revision);
  const {data,manifest,ban,people,ids}=await exclusions('collect');
  const counts={priorPlayers:people.size,priorGames:ids.size,complete:0,metadata:0,ineligible:0,
    prior:0,duplicate:0,invalid:0,overlapSkips:0};
  const frames=new Map(),pool=new Map(),seen=new Set();
  for(const s of (await data.readJson(sourceFile)).sources){
    for(const [i,f] of s.frames.entries()){
      const artifact=name(s.month,i),frame=decodeFragment(await readFile(artifact),f);
      assert.equal(hash(frame),manifest.raw[artifact].uncompressedSha256);
      frames.set(artifact,frame);
      for(const {start,end} of recordsIn(frame)){
        counts.complete++;
        const bytes=frame.subarray(start,end);
        let g;
        try{g=metadata(bytes,s.month)}catch{counts.metadata++;continue}
        if(ids.has(g.id)||g.players.some(p=>people.has(p.id))){counts.prior++;continue}
        const {tags}=tagsFor(bytes);
        if(!eligible(g,tags)||!/^\d{2}:\d{2}:\d{2}$/.test(tags.UTCTime)){
          counts.ineligible++;continue;
        }
        if(seen.has(g.id)){counts.duplicate++;continue}
        seen.add(g.id);
        const item={id:g.id,players:g.players,month:s.month,at:g.date+' '+tags.UTCTime,
          loc:{artifact,start,end}};
        for(const p of g.players){
          const k=[p.id,s.month,g.timeControl].join('|');
          if(!pool.has(k))pool.set(k,[]);
          pool.get(k).push(item);
        }
      }
    }
    console.log('Checked',s.month);
  }
  const groups=[];
  for(const [k,a] of pool)if(a.length>=3)groups.push({key:hash('E293:'+k),a,focal:k.split('|')[0]});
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
      if(quotas[stratum]>=targets[stratum])break;
      let g;
      try{g=parse(frames.get(x.loc.artifact),x.loc,x.month)}
      catch{counts.invalid++;continue}
      assert.equal(x.id,g.id);opponents.add(other);
      picked.push({...g,at:x.at,split:'test',focal,stratum});
      if(picked.length===3){
        validate(picked);games.push(...picked);picked.forEach(ban);quotas[stratum]++;break;
      }
    }
    if(Object.keys(targets).every(k=>targets[k]===quotas[k]))break;
  }
  console.log({quotas,counts});
  const accounts=4*games.length/3;
  assert(games.length&&people.size-counts.priorPlayers===accounts);
  const bytes=Buffer.from(JSON.stringify(games)),compressed=gzipSync(bytes);

  const result={id:'D013',revision,code,command:'node '+study+'/panel.mjs register',seed:293,
    parentD012:hash(json(await read(D12+'/manifest.json'))),
    sourceIds:manifest.sourceIds,parentD006:hash(json(manifest)),admission:hash(json(data.receipt)),counts,quotas,
    games:games.length,accounts,durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS,
    files:{[file]:{kind:'games',parents:[...new Set(games.map(g=>g.locator.artifact))].sort(),
      sha256:hash(compressed),bytes:compressed.length,uncompressedSha256:hash(bytes)}}};
  await mkdir(ledger,{recursive:true});
  for(const [f,b] of [[file,compressed],[ledger+'/admission.json',json(data.receipt)],[index,json(result)]])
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
  assert.equal(manifest.parentD012,hash(json(prior.manifest)));
  assert.equal(people.size,manifest.counts.priorPlayers);assert.equal(ids.size,manifest.counts.priorGames);
  const games=JSON.parse(verifyArtifact(await readFile(file),manifest.files[file],file));
  assert.equal(games.length,manifest.games);
  const quotas=Object.fromEntries(Object.keys(targets).map(k=>[k,0]));
  for(let i=0;i<games.length;i+=3){
    const group=games.slice(i,i+3);validate(group);
    for(const g of group)assert(!ids.has(g.id)&&g.players.every(p=>!people.has(p.id)));
    group.forEach(ban);quotas[group[0].stratum]++;
  }
  assert.equal(ids.size-manifest.counts.priorGames,games.length);
  let checked=0;
  for(const s of (await data.readJson(sourceFile)).sources)for(const [i,f] of s.frames.entries()){
    const artifact=name(s.month,i),frame=decodeFragment(await readFile(artifact),f);
    assert.equal(hash(frame),parent.raw[artifact].uncompressedSha256);
    for(const g of games.filter(g=>g.locator.artifact===artifact)){
      const {stratum,split,at,focal,...rest}=g;
      assert.equal(split,'test');assert.deepEqual(parse(frame,g.locator,g.sourceMonth),rest);
      const {tags}=tagsFor(frame.subarray(g.locator.start,g.locator.end));
      assert(eligible(g,tags));assert.equal(at,g.date+' '+tags.UTCTime);checked++;
    }
  }
  assert.equal(checked,games.length);assert.deepEqual(quotas,manifest.quotas);
  assert.equal(people.size-manifest.counts.priorPlayers,manifest.accounts);
  return {games,manifest,prior,data,verifyArtifact,Chess};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  assert.equal(process.argv[2],'register');await register();
}
