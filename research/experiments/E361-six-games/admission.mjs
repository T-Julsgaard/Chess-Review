import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {panel,ledger,side} from '../E297-longer-history/panel.mjs';
import {firstThree} from '../E298-performance-loss/panel.mjs';
import {hash,json,read,head,fingerprints,collectorFiles} from '../E281-paired-accuracy/panel.mjs';
import {configs,digest,sharedPrefixes} from '../E282-rating-models/evidence.mjs';
import {locked} from '../E289-beginner-validation/scores.mjs';
import {checkCompact,count,limit,pilot,projection} from './core.mjs';

export {ledger};
export const study='research/experiments/E361-six-games';
export const archive=study+'/last3-nodes19.json.gz',inventory=study+'/last3-scores.json';
export const proof=study+'/last3-verification.json';
const role='D017 development games 4-6, focal nonforced nodes19';
const membershipOf=games=>hash(json(games.map(g=>hash(json(g)))));
const firstFile=ledger+'/first3-nodes19.json.gz';

export async function dependencies(){
  const files=[...collectorFiles,...['admission.mjs','plan.md','analysis.md','runbook.md','core.mjs','core.test.mjs',
    'cache.mjs','collect.mjs'].map(k=>study+'/'+k),
    ...['manifest.json','registration-replay.json','first3-scores.json'].map(k=>ledger+'/'+k),
    ...['E297-longer-history/panel.mjs','E297-longer-history/source.mjs','E297-longer-history/prior.mjs',
      'E298-performance-loss/panel.mjs','E314-fresh-800/sparse.mjs','E294-decisive-mistakes/legal.mjs',
      'E008-human-quality-curves/code/queries.mjs','E289-beginner-validation/scores.mjs',
      'E282-rating-models/runner.mjs','E282-rating-models/compact.mjs','E282-rating-models/evidence.mjs',
      'E282-rating-models/panel.mjs','E283-performance-review/fresh.mjs','E284-high-ratings/source.mjs',
      'E284-high-ratings/panel.mjs','E285-engine-performance/cache.mjs','E285-engine-performance/lines.mjs']
      .map(k=>'research/experiments/'+k)];
  const code=await fingerprints([...new Set(files)]);
  await locked(code,head());
  return code;
}

export async function admit(purpose){
  assert(['train','collect'].includes(purpose));
  const base=await panel(purpose);
  const {games,manifest,Chess,data,verifyArtifact}=base;
  assert.equal(data.receipt.purpose,purpose);
  assert(manifest.id==='D017'&&manifest.role==='development');
  assert.equal(manifest.accounts,15505);
  assert.equal(games.length,2*count);
  const code=await dependencies();
  const replay=await read(ledger+'/registration-replay.json');
  for(const k of ['code','receipt','counts','quotas','accounts','games','file'])assert.deepEqual(manifest[k],replay[k]);
  const first=firstThree(games),last=games.filter((_,i)=>i%6>=3);
  assert(first.length===count&&last.length===count);
  for(let f=0;f<5;f++){
    assert.equal(first.filter(g=>g.fold===f).length,1329);
    assert.equal(last.filter(g=>g.fold===f).length,1329);
  }
  for(const [i,g] of last.entries()){
    assert(g.focal===first[i].focal&&g.fold===first[i].fold&&g.at>first[i].at);
    assert(g.sourceMonth==='2026-06'&&g.decisionCounts[side(g)]>=10);
  }
  const membership=membershipOf(games),firstMembership=membershipOf(first),lastMembership=membershipOf(last);
  const protocols=await configs();
  const firstInventory=await read(ledger+'/first3-scores.json'),inv=firstInventory;
  await locked(inv.binding.code,inv.session.revision);
  assert.equal(inv.id,digest(inv.binding));
  assert.equal(inv.stage,'first3');
  assert.equal(inv.binding.membership,firstMembership);
  assert.equal(inv.binding.dataset,hash(json(manifest)));
  assert.equal(inv.binding.receipt,manifest.receipt);
  assert.deepEqual(inv.binding.protocols,protocols);
  const firstScores=JSON.parse(verifyArtifact(await readFile(firstFile),inv.files[firstFile],firstFile));
  assert.equal(firstScores.length,count);
  const shared=sharedPrefixes(games),seen=new Map();
  for(const [i,[id,rows]] of firstScores.entries()){
    assert.equal(id,digest(first[i]));
    checkCompact(Chess,first[i],rows,false,shared,seen);
  }
  const binding={dataset:hash(json(manifest)),code,protocols,firstInventory:hash(json(inv)),
    firstMembership,membership:lastMembership,fullMembership:membership,seed:361,
    receipt:manifest.receipt,workers:limit,role};
  return {...base,first,last,membership,firstMembership,lastMembership,firstScores,firstInventory,
    shared,seen,binding};
}

// Only committed compact evidence and the completed verification attestation
// are consumed by analysis. The separate verify action rechecks all raw files.
export async function loaded(){
  const base=await admit('train');
  await locked(await fingerprints([inventory,proof]),head());
  const inv=await read(inventory),audit=await read(proof);
  const {parents,...binding}=inv.binding;
  assert.deepEqual(binding,base.binding);
  assert.equal(inv.stage,'last3');
  assert.equal(inv.id,digest(inv.binding));
  await locked(binding.code,inv.session.revision);
  assert.equal(inv.stats.done,count);
  assert.equal(inv.stats.plies,inv.stats.totalPlies);
  assert.equal(inv.stats.plies,base.last.reduce((s,g)=>s+g.decisionCounts[side(g)],0));
  assert.equal(inv.pilot.stats.done,pilot.length);
  assert.deepEqual(projection(inv.pilot.stats),inv.pilot.projection);
  assert(inv.pilot.projection.pass);
  assert.equal(audit.inventory,hash(json(inv)));
  assert.equal(audit.id,inv.id);
  assert.equal(audit.checks,inv.checks);
  assert.equal(audit.parents,hash(json(parents)));
  assert.equal(audit.receipt,binding.receipt);
  assert.deepEqual(audit.files,inv.files);
  assert.deepEqual(audit.stats,inv.stats);
  const lastScores=JSON.parse(base.verifyArtifact(await readFile(archive),inv.files[archive],archive));
  assert.equal(lastScores.length,count);
  for(const [i,[id,rows]] of lastScores.entries()){
    assert.equal(id,digest(base.last[i]));
    checkCompact(base.Chess,base.last[i],rows,true,base.shared,base.seen);
  }
  const rest={...base};
  delete rest.shared;
  delete rest.seen;
  return {...rest,lastScores,lastInventory:inv};
}
