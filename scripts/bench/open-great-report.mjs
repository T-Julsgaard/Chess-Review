import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {isDeepStrictEqual} from 'node:util';
import {hash} from '../../tools/calibration/io.mjs';
import {median,sum} from './two-line-metrics.mjs';
import {count,cost,frequency,policies,qualifies,route} from './open-great-metrics.mjs';

const dir='scratch/open-great/', read=p=>JSON.parse(readFileSync(dir+p+'.json'));
const digest=p=>hash(readFileSync(dir+p+'.json'));
const selected=policies.either10;
const games=[], checks=[], deep=[], signatures=new Set(), sources=new Set(), inputs=[];
const partial=process.argv.includes('--partial');
for(let k=0;k<100;k++) {
  if(partial && !existsSync(dir+'scheduled-'+k+'.json')) break;
  const raw=read(k), block=read('case-'+k), replay=read('scheduled-'+k);
  assert.equal(block.digest,digest(k));
  assert.equal(replay.digest,digest('case-'+k));
  inputs.push(block.digest);
  signatures.add(replay.sig);
  sources.add(raw.key);
  const {game}=block;
  assert.equal(game.index,k);
  const added=game.rows.filter(r=>!r.old && qualifies(r,15));
  assert.equal(replay.additions,count(added,r=>route(r,selected).check));
  assert.equal(replay.misses,added.length-replay.additions);
  assert.equal(replay.uniform,count(game.rows,r=>r.wide && r.gap>=15));
  games.push(game);
  if(k>=50) continue;
  const control=read('repeat-'+k);
  assert.equal(control.digest,replay.digest);
  for (const row of control.rows) {
    if(row.depth===18) {deep.push(row);continue;}
    const orig=raw.rows.find(x=>x.i===row.i);
    checks.push({game:k,i:row.i,ms:row.ms,agreement:row.agreement,equalWork:row.equalWork,
      sameLines:isDeepStrictEqual(row.result.lines,orig.trace[10].result.lines)});
  }
}
assert.equal(signatures.size,1);
assert.equal(sources.size,1);
assert(games.length>=50);
const total=(xs,f)=>sum(xs.map(f));
function describe(rows) {
  return {count:rows.length,recaptures:count(rows,r=>r.recapture),captures:count(rows,r=>r.capture),
    quiet:count(rows,r=>r.quiet),saves:count(rows,r=>r.save),recaptureSaves:count(rows,r=>r.recapture&&r.save),
    stillBehind:count(rows,r=>r.best< -100),runnerAhead:count(rows,r=>r.second>100),
    screenedOut:count(rows,r=>!route(r,selected).check)};
}
function stats(list) {
  const rows=list.flatMap(g=>g.rows);
  const old=rows.filter(r=>r.old);
  const details={};
  for (const t of [5,10,15,20]) {
    const more=rows.filter(r=>!r.old && qualifies(r,t));
    const lost=count(old,r=>r.gap<t);
    details[t]={extra:describe(more),uniformLost:lost,uniform:more.length+old.length-lost,
      hybrid:more.length+old.length,perGame:frequency(list,t),screen:cost(rows,selected,t)};
  }
  const extra=rows.filter(r=>!r.protected);
  const routed=extra.filter(r=>route(r,selected).check);
  const candidates=total(list,g=>g.oldCandidates);
  const currentNodes=total(rows.filter(r=>r.protected),r=>r.nodes);
  const fullNodes=total(rows,r=>r.nodes);
  const nodes=total(extra,r=>route(r,selected).probe)+currentNodes+total(routed,r=>r.nodes);
  const serialized=list.map(game=>total(game.rows,r=>r.ms*(
    (route(r,selected).check?1:0)+route(r,selected).probe/r.nodes)));
  const current=list.map(g=>total(g.rows.filter(r=>r.protected),r=>r.ms));
  const all=list.map(g=>total(g.rows,r=>r.ms));
  const times=items=>({median:median(items),p90:items.slice().sort((a,b)=>a-b)[Math.ceil(.9*items.length)-1]});
  const candidateCount=total(list,g=>g.wideCandidates);
  return {games:list.length,plies:total(list,g=>g.plies),old:describe(old),
    oldCandidates:candidates,wideCandidates:candidateCount,
    offers:total(list,g=>g.offers),brilliant:total(list,g=>g.brilliant),
    roots:rows.length,protected:rows.length-extra.length,coldProbes:extra.length,additionalChecks:routed.length,
    baselineNodes:currentNodes,expandedNodes:fullNodes,scheduledNodes:nodes,
    modelMs:{current:times(current),expanded:times(all),scheduled:times(serialized)},
    uniform15:describe(rows.filter(r=>r.wide && r.gap>=15)),
    removed15:describe(rows.filter(r=>r.old && r.gap<15)),
    thresholds:details,policies:Object.fromEntries(Object.entries(policies).map(([name,value])=>[name,cost(rows,value,15)]))};
}
// Pair old full-search timings with the same roots. A fresh screen gets
// a fraction of that root's observed time proportional to its probe nodes.
// Also report the direct sensitivity check with independently timed probes.
const full=games.filter(g=>g.full);
assert.equal(full.length,15);
const base=process.env.TWO_LINE_RUN || 'scratch/budget-source/scratch/two-line-budgets';
const byGame=full.map(g=>{
  const record=JSON.parse(readFileSync(base+'/'+g.index+'.json'));
  assert.equal(record.id,read(g.index).id);
  const ms=i=>record.rows.find(r=>r.i===i).results[16].ms;
  const primary=total(record.scored,r=>r.ms);
  const old=new Set([0,...g.rows.filter(r=>r.protected).map(r=>r.i)]);
  const confirm=new Set([0,...g.rows.filter(r=>route(r,selected).check).map(r=>r.i)]);
  const expanded=new Set([0,...g.rows.map(r=>r.i)]);
  const probe=g.rows.filter(r=>!old.has(r.i));
  const cost=set=>total([...set],ms);
  const estimate=total(probe,r=>ms(r.i)*route(r,selected).probe/r.nodes);
  const actual=total(probe,r=>checks.find(c=>c.game===g.index && c.i===r.i).ms);
  return {primary,full:total(record.rows,r=>r.results[16].ms),roots:record.rows.length,
    old:cost(old),oldRoots:old.size,expanded:cost(expanded),expandedRoots:expanded.size,
    confirm:cost(confirm),confirmRoots:confirm.size,probes:probe.length,
    scheduled:cost(confirm)+estimate,sensitivity:cost(confirm)+actual};
});
const savings={};
for(const col of ['old','expanded','scheduled','sensitivity']) {
  savings[col]={medianVsFull:median(byGame.map(g=>1-(g.primary+g[col])/(g.primary+g.full))),
    medianAlternativesVsFull:median(byGame.map(g=>1-g[col]/g.full)),
    faster:count(byGame,g=>g[col]<g.full)};
}
const calibration=stats(games.slice(0,50));
const aggregate={games:games.length,rawEvidence:hash(JSON.stringify(inputs)),development:calibration,
  replication:games.length>50 ? stats(games.slice(50)) : null,all:stats(games),
  controls:{games:full.length,plies:total(full,g=>g.plies),savings,
    roots:Object.fromEntries(['roots','oldRoots','expandedRoots','confirmRoots','probes'].map(f=>[f,total(byGame,g=>g[f])])),
    cold10:{n:checks.length,sameFacts:count(checks,c=>c.agreement),sameWork:count(checks,c=>c.equalWork),
      sameLines:count(checks,c=>c.sameLines)},deep18:{n:deep.length,sameBest:count(deep,r=>r.same),
      held:count(deep,r=>r.held),recaptures:count(deep,r=>r.recapture),heldRecaptures:count(deep,r=>r.recapture&&r.held)}}};
console.log(JSON.stringify(aggregate,(_,v)=>typeof v==='number'?+v.toFixed(5):v,2));
