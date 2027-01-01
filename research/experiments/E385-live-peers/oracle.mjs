import assert from 'node:assert/strict';
import {names,game} from './games.mjs';

export function invariant(sample){
  assert.deepEqual(sample.before,sample.after,'View side effect');
  for(const key of ['state','storage','dom'])assert.match(sample.before[key],/^[a-f0-9]{64}$/);
  assert.equal(sample.mutations,0);
  assert.equal(sample.after.external,0);
}
export function verify(events,remaining){
  assert.equal(remaining,0);
  return verifyTrace(events);
}
// Diagnostic only. Neither campaign acceptance nor replay can skip verify().
export function verifyTrace(events){
  assert.equal(events.length,names.length*2+1);
  const views=[],ordinary=[];
  function identity(item,name,mode,restored){
    const fixture=game(name);
    assert.equal(item.id,fixture.id);
    assert.equal(item.build,fixture.build);
    assert.equal(item.ordinary,'current');
    assert.equal(item.mode,mode);
    assert.equal(item.restored,restored);
    assert.equal(item.external,0);
    if(fixture.total===20)assert.deepEqual(item.decisions,[10,10]);
    if(restored)assert.equal(item.primary,0);
    else {
      assert.equal(item.primary,1);
      assert(item.go>0&&item.workers>0&&item.save>0);
    }
  }
  function cold(item,name,restored=false){
    identity(item,name,restored?'context':'moves',restored);
    const check=item.ordinaryCheck;
    invariant(check);
    assert.deepEqual(check.result,{status:'inactive'});
    assert.equal(check.calls.files+check.calls.modules,0);
    ordinary.push({name,restored,modules:check.calls.modules,files:check.calls.files});
  }
  function score(stage,item,name,mode,restored,requests){
    invariant(item);
    identity(item.identity,name,mode,restored);
    assert.equal(item.calls.modules,1);
    assert.equal(item.calls.files,requests);
    assert.deepEqual(item.result,item.expected,'Independent projection '+stage);
    const {white,black}=game(name);
    if(['short','sf18'].includes(name))assert.deepEqual(item.result,{status:'unavailable'});
    else {
      assert.equal(item.result.status,'ready');
      for(const [color,rating] of [['w',white],['b',black]]){
        const side=item.result[color];
        assert.equal(side.rating,rating);
        for(const k of ['quality','raw','effectiveSides','percentile','softened','estimate'])assert(Number.isFinite(side[k]));
        assert(side.quality>=0&&side.quality<=100&&side.percentile>0&&side.percentile<1&&side.effectiveSides>=20);
        assert.equal(side.estimate%50,0);
      }
    }
    const row={stage,name,mode,restored,status:item.result.status,files:item.calls.files};
    if(item.result.status==='ready')row.sides=[item.result.w,item.result.b];
    views.push(row);
  }
  let race;
  for(const [i,name] of names.entries()){
    assert.deepEqual(events[2*i],{type:'start',name});
    const {trace:t,...tag}=events[2*i+1];
    assert.deepEqual(tag,{type:'trial',name});
    cold(t.ready,name);
    score('live',t.live,name,'moves',false,['short','sf18'].includes(name)?0:1);
    if(name!=='first')continue;
    score('repeat',t.repeat,name,'moves',false,1);
    score('mode',t.mode,name,'context',false,1);
    assert.equal(t.mode.identity.save,t.live.identity.save+1);
    assert.equal(t.mode.identity.go,t.live.identity.go);
    cold(t.reopened,name,true);
    score('restored',t.restored,name,'context',true,1);
    for(const same of [t.repeat,t.mode,t.restored])assert.deepEqual(same.result,t.live.result);
    cold(t.cold,name,true);
    race=t.race;
  }
  const {start,transition,second,late,repeat,shortTransition,short}=race;
  invariant(start);
  identity(start.result,'first','context',true);
  const generation=start.calls.generation;
  assert.deepEqual(start.calls,{generation,modules:1,files:1,refreshes:0,aborts:0});
  assert.deepEqual(transition,{generation:generation+1,modules:1,files:1,refreshes:1,aborts:1});
  score('switch',second,'second','context',true,2);
  assert.deepEqual(second.calls,{...transition,files:2,refreshes:2});
  invariant(late);
  assert.deepEqual(late.result,{status:'superseded'});
  assert.deepEqual(late.calls,second.calls);
  score('after-late',repeat,'second','context',true,2);
  assert.deepEqual(repeat.calls,second.calls);
  assert.deepEqual(repeat.result,second.result);
  const liveSecond=events.find(e=>e.type==='trial'&&e.name==='second').trace.live;
  assert.deepEqual(repeat.result,liveSecond.result);
  assert.deepEqual(shortTransition,{...second.calls,generation:generation+2});
  score('after-switch',short,'short','context',true,2);
  assert.deepEqual(short.calls,shortTransition);
  const records=names.map(n=>game(n).id).sort();
  assert.deepEqual(events.at(-1),{type:'done',keys:records.map(id=>'analysis:'+id),records});
  return {views,ordinary,race:{transition,final:short.calls,late:late.result.status}};
}
