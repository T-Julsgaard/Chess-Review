import {mkdir,writeFile} from 'node:fs/promises';
import os from 'node:os';
import assert from 'node:assert/strict';
import {hash,json,head,read,fingerprints} from '../E281-paired-accuracy/panel.mjs';
import {committed} from '../E282-rating-models/compact.mjs';
import {configs,digest} from '../E282-rating-models/evidence.mjs';
import {study,ledger,panel,outcome} from './panel.mjs';
import {builds,dependencies,locked,reviewer} from './scores.mjs';
import {audit} from './tactics.mjs';
import {evaluate} from './metrics.mjs';
import {blocks} from './blind.mjs';

const stage=process.argv[2],start=Date.now(),revision=head();
assert(['test','replay'].includes(stage));
const code=await fingerprints([...dependencies,study+'/study.mjs',study+'/metrics.mjs',
  study+'/tactics.mjs',study+'/blind.mjs',study+'/review.html',ledger+'/scores.json',ledger+'/manifest.json']);
committed(code,revision);
const inv=await read(ledger+'/scores.json');
await locked(inv.binding.code,inv.session.revision);
assert.equal(inv.id,digest(inv.binding));assert.deepEqual(inv.binding.protocols,await configs());
const access=await panel('test'),{games,manifest,data,Chess}=access;
assert.equal(hash(json(manifest)),inv.binding.dataset);
assert.equal(inv.binding.receipt,manifest.admission);
const {score,artifact,artifacts}=await reviewer(access);
const names=Object.values(builds),scores={};
for(const name of names){
  const file=ledger+'/'+name+'.json.gz';
  scores[name]=await artifact(file,inv.files[file]);
  assert.equal(scores[name].length,games.length);
}
const groups=[],n=manifest.quotas.ordinary;
const out='research/runs/E289/'+stage+'-'+start;
await mkdir(out,{recursive:true});
const packets=await blocks(Chess,games.slice(n),out);
for(let i=0;i<games.length;){
  const band=games[i].stratum,single=i<n,group={id:i,band,rows:[]};
  for(let k=0;k<(single?1:2);k++,i++){
    const g=games[i],entries=Object.fromEntries(names.map(name=>[name,scores[name][i]]));
    assert.equal(g.stratum,band);assert.equal(single,g.focal===null);
    if(single){
      const rows=score(g,entries,null);
      assert.equal(rows.length,2);
      group.rows.push(...rows);
    }else{
      const p=g.players.find(x=>x.id===g.focal);
      // Complete the rule-only label before invoking either build's scoring.
      const tactics=audit(Chess,g.moves,p.color);
      assert.equal(tactics.n,g.decisionCounts[p.color]);
      const rows=score(g,entries,g.focal);
      assert.equal(rows.length,1);assert.equal(rows[0].rating,p.rating);
      if(!k)group.outcome=outcome(g,p);
      else assert.equal(group.outcome,outcome(g,p));
      group.rows.push({...rows[0],tactics});
    }
  }
  groups.push(group);
}
assert.equal(n*2+(groups.length-n)*3,manifest.accounts);
const results={...evaluate(groups),packets};
assert.deepEqual(code,await fingerprints(Object.keys(code)));
const meta={stage,revision,code,artifacts,seed:289,command:'node '+study+'/study.mjs '+stage,
  dataset:hash(json(manifest)),collection:hash(json(inv)),receipt:hash(json(data.receipt)),
  cpu:os.cpus()[0].model,platform:process.platform,node:process.version,result:hash(json(results)),
  durationMs:Date.now()-start,peakKiB:process.resourceUsage().maxRSS};
for(const [name,value] of Object.entries({run:meta,results,receipt:data.receipt}))
  await writeFile(out+'/'+name+'.json',json(value),{flag:'wx'});
console.log(out,meta.result,meta.durationMs);
