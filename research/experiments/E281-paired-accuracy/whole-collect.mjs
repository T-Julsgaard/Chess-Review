import {readFile, mkdir, writeFile,appendFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import os from 'node:os';
import assert from 'node:assert/strict';
import {Engine,engineConfig} from '../../../tools/calibration/engine.mjs';
import {validateSearch} from '../E008-human-quality-curves/code/queries.mjs';
import {panel,hash,json,ledger,study,head,fingerprints,read} from './panel.mjs';

const revision=head(), start=Date.now(),out='research/runs/E281/whole-'+revision.slice(0,12);
const {data,receipt,manifest,verifyArtifact}=await panel('collect');
const depthSource='tools/calibration/public/sf18-evidence.json.gz';
const depth=await data.readJson(depthSource);
assert.equal(depth.games.length,125);
const path='engine/stockfish-19-lite-single.js';
const budget={kind:'nodes',value:20000},config=await engineConfig(path,budget);
const digest=hash(JSON.stringify(config)), cache=new Map(),used=new Map();
const key=(history,move)=>JSON.stringify([history,move]);
const registered=await read(ledger+'/observations.json');
assert.equal(registered.dataset,hash(json(manifest)));
assert.deepEqual(registered.admission,receipt);
const paired=ledger+'/nodes19.json.gz';
const panel19=JSON.parse(verifyArtifact(await readFile(paired),registered.files[paired],paired));
assert.deepEqual(config,panel19.config);
for(const file of [...Object.keys(registered.imports),paired]) {
  const d=file===paired ? panel19 : await data.readJson(file);
  for(const item of d.searches||d.newSearches||[]) {
    if((item.configHash||d.configHash||(file===paired&&digest))!==digest)continue;
    const restricted=item.restricted??null;
    const row={...item,restricted,source:file};
    validateSearch(row);
    cache.set(key(item.history,restricted),row);
  }
}
const meta={revision,command:'node '+study+'/whole-collect.mjs',node:process.version,platform:process.platform,
  cpu:os.cpus()[0].model,admission:receipt,engine:config,registered:hash(json(registered)),
  code:await fingerprints([study+'/whole-collect.mjs',study+'/panel.mjs','tools/calibration/engine.mjs',
    'tools/calibration/io.mjs','tools/calibration/engine-host.cjs','research/experiments/E008-human-quality-curves/code/queries.mjs'])};
await mkdir(out,{recursive:true});
await writeFile(out+'/header.json',json(meta),{flag:'wx'});
let calls=0,hits=0;
const pool=Array.from({length:12},()=>new Engine(path));
async function game(e,g) {
  const moves=[];
  for(const played of g.moves) {
    const history=moves.slice();
    async function lookup(restricted) {
      const k=key(history,restricted);
      if(!cache.has(k)){
        cache.set(k,(async()=>{
          const result=await e.search(history,restricted,budget);
          calls+=result.exactRecovery?2:1;
          const row={history,restricted,...result};
          validateSearch(row);
          await appendFile(out+'/progress.jsonl',JSON.stringify(row)+'\n');
          return row;
        })());
      } else hits++;
      const r=await cache.get(k);
      used.set(k,r);
      return r;
    }
    const root=await lookup(null);
    if(played!==root.bestmove)await lookup(played);
    moves.push(played);
  }
}
try {
  const identities=await Promise.all(pool.map(async e=>(await e.init(config)).identity));
  assert.equal(new Set(identities).size,1);
  const games=depth.games.slice().sort((a,b)=>a.split.localeCompare(b.split));
  assert(games.slice(0,4).every(g=>g.split==='train'));
  const pilot=Date.now();
  await Promise.all(games.slice(0,4).map((g,i)=>game(pool[i],g)));
  const pilotMs=Date.now()-pilot;
  console.log('Whole-game pilot',pilotMs,'ms',calls,'requests');
  assert(pilotMs<180000);
  let i=4,finished=4;
  await Promise.all(pool.map(async e=>{
    while(i<games.length) {
      await game(e,games[i++]);
      if(++finished%10===0)console.log(finished,'complete',calls,'calls',Math.round((Date.now()-start)/1000),'seconds');
    }
  }));
  const searches=[...used].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([,row])=>row);
  const bytes=Buffer.from(JSON.stringify({config,identity:identities[0],searches})+'\n');
  const compressed=gzipSync(bytes),file=study+'/whole19.json.gz';
  const entry={parents:[depthSource,...new Set(searches.map(r=>r.source).filter(Boolean))],
    bytes:compressed.length,sha256:hash(compressed),uncompressedSha256:hash(bytes)};
  const counts={calls,hits,unique:searches.length,prior:searches.filter(r=>r.source).length,recoveries:searches.filter(s=>s.exactRecovery).length};
  await writeFile(file,compressed,{flag:'wx'});
  await writeFile(study+'/whole.json',json({...meta,files:{[file]:entry},counts,pilotMs,ms:Date.now()-start}),{flag:'wx'});
  console.log('Complete',counts,Date.now()-start,'ms');
} finally {for(const engine of pool)engine.close();}
