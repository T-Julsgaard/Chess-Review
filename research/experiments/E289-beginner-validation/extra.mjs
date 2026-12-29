import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {name,pinned,sourceFile,study as previous} from '../E284-high-ratings/source.mjs';
import {panel as priorPanel,ledger as D9,study} from './panel.mjs';
import {openPanel} from '../E284-high-ratings/panel.mjs';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {clocks} from '../E282-rating-models/panel.mjs';

export const ledger='research/datasets/D010-beginner-training';
const file=ledger+'/train.json.gz',index=ledger+'/manifest.json';
const {metadata,normalize,recordsIn,tagsFor}=await import(pinned('research/fresh-format.mjs'));
const {decodeFragment}=await import(pinned('research/d001-format.mjs'));
async function exclusions(purpose){
  const prior=await priorPanel(purpose);
  const access=await openPanel(purpose,['train','validation','test'],prior);
  const {data,roster}=access,people=new Set(),ids=new Set();
  function ban(g){ids.add(g.id);for(const p of g.players)people.add(p.id.toLowerCase())}
  for(const g of [...prior.games,...prior.prior.games,...prior.prior.prior.games,...Object.values(roster).flat()])ban(g);
  for(const g of await data.readJson('tools/calibration/public/dataset.json.gz'))ban(g);
  for(const s of (await data.readJson('research/datasets/D002-fresh-prefix/sources.json')).sources){
    const frame=await data.readFrame(s.frames[0].artifact);
    for(const {start,end} of recordsIn(frame)){
      let g;
      try{g=metadata(frame.subarray(start,end),s.month)}catch{continue}
      ban(g);
    }
  }
  return {...access,prior,ban,people,ids};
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
    study+'/supplement.md',study+'/extra.mjs',D9+'/manifest.json',previous+'/panel.mjs',previous+'/source.mjs','research/experiments/E282-rating-models/panel.mjs']);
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
        if(!eligible(g,tags)){
          counts.ineligible++;continue;
        }
        if(seen.has(g.id)){counts.duplicate++;continue}
        seen.add(g.id);
        const {text,...meta}=g;
        pool.push({...meta,loc:{artifact,start,end},key:hash('E289-train:'+g.id)});
      }
    }
    console.log('Checked',s.month);
  }
  pool.sort((a,b)=>a.key.localeCompare(b.key,'en'));
  const games=[],quotas={};
  for(const [name,lo,hi,n] of [['below800',400,800,1000],['lower',800,1000,700]]){
    quotas[name]=0;
    for(const x of pool){
      const r=Math.min(...x.players.map(p=>p.rating));
      if(r<lo||r>=hi)continue;
      if(x.players.some(p=>people.has(p.id))){counts.overlapSkips++;continue}
      let g;
      try{g=parse(frames.get(x.loc.artifact),x.loc,x.sourceMonth)}
      catch{counts.invalid++;continue}
      assert.equal(x.id,g.id);ban(g);
      games.push({...g,selection:name,split:'train',stratum:'targeted'});
      if(++quotas[name]===n)break;
    }
  }
  console.log({quotas,counts});
  const accounts=2*games.length;
  assert(games.length&&people.size-counts.priorPlayers===accounts);
  const bytes=Buffer.from(JSON.stringify(games)),compressed=gzipSync(bytes);
  const result={id:'D010',revision,code,command:'node '+study+'/extra.mjs register',seed:289,
    sourceIds:manifest.sourceIds,parentD006:hash(json(manifest)),admission:hash(json(data.receipt)),counts,quotas,
    games:games.length,accounts,durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS,
    files:{[file]:{kind:'games',parents:[...new Set(games.map(g=>g.locator.artifact))].sort(),
      sha256:hash(compressed),bytes:compressed.length,uncompressedSha256:hash(bytes)}}};
  await mkdir(ledger,{recursive:true});
  for(const [f,b] of [[file,compressed],[ledger+'/admission.json',json(data.receipt)],[index,json(result)]])
    await writeFile(f,b,{flag:'wx'});
}
export async function additional(){
  const purpose='train';
  const {data,verifyArtifact,manifest:parent,roster,people,ids,ban}=await exclusions(purpose);
  const manifest=await read(index);
  committed(await fingerprints([index]),head());
  assert.deepEqual(manifest.code,await fingerprints(Object.keys(manifest.code)));
  committed(manifest.code,manifest.revision);
  assert.equal(manifest.admission,hash(json({...data.receipt,purpose:'collect'})));
  assert.equal(manifest.parentD006,hash(json(parent)));
  assert.equal(people.size,manifest.counts.priorPlayers);assert.equal(ids.size,manifest.counts.priorGames);
  const games=JSON.parse(verifyArtifact(await readFile(file),manifest.files[file],file));
  assert.equal(games.length,manifest.games);
  let checked=0;
  const quotas=Object.fromEntries(Object.keys(manifest.quotas).map(k=>[k,0]));
  for(const s of (await data.readJson(sourceFile)).sources)for(const [i,f] of s.frames.entries()){
    const artifact=name(s.month,i),matches=games.filter(g=>g.locator.artifact===artifact);
    if(!matches.length)continue;
    const frame=decodeFragment(await readFile(artifact),f);
    assert.equal(hash(frame),parent.raw[artifact].uncompressedSha256);
    for(const g of matches){
      const {stratum,selection,split,...rest}=g;
      assert.equal(split,'train');assert.deepEqual(parse(frame,g.locator,s.month),rest);
      assert(!ids.has(g.id)&&!g.players.some(p=>people.has(p.id)));
      assert(eligible(g,tagsFor(frame.subarray(g.locator.start,g.locator.end)).tags));
      const r=Math.min(...g.players.map(p=>p.rating));
      assert(r<1000);assert.equal(selection,r<800?'below800':'lower');
      assert.equal(stratum,'targeted');quotas[selection]++;ban(g);checked++;
    }
  }
  assert.equal(people.size-manifest.counts.priorPlayers,manifest.accounts);
  assert.equal(checked,games.length);assert.deepEqual(quotas,manifest.quotas);
  return {games,manifest,roster,data,verifyArtifact,Chess:(await import(pinned('lib/chess.js'))).Chess};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  assert.equal(process.argv[2],'register');await register();
}
