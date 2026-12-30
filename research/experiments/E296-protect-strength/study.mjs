import {mkdir,writeFile} from 'node:fs/promises';
import os from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {builds,locked,reviewer,dependencies} from '../E289-beginner-validation/scores.mjs';
import {audit} from '../E294-decisive-mistakes/audit.mjs';
import {indices} from '../E294-decisive-mistakes/legal.mjs';
import {decisions,measure} from '../E295-recovery/loss.mjs';
import {result,prepare} from './kit.mjs';
import {predictor,onlyMoves,deps} from './board.mjs';
import {upper,predict,recorded} from './protect.mjs';
import {report} from './metrics.mjs';
import {rank} from '../E288-performance-tails/measure.mjs';
import {avg,strength} from '../E293-strength-performance/strength.mjs';
import {pool,local} from '../E291-error-direction/context.mjs';
import {option} from '../E292-peer-confirmation/metrics.mjs';
import {study,ledger,panel,targets,band} from './panel.mjs';

const stage=process.argv[2],start=Date.now(),revision=head();
assert(['test','replay'].includes(stage));
const prior='research/experiments/E295-recovery';
const code=await fingerprints([...dependencies,...deps,
  ...['history.mjs','paired.mjs','metrics.mjs','loss.mjs','train.json','panel.mjs','source.mjs','mates.mjs'].map(k=>prior+'/'+k),
  ...['kit.mjs','paired.mjs','metrics.mjs','source.mjs','index.html','protect.mjs','board.mjs','train.json',
    'plan.md','study.mjs','panel.mjs'].map(f=>study+'/'+f),
  ...['history','metrics','audit','legal','blind','loss','panel','source'].map(f=>'research/experiments/E294-decisive-mistakes/'+f+'.mjs'),
  ...['tactics.mjs','blind.mjs','review.html'].map(f=>'research/experiments/E289-beginner-validation/'+f),
  'research/experiments/E293-strength-performance/performance.mjs',
  'research/experiments/E293-strength-performance/strength.mjs',
  'research/experiments/E291-error-direction/context.mjs','research/experiments/E292-peer-confirmation/metrics.mjs',
  'research/experiments/E288-performance-tails/measure.mjs','research/experiments/E282-rating-models/peers.mjs',
  ledger+'/test-scores.json',ledger+'/manifest.json','data/calibration.json',
  'research/experiments/E289-beginner-validation/scores.mjs',
  'research/experiments/E285-engine-performance/performance.mjs',
  ...['compact','evidence','features','metrics','peers'].map(k=>'research/experiments/E282-rating-models/'+k+'.mjs')]);
committed(code,revision);
const {data,verifyArtifact,games,manifest,Chess}=await panel('test');
const inv=await read(ledger+'/test-scores.json');
await locked(inv.binding.code,inv.session.revision);
assert.equal(inv.stage,'test');assert.equal(inv.id,digest(inv.binding));
assert.equal(hash(json(manifest)),inv.binding.dataset);assert.equal(inv.binding.receipt,manifest.admission);
assert.deepEqual(inv.binding.protocols,await configs());

const train=await read(prior+'/train.json');
await locked(train.code,train.revision);
assert.equal(train.receipt,hash(json({...data.receipt,purpose:'train'})));
const {score,artifact,artifacts}=await reviewer({data,verifyArtifact,Chess});
const rows=await artifact(prior+'/reference.json.gz',train.reference);
assert.equal(rows.length,6300);
const fitted=await read(study+'/train.json');
await locked(fitted.code,fitted.revision);
assert.equal(fitted.receipt,train.receipt);
assert.equal(fitted.dataset,inv.binding.dataset);
const cal=await artifact(study+'/reference.json.gz',fitted.reference);
assert.equal(cal.length,targets.calibrate);
const boardSignal=await predictor({Chess,data,verifyArtifact},artifacts);
assert(games.every(g=>g.split==='test'));
const out='research/runs/E296/'+stage+'-'+start;
const review=await prepare(Chess,games,out);
const {quality:{outcome}}=await read('data/calibration.json');
const entries={},ranks={};
for(const [e,n] of Object.entries(builds)){
  const path=ledger+'/test-'+n+'.json.gz';
  entries[n]=await artifact(path,inv.files[path]);
  assert.equal(entries[n].length,games.length);
  const old=pool(rows,e,null);
  const adjusted=pool(rows.map(r=>({...r,[e]:{...r[e],quality:r[e].adjusted}})),e,null);
  const final=pool(rows.map(r=>({...r,[e]:{...r[e],quality:r[e].final}})),e,null);
  assert.equal(old.length,adjusted.length);assert.equal(final.length,old.length);
  assert.equal(old.filter(r=>r.rating<1000).length,924);
  ranks[e]=[old,adjusted,final].map(ref=>{
    const localRank=local(ref,[option]),global=ref.filter(r=>r.old).map(r=>({value:r.quality}));
    return (rating,a,q)=>{
      const stats={length:Math.log1p(a.length),legal:avg(a,r=>Math.log(r.legal))};
      const peer=localRank(rating,stats,q)[1];
      assert(peer.rank>=0&&peer.rank<=1&&peer.effective>0);
      const moves=rank(global,q).rank;
      assert(Number.isFinite(moves));
      return {moves,peer:peer.rank,effective:peer.effective};
    };
  });
}
const groups=[];
for(let i=0;i<games.length;i+=3){
  const group=[],start=games[i].players.find(p=>p.id===games[i].focal).rating;
  const signal=boardSignal(onlyMoves(games.slice(i,i+3)));
  const guard=upper(cal,signal),sensitivity=upper(cal,signal,.75);
  for(let j=i;j<i+3;j++){
    const g=games[j],p=g.players.find(x=>x.id===g.focal);
    assert.equal(band(start),g.stratum);
    const tactics=audit(Chess,g.moves,p.color),roots=indices(Chess,g)[p.color];
    assert.equal(tactics.n,roots.length);
    const scored=score(g,Object.fromEntries(Object.keys(entries).map(k=>[k,entries[k][j]])),g.focal);
    assert.equal(scored.length,1);
    const r=scored[0];assert.equal(r.rating,p.rating);
    Object.assign(r,{tactics,start:g.stratum,general:g.sample==='general',sample:g.sample,outcome:result(g),person:i/3});
    for(const [e,n] of Object.entries(builds)){
      const a=decisions(entries[n][j][1],roots,outcome),x=measure(a);
      assert(x.quality===r[e].quality);
      const [old,adjust,final]=ranks[e];
      const base=old(p.rating,a,x.quality),prev=adjust(p.rating,a,x.adjusted),next=final(p.rating,a,x.final);
      assert.equal(base.moves,r[e].moves);
      for(const v of [prev,next])assert(v.effective>=30&&Math.abs(v.effective-base.effective)<1e-8);
      Object.assign(r[e],x,base,{adjustedMoves:prev.moves,adjustedPeer:prev.peer,
        finalMoves:next.moves,finalPeer:next.peer});
      assert.equal(recorded(r.rating,next.peer).recordedStrength,r.rating);
      assert.equal(recorded(null,next.moves).recordedStrength,null);
    }
    group.push(r);
  }
  for(const e of Object.keys(builds)){
    const features=group.map(r=>{
      const {strength,plain,extraPlain,extra}=r[e];
      return {strength,plain,extraPlain,extra};
    });
    const d=predict(features,guard,sensitivity);
    assert(d.protected<=d.base&&d.hidden<=d.plain);
    group[0][e].decision=d;
  }
  groups.push(group);
  if(groups.length%50===0)console.log('Scored players',groups.length);
}
for(const [k,n] of Object.entries(manifest.quotas)){
  if(k!=='calibrate')assert.equal(groups.filter(g=>g[0].sample===k).length,n);
}
const bands=Object.keys(targets).filter(k=>!['general','calibrate'].includes(k));
const results={games:games.length,players:groups.length,quotas:manifest.quotas,option,review};
for(const e of Object.keys(builds)){
  results[e]={...report(groups,e,bands),baseline:strength(groups,e,false),
    generalBaseline:strength(groups.filter(g=>g[0].general),e,false)};
  assert(Math.abs(results[e].strength.all.base.mae-results[e].baseline.strength.three)<1e-8);
}
assert.deepEqual(code,await fingerprints(Object.keys(code)));
const meta={stage,revision,code,artifacts,seed:296,command:'node '+study+'/study.mjs '+stage,
  dataset:hash(json(manifest)),collection:inv.id,receipt:hash(json(data.receipt)),cpu:os.cpus()[0].model,
  platform:process.platform,node:process.version,result:hash(json(results)),durationMs:Date.now()-start,
  peakKiB:process.resourceUsage().maxRSS};
await mkdir(out,{recursive:true});
for(const [name,value] of Object.entries({run:meta,results,receipt:data.receipt}))
  await writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});
console.log(out,meta.result,meta.durationMs);
