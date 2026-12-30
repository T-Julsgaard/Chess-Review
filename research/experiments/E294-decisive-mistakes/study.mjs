import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {builds,locked,reviewer,dependencies} from '../E289-beginner-validation/scores.mjs';
import {audit} from './audit.mjs';
import {indices} from './legal.mjs';
import {decisions,measure} from './loss.mjs';
import {prepare,result} from './blind.mjs';
import {report} from './metrics.mjs';
import {rank} from '../E288-performance-tails/measure.mjs';
import {avg} from '../E293-strength-performance/strength.mjs';
import {pool,local} from '../E291-error-direction/context.mjs';
import {option} from '../E292-peer-confirmation/metrics.mjs';
import {study,ledger,panel,targets,band} from './panel.mjs';

const stage=process.argv[2],start=Date.now(),revision=head();
assert(['test','replay'].includes(stage));
const code=await fingerprints([...dependencies,
  ...['history.md','history.mjs','audit.mjs','legal.mjs','loss.mjs','blind.mjs','metrics.mjs','source.mjs','train.json',
    'plan.md','study.mjs','panel.mjs','supplement.md'].map(f=>study+'/'+f),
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

const train=await read(study+'/train.json');
await locked(train.code,train.revision);
assert.equal(train.receipt,hash(json({...data.receipt,purpose:'train'})));
const {score,artifact,artifacts}=await reviewer({data,verifyArtifact,Chess});
const rows=await artifact(study+'/reference.json.gz',train.reference);
assert.equal(rows.length,6300);
const {quality:{outcome}}=await read('data/calibration.json');
const entries={},ranks={};
for(const [e,n] of Object.entries(builds)){
  const path=ledger+'/test-'+n+'.json.gz';
  entries[n]=await artifact(path,inv.files[path]);
  assert.equal(entries[n].length,games.length);
  const old=pool(rows,e,null);
  const adjusted=pool(rows.map(r=>({...r,[e]:{...r[e],quality:r[e].adjusted}})),e,null);
  assert.equal(old.length,adjusted.length);
  assert.equal(old.filter(r=>r.rating<1000).length,924);
  ranks[e]=[old,adjusted].map(ref=>{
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
  for(let j=i;j<i+3;j++){
    const g=games[j],p=g.players.find(x=>x.id===g.focal);
    assert.equal(band(start),g.stratum);
    const tactics=audit(Chess,g.moves,p.color),roots=indices(Chess,g)[p.color];
    assert.equal(tactics.n,roots.length);
    const scored=score(g,Object.fromEntries(Object.keys(entries).map(k=>[k,entries[k][j]])),g.focal);
    assert.equal(scored.length,1);
    const r=scored[0];assert.equal(r.rating,p.rating);
    Object.assign(r,{tactics,start:g.stratum,outcome:result(g),person:i/3});
    for(const [e,n] of Object.entries(builds)){
      const a=decisions(entries[n][j][1],roots,outcome),x=measure(a);
      assert(x.quality===r[e].quality);
      const [old,adjust]=ranks[e],base=old(p.rating,a,x.quality),next=adjust(p.rating,a,x.adjusted);
      assert.equal(base.moves,r[e].moves);
      assert(base.effective>=30&&next.effective>=30);
      assert(Math.abs(base.effective-next.effective)<1e-8);
      Object.assign(r[e],x,base,{adjustedMoves:next.moves,adjustedPeer:next.peer});
      if(x.early){
        const prefix=a.slice(0,x.first.at),y=measure(prefix);
        assert.equal(y.adjusted,x.first.prefix);
        const b=old(p.rating,prefix,y.quality),c=adjust(p.rating,prefix,y.adjusted);
        Object.assign(r[e],{prefixMoves:b.moves,prefixPeer:b.peer,adjustedPrefixMoves:c.moves,
          adjustedPrefixPeer:c.peer,prefixSupport:Math.min(b.effective,c.effective)});
      }
    }
    group.push(r);
  }
  groups.push(group);
  if(groups.length%50===0)console.log('Scored players',groups.length);
}
const out='research/runs/E294/'+stage+'-'+start;
const review=await prepare(Chess,games,out);
const bands=Object.keys(targets).filter(k=>targets[k]);
for(const k of bands)assert.equal(groups.filter(g=>g[0].start===k).length,manifest.quotas[k]);
const both=groups.flat().filter(r=>r.sf19.first&&r.sf18.first);
const results={games:games.length,players:groups.length,quotas:manifest.quotas,option,review,
  agreement:{both:both.length,withinOne:both.filter(r=>Math.abs(r.sf19.first.at-r.sf18.first.at)<=1).length,
    either:groups.flat().filter(r=>r.sf19.first||r.sf18.first).length}};
for(const e of Object.keys(builds))results[e]=report(groups,e,bands);
assert.deepEqual(code,await fingerprints(Object.keys(code)));
const meta={stage,revision,code,artifacts,seed:294,command:'node '+study+'/study.mjs '+stage,
  dataset:hash(json(manifest)),collection:inv.id,receipt:hash(json(data.receipt)),cpu:os.cpus()[0].model,
  platform:process.platform,node:process.version,result:hash(json(results)),durationMs:Date.now()-start,
  peakKiB:process.resourceUsage().maxRSS};
await mkdir(out,{recursive:true});
for(const [name,value] of Object.entries({run:meta,results,receipt:data.receipt}))
  await writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});
console.log(out,meta.result,meta.durationMs);
