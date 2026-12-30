import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {name,pinned,sourceFile,ledger as D6} from '../E284-high-ratings/source.mjs';
import {panel as priorPanel,ledger as D11,study as E290} from '../E290-beginner-peers/panel.mjs';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {clocks} from '../E282-rating-models/panel.mjs';

export const study='research/experiments/E292-peer-confirmation',ledger='research/datasets/D012-peer-confirmation';
const file=ledger+'/test.json.gz',index=ledger+'/manifest.json';
const {metadata,normalize,recordsIn,tagsFor}=await import(pinned('research/fresh-format.mjs'));
const {decodeFragment}=await import(pinned('research/d001-format.mjs'));
export function focal(id){
  return parseInt(hash('E292:side:'+id).slice(0,2),16)%2;
}
export function band(g){
  const y=g.players[focal(g.id)].rating;
  return y<800?'below':y<1000?'lower':null;
}
async function exclusions(purpose){
  const prior=await priorPanel(purpose);
  const {data,roster}=prior,people=new Set(),ids=new Set();
  const manifest=await read(D6+'/manifest.json');
  assert.equal(hash(json(manifest)),prior.manifest.parentD006);
  function ban(g){ids.add(g.id);for(const p of g.players)people.add(p.id.toLowerCase())}
  for(const g of [...prior.games,...prior.fit,...prior.prior.games,...prior.prior.prior.games,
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
    E290+'/panel.mjs',D11+'/manifest.json',D6+'/manifest.json','research/experiments/E282-rating-models/panel.mjs']);
  committed(code,revision);
  const {data,manifest,ban,people,ids}=await exclusions('collect');
  const counts={priorPlayers:people.size,priorGames:ids.size,complete:0,metadata:0,ineligible:0,
    prior:0,duplicate:0,invalid:0,overlapSkips:0};
  const frames=new Map(),pool=[],seen=new Set();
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
        if(!eligible(g,tags)||!band(g)){
          counts.ineligible++;continue;
        }
        if(seen.has(g.id)){counts.duplicate++;continue}
        seen.add(g.id);
        const {text,...meta}=g;
        pool.push({...meta,loc:{artifact,start,end},key:hash('E292:game:'+g.id)});
      }
    }
    console.log('Checked',s.month);
  }
  pool.sort((a,b)=>a.key.localeCompare(b.key,'en'));

  const games=[],quotas={};
  for(const name of ['below','lower']){
    quotas[name]=0;
    for(const x of pool){
      if(band(x)!==name)continue;
      if(x.players.some(p=>people.has(p.id))){counts.overlapSkips++;continue}
      let g;
      try{g=parse(frames.get(x.loc.artifact),x.loc,x.sourceMonth)}
      catch{counts.invalid++;continue}
      assert.equal(x.id,g.id);ban(g);
      games.push({...g,split:'test',stratum:name});
      if(++quotas[name]===250)break;
    }
  }
  console.log({quotas,counts});
  const accounts=2*games.length;
  assert(games.length&&people.size-counts.priorPlayers===accounts);
  const bytes=Buffer.from(JSON.stringify(games)),compressed=gzipSync(bytes);

  const result={id:'D012',revision,code,command:'node '+study+'/panel.mjs register',seed:292,
    parentD011:hash(json(await read(D11+'/manifest.json'))),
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
  assert.equal(manifest.parentD011,hash(json(prior.manifest)));
  assert.equal(people.size,manifest.counts.priorPlayers);assert.equal(ids.size,manifest.counts.priorGames);
  const games=JSON.parse(verifyArtifact(await readFile(file),manifest.files[file],file));
  assert.equal(games.length,manifest.games);
  const quotas={below:0,lower:0};
  for(const s of (await data.readJson(sourceFile)).sources)for(const [i,f] of s.frames.entries()){
    const artifact=name(s.month,i),frame=decodeFragment(await readFile(artifact),f);
    assert.equal(hash(frame),parent.raw[artifact].uncompressedSha256);
    for(const g of games.filter(g=>g.locator.artifact===artifact)){
      const {stratum,split,...rest}=g;
      assert.equal(split,'test');assert.deepEqual(parse(frame,g.locator,g.sourceMonth),rest);
      assert(!ids.has(g.id)&&g.players.every(p=>!people.has(p.id)));
      assert(eligible(g,tagsFor(frame.subarray(g.locator.start,g.locator.end)).tags));
      assert.equal(stratum,band(g));quotas[stratum]++;ban(g);
    }
  }
  assert.deepEqual(quotas,manifest.quotas);
  assert.equal(people.size-manifest.counts.priorPlayers,manifest.accounts);
  return {games,manifest,prior,data,verifyArtifact,Chess};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  assert.equal(process.argv[2],'register');await register();
}
