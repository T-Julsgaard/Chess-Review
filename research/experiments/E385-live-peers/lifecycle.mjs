import assert from 'node:assert/strict';
import {names} from './games.mjs';

// Browser-scope inventory only. These observations precede extension load,
// target discovery and the unchanged initial/drain and active-session gates.
const observations=[0,20000,44500];
export async function idleBrowser({send,record,clock,sleep}){
  const start=clock();
  const elapsed=()=>Math.floor(clock()-start);
  const until=async offset=>{
    while(elapsed()<offset)await sleep(offset-elapsed());
  };
  for(const offset of observations){
    await until(offset);
    const requestMs=elapsed();
    const {targetInfos}=await send('Target.getTargets',{},false);
    const inventory=targetInfos.map(({targetId:id,type,attached})=>({id,type,attached}));
    record({phase:'ambient',offset,requestMs,responseMs:elapsed(),inventory});
  }
  await until(45000);
}

export function verifyAmbient(log){
  const samples=log.filter(e=>e.phase==='ambient');
  assert.deepEqual(samples.map(e=>e.offset),observations);
  assert.deepEqual(log.slice(0,observations.length),samples);
  return samples.map(({offset,requestMs,responseMs,inventory},i)=>{
    assert(Number.isInteger(requestMs)&&Number.isInteger(responseMs));
    assert(offset<=requestMs&&requestMs<=responseMs&&responseMs<=(observations[i+1]??45000));
    assert.equal(new Set(inventory.map(t=>t.id)).size,inventory.length);
    for(const entry of inventory){
      assert.deepEqual(Object.keys(entry).sort(),['attached','id','type']);
      assert.equal(typeof entry.attached,'boolean');
      assert.equal(typeof entry.id,'string');
      assert.equal(typeof entry.type,'string');
    }
    return {requestMs,responseMs,total:inventory.length,workers:inventory.filter(t=>t.type.includes('worker')).length};
  });
}

// Retain the original union exactly. Keep only the route class, never the
// extension URL, title, BroadcastChannel token or browser context details.
export function describe(info,extensionId){
  const origin='chrome-extension://'+extensionId+'/';
  const review=info.url.startsWith(origin+'analysis.html');
  const route=review?'review':info.url.startsWith(origin+'audit.html')?'controller':
    info.url.startsWith(origin+'engine/stockfish-')?'stockfish':info.url.startsWith(origin)?'extension':
    info.url==='about:blank'?'blank':info.url?'other':'empty';
  const ordinal=review?Number(info.url.match(/#e382-(\d+)$/)?.[1]):null;
  return {id:info.targetId,type:info.type,subtype:info.subtype??null,
    parent:info.parentId??null,opener:info.openerId??null,game:names[ordinal-1]??null,
    parentFrame:info.parentFrameId??null,openerFrame:info.openerFrameId??null,
    attached:!!info.attached,route,worker:info.type.includes('worker'),review};
}
export function counts(targets){
  const out={worker:0,review:0,both:0,remaining:0};
  for(const t of targets){
    assert.equal(t.worker,t.type.includes('worker'));
    assert.equal(t.review,t.route==='review');
    if(t.worker)out.worker++;
    if(t.review)out.review++;
    if(t.worker&&t.review)out.both++;
    if(t.worker||t.review)out.remaining++;
  }
  return out;
}

// Only naturally idling, already-present external service workers qualify.
// The two ordinary blank pages and the browser UI are expected at startup.
export function drained(log){
  const initial=log.filter(e=>e.phase==='initial');
  assert.equal(initial.length,1);
  const original=initial[0].targets.filter(t=>t.worker).map(t=>t.id);
  const destroyed=new Set();
  for(const entry of log){
    if(entry.phase==='Target.targetDestroyed')destroyed.add(entry.id);
    if(entry.phase==='Target.targetCrashed')throw Error('Target crashed during startup');
    const observed=entry.targets??(entry.target?[entry.target]:[]);
    if(entry.targets)assert.deepEqual(entry.counts,counts(entry.targets));
    for(const t of observed){
      if(!t.review&&!t.worker&&(t.type==='browser_ui'||(t.type==='page'&&t.route==='blank')))continue;
      assert(original.includes(t.id)&&!destroyed.has(t.id)&&!t.attached&&
        t.type==='service_worker'&&t.route==='other'&&!t.review,'Unexpected startup target '+t.id);
    }
  }
  const polls=log.filter(e=>e.phase==='drain');
  return polls.length>0&&polls.at(-1).counts.remaining===0&&original.every(id=>destroyed.has(id));
}

function workerPairs(log,closed){
  const created=new Map(),destroyed=new Map(),info=new Map();
  for(const [index,entry] of log.entries()){
    if(entry.phase==='Target.targetCrashed')throw Error('Target crashed');
    if(entry.phase==='Target.targetDestroyed'){
      assert(!destroyed.has(entry.id),'Duplicate destruction');
      destroyed.set(entry.id,index);
    }
    if(!entry.target)continue;
    const t=entry.target;
    if(entry.phase==='Target.targetCreated'){
      assert(!created.has(t.id),'Duplicate creation');
      created.set(t.id,index);
    }
    if(!info.has(t.id))info.set(t.id,[]);
    info.get(t.id).push(t);
  }
  const seen=predicate=>[...info.keys()].filter(id=>info.get(id).some(predicate));
  const pages=seen(t=>t.review&&t.type==='page');
  const workers=seen(t=>t.worker);
  assert.equal(pages.length,names.length);
  assert.equal(workers.length,names.length);
  for(const id of [...pages,...workers]){
    assert(created.has(id)&&destroyed.get(id)>created.get(id),'Unpaired target '+id);
  }
  return names.map((name,i)=>{
    const page=pages[i],worker=workers[i];
    const trials=info.get(page).map(t=>t.game).filter(Boolean);
    if(trials.length)assert(trials.every(g=>g===name),'Incorrect game tab');
    if(i)assert(destroyed.get(workers[i-1])<created.get(page),'Overlapping trials');
    assert(created.get(page)<created.get(worker)&&created.get(worker)<destroyed.get(page),
      'Worker outside review interval');
    const target=info.get(worker);
    assert(target.every(t=>t.type==='worker'&&['empty','stockfish'].includes(t.route)),
      'Unrecognized worker');
    const links=target.flatMap(t=>[t.parent,t.opener,t.parentFrame,t.openerFrame]).filter(id=>pages.includes(id));
    assert(links.every(id=>id===page),'Incorrect worker owner');
    return {name,tab:closed[i].id,page,worker,gameFragment:!!trials.length,
      directPageLink:!!links.length,scriptObserved:target.some(t=>t.route==='stockfish')};
  });
}
export function verifyLifecycle(log,events){
  const ambient=verifyAmbient(log);
  const initial=log.filter(e=>e.phase==='initial');
  const snapshots=log.filter(e=>e.phase==='final');
  assert.equal(initial.length,1);
  assert(snapshots.length);
  for(const entry of [...initial,...snapshots]){
    assert.deepEqual(entry.counts,counts(entry.targets));
    assert.equal(entry.targets.length,new Set(entry.targets.map(t=>t.id)).size);
  }
  const last=snapshots.at(-1);
  assert.equal(last.counts.remaining,0,'Review or worker targets still present before browser close');
  const barrier=log.findIndex(e=>e.phase==='preflight');
  assert(barrier>0&&log.filter(e=>e.phase==='preflight').length===1);
  const preflight=log[barrier];
  assert(preflight.clean&&preflight.elapsedMs>=0&&preflight.elapsedMs<=60000);
  assert(!log.slice(0,barrier).some(e=>e.phase==='controller'||e.phase==='final'));
  assert(drained(log.slice(0,barrier)),'Unclean startup');
  const tabs=log.filter(e=>e.phase==='tabs');
  assert.equal(tabs.length,1);
  const closed=tabs[0].closed;
  assert.deepEqual(closed.map(t=>t.name),names);
  assert.equal(new Set(closed.map(t=>t.id)).size,names.length);
  for(const tab of closed) {
    assert(Number.isInteger(tab.id)&&tab.id>0);
    assert.equal(tab.absent,true);
    assert.equal(tab.removed,true);
  }
  let terminations=0;
  for(const name of names){
    const t=events.find(e=>e.type==='trial'&&e.name===name).trace;
    const final=name==='first'?t.mode.identity:t.live.identity;
    assert.equal(final.workers,1);
    assert.equal(final.terminated,final.workers);
    terminations+=final.terminated;
  }
  const pairs=workerPairs(log.slice(barrier+1),closed);
  return {ambient,removedTabs:closed.length,terminationCalls:terminations,initial:initial[0].counts,
    drained:preflight.clean,drainMs:preflight.elapsedMs,pairs,
    final:last.counts,terminalPolls:snapshots.length};
}
