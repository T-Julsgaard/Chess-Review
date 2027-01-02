import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import {hash,json,read,fingerprints,head} from '../E281-paired-accuracy/panel.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {decode,verifyLegal} from '../E282-rating-models/compact.mjs';
import {display} from '../E285-engine-performance/performance.mjs';
import {indices} from '../E294-decisive-mistakes/legal.mjs';
import {audit} from '../E294-decisive-mistakes/audit.mjs';
import {result} from '../E294-decisive-mistakes/blind.mjs';
import {decisions} from '../E311-sf19-peers/model.mjs';
import {matched} from '../E322-weighted-histories/inputs.mjs';
import {key,skip} from '../E314-fresh-800/sparse.mjs';
import {panel,study as prior,ledger,rating,side} from '../E335-peer-confirmation/panel.mjs';
import {score} from '../E330-peer-quality/quality.mjs';
import {flag,table,revise,check} from './audit.mjs';

let phase='verification';
async function runStudy(){
  const [stage,revision,...rest]=process.argv.slice(2),task='test',start=Date.now();
  assert.equal(rest.length,0);assert.equal(os.availableParallelism(),1);
  assert.equal(revision,head());
  const self='research/experiments/E469-july-mate-audit';
  assert(['main','replay'].includes(stage));
  assert.match(revision,/^[0-9a-f]{40}$/);
  const study = 'research/experiments/E335-peer-confirmation';
  const june='research/experiments/E330-peer-quality';
  const peers = 'research/experiments/E313-narrow-peers';
  const code = await fingerprints([
    ...['plan.md','audit.mjs','study.mjs','study.test.mjs','replay.ps1'].map(k=>self+'/'+k),
    ...['E371-comparable-loss/loss','E452-rating-contrasts/ratings','E454-paired-loss/fit',
      'E460-combined-scores/blend','E467-mating-decision/link','E467-mating-decision/mate']
      .map(name=>'research/experiments/'+name+'.mjs'),
    ...['plan.md','study.mjs','metrics.mjs','metrics.test.mjs','replay.ps1'].map(name => study + '/' + name),
    ...['manifest.json','registration-replay.json','scores.json'].map(name => ledger + '/' + name),
    ...['panel.mjs','source.mjs','prior.mjs','collect.mjs'].map(name=>prior+'/'+name),
    ...['train.json','train-replay.json','train-results.json','metrics.mjs','quality.mjs'].map(k=>june+'/'+k),
    'research/experiments/E324-peer-visibility/metrics.mjs','research/experiments/E322-weighted-histories/inputs.mjs',
    'research/experiments/E291-error-direction/base.mjs',
    peers + '/train.json',peers + '/replay.json','data/calibration.json','lib/public-scoring.js',
    ...['E281-paired-accuracy/panel','E282-rating-models/compact','E282-rating-models/evidence',
      'E284-high-ratings/source','E285-engine-performance/performance','E289-beginner-validation/scores',
      'E289-beginner-validation/tactics','E293-strength-performance/performance',
      'E294-decisive-mistakes/legal','E294-decisive-mistakes/audit','E294-decisive-mistakes/blind',
      'E302-zero-opportunity/metrics','E311-sf19-peers/model','E313-narrow-peers/model',
      'E314-fresh-800/sparse','E314-fresh-800/metrics','E315-moves-recognition/metrics']
      .map(name => 'research/experiments/' + name + '.mjs')
  ]);
  await locked(code,revision);
  const {data,verifyArtifact,games,manifest,Chess,membership} = await panel(task);
  const receipt = hash(json(data.receipt));
  const records=await fingerprints(['test','test-replay','test-results'].map(k=>study+'/'+k+'.json'));
  await locked(records,revision);
  const original=await matched(study,task,task,data.receipt);
  const out='research/runs/E469/'+stage;
  await mkdir(out,{recursive:true});
  const save = (name, value) => writeFile(out + '/' + name + '.json',json(value),{flag:'wx'});
  await save('receipt',data.receipt);

  const inventory = await read(ledger + '/scores.json');
  await locked(inventory.binding.code,inventory.session.revision);
  assert.equal(inventory.stage,'collection');
  assert.equal(inventory.id,digest(inventory.binding));
  assert.equal(inventory.binding.dataset,hash(json(manifest)));
  assert.equal(inventory.binding.receipt,manifest.receipt);
  assert.deepEqual(inventory.binding.protocols,await configs());
  const role='test';
  const file=ledger+'/'+role+'-nodes19.json.gz',modelPath=peers+'/models.json.gz';
  const fit = await read(peers + '/train.json'), peerReplay = await read(peers + '/replay.json');
  await locked(fit.code,fit.revision);
  for (const k of ['code','inputs','model','receipt','result']) assert.deepEqual(fit[k],peerReplay[k],k);
  assert.equal(fit.receipt,hash(json({...data.receipt,purpose:'train'})));
  const artifact = async (path, entry) => JSON.parse(verifyArtifact(await readFile(path),entry,path));
  const models = await artifact(modelPath,fit.model), entries = await artifact(file,inventory.files[file]);
  const calibration = await read('data/calibration.json');
  const source=games.filter(g=>g.role===role);
  assert.equal(entries.length,source.length);
  assert.equal(entries.length,manifest.files[role].games);
  const artifacts={[file]:inventory.files[file].sha256,[modelPath]:fit.model.sha256};
  const seen = new Map(), coverage = {decisions:0,skipped:0,queries:0,repeated:0,parity:0};
  function checkedMoves(g, i) {
    const [signature,packed] = entries[i];
    assert.equal(signature,digest(g));
    assert.equal(packed.length,g.moves.length);
    const roots = indices(Chess,g)[side(g)], selected = new Set(roots.map(r => r.ply));
    const b = new Chess(), history = [];
    for (const [j,pair] of packed.entries()) {
      const played = g.moves[j];
      if (selected.has(j)) {
        const decoded = pair.map(decode);
        verifyLegal(b,decoded,played);
        coverage.decisions++;
        for (const [k,r] of decoded.entries()) {
          const token = key(history,k ? played : null);
          coverage.queries++;
          if (seen.has(token)) {
            assert.deepEqual(seen.get(token),r);
            coverage.repeated++;
          } else seen.set(token,r);
        }
      } else {
        skip(b,pair,played);
        coverage.skipped++;
      }
      history.push(played);
    }
    return decisions(packed,roots,g.moves,calibration.quality);
  }

  const meta={stage,task,revision,command:'node --max-old-space-size=6144 '+self+'/study.mjs '+stage+' '+revision,
    role:'July sensitivity to verified mating moves',records,original:original.result,seed:324,bootstrap:5000,workers:1,code,
    engine:'frozen nodes19, no new searches',protocols:hash(json(inventory.binding.protocols)),
    receipt,dataset:hash(json(manifest)),collection:inventory.id,membership,artifacts,
    node:process.version,cpu:os.cpus()[0].model,platform:process.platform};
  const run=await matched(june,'train','train',{...data.receipt,purpose:'train'});
  assert.notEqual(run.dataset,meta.dataset);
  assert.notEqual(run.membership,membership);
  assert.equal(inventory.binding.membership,membership);
  const path=june+'/models.json.gz';
  artifacts[path]=run.model.sha256;
  const reference=await artifact(path,run.model),histories=[];
  assert.equal(reference.length,30000);
  for(const k of ['receipt','protocols','dataset','collection','membership','artifacts','seed','bootstrap'])
    assert.deepEqual(meta[k],original[k],k);
  const mask=new Uint8Array(source.length);
  phase='historical scores and final positions';
  const before=Date.now();
  for(let offset=0;offset<source.length;offset+=3){
    const first=source[offset],y=rating(first),weight=first.weight;
    const triple=[];
    for(let i=offset;i<offset+3;i++){
      const g=source[i];
      assert.equal(g.focal,first.focal);assert.equal(g.weight,weight);
      const moves=checkedMoves(g,i);
      assert.equal(moves.length,g.decisionCounts[side(g)]);
      {
        const {events,...tactics}=audit(Chess,g.moves,side(g));
        assert.equal(events.length,moves.length);
        mask[i]=flag(Chess,g.moves,side(g),tactics,events);
        const parity=i<12||i%250===0;
        const actual=score(moves,rating(g),models,calibration,reference,parity);
        const fixed=rating(g)===y?actual:score(moves,y,models,calibration,reference,parity);
        if(actual&&parity){assert.equal(actual.account,display(rating(g)));coverage.parity++}
        triple.push({actual,fixed,tactics,result:result(g),n:moves.length});
      }
    }
    histories.push({y,weight,games:triple});
    const n=histories.length*3;
    if(n===36){
      const seconds=(Date.now()-before)*source.length/36000;
      console.log('Projected seconds',Math.round(seconds));assert(seconds<7200);
    }
    if(n%1500===0)console.log('Scored',n);
  }
  seen.clear();
  const used=source;
  assert.equal(coverage.decisions+coverage.skipped,used.reduce((s,g)=>s+g.moves.length,0));
  assert.equal(coverage.decisions,used.reduce((s,g)=>s+g.decisionCounts[side(g)],0));
  assert.equal(histories.length*3,manifest.files.test.games);
  assert.equal(histories.filter(r=>r.weight===1).length,manifest.quotas['2026-07'].general);
  assert.equal(histories.filter(r=>r.weight===0).length,manifest.quotas['2026-07'].below);
  phase='E335 exact comparison';
  const old=table(histories,coverage);
  assert.equal(hash(json(old)),original.result);
  console.log('Verified original E335 report',original.result);
  phase='revised comparison';
  const {movement,revised}=revise(histories,mask);
  const next=table(revised,coverage);
  check(old,next,movement);
  meta.mask={bytes:mask.length,sha256:hash(mask)};
  const results={movement,...next};
  assert.equal(revision,head());
  await locked(code,revision);await locked(records,revision);
  assert(Buffer.byteLength(json(results))<4*2**20);
  meta.result=hash(json(results));meta.durationMs=Date.now()-start;
  await save('results',results);
  await save('run',meta);
  console.log(out,meta.result,meta.durationMs);
}
runStudy().catch(error=>{
  console.error('E469 stopped',phase,error.code||error.name,String(error.stack)
    .split('\n').filter(l=>/^\s+at .*mjs:\d+/.test(l)).slice(0,5));
  process.exitCode=1;
});
