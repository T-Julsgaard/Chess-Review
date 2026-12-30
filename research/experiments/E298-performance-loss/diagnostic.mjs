import {mkdir,readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {builds,locked} from '../E289-beginner-validation/scores.mjs';
import {decode} from '../E282-rating-models/compact.mjs';
import {choice} from '../E285-engine-performance/performance.mjs';
import {expectedPoints,engineExpectedPoints} from '../../../lib/public-scoring.js';
import {indices} from '../E294-decisive-mistakes/legal.mjs';
import {component} from './loss.mjs';
import {study,ledger,panel} from './panel.mjs';

const stage=process.argv[2],start=Date.now(),revision=head();
assert(['train','replay'].includes(stage));
const code=await fingerprints(['diagnostic.mjs','diagnostic.md','test.json','results.json','loss.mjs'].map(k=>study+'/'+k));
committed(code,revision);
const parent=await read(study+'/test.json');
await locked(parent.code,parent.revision);
const primary=await read(study+'/results.json');
assert.equal(hash(json(primary)),parent.result);
const {data,verifyArtifact,games,manifest,Chess,membership}=await panel('train');
const inv=await read(ledger+'/first3-scores.json');
await locked(inv.binding.code,inv.session.revision);
assert.equal(inv.binding.membership,membership);assert.equal(inv.stage,'first3');assert.equal(inv.id,digest(inv.binding));
assert.equal(hash(json(manifest)),inv.binding.dataset);assert.equal(inv.binding.receipt,manifest.receipt);
assert.deepEqual(inv.binding.protocols,await configs());


assert.equal(inv.id,parent.collection);
assert.equal(parent.receipt,hash(json(data.receipt)));
const {quality:{outcome}}=await read('data/calibration.json');
const lower=(expectedPoints({cp:800},outcome)-expectedPoints({cp:500},outcome))/2;
assert(lower>.02);
const entries={},stats={};
for(const [e,n] of Object.entries(builds)){
  const path=ledger+'/first3-'+n+'.json.gz';
  assert.equal(parent.artifacts[path],inv.files[path].sha256);
  entries[e]=JSON.parse(verifyArtifact(await readFile(path),inv.files[path],path));
  assert.equal(entries[e].length,games.length);
  stats[e]={decisions:0,heavy:0,wdlZero:0,wdlSmall:0,oldSmall:0,minOld:1,lopsided:0,smallAndLopsided:0};
}
const joint={both:0,either:0,neither:0};
for(const [i,g] of games.entries()){
  const color=g.players.find(p=>p.id===g.focal).color;
  const roots=indices(Chess,g)[color];
  for(const records of Object.values(entries))assert.equal(records[i][0],digest(g));
  for(const {ply} of roots){
    let flagged=0;
    for(const [e,records] of Object.entries(entries)){
      const a=stats[e],pair=records[i][1][ply].map(decode);
      assert.equal(pair.at(-1).bestmove,g.moves[ply]);
      a.decisions++;
      const best=pair[0].score,played=pair.at(-1).score;
      if(component(best,played)<1)continue;
      a.heavy++;flagged++;
      const {wdl,cp}=choice(pair,outcome),old=(wdl+cp)/2;
      assert(old>=lower-1e-12);
      a.minOld=Math.min(a.minOld,old);
      const points=engineExpectedPoints(best),edge=points<=.1||points>=.9;
      if(edge)a.lopsided++;
      if(wdl===0)a.wdlZero++;
      if(wdl<=.02+1e-12){a.wdlSmall++;if(edge)a.smallAndLopsided++}
      if(old<=.02+1e-12)a.oldSmall++;
    }
    if(flagged===2)joint.both++;
    if(flagged)joint.either++;else joint.neither++;
  }
}
for(const [e,a] of Object.entries(stats)){
  const x=primary[e].all.movesCount;
  assert.equal(a.decisions,x.decisions);assert.equal(a.heavy,x.heavy);assert.equal(a.oldSmall,x.flat);
  assert.equal(joint.either+joint.neither,x.decisions);
}
assert.equal(stats.sf18.heavy+stats.sf19.heavy,joint.both+joint.either);
const result={lower,stats,joint};
const meta={stage,revision,code,command:'node '+study+'/diagnostic.mjs '+stage,role:'post-result diagnostic',
  receipt:parent.receipt,collection:inv.id,parent:parent.result,node:process.version,platform:process.platform,
  durationMs:Date.now()-start,checksum:hash(json(result)),result};
const out='research/runs/E298/diagnostic-'+start;
await mkdir(out,{recursive:true});
await writeFile(out+'/receipt.json',json(data.receipt),{flag:'wx'});
await writeFile(out+'/diagnostic.json',json(meta),{flag:'wx'});
console.log(out,JSON.stringify(result));
