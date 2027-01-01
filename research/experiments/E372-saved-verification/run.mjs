import assert from 'node:assert/strict';
import {availableParallelism} from 'node:os';
import {needsBrilliants} from '../../../lib/brilliant-moves.js';
import {hash} from '../E366-browser-queue/source.mjs';
import {arms,instance,baseline,lock} from './source.mjs';
import {overlay,attach,catalog} from './policy.mjs';

const [ref,mode,...extra]=process.argv.slice(2);
assert(!extra.length && (!mode||mode==='--trace'));
const sources=lock(ref);
const all=[0,2,4,6],none=[];
const scenarios=[
  {name:'honest19'},{name:'honest18',primary:'nnue'},
  {name:'negative',negative:true},{name:'different-winner',different:true},
  {name:'legacy',pending:all,edit:s=>{for(const i of all) delete s.bests[i].annotationSearch.result.verificationBuild;}},
  {name:'wrong-build',pending:[0],edit:s=>{s.bests[0].annotationSearch.result.verificationBuild={build:'nnue',name:'Stockfish 18 synthetic'};}},
  {name:'wrong-major',pending:[2],edit:s=>{s.bests[2].annotationSearch.result.verificationBuild.name='Stockfish 18 synthetic';}},
  {name:'cross-build',pending:all,edit:s=>{
    s.engineBuild='nnue';
    for(const i of all) {
      const row=s.bests[i].annotationSearch,key=JSON.parse(row.key);
      key[3]='nnue';row.key=JSON.stringify(key);
      row.result.verificationBuild={build:'nnue',name:'Stockfish 18 synthetic'};
    }
  }},
  {name:'header-only',edit:s=>{s.engineBuild='nnue';}},
  {name:'missing-header',edit:s=>{delete s.engineBuild;}},
  {name:'missing-response',pending:[0],edit:s=>{delete s.bests[0].annotationSearch.result;}},
  {name:'short-pair',pending:[0],edit:s=>{s.bests[0].annotationSearch.result.lines.pop();}},
  {name:'mixed-depth',pending:[0],edit:s=>{s.bests[0].annotationSearch.result.lines[1].depth--;}},
  {name:'stale-context',pending:[0],edit:s=>{s.bests[0].annotationSearch.key+='-stale';}},
  {name:'no-checks-yet',cut:0,pending:all},
  {name:'interrupted',cut:4,pending:[4,6]},
  {name:'stop-mid-recovery',cut:4,pending:[4,6],interrupt:'search',remaining:[6]},
  {name:'wrong-retry-worker',cut:4,pending:[4,6],identity:'wrong',remaining:[4,6]},
  {name:'unavailable-retry-worker',cut:4,pending:[4,6],boot:'preferred',remaining:[4,6]},
  {name:'mixed-primary',reject:true,edit:s=>{s.bests[5].calibration.build='nnue';}}
];
const wire=x=>JSON.parse(JSON.stringify(x));
const digest=x=>hash(JSON.stringify(x));
const indexes=rec=>rec.brilliants.map(m=>m.ply-1);
const bare=s=>JSON.stringify({evals:s.evals,bests:s.bests.map(root=>{
  const copy={...root};
  delete copy.annotationSearch;
  return copy;
})});
const view=state=>({awards:[...state.awards],pending:[...state.pending],build:state.build});

async function pass(arm,fixture,binding,source,delta,primary,scenario) {
  const {api,clock,record,output,warnings}=instance(arm,scenario);
  const saved=arm==='validated'?attach(binding,source.analysis,delta):wire(source.analysis);
  const restored=api.load(saved,scenario);
  if(!restored) {
    assert(scenario.reject);
    assert.equal(output.length,0);
    assert.equal(record.workers.length,0);
    return {rejected:true};
  }
  assert(!scenario.reject);
  const before=api.inspect();
  assert.equal(before.primary,primary);
  await api.begin();
  const firstOwner=api.owner();
  await clock.drain();
  for(const owner of new Set([firstOwner,api.owner()].filter(Boolean))) {
    assert(owner.promise && !owner.pending && !owner.engine);
    await owner.promise;
  }
  const after=api.inspect();
  api.stop();
  await clock.drain();
  assert.equal(after.primary,primary);
  assert(record.workers.every(w=>w.closed));
  for (const w of record.workers) if(w.commands.includes('go depth 16')) {
    assert.deepEqual([...w.commands.slice(1,6)],['isready','setoption name Threads value 1',
      'setoption name Hash value 16','setoption name Skill Level value 20','setoption name MultiPV value 2']);
  }
  assert.deepEqual(record.protocolErrors,[]);
  if(arm==='stock' && scenario.boot==='preferred')
    assert(warnings.length===1 && warnings[0][0].includes('fell back'));
  else assert.deepEqual(warnings,[]);
  for (const snapshot of output) assert.equal(bare(snapshot.analysis),bare(fixture.analysis));
  const next=wire(output.at(-1) || source);
  delete next.pending;
  const changes=arm==='validated'?overlay(binding,saved,after.pending,api.valid):null;
  const projection=arm==='validated'?wire(api.projection()).map(m=>m.ply-1):indexes(next.rec);
  if(arm==='validated') {
    assert(record.workers.every(w=>w.build===fixture.analysis.bests[0].calibration.build));
    assert.deepEqual(changes.entries.map(e=>e.index),all.filter(i=>!after.pending.includes(i)));
    assert.deepEqual(projection,[...after.awards]);
    if(output.length) assert.deepEqual(indexes(next.rec),projection);
  }
  return {
    saved:arm==='validated'?fixture:next,delta:changes,
    trace:{before:view(before),after:view(after),calls:record.searches.map(s=>s.i),
      starts:record.workers.map(w=>w.build),workers:record.workers,writes:output.map(s=>({
        primary:digest(bare(s.analysis)),build:s.analysis.engineBuild,
        awards:indexes(s.rec),pending:s.pending,backfillEligible:needsBrilliants(s.rec)})),
      projection,verification:changes?catalog(projection,changes.pending):null,
      overlay:changes?digest(changes):null}
  };
}

async function evaluate(scenario) {
  const {api,record,warnings}=instance('stock');
  const snapshot=wire(api.seed(scenario));
  assert.equal(record.workers.length,0);
  assert.deepEqual(warnings,[]);
  const primary=api.inspect().primary;
  const seedPending=snapshot.pending;
  // This field is recorded by the boundary observer. The shipped snapshot
  // has no pending list, so no restore is allowed to see it.
  delete snapshot.pending;
  scenario.edit?.(snapshot.analysis);
  const binding=digest(snapshot);
  const original=JSON.stringify(snapshot);
  const projections={recorded:indexes(snapshot.rec),seedPending,needsBackfill:needsBrilliants(snapshot.rec)};
  if(scenario.name==='honest19') {
    const reader=instance('stock');
    const old=wire(snapshot.rec);
    delete old.brilliants;
    assert.equal(needsBrilliants(old),true);
    projections.backfill=[...await reader.api.backfill(snapshot.analysis,old,scenario)];
    assert.equal(reader.record.workers.length,0);
    assert.deepEqual(reader.warnings,[]);
    projections.needsBackfillAfter=needsBrilliants({...old,brilliants:projections.backfill});
  }
  const traces={};
  for (const arm of arms) {
    const first=await pass(arm,snapshot,binding,snapshot,null,primary,scenario);
    if(first.rejected) {
      traces[arm]={rejected:true};
      continue;
    }
    const clean={primary:scenario.primary};
    const second=await pass(arm,snapshot,binding,wire(first.saved),wire(first.delta),primary,clean);
    const a=first.trace,b=second.trace;
    traces[arm]={first:a,second:b};
    if(arm==='validated') {
      const pending=scenario.pending||none,remaining=scenario.remaining||none;
      const expected=scenario.negative?none:scenario.different?[2,4,6]:all;
      assert.deepEqual(a.before.pending,pending,scenario.name);
      assert.deepEqual(a.before.awards,expected.filter(i=>!pending.includes(i)),scenario.name);
      assert.deepEqual(a.calls,scenario.boot||scenario.identity?none:pending,scenario.name);
      assert.deepEqual(a.after.pending,remaining,scenario.name);
      assert.equal(a.verification.status,remaining.length?'pending':'complete');
      assert.deepEqual(a.after.awards,expected.filter(i=>!remaining.includes(i)),scenario.name);
      assert.deepEqual(b.before,a.after,scenario.name);
      assert.deepEqual(b.calls,remaining,scenario.name);
      assert.deepEqual(b.after.pending,none,scenario.name);
      assert.equal(b.verification.status,'complete');
      assert.deepEqual(b.after.awards,expected,scenario.name);
      assert.deepEqual(b.projection,expected,scenario.name);
      if(!pending.length) assert.equal(a.starts.length,0);
      if(!remaining.length) assert.equal(b.starts.length,0);
    }
    assert.equal(JSON.stringify(snapshot),original);
  }
  return {name:scenario.name,binding,primary:hash(primary),projections,traces};
}

const results=[];
for(const scenario of scenarios) results.push(await evaluate(scenario));
assert.deepEqual(lock(ref),sources);
const metadata={baseline,ref,sources,node:process.version,cpus:availableParallelism(),synthetic:true,
  digest:digest(results),cases:results.length,arms};
const rows=results.map(({name,traces})=>{
  const outcomes=Object.fromEntries(arms.map(arm=>{
    const row=traces[arm];
    if(row.rejected) return [arm,'declined'];
    const {first:a,second:b}=row;
    const ids=x=>x.join('')||'-';
    return [arm,[ids(a.before.awards),ids(a.before.pending),ids(a.calls),ids(a.after.pending),ids(b.calls),ids(b.after.awards)]];
  }));
  return {name,...outcomes};
});
const compact={...metadata,backfill:results[0].projections,
  archived:results.filter(x=>['negative','no-checks-yet','interrupted'].includes(x.name))
    .map(x=>({name:x.name,...x.projections})),
  columns:['initialAwards','initialPending','firstPassRequests','pendingAfterFirstPass','secondPassRequests','finalAwards'],rows};
process.stdout.write(JSON.stringify(mode==='--trace'?{...metadata,results}:compact,null,2)+'\n');
