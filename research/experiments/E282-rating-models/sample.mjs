import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import os from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {cohort,study,ledger} from './panel.mjs';
import {configs,digest,queue} from './evidence.mjs';
import {decode,committed} from './compact.mjs';
import {features,evidence} from './features.mjs';
import {predict} from '../../../tools/calibration/fit-rating.mjs';
import {movesOnlyRating} from '../../../lib/public-scoring.js';

export const engines=['sf19','sf18'];
const core=['study.mjs','sample.mjs','metrics.mjs','compact.mjs','panel.mjs','evidence.mjs','moves.mjs',
  'features.mjs','peers.mjs','plan.md','stress.mjs'].map(n=>study+'/'+n).concat([
  'research/experiments/E281-paired-accuracy/panel.mjs','tools/calibration/fit-huber.mjs',
  'tools/calibration/fit-rating.mjs','tools/calibration/core.mjs','lib/public-scoring.js',
  'lib/calibrated-review.js','data/calibration.json',ledger+'/observations.json',ledger+'/manifest.json']);
export async function begin(stage){
  assert(['train','test','replay'].includes(stage));
  const start=Date.now(),revision=head(),code=await fingerprints(core);
  committed(code,revision);
  const out='research/runs/E282/'+stage+'-'+start;
  await mkdir(out,{recursive:true});
  const base=await cohort(stage==='train'?'train':'test');
  const {receipt,d004}=base;
  await writeFile(out+'/receipt.json',json(receipt),{flag:'wx'});
  const book=await read(ledger+'/observations.json');
  assert.equal(book.format,'E282-scores-v1');
  assert.equal(book.admission,hash(json({...receipt,purpose:'collect'})));
  assert.equal(book.dataset,hash(json(d004)));
  assert.deepEqual(book.protocols,await configs());
  for(const [files,ref] of [[book.inputs,book.session.revision],[book.code,book.revision]]){
    assert.deepEqual(await fingerprints(Object.keys(files)),files);
    committed(files,ref);
  }
  const calibration=await read('data/calibration.json');
  const meta={revision,command:'node '+study+'/study.mjs '+stage,stage,seed:282,code,
    start,platform:process.platform,node:process.version,cpu:os.cpus()[0].model,
    dataset:book.dataset,observations:hash(json(book)),receipt:hash(json(receipt)),inputs:{}};
  async function load(name,role){
    assert(role==='train'||role===(stage==='train'?'validation':'test')||stage==='replay'&&role==='validation');
    const file=ledger+'/'+name+'-'+role+'.json.gz',entry=book.files[file];
    const raw=JSON.parse(base.verifyArtifact(await readFile(file),entry,file));
    meta.inputs[file]=entry.sha256;
    const games=queue(base.games,name).filter(g=>g.split===role);
    assert.equal(raw.length,games.length);
    assert.equal(raw.length,entry.games);
    const rows=[];
    for(const [i,g] of games.entries()){
      const [key,packed]=raw[i];
      assert.equal(key,digest(g));
      const sides=evidence(base.Chess,g.moves,g.clock,g.timeControl,packed.map(pair=>pair.map(decode)),calibration.quality);
      for(const player of g.players){
        const {rating,color}=player,decisions=sides[color],x=features(decisions,g.timeControl);
        assert.equal(x.n,g.decisionCounts[color]);assert(x.n>=10);
        const row={...x,id:g.id,color,rating,ratingTarget:rating,split:role,month:g.sourceMonth,
          increment:Number(g.timeControl.split('+')[1])};
        if(name!=='depth18'){
          const model=calibration.movesOnly[name==='nodes18'?'sf18':'sf19'].model;
          row.shipped=movesOnlyRating(decisions,model);
          assert.equal(row.shipped,predict(model,x.legacy));
        }
        if(g.later?.focal===player.id){
          const {result,color:laterColor,opponent}=g.later;
          assert(['1-0','0-1','1/2-1/2'].includes(result));
          row.opponent=opponent.rating;
          row.outcome=result==='1/2-1/2'?.5:Number((result==='1-0')===(laterColor==='w'));
        }
        rows.push(row);
      }
    }
    return rows;
  }
  async function sample(engine,role){
    const moves=await load(engine==='sf18'?'nodes18':'nodes19',role);
    const indexes=new Map(moves.map(r=>[r.id+r.color,r]));
    const context=(engine==='sf18'?await load('depth18',role):moves).map(r=>{
      const fixed=indexes.get(r.id+r.color);
      assert.equal(r.n,fixed.n);
      return {...r,quality:engine==='sf18'?r.sf18Quality:r.sf19Quality,shipped:fixed.shipped};
    });
    assert.equal(context.filter(r=>r.outcome!=null).length,{train:300,validation:150,test:450}[role]);
    return {moves,context};
  }
  async function finish(result,models){
    const payload=json(result),modelBytes=Buffer.from(JSON.stringify(models));
    const compressed=gzipSync(modelBytes);
    const summary={...meta,durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS,
      result:hash(payload),model:{sha256:hash(compressed),uncompressedSha256:hash(modelBytes),bytes:compressed.length}};
    for(const [name,bytes] of Object.entries({'results.json':payload,'models.json.gz':compressed,'run.json':json(summary)}))
      await writeFile(out+'/'+name,bytes,{flag:'wx'});
    console.log(out,summary.result,summary.durationMs);
    return summary;
  }
  return {meta,calibration,sample,finish,base,out};
}
