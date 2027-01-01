import assert from 'node:assert/strict';
import {trials} from './protocol.js';

const all=[0,2,4,6];
const missing=stored=>all.filter(i=>!stored.includes(i));
const pending=(awards,stored)=>({awards,pending:missing(stored),status:stored.length===4?'complete':'pending'});
const ready=(build,stored=[],awards=stored)=>({state:'ready',build,available:true,pending:missing(stored),awards});

export function verify(events,lifecycle) {
  assert.equal(events.length,trials.length+1);
  assert.deepEqual(lifecycle,{attached:[],detached:[],remaining:0});
  const rows=[],ids=[];
  for(const [index,{name,arm}] of trials.entries()) {
    const event=events[index],t=event.trace;
    assert.equal(event.type,'trial');
    assert.equal(event.name,name);
    assert.equal(event.arm,arm);
    assert(Number.isFinite(event.elapsed)&&event.elapsed>0);
    const id='e375-'+arm+'-'+name,guarded=arm==='guarded';
    ids.push(id);
    assert.equal(t.id,id);
    const old=name==='archive'||name==='stale-build'?'nnue':'sf19lite';
    function stored(row,build,score,indices,awards=indices,marked=false) {
      assert.match(row.primary,/^[0-9a-f]{64}$/);
      assert.match(row.raw,/^[0-9a-f]{64}$/);
      assert.equal(row.build,build);
      assert.equal(row.score,score);
      assert.equal(row.fav,true);
      assert.deepEqual(row.stored,indices);
      assert.deepEqual(row.awards,awards);
      assert.deepEqual(row.status,marked?pending(awards,indices):null);
    }
    const before=t.initial,end=t.final;
    stored(before,old,650,name==='archive'?[0,2]:[]);
    if(name==='archive') {
      assert.deepEqual(t.first,guarded?{state:'read-only',build:'nnue',available:false,pending:[4,6],awards:[0,2]}:{state:'declined'});
      assert.deepEqual(t.controls.available,ready('nnue',[0,2]));
      assert.deepEqual(t.controls.removed,t.first);
      assert.deepEqual(t.controls.switched,{state:'declined'});
      assert.equal(t.action,guarded?'unavailable':'declined');
      assert.deepEqual(end,before);
    } else {
      assert.deepEqual(t.first,ready(old));
      assert.deepEqual(t.second,ready(old));
      assert.deepEqual(t.reopen,ready(end.build,end.stored,end.awards));
      if(name.startsWith('stale-')) {
        assert.equal(t.ack,false);
        assert.equal(t.queued,1);
        assert.equal(t.retained,guarded?1:0);
        const errors=['E375 injected write rejection'];
        if(guarded) errors.push('E375 stale primary');
        assert.deepEqual(t.errors,errors);
        stored(t.replacement,'sf19lite',810,[]);
        assert.notEqual(t.replacement.primary,before.primary);
        if(guarded) assert.deepEqual(end,t.replacement);
        else {
          assert.equal(end.primary,before.primary);
          stored(end,old,650,[0]);
        }
      } else {
        assert.equal(end.primary,before.primary);
        if(name==='simultaneous') {
          assert.deepEqual(t.ack,[true,true]);
          assert.deepEqual(t.errors,[]);
          const winner=end.stored[0];
          assert([0,2].includes(winner));
          const retained=guarded?[0,2]:[winner];
          stored(end,old,650,retained,retained,guarded);
        } else if(name==='same-index') {
          assert.equal(t.ack,!guarded);
          assert.equal(t.retained,guarded?1:0);
          assert.deepEqual(t.errors,guarded?['E375 conflicting result']:[]);
          stored(t.negative,old,650,[0],[],guarded);
          assert.equal(t.negative.primary,before.primary);
          if(guarded) assert.deepEqual(end,t.negative);
          else stored(end,old,650,[0]);
        } else {
          assert.equal(name,'interrupt');
          stored(t.before,old,650,[0],[0],guarded);
          assert.equal(t.before.primary,before.primary);
          assert.deepEqual(t.interrupted,t.before);
          assert.deepEqual(t.resume,ready(old,[0]));
          stored(end,old,650,[0,2],[0,2],guarded);
        }
      }
    }
    rows.push({name,arm,state:t.first.state,initial:old,final:end.build,score:end.score,
      stored:end.stored,awards:end.awards,pending:t.reopen?.pending??t.first.pending??null,
      retryRetained:t.retained??null});
  }
  assert.deepEqual(events.at(-1),{type:'done',workers:0,
    keys:['library',...ids.map(id=>'analysis:'+id)].sort(),records:ids.sort()});
  return {rows,workers:0};
}

// Either contender may be last in the stock simultaneous-write control.
// Verify that entire trace first. Normalize only this scheduling outcome.
export function invariant(events) {
  return events.map(event=>{
    const row=structuredClone(event);
    delete row.elapsed;
    if(row.name==='simultaneous' && row.arm==='stock') {
      row.trace.final={primary:row.trace.final.primary,singleWinner:true};
      delete row.trace.reopen;
    }
    return row;
  });
}
