import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {Chess} from '../../../lib/chess.js';
import {read} from '../E382-full-reviews/assemble.mjs';
import {pgn as firstGame} from '../E382-full-reviews/fixture.js';
import {review} from '../E337-peer-runtime/synthetic.mjs';
import * as runtime from '../E337-peer-runtime/runtime.mjs';
import {sha256,encodeReference} from '../E337-peer-runtime/reference.mjs';
import {own,dir,build} from './assemble.mjs';
import {calculate} from './independent.mjs';
import {projection} from './gate.mjs';
import {game,names} from './games.mjs';
import {pools} from './reference.mjs';
import {verify,verifyTrace} from './oracle.mjs';
import {counts,describe,drained,idleBrowser,verifyAmbient,verifyLifecycle} from './lifecycle.mjs';

const {rows,prior}=pools(),bytes=encodeReference(rows,prior),digest=await sha256(bytes);
test('full app syntax, module references, legal controls and exact reference binding',()=>{
  const files=build();
  for(const name of own.filter(n=>n.endsWith('js')))
    execFileSync(process.execPath,['--input-type=module','--check'],{input:read(dir+'/'+name)});
  for(const [name,input] of Object.entries(files))if(name.endsWith('js')){
    execFileSync(process.execPath,['--input-type=module','--check'],{input});
    assert(!input.includes('../../../lib/'));
  }
  assert.equal(bytes.length,300649);
  assert.deepEqual(files['synthetic.bin'],bytes);
  assert(files['analysis.js'].includes(digest));
  assert(files['analysis.js'].includes('probe.peers?.reset()'));
  assert(files['analysis.js'].includes("()=>import('./peer-runtime.mjs')"));
  assert.equal(game('first').pgn,firstGame);
  for(const name of names){
    const fixture=game(name),board=new Chess();
    board.loadPgn(fixture.pgn);
    const line=board.history({verbose:true});
    assert.equal(line.length,fixture.total);
    for(const move of line)assert(new Chess(move.before).moves().length>1);
  }
});
function synthetic(style='mixed',white=1300){
  const {state,calibration}=review({style,white,black:1750});
  const board=new Chess();
  for(const {from,to} of state.positions.slice(1))board.move({from,to});
  state.pgn=board.pgn();
  const expected=calculate({pgn:state.pgn,white,black:1750,total:state.total,build:'sf19lite'},
    {pgn:state.pgn,bests:state.bests,engineBuild:'sf19lite'},calibration);
  return {state,calibration,expected};
}
test('independent replay and E337 agree across legal fabricated scores without live data',async()=>{
  for(const style of ['mixed','tail','perfect','miss']){
    const {state,calibration,expected}=synthetic(style);
    const priorState=structuredClone(state);
    const gate=projection({state:()=>state,calibration:()=>calibration,id:()=>style,open:()=>runtime,
      sha256:digest,load:()=>new Response(bytes)});
    assert.deepEqual(await gate.view('current'),{status:'inactive'});
    assert.equal(gate.metrics().modules,0);
    assert.deepEqual(await gate.view(runtime.VIEW),expected);
    assert.deepEqual(await gate.view(runtime.VIEW),expected);
    assert.deepEqual(state,priorState);
    state.settings.ratingMode='moves';
    assert.deepEqual(await gate.view(runtime.VIEW),expected);
    assert.equal(gate.metrics().files,1);
    state.activeEngineBuild='nnue';
    assert.deepEqual(await gate.view(runtime.VIEW),{status:'unavailable'});
    assert.equal(gate.metrics().files,1);
  }
});
test('superseded import and ignored cancellation cannot deliver the old account',async()=>{
  const first=synthetic(),second=synthetic('tail',1650);
  let current=first,name='first';
  const imported=Promise.withResolvers(),start=Promise.withResolvers(),release=Promise.withResolvers();
  let requests=0;
  const gate=projection({state:()=>current.state,calibration:()=>current.calibration,id:()=>name,
    open:()=>imported.promise,sha256:digest,load:async()=>{
      if(++requests===1){start.resolve();await release.promise;}
      return new Response(bytes);
    }});
  const obsolete=gate.view(runtime.VIEW);
  name='other';
  imported.resolve(runtime);
  assert.deepEqual(await obsolete,{status:'superseded'});
  assert.equal(requests,0);
  const old=gate.view(runtime.VIEW);
  await start.promise;
  gate.reset();
  current=second;name='second';
  assert.deepEqual(await gate.view(runtime.VIEW),second.expected);
  const completed=gate.metrics();
  assert.deepEqual(completed,{generation:1,refreshes:2,aborts:1,modules:1,files:2});
  release.resolve();
  assert.deepEqual(await old,{status:'superseded'});
  assert.deepEqual(await gate.view(runtime.VIEW),second.expected);
  assert.deepEqual(gate.metrics(),completed);
});

function control(){
  const events=[];
  function check(result,files,modules=1){
    const before={state:'a'.repeat(64),storage:'b'.repeat(64),dom:'c'.repeat(64),external:0};
    return {before,after:{...before},mutations:0,result,calls:{files,modules}};
  }
  function entry(name,restored=false){
    return {id:game(name).id,build:game(name).build,ordinary:'current',mode:restored?'context':'moves',
      restored,external:0,decisions:[10,10],primary:restored?0:1,go:20,workers:1,save:1,
      ordinaryCheck:check({status:'inactive'},0,0)};
  }
  function scored(name,restored=false,files=['short','sf18'].includes(name)?0:1){
    const side=rating=>({rating,estimate:rating,quality:98,raw:rating,percentile:.5,effectiveSides:30,softened:rating});
    const result=['sf18','short'].includes(name)?{status:'unavailable'}:
      {status:'ready',w:side(game(name).white),b:side(game(name).black)};
    return {identity:entry(name,restored),expected:structuredClone(result),...check(result,files)};
  }
  for(const name of names){
    const t={ready:entry(name),live:scored(name)};
    if(name==='first'){
      t.repeat=scored(name);
      t.mode=scored(name);
      t.mode.identity.mode='context';
      t.mode.identity.save++;
      t.reopened=entry(name,true);
      t.restored=scored(name,true);
      t.cold=entry(name,true);
      const start=check(t.cold,1);
      Object.assign(start.calls,{generation:1,refreshes:0,aborts:0});
      const transition={generation:2,modules:1,files:1,aborts:1,refreshes:1};
      const second=scored('second',true,2);
      second.calls={...transition,files:2,refreshes:2};
      const late=check({status:'superseded'},2);
      late.calls=second.calls;
      const short=scored('short',true,2);
      short.calls={...second.calls,generation:3};
      t.race={start,transition,second,late,repeat:structuredClone(second),shortTransition:{...short.calls},short};
    }
    events.push({type:'start',name},{type:'trial',name,trace:t});
  }
  const records=names.map(n=>game(n).id).sort();
  events.push({type:'done',records,keys:records.map(id=>'analysis:'+id)});
  return events;
}
test('offline replay rejects wrong evidence, extra work, DOM changes and stale events',()=>{
  const sample=control();
  assert.equal(verify(sample,0).views.length,10);
  for(const mutate of [
    t=>t.live.after.go=1,t=>t.restored.after.dom='x'.repeat(64),
    t=>t.mode.result.w.quality--,t=>t.race.transition.aborts--,
    t=>t.race.repeat.result.w.rating++,t=>t.race.short.calls.files++,
    t=>t.live.mutations++,t=>t.cold.ordinaryCheck.calls.modules++
  ]){
    const copy=structuredClone(sample);
    mutate(copy.at(-2).trace);
    assert.throws(()=>verify(copy,0));
  }
  assert.throws(()=>verify(sample,1));
});

test('diagnostic replay cannot waive the original combined zero-target gate',()=>{
  const sample=control();
  assert.equal(verifyTrace(sample).views.length,10);
  assert.throws(()=>verify(sample,3));
  const page='chrome-extension://control/analysis.html?secret=hidden#job';
  const rows=[
    ['page',page],['iframe',page],['other',page],['worker',page],
    ['shared_worker',''],['service_worker','chrome-extension://foreign/file.js'],
    ['worker','chrome-extension://control/engine/stockfish-19-lite-single.js'],
    ['page','chrome-extension://control/audit.html'],['tab','about:blank']
  ];
  const targets=rows.map(([type,url],i)=>describe({type,url,targetId:String(i),attached:false},'control'));
  assert.deepEqual(counts(targets),{worker:4,review:4,both:1,remaining:7});
  assert.equal(counts(targets).remaining,
    rows.filter(([type,url])=>type.includes('worker')||url.startsWith('chrome-extension://control/analysis.html')).length);
  assert.doesNotMatch(JSON.stringify(targets),/secret|hidden|foreign/);
  const census=(phase,items)=>({phase,targets:items,counts:counts(items)});
  const tabs={phase:'tabs',closed:names.map((name,i)=>({name,id:i+1,removed:true,absent:true}))};
  const pair=name=>{
    const i=names.indexOf(name);
    const page='p'+i,worker='w'+i;
    return [
      {phase:'Target.targetCreated',target:describe({targetId:page,type:'page',url:'chrome-extension://control/analysis.html#e382-'+(i+1)},'control')},
      {phase:'Target.targetCreated',target:describe({targetId:worker,type:'worker',url:'',parentId:i?null:page},'control')},
      {phase:'Target.targetDestroyed',id:worker},
      {phase:'Target.targetDestroyed',id:page}
    ];
  };
  const ambient=[0,20000,44500].map(offset=>({phase:'ambient',offset,requestMs:offset,responseMs:offset+1,inventory:[]}));
  const log=[...ambient,census('initial',[]),census('drain',[]),{phase:'preflight',clean:true,elapsedMs:250},
    ...names.flatMap(pair),tabs,census('final',targets),census('final',targets.slice(-2))];
  for(const entry of sample.filter(e=>e.type==='trial')){
    entry.trace.live.identity.terminated=1;
    if(entry.trace.mode)entry.trace.mode.identity.terminated=1;
  }
  assert.equal(verifyLifecycle(log,sample).terminationCalls,4);
  assert.equal(verifyLifecycle(log,sample).pairs[0].directPageLink,true);
  for(const id of ['p1','w2']){
    const partial=log.filter(e=>e.id!==id);
    assert.throws(()=>verifyLifecycle(partial,sample));
  }
  const wrong=structuredClone(log);
  wrong.find(e=>e.target?.id==='w0').target.parent='p2';
  assert.throws(()=>verifyLifecycle(wrong,sample));
  assert.throws(()=>verifyLifecycle(log.slice(0,-1),sample));
  assert.throws(()=>verifyLifecycle(log.slice(0,2),sample));
  for(const field of ['removed','absent']){
    const tampered=structuredClone(log);
    tampered.find(e=>e.phase==='tabs').closed[0][field]=false;
    assert.throws(()=>verifyLifecycle(tampered,sample));
  }
  const mismatch=structuredClone(log);
  mismatch.at(-1).targets.push(targets[0]);
  assert.throws(()=>verifyLifecycle(mismatch,sample));
  sample[1].trace.live.identity.terminated=0;
  assert.throws(()=>verifyLifecycle(log,sample));
});

test('only previously present external service workers may drain while the controller is blank',()=>{
  const target=(id,type='service_worker',url='chrome-extension://external/worker.js')=>
    describe({targetId:id,type,url},'control');
  const poll=(phase,...targets)=>({phase,targets,counts:counts(targets)});
  const blank=target('tab','page','about:blank'),old=target('old');
  const initial=poll('initial',blank,old),empty=poll('drain',blank);
  const gone={phase:'Target.targetDestroyed',id:'old'};
  assert(!drained([initial]));
  assert(!drained([initial,poll('drain',blank,old)]));
  assert(!drained([initial,empty]));
  assert(drained([initial,gone,empty]));
  for(const unexpected of [target('new'),target('worker','worker',''),
    target('internal','service_worker','chrome-extension://control/worker.js'),
    target('page','page','chrome-extension://control/analysis.html'),target('shared','shared_worker')]){
    assert.throws(()=>drained([initial,poll('drain',unexpected)]));
    if(unexpected.id!=='new')assert.throws(()=>drained([poll('initial',unexpected),empty]));
  }
  assert.throws(()=>drained([initial,gone,poll('drain',old)]));
  assert.throws(()=>drained([initial,{phase:'Target.targetCrashed',id:'old'},empty]));
  assert.throws(()=>drained([initial,{phase:'Target.targetCreated',target:target('late','other','')},empty]));
});

test('ambient idle only reads browser metadata before discovery and cannot waive active checks',async()=>{
  let time=0;
  const log=[],requests=[];
  await idleBrowser({
    clock:()=>time,sleep:async ms=>{time+=ms;},record:e=>log.push(e),
    send:async (...args)=>{
      requests.push([time,...args]);
      time+=requests.length===1?950:20;
      return {targetInfos:[
        {targetId:'tab',type:'page',attached:false,url:'about:blank',title:'private'},
        {targetId:'extra',type:'other',attached:false,url:'secret',title:'private'}
      ]};
    }
  });
  assert.equal(time,45000);
  assert.deepEqual(requests,[0,20000,44500].map(ms=>[ms,'Target.getTargets',{},false]));
  assert.doesNotMatch(JSON.stringify(log),/private|blank|secret|url/);
  assert.deepEqual(verifyAmbient(log).map(e=>e.total),[2,2,2]);
  assert.throws(()=>verifyAmbient(log.slice(1)));
  assert.throws(()=>verifyAmbient([{phase:'initial'},...log]));
  assert.throws(()=>verifyAmbient([...log.slice(0,2),{...log[2],responseMs:45001}]));
  const unredacted=structuredClone(log);
  unredacted[0].inventory[0].url='private';
  assert.throws(()=>verifyAmbient(unredacted));
  const unfamiliar=describe({targetId:'extra',type:'other',url:''},'control');
  const targets=[unfamiliar];
  assert.throws(()=>drained([...log,{phase:'initial',targets,counts:counts(targets)}]));
});
