import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {name,pinned,sourceFile,study as previous} from '../E284-high-ratings/source.mjs';
import {panel as priorPanel,ledger as D9,study as E9} from '../E289-beginner-validation/panel.mjs';
import {ledger as D10} from '../E289-beginner-validation/extra.mjs';
import {openPanel} from '../E284-high-ratings/panel.mjs';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {clocks} from '../E282-rating-models/panel.mjs';

export const study='research/experiments/E290-beginner-peers',ledger='research/datasets/D011-beginner-peers';
const file=ledger+'/test.json.gz',index=ledger+'/manifest.json';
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
  const meta=await read(D10+'/manifest.json'),path=D10+'/train.json.gz';
  committed(await fingerprints([D10+'/manifest.json']),head());
  committed(meta.code,meta.revision);
  assert.deepEqual(meta.code,await fingerprints(Object.keys(meta.code)));
  assert.equal(meta.parentD006,hash(json(access.manifest)));
  assert.equal(meta.admission,hash(json({...data.receipt,purpose:'collect'})));
  assert.equal(meta.counts.priorPlayers,people.size);assert.equal(meta.counts.priorGames,ids.size);
  const training=JSON.parse(access.verifyArtifact(await readFile(path),meta.files[path],path));
  assert.equal(training.length,meta.games);
  const groups=partition(training);
  for(const g of training){
    assert(!ids.has(g.id)&&g.players.every(p=>!people.has(p.id)));
    assert.equal(g.split,'train');ban(g);
  }
  return {...access,prior,ban,people,ids,training,...groups};
}
export function partition(games){
  const remaining={below800:180,lower:120},reference=[],fit=[];
  for(const g of games){
    const r=Math.min(...g.players.map(p=>p.rating));
    assert(r<1000&&g.selection===(r<800?'below800':'lower'));
    if(remaining[g.selection]>0){reference.push(g);remaining[g.selection]--}else fit.push(g);
  }
  assert.equal(reference.length,300);
  return {reference,fit};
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
    E9+'/panel.mjs',E9+'/extra.mjs',D10+'/manifest.json',D9+'/manifest.json',previous+'/panel.mjs',previous+'/source.mjs','research/experiments/E282-rating-models/panel.mjs']);
  committed(code,revision);
  const {data,manifest,ban,people,ids,reference,training}=await exclusions('collect');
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
        pool.push({...meta,loc:{artifact,start,end},key:hash('E290:'+g.id)});
      }
    }
    console.log('Checked',s.month);
  }
  pool.sort((a,b)=>a.key.localeCompare(b.key,'en'));
  verifyTraining(training,frames);
  const games=[],quotas={};
  for(const [name,lo,hi,n] of [['ordinary',400,2500,160],['below800',400,800,80],['lower',800,1000,60],['middle',1000,1800,100]]){
    quotas[name]=0;
    for(const x of pool){
      const r=Math.min(...x.players.map(p=>p.rating));
      if(r<lo||r>=hi)continue;
      if(x.players.some(p=>people.has(p.id))){counts.overlapSkips++;continue}
      let g;
      try{g=parse(frames.get(x.loc.artifact),x.loc,x.sourceMonth)}
      catch{counts.invalid++;continue}
      assert.equal(x.id,g.id);ban(g);
      games.push({...g,split:'test',stratum:name});
      if(++quotas[name]===n)break;
    }
  }
  console.log({quotas,counts});
  const accounts=2*games.length;
  assert(games.length&&people.size-counts.priorPlayers===accounts);
  const bytes=Buffer.from(JSON.stringify(games)),compressed=gzipSync(bytes);
  assert.equal(quotas.ordinary,160);
  const result={id:'D011',revision,code,command:'node '+study+'/panel.mjs register',seed:290,
    reference:{games:reference.length,sha256:hash(json(reference))},
    sourceIds:manifest.sourceIds,parentD006:hash(json(manifest)),admission:hash(json(data.receipt)),counts,quotas,
    games:games.length,accounts,durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS,
    files:{[file]:{kind:'games',parents:[...new Set(games.map(g=>g.locator.artifact))].sort(),
      sha256:hash(compressed),bytes:compressed.length,uncompressedSha256:hash(bytes)}}};
  await mkdir(ledger,{recursive:true});
  for(const [f,b] of [[file,compressed],[ledger+'/admission.json',json(data.receipt)],[index,json(result)]])
    await writeFile(f,b,{flag:'wx'});
}
function verifyTraining(training,frames){
  for(const g of training){
    const {stratum,selection,split,...rest}=g;
    const frame=frames.get(g.locator.artifact);
    assert.deepEqual(parse(frame,g.locator,g.sourceMonth),rest);
    assert(eligible(g,tagsFor(frame.subarray(g.locator.start,g.locator.end)).tags));
  }
}
export async function panel(purpose){
  const a=await exclusions(purpose);
  const {data,verifyArtifact,manifest:parent,training,reference,fit,prior,roster,people,ids,ban}=a;
  const manifest=await read(index);
  committed(await fingerprints([index]),head());
  assert.deepEqual(manifest.code,await fingerprints(Object.keys(manifest.code)));
  committed(manifest.code,manifest.revision);
  assert.equal(manifest.admission,hash(json({...data.receipt,purpose:'collect'})));
  assert.equal(manifest.parentD006,hash(json(parent)));
  assert.equal(people.size,manifest.counts.priorPlayers);assert.equal(ids.size,manifest.counts.priorGames);
  assert.equal(hash(json(reference)),manifest.reference.sha256);
  const frames=new Map();
  for(const s of (await data.readJson(sourceFile)).sources)for(const [i,f] of s.frames.entries()){
    const artifact=name(s.month,i),frame=decodeFragment(await readFile(artifact),f);
    assert.equal(hash(frame),parent.raw[artifact].uncompressedSha256);
    frames.set(artifact,frame);
  }
  verifyTraining(training,frames);
  const test=[];
  if(purpose!=='train'){
    assert(['test','collect'].includes(purpose));
    test.push(...JSON.parse(verifyArtifact(await readFile(file),manifest.files[file],file)));
    assert.equal(test.length,manifest.games);
    const quotas=Object.fromEntries(Object.keys(manifest.quotas).map(k=>[k,0]));
    for(const g of test){
      const {stratum,split,...rest}=g,frame=frames.get(g.locator.artifact);
      assert.equal(split,'test');assert.deepEqual(parse(frame,g.locator,g.sourceMonth),rest);
      assert(!ids.has(g.id)&&g.players.every(p=>!people.has(p.id)));
      assert(eligible(g,tagsFor(frame.subarray(g.locator.start,g.locator.end)).tags));
      const r=Math.min(...g.players.map(p=>p.rating));
      assert(stratum==='ordinary'||stratum===(r<800?'below800':r<1000?'lower':r<1800?'middle':null));
      quotas[stratum]++;ban(g);
    }
    assert.deepEqual(quotas,manifest.quotas);
    assert.equal(people.size-manifest.counts.priorPlayers,manifest.accounts);
  }
  return {games:reference.concat(test),reference,fit,test,manifest,prior,roster,data,verifyArtifact,
    Chess:(await import(pinned('lib/chess.js'))).Chess};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  assert.equal(process.argv[2],'register');await register();
}
