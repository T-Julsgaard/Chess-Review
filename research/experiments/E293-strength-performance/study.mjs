import {mkdir,readFile,writeFile} from 'node:fs/promises';
import os from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {builds,locked,reviewer,dependencies} from '../E289-beginner-validation/scores.mjs';
import {audit} from '../E289-beginner-validation/tactics.mjs';
import {study as prior} from '../E291-error-direction/base.mjs';
import {pool,local} from '../E291-error-direction/context.mjs';
import {option} from '../E292-peer-confirmation/metrics.mjs';
import {study,ledger,panel,targets,band} from './panel.mjs';
import {strength,avg} from './strength.mjs';
import {performance,describe} from './performance.mjs';
import {mix} from './mix.mjs';
import {check} from './uncertainty.mjs';

const stage=process.argv[2],start=Date.now(),revision=head();
assert(['test','replay'].includes(stage));
const code=await fingerprints([...dependencies,study+'/performance.mjs',study+'/strength.mjs',study+'/mix.mjs',
  'research/experiments/E289-beginner-validation/tactics.mjs','research/experiments/E292-peer-confirmation/metrics.mjs',
  'research/experiments/E288-performance-tails/measure.mjs','research/experiments/E282-rating-models/peers.mjs',
  study+'/plan.md',study+'/study.mjs',study+'/panel.mjs',study+'/supplement.md',study+'/uncertainty.mjs',
  ledger+'/test-scores.json',ledger+'/manifest.json','data/calibration.json',
  'research/experiments/E289-beginner-validation/scores.mjs',
  'research/experiments/E285-engine-performance/performance.mjs',
  ...['base.mjs','context.mjs','prepare.json','followup.json','context-results.json'].map(k=>prior+'/'+k),
  ...['compact','evidence','features','metrics','peers'].map(k=>'research/experiments/E282-rating-models/'+k+'.mjs')]);
committed(code,revision);
const {data,verifyArtifact,games,manifest,Chess}=await panel('test');
const inv=await read(ledger+'/test-scores.json');
await locked(inv.binding.code,inv.session.revision);
assert.equal(inv.stage,'test');assert.equal(inv.id,digest(inv.binding));
assert.equal(hash(json(manifest)),inv.binding.dataset);assert.equal(inv.binding.receipt,manifest.admission);
assert.deepEqual(inv.binding.protocols,await configs());
const before=await read(prior+'/prepare.json'),follow=await read(prior+'/followup.json');
for(const t of [before,follow]){
  await locked(t.code,t.revision);
  assert.equal(t.receipt,hash(json({...data.receipt,purpose:'train'})));
}
const development=await read(prior+'/context-results.json');
assert.equal(hash(json(development)),follow.result);assert.equal(before.rows.sha256,follow.source);
const file=prior+'/rows.json.gz',artifacts={[file]:before.rows.sha256};
const rows=JSON.parse(verifyArtifact(await readFile(file),before.rows,file));
assert.equal(rows.length,8100);
const {score,artifact,artifacts:inputs}=await reviewer({data,verifyArtifact,Chess});
const entries={},peers={};
for(const [e,n] of Object.entries(builds)){
  assert(development[e].peers.alternatives.some(x=>x.pass&&json(x.setting)===json(option)));
  const path=ledger+'/test-'+n+'.json.gz';
  entries[n]=await artifact(path,inv.files[path]);
  assert.equal(entries[n].length,games.length);
  peers[e]=local(pool(rows,e,null),[option]);
}
Object.assign(artifacts,inputs);
const groups=[];
function context(g,color){
  const b=new Chess(),legal=[];
  for(const u of g.moves){
    if(b.turn()===color){
      const n=b._moves().length;
      if(n>1)legal.push(n);
    }
    b.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});
  }
  assert.equal(legal.length,g.decisionCounts[color]);
  return {length:Math.log1p(legal.length),legal:avg(legal,Math.log)};
}
for(let i=0;i<games.length;i+=3){
  const group=[],start=games[i].players.find(p=>p.id===games[i].focal).rating;
  for(let j=i;j<i+3;j++){
    const g=games[j],p=g.players.find(x=>x.id===g.focal);
    assert.equal(band(start),g.stratum);
    const tactics=audit(Chess,g.moves,p.color);
    assert.equal(tactics.n,g.decisionCounts[p.color]);
    const stats=context(g,p.color);
    const scored=score(g,Object.fromEntries(Object.keys(entries).map(k=>[k,entries[k][j]])),g.focal);
    assert.equal(scored.length,1);
    const r=scored[0];assert.equal(r.rating,p.rating);
    r.tactics=tactics;r.band=band(p.rating);
    r.outcome=g.result==='1/2-1/2'?.5:Number(g.result===(p.color==='w'?'1-0':'0-1'));
    for(const e of Object.keys(builds)){
      const x=r[e],[base,next]=peers[e](r.rating,stats,x.quality);
      const fixed=peers[e](start,stats,x.quality)[1];
      assert([base,next,fixed].every(v=>v.effective>0&&v.rank>=0&&v.rank<=1));
      if(r.rating>=1000)assert.equal(base.rank,next.rank);
      Object.assign(x,{peer:next.rank,expanded:base.rank,fixed:fixed.rank,effectivePeers:next.effective});
    }
    group.push(r);
  }
  groups.push(group);
  if(groups.length%50===0)console.log('Checked players',groups.length);
}
const results={games:games.length,players:groups.length,quotas:manifest.quotas,option};
for(const e of Object.keys(builds)){
  const byBand=Object.fromEntries(Object.keys(targets).map(k=>{
    const a=groups.filter(g=>g[0].band===k);
    assert.equal(a.length,manifest.quotas[k]);
    return [k,{strength:strength(a,e,false),performance:performance(a,e,false)}];
  }));
  const support=groups.flat().filter(r=>r[e].effectivePeers<30).length;
  results[e]={strength:strength(groups,e,true),performance:performance(groups,e,true),supportBelow30:support,
    byBand,tails:describe(groups,e),mix:mix(rows,groups.flat(),e),uncertainty:check(rows,groups,e,Object.keys(targets))};
}
assert.deepEqual(code,await fingerprints(Object.keys(code)));
const meta={stage,revision,code,artifacts,seed:293,command:'node '+study+'/study.mjs '+stage,
  dataset:hash(json(manifest)),collection:inv.id,receipt:hash(json(data.receipt)),cpu:os.cpus()[0].model,
  platform:process.platform,node:process.version,result:hash(json(results)),durationMs:Date.now()-start,
  peakKiB:process.resourceUsage().maxRSS};
const out='research/runs/E293/'+stage+'-'+start;
await mkdir(out,{recursive:true});
for(const [name,value] of Object.entries({run:meta,results,receipt:data.receipt}))
  await writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});
console.log(out,meta.result,meta.durationMs);
