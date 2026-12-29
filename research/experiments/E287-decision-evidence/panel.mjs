import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {name,pinned,sourceFile,study as previous} from '../E284-high-ratings/source.mjs';
import {openPanel} from '../E284-high-ratings/panel.mjs';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {clocks} from '../E282-rating-models/panel.mjs';

export const study='research/experiments/E287-decision-evidence',ledger='research/datasets/D007-decision-evidence';
const file=ledger+'/test.json.gz',index=ledger+'/manifest.json';
const {metadata,normalize,recordsIn,tagsFor}=await import(pinned('research/fresh-format.mjs'));
const {decodeFragment}=await import(pinned('research/d001-format.mjs'));
async function exclusions(purpose){
  const access=await openPanel(purpose,['train','validation','test']);
  const {data,roster}=access,people=new Set(),ids=new Set();
  function ban(g){ids.add(g.id);for(const p of g.players)people.add(p.id.toLowerCase())}
  for(const g of Object.values(roster).flat())ban(g);
  for(const g of await data.readJson('tools/calibration/public/dataset.json.gz'))ban(g);
  for(const s of (await data.readJson('research/datasets/D002-fresh-prefix/sources.json')).sources){
    const frame=await data.readFrame(s.frames[0].artifact);
    for(const {start,end} of recordsIn(frame)){
      let g;
      try{g=metadata(frame.subarray(start,end),s.month)}catch{continue}
      ban(g);
    }
  }
  return {...access,ban,people,ids};
}
const short=g=>Math.min(g.decisionCounts.w,g.decisionCounts.b)<15&&g.moves.length<=32&&!!g.clock;
function parse(frame,loc,month){
  const bytes=frame.subarray(loc.start,loc.end);
  const g=normalize(bytes,month,loc);
  return {...g,clock:clocks(tagsFor(bytes).text,g.moves.length)};
}
async function register(){
  const start=Date.now(),revision=head(),code=await fingerprints([study+'/plan.md',study+'/panel.mjs',
    previous+'/panel.mjs',previous+'/source.mjs','research/experiments/E282-rating-models/panel.mjs']);
  committed(code,revision);
  const {data,manifest,ban,people,ids}=await exclusions('collect');
  const counts={priorPlayers:people.size,priorGames:ids.size,complete:0,metadata:0,titleOrTermination:0,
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
        if([tags.WhiteTitle,tags.BlackTitle].includes('BOT')||!['Normal','Time forfeit'].includes(tags.Termination)){
          counts.titleOrTermination++;continue;
        }
        if(seen.has(g.id)){counts.duplicate++;continue}
        seen.add(g.id);
        const [a,b]=g.players;
        pool.push({loc:{artifact,start,end},month:s.month,key:hash('E287:'+g.id),id:g.id,
          a:a.id,b:b.id,high:Math.max(a.rating,b.rating),ticks:g.text.match(/\[%clk /g)?.length||0});
      }
    }
    console.log('Checked',s.month);
  }
  pool.sort((a,b)=>a.key.localeCompare(b.key,'en'));
  const games=[],quotas={};
  function take(stratum,n,eligible){
    let k=0;
    for(const x of pool){
      if(!eligible(x)||x.bad)continue;
      if(ids.has(x.id)||people.has(x.a)||people.has(x.b)){counts.overlapSkips++;continue}
      let g;
      try{g=parse(frames.get(x.loc.artifact),x.loc,x.month)}catch{x.bad=true;counts.invalid++;continue}
      assert.equal(g.id,x.id);
      if(stratum==='short'&&!short(g))continue;
      games.push({...g,stratum,split:'test'});ban(g);
      if(++k===n)break;
    }
    quotas[stratum]=k;
    console.log(stratum,k);
  }
  take('ordinary',160,()=>true);assert.equal(quotas.ordinary,160);
  take('elite',50,x=>x.high>=2500);take('upper',50,x=>x.high>=2200&&x.high<2500);
  take('short',60,x=>x.ticks>=20&&x.ticks<=32);
  assert.equal(people.size-counts.priorPlayers,2*games.length);
  const bytes=Buffer.from(JSON.stringify(games)),compressed=gzipSync(bytes);
  const result={id:'D007',revision,code,command:'node '+study+'/panel.mjs register',seed:287,
    sourceIds:manifest.sourceIds,parentD006:hash(json(manifest)),admission:hash(json(data.receipt)),counts,quotas,
    games:games.length,accounts:games.length*2,durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS,
    files:{[file]:{kind:'games',parents:[...new Set(games.map(g=>g.locator.artifact))].sort(),
      sha256:hash(compressed),bytes:compressed.length,uncompressedSha256:hash(bytes)}}};
  await mkdir(ledger,{recursive:true});
  for(const [f,b] of [[file,compressed],[ledger+'/admission.json',json(data.receipt)],[index,json(result)]])
    await writeFile(f,b,{flag:'wx'});
}
export async function panel(purpose){
  const {data,verifyArtifact,manifest:parent,people,ids,ban}=await exclusions(purpose);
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
      const {stratum,split,...rest}=g;
      assert.equal(split,'test');assert.deepEqual(parse(frame,g.locator,s.month),rest);
      assert(!ids.has(g.id)&&!g.players.some(p=>people.has(p.id)));
      const hi=Math.max(...g.players.map(p=>p.rating));
      assert(stratum==='ordinary'||stratum==='elite'&&hi>=2500||stratum==='upper'&&hi>=2200&&hi<2500||
        stratum==='short'&&short(g));
      quotas[stratum]++;ban(g);checked++;
    }
  }
  assert.equal(checked,games.length);assert.deepEqual(quotas,manifest.quotas);
  return {games,manifest,data,verifyArtifact,Chess:(await import(pinned('lib/chess.js'))).Chess};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  assert.equal(process.argv[2],'register');await register();
}
