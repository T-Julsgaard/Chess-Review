import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {eligible,locate} from './exposure.mjs';
import {predict,describe} from './cost.mjs';

const line=['e2e4','e7e5','d1h5','b8c6','h5f7'];
const move={best:.6,played:.5,curveBest:.8,curvePlayed:.7,exposed:true};
const event=v=>({...v,prediction:predict({...move,...v})});
const game=events=>({events,risk:{realized:events.filter(w=>w.realized).length}});
test('exposure is visible at the played move even without a reply',()=>{
  const a=locate(Chess,line,'w');
  assert.deepEqual(a,{n:3,hits:[2],plies:[0,2,4]});
  assert.deepEqual(a,locate(Chess,[...line,'e8f7'],'w'));
  assert.deepEqual(locate(Chess,line.slice(0,4),'b').hits,[]);
  assert.throws(()=>locate(Chess,['e2e5'],'w'));
});
test('warning reads only prospective inputs at the exact boundary',()=>{
  const t=new Proxy(move,{get(o,k){assert(Object.hasOwn(o,k));return o[k];}});
  assert.deepEqual(predict(t),{both:true,exposure:true,score:true});
  assert.equal(predict({...move,played:.501}).both,false);
  assert.equal(predict({...move,curvePlayed:.701}).both,false);
  assert.equal(predict({...move,exposed:false}).both,false);
  assert.throws(()=>predict({...move,best:NaN}));
});
test('previous positives and immediate mate offers are out of scope',()=>{
  for(const type of ['free','split']){
    assert(eligible({type,events:[]}));
    assert(!eligible({type,events:[{immediate:true}]}));
  }
  assert(!eligible({type:'old',events:[]}));
});
test('a different move cannot earn same-move credit',()=>{
  const a=event({exposed:true,realized:true,confirmed:true,played:.59});
  const b=event({exposed:true,realized:false});
  const c=event({exposed:false,realized:false});
  const d=describe([game([a,b]),game([b]),game([c])],true);
  assert.equal(d.both.removed,2);assert.equal(d.both.withoutLoss,1);
  assert.equal(d.both.elsewhere,1);assert.equal(d.both.confirmed,0);
  assert.equal(d.both.missedInRemoved,1);assert.equal(d.exposure.confirmed,1);
  assert.equal(d.score.removed,3);
  assert.equal(describe([game([a])],false).confirmed,null);
});
test('missing deeper outcomes cannot become false alarms',()=>{
  const a=event({exposed:true,realized:true});
  assert.throws(()=>describe([game([a])],true));
  a.confirmed=false;
  assert.equal(describe([game([a])],true).both.unconfirmed,1);
});
