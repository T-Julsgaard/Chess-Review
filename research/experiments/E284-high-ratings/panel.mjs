import {Worker,isMainThread,parentPort} from 'node:worker_threads';
import {once} from 'node:events';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {study,ledger,cache,name,sourceFile,permission,pinned} from './source.mjs';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {clocks} from '../E282-rating-models/panel.mjs';

export const artifact=role=>ledger+'/'+role+'.json.gz';
const {metadata,normalize,recordsIn,tagsFor}=await import(pinned('research/fresh-format.mjs'));
const {decodeFragment}=await import(pinned('research/d001-format.mjs'));
if(!isMainThread){
  // Workers receive only admitted byte slices from the guarded parent.
  parentPort.on('message',batch=>parentPort.postMessage(batch.map(({bytes,month,loc})=>{
    try{
      const data=Buffer.from(bytes);
      const g=normalize(data,month,loc);
      return {...g,clock:clocks(tagsFor(data).text,g.moves.length)};
    }catch{return null}
  })));
}
function decoder(b,f){return decodeFragment(b,f)}
export async function register(){
  const start=Date.now(),revision=head(),code=await fingerprints([study+'/source.mjs',study+'/panel.mjs',study+'/plan.md',
    'research/experiments/E282-rating-models/panel.mjs']);
  committed(code,revision);
  const {data,sources,approve}=await permission('collect');
  const ids=new Set(),people=new Set(),seen=new Set(),pool=[],raw={},frames=new Map(),receipts=[];
  function ban(g){ids.add(g.id);for(const p of g.players)people.add(p.id.toLowerCase())}
  for(const g of await data.readJson('tools/calibration/public/dataset.json.gz'))ban(g);
  for(const s of (await data.readJson('research/datasets/D002-fresh-prefix/sources.json')).sources){
    const frame=await data.readFrame(s.frames[0].artifact);
    for(const {start,end} of recordsIn(frame)){
      try{ban(metadata(frame.subarray(start,end),s.month))}catch{}
    }
  }
  const excluded={accounts:people.size,games:ids.size,completeRecords:0,metadata:0,botOrTermination:0,
    prior:0,duplicate:0,illegalOrShort:0,usedOrOverlapping:0};
  for(const s of sources){
    receipts.push((await approve(s.url)).receipt);
    for(const [i,f] of s.frames.entries()){
      const path=name(s.month,i),bytes=await readFile(path),decoded=decoder(bytes,f);
      frames.set(path,decoded);
      raw[path]={kind:'raw-pgn-zstd',parents:[sourceFile],url:f.url,start:f.start,end:f.end,bytes:bytes.length,
        sha256:hash(bytes),uncompressedSha256:hash(decoded),decodedBytes:decoded.length};
      for(const {start,end} of recordsIn(decoded)){
        excluded.completeRecords++;
        const slice=decoded.subarray(start,end);
        let g;
        try{g=metadata(slice,s.month)}catch{excluded.metadata++;continue}
        const {tags}=tagsFor(slice);
        if([tags.WhiteTitle,tags.BlackTitle].includes('BOT')||!['Normal','Time forfeit'].includes(tags.Termination)){
          excluded.botOrTermination++;continue;
        }
        if(ids.has(g.id)||g.players.some(p=>people.has(p.id))){excluded.prior++;continue}
        if(seen.has(g.id)){excluded.duplicate++;continue}
        seen.add(g.id);
        const [a,b]=g.players;
        pool.push({id:g.id,a:a.id,b:b.id,lo:Math.min(a.rating,b.rating),hi:Math.max(a.rating,b.rating),
          month:s.month,loc:{artifact:path,start,end},key:hash('E284:'+g.id)});
      }
    }
    console.log('Verified source month',s.month);
  }
  pool.sort((a,b)=>a.key<b.key?-1:1);
  const high=pool.filter(x=>x.hi>=2200).sort((a,b)=>Number(b.hi>=2500)-Number(a.hi>=2500));
  const roster={train:[],validation:[],test:[]},counts={};
  const workers=Array.from({length:8},()=>new Worker(new URL(import.meta.url)));
  async function pick(split,stratum,limit,items){
    let n=0,i=0;
    while(n<limit&&i<items.length){
      const batch=[];
      while(i<items.length&&batch.length<Math.min(384,Math.ceil((limit-n)*1.25))){
        const g=items[i++];
        if(g.invalid||people.has(g.a)||people.has(g.b)){excluded.usedOrOverlapping++;continue}
        batch.push(g);
      }
      const result=new Array(batch.length);
      await Promise.all(workers.map(async(w,k)=>{
        const jobs=[];
        for(let j=k;j<batch.length;j+=workers.length){
          const {month,loc}=batch[j];
          jobs.push({month,loc,bytes:Uint8Array.from(frames.get(loc.artifact).subarray(loc.start,loc.end))});
        }
        if(!jobs.length)return;
        const wait=once(w,'message');w.postMessage(jobs);
        const [rows]=await wait;
        rows.forEach((g,j)=>result[j*workers.length+k]=g);
      }));
      for(const [j,g] of result.entries()){
        if(n===limit)break;
        const src=batch[j];
        if(!g){src.invalid=true;excluded.illegalOrShort++;continue}
        assert.equal(src.id,g.id);
        if(people.has(src.a)||people.has(src.b)){excluded.usedOrOverlapping++;continue}
        roster[split].push({...g,split,stratum});ban(g);n++;
      }
    }
    counts[split+'-'+stratum]=n;
    if(stratum==='ordinary')assert.equal(n,limit);
    console.log(split,stratum,n);
  }
  try{
    await pick('test','ordinary',250,pool);
    await pick('test','elite',100,high.filter(g=>g.hi>=2500));
    await pick('test','upper',150,high.filter(g=>g.hi<2500));
    await pick('test','lower',60,pool.filter(g=>g.lo<1000));
    await pick('validation','ordinary',1200,pool);
    await pick('validation','high',200,pool.filter(g=>g.hi>=2200));
    await pick('train','ordinary',10000,pool);
    await pick('train','high',2000,high);
  }finally{await Promise.all(workers.map(w=>w.terminate()))}
  const files={},games=Object.values(roster).flat();
  assert.equal(new Set(games.flatMap(g=>g.players.map(p=>p.id))).size,2*games.length);
  assert.equal(new Set(games.map(g=>g.id)).size,games.length);
  await mkdir(ledger,{recursive:true});
  for(const [role,rows] of Object.entries(roster)){
    const bytes=Buffer.from(JSON.stringify(rows)),compressed=gzipSync(bytes),file=artifact(role);
    files[file]={kind:'games',parents:[...new Set(rows.map(g=>g.locator.artifact))].sort(),bytes:compressed.length,
      sha256:hash(compressed),uncompressedSha256:hash(bytes),games:rows.length};
    await writeFile(file,compressed,{flag:'wx'});
  }
  const manifest={id:'D006',format:'E284-disjoint-v1',command:'node '+study+'/panel.mjs register',revision,
    code,sourceIds:[receipts[0].sourceId],raw,files,receipts,exclusions:excluded,counts,seed:284,
    parentManifests:data.receipt.manifestHashes,admission:hash(json(data.receipt)),games:games.length,
    accounts:games.length*2,durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS};
  await writeFile(ledger+'/admission.json',json(data.receipt),{flag:'wx'});
  await writeFile(ledger+'/manifest.json',json(manifest),{flag:'wx'});
  console.log('Registered',manifest.games,manifest.accounts,manifest.durationMs);
}
export async function openPanel(purpose,roles,admitted){
  const access=admitted??await permission(purpose);
  const {data,verifyArtifact}=access;
  assert.equal(data.receipt.purpose,purpose);
  const manifest=await read(ledger+'/manifest.json');
  assert.equal(manifest.admission,hash(json({...data.receipt,purpose:'collect'})));
  assert.deepEqual(manifest.code,await fingerprints(Object.keys(manifest.code)));
  committed(manifest.code,manifest.revision);
  committed(await fingerprints([ledger+'/manifest.json']),head());
  const byFrame=new Map(),roster={},people=new Set(),ids=new Set();
  for(const role of roles){
    const file=artifact(role),entry=manifest.files[file];
    const games=JSON.parse(verifyArtifact(await readFile(file),entry,file));
    assert.equal(games.length,entry.games);
    for(const g of games){
      assert.equal(role,g.split);assert(!ids.has(g.id));ids.add(g.id);
      for(const p of g.players){assert(!people.has(p.id));people.add(p.id)}
      const path=g.locator.artifact;
      if(!byFrame.has(path))byFrame.set(path,[]);
      byFrame.get(path).push(g);
    }
    roster[role]=games;
  }
  for(const s of (await data.readJson(sourceFile)).sources){
    for(const [i,f] of s.frames.entries()){
      const path=name(s.month,i),entry=manifest.raw[path];
      assert.equal(entry.url,f.url);assert.equal(entry.start,f.start);assert.equal(entry.end,f.end);
      assert.equal(entry.sha256,f.sha256);
      const frame=decoder(await readFile(path),f);
      assert.equal(hash(frame),entry.uncompressedSha256);
      for(const g of byFrame.get(path)||[]){
        const bytes=frame.subarray(g.locator.start,g.locator.end);
        assert.equal(hash(bytes),g.locator.sha256);
        const meta=metadata(bytes,s.month);
        assert.equal(g.id,meta.id);assert.deepEqual(g.players,meta.players);
        assert.equal(g.timeControl,meta.timeControl);assert.deepEqual(g.clock,clocks(meta.text,g.moves.length));
      }
      byFrame.delete(path);
    }
  }
  assert.equal(byFrame.size,0);
  return {...access,manifest,roster};
}
if(isMainThread&&process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  assert.equal(process.argv[2],'register');await register();
}
