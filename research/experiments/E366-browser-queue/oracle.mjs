import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {trials} from './protocol.mjs';

// Explicit first-pass oracle, independent of scheduler implementation.
// Lowercase tokens are successful completions. A restart is a separate job.
const table={
  healthy:['ab','ab'],transient:['A','Aba'],persistent:['A','AbA'],
  systemic:['A','ABAB'],later:['aB','aBb'],
  'mismatched-depth':['mb','mb'],'winning-alternative':['wb','wb'],cancel:['x','x']
};
const mode={a:'ok',b:'ok',A:'crash',B:'crash',m:'mixed',w:'alternative',x:'cancel'};
const root=t=>'bB'.includes(t)?2:0;
const fen='4k3/8/2p2p2/8/8/8/8/1R2K1R1 w - - 0 1';
const before=new Chess(fen);
before.move('Rb5');before.move('cxb5');
const moves=i=>i?['b1b5','c6b5']:[];
const first=i=>i?'g1g5':'b1b5';
const second=i=>i?'g1g2':'b1b2';
const init=['uci','isready','setoption name Threads value 1','setoption name Hash value 16',
  'setoption name Skill Level value 20','setoption name MultiPV value 2'];

function validateState(state,tokens) {
  assert.equal(state.unchanged,true);
  const a=tokens.includes('a'),b=tokens.includes('b'),w=tokens.includes('w');
  const label=ok=>ok?'brilliant':'best';
  assert.deepEqual(state.labels,[null,label(a),'good',label(b),'best']);
  // The deliberately off-top black reply loses 3.675 expected points.
  assert.deepEqual(state.grades,[null,a?10:9,5.8,b?10:9,9]);
  assert.deepEqual(state.pending,[...(!a&&!w?[0]:[]),...(!b?[2]:[])]);
  assert.equal(state.annotations.length,4);
  for (const i of [0,1,2,3]) {
    const ann=state.annotations[i];
    if (!(i===0&&(a||w)||i===2&&b)) { assert.equal(ann,null); continue; }
    const cps=[650,i===0&&w?550:0];
    const lines=[first(i),second(i)].map((pv,j)=>({score:{cp:cps[j]},pv,depth:16,bound:'exact',multipv:j+1}));
    const key=JSON.stringify([i?before.fen():fen,{initialFen:fen,moves:moves(i)},'sf19lite','sf19lite',16,32,20]);
    assert.deepEqual(ann,{key,count:2,result:{bestmove:first(i),score:{cp:650},pv:first(i),lines}});
  }
}

function expectedWorker() {
  return {commands:[...init],messages:['id name E366 synthetic','uciok','readyok'],errors:0,terminated:true};
}

export function verify(events,lifecycle) {
  assert.equal(events.length,trials.length+1);
  let count=0;
  const rows=[];
  const base=events[0].trace.primary;
  const numeric=JSON.parse(base);
  assert.equal(numeric.acc.w,100);
  assert(numeric.acc.b>90 && numeric.acc.b<100);
  assert(numeric.calibrated.w.rating>numeric.calibrated.b.rating);
  assert.equal(numeric.bests.length,4);
  assert.deepEqual(numeric.bests.map(b=>b.bestmove),['b1b5','e8d8','g1g5','f6g5']);
  for (const side of ['w','b']) {
    assert.equal(numeric.calibrated[side].ratingMethod,'context');
    assert(Number.isFinite(numeric.calibrated[side].rating));
  }
  for (const [j,{arm,scenario}] of trials.entries()) {
    const event=events[j],{trace:t}=event;
    assert.equal(event.type,'trial');
    assert.equal(event.arm,arm);
    assert(Number.isFinite(event.elapsed)&&event.elapsed>=0);
    assert.equal(t.name,scenario.name);
    assert.equal(t.primary,base);
    validateState(t.initial,'');
    const order=table[t.name][arm==='stock'?0:1];
    validateState(t.once.state,order);
    assert.equal(t.once.calls,order.length);
    assert.equal(t.once.cancelled,order==='x');
    if (order!=='x') assert.equal(t.sameOwner,true);
    assert.deepEqual(t.nav,{state:t.once.state,calls:t.once.calls,saves:t.once.saves});
    const reset=t.nav.state.pending.map(i=>i?'b':'a').join('');
    assert.equal(t.searches.length,order.length+reset.length);
    const workers=[];
    let history='',saved=0;
    for (const phase of [order,reset]) {
      let owner=null,dirty=false;
      for(const token of phase) {
        const i=root(token);
        if (!owner) { owner=expectedWorker();workers.push(owner); }
        const {prior,...attempt}=t.searches[history.length];
        assert.deepEqual(attempt,{root:i,mode:mode[token],worker:workers.length-1});
        validateState(prior,history);
        owner.commands.push('ucinewgame','position fen '+fen+(i?' moves b1b5 c6b5':''),'go depth 16');
        owner.messages.push('info depth 16 multipv 1 score cp 650 nodes 8000 pv '+first(i),
          'info depth '+(token==='m'?15:16)+' multipv 2 score cp '+(token==='w'?550:0)+' nodes 16000 pv '+second(i));
        history+=token;
        if (mode[token]==='crash') { owner.errors++; owner=null; }
        else if(token!=='x') owner.messages.push('bestmove '+first(i));
        if ('abw'.includes(token)) {
          dirty=true;
          if(token!=='w') validateState(t.saves[saved++],history);
        }
      }
      if(owner) owner.commands.push('quit');
      if(dirty) validateState(t.saves[saved++],history);
      if(history.length===order.length) assert.equal(t.once.saves,saved);
    }
    assert.equal(t.saves.length,saved);
    assert.deepEqual(t.workers,workers);
    validateState(t.final,history);
    assert.deepEqual(t.final.pending,[]);
    count+=workers.length;
    rows.push({name:t.name,arm,first:t.searches.slice(0,t.once.calls).map(s=>s.root),
      stored:t.once.state.annotations.flatMap((ann,i)=>ann?[i]:[]),
      awards:t.once.state.labels.flatMap((c,i)=>c==='brilliant'?[i-1]:[]),
      unresolved:t.nav.state.pending,afterReset:t.final.pending,workers:workers.length});
  }
  assert.deepEqual(events.at(-1),{type:'done',workers:count});
  assert.equal(lifecycle.attached.length,count);
  assert.equal(new Set(lifecycle.attached).size,count);
  assert.deepEqual([...lifecycle.attached].sort(),[...lifecycle.detached].sort());
  assert.equal(lifecycle.remaining,0);
  return {rows,workers:count};
}
