import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {hash,json,choose,head,panel,ledger,study,fingerprints,read} from './panel.mjs';
import {validateSearch} from '../E008-human-quality-curves/code/queries.mjs';
import {engineConfig} from '../../../tools/calibration/engine.mjs';
import {baseline,assess,quality} from './model.mjs';
import {audit} from './verify.mjs';
import {stress} from './stress.mjs';

const revision=head(), start=Date.now(), mode=process.argv[2];
assert(['main','replay'].includes(mode),'Specify main or replay');
const out='research/runs/E281/'+mode+'-'+revision.slice(0,12);
const inputs=[study+'/assess.mjs',study+'/verify.mjs',study+'/model.mjs',study+'/plan.md',study+'/stress.mjs',study+'/whole.json',
  ledger+'/observations.json',ledger+'/manifest.json','lib/public-scoring.js','data/calibration.json'];
const code=await fingerprints(inputs);
function committed(files,ref) {
  for(const [name,digest] of Object.entries(files)) {
    const source=execFileSync('git',['show',ref+':'+name],{encoding:'utf8',maxBuffer:8000000});
    assert.equal(hash(source.replaceAll('\r\n','\n')),digest,name);
  }
}
committed(code,revision);
const {games,Chess,manifest,receipt,verifyArtifact,data:parents}=await panel('test');
const inventory=await read(ledger+'/observations.json');
const whole=await read(study+'/whole.json');
committed(whole.code,whole.revision);
assert.deepEqual(await fingerprints(Object.keys(whole.code)),whole.code);
assert.deepEqual(inventory.admission,{...receipt,purpose:'collect'});
assert.equal(hash(json(manifest)),inventory.dataset);
assert.deepEqual(await fingerprints(Object.keys(inventory.code)),inventory.code);
committed(inventory.code,inventory.revision);
const selection=games.map(g=>choose(g,Chess));
assert.equal(hash(JSON.stringify(selection)),inventory.selection);

// D003 observation files must be registered before any scoring. Verify
// compressed and decoded bytes and all query/parent bindings on every use.
async function readObservations(name) {
  const file=ledger+'/'+name+'.json.gz',entry=inventory.files[file];
  assert.equal(entry.parents[0],ledger+'/manifest.json');
  for(const parent of entry.parents.slice(1))assert(receipt.inputHashes[parent]);
  const raw=JSON.parse(verifyArtifact(await readFile(file),entry,file));
  const engine=name==='nodes19'?'stockfish-19-lite-single':'stockfish-nnue';
  const config=await engineConfig('engine/'+engine+'.js',name==='depth18'?{kind:'depth',value:16}:{kind:'nodes',value:20000});
  if(name==='depth18') config.options.Hash=16;
  assert.deepEqual(raw.config,config);
  assert(raw.identity.startsWith('Stockfish '+config.majorVersion));
  const cache=new Map(),used=new Set();
  for(const r of raw.searches) {
    validateSearch(r);
    assert.equal(r.depth,Number(/\bdepth (\d+)/.exec(r.rawInfo)?.[1]));
    assert.equal(r.nodes,Number(/\bnodes (\d+)/.exec(r.rawInfo)?.[1]));
    assert.equal(r.pv,r.rawInfo.split(' pv ')[1]);
    if(r.source)assert(entry.parents.includes(r.source));
    const key=JSON.stringify([r.history,r.restricted]);
    assert(!cache.has(key));
    cache.set(key,r);
  }
  assert.equal(cache.size,inventory.counts[name].unique);
  const rows=selection.map(s=>{
    function get(move) {
      const key=JSON.stringify([s.history,move]),q=cache.get(key);
      assert(q&&s.legal.includes(q.bestmove));
      used.add(key);
      return q;
    }
    const root=get(null);
    const score=m=>m===root.bestmove?root.score:get(m).score;
    return {best:root.score,bestmove:root.bestmove,played:score(s.played),foil:score(s.foil),top:s.played===root.bestmove};
  });
  assert.equal(cache.size,used.size);
  return rows;
}
const names=['depth18','nodes18','nodes19'];
const data={};
for(const name of names)data[name]=await readObservations(name);
const paired=games.map((g,i)=>{
  const {color,ply}=selection[i];
  const white={'1-0':1,'0-1':0,'1/2-1/2':.5}[g.result];
  assert(Number.isFinite(white));
  const rating=g.players.find(p=>p.color===color).rating;
  const groups=[color,g.sourceMonth,ply<=31?'early':'late',rating<1400?'low':rating<1800?'mid':'high',
    Number(g.timeControl.split('+')[1])?'increment':'noIncrement'];
  return {split:g.split,cp:names.every(n=>data[n][i].best.mate==null),y:color==='w'?white:1-white,groups};
});
const rows=Object.fromEntries(names.map(n=>[n,paired.map((p,i)=>({...p,...data[n][i]}))]));
const result={selection:inventory.selection,baseline,protocols:{},comparisons:[]};
for(const n of names) result.protocols[n]=assess(rows[n]);
for(const [a,b] of [['nodes18','nodes19'],['depth18','nodes19'],['depth18','nodes18']]){
  const tests=paired.flatMap((p,i)=>p.split==='test'?[i]:[]);
  const gaps=model=>tests.map(i=>Math.abs(quality(rows[a][i],model(a))-quality(rows[b][i],model(b))));
  const avg=xs=>xs.reduce((s,x)=>s+x,0)/xs.length;
  result.comparisons.push({a,b,n:tests.length,differentTop:tests.filter(i=>data[a][i].bestmove!==data[b][i].bestmove).length,
    meanAbsoluteDifference:avg(gaps(()=>baseline)),refitDifference:avg(gaps(n=>result.protocols[n].params))});
}
audit({result,selection,rows,games,Chess});
result.archive=await stress(result,parents,Chess,inventory,verifyArtifact);
await mkdir(out,{recursive:true});
await writeFile(out+'/result.json',json(result),{flag:'wx'});
const record={revision,node:process.version,platform:process.platform,role:mode,command:'node '+study+'/assess.mjs '+mode,
  source:code,observations:{...inventory.files,...whole.files},receipt,seed:281,bootstrap:10000,ms:Date.now()-start,sha256:hash(json(result))};
await writeFile(out+'/run.json',json(record),{flag:'wx'});
console.log('Verified',mode,out,record.sha256);
