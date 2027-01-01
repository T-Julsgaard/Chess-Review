import assert from 'node:assert/strict';
import {test} from 'node:test';
import {arms,cases,diagnostic} from './study.mjs';

const {traces}=await diagnostic();
const select=(name,arm)=>traces.find(t=>t.name===name&&t.arm===arm);
const numbers=t=>t.searches.map(s=>s.i).join('');
const builds=t=>t.workers.map(w=>w.build==='sf19lite'?'S':'N').join('');
const scored=t=>t.once.brilliant.join('');
const legacy=['stock','bounded'];
const all=[0,2,4,6];

test('complete paired traces, natural requests, exact UCI history and no leaks',()=>{
  assert.equal(traces.length,63);
  for(const name of Object.keys(cases)) for(const arm of arms) {
    const t=select(name,arm);
    assert.equal(t.complete,name!=='mixed-roots');
    assert.deepEqual(t.initial.pending,all);
    assert.deepEqual(t.initial.stored,[]);
    assert.deepEqual(t.initial.brilliant,[]);
    for (const s of [t.initial,t.once,t.nav,...t.accepted,...t.saves]) {
      assert(s.unchanged);
      assert.deepEqual(s.brilliant,s.usable);
      assert.deepEqual(s.pending,all.filter(i=>!s.brilliant.includes(i)));
    }
    assert.deepEqual(t.nav,t.once);
    assert.equal(t.sameOwner,true);
    assert.equal(t.navigationStarts,0);
    assert.deepEqual(t.protocolErrors,[]);
    for(const w of t.workers) {
      assert(w.closed);
      assert.equal(w.commands[0],'uci');
      if(w.commands.includes('go depth 16')) {
        assert.equal(w.boot,'ready');
        assert.deepEqual(w.commands.slice(1,6),['isready','setoption name Threads value 1',
          'setoption name Hash value 16','setoption name Skill Level value 20','setoption name MultiPV value 2']);
      }
    }
    for(const row of t.accepted) {
      const search=t.searches[row.search];
      assert.equal(search.i,row.i);
      assert(!search.fault);
      assert.equal(t.workers[search.worker].build,row.pathBuild);
      assert(row.stored.includes(row.i));
      if(arm!=='pinned') assert.equal(row.proof,null);
    }
  }
});

test('same-build controls and consistent verification in every pinned case',()=>{
  for(const name of ['healthy19','healthy18']) for(const arm of arms) {
    const t=select(name,arm);
    assert.equal(t.workers.length,1);
    assert.equal(numbers(t),'0246');
    assert.equal(scored(t),'0246');
  }
  for(const t of traces.filter(t=>t.arm==='pinned')) {
    assert(t.workers.length<=3);
    assert(t.searches.length<=6);
    assert(t.workers.every(w=>w.build===t.initial.builds[0]));
    assert.deepEqual(t.once.builds,t.initial.builds);
    assert(t.saves.every(s=>s.generation===1));
    for (const row of t.accepted) {
      assert.equal(row.generation,1);
      assert.equal(row.primary,row.keyBuild);
      assert.equal(row.primary,row.pathBuild);
      const name='Stockfish '+(row.primary==='sf19lite'?19:18)+' synthetic';
      assert.deepEqual(row.names,[name]);
      assert.deepEqual(row.proof,{build:row.primary,name});
    }
  }
});

test('both sustained startup failures can switch verification builds',()=>{
  for(const [name,order,pinned] of [['no-preferred19','SNSN','SS'],['no-preferred18','NSNS','NN']]) {
    for(const arm of legacy) {
      const t=select(name,arm);
      assert.equal(builds(t),order);
      assert.equal(scored(t),'0246');
      assert(t.cancelled); // the original job was superseded by a render
      assert(t.accepted.every(a=>a.primary!==a.pathBuild && a.pathBuild===a.keyBuild));
    }
    const t=select(name,'pinned');
    assert.equal(builds(t),pinned);
    assert.equal(numbers(t),'');
    assert.deepEqual(t.once.pending,all);
  }
  for(const arm of arms) {
    const t=select('no-boot',arm);
    assert.equal(builds(t),arm==='pinned'?'SS':'SN');
    assert.equal(numbers(t),'');
    assert.deepEqual(t.once.pending,all);
  }
});

test('transient and recovered primary fallback can mislabel cache ownership',()=>{
  for(const arm of legacy) {
    for(const name of ['single-boot-fault','handshake-timeout','fallback-review']) {
      const t=select(name,arm);
      assert.equal(builds(t),name==='fallback-review'?'S':'SNS');
      assert.equal(scored(t),'0246');
      assert.deepEqual(t.once.builds,['sf19lite','nnue']);
      assert(t.accepted.every(a=>a.pathBuild==='sf19lite'&&a.keyBuild==='nnue'));
      if(name==='fallback-review') assert(t.accepted.every(a=>a.primary==='nnue'));
    }
  }
  assert.equal(builds(select('single-boot-fault','pinned')),'SS');
  assert.equal(scored(select('single-boot-fault','pinned')),'0246');
  assert.equal(builds(select('fallback-review','pinned')),'N');
  assert.equal(scored(select('fallback-review','pinned')),'0246');
  const timeout=select('handshake-timeout','pinned');
  assert.equal(builds(timeout),'S');
  assert.equal(timeout.virtualMs,60500);
  assert.equal(numbers(timeout),'');
});

test('wrong, missing, changed and repeated worker names cannot certify pinned results',()=>{
  for(const name of ['wrong-major','no-name','renamed-during-search','renamed-then-restored','mixed-roots']) {
    for(const arm of legacy) assert.equal(scored(select(name,arm)),'0246');
    const t=select(name,'pinned'),changed=name.startsWith('renamed');
    assert.equal(numbers(t),changed?'02':'');
    assert.equal(scored(t),changed?'0':'');
    assert.equal(builds(t),name==='mixed-roots'?'':'S');
  }
});

test('transient transport recovery and system-wide crash budget',()=>{
  for(const [name,order] of [['one-search-fault','02460'],['two-search-faults','024604']]) {
    assert.equal(numbers(select(name,'stock')),'0');
    assert.equal(scored(select(name,'stock')),'');
    for(const arm of ['bounded','pinned']) {
      const t=select(name,arm);
      assert.equal(numbers(t),order);
      assert.equal(scored(t),'0246');
    }
  }
  const dead=arms.map(arm=>select('dead-at-every-root',arm));
  assert.deepEqual(dead.map(numbers),['0','024602','024']);
  assert.deepEqual(dead.map(t=>t.workers.length),[1,6,3]);
  assert(dead.every(t=>!t.accepted.length));
});

test('after a valid first result and a crash, fallback invalidates earlier evidence',()=>{
  const bounded=select('reboot-after-success','bounded');
  assert.equal(builds(bounded),'SSNSN');
  assert.equal(numbers(bounded),'02246');
  assert.deepEqual(bounded.accepted[0].brilliant,[0]);
  assert.deepEqual(bounded.once.stored,all);
  assert.deepEqual(bounded.once.usable,[2,4,6]);
  assert.deepEqual(bounded.once.pending,[0]);
  assert(bounded.accepted.slice(1).every(a=>a.primary!==a.pathBuild));
  for (const arm of ['stock','pinned']) {
    const t=select('reboot-after-success',arm);
    assert.equal(numbers(t),'02');
    assert.equal(scored(t),'0');
    assert.deepEqual(t.once.pending,[2,4,6]);
  }
});

test('explicit stop and a generation-only negative control',()=>{
  for(const arm of arms) {
    const boot=select('cancel-during-boot',arm),mid=select('cancel-during-search',arm);
    assert(boot.cancelled&&mid.cancelled);
    assert.equal(numbers(boot),'');
    assert.equal(numbers(mid),'02');
    assert.equal(scored(mid),'0');
    assert.equal(scored(select('changed-generation',arm)),arm==='pinned'?'0':'0246');
  }
});

test('stopping an unresolved handshake can still allow a new fallback-triggered job',()=>{
  for(const arm of arms) {
    const t=select('cancel-silent-boot',arm);
    assert.equal(t.cancelled,true);
    assert.equal(builds(t),arm==='pinned'?'S':'SNS');
    assert.equal(numbers(t),arm==='pinned'?'':'0246');
    assert.equal(scored(t),arm==='pinned'?'':'0246');
    assert.equal(t.virtualMs,arm==='pinned'?500:62000);
  }
});

test('synthetic messages reproduce exactly',async()=>{
  assert.deepEqual((await diagnostic()).traces,traces);
});
