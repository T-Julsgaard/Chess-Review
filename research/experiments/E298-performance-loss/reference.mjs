import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {queue,configs,digest} from '../E282-rating-models/evidence.mjs';
import {ledger as D4,cohort} from '../E282-rating-models/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {builds,locked} from '../E289-beginner-validation/scores.mjs';
import {partition,ledger as D11} from '../E290-beginner-peers/panel.mjs';
import {pack,study as prior} from '../E291-error-direction/base.mjs';
import {study} from './panel.mjs';
import {evaluate} from './loss.mjs';
import {indices} from '../E294-decisive-mistakes/legal.mjs';

const stage=process.argv[2],revision=head(),start=Date.now();
assert(['train','replay'].includes(stage));
const D10='research/datasets/D010-beginner-training';
const code=await fingerprints([D4+'/manifest.json',D4+'/observations.json',D10+'/manifest.json',
  D11+'/manifest.json',D11+'/reference-scores.json',prior+'/prepare.json',prior+'/base.mjs',
  'research/experiments/E290-beginner-peers/panel.mjs','research/experiments/E289-beginner-validation/scores.mjs',
  ...['panel','evidence','compact'].map(x=>'research/experiments/E282-rating-models/'+x+'.mjs'),
  'research/experiments/E285-engine-performance/performance.mjs','lib/public-scoring.js','data/calibration.json',
  ...['loss.mjs','train.json'].map(f=>'research/experiments/E295-recovery/'+f),
  'research/experiments/E294-decisive-mistakes/loss.mjs','research/experiments/E294-decisive-mistakes/legal.mjs',
  ...['reference.mjs','panel.mjs','plan.md','loss.mjs'].map(x=>study+'/'+x)]);
committed(code,revision);
const {data,Chess,verifyArtifact,games,d004}=await cohort('train');
const receipt=data.receipt,admission=hash(json({...receipt,purpose:'collect'})),artifacts={};
const load=async(file,meta)=>{
  artifacts[file]=meta.sha256;
  return JSON.parse(verifyArtifact(await readFile(file),meta,file));
};

const prepared=await read(prior+'/prepare.json');
await locked(prepared.code,prepared.revision);
assert.equal(prepared.receipt,hash(json(receipt)));
const all=await load(prior+'/rows.json.gz',prepared.rows);
const frozen=all.filter(r=>r.role!=='validation');
const {quality:{outcome}}=await read('data/calibration.json');
const parent=await read(D10+'/manifest.json'),manifest=await read(D11+'/manifest.json');
assert.equal(parent.admission,admission);assert.equal(manifest.admission,admission);
await locked(parent.code,parent.revision);await locked(manifest.code,manifest.revision);
const path=D10+'/train.json.gz';
const {reference,fit}=partition(await load(path,parent.files[path]));
assert.equal(hash(json(reference)),manifest.reference.sha256);
const inv=await read(D11+'/reference-scores.json'),book=await read(D4+'/observations.json');
await locked(inv.binding.code,inv.session.revision);
assert.equal(inv.id,digest(inv.binding));assert.equal(inv.binding.dataset,hash(json(manifest)));
assert.equal(inv.binding.receipt,admission);assert.equal(inv.stage,'reference');
assert.equal(book.dataset,hash(json(d004)));assert.equal(book.admission,admission);
assert.deepEqual(inv.binding.protocols,await configs());assert.deepEqual(book.protocols,inv.binding.protocols);
const people=new Set(fit.flatMap(g=>g.players.map(p=>p.id)));

const prev='research/experiments/E295-recovery';
const previous=await read(prev+'/train.json');
await locked(previous.code,previous.revision);
assert.equal(previous.receipt,hash(json(receipt)));
const control=await load(prev+'/reference.json.gz',previous.reference);
assert.equal(control.length,6300);
const rows=[];
for(const role of ['train','reference']){
  const ref=role==='reference',a=ref?reference:queue(games.filter(g=>g.split===role),'nodes19');
  assert.equal(a.length,ref?300:2850);
  const scores={};
  for(const n of Object.values(builds)){
    const f=ref?D11+'/reference-'+n+'.json.gz':D4+'/'+n+'-train.json.gz';
    scores[n]=await load(f,(ref?inv:book).files[f]);
    assert.equal(scores[n].length,a.length);
  }
  for(const [i,g] of a.entries()){
    const moves=indices(Chess,g);
    for(const {color,rating,id} of g.players){
      assert(!people.has(id));people.add(id);
      const old=frozen[rows.length],record={role,y:rating};
      assert.equal(role,old.role);assert.equal(rating,old.y);
      for(const [e,n] of Object.entries(builds)){
        const [key,packed]=scores[n][i];
        assert.equal(key,digest(g));assert.equal(packed.length,g.moves.length);
        const x=evaluate(packed,moves[color],outcome);
        // JSON converts negative zero to zero. Still require exact numeric equality.
        assert(x.quality===old[e].quality);
        const {length,legal}=old[e].stats;
        assert(Math.abs(length-Math.log1p(x.n))<1e-10);
        assert(x.adjusted===control[rows.length][e].adjusted);
        assert(x.final===control[rows.length][e].final&&x.quality===control[rows.length][e].quality);
        record[e]={candidate:x.candidate,final:x.final,quality:x.quality,adjusted:x.adjusted,stats:{length,legal}};
      }
      rows.push(record);
    }
    if(i===11||i===a.length-1)console.log(role,'verified games',i+1);
  }
}
assert.equal(rows.length,6300);
const [gz,referenceInfo]=pack(rows),meta={stage,revision,code,artifacts,
  command:'node '+study+'/reference.mjs '+stage,receipt:hash(json(receipt)),
  cpu:os.cpus()[0].model,platform:process.platform,node:process.version,
  games:3150,rows:rows.length,d004:book.dataset,d010:inv.id,reference:referenceInfo,
  durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS};
assert.deepEqual(code,await fingerprints(Object.keys(code)));
if(stage==='replay')assert.deepEqual(referenceInfo,(await read(study+'/train.json')).reference);
const out='research/runs/E298/reference-'+start;
await mkdir(out,{recursive:true});
for(const [file,b] of [['train.json',json(meta)],['reference.json.gz',gz],['receipt.json',json(receipt)]])
  await writeFile(out+'/'+file,b,{flag:'wx'});
console.log(out,rows.length,referenceInfo.sha256,meta.durationMs);
