import assert from 'node:assert/strict';
import {trials} from './protocol.js';

function status(phase) {
  const busy=phase==='busy',retry=phase==='retry'||busy;
  return {message:retry?'1 review has not been saved.':phase==='changed'?
    'This review changed elsewhere. Reopen it to see the saved version.':null,
    button:busy?'Saving…':retry?'Retry saving':null,
    visible:phase!=='clear',clickable:phase==='retry',busy,pending:retry?1:0,warn:retry};
}
const opened=(build,pending,awards)=>({state:'ready',build,available:true,pending,awards});
const initial=[4,6],positive=[0,4,6],complete=[0,2,4,6];
function stored(row,build,score,indices,guarded=false) {
  assert.match(row.primary,/^[0-9a-f]{64}$/);
  assert.match(row.raw,/^[0-9a-f]{64}$/);
  assert.match(row.history,/^[0-9a-f]{64}$/);
  assert.match(row.library,/^[0-9a-f]{64}$/);
  assert.equal(row.build,build);
  assert.equal(row.score,score);
  assert.equal(row.fav,true);
  assert.deepEqual(row.stored,indices);
  const awards=indices.filter(i=>i!==2),pending=complete.filter(i=>!indices.includes(i));
  assert.deepEqual(row.awards,awards);
  assert.deepEqual(row.status,guarded?{awards,pending,status:pending.length?'pending':'complete'}:null);
}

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
    const id='e379-'+name+'-'+arm,guarded=arm==='guarded';
    ids.push(id);
    assert.equal(t.id,id);
    const old=['late-flush','stale-retry'].includes(name)?'nnue':'sf19lite';
    const replace=!['transient','recover'].includes(name);
    const firstFails=['transient','recover','stale-retry'].includes(name);
    const finalFails=['recover','stale-retry','stale-final'].includes(name);
    const stale=guarded&&replace;
    const blockFirst=stale&&name==='late-both';
    const blockFlush=stale&&name.startsWith('late-');
    const changed=stale?'changed':'clear';
    stored(t.initial,old,650,initial);
    assert.deepEqual(t.a,opened(old,[0,2],initial));
    assert.deepEqual(t.b,t.a);
    if(replace) {
      stored(t.replacement,'sf19lite',810,[]);
      assert.notEqual(t.replacement.primary,t.initial.primary);
      assert.notEqual(t.replacement.history,t.initial.history);
    } else assert.equal(t.replacement,undefined);
    assert.deepEqual(t.first,status(firstFails?'retry':blockFirst?'changed':'clear'));
    const original=(row,indices)=>{
      assert.equal(row.primary,t.initial.primary);
      assert.equal(row.history,t.initial.history);
      stored(row,old,650,indices,guarded);
    };
    if(firstFails) assert.deepEqual(t.afterFirst,t.initial);
    else if(blockFirst) assert.deepEqual(t.afterFirst,t.replacement);
    else original(t.afterFirst,positive);
    assert.deepEqual(t.finish,{state:status(finalFails?'retry':blockFlush?'changed':'clear'),
      results:[!firstFails&&!blockFirst,!finalFails&&!blockFlush],searches:[0,2],terminated:1,dirty:true});
    if(finalFails) assert.deepEqual(t.afterFlush,t.afterFirst);
    else if(blockFlush) assert.deepEqual(t.afterFlush,t.replacement);
    else original(t.afterFlush,complete);
    if(finalFails) assert.deepEqual(t.click,{during:status('busy'),after:status(changed)});
    else assert.equal(t.click,undefined);
    assert.deepEqual(t.status,status(changed));
    const errors=[];
    if(firstFails) errors.push('E379 rejected write 1');
    if(finalFails) errors.push('E379 rejected write 2');
    if(blockFirst) errors.push('E379 superseded');
    if(stale) errors.push('E379 superseded');
    assert.deepEqual(t.stats,{attempted:2+Number(finalFails)-Number(blockFirst)-Number(stale),errors});
    if(stale) assert.deepEqual(t.final,t.replacement);
    else original(t.final,complete);
    const expected=stale?opened('sf19lite',complete,[]):old==='nnue'?{state:'declined'}:opened(old,[],positive);
    assert.deepEqual(t.reopen,expected);
    assert.deepEqual(t.afterReopen,t.final);
    rows.push({name,arm,afterFirst:t.first.button,afterQueue:t.finish.state.button,
      clicked:!!t.click,notice:t.status.message,saved:t.final.build,score:t.final.score,
      stored:t.final.stored,reopen:t.reopen.state,replacementPreserved:replace?t.final.raw===t.replacement.raw:null});
  }
  assert.deepEqual(events.at(-1),{type:'done',workers:0,
    keys:['library',...ids.map(id=>'analysis:'+id)].sort(),records:ids.sort()});
  return {rows,workers:0};
}

export const invariant=events=>events.map(event=>{
  const stable={...event};
  delete stable.elapsed;
  return stable;
});
